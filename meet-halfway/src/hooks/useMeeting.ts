"use client";

import { useCallback, useEffect, useReducer } from "react";
import { nextFreeColor } from "@/lib/colors";
import { newId } from "@/lib/format";
import type { Meeting, MeetingComputeResponse, Participant, ResolvedLocation, TravelMode, VenueCategory } from "@/lib/types";

const STORAGE_KEY = "meet-halfway:meeting";

function blankParticipant(existing: Participant[]): Participant {
  return {
    id: newId(),
    name: `Person ${existing.length + 1}`,
    color: nextFreeColor(existing.map((p) => p.color)),
    mode: "driving",
    location: null,
  };
}

export function newMeeting(): Meeting {
  const a = blankParticipant([]);
  const b = blankParticipant([a]);
  return {
    id: newId(),
    title: "New meeting",
    createdAt: new Date().toISOString(),
    participants: [a, b],
    categories: ["restaurant", "cafe"],
    results: null,
    selectedVenueId: null,
  };
}

type Action =
  | { type: "hydrate"; meeting: Meeting | null }
  | { type: "reset" }
  | { type: "add" }
  | { type: "remove"; id: string }
  | { type: "rename"; id: string; name: string }
  | { type: "setMode"; id: string; mode: TravelMode }
  | { type: "setLocation"; id: string; location: ResolvedLocation | null }
  | { type: "toggleCategory"; category: VenueCategory }
  | { type: "setResults"; results: MeetingComputeResponse | null }
  | { type: "select"; venueId: string | null };

export const MAX_PARTICIPANTS = 8;

interface State {
  meeting: Meeting;
  /** True once saved state has been read, so we never overwrite it with the blank default. */
  ready: boolean;
}

function reducer(state: State, a: Action): State {
  if (a.type === "hydrate") return { meeting: a.meeting ?? state.meeting, ready: true };
  return { ...state, meeting: reduceMeeting(state.meeting, a) };
}

function reduceMeeting(m: Meeting, a: Exclude<Action, { type: "hydrate" }>): Meeting {
  const edit = (id: string, patch: Partial<Participant>) => ({
    ...m,
    participants: m.participants.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    results: null,
    selectedVenueId: null,
  });
  switch (a.type) {
    case "reset":
      return newMeeting();
    case "add":
      if (m.participants.length >= MAX_PARTICIPANTS) return m;
      return { ...m, participants: [...m.participants, blankParticipant(m.participants)], results: null, selectedVenueId: null };
    case "remove":
      if (m.participants.length <= 2) return m;
      return { ...m, participants: m.participants.filter((p) => p.id !== a.id), results: null, selectedVenueId: null };
    case "rename":
      return { ...m, participants: m.participants.map((p) => (p.id === a.id ? { ...p, name: a.name } : p)) };
    case "setMode":
      return edit(a.id, { mode: a.mode });
    case "setLocation":
      return edit(a.id, { location: a.location });
    case "toggleCategory": {
      const has = m.categories.includes(a.category);
      const categories = has ? m.categories.filter((c) => c !== a.category) : [...m.categories, a.category];
      return { ...m, categories };
    }
    case "setResults":
      return { ...m, results: a.results, selectedVenueId: a.results?.venues[0]?.venue.id ?? null };
    case "select":
      return { ...m, selectedVenueId: a.venueId };
  }
}

export function useMeeting() {
  const [{ meeting, ready }, dispatch] = useReducer(reducer, null, () => ({ meeting: newMeeting(), ready: false }));

  useEffect(() => {
    let saved: Meeting | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Meeting;
        if (parsed?.participants?.length >= 2) saved = parsed;
      }
    } catch {}
    dispatch({ type: "hydrate", meeting: saved });
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meeting));
    } catch {}
  }, [meeting, ready]);

  const act = useCallback((a: Action) => dispatch(a), []);
  return { meeting, act };
}
