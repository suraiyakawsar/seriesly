import { NextRequest, NextResponse } from "next/server";
import { getShowDetails } from "@/lib/tmdb";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const tmdbId = Number(params.id);
  if (!tmdbId) {
    return NextResponse.json({ error: "Invalid show id" }, { status: 400 });
  }
  try {
    const show = await getShowDetails(tmdbId);
    return NextResponse.json(show);
  } catch (err) {
    return NextResponse.json({ error: "TMDB fetch failed" }, { status: 502 });
  }
}
