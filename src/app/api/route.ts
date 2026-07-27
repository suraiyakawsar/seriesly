// import { NextRequest, NextResponse } from "next/server";
// import { XMLParser } from "fast-xml-parser";
// import { createClient } from "@/lib/supabase/server";

// export async function POST(req: NextRequest) {
//   try {
//     const supabase = await createClient();
//     const {
//       data: { user },
//     } = await supabase.auth.getUser();

//     if (!user) {
//       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//     }

//     const formData = await req.formData();
//     const source = formData.get("source") as string;

//     if (source === "mal") {
//       const username = formData.get("username") as string | null;
//       const file = formData.get("file") as File | null;

//       let animeList: Array<{ title: string; status: string; score?: number }> =
//         [];

//       // 1. Handle Username Import via Jikan API (Public MAL API)
//       if (username) {
//         const jikanRes = await fetch(
//           `https://api.jikan.moe/v4/users/${encodeURIComponent(username)}/animelist`,
//         );
//         if (!jikanRes.ok) {
//           return NextResponse.json(
//             { error: "Failed to fetch MyAnimeList user library." },
//             { status: 400 },
//           );
//         }
//         const jikanData = await jikanRes.json();
//         animeList = (jikanData.data || []).map((item: any) => ({
//           title: item.anime.title,
//           status: item.watching_status,
//           score: item.score,
//         }));
//       }
//       // 2. Handle File Upload Import (.xml)
//       else if (file) {
//         const text = await file.text();
//         const parser = new XMLParser();
//         const parsed = parser.parse(text);

//         const rawAnime = parsed?.myanimelist?.anime || [];
//         const items = Array.isArray(rawAnime) ? rawAnime : [rawAnime];

//         animeList = items.map((item: any) => ({
//           title: item.series_title,
//           status: item.my_status,
//           score: item.my_score,
//         }));
//       } else {
//         return NextResponse.json(
//           { error: "Provide a username or upload a file." },
//           { status: 400 },
//         );
//       }

//       if (animeList.length === 0) {
//         return NextResponse.json({
//           count: 0,
//           message: "No anime found to import.",
//         });
//       }

//       // 3. Match Titles to TMDB & Insert into Supabase
//       let successCount = 0;
//       const apiKey = process.env.TMDB_API_KEY;

//       for (const anime of animeList.slice(0, 50)) {
//         // Process batch
//         try {
//           // Search TMDB for the Anime title
//           const tmdbRes = await fetch(
//             `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&query=${encodeURIComponent(
//               anime.title,
//             )}`,
//           );
//           if (!tmdbRes.ok) continue;

//           const tmdbData = await tmdbRes.json();
//           const match = tmdbData.results?.[0];

//           if (match) {
//             // Upsert into show database table
//             await supabase.from("shows").upsert({
//               tmdb_id: match.id,
//               title: match.name,
//               poster_path: match.poster_path,
//               first_air_year: match.first_air_date
//                 ? new Date(match.first_air_date).getFullYear()
//                 : null,
//             });

//             // Add item to user library/history
//             await supabase.from("user_shows").upsert({
//               user_id: user.id,
//               tmdb_id: match.id,
//               status: mapMalStatusToLocal(anime.status),
//               rating: anime.score || null,
//               updated_at: new Date().toISOString(),
//             });

//             successCount++;
//           }
//         } catch (e) {
//           console.error(`Failed to map ${anime.title}:`, e);
//         }
//       }

//       return NextResponse.json({ count: successCount });
//     }

//     return NextResponse.json(
//       { error: "Unsupported import source" },
//       { status: 400 },
//     );
//   } catch (err: any) {
//     console.error("Import API Error:", err);
//     return NextResponse.json(
//       { error: err.message || "Import failed" },
//       { status: 500 },
//     );
//   }
// }

// // Helper to map MAL status codes to local database status values
// function mapMalStatusToLocal(malStatus: string | number) {
//   const str = String(malStatus).toLowerCase();
//   if (str.includes("completed") || str === "2") return "completed";
//   if (str.includes("watching") || str === "1") return "watching";
//   if (str.includes("plan") || str === "6") return "plan_to_watch";
//   if (str.includes("dropped") || str === "4") return "dropped";
//   return "watching";
// }

