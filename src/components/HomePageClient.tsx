"use client";

import { useMemo, useState, useRef } from "react";
import ShowCard from "@/components/ShowCard";
import RouletteWheel from "@/components/RouletteWheel";
import { useList } from "@/app/context/ListContext";
import { addToPlanToWatch } from "@/app/actions";

type TMDBShow = {
  id: number;
  name: string;
  poster_path: string | null;
  first_air_year?: number | null;
};

type WheelItem = {
  id: number | string;
  title: string;
  posterPath?: string | null;
};

export default function HomePageClient({
  trending,
  popular,
}: {
  trending: TMDBShow[];
  popular: TMDBShow[];
}) {
  const [rouletteItems, setRouletteItems] = useState<WheelItem[]>([]);
  const [manualTitle, setManualTitle] = useState("");
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<WheelItem | null>(null);
  const [selectedCoffeeAmount, setSelectedCoffeeAmount] = useState<number>(5);

  const wheelSectionRef = useRef<HTMLDivElement>(null);
  const { watchlist, addToWatchlist } = useList();

  const addedIds = useMemo(
    () => new Set(rouletteItems.map((i) => String(i.id))),
    [rouletteItems],
  );

  const addItem = async (item: WheelItem, rawShow?: TMDBShow) => {
    setRouletteItems((prev) => {
      const exists = prev.some(
        (show) =>
          String(show.id) === String(item.id) ||
          show.title.toLowerCase() === item.title.toLowerCase(),
      );

      if (exists) return prev;
      return [...prev, item];
    });

    setWinner(null);

    // Sync to local context
    addToWatchlist({
      id: item.id,
      title: item.title,
      posterPath: item.posterPath,
    });

    // If it's a TMDB show, sync to Supabase user_shows as plan_to_watch
    if (typeof item.id === "number") {
      await addToPlanToWatch({
        tmdbId: item.id,
        title: item.title,
        posterPath: item.posterPath ?? null,
        firstAirYear: rawShow?.first_air_year ?? null,
      });
    }
  };

  const addMultipleItems = async (shows: TMDBShow[]) => {
    setRouletteItems((prev) => {
      const existingIds = new Set(prev.map((i) => String(i.id)));
      const existingTitles = new Set(prev.map((i) => i.title.toLowerCase()));

      const newItems: WheelItem[] = [];

      shows.forEach((show) => {
        if (
          !existingIds.has(String(show.id)) &&
          !existingTitles.has(show.name.toLowerCase())
        ) {
          newItems.push({
            id: show.id,
            title: show.name,
            posterPath: show.poster_path,
          });
        }
      });

      return [...prev, ...newItems];
    });
    setWinner(null);

    // Sync all to Supabase and context in parallel
    await Promise.all(
      shows.map((show) => {
        addToWatchlist({
          id: show.id,
          title: show.name,
          posterPath: show.poster_path,
        });

        return addToPlanToWatch({
          tmdbId: show.id,
          title: show.name,
          posterPath: show.poster_path,
          firstAirYear: show.first_air_year ?? null,
        });
      }),
    );
  };

  const addManualTitle = () => {
    const title = manualTitle.trim();
    if (!title) return;

    addItem({
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
    });

    setManualTitle("");
  };

  const removeItem = (id: number | string) => {
    setRouletteItems((prev) =>
      prev.filter((item) => String(item.id) !== String(id)),
    );
    if (winner && String(winner.id) === String(id)) {
      setWinner(null);
    }
  };

  const clearWheel = () => {
    setRouletteItems([]);
    setWinner(null);
  };

  const handleSpinStart = () => {
    setIsSpinning(true);
    setWinner(null);
  };

  const handleSpinEnd = (selected: WheelItem) => {
    setIsSpinning(false);
    setWinner(selected);
  };

  const triggerSpinFromUI = () => {
    if (wheelSectionRef.current) {
      wheelSectionRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const importWatchlistToWheel = () => {
    watchlist.forEach((item) => {
      addItem({ id: item.id, title: item.title, posterPath: item.posterPath });
    });
  };

  return (
    <main className="space-y-16 pt-10 md:pt-14">
      {/* Hero / Roulette Section */}
      <section className="px-0 md:px-2" ref={wheelSectionRef}>
        <div className="max-w-6xl mx-auto grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="space-y-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--accent)]">
              Seriesly Bro, Roulette
            </p>

            <div className="space-y-3">
              <h1 className="text-4xl md:text-6xl font-semibold tracking-tight">
                Find something worth watching.
              </h1>
              <p className="max-w-xl text-base md:text-lg text-[var(--text)]/75">
                Build your pool, spin the wheel, and skip decision fatigue.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--text)]/80">
                Pool size:{" "}
                <strong className="text-[var(--accent)]">
                  {rouletteItems.length}
                </strong>
              </span>
              {rouletteItems.length < 2 && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                  Add at least 2 shows to spin
                </span>
              )}
            </div>
          </div>

          <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 p-5 md:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.18)] backdrop-blur-sm">
            <RouletteWheel
              items={rouletteItems}
              onSpinStart={handleSpinStart}
              onSpinEnd={handleSpinEnd}
              isSpinning={isSpinning}
            />

            {winner && !isSpinning && (
              <div className="mt-4 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-4 text-center backdrop-blur-sm animate-in fade-in zoom-in-95 duration-200">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Selected Show
                </p>
                <h3 className="mt-1 text-xl font-bold">{winner.title}</h3>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => removeItem(winner.id)}
                    className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium transition-colors hover:border-rose-500 hover:text-rose-400"
                  >
                    Remove from pool
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Control Panel */}
      <section className="max-w-6xl mx-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)]/70 p-6 md:p-8 space-y-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">
              Manage Selection Pool
            </h2>
            <p className="mt-1 text-sm md:text-base text-[var(--text)]/70">
              Type custom entries or choose from the horizontal rows below.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-[34rem]">
            <input
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addManualTitle();
                }
              }}
              placeholder="Type a custom show title..."
              className="h-11 w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 text-sm outline-none transition-colors placeholder:text-[var(--text)]/40 focus:border-[var(--accent)]"
            />

            <button
              type="button"
              onClick={addManualTitle}
              className="h-11 shrink-0 rounded-2xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--text)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!manualTitle.trim()}
            >
              Add Title
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={importWatchlistToWheel}
          disabled={watchlist.length === 0}
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40"
        >
          Import Watchlist ({watchlist.length})
        </button>

        <div className="min-h-[48px] rounded-2xl border border-[var(--border)]/50 bg-[var(--bg)]/50 p-3">
          {rouletteItems.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {rouletteItems.map((item) => (
                <span
                  key={String(item.id)}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium transition-all hover:border-[var(--text)]/30"
                >
                  <span className="max-w-[14rem] truncate">{item.title}</span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-[var(--text)]/45 transition-colors hover:text-rose-400"
                    aria-label={`Remove ${item.title}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-center text-sm text-[var(--text)]/40 py-1">
              Your wheel is empty. Add shows manually or browse below.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)]/40 pt-4">
          <button
            type="button"
            onClick={clearWheel}
            disabled={rouletteItems.length === 0}
            className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-medium transition-colors hover:border-rose-500 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear wheel ({rouletteItems.length})
          </button>

          {rouletteItems.length >= 2 && (
            <button
              type="button"
              onClick={triggerSpinFromUI}
              className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--text)] transition-opacity hover:opacity-90"
            >
              Jump to Wheel ↑
            </button>
          )}
        </div>
      </section>

      {/* Discovery Carousels */}
      <section className="max-w-6xl mx-auto space-y-12">
        <DiscoveryCarousel
          title="Trending this week"
          subtitle="What people are watching right now"
          shows={trending}
          addedIds={addedIds}
          onAdd={addItem}
          onAddAll={addMultipleItems}
        />

        <DiscoveryCarousel
          title="Popular shows"
          subtitle="All-time community favourites"
          shows={popular}
          addedIds={addedIds}
          onAdd={addItem}
          onAddAll={addMultipleItems}
        />
      </section>

      {/* ✨ Ko‑fi Support Section */}
      <section className="max-w-6xl mx-auto rounded-3xl border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] p-8 text-center shadow-2xl md:p-12 relative overflow-hidden">
        {/* Decorative glow orbs */}
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[var(--accent)] opacity-10 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-purple-500 opacity-10 blur-3xl" />

        <div className="relative z-10">
          {/* Animated icon */}
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)]/10 text-[var(--accent)] backdrop-blur-sm border border-[var(--accent)]/20 animate-float">
            <span className="text-3xl">☕</span>
          </div>

          <h2 className="mt-6 text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-r from-white via-[var(--accent)] to-white bg-clip-text text-transparent">
            Keep SerieslyBro. Free & Fast
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm md:text-base text-[var(--text)]/70">
            Zero ads, zero distractions. If this tool saved you time picking
            what to watch, consider fueling its development with a coffee.
          </p>

          {/* Amount Selector – now labelled as "Pick your vibe"
          <div className="mt-8">
            <p className="text-xs uppercase tracking-widest text-white/30 mb-3">
              Pick your vibe
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {[3, 5, 10].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setSelectedCoffeeAmount(amount)}
                  className={`group relative rounded-2xl border px-6 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    selectedCoffeeAmount === amount
                      ? "border-[var(--accent)] bg-[var(--accent)] text-black shadow-[0_0_20px_rgba(var(--accent-rgb),0.3)] scale-105"
                      : "border-white/20 bg-white/5 text-white/80 hover:border-white/40 hover:bg-white/10 hover:scale-105"
                  }`}
                >
                  ${amount}
                  {selectedCoffeeAmount === amount && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-400 text-[10px] text-black">
                      ✓
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div> */}

          {/* Impact message – playful feedback
          <p className="mt-4 text-xs text-white/50">
            {selectedCoffeeAmount === 1 && "☕ A quick pick‑me‑up"}
            {selectedCoffeeAmount === 5 && "☕☕ That’s a solid brew"}
            {selectedCoffeeAmount === 10 && "☕☕☕ You’re a legend!"}
          </p> */}

          {/* Main CTA – updated for Ko‑fi */}
          <a
            href="https://ko-fi.com/suraiyakawsar"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[var(--accent)] to-yellow-400 px-8 py-4 text-sm font-semibold text-black shadow-lg transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_30px_rgba(var(--accent-rgb),0.4)] active:scale-[0.97] relative overflow-hidden group"
          >
            <span className="relative z-10 flex items-center gap-2 text-black group-hover:text-white transition-colors duration-300">
              <span>☕ Buy me a coffee on Ko‑fi</span>
              <span className="text-xs opacity-75 transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </span>
            {/* No overlay – the background stays bright */}
          </a>

          {/* Small disclaimer – sets the right expectation */}
          <p className="mt-3 text-[11px] text-[var(--text)]/50">
            You'll choose the amount on Ko‑fi, every cup counts! ☕
          </p>

          {/* Trust badges */}
          <div className="mt-6 flex items-center justify-center gap-4 text-xs text-[var(--text)]/40">
            <span className="flex items-center gap-1">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400" />
              No ads ever
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-400" />
              One‑time support
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-yellow-400" />
              Your choice
            </span>
          </div>
        </div>
      </section>

      {/* ✨ Footer */}
      <footer className="max-w-6xl mx-auto py-6 border-t border-[var(--border)]/40">
        <div className="flex flex-col items-center justify-between gap-4 px-4 py-4 md:flex-row md:px-0">
          <p className="text-xs text-[var(--text)]/40">
            © {new Date().getFullYear()} SerieslyBro. - Built by Raya for
            bingers, by a binger.
          </p>

          <div className="flex items-center gap-4 text-xs text-[var(--text)]/30">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              No tracking
            </span>
            <span className="opacity-30">·</span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              Open source
            </span>
            <span className="opacity-30">·</span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              ☕ Powered
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}

function DiscoveryCarousel({
  title,
  subtitle,
  shows,
  addedIds,
  onAdd,
  onAddAll,
}: {
  title: string;
  subtitle: string;
  shows: TMDBShow[];
  addedIds: Set<string>;
  onAdd: (item: WheelItem, rawShow?: TMDBShow) => void;
  onAddAll: (shows: TMDBShow[]) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = direction === "left" ? -600 : 600;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between px-1">
        <div>
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">
            {title}
          </h2>
          <p className="mt-1 text-sm text-[var(--text)]/65">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onAddAll(shows)}
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            + Add all row items
          </button>

          {/* Nav Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Scroll left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Scroll right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scroll Track */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-4 pt-1 scrollbar-none scroll-smooth"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {shows.map((show) => {
          const year =
            show.first_air_year && Number(show.first_air_year) > 0
              ? String(show.first_air_year)
              : undefined;

          const isAdded = addedIds.has(String(show.id));

          return (
            <div
              key={show.id}
              className="w-[160px] sm:w-[190px] shrink-0 space-y-2 group"
            >
              <div className="transition-transform duration-200 group-hover:-translate-y-1">
                <ShowCard
                  tmdbId={show.id}
                  title={show.name}
                  posterPath={show.poster_path}
                  subtitle={year}
                />
              </div>

              <button
                type="button"
                disabled={isAdded}
                onClick={() =>
                  onAdd(
                    {
                      id: show.id,
                      title: show.name,
                      posterPath: show.poster_path,
                    },
                    show,
                  )
                }
                className={`w-full rounded-full border px-3 py-2 text-xs font-medium transition-all ${
                  isAdded
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 cursor-default"
                    : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                }`}
              >
                {isAdded ? "In Pool" : "Add to wheel"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
