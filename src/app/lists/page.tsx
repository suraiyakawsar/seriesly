import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CreateListModalButton from "@/components/CreateListModalButton";
import DeleteListButton from "@/components/DeleteListButton";

export const dynamic = "force-dynamic";

export default async function ListsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: userLists, error } = await supabase
    .from("custom_lists")
    .select("id, name, description, created_at, custom_list_items(count)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching custom lists:", error.message);
  }

  const lists = userLists ?? [];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <h1 className="font-display italic text-3xl sm:text-4xl">
            Custom Lists
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text)]/70 mt-1">
            Organize your library into themed collections and watch orders.
          </p>
        </div>
        <CreateListModalButton />
      </div>

      {lists.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {lists.map((list: any) => {
            const itemCount = list.custom_list_items?.[0]?.count ?? 0;
            return (
              <div
                key={list.id}
                className="group relative flex flex-col justify-between rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-6 hover:border-[var(--accent)]/50 transition-all duration-200 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    {/* Fixed Route Link */}
                    <Link
                      href={`/lists/${list.id}`}
                      className="font-display italic text-xl font-semibold hover:text-[var(--accent)] transition-colors truncate flex-1"
                    >
                      {list.name}
                    </Link>
                    <DeleteListButton listId={list.id} listName={list.name} />
                  </div>

                  {list.description && (
                    <p className="text-xs text-[var(--text)]/70 line-clamp-2">
                      {list.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-6 mt-4 border-t border-[var(--border)]/50 text-xs">
                  <span className="font-mono text-[var(--text)]/60">
                    {itemCount} {itemCount === 1 ? "show" : "shows"}
                  </span>

                  {/* Fixed Route Link */}
                  <Link
                    href={`/lists/${list.id}`}
                    className="font-mono text-[var(--accent)] text-xs font-medium hover:underline flex items-center gap-1"
                  >
                    Manage List →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-4">
          <p className="font-display italic text-2xl">No lists yet</p>
          <p className="text-xs text-[var(--text)]/60 max-w-sm mx-auto">
            Create your first custom list to start grouping shows by theme or
            mood.
          </p>
        </div>
      )}
    </div>
  );
}
