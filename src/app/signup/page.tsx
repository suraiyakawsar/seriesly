"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle",
  );
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();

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

  if (status === "sent") {
    return (
      <div className="max-w-sm mx-auto pt-24 text-center">
        <h1 className="font-display italic text-2xl mb-3">Check your inbox</h1>
        <p className="text-sm text-[var(--text)]">
          We sent a confirmation link to {email}. Click it, then come back and
          log in.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto pt-20">
      <h1 className="font-display italic text-3xl mb-8">Create an account</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </Field>
        {status === "error" && <p className="text-rose text-sm">{errorMsg}</p>}
        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full py-2.5 rounded-full bg-[var(--accent)] text-[var(--text)] font-medium hover:bg-[var(--accent)]-light transition-colors disabled:opacity-60"
        >
          {status === "loading" ? "Creating account…" : "Sign up"}
        </button>
      </form>
      <p className="mt-6 text-sm text-center text-[var(--text)]">
        Already have an account?{" "}
        <Link href="/login" className="text-[var(--accent)] hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wide text-[var(--text)] mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}
