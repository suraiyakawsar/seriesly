"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type ListItem = {
  id: number | string;
  title: string;
  posterPath?: string | null;
  addedAt?: string;
};

type ListContextType = {
  watchlist: ListItem[];
  favorites: ListItem[];
  addToWatchlist: (item: Omit<ListItem, "addedAt">) => void;
  removeFromWatchlist: (id: number | string) => void;
  isInWatchlist: (id: number | string) => boolean;
  addToFavorites: (item: Omit<ListItem, "addedAt">) => void;
  removeFromFavorites: (id: number | string) => void;
  isInFavorites: (id: number | string) => boolean;
};

type WatchItem = {
  id: number | string;
  title: string;
  posterPath: string | null;
};

const ListContext = createContext<ListContextType | undefined>(undefined);

export function ListProvider({ children }: { children: React.ReactNode }) {
  const [watchlist, setWatchlist] = useState<ListItem[]>([]);
  const [favorites, setFavorites] = useState<ListItem[]>([]);
  const supabase = createClient();

  useEffect(() => {
    async function loadWatchlist() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data } = await supabase
        .from("user_shows")
        .select("tmdb_id, shows(title, poster_path)")
        .eq("user_id", user.id)
        .eq("watch_status", "plan_to_watch");

      if (data) {
        const items = data.map((row: any) => ({
          id: row.tmdb_id,
          title: row.shows?.title ?? "",
          posterPath: row.shows?.poster_path ?? null,
          addedAt: row.created_at ?? new Date().toISOString(), // <--- Pass addedAt here
        }));
        setWatchlist(items);
      }
    }

    loadWatchlist();
  }, []);

  // Load from LocalStorage on mount
  useEffect(() => {
    const savedWatchlist = localStorage.getItem("seriesly_watchlist");
    const savedFavorites = localStorage.getItem("seriesly_favorites");

    if (savedWatchlist) setWatchlist(JSON.parse(savedWatchlist));
    if (savedFavorites) setFavorites(JSON.parse(savedFavorites));
  }, []);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem("seriesly_watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem("seriesly_favorites", JSON.stringify(favorites));
  }, [favorites]);

  const addToWatchlist = (item: Omit<ListItem, "addedAt">) => {
    setWatchlist((prev) => {
      if (prev.some((i) => String(i.id) === String(item.id))) return prev;
      return [...prev, { ...item, addedAt: new Date().toISOString() }];
    });
  };

  const removeFromWatchlist = (id: number | string) => {
    setWatchlist((prev) => prev.filter((i) => String(i.id) !== String(id)));
  };

  const isInWatchlist = (id: number | string) =>
    watchlist.some((i) => String(i.id) === String(id));

  const addToFavorites = (item: Omit<ListItem, "addedAt">) => {
    setFavorites((prev) => {
      if (prev.some((i) => String(i.id) === String(item.id))) return prev;
      return [...prev, { ...item, addedAt: new Date().toISOString() }];
    });
  };

  const removeFromFavorites = (id: number | string) => {
    setFavorites((prev) => prev.filter((i) => String(i.id) !== String(id)));
  };

  const isInFavorites = (id: number | string) =>
    favorites.some((i) => String(i.id) === String(id));

  return (
    <ListContext.Provider
      value={{
        watchlist,
        favorites,
        addToWatchlist,
        removeFromWatchlist,
        isInWatchlist,
        addToFavorites,
        removeFromFavorites,
        isInFavorites,
      }}
    >
      {children}
    </ListContext.Provider>
  );
}

export function useList() {
  const context = useContext(ListContext);
  if (!context) {
    throw new Error("useList must be used within a ListProvider");
  }
  return context;
}
