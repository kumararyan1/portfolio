# Spotify Widget Setup Guide

## Current Status
The widget is live and will display "Not playing" or "Spotify linked" until you configure the API endpoint.

## Secure Setup - Option 1: Vercel Serverless Function (Recommended)

### Step 1: Create Vercel Function
1. Create a `/api` folder in your portfolio repo
2. Create `/api/now-playing.js`:

```javascript
// pages/api/now-playing.js
import {getSession} from 'next-auth/react';

export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');

  const {access_token, refresh_token} = await getSpotifyTokens();

  try {
    const response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    if (response.status === 204 || !response.ok) {
      return res.status(200).json({isPlaying: false});
    }

    const data = await response.json();

    if (!data.item) {
      return res.status(200).json({isPlaying: false});
    }

    res.status(200).json({
      isPlaying: data.is_playing,
      title: data.item.name,
      artist: data.item.artists[0]?.name || 'Unknown',
      album: data.item.album?.name,
      albumImageUrl: data.item.album?.images?.[0]?.url,
      songUrl: data.item.external_urls?.spotify,
    });
  } catch (error) {
    res.status(200).json({isPlaying: false});
  }
}
```

### Step 2: Deploy & Update Endpoint
1. Push to GitHub
2. Deploy to Vercel
3. Update `SPOTIFY_API_ENDPOINT` in `script.js` to your Vercel URL

---

## Secure Setup - Option 2: Use An Existing Public Service

### Recommended Services (No Token Storage on Frontend):
- **Spotify Now Playing API**: Generic services that handle OAuth securely
- **Your own GitHub Actions** + GitHub Pages

Update `script.js` with the endpoint URL:
```javascript
const SPOTIFY_API_ENDPOINT = 'https://your-vercel-app.vercel.app/api/now-playing';
```

---

## Security Considerations ✅

1. **No exposed tokens**: Never put Spotify tokens in frontend code
2. **Server-side OAuth**: All Spotify API calls happen on your server
3. **Public data only**: Currently playing track is non-sensitive
4. **Rate limiting**: Add rate limiting on your backend to prevent abuse
5. **CORS**: Restrict origins if needed (or use a public endpoint)

---

## What the Widget Shows
- Current track name + artist if playing
- "Not playing" if nothing is playing
- Updates every 30 seconds

## Current Widget Style
- Minimal green accent (#1db954 - Spotify green)
- Fixed bottom-right corner
- Responsive design (mobile-friendly)
- Smooth hover effects
- Matches your minimalist dark theme
