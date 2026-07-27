// app/reset-password/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
        "idle"
    );
    const [errorMsg, setErrorMsg] = useState("");

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setStatus("loading");
        const supabase = createClient();
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password/update`,
        });
        if (error) {
            setErrorMsg(error.message);
            setStatus("error");
            return;
        }
        setStatus("sent");
    }

    if (status === "sent") {
        return (
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
                <div className="w-full max-w-md text-center space-y-4">
                    <h1 className="text-3xl font-display italic">Check your inbox</h1>
                    <p className="text-sm text-[var(--text)]/60">
                        We sent a password reset link to <strong>{email}</strong>.
                        Click the link in the email to set a new password.
                    </p>
                    <Link
                        href="/login"
                        className="inline-block text-sm text-[var(--accent)] hover:underline"
                    >
                        ← Back to login
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
            <div className="w-full max-w-md relative">
                {/* Decorative blur orbs */}
                <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-[var(--accent)] opacity-10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-purple-500 opacity-10 blur-3xl pointer-events-none" />

                <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm p-8 shadow-2xl">
                    <div className="text-center space-y-2">
                        <h1 className="text-3xl md:text-4xl font-display italic tracking-tight">
                            Reset your password
                        </h1>
                        <p className="text-sm text-[var(--text)]/60">
                            Enter your email and we'll send you a reset link
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="mt-8 space-y-4">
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

                        {status === "error" && (
                            <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-rose-400 text-sm">
                                {errorMsg}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={status === "loading"}
                            className="w-full py-3 rounded-full bg-gradient-to-r from-[var(--accent)] to-yellow-400 text-[var(--text)] font-semibold shadow-lg hover:shadow-[0_0_30px_rgba(var(--accent-rgb),0.3)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100"
                        >
                            {status === "loading" ? "Sending..." : "Send reset link"}
                        </button>
                    </form>

                    <p className="mt-6 text-sm text-center text-[var(--text)]/60">
                        Remember your password?{" "}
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