// // Helper to fetch metadata from AniList using MAL ID
// async function getAniListMetadata(malId: number) {
//   const query = `
//     query ($malId: Int) {
//       Media(idMal: $malId, type: ANIME) {
//         title {
//           romaji
//           english
//           native
//         }
//         format
//       }
//     }
//   `;

//   try {
//     const res = await fetch("https://graphql.anilist.co", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ query, variables: { malId } }),
//     });

//     if (!res.ok) return null;
//     const json = await res.json();
//     return json?.data?.Media || null;
//   } catch (err) {
//     return null;
//   }
// }

// // Resolver: Tries Romaji -> English -> TMDB Movie Search
// async function resolveTmdbShow(
//   primaryTitle: string,
//   englishTitle?: string,
//   isMovieFormat?: boolean,
// ) {
//   const apiKey = process.env.TMDB_API_KEY;

//   const search = async (title: string, type: "tv" | "movie") => {
//     const res = await fetch(
//       `https://api.themoviedb.org/3/search/${type}?api_key=${apiKey}&query=${encodeURIComponent(
//         title,
//       )}`,
//     );
//     if (!res.ok) return null;
//     const data = await res.json();
//     return data.results?.[0] || null;
//   };

//   const targetType = isMovieFormat ? "movie" : "tv";

//   // 1. Search primary title (Romaji)
//   let match = await search(primaryTitle, targetType);
//   if (match) return { match, type: targetType };

//   // 2. Search English title if available
//   if (englishTitle && englishTitle !== primaryTitle) {
//     match = await search(englishTitle, targetType);
//     if (match) return { match, type: targetType };
//   }

//   // 3. Swap search type fallback (e.g. if MAL marked it TV but TMDB lists as Movie)
//   const fallbackType = targetType === "tv" ? "movie" : "tv";
//   match = await search(primaryTitle, fallbackType);
//   if (match) return { match, type: fallbackType };

//   return null;
// }

// import { NextRequest, NextResponse } from "next/server";
// import { XMLParser } from "fast-xml-parser";
// import { createClient } from "@/lib/supabase/server";

// // -------------------------------------------------------------
// // HELPER FUNCTIONS (Placed above POST to resolve TypeScript scope)
// // -------------------------------------------------------------

// // Helper to fetch metadata from AniList using MAL ID
// async function getAniListMetadata(malId: number) {
//   const query = `
//     query ($malId: Int) {
//       Media(idMal: $malId, type: ANIME) {
//         title {
//           romaji
//           english
//           native
//         }
//         format
//       }
//     }
//   `;

//   try {
//     const res = await fetch("https://graphql.anilist.co", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ query, variables: { malId } }),
//     });

//     if (!res.ok) return null;
//     const json = await res.json();
//     return json?.data?.Media || null;
//   } catch (err) {
//     return null;
//   }
// }

// // Resolver: Tries Romaji -> English -> TMDB Movie Search
// async function resolveTmdbShow(
//   primaryTitle: string,
//   englishTitle?: string,
//   isMovieFormat?: boolean,
// ) {
//   const apiKey = process.env.TMDB_API_KEY;

//   const search = async (title: string, type: "tv" | "movie") => {
//     const res = await fetch(
//       `https://api.themoviedb.org/3/search/${type}?api_key=${apiKey}&query=${encodeURIComponent(
//         title,
//       )}`,
//     );
//     if (!res.ok) return null;
//     const data = await res.json();
//     return data.results?.[0] || null;
//   };

//   const targetType = isMovieFormat ? "movie" : "tv";

//   // 1. Search primary title (Romaji)
//   let match = await search(primaryTitle, targetType);
//   if (match) return { match, type: targetType };

//   // 2. Search English title if available
//   if (englishTitle && englishTitle !== primaryTitle) {
//     match = await search(englishTitle, targetType);
//     if (match) return { match, type: targetType };
//   }

//   // 3. Swap search type fallback
//   const fallbackType = targetType === "tv" ? "movie" : "tv";
//   match = await search(primaryTitle, fallbackType);
//   if (match) return { match, type: fallbackType };

//   return null;
// }

// function mapMalStatusToLocal(malStatus: string | number) {
//   const str = String(malStatus).toLowerCase();
//   if (str.includes("completed") || str === "2") return "completed";
//   if (str.includes("watching") || str === "1") return "watching";
//   if (str.includes("plan") || str === "6") return "plan_to_watch";
//   if (str.includes("dropped") || str === "4") return "dropped";
//   return "watching";
// }

