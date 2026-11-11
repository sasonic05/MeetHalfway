import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { getProviders } from "@/lib/providers";
import type { RouteLeg } from "@/lib/types";

const Body = z.object({
  destination: z.object({ lat: z.number(), lng: z.number() }),
  participants: z
    .array(
      z.object({
        id: z.string().min(1),
        mode: z.enum(["driving", "transit", "walking", "cycling"]),
        location: z.object({ lat: z.number(), lng: z.number() }),
      }),
    )
    .min(1)
    .max(8),
});

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const { routing } = getProviders();
    const legs: RouteLeg[] = await Promise.all(
      body.participants.map(async (p) => {
        try {
          const r = await routing.route(p.location, body.destination, p.mode);
          return { participantId: p.id, kind: r.ok ? "route" : "unavailable", ...r } as RouteLeg;
        } catch (e) {
          return { participantId: p.id, kind: "unavailable", trafficAware: false, reason: e instanceof Error ? e.message : "Routing failed" };
        }
      }),
    );
    return NextResponse.json({ legs });
  } catch (e) {
    return errorResponse(e);
  }
}
