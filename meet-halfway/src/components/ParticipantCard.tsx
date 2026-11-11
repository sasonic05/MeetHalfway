"use client";

import { Trash2 } from "lucide-react";
import type { LatLng, Participant, ResolvedLocation, TravelMode } from "@/lib/types";
import { LocationSearch } from "./LocationSearch";
import { TransportPicker } from "./TransportPicker";

interface Props {
  participant: Participant;
  index: number;
  canRemove: boolean;
  bias?: LatLng;
  onRename: (name: string) => void;
  onMode: (m: TravelMode) => void;
  onLocation: (l: ResolvedLocation | null) => void;
  onRemove: () => void;
}

export function ParticipantCard({ participant: p, index, canRemove, bias, onRename, onMode, onLocation, onRemove }: Props) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center gap-2">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ background: p.color }}
          aria-hidden="true"
        >
          {index + 1}
        </span>
        <input
          value={p.name}
          onChange={(e) => onRename(e.target.value)}
          aria-label="Participant name"
          className="h-9 min-w-0 flex-1 rounded-lg border border-transparent px-2 text-sm font-semibold hover:border-[var(--line)] focus:border-[var(--brand)] focus:outline-none"
        />
        <button type="button" onClick={onRemove} disabled={!canRemove} className="icon-btn disabled:opacity-30" aria-label={`Remove ${p.name}`}>
          <Trash2 size={16} />
        </button>
      </div>
      <div className="space-y-2">
        <LocationSearch value={p.location} onChange={onLocation} bias={bias} accent={p.color} />
        <TransportPicker value={p.mode} onChange={onMode} accent={p.color} />
      </div>
    </div>
  );
}
