// import Image from "next/image";
// import { getShowDetails, getSeasonDetails, posterUrl } from "@/lib/tmdb";
// import { createClient } from "@/lib/supabase/server";
// import ShowTracker from "./ShowTracker";

// export const dynamic = "force-dynamic";

// export default async function ShowPage({ params }: { params: { id: string } }) {
//   const tmdbId = Number(params.id);
//   const show = await getShowDetails(tmdbId);

//   const seasons = (show.seasons ?? []).filter((s: any) => s.season_number > 0);
//   const seasonDetails = await Promise.all(
//     seasons.map((s: any) => getSeasonDetails(tmdbId, s.season_number)),
//   );

//   const supabase = createClient();
//   const {
//     data: { user },
//   } = await supabase.auth.getUser();

//   let watchedEpisodes: { season_number: number; episode_number: number }[] = [];
//   let currentStatus: string | null = null;
//   let currentFavorite = false;
//   let currentRating: number | null = null;

//   if (user) {
//     const { data: progress } = await supabase
//       .from("episode_progress")
//       .select("season_number, episode_number")
//       .eq("user_id", user.id)
//       .eq("tmdb_id", tmdbId);
//     watchedEpisodes = progress ?? [];

//     const { data: tracked } = await supabase
//       .from("user_shows")
//       .select("watch_status, is_favorite, rating")
//       .eq("user_id", user.id)
//       .eq("tmdb_id", tmdbId)
//       .maybeSingle();
//     currentStatus = tracked?.watch_status ?? null;
//     currentFavorite = tracked?.is_favorite ?? false;
//     currentRating = tracked?.rating != null ? Number(tracked.rating) : null;
//   }

//   const poster = posterUrl(show.poster_path, "w500");
//   const totalEpisodeCount = seasonDetails.reduce(
//     (total, season) => total + (season.episodes?.length || 0),
//     0,
//   );
//   const percentWatched =
//     totalEpisodeCount > 0
//       ? Math.round((watchedEpisodes.length / totalEpisodeCount) * 100)
//       : 0;
//   const genres = (show.genres ?? []).map((g: any) => g.name).join(" · ");
//   const network = show.networks?.[0]?.name;

//   return (
//     <div className="pt-10">
//       <div className="flex gap-6 mb-10">
//         <div className="w-40 shrink-0 rounded-lg overflow-hidden aspect-[2/3] bg-[var(--card)] relative">
//           {poster && (
//             <Image src={poster} alt={show.name} fill className="object-cover" />
//           )}
//         </div>
//         <div>
//           <h1 className="font-display italic text-3xl mb-2">{show.name}</h1>
//           <p className="text-sm text-[var(--text)] mb-1">
//             {show.first_air_date?.slice(0, 4)} · {show.status}
//             {network ? ` · ${network}` : ""}
//           </p>
//           {genres && (
//             <p className="tape-counter text-xs uppercase tracking-wide text-[var(--accent)] mb-3">
//               {genres}
//             </p>
//           )}
//           <p className="text-sm max-w-xl text-[var(--text)] mb-4">
//             {show.overview}
//           </p>
//           <div className="flex items-center gap-4 text-sm">
//             {show.vote_average > 0 && (
//               <span className="tape-counter text-[var(--text)]">
//                 ★ {show.vote_average.toFixed(1)}
//               </span>
//             )}
//             {user && totalEpisodeCount > 0 && (
//               <span className="tape-counter text-[var(--accent)]">
//                 {watchedEpisodes.length}/{totalEpisodeCount} episodes ·{" "}
//                 {percentWatched}% through
//               </span>
//             )}
//           </div>
//         </div>
//       </div>

//       {user ? (
//         <ShowTracker
//           tmdbId={tmdbId}
//           title={show.name}
//           posterPath={show.poster_path}
//           initialStatus={currentStatus}
//           initialFavorite={currentFavorite}
//           initialRating={currentRating}
//           seasons={seasonDetails.map((s: any) => ({
//             season_number: s.season_number,
//             episodes: s.episodes.map((e: any) => ({
//               episode_number: e.episode_number,
//               name: e.name,
//             })),
//           }))}
//           initialWatched={watchedEpisodes}
//         />
//       ) : (
//         <p className="text-sm text-[var(--text)]">
//           <a href="/login" className="text-[var(--accent)] hover:underline">
//             Log in
//           </a>{" "}
//           to track episodes for this show.
//         </p>
//       )}
//     </div>
//   );
// }

import Image from "next/image";
import { notFound } from "next/navigation";
import {
  getShowDetails,
  getSeasonDetails,
  getWatchProviders,
  posterUrl,
  backdropUrl,
} from "@/lib/tmdb";
import { createClient } from "@/lib/supabase/server";
import ShowTracker from "./ShowTracker";

export const dynamic = "force-dynamic";

