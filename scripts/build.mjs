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
// Home and Projects share one set of links, screenshots and stack labels.
const projects = JSON.parse(read("projects.json"));
const number = n => String(n).padStart(2,"0");
const external = url => `href="${escape(url)}" target="_blank" rel="noopener noreferrer"`;
const links = p => p.links.map(([label,url]) =>
  `<a ${external(url)} aria-label="${escape(p.name)} ${label}">${escape(label)} ↗</a>`).join("");
const stack = p => '<ul class="tech" aria-label="Tech stack">' +
  p.stack.map(name=>`<li>${escape(name)}</li>`).join("") + '</ul>';
const screenshot = p => `<a class="shot" data-preview="${p.image}" ${external(p.links[0][1])}><img src="/assets/projects/${p.image}.webp?v=3" alt="${escape(p.name)} preview" decoding="async"></a>`;
const featured = projects.slice(0,2).map(p=>`
  <div class="feature">
    ${screenshot(p)}
    <div class="feature-title"><h3>${escape(p.name)}</h3>${links(p)}</div>
    <p>${escape(p.description)}</p>
    ${stack(p)}
  </div>`).join("");
const rows = projects.map((p,i)=>{
  const tag = p.links.length ? "a" : "button";
  const action = p.links.length ? external(p.links[0][1]) : 'type="button"';
  return `  <li${p.scene ? ' data-scene="'+escape(p.scene)+'"' : ''}>
    <${tag} class="project-row" ${action}><span aria-hidden="true">${number(i+1)}</span>${escape(p.name)}<span aria-hidden="true">${p.links.length?"↗":"›"}</span></${tag}>
    <div class="project-panel" id="preview-${i+1}">
      <div class="project-content">
        ${p.image ? screenshot(p) : '<div class="drawing"></div>'}
        <div class="project-caption">
          <span class="project-tag">[${escape(p.category.toLowerCase())}]</span>
          <strong>${escape(p.name)}</strong>
          <p>${escape(p.description)}</p>
          ${stack(p)}
          ${links(p)}
        </div>
      </div>
    </div>
  </li>`;
}).join("\n");
const emptyBlog = '<p class="typing-note">[<span>procastinating...</span>]</p>';
const newest = posts[0];
const latest = newest ? `<section class="overview">
  <div class="section-head"><h2>Latest post</h2><a href="/blog/">Blog →</a></div>
  <a class="latest" href="/blog/${escape(newest.slug)}/"><strong>${escape(newest.title)}</strong>${time(newest)}</a>
</section>` : `<section class="overview">
  <div class="section-head"><h2>Blog</h2></div>
  ${emptyBlog}
</section>`;

const pages = {home:"/",work:"/work/",blog:"/blog/",projects:"/projects/"};
const urls = [];
const views = [];
function render(page, title, description, content, path = pages[page]) {
  const nav = Object.entries(pages).map(([key, href]) =>
    `<a href="${href}"${key === page ? ' aria-current="'+(href===path?'page':'location')+'"' : ""}>${key[0].toUpperCase()+key.slice(1)}</a>`
  ).join("\n          ");
  const url = base + path;
  views.push({page, nav, url, path, title: escape(title ? title+" · "+author : author),
    description: escape(description), content});
  urls.push(url);
}
render("home","","Software engineer. I’m interested in financial markets and the distributed systems that power them.",read("home.html").replace("{{featured}}",featured).replace("{{latest}}",latest));
render("work","Work","Engineering experience at Goldman Sachs and education at IIIT Delhi.",read("work.html"));
render("projects","Projects","Projects in developer tools, public data and bioinformatics.",read("projects.html").replace("{{rows}}",rows).replace("{{count}}",number(projects.length)));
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
render("blog","Blog","Notes on engineering and the tools I build.",'<h1>Blog</h1>'+(entries.join("\n") || emptyBlog));
// Keep each URL independently usable. Other views are inert until JS mounts them.
for (const current of views) {
  const templates = views.filter(view => view !== current).map(view =>
    `<template data-path="${view.path}" data-page="${view.page}" data-title="${view.title}" data-description="${view.description}">
      <main hidden tabindex="-1">${view.content}</main>
    </template>`).join("\n    ");
  const output = layout.replace(/{{(\w+)}}/g, (_, key) =>
    key === "templates" ? templates : current[key]).replace(/ +$/gm, "");
  mkdirSync("."+current.path, {recursive:true});
  writeFileSync("."+current.path+"index.html",output+"\n");
}
writeFileSync("rss.xml",`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>${author} · Blog</title><link>${base}/blog/</link>
  <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>Notes on engineering and the tools I build.</description>
${items.join("\n")}
</channel></rss>
`);
const lastmod = new Date().toISOString().slice(0,10);
writeFileSync("sitemap.xml",`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => "  <url><loc>"+url+"</loc><lastmod>"+lastmod+"</lastmod></url>").join("\n")}
</urlset>
`);
