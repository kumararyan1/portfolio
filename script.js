// Mount each view once so its controls and state survive navigation.
function enableNavigation() {
  const initial = document.querySelector("#main");
  const path = location.pathname.replace(/index\.html$/, "");
  const canonical = document.querySelector('link[rel="canonical"]');
  const description = document.querySelector('meta[name="description"]');
  const routes = new Map([[path, {
    main: initial, page: document.body.className, title: document.title, description: description.content
  }]]);
  for (const template of document.querySelectorAll("template[data-path]")) {
    const main = document.adoptNode(template.content.querySelector("main"));
    routes.set(template.dataset.path, {...template.dataset, main});
    initial.after(main);
    template.remove();
  }

  let current = initial;
  let entry = 0;
  const offsets = new Map();
  history.replaceState({entry}, "");
  history.scrollRestoration = "manual";
  window.addEventListener("scroll", () => offsets.set(entry, scrollY), {passive:true});

  function show(url, top) {
    const view = routes.get(url.pathname);
    document.querySelectorAll("dialog[open]").forEach(dialog => dialog.close());
    current.hidden = true;
    current.removeAttribute("id");
    current = view.main;
    document.body.className = view.page;
    current.id = "main";
    current.hidden = false;
    document.title = view.title;
    description.content = view.description;
    canonical.href = new URL(url.pathname, canonical.href).href;
    for (const meta of document.querySelectorAll('meta[property^="og:"],meta[name^="twitter:"]')) {
      const key = (meta.getAttribute("property") || meta.name).split(":")[1];
      if (key === "url") meta.content = canonical.href;
      if (key === "title" || key === "description") meta.content = view[key];
    }
    for (const link of document.querySelectorAll(".pages a")) {
      if (link.pathname === url.pathname) link.setAttribute("aria-current", "page");
      else if (link.pathname === "/blog/" && view.page === "blog") link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    if (!document.activeElement.closest(".top")) current.focus({preventScroll:true});
    window.scrollTo({top, behavior:"instant"});
    document.dispatchEvent(new Event("viewchange"));
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.search || url.hash || !routes.has(url.pathname)) return;
    event.preventDefault();
    if (url.href !== location.href) {
      offsets.set(entry, scrollY);
      history.pushState({entry:++entry}, "", url);
    }
    show(url, 0);
  });
  window.addEventListener("popstate", event => {
    if (!routes.has(location.pathname) || event.state?.entry == null) return;
    entry = event.state.entry;
    show(location, offsets.get(entry) || 0);
  });
}
enableNavigation();

// Animate from the current height, including when a click reverses a transition.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
for (const details of document.querySelectorAll("details")) {
  const summary = details.querySelector("summary");
  let animation;
  let expanding;
  summary.addEventListener("click", (event) => {
    if (!details.animate || (reduceMotion.matches && !animation)) return;
    event.preventDefault();
    const start = details.getBoundingClientRect().height;
    expanding = animation ? !expanding : !details.open;
    animation?.cancel();
    details.classList.add("moving");
    details.open = expanding;
    const end = details.getBoundingClientRect().height;
    details.open = true;
    animation = details.animate(
      [{height: start + "px"}, {height: end + "px"}],
      {duration: reduceMotion.matches ? 0 : expanding ? 300 : 230, easing: "cubic-bezier(.22,.8,.28,1)"},
    );
    animation.onfinish = () => {
      details.open = expanding;
      details.classList.remove("moving");
      animation = null;
    };
  });
}

const dialog = document.querySelector("#contact");
const form = document.querySelector("#compose");
const feedback = document.querySelector("#feedback");
const send = form.querySelector('[type="submit"]');
const mailApp = document.querySelector("#mail-app");
const localPreview = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const contactURL = "https://portfolio-contact.kumararyan1.workers.dev/contact";

function notice(text, error = false) {
  feedback.textContent = text;
  feedback.classList.toggle("error", error);
}

document.querySelector('nav a[href^="mailto:"]')?.addEventListener("click", event => {
  if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  if (localPreview) notice("Local preview. Use Open mail app to send a real email.");
  dialog.showModal();
});
dialog.querySelector(".close").onclick = () => dialog.close();
dialog.addEventListener("click", event => {
  if (event.target === dialog && !dialog.matches(":hover")) dialog.close();
});
form.addEventListener("input", () => {
  if (!localPreview && !send.disabled) notice("");
  form.elements.message.setCustomValidity("");
});
mailApp.addEventListener("click", () => {
  const {subject, message} = form.elements;
  mailApp.href = "mailto:karyansingh06@gmail.com?subject=" +
    encodeURIComponent(subject.value) + "&body=" + encodeURIComponent(message.value);
});
if (localPreview) send.textContent = "Check draft";
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (send.disabled) return;
  const data = Object.fromEntries(new FormData(form));
  if (!data.message.trim()) {
    form.elements.message.setCustomValidity("Enter a message.");
    form.reportValidity();
    return;
  }
  if (localPreview) {
    notice("Draft looks good. Nothing was sent from localhost.");
    return;
  }
  send.disabled = true;
  form.querySelectorAll("input,textarea").forEach(field => field.readOnly = true);
  notice("Sending…");
  try {
    const res = await fetch(contactURL, {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify(data), signal: AbortSignal.timeout(15000),
    });
    if (res.status === 429) {
      notice("Too many messages. Please wait a minute and try again.", true);
      return;
    }
    if (!res.ok || !(await res.json()).sent) throw new Error("Not confirmed");
    form.reset();
    mailApp.href = "mailto:karyansingh06@gmail.com";
    notice("Message sent. Thanks for getting in touch!");
  } catch {
    notice("Delivery couldn’t be confirmed. Your draft is here. Try again or open your mail app.", true);
  } finally {
    send.disabled = false;
    form.querySelectorAll("input,textarea").forEach(field => field.readOnly = false);
  }
});

const resume = document.querySelector("#resume");
if (resume?.showModal) {
  const sheet = resume.querySelector(".sheet");
  const zoom = sheet.querySelector("button");
  const image = sheet.querySelector("img");
  document.querySelector("#view-resume").addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!image.src) image.src = image.dataset.src;
    resume.showModal();
    sheet.scrollTo(0, 0);
  });
  resume.querySelector(".close").onclick = () => resume.close();
  resume.addEventListener("click", event => {
    if (event.target === resume) resume.close();
  });
  function setZoom(active) {
    zoom.setAttribute("aria-pressed", String(active));
    zoom.setAttribute("aria-label", active ? "Zoom out" : "Zoom in");
  }
  zoom.onclick = () => setZoom(zoom.getAttribute("aria-pressed") !== "true");
  resume.addEventListener("close", () => setZoom(false));
}
