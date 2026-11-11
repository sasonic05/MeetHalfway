import { haversineMeters } from "../geo";
import { ProviderError, type Providers } from "../providers/types";
import type { LatLng, MeetingArea, MeetingComputeRequest, MeetingComputeResponse, RankedVenue, TravelEstimate, TravelMode, Venue } from "../types";
import { generateCandidates, venueSearchRadius } from "./candidates";
import { compareFairness, summarise } from "./fairness";

type P = MeetingComputeRequest["participants"][number];

/**
 * Travel estimates from every participant to every destination, using each
 * participant's own travel mode (one provider call per mode).
 */
async function estimateAll(routing: Providers["routing"], participants: P[], destinations: LatLng[]): Promise<TravelEstimate[][]> {
  const result: TravelEstimate[][] = destinations.map(() => []);
  const byMode = new Map<TravelMode, P[]>();
  for (const p of participants) byMode.set(p.mode, [...(byMode.get(p.mode) ?? []), p]);

  await Promise.all(
    [...byMode.entries()].map(async ([mode, group]) => {
      const perCall = Math.max(1, Math.floor(routing.maxMatrixElements(mode) / group.length));
      for (let start = 0; start < destinations.length; start += perCall) {
        const chunk = destinations.slice(start, start + perCall);
        let elements: Awaited<ReturnType<typeof routing.matrix>>["elements"] = [];
        let trafficAware = false;
        let failure: string | undefined;
        try {
          const m = await routing.matrix(group.map((g) => g.location), chunk, mode);
          elements = m.elements;
          trafficAware = m.trafficAware;
        } catch (e) {
          // A disabled API or bad key is a configuration problem, not a missing route. Surface it as is.
          if (e instanceof ProviderError) throw e;
          failure = e instanceof Error ? e.message : "Routing service unavailable";
        }
        group.forEach((g, oi) => {
          chunk.forEach((_, di) => {
            const el = elements.find((x) => x.originIndex === oi && x.destinationIndex === di);
            result[start + di].push({
              participantId: g.id,
              kind: el?.ok ? "route" : "unavailable",
              durationSec: el?.durationSec,
              distanceMeters: el?.distanceMeters,
              trafficAware,
              reason: el?.ok ? undefined : failure ?? el?.reason ?? "No route found",
            });
          });
        });
      }
    }),
  );
  // Keep participant order stable.
  const order = new Map(participants.map((p, i) => [p.id, i]));
  return result.map((list) => list.sort((a, b) => order.get(a.participantId)! - order.get(b.participantId)!));
}

export async function computeMeeting(providers: Providers, req: MeetingComputeRequest): Promise<MeetingComputeResponse> {
  const notes: string[] = [];
  const points = req.participants.map((p) => p.location);
  const { centroid, candidates, spreadMeters } = generateCandidates(points);

  // Stage 1: rank candidate areas by real travel time.
  const areaEstimates = await estimateAll(providers.routing, req.participants, candidates);
  const scoredAreas = candidates
    .map((center, i) => ({ center, fairness: summarise(areaEstimates[i]) }))
    .filter((a) => a.fairness.complete)
    .sort((a, b) => compareFairness(a.fairness, b.fairness));

  if (!scoredAreas.length) {
    const reasons = new Set(areaEstimates.flat().filter((e) => e.kind === "unavailable").map((e) => e.reason));
    throw new Error(
      `No meeting area is reachable by every participant with their chosen transport. ${[...reasons].join(" ")}`.trim(),
    );
  }

  // Keep the best few areas that are not on top of each other.
  const minSep = Math.max(spreadMeters * 0.06, 400);
  const areas: MeetingArea[] = [];
  for (const a of scoredAreas) {
    if (areas.some((x) => haversineMeters(x.center, a.center) < minSep)) continue;
    areas.push({ center: a.center, fairness: a.fairness, label: `Area ${areas.length + 1}` });
    if (areas.length === 3) break;
  }

  // Stage 2: find real venues around those areas.
  const radius = venueSearchRadius(spreadMeters);
  const seen = new Set<string>();
  const venues: Venue[] = [];
  // Search each selected category separately. A single combined Google Places
  // search is popularity-ranked and can let one category (often malls) crowd
  // out parks, cinemas and other useful choices.
  const requestedCategories = [...new Set(req.categories.map((c) => c === "food_court" ? "mall" : c))];
  const categorySearches = await Promise.all(
    areas.flatMap((a) => requestedCategories.map(async (category) => {
      try {
        const found = await providers.places.searchNearby(a.center, radius, [category], 5);
        return { area: a.label, category, found };
      } catch (e) {
        notes.push(`Venue search failed for ${category} near ${a.label}: ${e instanceof Error ? e.message : "Unknown error"}`);
        return { area: a.label, category, found: [] as Venue[] };
      }
    })),
  );

  // Round-robin categories and areas to preserve variety in the final shortlist.
  const categoriesInOrder = requestedCategories;
  const areaLabels = areas.map((a) => a.label);
  for (let itemIndex = 0; itemIndex < 5; itemIndex++) {
    for (const category of categoriesInOrder) {
      for (const areaLabel of areaLabels) {
        const list = categorySearches.find((x) => x.category === category && x.area === areaLabel)?.found ?? [];
        const v = list[itemIndex];
        if (v && !seen.has(v.id)) {
          seen.add(v.id);
          venues.push(v);
        }
      }
    }
  }
  const MAX_VENUES = 18;
  const shortlist = venues.slice(0, MAX_VENUES);
  if (!shortlist.length) {
    throw new Error("No venues of the selected types were found near the fairest meeting areas. Try more categories.");
  }

  // Stage 3: real travel time from everyone to every venue, then rank.
  const venueEstimates = await estimateAll(providers.routing, req.participants, shortlist.map((v) => v.location));
  const ranked: RankedVenue[] = shortlist
    .map((venue, i) => ({ venue, estimates: venueEstimates[i], fairness: summarise(venueEstimates[i]), rank: 0 }))
    .sort((a, b) => compareFairness(a.fairness, b.fairness))
    .map((r, i) => ({ ...r, rank: i + 1 }));

  if (ranked.some((r) => !r.fairness.complete)) {
    notes.push("Some venues could not be reached by every participant with their chosen transport. They are listed last.");
  }
  const modes = new Set(req.participants.map((p) => p.mode));
  if (modes.has("driving")) notes.push("Driving times include current traffic at the time of the search.");
  if ([...modes].some((m) => m !== "driving")) notes.push("Transit, walking and cycling times are schedule or route based and do not include live traffic.");

  return { areas, venues: ranked, geographicMidpoint: centroid, notes };
}
