"use client";

import type { MeetingComputeResponse, Participant } from "@/lib/types";
import { VenueCard } from "./VenueCard";

interface Props {
  results: MeetingComputeResponse;
  participants: Participant[];
  selectedVenueId: string | null;
  onSelect: (id: string) => void;
}

export function ResultsPanel({ results, participants, selectedVenueId, onSelect }: Props) {
  return (
    <section aria-label="Recommended meeting places" className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Recommended meeting places</h2>
        <p className="text-xs text-[var(--muted)]">
          Ranked by how evenly travel time is shared, then by average travel time. Tap a place to see routes.
        </p>
      </div>
      {results.notes.length > 0 && (
        <ul className="space-y-1 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--muted)]">
          {results.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      <div className="space-y-2">
        {results.venues.map((item) => (
          <VenueCard key={item.venue.id} item={item} participants={participants} selected={item.venue.id === selectedVenueId} onSelect={() => onSelect(item.venue.id)} />
        ))}
      </div>
    </section>
  );
}
