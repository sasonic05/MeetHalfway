import { haversineMeters, interpolate, offset, sphericalCentroid } from "../geo";
import type { LatLng } from "../types";

/**
 * Build a set of candidate meeting areas. The geographic centroid is only one
 * of them; the rest are shifted toward individual participants, between pairs,
 * and around the centre, so that real travel times decide the winner.
 */
export function generateCandidates(points: LatLng[], cap = 20): { centroid: LatLng; candidates: LatLng[]; spreadMeters: number } {
  const centroid = sphericalCentroid(points);
  let spread = 0;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) spread = Math.max(spread, haversineMeters(points[i], points[j]));

  const out: LatLng[] = [centroid];
  // Toward each participant (a third and two thirds of the way).
  for (const p of points) {
    out.push(interpolate(centroid, p, 0.33));
    if (points.length <= 4) out.push(interpolate(centroid, p, 0.66));
  }
  // Pairwise midpoints for small groups.
  if (points.length <= 4) {
    for (let i = 0; i < points.length; i++)
      for (let j = i + 1; j < points.length; j++) out.push(interpolate(points[i], points[j], 0.5));
  }
  // A ring around the centre.
  const ring = Math.max(spread * 0.2, 500);
  for (const b of [0, 90, 180, 270]) out.push(offset(centroid, b, ring));

  // Deduplicate points that are practically the same place.
  const minSep = Math.max(spread * 0.04, 250);
  const unique: LatLng[] = [];
  for (const c of out) {
    if (!unique.some((u) => haversineMeters(u, c) < minSep)) unique.push(c);
    if (unique.length >= cap) break;
  }
  return { centroid, candidates: unique, spreadMeters: spread };
}

/** Radius used to look for venues around a candidate area. */
export function venueSearchRadius(spreadMeters: number): number {
  return Math.min(Math.max(spreadMeters * 0.08, 800), 6000);
}
