"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// ---- Types matching your tvtime-series-*.json export exactly ----
type TvTimeEpisode = {
  id: { tvdb: number; imdb: number | null };
  number: number;
  name: string;
  special: boolean;
  is_watched: boolean;
  watched_at: string | null;
};
type TvTimeSeason = {
  number: number;
  is_specials: boolean;
  episodes: TvTimeEpisode[];
};
type TvTimeSeries = {
  uuid: string;
  id: { tvdb: number; imdb: number | null };
  title: string;
  status: string; // "up_to_date" | "not_started_yet" | ...
  is_favorite?: boolean;
  seasons: TvTimeSeason[];
};

type TmdbCandidate = {
  id: number;
  name: string;
  first_air_date?: string;
  poster_path: string | null;
};

type MatchRow = {
  series: TvTimeSeries;
  candidates: TmdbCandidate[];
  chosenId: number | null; // null = "skip this show"
  status: "pending" | "matched" | "unmatched";
};

// TV Time appends disambiguators like "(KR)", "(2014)" — strip for a cleaner search term
function cleanTitle(title: string) {
  return title
    .replace(/\s*\((?:KR|JP|CN|US|UK)\)\s*$/i, "")
    .replace(/\s*\(\d{4}\)\s*$/, "")
    .trim();
}

function mapTvTimeStatus(status: string): string {
  if (status === "up_to_date") return "watching";
  if (status === "not_started_yet") return "plan_to_watch";
  return "plan_to_watch";
}

