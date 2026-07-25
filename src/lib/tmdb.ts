const BASE_URL = "https://api.themoviedb.org/3";

function authHeaders() {
  const apiKey = process.env.TMDB_API_KEY ?? "";
  const isBearer = apiKey.length > 50; // v4 access tokens are > 50 characters

  return {
    Authorization: isBearer ? `Bearer ${apiKey}` : "",
    "Content-Type": "application/json",
  };
}

function buildUrl(endpoint: string, params: Record<string, string> = {}) {
  const url = new URL(`${BASE_URL}${endpoint}`);
  const apiKey = process.env.TMDB_API_KEY ?? "";

  // Attach api_key query param for standard v3 keys
  if (apiKey.length <= 50) {
    url.searchParams.append("api_key", apiKey);
  }

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });

  return url.toString();
}

export async function searchShows(query: string) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    console.error("TMDB_API_KEY is missing!");
    return [];
  }

  if (!query.trim()) return [];

  const url = buildUrl("/search/tv", {
    query: encodeURIComponent(query),
    include_adult: "false",
  });

  const res = await fetch(url, {
    headers: authHeaders(),
    next: { revalidate: 60 * 60 },
  });

  if (!res.ok) {
    const body = await res.text();
    console.error(`TMDB search failed: ${res.status} ${body}`);
    return [];
  }

  const data = await res.json();
  return data.results ?? [];
}

export async function getShowDetails(tmdbId: number) {
  if (!tmdbId || isNaN(tmdbId)) return null;

  const url = buildUrl(`/tv/${tmdbId}`);
  const res = await fetch(url, {
    headers: authHeaders(),
    next: { revalidate: 60 * 60 },
  });

  if (!res.ok) {
    if (res.status === 404) {
      console.warn(`TMDB show ID ${tmdbId} not found (404).`);
      return null; // Return null gracefully
    }
    throw new Error(`TMDB show fetch failed with status: ${res.status}`);
  }

  return res.json();
}

export async function getSeasonDetails(tmdbId: number, seasonNumber: number) {
  if (!tmdbId || isNaN(tmdbId)) return null;

  const url = buildUrl(`/tv/${tmdbId}/season/${seasonNumber}`);
  const res = await fetch(url, {
    headers: authHeaders(),
    next: { revalidate: 60 * 60 },
  });

  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`TMDB season fetch failed with status: ${res.status}`);
  }

  return res.json();
}

export async function getWatchProviders(tmdbId: number, region: string = "US") {
  if (!tmdbId || isNaN(tmdbId)) return [];

  const url = buildUrl(`/tv/${tmdbId}/watch/providers`);
  const res = await fetch(url, {
    headers: authHeaders(),
    next: { revalidate: 60 * 60 * 24 },
  });

  if (!res.ok) return [];
  const data = await res.json();
  return data.results?.[region]?.flatrate ?? [];
}

// Image Helpers
export function posterUrl(
  path: string | null,
  size: "w200" | "w342" | "w500" = "w342",
) {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export function backdropUrl(
  path: string | null,
  size: "w300" | "w780" | "w1280" | "original" = "w1280",
) {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export function stillUrl(
  path: string | null,
  size: "w92" | "w185" | "w300" | "original" = "w300",
) {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export async function getTrendingShows(timeWindow: "day" | "week" = "week") {
  const url = buildUrl(`/trending/tv/${timeWindow}`);
  const res = await fetch(url, {
    headers: authHeaders(),
    next: { revalidate: 60 * 60 * 6 },
  });

  if (!res.ok) {
    console.error(`TMDB trending fetch failed: ${res.status}`);
    return [];
  }

  const data = await res.json();
  return data.results ?? [];
}

export async function getPopularShows() {
  const url = buildUrl("/tv/popular");
  const res = await fetch(url, {
    headers: authHeaders(),
    next: { revalidate: 60 * 60 * 6 },
  });

  if (!res.ok) {
    console.error(`TMDB popular fetch failed: ${res.status}`);
    return [];
  }

  const data = await res.json();
  return data.results ?? [];
}
