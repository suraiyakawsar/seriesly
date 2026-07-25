import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ShowCard from "@/components/ShowCard";
import { UserShowRow } from "@/types";
import EmptyPanelMessage from "@/components/ui/EmptyPanelMessage";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: userShows } = await supabase
    .from("user_shows")
    .select("is_favorite, shows(tmdb_id, title, poster_path, first_air_year)")
    .eq("user_id", user.id)
    .eq("is_favorite", true)
    .order("created_at", { ascending: false });

  const favorites = ((userShows ?? []) as unknown as UserShowRow[]).filter(
    (row) => Boolean(row.shows),
  );

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex items-baseline justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--text)]">
            Profile
          </p>
          <h1 className="font-display italic text-3xl">Favorite shows</h1>
        </div>
        <Link
          href="/profile"
          className="text-sm text-[var(--accent)] hover:underline"
        >
          Back to profile
        </Link>
      </div>

      {favorites.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {favorites.map((row) => (
            <ShowCard
              key={row.shows!.tmdb_id}
              tmdbId={row.shows!.tmdb_id}
              title={row.shows!.title}
              posterPath={row.shows!.poster_path}
              subtitle={
                row.shows!.first_air_year
                  ? String(row.shows!.first_air_year)
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <EmptyPanelMessage
          title="No favorites yet"
          body="Star shows from their detail pages and they'll surface here."
        />
      )}
    </div>
  );
}
