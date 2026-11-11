import type { LatLng, TravelMode, Venue } from "./types";

/** Opens the Uber app or website with the venue as drop-off. Booking stays with Uber. */
export function uberLink(venue: Venue): string {
  const u = new URL("https://m.uber.com/ul/");
  u.searchParams.set("action", "setPickup");
  u.searchParams.set("pickup", "my_location");
  u.searchParams.set("dropoff[latitude]", String(venue.location.lat));
  u.searchParams.set("dropoff[longitude]", String(venue.location.lng));
  u.searchParams.set("dropoff[nickname]", venue.name);
  if (venue.address) u.searchParams.set("dropoff[formatted_address]", venue.address);
  return u.toString();
}

const GMODE: Record<TravelMode, string> = { driving: "driving", transit: "transit", walking: "walking", cycling: "bicycling" };

export function directionsLink(origin: LatLng, destination: LatLng, mode: TravelMode): string {
  const u = new URL("https://www.google.com/maps/dir/");
  u.searchParams.set("api", "1");
  u.searchParams.set("origin", `${origin.lat},${origin.lng}`);
  u.searchParams.set("destination", `${destination.lat},${destination.lng}`);
  u.searchParams.set("travelmode", GMODE[mode]);
  return u.toString();
}
