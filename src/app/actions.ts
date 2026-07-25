"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function revalidateTrackingPages() {
  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/favorites");
}

// PLAN TO WATCH
export async function addToPlanToWatch(show: {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  firstAirYear?: number | null;
}) {
  const supabase = await createClient(); // Handled synchronously or asynchronously depending on helper setup

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("Auth error in addToPlanToWatch:", authError?.message);
    return { error: "Not authenticated" };
  }

  // 1. Insert or update the show record first
  const { error: showErr } = await supabase.from("shows").upsert(
    {
      tmdb_id: show.tmdbId,
      title: show.title,
      poster_path: show.posterPath,
      first_air_year: show.firstAirYear ?? null,
    },
    { onConflict: "tmdb_id" },
  );

  if (showErr) {
    console.error("Error upserting into 'shows':", showErr.message);
    return { error: showErr.message };
  }

  // 2. Link the show to the user with status 'plan_to_watch'
  const { error: userShowErr } = await supabase.from("user_shows").upsert(
    {
      user_id: user.id,
      tmdb_id: show.tmdbId,
      watch_status: "plan_to_watch",
    },
    { onConflict: "user_id,tmdb_id" },
  );

  if (userShowErr) {
    console.error("Error upserting into 'user_shows':", userShowErr.message);
    return { error: userShowErr.message };
  }

  // Purge router cache for profile page
  revalidatePath("/profile", "page");
  revalidatePath("/");

  return { success: true };
}

export async function removeFromPlanToWatch(tmdbId: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("user_shows")
    .delete()
    .eq("user_id", user.id)
    .eq("tmdb_id", tmdbId);

  if (error) {
    console.error("Error deleting from user_shows:", error.message);
    return { error: error.message };
  }

  revalidatePath("/profile");
  return { success: true };
}

// LISTS
export async function createCustomList(name: string, description?: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("custom_lists")
    .insert({
      user_id: user.id,
      name: name.trim(),
      description: description?.trim() ?? null,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  revalidatePath("/lists");
  revalidatePath("/profile");
  return { success: true, list: data };
}

export async function deleteCustomList(listId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("custom_lists")
    .delete()
    .eq("id", listId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/lists");
  revalidatePath("/profile");
  return { success: true };
}

export async function addShowToCustomList(show: {
  listId: string;
  tmdbId: number;
  title: string;
  posterPath: string | null;
  firstAirYear?: number | null;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  // Ensure show exists in catalog table
  await supabase.from("shows").upsert(
    {
      tmdb_id: show.tmdbId,
      title: show.title,
      poster_path: show.posterPath,
      first_air_year: show.firstAirYear ?? null,
    },
    { onConflict: "tmdb_id" },
  );

  const { error } = await supabase.from("custom_list_items").upsert(
    {
      list_id: show.listId,
      tmdb_id: show.tmdbId,
    },
    { onConflict: "list_id,tmdb_id" },
  );

  if (error) return { error: error.message };

  revalidatePath("/lists");
  revalidatePath("/profile");
  return { success: true };
}

export async function updateCustomList(
  listId: string,
  name: string,
  description?: string,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("custom_lists")
    .update({
      name: name.trim(),
      description: description?.trim() ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", listId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath(`/lists/${listId}`);
  revalidatePath("/lists");
  return { success: true };
}

export async function removeShowFromCustomList(listId: string, tmdbId: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("custom_list_items")
    .delete()
    .eq("list_id", listId)
    .eq("tmdb_id", tmdbId);

  if (error) return { error: error.message };

  revalidatePath(`/lists/${listId}`);
  revalidatePath("/lists");
  return { success: true };
}
