"use client";

import { Loader2, Plus, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAX_PARTICIPANTS, useMeeting } from "@/hooks/useMeeting";
import type { MeetingComputeResponse, RouteLeg } from "@/lib/types";
import { CategoryFilter } from "./CategoryFilter";
import { Logo } from "./Logo";
import { MapView } from "./MapView";
import { ParticipantCard } from "./ParticipantCard";
import { ResultsPanel } from "./ResultsPanel";

export function Planner() {
  const { meeting, act } = useMeeting();
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [legState, setLegState] = useState<{ venueId: string; legs: RouteLeg[]; error?: string } | null>(null);

  const located = meeting.participants.filter((p) => p.location);
  const ready = located.length >= 2 && located.length === meeting.participants.length && meeting.categories.length > 0;
  const bias = located[0]?.location ?? undefined;
  const selected = meeting.results?.venues.find((v) => v.venue.id === meeting.selectedVenueId);
  const legsForSelected = selected && legState?.venueId === selected.venue.id ? legState : null;
  const legs = legsForSelected?.legs ?? [];
  const legsError = legsForSelected?.error ?? null;

  async function compute() {
    setComputing(true);
    setError(null);
    try {
      const res = await fetch("/api/meeting/compute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participants: meeting.participants.map((p) => ({ id: p.id, name: p.name, mode: p.mode, location: { lat: p.location!.lat, lng: p.location!.lng } })),
          categories: meeting.categories,
        }),
      });
      const data = (await res.json()) as MeetingComputeResponse & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not calculate meeting places");
      act({ type: "setResults", results: data });
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setComputing(false);
    }
  }

  // Load real routes whenever the selected venue changes.
  useEffect(() => {
    if (!selected) return;
    const venueId = selected.venue.id;
    const ctrl = new AbortController();
    fetch("/api/routes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify({
        destination: selected.venue.location,
        participants: meeting.participants.filter((p) => p.location).map((p) => ({ id: p.id, mode: p.mode, location: { lat: p.location!.lat, lng: p.location!.lng } })),
      }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Could not load routes");
        setLegState({ venueId, legs: d.legs as RouteLeg[] });
      })
      .catch((e) => {
        if (e.name !== "AbortError") setLegState({ venueId, legs: [], error: e.message });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.venue.id]);

  const missingRoutes = legs.filter((l) => l.kind === "unavailable");

  return (
    <div className="flex h-dvh flex-col lg:flex-row">
      <div className="relative h-[42dvh] shrink-0 lg:order-2 lg:h-auto lg:flex-1">
        <MapView participants={meeting.participants} venues={meeting.results?.venues ?? []} selectedVenueId={meeting.selectedVenueId} legs={legs} onSelectVenue={(id) => act({ type: "select", venueId: id })} />
        {selected && (
          <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-xl bg-white/95 px-3 py-2 text-xs shadow">
            <div className="font-semibold">{selected.venue.name}</div>
            {legsError ? <div className="text-red-600">{legsError}</div> : missingRoutes.length ? <div className="text-red-600">No route line for {missingRoutes.length} participant(s).</div> : <div className="text-[var(--muted)]">Routes from the routing service, one colour per person.</div>}
          </div>
        )}
      </div>

      <aside className="flex min-h-0 flex-1 flex-col lg:order-1 lg:w-[440px] lg:flex-none lg:border-r lg:border-[var(--line)]">
        <header className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <Link href="/" aria-label="Meet Halfway home">
            <Logo size={24} />
          </Link>
          <button type="button" onClick={() => { if (confirm("Start a new meeting? Current participants will be cleared.")) act({ type: "reset" }); }} className="icon-btn" aria-label="Start over" title="Start over">
            <RotateCcw size={16} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
          <section aria-label="Participants" className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Who is meeting?</h2>
              <span className="text-xs text-[var(--muted)]">{meeting.participants.length}/{MAX_PARTICIPANTS}</span>
            </div>
            <p className="text-xs text-[var(--muted)]">Enter each person&apos;s starting point and how they travel. Locations are used only to calculate meeting suggestions and are never tracked.</p>
            {meeting.participants.map((p, i) => (
              <ParticipantCard
                key={p.id}
                participant={p}
                index={i}
                canRemove={meeting.participants.length > 2}
                bias={bias}
                onRename={(name) => act({ type: "rename", id: p.id, name })}
                onMode={(mode) => act({ type: "setMode", id: p.id, mode })}
                onLocation={(location) => act({ type: "setLocation", id: p.id, location })}
                onRemove={() => act({ type: "remove", id: p.id })}
              />
            ))}
            <button type="button" onClick={() => act({ type: "add" })} disabled={meeting.participants.length >= MAX_PARTICIPANTS} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--line)] text-sm font-medium hover:border-[var(--brand)] hover:text-[var(--brand)] disabled:opacity-40">
              <Plus size={16} /> Add participant
            </button>
          </section>

          <section aria-label="Venue types" className="space-y-2">
            <h2 className="text-lg font-semibold">What kind of place?</h2>
            <CategoryFilter selected={meeting.categories} onToggle={(c) => act({ type: "toggleCategory", category: c })} />
          </section>

          {meeting.results && <div ref={resultsRef} className="scroll-mt-2" />}
          {meeting.results && <ResultsPanel results={meeting.results} participants={meeting.participants} selectedVenueId={meeting.selectedVenueId} onSelect={(id) => act({ type: "select", venueId: id })} />}
        </div>
        <div className="border-t border-[var(--line)] bg-[var(--background)] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <button type="button" onClick={compute} disabled={!ready || computing} className="btn-primary w-full">
            {computing ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {computing ? "Comparing travel times…" : meeting.results ? "Update suggestions" : "Find meeting places"}
          </button>
          {!ready && <p className="mt-1 text-center text-[11px] text-[var(--muted)]">{meeting.categories.length === 0 ? "Pick at least one venue type." : "Add a location for every participant (at least two)."}</p>}
          {error && <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        </div>
      </aside>
    </div>
  );
}
