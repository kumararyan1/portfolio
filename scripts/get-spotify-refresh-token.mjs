import http from "node:http";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline/promises";

const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = [
  "user-read-currently-playing",
  "user-read-playback-state",
  "user-read-recently-played",
];

let clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
let clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();

if (!clientId || !clientSecret) {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  if (!clientId) {
    clientId = (await rl.question("Spotify Client ID: ")).trim();
  }

  if (!clientSecret) {
    clientSecret = (await rl.question("Spotify Client Secret: ")).trim();
  }

  rl.close();
}

if (!clientId || !clientSecret) {
  console.error("Spotify Client ID and Client Secret are required.");
  process.exit(1);
}

const state = randomBytes(16).toString("hex");

const authorizeUrl = new URL("https://accounts.spotify.com/authorize");
authorizeUrl.searchParams.set("client_id", clientId);
authorizeUrl.searchParams.set("response_type", "code");
authorizeUrl.searchParams.set("redirect_uri", REDIRECT_URI);
authorizeUrl.searchParams.set("scope", SCOPES.join(" "));
authorizeUrl.searchParams.set("state", state);

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, REDIRECT_URI);

  if (url.pathname !== "/callback") {
    response.writeHead(404).end("Not found");
    return;
  }

  response.setHeader("Connection", "close");

  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");

  if (error) {
    response
      .writeHead(400, { "Content-Type": "text/plain" })
      .end(`Spotify authorization failed: ${error}`);
    console.error(`Spotify authorization failed: ${error}`);
    server.close();
    return;
  }

  if (returnedState !== state) {
    response
      .writeHead(400, { "Content-Type": "text/plain" })
      .end("State mismatch. Please try again.");
    console.error("State mismatch. Please try again.");
    server.close();
    return;
  }

  try {
    const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(
          `${clientId}:${clientSecret}`,
        ).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT_URI,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.refresh_token) {
      throw new Error(
        `Token exchange failed (${tokenResponse.status}): ${
          tokenData.error_description || tokenData.error || "unknown error"
        }`,
      );
    }

    response
      .writeHead(200, { "Content-Type": "text/html" })
      .end(
        "<h1>Spotify connected</h1><p>You can close this tab and return to the terminal.</p>",
      );

    console.log("\nRefresh token:\n");
    console.log(tokenData.refresh_token);
    console.log(
      "\nAdd it to GitHub as a repository secret named SPOTIFY_REFRESH_TOKEN.",
    );
  } catch (error) {
    response
      .writeHead(500, { "Content-Type": "text/plain" })
      .end(`Token exchange failed: ${error.message}`);
    console.error(error.message);
  } finally {
    server.close();
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Open this URL in your browser to authorize Spotify:\n");
  console.log(authorizeUrl.toString());
  console.log("");

  const openCommand =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "start"
        : "xdg-open";

  try {
    spawn(openCommand, [authorizeUrl.toString()], {
      stdio: "ignore",
      detached: true,
    }).unref();
  } catch {
    // The URL is printed above if automatic opening fails.
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the other process and try again.`,
    );
  } else {
    console.error(error.message);
  }
  process.exit(1);
});
