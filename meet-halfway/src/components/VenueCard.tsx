"use client";

import { ExternalLink, Phone, Star } from "lucide-react";
import { formatDuration } from "@/lib/format";
import { directionsLink, uberLink } from "@/lib/links";
import type { Participant, RankedVenue } from "@/lib/types";

interface Props {
  item: RankedVenue;
  participants: Participant[];
  selected: boolean;
  onSelect: () => void;
}

function TimeBar({ sec, max, color }: { sec: number; max: number; color: string }) {
  const w = max > 0 ? Math.max(4, (sec / max) * 100) : 0;
  return (
    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
      <div className="h-full rounded-full" style={{ width: `${w}%`, background: color }} />
    </div>
  );
}

export function VenueCard({ item, participants, selected, onSelect }: Props) {
  const { venue, estimates, fairness, rank } = item;
  const byId = new Map(participants.map((p) => [p.id, p]));
  const max = isFinite(fairness.longestSec) ? fairness.longestSec : 0;
  const spreadMin = Math.round(fairness.spreadSec / 60);
  const fairLabel = !fairness.complete ? "Not reachable by everyone" : spreadMin <= 10 ? "Very balanced" : spreadMin <= 20 ? "Balanced" : "Uneven";
  const fairTone = !fairness.complete ? "bg-red-50 text-red-700" : spreadMin <= 10 ? "bg-emerald-50 text-emerald-700" : spreadMin <= 20 ? "bg-amber-50 text-amber-700" : "bg-orange-50 text-orange-700";

  return (
    <div
      className={`rounded-2xl border bg-white p-3 shadow-sm transition ${selected ? "border-[var(--brand)] ring-2 ring-[var(--brand)]/15" : "border-[var(--line)]"}`}
    >
      <button type="button" onClick={onSelect} className="w-full text-left">
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${selected ? "bg-[var(--brand)] text-white" : "bg-[var(--surface-2)] text-[var(--ink)]"}`}>
            {rank}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="truncate text-base font-semibold leading-tight">{venue.name}</h3>
              {venue.rating != null && (
                <span className="inline-flex items-center gap-0.5 text-xs text-[var(--muted)]">
                  <Star size={12} className="fill-amber-400 text-amber-400" />
                  {venue.rating.toFixed(1)}
                  {venue.ratingCount ? ` (${venue.ratingCount})` : ""}
                </span>
              )}
            </div>
            <div className="text-xs text-[var(--muted)]">{venue.categoryLabel}</div>
            <div className="mt-0.5 truncate text-xs text-[var(--muted)]">{venue.address}</div>
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          {estimates.map((e) => {
            const p = byId.get(e.participantId);
            if (!p) return null;
            return (
              <div key={e.participantId} className="flex items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                <span className="w-20 truncate font-medium">{p.name}</span>
                {e.kind === "route" ? (
                  <>
                    <TimeBar sec={e.durationSec!} max={max} color={p.color} />
                    <span className="w-16 text-right tabular-nums">{formatDuration(e.durationSec)}</span>
                  </>
                ) : (
                  <span className="flex-1 text-right text-red-600" title={e.reason}>
                    {e.reason ?? "No route"}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className={`rounded-full px-2 py-0.5 font-medium ${fairTone}`}>{fairLabel}</span>
          {fairness.complete && (
            <>
              <span>
                Average <b>{formatDuration(fairness.averageSec)}</b>
              </span>
              <span>
                Difference <b>{formatDuration(fairness.spreadSec)}</b>
              </span>
              <span className="text-[var(--muted)]">
                {formatDuration(fairness.shortestSec)} – {formatDuration(fairness.longestSec)}
              </span>
            </>
          )}
        </div>
      </button>

      {selected && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
          <a href={uberLink(venue)} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1 rounded-full bg-black px-3 text-xs font-semibold text-white transition hover:bg-neutral-800">
            Open in Uber
          </a>
          {venue.mapsUrl && (
            <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer" className="chip-link">
              <ExternalLink size={12} /> Google Maps
            </a>
          )}
          {venue.website && (
            <a href={venue.website} target="_blank" rel="noopener noreferrer" className="chip-link">
              <ExternalLink size={12} /> Website
            </a>
          )}
          {venue.phone && (
            <a href={`tel:${venue.phone}`} className="chip-link">
              <Phone size={12} /> {venue.phone}
            </a>
          )}
          <details className="w-full text-xs">
            <summary className="cursor-pointer text-[var(--muted)]">Directions for each person</summary>
            <ul className="mt-1 space-y-1">
              {participants
                .filter((p) => p.location)
                .map((p) => (
                  <li key={p.id}>
                    <a href={directionsLink(p.location!, venue.location, p.mode)} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: p.color }}>
                      {p.name}: {p.mode} directions
                    </a>
                  </li>
                ))}
            </ul>
          </details>
          <p className="w-full text-[11px] text-[var(--muted)]">Uber opens with this venue as the drop-off. Pricing, availability and booking are handled by Uber.</p>
        </div>
      )}
    </div>
  );
}
