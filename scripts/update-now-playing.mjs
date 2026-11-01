import { writeFile } from "node:fs/promises";

const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

if (!clientId || !clientSecret || !refreshToken) {
  console.error(
    "Missing Spotify credentials. Set SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN.",
  );
  process.exit(1);
}

async function getAccessToken() {
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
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

  return data.access_token;
}

async function getNowPlaying(accessToken) {
  const response = await fetch(
    "https://api.spotify.com/v1/me/player/currently-playing",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (response.status === 204) {
    return { isPlaying: false };
  }

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Spotify API failed (${response.status}): ${body}`);
  }

  const data = await response.json();

  if (!data || !data.item) {
    return { isPlaying: false };
  }

  const item = data.item;
  const artists = item.artists?.map((artist) => artist.name) ?? [];
  const images = item.album?.images ?? item.images ?? [];

  return {
    isPlaying: Boolean(data.is_playing),
    title: item.name,
    artist: artists.join(", ") || item.show?.name || "Unknown",
    album: item.album?.name ?? item.show?.name ?? "",
    albumImageUrl: images[0]?.url ?? "",
    songUrl: item.external_urls?.spotify ?? "",
  };
}

const accessToken = await getAccessToken();
const nowPlaying = await getNowPlaying(accessToken);

await writeFile(
  "now-playing.json",
  `${JSON.stringify(nowPlaying, null, 2)}\n`,
  "utf8",
);

console.log(JSON.stringify(nowPlaying));
