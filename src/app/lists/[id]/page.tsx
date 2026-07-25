// app/lists/[id]/page.tsx

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditListModalButton from "@/components/EditListModalButton";
import RemoveShowButton from "@/components/RemoveShowButton";
import AddShowSearchModal from "@/components/AddShowSearchModal";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function SingleListPage({ params }: Props) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: list, error } = await supabase
    .from("custom_lists")
    .select(
      "id, name, description, user_id, custom_list_items(tmdb_id, shows(tmdb_id, title, poster_path, first_air_year))",
    )
    .eq("id", id)
    .single(); // Removed .eq("user_id", user.id) temporarily to isolate RLS / User ID issues

  // LOGS FOR TERMINAL DEBUGGING
  if (error) {
    console.error("Supabase Error on /lists/[id]:", error);
  }
  console.log("Logged-in User ID:", user.id);
  console.log("List Record Fetched:", list);

  if (error || !list) {
    notFound();
  }

  // Security check after fetching
  if (list.user_id !== user.id) {
    notFound();
  }

  const items = (list.custom_list_items ?? [])
    .map((item: any) => item.shows)
    .filter(Boolean);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="space-y-4 border-b border-[var(--border)] pb-6">
        <Link
          href="/lists"
          className="text-xs font-mono text-[var(--text)]/60 hover:text-[var(--accent)] transition-colors"
        >
          ← Back to All Lists
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display italic text-3xl sm:text-5xl">
              {list.name}
            </h1>
            {list.description && (
              <p className="text-sm text-[var(--text)]/70 max-w-2xl">
                {list.description}
              </p>
            )}
            <p className="text-xs font-mono text-[var(--accent)] pt-1">
              {items.length} {items.length === 1 ? "show" : "shows"} in list
            </p>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2">
            <AddShowSearchModal listId={list.id} />
            <EditListModalButton list={list} />
          </div>
        </div>
      </div>

      {/* Shows Grid */}
      {items.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {items.map((show: any) => (
            <div
              key={show.tmdb_id}
              className="group relative flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
            >
              <div className="aspect-[2/3] w-full bg-[var(--bg)] relative overflow-hidden">
                {show.poster_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w500${show.poster_path}`}
                    alt={show.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[var(--text)]/40">
                    No Poster
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <RemoveShowButton listId={list.id} tmdbId={show.tmdb_id} />
                </div>
              </div>

              <div className="p-3 space-y-1">
                <p className="text-xs font-semibold truncate">{show.title}</p>
                {show.first_air_year && (
                  <p className="text-[10px] text-[var(--text)]/60 font-mono">
                    {show.first_air_year}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-2">
          <p className="font-display italic text-xl">This list is empty</p>
          <p className="text-xs text-[var(--text)]/60">
            Search for shows to add them to this list.
          </p>
        </div>
      )}
    </div>
  );
}
