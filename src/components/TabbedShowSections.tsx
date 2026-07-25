"use client";

import { useState } from "react";
import ShowCard from "@/components/ShowCard";
import { UserShowRow } from "@/types";
import EmptyPanelMessage from "@/components/ui/EmptyPanelMessage";

type Props = {
  favorites: UserShowRow[];
  watching: UserShowRow[];
  planToWatch: UserShowRow[];
  completed: UserShowRow[];
  dropped: UserShowRow[];
  episodeCounts: Map<number, number>;
  pageSize?: number;
};

export default function TabbedShowSections({
  favorites,
  watching,
  planToWatch,
  completed,
  dropped,
  episodeCounts,
  pageSize = 15,
}: Props) {
  const tabs = [
    { key: "watching", label: "Watching", data: watching },
    { key: "plan", label: "Plan", data: planToWatch },
    { key: "completed", label: "Completed", data: completed },
    { key: "favorites", label: "Favorites", data: favorites },
    { key: "dropped", label: "Dropped", data: dropped },
  ];

  const [activeTab, setActiveTab] = useState("watching");
  const [currentPage, setCurrentPage] = useState(1);

  const currentTab = tabs.find((t) => t.key === activeTab) ?? tabs[0];
  const listData = currentTab.data;

  const totalPages = Math.ceil(listData.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedItems = listData.slice(startIndex, startIndex + pageSize);

  function handleTabChange(tabKey: string) {
    setActiveTab(tabKey);
    setCurrentPage(1);
  }

  // 5-page sliding window for pagination
  const maxVisiblePages = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  const visiblePages = Array.from(
    { length: Math.max(0, endPage - startPage + 1) },
    (_, i) => startPage + i,
  );

  return (
    <div className="space-y-6">
      {/* Tabs Row */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => handleTabChange(tab.key)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
              activeTab === tab.key
                ? "bg-[var(--accent)] text-black font-semibold shadow-sm"
                : "bg-[var(--card)] text-[var(--text)] border border-[var(--border)] hover:bg-[var(--surface)]"
            }`}
          >
            {tab.label} ({tab.data.length})
          </button>
        ))}
      </div>

      {/* Grid Content */}
      {paginatedItems.length > 0 ? (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {paginatedItems.map((row) => {
            const show = row.shows! as any;
            const epsCount = episodeCounts.get(show.tmdb_id);

            const yearStr = show.first_air_year
              ? `${show.first_air_year}`
              : null;
            const epsStr = epsCount ? `${epsCount} eps` : null;
            const subtitle = [yearStr, epsStr].filter(Boolean).join(" · ");

            return (
              <ShowCard
                key={show.tmdb_id}
                tmdbId={show.tmdb_id}
                title={show.title}
                posterPath={show.poster_path}
                subtitle={subtitle || undefined}
              />
            );
          })}
        </div>
      ) : (
        <EmptyPanelMessage
          title="Nothing here yet"
          body="This section is empty. Start tracking shows to populate it."
        />
      )}

      {/* Truncated Pagination Controls with First («) and Last (») Jump Buttons */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-4 border-t border-[var(--border)]">
          {/* First Page Button */}
          <button
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
            title="First Page"
            className="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs font-medium disabled:opacity-30 hover:bg-[var(--surface)] transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            «
          </button>

          {/* Previous Page Button */}
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            title="Previous Page"
            className="px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs font-medium disabled:opacity-30 hover:bg-[var(--surface)] transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            ‹
          </button>

          {/* Truncated Numbered Buttons */}
          {visiblePages.map((pageNum) => (
            <button
              key={pageNum}
              onClick={() => setCurrentPage(pageNum)}
              className={`min-w-[32px] h-8 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                currentPage === pageNum
                  ? "bg-[var(--accent)] text-black font-bold shadow-sm"
                  : "bg-[var(--card)] text-[var(--text)] border border-[var(--border)] hover:bg-[var(--surface)]"
              }`}
            >
              {pageNum}
            </button>
          ))}

          {/* Next Page Button */}
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            title="Next Page"
            className="px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs font-medium disabled:opacity-30 hover:bg-[var(--surface)] transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            ›
          </button>

          {/* Last Page Button */}
          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
            title="Last Page"
            className="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs font-medium disabled:opacity-30 hover:bg-[var(--surface)] transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            »
          </button>
        </div>
      )}
    </div>
  );
}