// // -------------------------------------------------------------
// // MAIN API ROUTE
// // -------------------------------------------------------------

// export async function POST(req: NextRequest) {
//   try {
//     const supabase = await createClient();
//     const {
//       data: { user },
//     } = await supabase.auth.getUser();

//     if (!user) {
//       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//     }

//     const formData = await req.formData();
//     const source = formData.get("source") as string;

//     if (source !== "mal") {
//       return NextResponse.json(
//         { error: "Unsupported import source" },
//         { status: 400 },
//       );
//     }

//     const username = formData.get("username") as string | null;
//     const file = formData.get("file") as File | null;

//     let rawAnimeList: Array<{
//       malId?: number;
//       title: string;
//       status: string | number;
//       score?: number;
//     }> = [];

//     // 1. Parse Input Source
//     if (username) {
//       const query = `
//     query ($username: String) {
//       MediaListCollection(userName: $username, type: ANIME) {
//         lists {
//           entries {
//             media {
//               idMal
//               title {
//                 romaji
//                 english
//               }
//               format
//             }
//             status
//             score
//           }
//         }
//       }
//     }
//   `;

//       const aniRes = await fetch("https://graphql.anilist.co", {
//         method: "POST", // Must be POST
//         headers: {
//           "Content-Type": "application/json",
//           Accept: "application/json",
//         },
//         body: JSON.stringify({
//           query,
//           variables: { username },
//         }),
//       });

//       const aniData = await aniRes.json();

//       if (!aniRes.ok || aniData.errors) {
//         const errorMsg =
//           aniData.errors?.[0]?.message || "User not found or list is private.";
//         return NextResponse.json({ error: errorMsg }, { status: 400 });
//       }

//       const lists = aniData?.data?.MediaListCollection?.lists || [];

//       for (const list of lists) {
//         for (const entry of list.entries) {
//           if (entry.media) {
//             rawAnimeList.push({
//               malId: entry.media.idMal,
//               title: entry.media.title.romaji || entry.media.title.english,
//               status: entry.status,
//               score: entry.score,
//             });
//           }
//         }
//       }
//     } else if (file) {
//       const text = await file.text();
//       const parser = new XMLParser();
//       const parsed = parser.parse(text);
//       const rawAnime = parsed?.myanimelist?.anime || [];
//       const items = Array.isArray(rawAnime) ? rawAnime : [rawAnime];

//       rawAnimeList = items.map((item: any) => ({
//         malId: item.series_animedb_id
//           ? Number(item.series_animedb_id)
//           : undefined,
//         title: item.series_title,
//         status: item.my_status,
//         score: item.my_score,
//       }));
//     } else {
//       return NextResponse.json(
//         { error: "Provide a MAL username or XML file." },
//         { status: 400 },
//       );
//     }

//     if (rawAnimeList.length === 0) {
//       return NextResponse.json({
//         count: 0,
//         message: "No anime found to import.",
//       });
//     }

//     // 2. Map & Import Pipeline
//     let successCount = 0;

//     for (const anime of rawAnimeList) {
//       try {
//         let primaryTitle = anime.title;
//         let englishTitle: string | undefined;
//         let isMovie = false;

//         if (anime.malId) {
//           const aniData = await getAniListMetadata(anime.malId);
//           if (aniData) {
//             primaryTitle = aniData.title?.romaji || anime.title;
//             englishTitle = aniData.title?.english;
//             isMovie = aniData.format === "MOVIE";
//           }
//         }

//         const resolved = await resolveTmdbShow(
//           primaryTitle,
//           englishTitle,
//           isMovie,
//         );

//         if (resolved) {
//           const { match } = resolved;
//           const title = match.name || match.title;
//           const releaseDate = match.first_air_date || match.release_date;

//           await supabase.from("shows").upsert({
//             tmdb_id: match.id,
//             title,
//             poster_path: match.poster_path,
//             first_air_year: releaseDate
//               ? new Date(releaseDate).getFullYear()
//               : null,
//           });

//           await supabase.from("user_shows").upsert({
//             user_id: user.id,
//             tmdb_id: match.id,
//             status: mapMalStatusToLocal(anime.status),
//             rating: anime.score || null,
//             updated_at: new Date().toISOString(),
//           });

//           successCount++;
//         }
//       } catch (e) {
//         console.error(`Failed to map ${anime.title}:`, e);
//       }
//     }