export default async function ShowPage({ params }: { params: { id: string } }) {
  const tmdbId = Number(params.id);

  if (isNaN(tmdbId) || tmdbId <= 0) {
    notFound();
  }

  const show = await getShowDetails(tmdbId);

  // Safely trigger Next.js 404 page if show doesn't exist on TMDB
  if (!show) {
    notFound();
  }

  // Fetch season details safely
  const watchProviders = await getWatchProviders(tmdbId);
  const seasons = (show.seasons ?? []).filter((s: any) => s.season_number > 0);

  const seasonDetails = (
    await Promise.all(
      seasons.map((s: any) => getSeasonDetails(tmdbId, s.season_number)),
    )
  ).filter(Boolean); // Filter out any failed season fetches

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let watchedEpisodes: { season_number: number; episode_number: number }[] = [];
  let currentStatus: string | null = null;
  let currentFavorite = false;
  let currentRating: number | null = null;

  if (user) {
    const { data: progress } = await supabase
      .from("episode_progress")
      .select("season_number, episode_number")
      .eq("user_id", user.id)
      .eq("tmdb_id", tmdbId);
    watchedEpisodes = progress ?? [];

    const { data: tracked } = await supabase
      .from("user_shows")
      .select("watch_status, is_favorite, rating")
      .eq("user_id", user.id)
      .eq("tmdb_id", tmdbId)
      .maybeSingle();

    currentStatus = tracked?.watch_status ?? null;
    currentFavorite = tracked?.is_favorite ?? false;
    currentRating = tracked?.rating != null ? Number(tracked.rating) : null;
  }

  const poster = posterUrl(show.poster_path, "w500");
  const backdrop = backdropUrl(show.backdrop_path, "w1280");

  const totalEpisodeCount = seasonDetails.reduce(
    (total, season) => total + (season.episodes?.length || 0),
    0,
  );
  const percentWatched =
    totalEpisodeCount > 0
      ? Math.round((watchedEpisodes.length / totalEpisodeCount) * 100)
      : 0;
  const genres = (show.genres ?? []).map((g: any) => g.name).join(" · ");
  const network = show.networks?.[0]?.name;

  // Deduplicate watch providers by name
  const uniqueProviders = watchProviders.filter(
    (provider: any, index: number, self: any[]) =>
      index ===
      self.findIndex((p: any) => p.provider_name === provider.provider_name),
  );

  return (
    <div className="relative pt-10 min-h-screen">
      {/* BACKDROP */}
      {backdrop && (
        <div className="absolute top-0 left-0 right-0 h-80 sm:h-96 w-full -z-10 overflow-hidden pointer-events-none">
          <Image
            src={backdrop}
            alt={show.name}
            fill
            priority
            className="object-cover object-top opacity-20 blur-[1px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--background)]/80 to-[var(--background)]" />
        </div>
      )}

      {/* 1ST HEADER DESIGN (YOUR PREFERRED TOP SECTION) */}
      <div className="flex gap-6 mb-8">
        <div className="w-40 shrink-0 rounded-lg overflow-hidden aspect-[2/3] bg-[var(--card)] relative shadow-xl border border-white/10">
          {poster && (
            <Image src={poster} alt={show.name} fill className="object-cover" />
          )}
        </div>
        <div className="flex-1">
          <h1 className="font-display italic text-3xl mb-2">{show.name}</h1>
          <p className="text-sm text-[var(--text)] mb-1">
            {show.first_air_date?.slice(0, 4)} · {show.status}
            {network ? ` · ${network}` : ""}
          </p>
          {genres && (
            <p className="tape-counter text-xs uppercase tracking-wide text-[var(--accent)] mb-3">
              {genres}
            </p>
          )}
          <p className="text-sm max-w-xl text-[var(--text)] mb-4">
            {show.overview}
          </p>

          <div className="flex items-center gap-4 text-sm mb-3">
            {show.vote_average > 0 && (
              <span className="tape-counter text-[var(--text)]">
                ★ {show.vote_average.toFixed(1)}
              </span>
            )}
            {user && totalEpisodeCount > 0 && (
              <span className="tape-counter text-[var(--accent)]">
                {watchedEpisodes.length}/{totalEpisodeCount} episodes ·{" "}
                {percentWatched}% through
              </span>
            )}
          </div>

          {/* WATCH PROVIDERS ADDED HERE */}
          {uniqueProviders.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-[var(--text)]/60">
                Streaming on:
              </span>
              <div className="flex items-center gap-2">
                {uniqueProviders.map((provider: any) => (
                  <div
                    key={provider.provider_id}
                    title={provider.provider_name}
                    className="relative w-7 h-7 rounded-lg overflow-hidden border border-white/20 shadow-sm"
                  >
                    <Image
                      src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                      alt={provider.provider_name}
                      fill
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TRACKER CONTROLS & EPISODE LIST */}
      {user ? (
        <ShowTracker
          tmdbId={tmdbId}
          title={show.name}
          posterPath={show.poster_path}
          initialStatus={currentStatus}
          initialFavorite={currentFavorite}
          initialRating={currentRating}
          seasons={seasonDetails.map((s: any) => ({
            season_number: s.season_number,
            episodes: (s.episodes ?? []).map((e: any) => ({
              episode_number: e.episode_number,
              name: e.name,
              overview: e.overview ?? "",
              air_date: e.air_date ?? null,
              still_path: e.still_path ?? null,
            })),
          }))}
          initialWatched={watchedEpisodes}
        />
      ) : (
        <p className="text-sm text-[var(--text)]">
          <a href="/login" className="text-[var(--accent)] hover:underline">
            Log in
          </a>{" "}
          to track episodes for this show.
        </p>
      )}
    </div>
  );
}
