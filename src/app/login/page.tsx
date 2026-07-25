"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

// Only ever redirect to a same-site relative path — never trust `next`
// enough to send someone off to an arbitrary external URL.
function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

// useSearchParams() requires a Suspense boundary above it in the App Router
// (otherwise the build errors/de-opts the whole page to client-only
// rendering), so the actual form lives in LoginForm and this just wraps it.
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setErrorMsg(error.message);
      setStatus("error");
      return;
    }
    router.push(safeNextPath(searchParams.get("next")));
    router.refresh();
  }

  return (
    <div className="max-w-sm mx-auto pt-20">
      <h1 className="font-display italic text-3xl mb-8">Log in</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
            Email
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </label>
        <label className="block">
          <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
            Password
          </span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </label>
        {status === "error" && <p className="text-rose text-sm">{errorMsg}</p>}
        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full py-2.5 rounded-full bg-[var(--accent)] font-medium hover:bg-[var(--accent)]-light transition-colors disabled:opacity-60"
        >
          {status === "loading" ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-sm text-center text-[var(--text)]">
        New here?{" "}
        <Link href="/signup" className="text-[var(--accent)] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
