"use client";

import { useState, useEffect } from "react";
import {
  createCustomList,
  addShowToCustomList,
  removeShowFromCustomList,
} from "@/app/actions";
import { createClient } from "@/lib/supabase/client";

type CustomList = {
  id: string;
  name: string;
  hasShow?: boolean;
};

type AddToListModalProps = {
  isOpen: boolean;
  onClose: () => void;
  show: {
    tmdbId: number;
    title: string;
    posterPath: string | null;
  };
};

export default function AddToListModal({
  isOpen,
  onClose,
  show,
}: AddToListModalProps) {
  const [lists, setLists] = useState<CustomList[]>([]);
  const [newListName, setNewListName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    if (!isOpen) return;

    async function fetchUserLists() {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch lists with check for whether this tmdbId exists in the list
      const { data: userLists } = await supabase
        .from("custom_lists")
        .select("id, name, custom_list_items(tmdb_id)")
        .eq("user_id", user.id);

      if (userLists) {
        const formatted = userLists.map((l: any) => ({
          id: l.id,
          name: l.name,
          hasShow: l.custom_list_items?.some(
            (item: any) => item.tmdb_id === show.tmdbId,
          ),
        }));
        setLists(formatted);
      }
      setLoading(false);
    }

    fetchUserLists();
  }, [isOpen, show.tmdbId]);

  if (!isOpen) return null;

  const handleToggleList = async (list: CustomList) => {
    // Optimistic state
    setLists((prev) =>
      prev.map((l) => (l.id === list.id ? { ...l, hasShow: !l.hasShow } : l)),
    );

    if (list.hasShow) {
      await removeShowFromCustomList(list.id, show.tmdbId);
    } else {
      await addShowToCustomList({
        listId: list.id,
        tmdbId: show.tmdbId,
        title: show.title,
        posterPath: show.posterPath,
      });
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;

    setIsCreating(true);
    const res = await createCustomList(newListName);
    setIsCreating(false);

    if (res.list) {
      // Auto-add show to newly created list
      await addShowToCustomList({
        listId: res.list.id,
        tmdbId: show.tmdbId,
        title: show.title,
        posterPath: show.posterPath,
      });

      setLists((prev) => [
        ...prev,
        { id: res.list.id, name: res.list.name, hasShow: true },
      ]);
      setNewListName("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold truncate">
            Add "{show.title}" to Custom List
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--text)]/50 hover:text-[var(--text)] text-xl"
          >
            ×
          </button>
        </div>

        {/* Existing Lists */}
        <div className="max-h-60 overflow-y-auto space-y-2">
          {loading ? (
            <p className="text-xs text-[var(--text)]/50 text-center py-4">
              Loading lists...
            </p>
          ) : lists.length === 0 ? (
            <p className="text-xs text-[var(--text)]/50 text-center py-4">
              No custom lists found. Create one below!
            </p>
          ) : (
            lists.map((list) => (
              <button
                key={list.id}
                type="button"
                onClick={() => handleToggleList(list)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-medium transition-colors ${
                  list.hasShow
                    ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--text)]/30"
                }`}
              >
                <span>{list.name}</span>
                <span>{list.hasShow ? "✓" : "+"}</span>
              </button>
            ))
          )}
        </div>

        {/* Create New List */}
        <form
          onSubmit={handleCreateList}
          className="flex gap-2 border-t border-[var(--border)]/50 pt-4"
        >
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="Create new list..."
            className="flex-1 h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={!newListName.trim() || isCreating}
            className="h-10 px-4 rounded-xl bg-[var(--accent)] text-black text-xs font-semibold disabled:opacity-50"
          >
            Create
          </button>
        </form>
      </div>
    </div>
  );
}
