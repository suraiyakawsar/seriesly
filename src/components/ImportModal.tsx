"use client";

import { useState } from "react";

type ImportModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function ImportModal({ isOpen, onClose }: ImportModalProps) {
  const [source, setSource] = useState<"tvtime" | "mal">("tvtime");
  const [file, setFile] = useState<File | null>(null);
  const [malUsername, setMalUsername] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsImporting(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("source", source);

      if (source === "tvtime") {
        if (!file) throw new Error("Please select a TVTime CSV file.");
        formData.append("file", file);
      } else {
        if (file) {
          formData.append("file", file);
        } else if (malUsername) {
          formData.append("username", malUsername);
        } else {
          throw new Error(
            "Please upload an export file or enter your MAL username.",
          );
        }
      }

      const res = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });

      // const data = await res.json();
      let data;

      const contentType = res.headers.get("content-type");

      if (contentType?.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(text || "Server returned non-JSON response");
      }

      if (!res.ok) throw new Error(data.error || "Import failed.");


      setMessage({
        type: "success",
        text: `Successfully imported ${data.count ?? 0} items!`,
      });
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Something went wrong.",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display italic text-2xl">Import Library</h2>
          <button
            onClick={onClose}
            className="text-xs font-mono text-[var(--text)]/60 hover:text-[var(--text)]"
          >
            ✕ Close
          </button>
        </div>

        {/* Source Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[var(--surface)] border border-[var(--border)] rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setSource("tvtime");
              setFile(null);
              setMessage(null);
            }}
            className={`py-2 text-xs font-medium rounded-xl transition-all ${source === "tvtime"
              ? "bg-[var(--accent)] text-[var(--text)] font-semibold shadow-sm"
              : "text-[var(--text)]/70 hover:text-[var(--text)]"
              }`}
          >
            TVTime (CSV)
          </button>
          <button
            type="button"
            onClick={() => {
              setSource("mal");
              setFile(null);
              setMessage(null);
            }}
            className={`py-2 text-xs font-medium rounded-xl transition-all ${source === "mal"
              ? "bg-[var(--accent)] text-[var(--text)] font-semibold shadow-sm"
              : "text-[var(--text)]/70 hover:text-[var(--text)]"
              }`}
          >
            MyAnimeList
          </button>
        </div>

        <form onSubmit={handleImport} className="space-y-4">
          {source === "tvtime" ? (
            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wide text-[var(--text)]">
                TVTime Export File (.csv)
              </label>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-[var(--text)] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[var(--surface)] file:text-[var(--text)] hover:file:bg-[var(--border)]"
              />
              <p className="text-[11px] text-[var(--text)]/60">
                Export your data directly from TVTime settings as a `.csv` file.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
                  MAL Export File (.xml / .gz)
                </label>
                <input
                  type="file"
                  accept=".xml,.gz"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-[var(--text)] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[var(--surface)] file:text-[var(--text)] hover:file:bg-[var(--border)]"
                />
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-[var(--border)]"></div>
                <span className="flex-shrink mx-2 text-[10px] uppercase font-mono text-[var(--text)]/50">
                  Or
                </span>
                <div className="flex-grow border-t border-[var(--border)]"></div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
                  MAL Username
                </label>
                <input
                  type="text"
                  placeholder="e.g. MyAnimeListUser"
                  value={malUsername}
                  onChange={(e) => setMalUsername(e.target.value)}
                  className="w-full h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
          )}

          {message && (
            <p
              className={`text-xs p-3 rounded-xl border ${message.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                }`}
            >
              {message.text}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isImporting}
              className="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--text)] text-xs font-semibold disabled:opacity-50"
            >
              {isImporting ? "Importing…" : "Start Import"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

