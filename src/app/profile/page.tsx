import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import ShowCard from "@/components/ShowCard";
import { createClient } from "@/lib/supabase/server";
import TabbedShowSections from "@/components/TabbedShowSections";
import { UserShowRow } from "@/types";
import EmptyPanelMessage from "@/components/ui/EmptyPanelMessage";

export const dynamic = "force-dynamic";

// ---------- Types ----------

type EpisodeRow = {
  tmdb_id: number;
  season_number: number;
  episode_number: number;
  watched_at: string;
  shows: {
    tmdb_id: number;
    title: string;
    poster_path: string | null;
    first_air_year: number | null;
  } | null;
};

type ListRow = {
  id: string;
  name: string;
};

// ---------- Helpers ----------

function formatRelativeDate(dateValue: string): string {
  const date = new Date(dateValue);
  const difference = Date.now() - date.getTime();
  const minutes = Math.floor(difference / (1000 * 60));
  const hours = Math.floor(difference / (1000 * 60 * 60));
  const days = Math.floor(difference / (1000 * 60 * 60 * 24));

  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function getDisplayName(user: { email?: string | null; user_metadata?: any }) {
  const fullName = user.user_metadata?.full_name?.trim();
  if (fullName) return fullName;
  if (!user.email) return "User";
  return user.email.split("@")[0];
}

// ---------- Main Page Component ----------

export default async function ProfilePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Fetch tracked shows with first_air_year included
  const { data: userShows } = await supabase
    .from("user_shows")
    .select(
      "watch_status, is_favorite, rating, created_at, shows(tmdb_id, title, poster_path, first_air_year, status)",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  // Fetch total episode count
  const { count: totalEpisodes } = await supabase
    .from("episode_progress")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  // Fetch recent episode progress with explicit foreign key relation
  const { data: allProgress } = await supabase
    .from("episode_progress")
    .select(
      "tmdb_id, season_number, episode_number, watched_at, shows:shows!episode_progress_tmdb_id_fkey(tmdb_id, title, poster_path, first_air_year)",
    )
    .eq("user_id", user.id)
    .order("watched_at", { ascending: false })
    .range(0, 20);
  // Fetch user custom lists with item counts
  const { data: userLists } = await supabase
    .from("custom_lists")
    .select("id, name, custom_list_items(count)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const trackedShows = ((userShows ?? []) as unknown as UserShowRow[]).filter(
    (row) => Boolean(row.shows),
  );
  const progressRows = (allProgress ?? []) as unknown as EpisodeRow[];
  const safeTotalEpisodes = totalEpisodes ?? 0;
  const lists = (userLists ?? []) as ListRow[];

  const episodeCountByShow = new Map<number, number>();
  for (const row of progressRows) {
    episodeCountByShow.set(
      row.tmdb_id,
      (episodeCountByShow.get(row.tmdb_id) ?? 0) + 1,
    );
  }

  const favorites = trackedShows.filter((row) => row.is_favorite);
  const watching = trackedShows.filter(
    (row) => row.watch_status === "watching",
  );
  const planToWatch = trackedShows.filter(
    (row) => row.watch_status === "plan_to_watch",
  );
  const completed = trackedShows.filter(
    (row) => row.watch_status === "completed",
  );
  const dropped = trackedShows.filter((row) => row.watch_status === "dropped");

  const ratedShows = trackedShows
    .filter((row) => row.rating != null)
    .sort((a, b) => {
      const ratingB =
        typeof b.rating === "string" ? parseFloat(b.rating) : (b.rating ?? 0);
      const ratingA =
        typeof a.rating === "string" ? parseFloat(a.rating) : (a.rating ?? 0);
      return ratingB - ratingA;
    })
    .slice(0, 4);

  const completionRate =
    trackedShows.length > 0
      ? Math.round((completed.length / trackedShows.length) * 100)
      : 0;
  const favoriteRate =
    trackedShows.length > 0
      ? Math.round((favorites.length / trackedShows.length) * 100)
      : 0;

  const latestActivity = progressRows[0]?.watched_at
    ? formatRelativeDate(progressRows[0].watched_at)
    : null;

  const memberSince = new Date(user.created_at).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const latestTrackedShow = trackedShows[0]?.shows;
  const displayName = getDisplayName(user);

  const statusBreakdown = [
    { label: "Watching", count: watching.length, tone: "bg-[var(--accent)]" },
    { label: "Plan to watch", count: planToWatch.length, tone: "bg-amber-500" },
    { label: "Completed", count: completed.length, tone: "bg-emerald-500" },
    { label: "Dropped", count: dropped.length, tone: "bg-rose-500" },
  ];

  if (trackedShows.length === 0) {
    return (
      <EmptyProfileState displayName={displayName} memberSince={memberSince} />
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6 xl:space-y-8">
      {/* HEADER PROFILE PANEL */}
      <div className="rounded-3xl bg-[var(--surface)] p-6 sm:p-8 border border-[var(--border)] space-y-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="w-16 h-16 rounded-2xl bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center font-display italic text-3xl shrink-0 border border-[var(--accent)]/20 shadow-sm">
              {displayName[0].toUpperCase()}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest font-mono text-[var(--accent)] bg-[var(--accent)]/10 px-2 py-0.5 rounded-full border border-[var(--accent)]/20">
                  Tracker Profile
                </span>
              </div>
              <h1 className="font-display italic text-3xl sm:text-4xl leading-tight mt-1">
                {displayName}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text)]/70 max-w-xl mt-1">
                Live snapshot of your library, episode progress, and activity
                logs.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/settings"
              className="px-5 py-2.5 rounded-full bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--surface)] transition-all duration-200 text-xs font-medium flex items-center gap-2"
            >
              <svg
                className="w-4 h-4 opacity-70"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Settings
            </Link>
          </div>
        </div>

        {/* QUICK METRIC PILLS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <InfoPill label="Member since" value={memberSince} />
          <InfoPill
            label="Latest activity"
            value={latestActivity ?? "No activity yet"}
          />
          <InfoPill
            label="Most recent track"
            value={
              latestTrackedShow
                ? `${latestTrackedShow.title} ${latestTrackedShow.first_air_year ? `(${latestTrackedShow.first_air_year})` : ""}`
                : "None tracked"
            }
          />
        </div>

        {/* STATS OVERVIEW GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 pt-2">
          <StatCard
            label="Shows tracked"
            value={trackedShows.length}
            hint="Total library"
          />
          <StatCard
            label="Watching"
            value={watching.length}
            hint="Active series"
          />
          <StatCard
            label="Episodes logged"
            value={safeTotalEpisodes}
            hint="Watch entries"
          />
          <StatCard
            label="Favorites"
            value={favorites.length}
            hint="Pinned shows"
          />
          <StatCard
            label="Completion"
            value={`${completionRate}%`}
            hint="Completed shows"
          />
          <StatCard
            label="Ratings set"
            value={ratedShows.length}
            hint="Scored shows"
          />
        </div>

        {/* FOCUS / PROGRESS BAR */}
        <div className="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs uppercase tracking-widest text-[var(--text)]/60 font-medium">
              Watch Focus
            </span>
            <span className="text-xs font-mono text-[var(--accent)]">
              {favoriteRate}% favorite rate
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text)]/80">
            {watching.length > 0
              ? `${watching.length} show${watching.length === 1 ? "" : "s"} currently in active rotation.`
              : "No show currently in active rotation."}
            {lists.length > 0
              ? ` You have ${lists.length} custom list${lists.length === 1 ? "" : "s"} created.`
              : ""}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <MetricLine
              label="Watching"
              value={watching.length}
              total={trackedShows.length}
              tone="bg-[var(--accent)]"
            />
            <MetricLine
              label="Plan to watch"
              value={planToWatch.length}
              total={trackedShows.length}
              tone="bg-amber-500"
            />
            <MetricLine
              label="Completed"
              value={completed.length}
              total={trackedShows.length}
              tone="bg-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN DASHBOARD GRID */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* LEFT COLUMN: WATCH STATUS & RECENT ACTIVITY */}
        <div className="space-y-6">
          <DashboardPanel title="Watch status" subtitle="Library distribution">
            <div className="space-y-4 p-1">
              {statusBreakdown.map((item) => (
                <StatusBar
                  key={item.label}
                  label={item.label}
                  count={item.count}
                  total={trackedShows.length}
                  tone={item.tone}
                />
              ))}
            </div>
          </DashboardPanel>

          <DashboardPanel
            title="Recent activity"
            subtitle="Latest episodes logged"
            viewAllHref={
              progressRows.length > 0 ? "/profile/activity" : undefined
            }
          >
            {progressRows.length > 0 ? (
              <div className="space-y-2.5 p-1">
                {progressRows.slice(0, 5).map((episode) => {
                  const title =
                    episode.shows?.title ?? `Show #${episode.tmdb_id}`;
                  const posterPath = episode.shows?.poster_path ?? null;
                  const year = episode.shows?.first_air_year ?? null;

                  return (
                    <ActivityRow
                      key={`${episode.tmdb_id}-${episode.season_number}-${episode.episode_number}-${episode.watched_at}`}
                      tmdbId={episode.tmdb_id}
                      title={title}
                      year={year}
                      posterPath={posterPath}
                      detail={`Season ${episode.season_number}, Episode ${episode.episode_number}`}
                      meta={formatRelativeDate(episode.watched_at)}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyPanelMessage
                title="No episode history yet"
                body="Mark episodes as watched and they will appear here."
              />
            )}
          </DashboardPanel>
        </div>

        {/* RIGHT COLUMN: TOP RATED, FAVORITES & LISTS */}
        <div className="space-y-6">
          <DashboardPanel title="Top rated" subtitle="Highest rated shows">
            {ratedShows.length > 0 ? (
              <div className="space-y-2.5 p-1">
                {ratedShows.map((row: any) => {
                  const show = row.shows ?? {};
                  return (
                    <RatedShowRow
                      key={show.tmdb_id}
                      tmdbId={show.tmdb_id}
                      title={show.title ?? "Untitled"}
                      posterPath={show.poster_path ?? null}
                      rating={Number(row.rating ?? 0)}
                      status={row.watch_status ?? null}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyPanelMessage
                title="No ratings yet"
                body="Rate shows on their details page to highlight your top picks."
              />
            )}
          </DashboardPanel>

          <DashboardPanel
            title="Favorites"
            subtitle="Pinned for quick access"
            viewAllHref={
              favorites.length > 0 ? "/profile/favorites" : undefined
            }
          >
            {favorites.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-1">
                {favorites.slice(0, 4).map((show) => (
                  <ShowCard
                    key={show.shows!.tmdb_id}
                    tmdbId={show.shows!.tmdb_id}
                    title={show.shows!.title}
                    posterPath={show.shows!.poster_path}
                    subtitle={
                      show.shows!.first_air_year
                        ? `${show.shows!.first_air_year}`
                        : undefined
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyPanelMessage
                title="No favorites yet"
                body="Star shows from their detail pages to display them here."
              />
            )}
          </DashboardPanel>

          <DashboardPanel
            title="Custom lists"
            subtitle="Your collections"
            viewAllHref="/lists"
          >
            {lists.length > 0 ? (
              <div className="space-y-2 p-1">
                {lists.map((list: any) => {
                  // 1. Updated relation query field to custom_list_items
                  const itemCounts = list.custom_list_items?.[0]?.count ?? 0;

                  return (
                    <Link
                      key={list.id}
                      // 2. Updated href to /lists/${list.id} matching app/lists/[id]/page.tsx
                      href={`/lists/${list.id}`}
                      className="flex items-center justify-between rounded-xl bg-[var(--card)] border border-[var(--border)] px-4 py-3 hover:border-[var(--accent)]/40 hover:bg-[var(--surface)] transition-all duration-150 active:scale-[0.99]"
                    >
                      <div>
                        <span className="font-display italic text-sm font-medium block">
                          {list.name}
                        </span>
                        <span className="text-[11px] text-[var(--text)]/60">
                          {itemCounts} show{itemCounts === 1 ? "" : "s"}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--accent)] bg-[var(--accent)]/10 px-2 py-0.5 rounded-full border border-[var(--accent)]/20">
                        View List →
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyPanelMessage
                title="No custom lists"
                body="Create lists to organize shows by themes, mood, or watchlists."
              />
            )}
          </DashboardPanel>
        </div>
      </div>

      {/* TRACKED SHOWS TABS SECTION WITH PAGINATION */}
      <DashboardPanel
        title="Tracked shows"
        subtitle="Full library split by status"
      >
        <TabbedShowSections
          favorites={favorites}
          watching={watching}
          planToWatch={planToWatch}
          completed={completed}
          dropped={dropped}
          episodeCounts={episodeCountByShow}
          pageSize={15}
        />
      </DashboardPanel>
    </div>
  );
}

// ---------- Sub-Components ----------

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-3.5">
      <p className="text-[10px] uppercase tracking-widest text-[var(--text)]/60 font-mono">
        {label}
      </p>
      <p className="mt-1 text-xs sm:text-sm text-[var(--text)] font-medium truncate">
        {value}
      </p>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint: string;
}) {
  return (
    <div className="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-3.5 transition-all duration-200 hover:border-[var(--accent)]/40">
      <p className="text-[10px] uppercase tracking-widest text-[var(--text)]/60 font-mono">
        {label}
      </p>
      <p className="mt-1.5 font-display italic text-2xl text-[var(--text)]">
        {value}
      </p>
      <p className="mt-0.5 text-[10px] text-[var(--text)]/50">{hint}</p>
    </div>
  );
}

function MetricLine({
  label,
  value,
  total,
  tone,
}: {
  label: string;
  value: number;
  total: number;
  tone: string;
}) {
  const width = total > 0 ? Math.max(4, Math.round((value / total) * 100)) : 0;
  return (
    <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--text)]/70">{label}</span>
        <span className="font-mono text-[var(--text)] font-medium">
          {value}
        </span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] overflow-hidden">
        <div
          className={`h-full rounded-full ${tone} transition-all duration-500`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function DashboardPanel({
  title,
  subtitle,
  viewAllHref,
  children,
}: {
  title: string;
  subtitle: string;
  viewAllHref?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-[var(--surface)] p-5 border border-[var(--border)] space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display italic text-2xl">{title}</h2>
          <p className="text-xs text-[var(--text)]/60">{subtitle}</p>
        </div>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="text-xs text-[var(--accent)] hover:underline shrink-0"
          >
            View all
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function StatusBar({
  label,
  count,
  total,
  tone,
}: {
  label: string;
  count: number;
  total: number;
  tone: string;
}) {
  const width = total > 0 ? Math.max(2, Math.round((count / total) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-[var(--text)]/70">{label}</span>
        <span className="font-mono text-[var(--text)] font-medium">
          {count}
        </span>
      </div>
      <div className="h-2 rounded-full bg-[var(--card)] border border-[var(--border)] overflow-hidden">
        <div
          className={`h-full rounded-full ${tone} transition-all duration-500`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

export function ActivityRow({
  tmdbId,
  title,
  year,
  posterPath,
  detail,
  meta,
}: {
  tmdbId: number;
  title: string;
  year?: number | null;
  posterPath: string | null;
  detail: string;
  meta: string;
}) {
  return (
    <Link
      href={`/show/${tmdbId}`}
      className="flex items-center gap-3.5 rounded-xl bg-[var(--card)] border border-[var(--border)] p-2.5 hover:border-[var(--accent)]/40 transition-all duration-150 active:scale-[0.99]"
    >
      <PosterThumb title={title} posterPath={posterPath} />
      <div className="min-w-0 flex-1">
        <p className="font-display italic text-sm truncate">{title}</p>
        <p className="text-xs text-[var(--text)]/70">
          {year ? (
            <span className="font-mono text-[var(--accent)] mr-1.5">
              {year}
            </span>
          ) : null}
          {detail}
        </p>
      </div>
      <p className="text-[11px] font-mono text-[var(--text)]/50 whitespace-nowrap">
        {meta}
      </p>
    </Link>
  );
}

export function PosterThumb({
  title,
  posterPath,
}: {
  title: string;
  posterPath: string | null;
}) {
  return (
    <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-[var(--surface)] border border-[var(--border)]">
      {posterPath ? (
        <Image
          src={`https://image.tmdb.org/t/p/w154${posterPath}`}
          alt={title}
          fill
          sizes="36px"
          className="object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center p-0.5 text-center font-display italic text-[8px] leading-tight text-[var(--text)]/60">
          {title}
        </div>
      )}
    </div>
  );
}

function RatedShowRow({
  tmdbId,
  title,
  posterPath,
  rating,
  status,
}: {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  rating: number;
  status: string | null;
}) {
  return (
    <Link
      href={`/show/${tmdbId}`}
      className="flex items-center gap-3.5 rounded-xl bg-[var(--card)] border border-[var(--border)] p-2.5 hover:border-[var(--accent)]/40 transition-all duration-150 active:scale-[0.99]"
    >
      <PosterThumb title={title} posterPath={posterPath} />
      <div className="min-w-0 flex-1">
        <p className="font-display italic text-sm truncate">{title}</p>
        <p className="text-xs text-[var(--text)]/70 font-mono mt-0.5"></p>
      </div>
      <div className="text-right">
        <p className="font-mono text-base font-semibold text-[var(--accent)]">
          {(rating / 2).toFixed(1)} ★
        </p>
        <p className="text-[9px] uppercase tracking-widest text-[var(--text)]/50">
          Score
        </p>
      </div>
    </Link>
  );
}

function EmptyProfileState({
  displayName,
  memberSince,
}: {
  displayName: string;
  memberSince: string;
}) {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-12">
      <div className="rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-8 sm:p-12 text-center">
        <div className="max-w-xl mx-auto space-y-4">
          <span className="w-20 h-20 rounded-2xl bg-[var(--accent)]/20 text-[var(--accent)] flex items-center justify-center font-display italic text-4xl mx-auto border border-[var(--accent)]/30">
            {displayName[0]?.toUpperCase() ?? "?"}
          </span>
          <p className="text-xs uppercase tracking-widest text-[var(--accent)] font-mono">
            Welcome to Seriesly
          </p>
          <h1 className="font-display italic text-4xl">{displayName}</h1>
          <p className="text-sm text-[var(--text)]/70">
            Your profile is ready. Start searching or log your favorite shows to
            unlock your personalized activity dashboard.
          </p>
          <p className="text-xs text-[var(--text)]/50">
            Member since {memberSince}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/search"
              className="px-6 py-2.5 rounded-full bg-[var(--accent)] text-black text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Find a show
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
