# Spotify Now Playing Widget Setup

The widget reads `now-playing.json` from the site. A GitHub Actions workflow
refreshes that file from the Spotify API every 5 minutes, so no server or token
is exposed in the browser.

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

It prompts for the Client ID and Client Secret. You can also pass them inline:

```sh
SPOTIFY_CLIENT_ID=your_client_id \
SPOTIFY_CLIENT_SECRET=your_client_secret \
node scripts/get-spotify-refresh-token.mjs
```

Your browser opens the Spotify authorization page. Approve the read-only
permissions, then copy the refresh token printed in the terminal.

The required scopes are `user-read-currently-playing` and
`user-read-playback-state`.

## 3. Add the repository secrets

Using the GitHub CLI from the repository directory:

```sh
gh secret set SPOTIFY_CLIENT_ID
gh secret set SPOTIFY_CLIENT_SECRET
gh secret set SPOTIFY_REFRESH_TOKEN
```

Or add them in GitHub under **Settings > Secrets and variables > Actions**.

## 4. Run the workflow

1. Push the workflow file to the default branch (`main`).
2. Open **Actions > Update Spotify now playing > Run workflow**.
3. The workflow writes the current track to `now-playing.json` and commits it.
4. The site will then show the current track and update every 30 seconds.

Scheduled workflows run every 5 minutes, but GitHub may delay them during busy
periods. Expect updates within roughly 5-15 minutes.

## Troubleshooting

- **Workflow fails with a 401/400 token error**: the refresh token was revoked
  or the client ID/secret changed. Repeat step 2 and update the secret.
- **`now-playing.json` says `isPlaying: false`**: nothing is actively playing,
  or the Spotify account is private/idle.
- **Widget says "Spotify linked"**: `now-playing.json` could not be loaded.
  Check that the file exists on the deployed site.
- **Token exchange fails with `INVALID_CLIENT`**: the redirect URI in the
  Spotify app must exactly match `http://127.0.0.1:8888/callback`.
- **Workflow cannot push the commit**: enable write permissions under
  **Settings > Actions > General > Workflow permissions**.

## Security

- Secrets live only in GitHub Actions, never in the browser.
- The refresh token grants read-only access to current playback state.
- Delete the Spotify app or remove the GitHub secrets to revoke access.
