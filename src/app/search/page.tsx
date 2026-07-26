"use client";

import { useState, useEffect, useCallback } from "react";
import ShowCard from "@/components/ShowCard";
import { LuFilter, LuSparkles, LuX, LuSearch } from "react-icons/lu";

type Result = {
  id: number;
  name: string;
  poster_path: string | null;
  first_air_date?: string;
};

const TV_GENRES = [
  { id: 10759, name: "Action & Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 9648, name: "Mystery" },
  { id: 10765, name: "Sci-Fi & Fantasy" },
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [isVibeSearch, setIsVibeSearch] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);

  // 1. Fetch search function
  const executeSearch = useCallback(
    async (searchTerm: string, genreId: number | null, isVibe: boolean) => {
      if (!searchTerm.trim() && !genreId) {
        setResults([]);
        return;
      }

      setLoading(true);

      try {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.set("q", searchTerm.trim());
        if (genreId) params.set("genre", genreId.toString());
        if (isVibe) params.set("mode", "vibe");

        const res = await fetch(`/api/tmdb/search?${params.toString()}`);
        if (!res.ok) {
          setResults([]);
          return;
        }
        const data = await res.json();
        setResults(data.results ?? []);
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // 2. LIVE SEARCH EFFECT: Debounce input as user types in NORMAL mode
  useEffect(() => {
    // Skip auto-search on keystroke if Vibe Search is active (avoids excessive Groq API calls)
    if (isVibeSearch) return;

    const timer = setTimeout(() => {
      executeSearch(query, selectedGenre, false);
    }, 300); // Waits 300ms after user stops typing before fetching

    return () => clearTimeout(timer);
  }, [query, selectedGenre, isVibeSearch, executeSearch]);

  // 3. Form submission (Triggers immediately on Enter/Button click for both normal and vibe search)
  async function handleSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    executeSearch(query, selectedGenre, isVibeSearch);
  }

  const toggleGenre = (genreId: number) => {
    const newGenre = selectedGenre === genreId ? null : genreId;
    setSelectedGenre(newGenre);
    if (!isVibeSearch) {
      executeSearch(query, newGenre, false);
    }
  };

  return (
    <div className="pt-8 max-w-6xl mx-auto px-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display italic text-3xl font-semibold">
            Find a show
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Search by title, filter by genre, or describe a vibe.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextVibeState = !isVibeSearch;
            setIsVibeSearch(nextVibeState);
            setSelectedGenre(null);
            setResults([]); // Clear existing results when toggling modes
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
            isVibeSearch
              ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md scale-105"
              : "border border-[var(--border)] bg-[var(--card,#ffffff)] text-[var(--text-muted)] hover:text-[var(--text)]"
          }`}
        >
          <LuSparkles
            className={`w-3.5 h-3.5 ${isVibeSearch ? "animate-pulse" : ""}`}
          />
          <span>
            {isVibeSearch ? "Vibe Search Active" : "Try ✨ Vibe Search"}
          </span>
        </button>
      </div>

      <form onSubmit={handleSearch} className="mb-6">
        <div className="relative flex items-center">
          <LuSearch className="absolute left-4 w-5 h-5 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isVibeSearch
                ? "Describe a vibe... e.g., 'dark mystery in a rainy town'"
                : "Search by show title..."
            }
            className="w-full pl-12 pr-28 py-3.5 rounded-full border border-[var(--border)] bg-[var(--card,#ffffff)] text-sm focus:outline-none focus:border-[var(--accent)] transition-all"
          />
          <button
            type="submit"
            className="absolute right-2 px-5 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-medium hover:opacity-90 transition-all shrink-0 cursor-pointer"
          >
            {isVibeSearch ? "Find Vibes" : "Search"}
          </button>
        </div>
      </form>

      {!isVibeSearch && (
        <div className="mb-8 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-medium">
            <LuFilter className="w-3.5 h-3.5" />
            <span>Filter by Genre</span>
            {selectedGenre && (
              <button
                type="button"
                onClick={() => toggleGenre(selectedGenre)}
                className="text-[var(--accent)] hover:underline flex items-center gap-0.5 ml-2 cursor-pointer"
              >
                <LuX className="w-3 h-3" /> Clear filter
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {TV_GENRES.map((g) => {
              const isSelected = selectedGenre === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGenre(g.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[var(--accent)] text-white shadow-xs"
                      : "border border-[var(--border)] bg-[var(--card,#ffffff)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent)]/50"
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-12">
          <p className="text-sm text-[var(--text-muted)] animate-pulse flex items-center justify-center gap-2">
            {isVibeSearch && (
              <LuSparkles className="w-4 h-4 text-purple-500 animate-spin" />
            )}
            {isVibeSearch
              ? "Analyzing vibes & matching shows..."
              : "Searching shows..."}
          </p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
          {results.map((r) => (
            <ShowCard
              key={r.id}
              tmdbId={r.id}
              title={r.name}
              posterPath={r.poster_path}
              subtitle={r.first_air_date?.slice(0, 4)}
            />
          ))}
        </div>
      )}

      {!loading && results.length === 0 && (query || selectedGenre) && (
        <div className="text-center py-12 border border-dashed border-[var(--border)] rounded-2xl">
          <p className="text-sm text-[var(--text-muted)]">
            No shows found matching your search.
          </p>
        </div>
      )}
    </div>
  );
}
