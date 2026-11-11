"use client";

import { Check, Loader2, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { newId } from "@/lib/format";
import type { AutocompleteSuggestion } from "@/lib/providers/types";
import type { LatLng, ResolvedLocation } from "@/lib/types";

interface Props {
  value: ResolvedLocation | null;
  onChange: (loc: ResolvedLocation | null) => void;
  bias?: LatLng;
  accent: string;
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

export function LocationSearch({ value, onChange, bias, accent }: Props) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const token = useRef(newId());
  const box = useRef<HTMLDivElement>(null);

  const searching = open && query.trim().length >= 2;
  const visible = searching ? suggestions : [];

  useEffect(() => {
    if (!searching) return;
    const t = setTimeout(async () => {
      try {
        setBusy(true);
        setError(null);
        const data = await post<{ suggestions: AutocompleteSuggestion[] }>("/api/places/autocomplete", {
          input: query,
          sessionToken: token.current,
          bias,
        });
        setSuggestions(data.suggestions);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Search failed");
      } finally {
        setBusy(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [query, searching, bias]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function pick(s: AutocompleteSuggestion) {
    try {
      setBusy(true);
      setError(null);
      const data = await post<{ location: ResolvedLocation }>("/api/places/details", { placeId: s.placeId, sessionToken: token.current });
      token.current = newId();
      onChange(data.location);
      setQuery("");
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load that place");
    } finally {
      setBusy(false);
    }
  }

  async function geocodeTyped() {
    if (query.trim().length < 2) return;
    try {
      setBusy(true);
      setError(null);
      const data = await post<{ location: ResolvedLocation }>("/api/geocode", { query });
      onChange(data.location);
      setQuery("");
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not find that place");
    } finally {
      setBusy(false);
    }
  }

  if (value) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
        <Check size={16} className="mt-0.5 shrink-0" style={{ color: accent }} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{value.label}</div>
          {value.address && value.address !== value.label && <div className="truncate text-xs text-[var(--muted)]">{value.address}</div>}
        </div>
        <button type="button" onClick={() => onChange(null)} className="icon-btn" aria-label="Change location">
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <div ref={box} className="relative">
      <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-3 focus-within:border-[var(--brand)] focus-within:ring-2 focus-within:ring-[var(--brand)]/15">
        <MapPin size={16} className="shrink-0 text-[var(--muted)]" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, visible.length - 1));
            else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
            else if (e.key === "Enter") {
              e.preventDefault();
              if (active >= 0 && visible[active]) pick(visible[active]);
              else if (visible[0]) pick(visible[0]);
              else geocodeTyped();
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Address, landmark, campus, mall, airport…"
          className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
          autoComplete="off"
          aria-autocomplete="list"
        />
        {busy && <Loader2 size={16} className="animate-spin text-[var(--muted)]" />}
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {visible.length > 0 && (
        <ul role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-[var(--line)] bg-white py-1 shadow-lg">
          {visible.map((s, i) => (
            <li key={s.placeId} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                className={`flex w-full flex-col items-start px-3 py-2 text-left hover:bg-[var(--surface-2)] ${i === active ? "bg-[var(--surface-2)]" : ""}`}
              >
                <span className="text-sm font-medium">{s.mainText}</span>
                {s.secondaryText && <span className="text-xs text-[var(--muted)]">{s.secondaryText}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
