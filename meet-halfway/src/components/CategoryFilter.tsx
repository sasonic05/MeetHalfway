"use client";

import { VENUE_CATEGORIES, type VenueCategory } from "@/lib/types";

export function CategoryFilter({ selected, onToggle }: { selected: VenueCategory[]; onToggle: (c: VenueCategory) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {VENUE_CATEGORIES.map((c) => {
        const on = selected.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(c.id)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              on ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--brand)]"
            }`}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}
