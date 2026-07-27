"use client";

import { useState } from "react";
import { updateCustomList } from "@/app/actions";

export default function EditListModalButton({
  list,
}: {
  list: { id: string; name: string; description?: string | null };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(list.name);
  const [description, setDescription] = useState(list.description ?? "");
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isPending) return;

    setIsPending(true);
    const res = await updateCustomList(list.id, name, description);
    setIsPending(false);

    if (!res?.error) {
      setIsOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="px-4 py-2 rounded-full border border-[var(--border)] text-xs font-mono hover:bg-[var(--surface)] transition-colors"
      >
        ✎ Edit List Info
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-semibold font-display italic">
              Edit List Details
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-[var(--text)]/70 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-[var(--text)]/70 mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:border-[var(--accent)] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!name.trim() || isPending}
                  className="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--text)] text-xs font-semibold disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
