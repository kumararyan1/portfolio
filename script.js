// Spotify Now Playing Bar

const NOW_PLAYING_URL = document
  .querySelector('meta[name="spotify-endpoint"]')
  ?.content.trim();

function renderNowPlaying(data) {
  const bar = document.getElementById("now-playing");
  const art = document.getElementById("now-playing-art");
  const placeholder = document.getElementById("now-playing-placeholder");
  const title = document.getElementById("now-playing-title");
  const artist = document.getElementById("now-playing-artist");
  const status = document.getElementById("now-playing-status");

  if (!data || !data.title) {
    bar.classList.remove("is-playing");
    art.hidden = true;
    placeholder.hidden = false;
    title.textContent = "Spotify";
    artist.textContent = "Nothing played yet";
    status.textContent = "Spotify";
    bar.title = "Spotify";
    return;
  }

  title.textContent = data.title;
  artist.textContent = data.artist || "Unknown artist";
  bar.title = `${data.title} — ${data.artist || "Unknown artist"}`;

  if (data.albumImageUrl) {
    art.onerror = () => {
      art.hidden = true;
      placeholder.hidden = false;
    };
    art.src = data.albumImageUrl;
    art.hidden = false;
    placeholder.hidden = true;
  } else {
    art.hidden = true;
    placeholder.hidden = false;
  }

  if (data.isPlaying) {
    bar.classList.add("is-playing");
    status.textContent = "Now playing";
  } else {
    bar.classList.remove("is-playing");
    status.textContent = "Last played";
  }
}

function renderUnavailable() {
  const bar = document.getElementById("now-playing");
  const art = document.getElementById("now-playing-art");
  const placeholder = document.getElementById("now-playing-placeholder");
  const title = document.getElementById("now-playing-title");
  const artist = document.getElementById("now-playing-artist");
  const status = document.getElementById("now-playing-status");

  bar.classList.remove("is-playing");
  art.hidden = true;
  placeholder.hidden = false;
  title.textContent = "Spotify";
  artist.textContent = "Playback unavailable";
  status.textContent = "Offline";
  bar.title = "Spotify";
}

async function fetchSpotifyNowPlaying() {
  if (!NOW_PLAYING_URL) {
    renderUnavailable();
    return;
  }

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
  }
}

// Fetch on page load
fetchSpotifyNowPlaying();

// Refresh every 15 seconds
setInterval(fetchSpotifyNowPlaying, 15000);
