"use client";

import { useState, useEffect } from "react";
import { addShowToCustomList } from "@/app/actions";

export default function AddShowSearchModal({ listId }: { listId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    // components/AddShowSearchModal.tsx

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        // Updated path to match /api/tmdb/search
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(query)}`,
        );
        const data = await res.json();

        const list = Array.isArray(data.results)
          ? data.results
          : data.results?.results || [];

        setResults(list);
      } catch (err) {
        console.error("Search fetch error:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleAdd = async (show: any) => {
    const tmdbId = show.id;
    const title = show.name || show.title;
    const posterPath = show.poster_path;
    const firstAirYear = show.first_air_date
      ? new Date(show.first_air_date).getFullYear()
      : show.release_date
        ? new Date(show.release_date).getFullYear()
        : null;

    setAddingId(tmdbId);
    await addShowToCustomList({
      listId,
      tmdbId,
      title,
      posterPath,
      firstAirYear,
    });
    setAddingId(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--text)] text-xs font-semibold hover:opacity-90 transition-opacity"
      >
        + Add Shows
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 pt-20">
          <div className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold font-display italic">
                Add to List
              </h3>
              <button
                onClick={() => {
                  setIsOpen(false);
                  setQuery("");
                  setResults([]);
                }}
                className="text-xs font-mono text-[var(--text)]/60 hover:text-[var(--text)]"
              >
                ✕ Close
              </button>
            </div>

            <input
              type="text"
              autoFocus
              placeholder="Search title..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:border-[var(--accent)]"
            />

            <div className="max-h-80 overflow-y-auto space-y-2">
              {loading && (
                <p className="text-xs text-center text-[var(--text)]/50 py-4 font-mono">
                  Searching...
                </p>
              )}

              {!loading && query && results.length === 0 && (
                <p className="text-xs text-center text-[var(--text)]/50 py-4 font-mono">
                  No results found.
                </p>
              )}

              {results.map((item) => {
                const title = item.name || item.title;
                const year = item.first_air_date
                  ? new Date(item.first_air_date).getFullYear()
                  : item.release_date
                    ? new Date(item.release_date).getFullYear()
                    : null;

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-[var(--card)] border border-[var(--border)]"
                  >
                    <div className="flex items-center gap-3">
                      {item.poster_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w92${item.poster_path}`}
                          alt={title}
                          className="w-10 h-14 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-10 h-14 bg-[var(--border)] rounded-lg flex items-center justify-center text-[10px]">
                          N/A
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-semibold">{title}</p>
                        {year && (
                          <p className="text-[10px] text-[var(--text)]/60 font-mono">
                            {year}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={addingId === item.id}
                      onClick={() => handleAdd(item)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--text)] text-xs font-medium disabled:opacity-50"
                    >
                      {addingId === item.id ? "Adding..." : "+ Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
