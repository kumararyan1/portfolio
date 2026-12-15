import { contact } from "./contact.mjs";

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API_ROOT = "https://api.spotify.com/v1";
const CACHE_SECONDS = 10;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

let tokenCache = { value: null, expiresAt: 0 };
let nowPlayingCache = { value: null, expiresAt: 0 };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function getAccessToken(env) {
  if (tokenCache.value && Date.now() < tokenCache.expiresAt) {
    return tokenCache.value;
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${btoa(
        `${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`,
      )}`,
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: env.SPOTIFY_REFRESH_TOKEN,
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error(
      `Token refresh failed (${response.status}): ${
        data.error_description || data.error || "unknown error"
      }`,
    );
  }

  tokenCache = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };

  return data.access_token;
}

async function spotifyGet(path, accessToken) {
  const response = await fetch(`${API_ROOT}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Spotify API failed (${response.status}): ${body}`);
  }

  return response.json();
}

function serializeItem(item, isPlaying) {
  const artists = item.artists?.map((artist) => artist.name) ?? [];
  const images = item.album?.images ?? item.images ?? [];

  return {
    isPlaying,
    title: item.name,
    artist: artists.join(", ") || item.show?.name || "Unknown",
    album: item.album?.name ?? item.show?.name ?? "",
    albumImageUrl: images[0]?.url ?? "",
    songUrl: item.external_urls?.spotify ?? "",
  };
}

async function getNowPlaying(env) {
  const accessToken = await getAccessToken(env);
  const current = await spotifyGet("/me/player/currently-playing", accessToken);

  if (current?.item) {
    return serializeItem(current.item, Boolean(current.is_playing));
  }

  try {
    const recent = await spotifyGet(
      "/me/player/recently-played?limit=1",
      accessToken,
    );
    const last = recent?.items?.[0];

    if (last?.track) {
      return {
        ...serializeItem(last.track, false),
        playedAt: last.played_at,
      };
    }
  } catch (error) {
    if (
      error.message.includes("(401)") ||
      error.message.includes("(403)")
    ) {
      console.warn(
        "Missing user-read-recently-played scope. Regenerate the refresh token to show the last played track.",
      );
    } else {
      throw error;
    }
  }

  return { isPlaying: false };
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/contact") return contact(request, env);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    const { pathname } = new URL(request.url);

    if (pathname !== "/" && pathname !== "/now-playing") {
      return json({ error: "Not found" }, 404);
    }

    if (
      !env.SPOTIFY_CLIENT_ID ||
      !env.SPOTIFY_CLIENT_SECRET ||
      !env.SPOTIFY_REFRESH_TOKEN
    ) {
      return json({ error: "Spotify credentials are not configured" }, 500);
    }

    try {
      if (Date.now() < nowPlayingCache.expiresAt && nowPlayingCache.value) {
        return json(nowPlayingCache.value);
      }

      const nowPlaying = await getNowPlaying(env);

      nowPlayingCache = {
        value: nowPlaying,
        expiresAt: Date.now() + CACHE_SECONDS * 1000,
      };

      return json(nowPlaying);
    } catch (error) {
      console.error(error.message);
      return json({ error: "Unable to fetch Spotify playback" }, 502);
    }
  },
};
