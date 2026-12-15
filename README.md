# hi, i'm aryan 👋

this is the code behind [airon.sh](https://airon.sh), my little corner of the internet.

i'm still tinkering with it. so far, i've built a place to share my projects, a blog i'll get around to writing someday, and an ASCII version of my face that morphs into a möbius ribbon when you click it.

eventually, i'd like to turn this into a template you can use for your own site. for now, feel free to poke around.

<details>
<summary>notes for future me</summary>

The site serves static HTML from the repository root. Edit the page fragments in `_content/`, then run `node scripts/build.mjs` and commit the regenerated HTML, sitemap and RSS feed. The build uses Node.js without external packages.

For a new blog post, add an entry to `_content/posts.json` with a unique lowercase slug, title, date (YYYY-MM-DD), summary and body (an array of paragraphs). The link and linkText fields are optional.

The contact form only checks drafts on localhost. Before publishing, deploy the `portfolio-contact` Worker from `worker/` and verify its `/contact` endpoint matches the URL in `script.js`. The Worker uses the verified email destination and rate limit configured in `wrangler.toml`. Run the local tests with `node --test worker/contact.test.mjs`.

Update the résumé with `python3 scripts/resume.py path/to/resume.pdf` (requires pypdfium2 and Pillow). Commit both `resume.pdf` and its generated preview `resume.webp`.

</details>
