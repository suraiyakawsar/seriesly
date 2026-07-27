"use client";

import { useState } from "react";
import { deleteCustomList } from "@/app/actions";

type DeleteListButtonProps = {
  listId: string;
  listName: string;
};

export default function DeleteListButton({
  listId,
  listName,
}: DeleteListButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isConfirming) {
      setIsConfirming(true);
      return;
    }

    setIsPending(true);
    const res = await deleteCustomList(listId);
    setIsPending(false);

    if (res?.error) {
      console.error("Failed to delete list:", res.error);
      setIsConfirming(false);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsConfirming(false);
  };

  if (isConfirming) {
    return (
      <div className="flex items-center gap-1.5 shrink-0 z-10">
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="text-[10px] font-mono px-2 py-1 rounded-md bg-rose-500 text-[var(--text)] hover:bg-rose-600 disabled:opacity-50"
        >
          {isPending ? "Deleting..." : "Confirm"}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="text-[10px] font-mono px-2 py-1 rounded-md border border-[var(--border)] text-[var(--text)]/70 hover:bg-[var(--bg)]"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      title={`Delete ${listName}`}
      className="text-[var(--text)]/40 hover:text-rose-500 transition-colors p-1 rounded-md text-sm shrink-0 z-10"
    >
      🗑
    </button>
  );
}
