export type UserShowRow = {
  watch_status: "watching" | "completed" | "plan_to_watch" | "dropped";
  is_favorite: boolean | null;
  rating: number | string | null;
  created_at: string;
  shows: {
    tmdb_id: number;
    title: string;
    poster_path: string | null;
    first_air_year: number | null;
    status: string | null;
  } | null;
};
