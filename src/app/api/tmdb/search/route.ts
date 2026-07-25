import { NextRequest, NextResponse } from "next/server";
import { searchShows } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const query = searchParams.get("q") || "";
  const genre = searchParams.get("genre");
  const mode = searchParams.get("mode");

  const TMDB_API_KEY = process.env.TMDB_API_KEY;

  try {
    // -------------------------------------------------------------
    // 1. ✨ VIBE SEARCH (Powered by Groq)
    // -------------------------------------------------------------
    if (mode === "vibe" && query) {
      const GROQ_API_KEY = process.env.GROQ_API_KEY;

      if (!GROQ_API_KEY) {
        console.error("❌ GROQ_API_KEY is missing in .env.local");
        return NextResponse.json(
          { error: "GROQ_API_KEY environment variable is missing" },
          { status: 500 },
        );
      }

      try {
        const groqRes = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${GROQ_API_KEY}`,
            },
            body: JSON.stringify({
              model: "llama-3.3-70b-versatile",
              response_format: { type: "json_object" }, // Enforces pure JSON output
              temperature: 0.5,
              messages: [
                {
                  role: "system",
                  content:
                    'You are a TV show recommendation engine. Return strictly a JSON object with a single key \'shows\' containing an array of up to 6 exact real TV show titles matching the user\'s description/vibe. Example format: {"shows": ["Show 1", "Show 2"]}',
                },
                {
                  role: "user",
                  content: `Recommend shows matching this vibe: "${query}"`,
                },
              ],
            }),
          },
        );

        if (groqRes.ok) {
          const groqData = await groqRes.json();
          const rawContent = groqData.choices?.[0]?.message?.content || "{}";

          console.log("🤖 Groq raw response:", rawContent);

          const parsed = JSON.parse(rawContent);
          const recommendedTitles: string[] = parsed.shows || [];

          // Search TMDB for each show title recommended by Groq
          const showPromises = recommendedTitles.map(async (title) => {
            try {
              const results = await searchShows(title);
              return results?.[0] || null; // Return top match from TMDB
            } catch {
              return null;
            }
          });

          const matchedShows = (await Promise.all(showPromises)).filter(
            Boolean,
          );

          if (matchedShows.length > 0) {
            return NextResponse.json({ results: matchedShows });
          }
        } else {
          const errText = await groqRes.text();
          console.error(`❌ Groq API Error (${groqRes.status}):`, errText);
        }
      } catch (aiErr) {
        console.error("⚠️ Groq Processing Error:", aiErr);
      }

      // Fallback: If AI fails or returns empty, do normal keyword search
      const fallbackResults = await searchShows(query);
      return NextResponse.json({ results: fallbackResults || [] });
    }

    // -------------------------------------------------------------
    // 2. GENRE-ONLY DISCOVERY
    // -------------------------------------------------------------
    if (!query && genre) {
      const discoverUrl = `https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_API_KEY}&with_genres=${genre}&sort_by=popularity.desc`;
      const res = await fetch(discoverUrl);
      const data = await res.json();

      return NextResponse.json({ results: data.results || [] });
    }

    // -------------------------------------------------------------
    // 3. STANDARD KEYWORD SEARCH
    // -------------------------------------------------------------
    if (query) {
      let rawResults = await searchShows(query);

      // Extract array if searchShows returns TMDB object response directly
      let results = Array.isArray(rawResults)
        ? rawResults
        : rawResults?.results || [];

      if (genre && Array.isArray(results)) {
        const targetGenreId = parseInt(genre, 10);
        results = results.filter((show: any) =>
          show.genre_ids?.includes(targetGenreId),
        );
      }

      return NextResponse.json({ results: results || [] });
    }

    return NextResponse.json({ results: [] });
  } catch (err) {
    console.error("❌ Search API Route Error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Search failed" },
      { status: 500 },
    );
  }
}
