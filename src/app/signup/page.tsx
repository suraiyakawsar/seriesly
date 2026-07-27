// "use client";

// import { useState } from "react";
// import { useRouter } from "next/navigation";
// import Link from "next/link";
// import { createClient } from "@/lib/supabase/client";
// import { FaDiscord } from "react-icons/fa";

// export default function SignupPage() {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
//     "idle",
//   );
//   const [errorMsg, setErrorMsg] = useState("");
//   const router = useRouter();

//   async function handleSubmit(e: React.FormEvent) {
//     e.preventDefault();
//     setStatus("loading");
//     const supabase = createClient();
//     const { error } = await supabase.auth.signUp({ email, password });
//     if (error) {
//       setErrorMsg(error.message);
//       setStatus("error");
//       return;
//     }
//     setStatus("sent");
//   }

//   async function handleDiscordSignIn() {
//     const supabase = createClient();
//     const { error } = await supabase.auth.signInWithOAuth({
//       provider: "discord",
//       options: {
//         redirectTo: `${window.location.origin}/auth/callback`,
//       },
//     });
//     if (error) {
//       setErrorMsg(error.message);
//       setStatus("error");
//     }
//   }

//   if (status === "sent") {
//     return (
//       <div className="max-w-sm mx-auto pt-24 text-center">
//         <h1 className="font-display italic text-2xl mb-3">Check your inbox</h1>
//         <p className="text-sm text-[var(--text)]">
//           We sent a confirmation link to {email}. Click it, then come back and
//           log in.
//         </p>
//       </div>
//     );
//   }

//   return (
//     <div className="max-w-sm mx-auto pt-20">
//       <h1 className="font-display italic text-3xl mb-8 ">Create an account</h1>

//       {/* Discord Button */}
//       <button
//         onClick={handleDiscordSignIn}
//         className="w-full flex items-center justify-center gap-3 py-2.5 rounded-full bg-[#5865F2] text-white font-medium hover:bg-[#4752C4] transition-colors"
//       >
//         <FaDiscord />
//         Sign up with Discord
//       </button>

//       {/* Divider */}
//       <div className="relative my-6">
//         <div className="absolute inset-0 flex items-center">
//           <div className="w-full border-t border-[var(--border)]" />
//         </div>
//         <div className="relative flex justify-center text-xs uppercase">
//           <span className="bg-[var(--bg)] px-2 text-[var(--text)]/50">
//             Or continue with email
//           </span>
//         </div>
//       </div>

//       <form onSubmit={handleSubmit} className="space-y-4">
//         <Field label="Email">
//           <input
//             type="email"
//             required
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//             className="input"
//           />
//         </Field>
//         <Field label="Password">
//           <input
//             type="password"
//             required
//             minLength={6}
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//             className="input"
//           />
//         </Field>
//         {status === "error" && <p className="text-rose text-sm">{errorMsg}</p>}
//         <button
//           type="submit"
//           disabled={status === "loading"}
//           className="w-full py-2.5 rounded-full bg-[var(--accent)] text-[var(--text)] font-medium hover:bg-[var(--accent)]/80 transition-colors disabled:opacity-60"
//         >
//           {status === "loading" ? "Creating account…" : "Sign up"}
//         </button>
//       </form>
//       <p className="mt-6 text-sm text-center text-[var(--text)]">
//         Already have an account?{" "}
//         <Link href="/login" className="text-[var(--accent)] hover:underline">
//           Log in
//         </Link>
//       </p>
//     </div>
//   );
// }

// function Field({
//   label,
//   children,
// }: {
//   label: string;
//   children: React.ReactNode;
// }) {
//   return (
//     <label className="block">
//       <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
//         {label}
//       </span>
//       {children}
//     </label>
//   );
// }

"use client";

import { useState } from "react";
// import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { FaDiscord } from "react-icons/fa";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");
  // const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setErrorMsg(error.message);
      setStatus("error");
      return;
    }
    setStatus("sent");
  }

  async function handleDiscordSignIn() {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setErrorMsg(error.message);
      setStatus("error");
    }
  }

  // ─── Success state ──────────────────────────────────────────
  if (status === "sent") {
    return (
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
        <div className="w-full max-w-md relative">
          <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-[var(--accent)] opacity-10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-purple-500 opacity-10 blur-3xl pointer-events-none" />

          <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm p-8 shadow-2xl text-center space-y-4">
            <div className="text-4xl">📬</div>
            <h1 className="text-3xl font-display italic">Check your inbox</h1>
            <p className="text-sm text-[var(--text)]/60">
              We sent a confirmation link to <strong>{email}</strong>.
              Click it to verify your account, then log in.
            </p>
            <Link
              href="/login"
              className="inline-block text-sm text-[var(--accent)] hover:underline"
            >
              ← Back to login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── Main form ──────────────────────────────────────────────
  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md relative">
        {/* Decorative blur orbs */}
        <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-[var(--accent)] opacity-10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-purple-500 opacity-10 blur-3xl pointer-events-none" />

        {/* Card */}
        <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm p-8 shadow-2xl">
          <div className="text-center space-y-2">
            <h1 className="text-4xl md:text-4xl font-display italic tracking-tight bg-gradient-to-r from-[var(--accent)] to-yellow-400 bg-clip-text text-transparent">
              Create your account
            </h1>
            <p className="text-sm text-[var(--text)]/60">
              Join SerieslyBro. and start building your watchlist
            </p>
          </div>

          {/* Discord Button */}
          <button
            onClick={handleDiscordSignIn}
            className="mt-8 w-full flex items-center justify-center gap-3 py-3 rounded-full bg-[#5865F2] text-white font-medium hover:bg-[#4752C4] transition-all duration-300 shadow-lg hover:shadow-[0_0_30px_rgba(88,101,242,0.3)] group"
          >
            <FaDiscord className="text-xl group-hover:scale-110 transition-transform" />
            <span>Continue with Discord</span>
          </button>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border)]/60" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-[var(--surface)] px-4 text-xs uppercase tracking-wider text-[var(--text)]/40">
                Or use email
              </span>
            </div>
          </div>

          {/* Email Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text)]/60 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input w-full transition-all focus:ring-2 focus:ring-[var(--accent)]/50"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text)]/60 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input w-full transition-all focus:ring-2 focus:ring-[var(--accent)]/50"
                placeholder="••••••••"
              />
              <p className="mt-1 text-xs text-[var(--text)]/40">
                At least 6 characters
              </p>
            </div>

            {status === "error" && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-rose-400 text-sm">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[var(--accent)] to-yellow-400 text-black font-semibold shadow-lg hover:shadow-[0_0_30px_rgba(var(--accent-rgb),0.3)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100"
            >
              {status === "loading" ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4 text-black"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Creating account…
                </span>
              ) : (
                "Sign up"
              )}
            </button>
          </form>

          <p className="mt-6 text-sm text-center text-[var(--text)]/60">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-[var(--accent)] font-semibold hover:underline transition-colors"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}