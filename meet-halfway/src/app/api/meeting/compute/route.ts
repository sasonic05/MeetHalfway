import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { computeMeeting } from "@/lib/meeting/engine";
import { getProviders } from "@/lib/providers";
import { VENUE_CATEGORIES } from "@/lib/types";

const Body = z.object({
  participants: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().max(80),
        mode: z.enum(["driving", "transit", "walking", "cycling"]),
        location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
      }),
    )
    .min(2, "Add at least two participants with locations.")
    .max(8),
  categories: z.array(z.enum(VENUE_CATEGORIES.map((c) => c.id) as [string, ...string[]])).min(1, "Pick at least one venue type."),
});

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
    }
    const result = await computeMeeting(getProviders(), parsed.data as never);
    return NextResponse.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
