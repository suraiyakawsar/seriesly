"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { revalidateTrackingPages } from "@/app/actions";

type Episode = {
  episode_number: number;
  name: string;
  overview?: string;
  air_date?: string;
  still_path?: string | null;
};

type Season = {
  season_number: number;
  episodes: Episode[];
};

type ShowTrackerProps = {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  initialStatus: string | null;
  initialFavorite: boolean;
  initialRating: number | null;
  seasons: Season[];
  initialWatched: { season_number: number; episode_number: number }[];
};

const STATUS_OPTIONS = [
  { value: "watching", label: "Watching" },
  { value: "completed", label: "Completed" },
  { value: "plan_to_watch", label: "Plan to watch" },
  { value: "dropped", label: "Dropped" },
];

export default function ShowTracker({
  tmdbId,
  title,
  posterPath,
  initialStatus,
  initialFavorite,
  initialRating,
  seasons,
  initialWatched,
}: ShowTrackerProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [status, setStatus] = useState(initialStatus);
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [rating, setRating] = useState<number | null>(initialRating);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [activeSeason, setActiveSeason] = useState(
    seasons[0]?.season_number ?? 1,
  );
  const [watched, setWatched] = useState(
    () =>
      new Set(
        initialWatched.map((w) => `${w.season_number}-${w.episode_number}`),
      ),
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingKeys, setPendingKeys] = useState<Set<string>>(new Set());

  function addPending(key: string) {
    setPendingKeys((prev) => new Set(prev).add(key));
  }
  function removePending(key: string) {
    setPendingKeys((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }

  const userIdRef = useRef<string | null>(null);
  const showCachedRef = useRef(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      userIdRef.current = user?.id ?? null;
    });
  }, [supabase]);

  const watchedBySeason = useMemo(() => {
    const map = new Map<number, Set<number>>();
    for (const key of watched) {
      const [s, e] = key.split("-").map(Number);
      if (!map.has(s)) map.set(s, new Set());
      map.get(s)!.add(e);
    }
    return map;
  }, [watched]);

  async function ensureAuthed(): Promise<string | null> {
    if (userIdRef.current) return userIdRef.current;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaveError("Your session expired — log in again to save.");
      router.push("/login");
      return null;
    }
    userIdRef.current = user.id;
    return user.id;
  }

  async function ensureShowCached() {
    if (showCachedRef.current) return;
    const { error } = await supabase.from("shows").upsert({
      tmdb_id: tmdbId,
      title,
      poster_path: posterPath,
    });
    if (!error) showCachedRef.current = true;
  }

  async function syncAfterWrite() {
    await revalidateTrackingPages();
    router.refresh();
  }

  // --- HANDLER: STATUS CHANGE (MARK ALL WATCHED IF COMPLETED) ---
  async function handleStatusChange(newStatus: string) {
    const userId = await ensureAuthed();
    if (!userId) return;

    const previousStatus = status;
    const nextStatus = status === newStatus ? null : newStatus;

    setStatus(nextStatus);
    setSaveError(null);
    addPending("status");

    try {
      await ensureShowCached();

      // Upsert user show status
      const { error: statusError } = await supabase
        .from("user_shows")
        .upsert(
          { user_id: userId, tmdb_id: tmdbId, watch_status: nextStatus },
          { onConflict: "user_id,tmdb_id" },
        );
      if (statusError) throw statusError;

      // If set to 'completed', mark all episodes as watched
      if (nextStatus === "completed") {
        const allEpisodesRows: any[] = [];
        const nextWatched = new Set(watched);

        seasons.forEach((season) => {
          season.episodes.forEach((ep) => {
            const key = `${season.season_number}-${ep.episode_number}`;
            nextWatched.add(key);
            allEpisodesRows.push({
              user_id: userId,
              tmdb_id: tmdbId,
              season_number: season.season_number,
              episode_number: ep.episode_number,
              watched_at: new Date().toISOString(),
            });
          });
        });

        setWatched(nextWatched);

        if (allEpisodesRows.length > 0) {
          const { error: progressError } = await supabase
            .from("episode_progress")
            .upsert(allEpisodesRows, {
              onConflict: "user_id,tmdb_id,season_number,episode_number",
            });
          if (progressError) throw progressError;
        }
      }

      await syncAfterWrite();
    } catch (err) {
      setStatus(previousStatus);
      setSaveError("Couldn't save status update.");
    } finally {
      removePending("status");
    }
  }

  async function handleFavoriteToggle() {
    const userId = await ensureAuthed();
    if (!userId) return;

    const previous = isFavorite;
    const next = !isFavorite;
    setIsFavorite(next);
    setSaveError(null);
    addPending("favorite");
    try {
      await ensureShowCached();
      const { error } = await supabase
        .from("user_shows")
        .upsert(
          { user_id: userId, tmdb_id: tmdbId, is_favorite: next },
          { onConflict: "user_id,tmdb_id" },
        );
      if (error) {
        setIsFavorite(previous);
        setSaveError("Couldn't save favorite status.");
      } else {
        await syncAfterWrite();
      }
    } finally {
      removePending("favorite");
    }
  }

  async function handleRatingChange(newRating: number) {
    const userId = await ensureAuthed();
    if (!userId) return;

    const previous = rating;
    const next = rating === newRating ? null : newRating;
    setRating(next);
    setSaveError(null);
    addPending("rating");
    try {
      await ensureShowCached();
      const { error } = await supabase
        .from("user_shows")
        .upsert(
          { user_id: userId, tmdb_id: tmdbId, rating: next },
          { onConflict: "user_id,tmdb_id" },
        );
      if (error) {
        setRating(previous);
        setSaveError("Couldn't save rating.");
      } else {
        await syncAfterWrite();
      }
    } finally {
      removePending("rating");
    }
  }

  async function handleToggle(seasonNumber: number, episodeNumber: number) {
    const userId = await ensureAuthed();
    if (!userId) return;

    const key = `${seasonNumber}-${episodeNumber}`;
    const pendingKey = `episode:${key}`;
    const wasWatched = watched.has(key);

    const prev = new Set(watched);
    const next = new Set(watched);
    wasWatched ? next.delete(key) : next.add(key);

    setWatched(next);
    setSaveError(null);
    addPending(pendingKey);

    try {
      await ensureShowCached();

      if (wasWatched) {
        const { error } = await supabase
          .from("episode_progress")
          .delete()
          .eq("user_id", userId)
          .eq("tmdb_id", tmdbId)
          .eq("season_number", seasonNumber)
          .eq("episode_number", episodeNumber);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("episode_progress").upsert(
          {
            user_id: userId,
            tmdb_id: tmdbId,
            season_number: seasonNumber,
            episode_number: episodeNumber,
            watched_at: new Date().toISOString(),
          },
          { onConflict: "user_id,tmdb_id,season_number,episode_number" },
        );

        if (error) throw error;

        await supabase.from("user_shows").upsert(
          {
            user_id: userId,
            tmdb_id: tmdbId,
            watch_status: status ?? "watching",
          },
          { onConflict: "user_id,tmdb_id" },
        );
      }

      if (!wasWatched && !status) {
        await handleStatusChange("watching");
      } else {
        await syncAfterWrite();
      }
    } catch (err) {
      setWatched(prev);
      setSaveError("Couldn't update episode.");
    } finally {
      removePending(pendingKey);
    }
  }

  async function handleToggleSeasonWatched(seasonNum: number) {
    const userId = await ensureAuthed();
    if (!userId) return;

    const targetSeason = seasons.find((s) => s.season_number === seasonNum);
    if (!targetSeason) return;

    const seasonWatchedSet = watchedBySeason.get(seasonNum) ?? new Set();
    const isSeasonAllWatched =
      seasonWatchedSet.size === targetSeason.episodes.length;

    const pendingKey = `season:${seasonNum}`;
    addPending(pendingKey);
    setSaveError(null);

    const prevWatched = new Set(watched);
    const nextWatched = new Set(watched);

    try {
      await ensureShowCached();

      if (isSeasonAllWatched) {
        targetSeason.episodes.forEach((ep) => {
          nextWatched.delete(`${seasonNum}-${ep.episode_number}`);
        });
        setWatched(nextWatched);

        const { error } = await supabase
          .from("episode_progress")
          .delete()
          .eq("user_id", userId)
          .eq("tmdb_id", tmdbId)
          .eq("season_number", seasonNum);

        if (error) throw error;
      } else {
        const rows: any[] = [];
        targetSeason.episodes.forEach((ep) => {
          const key = `${seasonNum}-${ep.episode_number}`;
          nextWatched.add(key);
          rows.push({
            user_id: userId,
            tmdb_id: tmdbId,
            season_number: seasonNum,
            episode_number: ep.episode_number,
            watched_at: new Date().toISOString(),
          });
        });
        setWatched(nextWatched);

        const { error } = await supabase.from("episode_progress").upsert(rows, {
          onConflict: "user_id,tmdb_id,season_number,episode_number",
        });

        if (error) throw error;
      }

      await syncAfterWrite();
    } catch (err) {
      setWatched(prevWatched);
      setSaveError("Couldn't update season progress.");
    } finally {
      removePending(pendingKey);
    }
  }

  const currentSeasonData = seasons.find(
    (s) => s.season_number === activeSeason,
  );
  const currentSeasonWatchedCount =
    watchedBySeason.get(activeSeason)?.size ?? 0;
  const isCurrentSeasonComplete =
    currentSeasonData &&
    currentSeasonWatchedCount === currentSeasonData.episodes.length;

  const statusPending = pendingKeys.has("status");
  const favoritePending = pendingKeys.has("favorite");
  const ratingPending = pendingKeys.has("rating");

  const displayRating = hoverRating ?? rating;

  return (
    <div className="w-full">
      {saveError && (
        <div
          role="alert"
          className="mb-4 text-sm px-4 py-2 rounded-lg border border-rose/40 bg-rose/10 text-rose"
        >
          {saveError}
        </div>
      )}

      {/* GLOBAL CONTROLS BAR */}
      <div className="flex gap-2 mb-8 flex-wrap items-center bg-black/20 backdrop-blur-md p-3 rounded-2xl border border-white/10">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => handleStatusChange(opt.value)}
            disabled={statusPending}
            className={`text-sm px-4 py-1.5 rounded-full border transition-all ${
              status === opt.value
                ? "bg-[var(--accent)] text-black border-transparent font-medium"
                : "border-[var(--border)] hover:border-white/40"
            }`}
          >
            {statusPending && status === opt.value ? "Saving…" : opt.label}
          </button>
        ))}

        <button
          onClick={handleFavoriteToggle}
          disabled={favoritePending}
          className={`text-sm px-4 py-1.5 rounded-full border transition-all flex items-center gap-1.5 ${
            isFavorite
              ? "bg-rose/20 border-rose/50 text-rose"
              : "border-[var(--border)] hover:border-rose/40"
          }`}
        >
          <span>{isFavorite ? "♥" : "♡"}</span>
          {favoritePending ? "Saving…" : isFavorite ? "Favorited" : "Favorite"}
        </button>

        {/* HALF-STAR RATING SYSTEM (1 to 10 scale = 0.5 to 5.0 Stars) */}
        <div className="flex items-center gap-1.5 ml-auto pl-2 border-l border-white/10">
          <div
            className="flex items-center"
            onMouseLeave={() => setHoverRating(null)}
          >
            {[1, 2, 3, 4, 5].map((starIdx) => {
              const leftVal = starIdx * 2 - 1; // e.g. 1, 3, 5, 7, 9
              const rightVal = starIdx * 2; // e.g. 2, 4, 6, 8, 10

              const activeVal = displayRating ?? 0;
              const isFull = activeVal >= rightVal;
              const isHalf = activeVal === leftVal;

              return (
                <div
                  key={starIdx}
                  className="relative w-5 h-6 flex items-center justify-center"
                >
                  {/* Left half hit target */}
                  <button
                    onClick={() => handleRatingChange(leftVal)}
                    onMouseEnter={() => setHoverRating(leftVal)}
                    disabled={ratingPending}
                    className="absolute left-0 top-0 w-1/2 h-full z-10 cursor-pointer"
                    aria-label={`Rate ${leftVal / 2} stars`}
                  />
                  {/* Right half hit target */}
                  <button
                    onClick={() => handleRatingChange(rightVal)}
                    onMouseEnter={() => setHoverRating(rightVal)}
                    disabled={ratingPending}
                    className="absolute right-0 top-0 w-1/2 h-full z-10 cursor-pointer"
                    aria-label={`Rate ${rightVal / 2} stars`}
                  />

                  {/* Visual Star Icon */}
                  <span className="text-lg leading-none select-none pointer-events-none">
                    {isFull ? (
                      <span className="text-[var(--accent)]">★</span>
                    ) : isHalf ? (
                      <span className="relative text-[var(--text)]/20">
                        ★
                        <span className="absolute left-0 top-0 w-[50%] overflow-hidden text-[var(--accent)]">
                          ★
                        </span>
                      </span>
                    ) : (
                      <span className="text-[var(--text)]/20">★</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <span className="text-xs font-mono text-[var(--text)]/70 min-w-[2.5rem] text-right">
            {displayRating ? `${(displayRating / 2).toFixed(1)} ★` : "—"}
          </span>
        </div>
      </div>

      {/* SEASON SELECTOR & MARK ALL */}
      {seasons.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-[var(--border)] pb-4">
          <div className="flex gap-2 flex-wrap">
            {seasons.map((season) => (
              <button
                key={season.season_number}
                onClick={() => setActiveSeason(season.season_number)}
                className={`text-sm px-4 py-1.5 rounded-full border transition-all ${
                  activeSeason === season.season_number
                    ? "bg-[var(--card)] font-medium border-[var(--accent)] text-[var(--accent)]"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                Season {season.season_number}
              </button>
            ))}
          </div>

          <button
            onClick={() => handleToggleSeasonWatched(activeSeason)}
            disabled={pendingKeys.has(`season:${activeSeason}`)}
            className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--accent)] transition-colors disabled:opacity-50"
          >
            {pendingKeys.has(`season:${activeSeason}`)
              ? "Saving…"
              : isCurrentSeasonComplete
                ? `Unmark Season ${activeSeason}`
                : `Mark Season ${activeSeason} Watched`}
          </button>
        </div>
      )}

      {/* EPISODE LIST */}
      {currentSeasonData && (
        <div className="space-y-3 mb-12">
          {currentSeasonData.episodes.map((ep) => {
            const epKey = `${activeSeason}-${ep.episode_number}`;
            const isWatched = watched.has(epKey);
            const isPending = pendingKeys.has(`episode:${epKey}`);

            return (
              <div
                key={ep.episode_number}
                className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]/40 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[var(--accent)] font-semibold">
                      E{ep.episode_number}
                    </span>
                    <h3 className="font-medium text-sm">{ep.name}</h3>
                  </div>
                  {ep.overview && (
                    <p className="text-xs text-[var(--text)]/70 line-clamp-2">
                      {ep.overview}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleToggle(activeSeason, ep.episode_number)}
                  disabled={isPending}
                  className={`text-xs px-3.5 py-1.5 rounded-full border transition-all shrink-0 ${
                    isWatched
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "border-[var(--border)] hover:border-emerald-500/50"
                  }`}
                >
                  {isPending
                    ? "Saving…"
                    : isWatched
                      ? "Watched"
                      : "Mark Watched"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
