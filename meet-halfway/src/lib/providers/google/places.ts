import type { Venue, VenueCategory } from "../../types";
import { VENUE_CATEGORIES } from "../../types";
import type { PlacesProvider } from "../types";
import { googleFetch } from "./common";

/** Google Places (New) types for each Meet Halfway category. */
const CATEGORY_TYPES: Record<VenueCategory, string[]> = {
  restaurant: ["restaurant"],
  cafe: ["cafe", "coffee_shop"],
  mall: ["shopping_mall", "food_court"],
  entertainment: ["amusement_center", "bowling_alley", "karaoke", "arcade"],
  cinema: ["movie_theater"],
  park: ["park"],
  recreation: ["community_center", "sports_complex", "ice_skating_rink"],
  attraction: ["tourist_attraction", "museum", "zoo", "aquarium"],
  food_court: [],
  other: ["library", "plaza", "visitor_center"],
};

const TYPE_TO_CATEGORY = new Map<string, VenueCategory>();
for (const [cat, types] of Object.entries(CATEGORY_TYPES) as [VenueCategory, string[]][]) {
  for (const t of types) TYPE_TO_CATEGORY.set(t, cat);
}
// Food courts are included under Shopping malls in the category filter.
TYPE_TO_CATEGORY.set("food_court", "mall");

interface Place {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  types?: string[];
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  googleMapsUri?: string;
  businessStatus?: string;
}

function categorise(p: Place, requested: VenueCategory[]): VenueCategory | null {
  const candidates = [p.primaryType, ...(p.types ?? [])].filter(Boolean) as string[];
  for (const t of candidates) {
    const c = TYPE_TO_CATEGORY.get(t);
    if (c && requested.includes(c)) return c;
  }
  for (const t of candidates) {
    const c = TYPE_TO_CATEGORY.get(t);
    if (c) return c;
  }
  return null;
}

export const googlePlaces: PlacesProvider = {
  async searchNearby(center, radiusMeters, categories, max) {
    const includedTypes = [...new Set(categories.flatMap((c) => CATEGORY_TYPES[c]))].slice(0, 50);
    if (!includedTypes.length) return [];
    const data = await googleFetch<{ places?: Place[] }>("https://places.googleapis.com/v1/places:searchNearby", {
      method: "POST",
      fieldMask:
        "places.id,places.displayName,places.formattedAddress,places.location,places.types,places.primaryType," +
        "places.primaryTypeDisplayName,places.rating,places.userRatingCount,places.websiteUri," +
        "places.nationalPhoneNumber,places.googleMapsUri,places.businessStatus",
      body: JSON.stringify({
        includedTypes,
        maxResultCount: Math.min(Math.max(max, 1), 20),
        rankPreference: "POPULARITY",
        locationRestriction: {
          circle: { center: { latitude: center.lat, longitude: center.lng }, radius: Math.min(Math.max(radiusMeters, 100), 50000) },
        },
      }),
    });
    const venues: Venue[] = [];
    for (const p of data.places ?? []) {
      if (!p.location || !p.displayName?.text) continue;
      if (p.businessStatus && p.businessStatus !== "OPERATIONAL") continue;
      const category = categorise(p, categories);
      if (!category) continue;
      venues.push({
        id: p.id,
        name: p.displayName.text,
        category,
        categoryLabel: p.primaryTypeDisplayName?.text ?? VENUE_CATEGORIES.find((c) => c.id === category)!.label,
        address: p.formattedAddress ?? "",
        location: { lat: p.location.latitude, lng: p.location.longitude },
        rating: p.rating,
        ratingCount: p.userRatingCount,
        website: p.websiteUri,
        phone: p.nationalPhoneNumber,
        mapsUrl: p.googleMapsUri,
      });
    }
    return venues;
  },
};