export default function ImportPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [rows, setRows] = useState<MatchRow[]>([]);
  const [stage, setStage] = useState<
    "upload" | "matching" | "importing" | "done"
  >("upload");
  const [progressText, setProgressText] = useState("");
  const [importedCount, setImportedCount] = useState(0);

  // Check auth up front rather than letting a signed-out visitor upload and
  // match their whole file before finding out (at the very last step) that
  // they need to log in first.
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.push("/login?next=/import");
        return;
      }
      setAuthChecked(true);
    });
  }, [router]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const series: TvTimeSeries[] = JSON.parse(text);

    setStage("matching");
    const initialRows: MatchRow[] = series.map((s) => ({
      series: s,
      candidates: [],
      chosenId: null,
      status: "pending",
    }));
    setRows(initialRows);

    // match sequentially so we don't hammer TMDB / our own route all at once
    for (let i = 0; i < initialRows.length; i++) {
      const s = initialRows[i].series;
      setProgressText(`Matching ${i + 1} / ${initialRows.length}: ${s.title}`);
      const query = cleanTitle(s.title);
      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(query)}`,
        );
        const data = await res.json();
        const candidates: TmdbCandidate[] = (data.results ?? []).slice(0, 5);
        const exact = candidates.find(
          (c) => c.name.toLowerCase() === query.toLowerCase(),
        );
        setRows((prev) => {
          const next = [...prev];
          next[i] = {
            ...next[i],
            candidates,
            chosenId: exact ? exact.id : (candidates[0]?.id ?? null),
            status: candidates.length > 0 ? "matched" : "unmatched",
          };
          return next;
        });
      } catch {
        setRows((prev) => {
          const next = [...prev];
          next[i] = { ...next[i], status: "unmatched" };
          return next;
        });
      }
      // small delay to stay well within rate limits
      await new Promise((r) => setTimeout(r, 150));
    }
    setProgressText("");
  }

  function updateChoice(index: number, tmdbId: number | null) {
    setRows((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], chosenId: tmdbId };
      return next;
    });
  }

  async function runImport() {
    setStage("importing");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      // Session expired while matching a large file — send them back to log
      // in rather than losing their reviewed matches silently.
      router.push("/login?next=/import");
      return;
    }

    let count = 0;
    for (const row of rows) {
      if (!row.chosenId) continue;
      const chosen = row.candidates.find((c) => c.id === row.chosenId);
      setProgressText(`Importing ${row.series.title}…`);

      await supabase.from("shows").upsert({
        tmdb_id: row.chosenId,
        title: chosen?.name ?? row.series.title,
        poster_path: chosen?.poster_path ?? null,
      });

      await supabase.from("user_shows").upsert(
        {
          user_id: user.id,
          tmdb_id: row.chosenId,
          watch_status: mapTvTimeStatus(row.series.status),
          is_favorite: row.series.is_favorite ?? false,
        },
        { onConflict: "user_id,tmdb_id" },
      );

      const watchedEpisodes = row.series.seasons.flatMap((season) =>
        season.episodes
          .filter((ep) => ep.is_watched)
          .map((ep) => ({
            user_id: user.id,
            tmdb_id: row.chosenId!,
            season_number: season.number,
            episode_number: ep.number,
            watched_at: ep.watched_at ?? new Date().toISOString(),
          })),
      );

      if (watchedEpisodes.length > 0) {
        // batch in chunks of 200 to stay under request size limits
        for (let i = 0; i < watchedEpisodes.length; i += 200) {
          await supabase
            .from("episode_progress")
            .upsert(watchedEpisodes.slice(i, i + 200), {
              onConflict: "user_id,tmdb_id,season_number,episode_number",
            });
        }
      }
      count++;
    }
    setImportedCount(count);
    setProgressText("");
    setStage("done");
  }

  if (!authChecked) {
    return (
      <p className="pt-20 text-center text-sm text-[var(--text)]">Loading…</p>
    );
  }

  return (
    <div className="pt-12 max-w-3xl">
      <h1 className="font-display italic text-3xl mb-2">Import from TV Time</h1>
      <p className="text-sm text-[var(--text)] mb-8">
        Upload your <code className="tape-counter">tvtime-series-*.json</code>{" "}
        export. We'll match each show against TMDB — review any uncertain
        matches before importing.
      </p>

      {stage === "upload" && (
        <label className="block border-2 border-dashed border-[var(--border)] rounded-xl p-10 text-center cursor-pointer hover:border-signal transition-colors">
          <input
            type="file"
            accept="application/json"
            onChange={handleFile}
            className="hidden"
          />
          <span className="text-[var(--accent)] font-medium">
            Choose your series export file
          </span>
        </label>
      )}

      {stage === "matching" && (
        <>
          {progressText && (
            <p className="tape-counter text-sm text-[var(--accent)] mb-4">
              {progressText}
            </p>
          )}
          <div className="divide-y divide-ink-950/6 mb-6">
            {rows.map((row, i) => (
              <div
                key={row.series.uuid}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="truncate">{row.series.title}</p>
                  <p className="text-xs text-[var(--text)]">
                    {row.status === "pending" && "matching…"}
                    {row.status === "unmatched" && "no TMDB match found"}
                    {row.status === "matched" &&
                      `${row.series.seasons.reduce(
                        (n, s) =>
                          n + s.episodes.filter((e) => e.is_watched).length,
                        0,
                      )} episodes watched`}
                  </p>
                </div>
                {row.candidates.length > 0 && (
                  <select
                    className="input w-56 shrink-0"
                    value={row.chosenId ?? ""}
                    onChange={(e) =>
                      updateChoice(
                        i,
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  >
                    <option value="">Skip this show</option>
                    {row.candidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}{" "}
                        {c.first_air_date
                          ? `(${c.first_air_date.slice(0, 4)})`
                          : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={runImport}
            disabled={!!progressText}
            className="btn px-5 py-2.5 rounded-full bg-[var(--accent)] font-medium hover:bg-[var(--accent)]-light transition-colors disabled:opacity-50"
          >
            Import {rows.filter((r) => r.chosenId).length} shows
          </button>
        </>
      )}

      {stage === "importing" && (
        <p className="tape-counter text-sm text-[var(--accent)]">
          {progressText || "Importing…"}
        </p>
      )}

      {stage === "done" && (
        <div className="text-center py-16">
          <p className="font-display italic text-2xl mb-2">
            Imported {importedCount} shows.
          </p>
          <a href="/" className="text-[var(--accent)] hover:underline">
            Go to your dashboard
          </a>
        </div>
      )}
    </div>
  );
}
