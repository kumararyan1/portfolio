// Spotify Now Playing Widget
// Replace 'YOUR_API_ENDPOINT' with your actual endpoint

const SPOTIFY_API_ENDPOINT = 'https://spotify-now-playing.vercel.app/api/now-playing';

async function fetchSpotifyNowPlaying() {
  const widget = document.getElementById('spotify-widget');
  const statusElement = document.getElementById('spotify-status');

  try {
    const response = await fetch(SPOTIFY_API_ENDPOINT, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.isPlaying) {
      const artist = data.artist || 'Unknown';
      const track = data.title || 'Unknown';
      statusElement.textContent = `♫ ${track} — ${artist}`;
      widget.classList.add('playing');
    } else {
      statusElement.textContent = 'Not playing';
      widget.classList.remove('playing');
    }
  } catch (error) {
    console.log('Spotify widget error:', error);
    statusElement.textContent = 'Spotify linked';
  }
}

// Fetch on page load
fetchSpotifyNowPlaying();

// Refresh every 30 seconds
setInterval(fetchSpotifyNowPlaying, 30000);
