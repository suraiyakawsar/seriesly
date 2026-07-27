import { NextResponse } from "next/server";
import { XMLParser } from "fast-xml-parser";
import { parse } from "csv-parse/sync";
import { createClient } from "@/lib/supabase/server";


// -----------------------------
// SETUP
// -----------------------------
export const dynamic = "force-dynamic";

const TMDB_KEY = process.env.TMDB_API_KEY!;
// console.log("TMDB KEY:", TMDB_KEY);

// -----------------------------
// HELPERS
// -----------------------------

function normalizeStatus(status: string): string {
    const s = status?.toLowerCase().trim();

    if (!s) return "plan_to_watch";

    if (
        s === "continuing" ||
        s === "watching" ||
        s === "up-to-date" ||
        s === "up_to_date"
    ) return "watching";

    if (s === "completed") return "completed";

    if (
        s === "not_started_yet" ||
        s === "plan" ||
        s === "watch_later"
    ) return "plan_to_watch";

    if (s === "stopped" || s === "dropped") return "dropped";

    return "plan_to_watch";
}

// -----------------------------
// TMDB SEARCH (returns id + type)
// -----------------------------
async function searchTMDB(title: string) {
    const cleanTitle = title
        ?.replace(/[:\-–]/g, " ")
        ?.replace(/\(.*?\)/g, "")
        ?.replace(/\s+/g, " ")
        ?.trim();

    if (!cleanTitle) return null;

    const tvUrl = `https://api.themoviedb.org/3/search/tv?api_key=${TMDB_KEY}&query=${encodeURIComponent(cleanTitle)}`;
    const tvRes = await fetch(tvUrl);

    if (tvRes.ok) {
        const tvData = await tvRes.json();
        if (tvData.results?.length > 0) {
            return { id: tvData.results[0].id, type: "tv" as const };
        }
    }

    const movieUrl = `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(cleanTitle)}`;
    const movieRes = await fetch(movieUrl);

    if (movieRes.ok) {
        const movieData = await movieRes.json();
        if (movieData.results?.length > 0) {
            return { id: movieData.results[0].id, type: "movie" as const };
        }
    }

    return null;
}

// -----------------------------
// TMDB DETAILS FETCH
// -----------------------------
async function getTMDBDetails(id: number, type: "tv" | "movie") {
    const url = `https://api.themoviedb.org/3/${type}/${id}?api_key=${TMDB_KEY}`;
    const res = await fetch(url);

    if (!res.ok) return null;
    return res.json();
}

// -----------------------------
// PARSERS
// -----------------------------
function parseTVTimeCSV(csvText: string) {
    const records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
    });
    // console.log("CSV FIRST ROW:", records[0]);
    return records.map((row: any) => ({
        title: row["title"] || "Unknown",
        status: normalizeStatus(row["status"]),
    }));
}

function parseMALXML(xmlText: string) {
    const parser = new XMLParser();
    const json = parser.parse(xmlText);

    const animeList = json?.myanimelist?.anime;
    if (!animeList) return [];

    const list = Array.isArray(animeList) ? animeList : [animeList];

    return list.map((anime: any) => ({
        title: anime.series_title,
        status: normalizeStatus(anime.my_status),
    }));
}

// -----------------------------
// MAIN
// -----------------------------
export async function POST(req: Request) {
    try {
        const formData = await req.formData();

        const source = formData.get("source") as string;
        const file = formData.get("file") as File | null;
        const username = formData.get("username") as string | null;

        const supabase = createClient();

        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user_id = user.id;

        let parsed: any[] = [];

        if (source === "tvtime") {
            if (!file) throw new Error("Missing CSV file");
            parsed = parseTVTimeCSV(await file.text());
        }

        else if (source === "mal") {
            let xmlText = "";

            if (file) {
                xmlText = await file.text();
            } else if (username) {
                const res = await fetch(
                    `https://myanimelist.net/malappinfo.php?u=${username}&status=all&type=anime`
                );

                if (!res.ok) throw new Error("Failed MAL fetch");
                xmlText = await res.text();
            } else {
                throw new Error("Provide file or username");
            }

            parsed = parseMALXML(xmlText);
        } else {
            throw new Error("Invalid source");
        }

        let inserted = 0;

        // console.log("PARSED:", parsed.slice(0, 5));
        // console.log("TOTAL PARSED:", parsed.length);

        // -----------------------------
        // NEW: PARALLEL BATCH PROCESSING
        // -----------------------------


        async function processItem(item: any) {
            try {
                const result = await searchTMDB(item.title);

                console.log("TITLE:", item.title, "→", result);

                if (!result) return;

                const { id: tmdb_id, type } = result;

                const details = await getTMDBDetails(tmdb_id, type);
                if (!details) return;

                // -----------------------------
                // UPSERT SHOW
                // -----------------------------
                const { error: showError } = await supabase
                    .from("shows")
                    .upsert({
                        tmdb_id,
                        title: type === "tv" ? details.name : details.title,
                        poster_path: details.poster_path,
                        first_air_year: details.first_air_date
                            ? new Date(details.first_air_date).getFullYear()
                            : details.release_date
                                ? new Date(details.release_date).getFullYear()
                                : null,
                        total_episodes: details.number_of_episodes || null,
                        status: details.status,
                        updated_at: new Date().toISOString(),
                    });

                if (showError) {
                    console.error("SHOW INSERT ERROR:", showError.message);
                    return;
                }

                // -----------------------------
                // UPSERT USER SHOW
                // -----------------------------
                const { error } = await supabase
                    .from("user_shows")
                    .upsert(
                        {
                            user_id,
                            tmdb_id,
                            watch_status: item.status,
                        },
                        {
                            onConflict: "user_id,tmdb_id",
                        }
                    );

                if (error) {
                    console.error("USER INSERT ERROR:", error.message);
                    return;
                }

                inserted++;

                // -----------------------------
                // NEW: EPISODE TRACKING
                // -----------------------------
                if (type === "tv" && item.status === "watching") {
                    const seasons = details.seasons;

                    if (!seasons || seasons.length === 0) return;

                    const firstSeason = seasons.find((s: any) => s.season_number === 1);
                    if (!firstSeason) return;

                    const episodeCount = Math.min(3, firstSeason.episode_count || 0);

                    const watchedEpisodes = Array.from({ length: episodeCount }).map((_, i) => ({
                        user_id,
                        tmdb_id,
                        season_number: 1,
                        episode_number: i + 1,
                        watched_at: new Date().toISOString(),
                    }));

                    await supabase.from("episode_progress").upsert(watchedEpisodes);
                }
            } catch (err) {
                console.error("FAILED ITEM:", item.title);
            }
        }

        const BATCH_SIZE = 10;

        for (let i = 0; i < parsed.length; i += BATCH_SIZE) {
            const batch = parsed.slice(i, i + BATCH_SIZE);

            await Promise.all(
                batch.map((item) => processItem(item))
            );
        }

        return NextResponse.json({
            success: true,
            count: inserted,
            total: parsed.length,
        });
    } catch (err: any) {
        console.error(err);

        return NextResponse.json(
            { error: err.message },
            { status: 500 }
        );
    }
}