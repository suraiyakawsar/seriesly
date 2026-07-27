// "use client";

// import { useEffect, useState } from "react";
// import { useRouter } from "next/navigation";
// import { createClient } from "@/lib/supabase/client";
// import { useTheme } from "next-themes";
// import ImportModal from "@/components/ImportModal";

// export default function SettingsPage() {
//   const router = useRouter();
//   const [email, setEmail] = useState<string | null>(null);
//   const [fullName, setFullName] = useState("");
//   const [status, setStatus] = useState<
//     "idle" | "loading" | "saving" | "saved" | "error"
//   >("loading");
//   const [errorMsg, setErrorMsg] = useState("");
//   const [isImportOpen, setIsImportOpen] = useState(false);
//   const { theme, setTheme } = useTheme();

//   useEffect(() => {
//     (async () => {
//       const supabase = createClient();
//       const {
//         data: { user },
//       } = await supabase.auth.getUser();
//       if (!user) {
//         router.push("/login");
//         return;
//       }
//       setEmail(user.email ?? null);
//       setFullName(user.user_metadata?.full_name ?? "");
//       setStatus("idle");
//     })();
//   }, [router]);

//   async function handleSave(e: React.FormEvent) {
//     e.preventDefault();
//     setStatus("saving");
//     const supabase = createClient();
//     const { error } = await supabase.auth.updateUser({
//       data: { full_name: fullName.trim() },
//     });
//     if (error) {
//       setErrorMsg(error.message);
//       setStatus("error");
//       return;
//     }
//     setStatus("saved");
//     router.refresh();
//   }

//   async function handleLogout() {
//     const supabase = createClient();
//     await supabase.auth.signOut();
//     router.push("/");
//     router.refresh();
//   }

//   if (status === "loading") {
//     return (
//       <p className="pt-20 text-center text-sm text-[var(--text)]">Loading…</p>
//     );
//   }

//   return (
//     <div className="max-w-lg mx-auto pt-16 pb-24">
//       <p className="text-xs uppercase tracking-widest text-[var(--text)]">
//         Account
//       </p>
//       <h1 className="font-display italic text-3xl mb-8">Settings</h1>

//       <form
//         onSubmit={handleSave}
//         className="space-y-5 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8"
//       >
//         <div>
//           <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
//             Email
//           </span>
//           <p className="text-sm">{email}</p>
//         </div>

//         <label className="block">
//           <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
//             Display name
//           </span>
//           <input
//             type="text"
//             value={fullName}
//             onChange={(e) => setFullName(e.target.value)}
//             placeholder="What should we call you?"
//             className="input"
//             maxLength={60}
//           />
//           <span className="block mt-1.5 text-xs text-[var(--text)]">
//             This replaces your email on your profile page. Leave blank to use
//             the part of your email before the @.
//           </span>
//         </label>

//         {status === "error" && <p className="text-rose text-sm">{errorMsg}</p>}
//         {status === "saved" && (
//           <p className="text-[var(--accent)] text-sm">Saved.</p>
//         )}

//         <button
//           type="submit"
//           disabled={status === "saving"}
//           className="btn px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--text)] font-medium hover:bg-[var(--accent)]-light transition-colors disabled:opacity-60"
//         >
//           {status === "saving" ? "Saving…" : "Save changes"}
//         </button>
//       </form>

//       {/* Import Data Section */}
//       <div className="mt-6 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8">
//         <h2 className="font-display italic text-xl mb-1">Import Library</h2>
//         <p className="text-sm text-[var(--text)] mb-4">
//           Bring your existing watch history from TVTime or MyAnimeList into your
//           library.
//         </p>
//         <button
//           type="button"
//           onClick={() => setIsImportOpen(true)}
//           className="btn px-5 py-2.5 rounded-full border border-[var(--border)] hover:border-[var(--accent)] transition-colors"
//         >
//           Import Data
//         </button>
//       </div>

//       <div className="mt-6 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8">
//         <h2 className="font-display italic text-xl mb-4">Theme</h2>

//         <div className="flex gap-3">
//           {["light", "dark", "pink"].map((t) => (
//             <button
//               key={t}
//               onClick={() => setTheme(t)}
//               className={`px-4 py-2 rounded-full border transition
//           ${theme === t ? "bg-[var(--accent)] text-[var(--text)]" : "border-[var(--border)]"}`}
//             >
//               {t}
//             </button>
//           ))}
//         </div>
//       </div>

//       <div className="mt-6 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8">
//         <h2 className="font-display italic text-xl mb-1">Log out</h2>
//         <p className="text-sm text-[var(--text)] mb-4">
//           Ends your session on this device.
//         </p>
//         <button
//           onClick={handleLogout}
//           className="btn px-5 py-2.5 rounded-full border border-[var(--border)] hover:border-signal transition-colors"
//         >
//           Log out
//         </button>
//       </div>

