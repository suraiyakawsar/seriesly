"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useList } from "@/app/context/ListContext";
import { addToPlanToWatch, removeFromPlanToWatch } from "@/app/actions";

type ShowCardProps = {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  subtitle?: string;
  initialIsPlanned?: boolean;
};

export default function ShowCard({
  tmdbId,
  title,
  posterPath,
  subtitle,
  initialIsPlanned = false,
}: ShowCardProps) {
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useList();

  // Track state locally using context OR initial database state
  const [isSaved, setIsSaved] = useState<boolean>(
    initialIsPlanned || isInWatchlist(tmdbId),
  );
  const [isPending, setIsPending] = useState(false);

  // Sync state if context updates
  useEffect(() => {
    setIsSaved(initialIsPlanned || isInWatchlist(tmdbId));
  }, [initialIsPlanned, isInWatchlist, tmdbId]);

  const toggleWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isPending) return;
    setIsPending(true);

    if (isSaved) {
      // 1. Optimistic removal
      setIsSaved(false);
      removeFromWatchlist(tmdbId);

      // 2. Remove from Supabase DB
      const res = await removeFromPlanToWatch(tmdbId);

      if (res?.error) {
        // Revert UI if DB call fails
        setIsSaved(true);
        addToWatchlist({ id: tmdbId, title, posterPath });
        console.error("Failed to remove show:", res.error);
      }
    } else {
      // 1. Optimistic add
      setIsSaved(true);
      addToWatchlist({ id: tmdbId, title, posterPath });

      // 2. Add to Supabase DB
      const res = await addToPlanToWatch({
        tmdbId,
        title,
        posterPath,
      });

      if (res?.error) {
        // Revert UI if DB call fails
        setIsSaved(false);
        removeFromWatchlist(tmdbId);
        console.error("Failed to add show:", res.error);
      }
    }

    setIsPending(false);
  };

  return (
    <div className="relative group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <Link href={`/show/${tmdbId}`} className="block">
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--bg)]">
          {posterPath ? (
            <Image
              src={`https://image.tmdb.org/t/p/w500${posterPath}`}
              alt={title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-[var(--text)]/40">
              No Image
            </div>
          )}
        </div>

        <div className="p-3">
          <h3 className="truncate text-sm font-semibold text-[var(--text)]">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[var(--text)]/60">{subtitle}</p>
          )}
        </div>
      </Link>

      {/* Bookmark Action Overlay Button */}
      <button
        type="button"
        onClick={toggleWatchlist}
        disabled={isPending}
        aria-label={
          isSaved ? "Remove from Plan to Watch" : "Add to Plan to Watch"
        }
        className={`absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all ${isSaved
          ? "border-amber-400 bg-amber-400 text-[var(--text)] shadow-md scale-105"
          : "border-white/20 bg-black/40 text-[var(--text)] hover:bg-black/70"
          } ${isPending ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        {isSaved ? "★" : "+"}
      </button>
    </div>
  );
}
