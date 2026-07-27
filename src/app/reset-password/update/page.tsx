// app/reset-password/update/page.tsx (fixed)
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function UpdatePasswordPage() {
    const [password, setPassword] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [errorMsg, setErrorMsg] = useState("");
    const router = useRouter();

    useEffect(() => {
        const checkSession = async () => {
            const supabase = createClient();
            const { data, error } = await supabase.auth.getSession();
            if (error || !data.session) {
                setErrorMsg("Invalid or expired reset link. Please request a new one.");
                setStatus("error");
                return;
            }
            setStatus("idle");
        };
        checkSession();
    }, []);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setStatus("loading");
        setErrorMsg("");
        const supabase = createClient();
        const { error } = await supabase.auth.updateUser({ password });
        if (error) {
            setErrorMsg(error.message);
            setStatus("error");
            return;
        }
        setStatus("success");
        setTimeout(() => router.push("/login"), 2000);
    }

    // Success state
    if (status === "success") {
        return (
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
                <div className="w-full max-w-md text-center space-y-4">
                    <div className="text-4xl">✅</div>
                    <h1 className="text-3xl font-display italic">Password updated</h1>
                    <p className="text-sm text-[var(--text)]/60">
                        Your password has been changed. You’ll be redirected shortly.
                    </p>
                    <Link href="/login" className="text-sm text-[var(--accent)] hover:underline">
                        Log in now →
                    </Link>
                </div>
            </div>
        );
    }

    // Error state (invalid/expired link)
    if (status === "error") {
        return (
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
                <div className="w-full max-w-md text-center space-y-4">
                    <div className="text-4xl">❌</div>
                    <h1 className="text-3xl font-display italic">Link expired</h1>
                    <p className="text-sm text-[var(--text)]/60">{errorMsg}</p>
                    <Link href="/reset-password" className="text-sm text-[var(--accent)] hover:underline">
                        Request a new link →
                    </Link>
                </div>
            </div>
        );
    }

    // Normal form – status is "idle" or "loading"
    return (
        <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
            <div className="w-full max-w-md relative">
                <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-[var(--accent)] opacity-10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-purple-500 opacity-10 blur-3xl pointer-events-none" />

                <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm p-8 shadow-2xl">
                    <div className="text-center space-y-2">
                        <h1 className="text-3xl md:text-4xl font-display italic tracking-tight">
                            Set new password
                        </h1>
                        <p className="text-sm text-[var(--text)]/60">
                            Enter your new password below
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text)]/60 mb-1">
                                New password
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
                            <p className="mt-1 text-xs text-[var(--text)]/40">Min. 6 characters</p>
                        </div>

                        {/* No error display here – it's handled by the early return above */}

                        <button
                            type="submit"
                            disabled={status === "loading"}
                            className="w-full py-3 rounded-full bg-gradient-to-r from-[var(--accent)] to-yellow-400 text-[var(--text)] font-semibold shadow-lg hover:shadow-[0_0_30px_rgba(var(--accent-rgb),0.3)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                        >
                            {status === "loading" ? "Updating…" : "Update password"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}