"use client";

import { useState } from "react";
import { createCustomList } from "@/app/actions";

export default function CreateListModalButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isPending) return;

    setIsPending(true);
    setError(null);

    const res = await createCustomList(name, description);

    setIsPending(false);

    if (res?.error) {
      setError(res.error);
    } else {
      setName("");
      setDescription("");
      setIsOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--text)] text-xs font-semibold hover:opacity-90 transition-opacity"
      >
        + Create New List
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold font-display italic">
                Create Custom List
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[var(--text)]/50 hover:text-[var(--text)] text-xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-[var(--text)]/70 mb-1">
                  List Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Sci-Fi Favorites, Weekend Binge"
                  className="w-full h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-[var(--text)]/70 mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief details about what's in this list..."
                  rows={3}
                  className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:border-[var(--accent)] resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-rose-500 font-mono">{error}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs hover:bg-[var(--bg)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!name.trim() || isPending}
                  className="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--text)] text-xs font-semibold disabled:opacity-50"
                >
                  {isPending ? "Creating..." : "Create List"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