//     return NextResponse.json({ count: successCount });
//   } catch (err: any) {
//     console.error("Import API Error:", err);
//     return NextResponse.json(
//       { error: err.message || "Import failed" },
//       { status: 500 },
//     );
//   }
// }

import { NextRequest, NextResponse } from "next/server";
import { XMLParser } from "fast-xml-parser";
import { createClient } from "@/lib/supabase/server";

// ---------- Shared helpers ----------
function mapMalStatusToLocal(malStatus: string | number) {
  const str = String(malStatus).toLowerCase();
  if (str.includes("completed") || str === "2") return "completed";
  if (str.includes("watching") || str === "1") return "watching";
  if (str.includes("plan") || str === "6") return "plan_to_watch";
  if (str.includes("dropped") || str === "4") return "dropped";
  return "watching";
}

function mapTvTimeStatus(status: string): string {
  if (status === "up_to_date") return "watching";
  if (status === "not_started_yet") return "plan_to_watch";
  return "plan_to_watch";
}

// Clean TV Time titles (remove (KR), (2014) etc.)
function cleanTvTimeTitle(title: string) {
  return title.replace(/\s*\((?:KR|JP|CN|US|UK)\)\s*$/i, "").replace(/\s*\(\d{4}\)\s*$/, "").trim();
}

// ---------- TMDB search ----------
async function searchTmdbShow(title: string) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) throw new Error("TMDB_API_KEY missing");

  const res = await fetch(
    `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&query=${encodeURIComponent(title)}`
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data.results?.[0] || null;
}

// ---------- MAL metadata fetch ----------
async function getAniListMetadata(malId: number) {
  const query = `
    query ($malId: Int) {
      Media(idMal: $malId, type: ANIME) {
        title { romaji english }
        format
      }
    }
  `;
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { malId } }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.Media || null;
  } catch {
    return null;
  }
}

