// "use client";

// import { useEffect, useState } from "react";
// import { useRouter } from "next/navigation";
// import { createClient } from "@/lib/supabase/client";
// import { useTheme } from "next-themes";

// export default function SettingsPage() {
//   const router = useRouter();
//   const [email, setEmail] = useState<string | null>(null);
//   const [fullName, setFullName] = useState("");
//   const [status, setStatus] = useState<
//     "idle" | "loading" | "saving" | "saved" | "error"
//   >("loading");
//   const [errorMsg, setErrorMsg] = useState("");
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
//     </div>
//   );
// }

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "next-themes";
import ImportModal from "@/components/ImportModal";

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

  if (status === "loading") {
    return (
      <p className="pt-20 text-center text-sm text-[var(--text)]">Loading…</p>
    );
  }

  return (
    <div className="max-w-lg mx-auto pt-16 pb-24">
      <p className="text-xs uppercase tracking-widest text-[var(--text)]">
        Account
      </p>
      <h1 className="font-display italic text-3xl mb-8">Settings</h1>

      <form
        onSubmit={handleSave}
        className="space-y-5 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8"
      >
        <div>
          <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
            Email
          </span>
          <p className="text-sm">{email}</p>
        </div>

        <label className="block">
          <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
            Display name
          </span>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="What should we call you?"
            className="input"
            maxLength={60}
          />
          <span className="block mt-1.5 text-xs text-[var(--text)]">
            This replaces your email on your profile page. Leave blank to use
            the part of your email before the @.
          </span>
        </label>

        {status === "error" && <p className="text-rose text-sm">{errorMsg}</p>}
        {status === "saved" && (
          <p className="text-[var(--accent)] text-sm">Saved.</p>
        )}

        <button
          type="submit"
          disabled={status === "saving"}
          className="btn px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--text)] font-medium hover:bg-[var(--accent)]-light transition-colors disabled:opacity-60"
        >
          {status === "saving" ? "Saving…" : "Save changes"}
        </button>
      </form>

      {/* Import Data Section */}
      <div className="mt-6 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8">
        <h2 className="font-display italic text-xl mb-1">Import Library</h2>
        <p className="text-sm text-[var(--text)] mb-4">
          Bring your existing watch history from TVTime or MyAnimeList into your
          library.
        </p>
        <button
          type="button"
          onClick={() => setIsImportOpen(true)}
          className="btn px-5 py-2.5 rounded-full border border-[var(--border)] hover:border-[var(--accent)] transition-colors"
        >
          Import Data
        </button>
      </div>

      <div className="mt-6 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8">
        <h2 className="font-display italic text-xl mb-4">Theme</h2>

        <div className="flex gap-3">
          {["light", "dark", "pink"].map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`px-4 py-2 rounded-full border transition
          ${theme === t ? "bg-[var(--accent)] text-[var(--text)]" : "border-[var(--border)]"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 card rounded-3xl bg-[var(--card)] border border-[var(--border)] shadow-sm p-6 sm:p-8">
        <h2 className="font-display italic text-xl mb-1">Log out</h2>
        <p className="text-sm text-[var(--text)] mb-4">
          Ends your session on this device.
        </p>
        <button
          onClick={handleLogout}
          className="btn px-5 py-2.5 rounded-full border border-[var(--border)] hover:border-signal transition-colors"
        >
          Log out
        </button>
      </div>

      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
      />
    </div>
  );
}
