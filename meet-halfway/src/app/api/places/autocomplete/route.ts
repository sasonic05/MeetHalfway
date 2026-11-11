import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { getProviders } from "@/lib/providers";

const Body = z.object({
  input: z.string().trim().min(1).max(200),
  sessionToken: z.string().max(100).optional(),
  bias: z.object({ lat: z.number(), lng: z.number() }).optional(),
});

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const suggestions = await getProviders().geocoding.autocomplete(body.input, {
      sessionToken: body.sessionToken,
      bias: body.bias,
    });
    return NextResponse.json({ suggestions });
  } catch (e) {
    return errorResponse(e);
  }
}