// ---------- MAIN POST ----------
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const source = formData.get("source") as string;

    // ---------- MAL IMPORT ----------
    if (source === "mal") {
      const username = formData.get("username") as string | null;
      const file = formData.get("file") as File | null;

      let rawAnimeList: Array<{
        malId?: number;
        title: string;
        status: string | number;
        score?: number;
      }> = [];

      if (username) {
        // AniList GraphQL query
        const query = `
          query ($username: String) {
            MediaListCollection(userName: $username, type: ANIME) {
              lists {
                entries {
                  media { idMal title { romaji english } format }
                  status score
                }
              }
            }
          }
        `;
        const res = await fetch("https://graphql.anilist.co", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query, variables: { username } }),
        });
        const data = await res.json();
        if (!res.ok || data.errors) {
          const msg = data.errors?.[0]?.message || "User not found or list private.";
          return NextResponse.json({ error: msg }, { status: 400 });
        }
        const lists = data?.data?.MediaListCollection?.lists || [];
        for (const list of lists) {
          for (const entry of list.entries) {
            if (entry.media) {
              rawAnimeList.push({
                malId: entry.media.idMal,
                title: entry.media.title.romaji || entry.media.title.english,
                status: entry.status,
                score: entry.score,
              });
            }
          }
        }
      } else if (file) {
        const text = await file.text();
        const parser = new XMLParser();
        const parsed = parser.parse(text);
        const rawAnime = parsed?.myanimelist?.anime || [];
        const items = Array.isArray(rawAnime) ? rawAnime : [rawAnime];
        rawAnimeList = items.map((item: any) => ({
          malId: item.series_animedb_id ? Number(item.series_animedb_id) : undefined,
          title: item.series_title,
          status: item.my_status,
          score: item.my_score,
        }));
      } else {
        return NextResponse.json(
          { error: "Provide a MAL username or XML file." },
          { status: 400 }
        );
      }

      if (rawAnimeList.length === 0) {
        return NextResponse.json({ count: 0, message: "No anime found." });
      }

      let successCount = 0;
      for (const anime of rawAnimeList) {
        try {
          let primaryTitle = anime.title;
          let englishTitle: string | undefined;
          let isMovie = false;

          if (anime.malId) {
            const aniData = await getAniListMetadata(anime.malId);
            if (aniData) {
              primaryTitle = aniData.title?.romaji || anime.title;
              englishTitle = aniData.title?.english;
              isMovie = aniData.format === "MOVIE";
            }
          }

          // Resolver tries Romaji → English → fallback movie/TV
          const resolved = await resolveTmdbShow(primaryTitle, englishTitle, isMovie);
          if (!resolved) continue;

          const { match, type } = resolved;
          const title = match.name || match.title;
          const releaseDate = match.first_air_date || match.release_date;

          await supabase.from("shows").upsert({
            tmdb_id: match.id,
            title,
            poster_path: match.poster_path,
            first_air_year: releaseDate ? new Date(releaseDate).getFullYear() : null,
          });

          await supabase.from("user_shows").upsert({
            user_id: user.id,
            tmdb_id: match.id,
            status: mapMalStatusToLocal(anime.status),
            rating: anime.score || null,
            updated_at: new Date().toISOString(),
          });

          successCount++;
        } catch (e) {
          console.error(`Failed to map ${anime.title}:`, e);
        }
      }

      return NextResponse.json({ count: successCount });
    }

    // ---------- TVTIME IMPORT ----------
    if (source === "tvtime") {
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No TVTime JSON file provided." }, { status: 400 });
      }

      const text = await file.text();
      let seriesData: any[];
      try {
        seriesData = JSON.parse(text);
        if (!Array.isArray(seriesData)) {
          // If it's a single object, wrap it
          seriesData = [seriesData];
        }
      } catch {
        return NextResponse.json({ error: "Invalid JSON file." }, { status: 400 });
      }

      let importedCount = 0;

      for (const series of seriesData) {
        try {
          const title = series.title;
          const cleaned = cleanTvTimeTitle(title);
          const tmdbShow = await searchTmdbShow(cleaned);
          if (!tmdbShow) continue;

          const tmdbId = tmdbShow.id;

          // Insert show
          await supabase.from("shows").upsert({
            tmdb_id: tmdbId,
            title: tmdbShow.name || title,
            poster_path: tmdbShow.poster_path || null,
            first_air_year: tmdbShow.first_air_date
              ? new Date(tmdbShow.first_air_date).getFullYear()
              : null,
          });

          // Insert user_show
          await supabase.from("user_shows").upsert({
            user_id: user.id,
            tmdb_id: tmdbId,
            status: mapTvTimeStatus(series.status),
            updated_at: new Date().toISOString(),
          });

          // Insert watched episodes
          const watchedEpisodes: any[] = [];
          for (const season of series.seasons || []) {
            for (const ep of season.episodes || []) {
              if (ep.is_watched) {
                watchedEpisodes.push({
                  user_id: user.id,
                  tmdb_id: tmdbId,
                  season_number: season.number,
                  episode_number: ep.number,
                  watched_at: ep.watched_at || new Date().toISOString(),
                });
              }
            }
          }

          if (watchedEpisodes.length > 0) {
            for (let i = 0; i < watchedEpisodes.length; i += 200) {
              await supabase.from("episode_progress").upsert(watchedEpisodes.slice(i, i + 200));
            }
          }

          importedCount++;
        } catch (e) {
          console.error(`Failed to import ${series.title}:`, e);
        }
      }

      return NextResponse.json({ count: importedCount });
    }

    // Unknown source
    return NextResponse.json({ error: "Unsupported import source" }, { status: 400 });
  } catch (err: any) {
    console.error("Import API Error:", err);
    return NextResponse.json(
      { error: err.message || "Import failed" },
      { status: 500 }
    );
  }
}

// ---------- Additional helper for MAL resolving ----------
// (this was defined in your original code; I'm including it here for completeness)
async function resolveTmdbShow(
  primaryTitle: string,
  englishTitle?: string,
  isMovieFormat?: boolean
) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return null;

  const search = async (title: string, type: "tv" | "movie") => {
    const res = await fetch(
      `https://api.themoviedb.org/3/search/${type}?api_key=${apiKey}&query=${encodeURIComponent(title)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.results?.[0] || null;
  };

  const targetType = isMovieFormat ? "movie" : "tv";

  let match = await search(primaryTitle, targetType);
  if (match) return { match, type: targetType };

  if (englishTitle && englishTitle !== primaryTitle) {
    match = await search(englishTitle, targetType);
    if (match) return { match, type: targetType };
  }

  const fallbackType = targetType === "tv" ? "movie" : "tv";
  match = await search(primaryTitle, fallbackType);
  if (match) return { match, type: fallbackType };

  return null;
}