import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { getProviders } from "@/lib/providers";

const Body = z.object({ query: z.string().trim().min(2).max(300) });

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const location = await getProviders().geocoding.geocodeText(body.query);
    if (!location) return NextResponse.json({ error: `We could not find "${body.query}". Try a more specific address or place name.` }, { status: 404 });
    return NextResponse.json({ location });
  } catch (e) {
    return errorResponse(e);
  }
}
