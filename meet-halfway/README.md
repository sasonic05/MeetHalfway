# Meet Halfway

Worldwide meeting-point finder. Ranks real venues by how fairly travel time is shared between participants, using each person's own transport mode.

## Setup

1. Create a Google Cloud project with billing and enable: **Maps JavaScript API**, **Places API (New)**, **Routes API**, **Geocoding is done through Places, so no separate Geocoding API is needed.
2. Create two API keys:
   - Server key: restricted to Places API (New), Routes API. No referrer restriction.
   - Browser key: restricted to Maps JavaScript API and your site's HTTP referrers.
3. Copy `.env.example` to `.env.local` and fill both keys.
4. `npm install && npm run dev`, then open http://localhost:3000.

## Architecture

```
src/lib/types.ts                 shared domain types
src/lib/providers/types.ts       Geocoding / Places / Routing interfaces
src/lib/providers/google/*       Google Maps Platform implementations
src/lib/providers/index.ts       the one place to swap providers
src/lib/meeting/candidates.ts    candidate meeting areas (centroid is only one of them)
src/lib/meeting/fairness.ts      ranking: spread first, average second
src/lib/meeting/engine.ts        orchestration: areas -> venues -> ranked results
src/app/api/*                    server routes; the server key never reaches the browser
src/components/*                 UI: participants, location search, transport, map, results
src/hooks/useMeeting.ts          meeting state (saved in localStorage; ready for shared meetings later)
```

## How ranking works

1. Geocode every participant.
2. Generate up to 20 candidate areas: the spherical centroid, points shifted toward each person, pairwise midpoints, and a ring around the centre.
3. Ask the routing provider for real travel times from everyone to every candidate (one request per transport mode).
4. Keep the three fairest areas, search real venues around them in the selected categories.
5. Get real travel times from everyone to every venue, rank by `spread + 0.5 × average`. Venues not reachable by everyone are listed last and marked.

Driving uses traffic-aware routing at the time of the search. Transit, walking and cycling are not traffic based and the UI says so. If a transit route does not exist, it is reported as unavailable, never replaced with a driving time.

## Limits

- Google Routes API matrix: 625 elements per request (100 for transit). The engine chunks requests accordingly.
- Transit coverage depends on Google's data for the region.
- Place ratings, phone numbers and websites are shown only when Google returns them.
