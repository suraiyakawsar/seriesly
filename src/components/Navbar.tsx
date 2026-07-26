"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client"; // Use browser client
import {
  LuSearch,
  LuUpload,
  LuUser,
  LuSettings,
  LuMenu,
  LuX,
  LuSparkles,
  LuBell,
  LuTv,
  LuList,
} from "react-icons/lu";

import ThemeToggle from "./ThemeToggle";
import LogoutButton from "./LogoutButton";

interface NavbarClientProps {
  initialUser: any;
}

export default function NavbarClient({ initialUser }: NavbarClientProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState(initialUser);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Mock Unread Notifications Count & Data
  const [unreadCount, setUnreadCount] = useState(2);
  const notifications = [
    {
      id: 1,
      title: "New Episode Available",
      desc: "Severance Season 2 Episode 1 is now live!",
      time: "2h ago",
    },
    {
      id: 2,
      title: "Series Updated",
      desc: "The Bear was added to your watchlist updates.",
      time: "1d ago",
    },
  ];

  // Global Keyboard Shortcut Listener for ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  // Sync state & listen for live auth state changes
  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const userInitial = (user?.user_metadata?.full_name ||
    user?.email ||
    "?")[0]?.toUpperCase();

  const displayName =
    user?.user_metadata?.full_name || user?.email || "Account";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--background)] text-[var(--text)] backdrop-blur-md transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link
          href="/"
          className="font-display italic text-[var(--text)] text-2xl tracking-tight group flex items-center gap-0.5"
        >
          <span>SerieslyBro</span>
          <span className="text-[var(--accent)] not-italic inline-block transition-transform group-hover:scale-125">
            .
          </span>
        </Link>

        {/* Quick Search Bar & Main Nav */}
        <div className="hidden md:flex items-center gap-3">
          {/* Search Trigger Button */}
          <button
            onClick={() => router.push("/search")}
            type="button"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/5 transition-all cursor-pointer"
          >
            <LuSearch className="w-4 h-4 text-[var(--accent)]" />
            <span>Search</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)] border border-[var(--border)] rounded">
              ⌘K
            </kbd>
          </button>

          {/* Lists Link */}
          <Link
            href="/lists"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              pathname?.startsWith("/list")
                ? "bg-[var(--accent)]/10 text-[var(--accent)] font-semibold"
                : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/5"
            }`}
          >
            <LuList className="w-4 h-4" />
            <span>Lists</span>
          </Link>

          {/* Import Nav Link
          <Link
            href="/import"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              pathname === "/import"
                ? "bg-[var(--accent)]/10 text-[var(--accent)] font-semibold"
                : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/5"
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Import</span>
          </Link> */}
        </div>

        {/* Right Section: Auth, Notifications & Settings */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-3">
              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  onClick={() => {
                    setIsNotificationsOpen(!isNotificationsOpen);
                    setIsDropdownOpen(false);
                  }}
                  className="relative p-2 rounded-full border border-[var(--border)] hover:border-[var(--accent)]/50 hover:bg-white/5 text-[var(--text-muted)] hover:text-[var(--text)] transition-all focus:outline-none"
                  title="Notifications"
                >
                  <LuBell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[var(--background)]" />
                  )}
                </button>

                {/* Notifications Popover */}
                {isNotificationsOpen && (
                  <div
                    className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--card,#ffffff)] shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2"
                    onMouseLeave={() => setIsNotificationsOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-[var(--border)] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--text)]">
                        Activity & Updates
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={() => setUnreadCount(0)}
                          className="text-[10px] text-[var(--accent)] hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border)]">
                      {notifications.map((item) => (
                        <div
                          key={item.id}
                          className="px-4 py-2.5 hover:bg-white/5 transition-colors cursor-pointer"
                        >
                          <div className="flex items-start gap-2.5">
                            <LuTv className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <p className="text-xs font-medium leading-tight">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] leading-tight">
                                {item.desc}
                              </p>
                              <span className="text-[9px] text-[var(--text-muted)] block pt-1">
                                {item.time}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => {
                    setIsDropdownOpen(!isDropdownOpen);
                    setIsNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2 p-1 rounded-full border border-[var(--border)] hover:border-[var(--accent)]/50 transition-all focus:outline-none"
                >
                  <div className="w-8 h-8 rounded-full bg-[var(--accent)]/20 border border-[var(--accent)] text-[var(--accent)] font-display italic text-sm flex items-center justify-center">
                    {userInitial}
                  </div>
                </button>

                {/* Profile Dropdown Menu */}
                {isDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-[var(--border)] bg-[var(--card,#ffffff)] shadow-xl py-2 z-50"
                    onMouseLeave={() => setIsDropdownOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-[var(--border)]">
                      <p className="text-xs text-[var(--text-muted)]">
                        Signed in as
                      </p>
                      <p className="text-sm font-medium truncate">
                        {displayName}
                      </p>
                    </div>

                    <Link
                      href="/profile"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-[var(--accent)]/10 hover:text-[var(--accent)] transition-colors"
                    >
                      <LuUser className="w-4 h-4" />
                      Profile
                    </Link>

                    <Link
                      href="/lists"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-[var(--accent)]/10 hover:text-[var(--accent)] transition-colors"
                    >
                      <LuList className="w-4 h-4" />
                      My Lists
                    </Link>

                    <Link
                      href="/settings"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-[var(--accent)]/10 hover:text-[var(--accent)] transition-colors"
                    >
                      <LuSettings className="w-4 h-4" />
                      Settings
                    </Link>

                    <div className="border-t border-[var(--border)] mt-1 pt-1 px-2">
                      <LogoutButton />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Logged Out State */
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-sm font-medium hover:text-[var(--accent)] transition-colors"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="btn flex items-center gap-1.5 px-4 py-1.5 text-sm rounded-full bg-[var(--accent)] text-[var(--text)] font-medium hover:opacity-90 active:scale-95 transition-all shadow-sm"
              >
                <LuSparkles className="w-3.5 h-3.5" />
                <span>Sign up</span>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg border border-[var(--border)] text-[var(--text)]"
          >
            {isMobileMenuOpen ? (
              <LuX className="w-5 h-5" />
            ) : (
              <LuMenu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-b border-[var(--border)] bg-[var(--background)] px-4 pt-2 pb-6 space-y-3">
          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              router.push("/search");
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card,#ffffff)] text-[var(--text-muted)] text-sm"
          >
            <span className="flex items-center gap-2">
              <LuSearch className="w-4 h-4 text-[var(--accent)]" />
              Find a show...
            </span>
            <kbd className="px-1.5 py-0.5 text-[10px] border border-[var(--border)] rounded">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/lists"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-3 py-2 text-base font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
          >
            <LuList className="w-5 h-5" />
            <span>Lists</span>
          </Link>

          <Link
            href="/import"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-3 py-2 text-base font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
          >
            <LuUpload className="w-5 h-5" />
            <span>Import</span>
          </Link>

          <hr className="border-[var(--border)]" />

          {user ? (
            <div className="space-y-2 pt-1">
              <div className="px-1 py-1 text-xs text-[var(--text-muted)]">
                Signed in as{" "}
                <span className="font-semibold text-[var(--text)]">
                  {displayName}
                </span>
              </div>

              <Link
                href="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 py-2 text-base font-medium"
              >
                <LuUser className="w-5 h-5" />
                Profile
              </Link>
              <Link
                href="/settings"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 py-2 text-base font-medium"
              >
                <LuSettings className="w-5 h-5" />
                Settings
              </Link>
              <div className="pt-2">
                <LogoutButton />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 pt-2">
              <Link
                href="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-medium border border-[var(--border)] rounded-lg"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-medium bg-[var(--accent)] text-[var(--text)] rounded-lg"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
