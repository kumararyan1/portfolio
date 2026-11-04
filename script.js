// Spotify Now Playing Widget

const NOW_PLAYING_URL = "now-playing.json";
const SPOTIFY_PROFILE_URL = "https://open.spotify.com/user/kumararyan1";

async function fetchSpotifyNowPlaying() {
  const widget = document.getElementById("spotify-widget");
  const link = document.getElementById("spotify-link");
  const statusElement = document.getElementById("spotify-status");

  try {
    const response = await fetch(`${NOW_PLAYING_URL}?t=${Date.now()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.isPlaying && data.title) {
      const artist = data.artist || "Unknown";
      statusElement.textContent = `♫ ${data.title} — ${artist}`;
      widget.classList.add("playing");
      link.href = data.songUrl || SPOTIFY_PROFILE_URL;
      link.title = `${data.title} — ${artist}`;
    } else {
      statusElement.textContent = "Not playing";
      widget.classList.remove("playing");
      link.href = SPOTIFY_PROFILE_URL;
      link.title = "Spotify";
    }
  } catch (error) {
    console.log("Spotify widget error:", error);
    statusElement.textContent = "Spotify linked";
    widget.classList.remove("playing");
    link.href = SPOTIFY_PROFILE_URL;
  }
}

// Fetch on page load
fetchSpotifyNowPlaying();

// Refresh every 30 seconds
setInterval(fetchSpotifyNowPlaying, 30000);
