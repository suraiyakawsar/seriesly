import { getTrendingShows, getPopularShows } from "@/lib/tmdb";
import HomePageClient from "@/components/HomePageClient";

export const revalidate = 3600;

type TMDBShow = {
  id: number;
  name: string;
  poster_path: string | null;
  first_air_year?: number | null;
};

export default async function Home() {
  const [trendingRaw, popularRaw] = await Promise.all([
    getTrendingShows("week"),
    getPopularShows(),
  ]);

  const trending = (trendingRaw ?? []) as TMDBShow[];
  const popular = (popularRaw ?? []) as TMDBShow[];

  return <HomePageClient trending={trending} popular={popular} />;
}
