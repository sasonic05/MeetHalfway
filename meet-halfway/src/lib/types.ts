export type TravelMode = "driving" | "transit" | "walking" | "cycling";

export const TRAVEL_MODES: { id: TravelMode; label: string }[] = [
  { id: "driving", label: "Driving" },
  { id: "transit", label: "Transit" },
  { id: "walking", label: "Walking" },
  { id: "cycling", label: "Cycling" },
];

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ResolvedLocation extends LatLng {
  /** Human readable label shown back to the user for confirmation. */
  label: string;
  address?: string;
  placeId?: string;
}

export interface Participant {
  id: string;
  name: string;
  color: string;
  mode: TravelMode;
  location: ResolvedLocation | null;
}

export type VenueCategory =
  | "restaurant"
  | "cafe"
  | "mall"
  | "entertainment"
  | "cinema"
  | "park"
  | "recreation"
  | "attraction"
  | "food_court"
  | "other";

export const VENUE_CATEGORIES: { id: VenueCategory; label: string }[] = [
  { id: "restaurant", label: "Restaurants" },
  { id: "cafe", label: "Cafés" },
  { id: "mall", label: "Shopping malls" },
  { id: "entertainment", label: "Entertainment" },
  { id: "cinema", label: "Cinemas" },
  { id: "park", label: "Parks" },
  { id: "recreation", label: "Recreation" },
  { id: "attraction", label: "Attractions" },
  { id: "food_court", label: "Food courts" },
  { id: "other", label: "Other public places" },
];

export interface Venue {
  id: string;
  name: string;
  category: VenueCategory;
  categoryLabel: string;
  address: string;
  location: LatLng;
  rating?: number;
  ratingCount?: number;
  website?: string;
  phone?: string;
  mapsUrl?: string;
}

export type EstimateKind = "route" | "unavailable";

export interface TravelEstimate {
  participantId: string;
  kind: EstimateKind;
  /** Seconds. Present only when kind === "route". */
  durationSec?: number;
  distanceMeters?: number;
  /** True when the estimate includes current traffic conditions. */
  trafficAware: boolean;
  /** Why no estimate is available. */
  reason?: string;
}

export interface FairnessSummary {
  averageSec: number;
  shortestSec: number;
  longestSec: number;
  spreadSec: number;
  /** Lower is better. Combines spread (primary) and average (secondary). */
  score: number;
  /** False when at least one participant has no route to this venue. */
  complete: boolean;
}

export interface RankedVenue {
  venue: Venue;
  estimates: TravelEstimate[];
  fairness: FairnessSummary;
  rank: number;
}

export interface MeetingArea {
  center: LatLng;
  label: string;
  fairness: FairnessSummary;
}

export interface MeetingComputeRequest {
  participants: Array<{
    id: string;
    name: string;
    mode: TravelMode;
    location: LatLng;
  }>;
  categories: VenueCategory[];
}

export interface MeetingComputeResponse {
  areas: MeetingArea[];
  venues: RankedVenue[];
  geographicMidpoint: LatLng;
  notes: string[];
}

export interface RouteLeg {
  participantId: string;
  kind: EstimateKind;
  encodedPolyline?: string;
  durationSec?: number;
  distanceMeters?: number;
  trafficAware: boolean;
  reason?: string;
}

export interface Meeting {
  id: string;
  title: string;
  createdAt: string;
  participants: Participant[];
  categories: VenueCategory[];
  results: MeetingComputeResponse | null;
  selectedVenueId: string | null;
}