//       <ImportModal
//         isOpen={isImportOpen}
//         onClose={() => setIsImportOpen(false)}
//       />
//     </div>
//   );
// }

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "next-themes";
import ImportModal from "@/components/ImportModal";
import { FaUser, FaSun, FaMoon, FaPalette, FaSignOutAlt, FaFileImport, FaSave } from "react-icons/fa";

export default function SettingsPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "saving" | "saved" | "error"
  >("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [isImportOpen, setIsImportOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setEmail(user.email ?? null);
      setFullName(user.user_metadata?.full_name ?? "");
      setStatus("idle");
    })();
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      data: { full_name: fullName.trim() },
    });
    if (error) {
      setErrorMsg(error.message);
      setStatus("error");
      return;
    }
    setStatus("saved");
    router.refresh();
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  // Loading state
  if (status === "loading") {
    return (
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-[var(--text)]/60">Loading your settings…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-8rem)] py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Page header */}
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Account
          </p>
          <h1 className="text-3xl pb-2 md:text-4xl font-display italic tracking-tight bg-gradient-to-r from-[var(--accent)] to-yellow-400 bg-clip-text text-transparent">
            Settings
          </h1>
          <p className="text-sm text-[var(--text)]/60">
            Manage your profile, preferences, and data
          </p>
        </div>

        {/* ─── Profile Card ─────────────────────────────── */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-[var(--accent)]/10 flex items-center justify-center text-[var(--accent)]">
              <FaUser />
            </div>
            <h2 className="text-xl font-semibold">Profile</h2>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text)]/60 mb-1">
                Email
              </label>
              <p className="text-sm font-medium">{email}</p>
              <p className="mt-1 text-xs text-[var(--text)]/40">
                Your email address cannot be changed here.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text)]/60 mb-1">
                Display name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="What should we call you?"
                className="input w-full transition-all focus:ring-2 focus:ring-[var(--accent)]/50"
                maxLength={60}
              />
              <p className="mt-1.5 text-xs text-[var(--text)]/40">
                This replaces your email on your profile. Leave blank to use the part before @.
              </p>
            </div>

            {status === "error" && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-rose-400 text-sm">
                {errorMsg}
              </div>
            )}
            {status === "saved" && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-emerald-400 text-sm flex items-center gap-2">
                <span>✅</span> Saved successfully.
              </div>
            )}

            <button
              type="submit"
              disabled={status === "saving"}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[var(--accent)] to-yellow-400 text-[var(--text)] font-semibold shadow-lg hover:shadow-[0_0_30px_rgba(var(--accent-rgb),0.3)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
            >
              <FaSave className="text-sm" />
              {status === "saving" ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>

        {/* ─── Import Card ──────────────────────────────── */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
              <FaFileImport />
            </div>
            <h2 className="text-xl font-semibold">Import Library</h2>
          </div>
          <p className="text-sm text-[var(--text)]/60 mb-4">
            Bring your existing watch history from TVTime or MyAnimeList into your library.
          </p>
          <button
            type="button"
            onClick={() => setIsImportOpen(true)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
          >
            <FaFileImport className="text-sm" />
            Import Data
          </button>
        </section>

        {/* ─── Theme Card ────────────────────────────────── */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
              <FaPalette />
            </div>
            <h2 className="text-xl font-semibold">Theme</h2>
          </div>

          <div className="flex flex-wrap gap-3">
            {[
              { key: "light", label: "Light", icon: <FaSun /> },
              { key: "dark", label: "Dark", icon: <FaMoon /> },
              { key: "pink", label: "Pink", icon: <FaPalette /> },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTheme(t.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all ${theme === t.key
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--text)] shadow-md scale-105"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)]/80 hover:border-[var(--text)]/40"
                  }`}
              >
                {t.icon}
                {t.label}
                {theme === t.key && (
                  <span className="text-xs ml-1">✓</span>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* ─── Danger Zone (Logout) ────────────────────── */}
        <section className="rounded-3xl border border-rose-500/20 bg-rose-500/5 backdrop-blur-sm p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400">
              <FaSignOutAlt />
            </div>
            <h2 className="text-xl font-semibold text-rose-400">Log out</h2>
          </div>
          <p className="text-sm text-[var(--text)]/60 mb-4">
            Ends your session on this device. You'll need to log in again.
          </p>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 hover:border-rose-500 transition-colors"
          >
            <FaSignOutAlt className="text-sm" />
            Log out
          </button>
        </section>
      </div>

      {/* Import Modal */}
      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
      />
    </div>
  );
}