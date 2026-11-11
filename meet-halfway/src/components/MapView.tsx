"use client";

import { AdvancedMarker, APIProvider, Map, Pin, useMap } from "@vis.gl/react-google-maps";
import { useEffect, useMemo } from "react";
import { decodePolyline } from "@/lib/geo";
import type { LatLng, Participant, RankedVenue, RouteLeg } from "@/lib/types";

interface Props {
  participants: Participant[];
  venues: RankedVenue[];
  selectedVenueId: string | null;
  legs: RouteLeg[];
  onSelectVenue: (id: string) => void;
}

const BROWSER_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ?? "";
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID ?? "DEMO_MAP_ID";

function Routes({ legs, participants }: { legs: RouteLeg[]; participants: Participant[] }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const lines = legs
      .filter((l) => l.kind === "route" && l.encodedPolyline)
      .map((l) => {
        const p = participants.find((x) => x.id === l.participantId);
        return new google.maps.Polyline({
          map,
          path: decodePolyline(l.encodedPolyline!),
          strokeColor: p?.color ?? "#333",
          strokeOpacity: 0.9,
          strokeWeight: 5,
        });
      });
    return () => lines.forEach((l) => l.setMap(null));
  }, [map, legs, participants]);
  return null;
}

function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join("|");
  useEffect(() => {
    if (!map) return;
    if (!points.length) {
      map.setCenter({ lat: 20, lng: 0 });
      map.setZoom(2);
      return;
    }
    if (points.length === 1) {
      map.setCenter(points[0]);
      map.setZoom(12);
      return;
    }
    const b = new google.maps.LatLngBounds();
    points.forEach((p) => b.extend(p));
    map.fitBounds(b, { top: 60, bottom: 60, left: 40, right: 40 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

export function MapView({ participants, venues, selectedVenueId, legs, onSelectVenue }: Props) {
  const located = participants.filter((p) => p.location);
  const selected = venues.find((v) => v.venue.id === selectedVenueId);
  const locKey = located.map((p) => `${p.location!.lat},${p.location!.lng}`).join();
  const fitPoints = useMemo(() => {
    const pts: LatLng[] = located.map((p) => p.location!);
    if (selected) pts.push(selected.venue.location);
    else venues.slice(0, 5).forEach((v) => pts.push(v.venue.location));
    return pts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locKey, selectedVenueId, venues.length]);

  if (!BROWSER_KEY) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--surface-2)] p-6 text-center text-sm text-[var(--muted)]">
        <div>
          <p className="font-medium text-[var(--ink)]">Map not configured</p>
          <p className="mt-1">Set NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY to show the map. See README.</p>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={BROWSER_KEY}>
      <Map
        mapId={MAP_ID}
        defaultCenter={{ lat: 20, lng: 0 }}
        defaultZoom={2}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl
        className="h-full w-full"
      >
        <FitBounds points={fitPoints} />
        <Routes legs={legs} participants={participants} />
        {located.map((p, i) => (
          <AdvancedMarker key={p.id} position={p.location!} title={`${p.name}: ${p.location!.label}`} zIndex={10}>
            <div className="flex flex-col items-center">
              <div className="rounded-full border-2 border-white px-2 py-0.5 text-[11px] font-semibold text-white shadow" style={{ background: p.color }}>
                {p.name || `Person ${i + 1}`}
              </div>
              <div className="h-3 w-3 -translate-y-1 rotate-45 border-b-2 border-r-2 border-white" style={{ background: p.color }} />
            </div>
          </AdvancedMarker>
        ))}
        {venues.map((v) => {
          const isSel = v.venue.id === selectedVenueId;
          return (
            <AdvancedMarker key={v.venue.id} position={v.venue.location} title={v.venue.name} onClick={() => onSelectVenue(v.venue.id)} zIndex={isSel ? 20 : 5}>
              <Pin background={isSel ? "var(--accent)" : "#ffffff"} borderColor={isSel ? "#9a3412" : "#475569"} glyphColor={isSel ? "#ffffff" : "#334155"} glyph={String(v.rank)} scale={isSel ? 1.3 : 1} />
            </AdvancedMarker>
          );
        })}
      </Map>
    </APIProvider>
  );
}
