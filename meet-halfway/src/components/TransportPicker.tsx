"use client";

import { Bike, Bus, Car, Footprints } from "lucide-react";
import { TRAVEL_MODES, type TravelMode } from "@/lib/types";

const ICONS = { driving: Car, transit: Bus, walking: Footprints, cycling: Bike } as const;

export function TransportPicker({ value, onChange, accent }: { value: TravelMode; onChange: (m: TravelMode) => void; accent: string }) {
  return (
    <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--surface-2)] p-1" role="radiogroup" aria-label="Transportation">
      {TRAVEL_MODES.map((m) => {
        const Icon = ICONS[m.id];
        const on = m.id === value;
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(m.id)}
            className={`flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition ${
              on ? "bg-white shadow-sm" : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
            style={on ? { color: accent } : undefined}
          >
            <Icon size={16} />
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
