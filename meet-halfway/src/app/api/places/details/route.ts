import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { getProviders } from "@/lib/providers";

const Body = z.object({ placeId: z.string().min(1), sessionToken: z.string().max(100).optional() });

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const location = await getProviders().geocoding.placeDetails(body.placeId, { sessionToken: body.sessionToken });
    return NextResponse.json({ location });
  } catch (e) {
    return errorResponse(e);
  }
}
