"use client";

import { useState } from "react";
import { removeShowFromCustomList } from "@/app/actions";

export default function RemoveShowButton({
  listId,
  tmdbId,
}: {
  listId: string;
  tmdbId: number;
}) {
  const [isPending, setIsPending] = useState(false);

  const handleRemove = async () => {
    setIsPending(true);
    await removeShowFromCustomList(listId, tmdbId);
    setIsPending(false);
  };

  return (
    <button
      type="button"
      onClick={handleRemove}
      disabled={isPending}
      title="Remove from list"
      className="p-1.5 rounded-full bg-black/60 hover:bg-rose-600 text-[var(--text)] transition-colors text-xs backdrop-blur-md"
    >
      ✕
    </button>
  );
}
