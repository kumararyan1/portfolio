// Spotify Now Playing Bar

const NOW_PLAYING_URL = document
  .querySelector('meta[name="spotify-endpoint"]')
  ?.content.trim();

const POLL_INTERVAL = 15000;

const announcer = document.getElementById("spotify-announcer");
let lastAnnounced = "";
let pollTimer = null;
let isFetching = false;

function announce(message) {
  if (message === lastAnnounced) {
    return;
  }

  lastAnnounced = message;
  announcer.textContent = message;
}

function renderNowPlaying(data) {
  const bar = document.getElementById("now-playing");
  const art = document.getElementById("now-playing-art");
  const title = document.getElementById("now-playing-title");
  const artist = document.getElementById("now-playing-artist");
  const status = document.getElementById("now-playing-status");

  if (!data || !data.title) {
    bar.classList.remove("is-playing", "has-art");
    art.removeAttribute("src");
    title.textContent = "Spotify";
    artist.textContent = "Nothing played yet";
    status.textContent = "Spotify";
    bar.title = "Spotify";
    announce("Spotify: nothing played yet");
    return;
  }

  const artistName = data.artist || "Unknown artist";

  title.textContent = data.title;
  artist.textContent = artistName;
  bar.title = `${data.title} — ${artistName}`;

  if (data.albumImageUrl) {
    art.onerror = () => bar.classList.remove("has-art");
    art.src = data.albumImageUrl;
    bar.classList.add("has-art");
  } else {
    art.removeAttribute("src");
    bar.classList.remove("has-art");
  }

  if (data.isPlaying) {
    bar.classList.add("is-playing");
    status.textContent = "Now playing";
  } else {
    bar.classList.remove("is-playing");
    status.textContent = "Last played";
  }

  announce(
    `${data.isPlaying ? "Now playing" : "Last played"}: ${data.title} by ${artistName}`,
  );
}

function renderUnavailable() {
  const bar = document.getElementById("now-playing");
  const art = document.getElementById("now-playing-art");
  const title = document.getElementById("now-playing-title");
  const artist = document.getElementById("now-playing-artist");
  const status = document.getElementById("now-playing-status");

  bar.classList.remove("is-playing", "has-art");
  art.removeAttribute("src");
  title.textContent = "Spotify";
  artist.textContent = "Playback unavailable";
  status.textContent = "Offline";
  bar.title = "Spotify";
  announce("Spotify playback unavailable");
}

function scheduleNextPoll() {
  if (document.hidden) {
    return;
  }

  clearTimeout(pollTimer);
  pollTimer = setTimeout(fetchSpotifyNowPlaying, POLL_INTERVAL);
}

async function fetchSpotifyNowPlaying() {
  if (isFetching) {
    return;
  }

  if (!NOW_PLAYING_URL) {
    renderUnavailable();
    scheduleNextPoll();
    return;
  }

  isFetching = true;

  try {
    const response = await fetch(`${NOW_PLAYING_URL}?t=${Date.now()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    renderNowPlaying(await response.json());
  } catch (error) {
    console.error("Spotify widget error:", error);
    renderUnavailable();
  } finally {
    isFetching = false;
    scheduleNextPoll();
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(pollTimer);
    pollTimer = null;
    return;
  }

  fetchSpotifyNowPlaying();
});

fetchSpotifyNowPlaying();
