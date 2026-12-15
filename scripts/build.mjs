// Generate static pages for GitHub Pages. Run with node scripts/build.mjs.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const base = "https://airon.sh";
const author = "Kumar Aryan Singh";
const read = name => readFileSync("_content/" + name, "utf8").trim();
const layout = read("layout.html");
const posts = JSON.parse(read("posts.json")).sort((a,b) => b.date.localeCompare(a.date));
const escape = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const date = p => new Date(p.date+"T00:00:00Z");
const time = p => `<time datetime="${p.date}">${date(p).toLocaleDateString("en-GB", {dateStyle:"medium",timeZone:"UTC"})}</time>`;
const pages = {home:"/",work:"/work/",blog:"/blog/",projects:"/projects/"};
const urls = [];
function render(page, title, description, content, path = pages[page]) {
  const nav = Object.entries(pages).map(([key, href]) =>
    `<a href="${href}"${key === page ? ' aria-current="'+(href===path?'page':'location')+'"' : ""}>${key[0].toUpperCase()+key.slice(1)}</a>`
  ).join("\n          ");
  const url = base + path;
  const tokens = {page, nav, url, title: escape(title ? title+" · "+author : author),
    description: escape(description), content, globe:page==="home"?'<script src="/globe.js?v=3"></script>':""};
  const output = layout.replace(/{{(\w+)}}/g, (_, key) => tokens[key]).replace(/ +$/gm, "");
  mkdirSync("."+path, {recursive:true});
  writeFileSync("."+path+"index.html",output+"\n");
  urls.push(url);
}
render("home","","Software engineer. I’m interested in financial markets and the distributed systems that power them.",read("home.html"));
render("work","Work","Engineering experience at Goldman Sachs and education at IIIT Delhi.",read("work.html"));
render("projects","Projects","Projects in developer tools, public data and bioinformatics.",read("projects.html"));
const entries = [];
const items = [];
for (const p of posts) {
  if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error("Invalid slug");
  const path = "/blog/"+p.slug+"/";
  const url = base + path;
  if (urls.includes(url)) throw new Error("Duplicate post");
  const title = escape(p.title);
  const summary = escape(p.summary);
  const article = p.body.map(line => "<p>"+escape(line)+"</p>").join("\n");
  entries.push(`<a class="entry" href="${path}">${time(p)}<strong>${title} ↗</strong><span>${summary}</span></a>`);
  render("blog",p.title,p.summary,`<article><a href="/blog/">← All posts</a><h1>${title}</h1>${time(p)}
    ${article}${p.link ? '<p><a href="'+escape(p.link)+'">'+escape(p.linkText)+' ↗</a></p>' : ''}</article>`,path);
  items.push(`  <item><title>${title}</title><link>${url}</link><guid>${url}</guid>
    <pubDate>${date(p).toUTCString()}</pubDate><description>${summary}</description></item>`);
}
render("blog","Blog","Notes on engineering and the tools I build.",'<h1>Blog</h1>'+entries.join("\n"));
writeFileSync("rss.xml",`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>${author} · Blog</title><link>${base}/blog/</link>
  <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>Notes on engineering and the tools I build.</description>
${items.join("\n")}
</channel></rss>
`);
writeFileSync("sitemap.xml",`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => "  <url><loc>"+url+"</loc></url>").join("\n")}
</urlset>
`);
