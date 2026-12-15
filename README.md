# airon.sh

The site serves static HTML from the repository root. Edit the page fragments in `_content/`, then run `node scripts/build.mjs` and commit the regenerated HTML, sitemap and RSS feed. The build uses Node.js without external packages.

For a new blog post, add an entry to `_content/posts.json` with a unique lowercase slug, title, date (YYYY-MM-DD), summary and body (an array of paragraphs). The link and linkText fields are optional.

The Worker handles Spotify playback and contact submissions. The contact form only checks drafts on localhost. See SPOTIFY_SETUP.md for playback configuration.
