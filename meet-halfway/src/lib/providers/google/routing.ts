import type { LatLng, TravelMode } from "../../types";
import type { MatrixElement, RoutingProvider } from "../types";
import { googleFetch, parseDuration } from "./common";

const MODE: Record<TravelMode, string> = {
  driving: "DRIVE",
  transit: "TRANSIT",
  walking: "WALK",
  cycling: "BICYCLE",
};

const wp = (p: LatLng) => ({ waypoint: { location: { latLng: { latitude: p.lat, longitude: p.lng } } } });

function modeBody(mode: TravelMode) {
  const body: Record<string, unknown> = { travelMode: MODE[mode] };
  // Live traffic is only available for driving. Transit uses "now" as departure time by default.
  if (mode === "driving") body.routingPreference = "TRAFFIC_AWARE";
  return body;
}

const NOT_FOUND: Record<TravelMode, string> = {
  driving: "No driving route found",
  transit: "No public transit route found for this trip",
  walking: "No walking route found",
  cycling: "No cycling route found",
};

interface MatrixRow {
  originIndex: number;
  destinationIndex: number;
  status?: { code?: number; message?: string };
  condition?: "ROUTE_EXISTS" | "ROUTE_NOT_FOUND";
  duration?: string;
  distanceMeters?: number;
}

export const googleRouting: RoutingProvider = {
  maxMatrixElements(mode) {
    // Routes API limits: 625 elements, but transit and traffic-aware requests are capped lower.
    return mode === "transit" ? 100 : 625;
  },

  async matrix(origins, destinations, mode) {
    if (!origins.length || !destinations.length) return { elements: [], trafficAware: mode === "driving" };
    const rows = await googleFetch<MatrixRow[]>("https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix", {
      method: "POST",
      fieldMask: "originIndex,destinationIndex,duration,distanceMeters,status,condition",
      body: JSON.stringify({
        origins: origins.map(wp),
        destinations: destinations.map(wp),
        ...modeBody(mode),
      }),
    });
    const elements: MatrixElement[] = (Array.isArray(rows) ? rows : []).map((r) => {
      const ok = r.condition === "ROUTE_EXISTS" && (!r.status?.code || r.status.code === 0);
      return {
        originIndex: r.originIndex,
        destinationIndex: r.destinationIndex,
        ok,
        durationSec: ok ? parseDuration(r.duration) : undefined,
        distanceMeters: ok ? r.distanceMeters : undefined,
        reason: ok ? undefined : r.status?.message || NOT_FOUND[mode],
      };
    });
    return { elements, trafficAware: mode === "driving" };
  },

  async route(origin, destination, mode) {
    const data = await googleFetch<{
      routes?: Array<{ duration?: string; distanceMeters?: number; polyline?: { encodedPolyline?: string } }>;
    }>("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      fieldMask: "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline",
      body: JSON.stringify({
        origin: wp(origin).waypoint,
        destination: wp(destination).waypoint,
        polylineEncoding: "ENCODED_POLYLINE",
        ...modeBody(mode),
      }),
    });
    const r = data.routes?.[0];
    if (!r?.polyline?.encodedPolyline) {
      return { ok: false, trafficAware: mode === "driving", reason: NOT_FOUND[mode] };
    }
    return {
      ok: true,
      encodedPolyline: r.polyline.encodedPolyline,
      durationSec: parseDuration(r.duration),
      distanceMeters: r.distanceMeters,
      trafficAware: mode === "driving",
    };
  },
};
