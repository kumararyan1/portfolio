# Spotify Now Playing Bar Setup

The media bar fetches a Cloudflare Worker endpoint every 15 seconds. The worker
holds the Spotify refresh token, refreshes the access token, and returns the
current track (or the last played track when nothing is playing). No Spotify
token is exposed in the browser.

## 1. Create a Spotify Developer app

1. Go to https://developer.spotify.com/dashboard and log in.
2. Click **Create app**.
3. Fill in any name and description. For the redirect URI, use exactly:
   `http://127.0.0.1:8888/callback`
4. Under **Which API/SDKs are you planning to use?**, select **Web API**.
5. Save the app, then open its settings and copy the **Client ID** and
   **Client secret**.

## 2. Generate a refresh token

Run the helper locally (requires Node.js 18 or newer):

```sh
node scripts/get-spotify-refresh-token.mjs
```

It prompts for the Client ID and Client Secret. Your browser opens the Spotify
authorization page; approve the read-only permissions and copy the refresh token
printed in the terminal.

The required scopes are `user-read-currently-playing`,
`user-read-playback-state` and `user-read-recently-played`.

## 3. Deploy the Cloudflare Worker

From the repository root:

```sh
cd worker
npx wrangler login
npx wrangler secret put SPOTIFY_CLIENT_ID
npx wrangler secret put SPOTIFY_CLIENT_SECRET
npx wrangler secret put SPOTIFY_REFRESH_TOKEN
npx wrangler deploy
```

Wrangler prints the deployed URL, for example:

```
https://spotify-now-playing.your-subdomain.workers.dev
```

## 4. Point the site at the Worker

The deployed URL is already configured in `index.html`:

```html
<meta
  name="spotify-endpoint"
  content="https://spotify-now-playing.kumararyan1.workers.dev/now-playing"
/>
```

Deploy the site. The bar polls the worker every 15 seconds.

## 5. Remove the old GitHub Actions secrets (optional)

The old GitHub Actions workflow and `now-playing.json` fallback have been
removed. You can also delete the Spotify secrets from GitHub under
**Settings > Secrets and variables > Actions**.

## Local Worker Development

Create `worker/.dev.vars` (ignored by git):

```sh
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
SPOTIFY_REFRESH_TOKEN=your_refresh_token
```

Then run:

```sh
cd worker
npx wrangler dev
```

## Troubleshooting

- **Worker returns 500**: one or more secrets are missing. Re-run
  `npx wrangler secret put ...`.
- **Worker returns 502**: check `cd worker && npx wrangler tail` for the Spotify
  error. A revoked refresh token or changed client credentials is the usual
  cause.
- **Last played never appears**: regenerate the refresh token so it includes
  `user-read-recently-played`.
- **Bar shows "Playback unavailable"**: the endpoint could not be reached. Check
  the worker URL in the `spotify-endpoint` meta tag.
- **Bar shows "Nothing played yet"**: no active playback and no listening
  history.

## Security

- Secrets live only in Cloudflare Worker secrets, never in the browser.
- The endpoint returns public playback metadata only.
- The refresh token grants read-only access to current and recent playback
  state.
- Delete the worker or its secrets to revoke access.
