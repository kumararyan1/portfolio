// Set the saved palette before loading the stylesheet.
(() => {
  const root = document.documentElement;
  const key = "airon-theme";
  // Only the first document in this tab gets the grid entrance.
  function enter() {
    if (location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem("airon-entered")) return;
      sessionStorage.setItem("airon-entered", "1");
    } catch { /* Navigation still works without storage. */ }

    root.classList.add("entering");
    const events = new AbortController();
    function finish() {
      root.classList.remove("entering");
      events.abort();
    }
    for (const type of ["pointerdown", "keydown", "viewchange", "wheel"]) {
      document.addEventListener(type, finish, {passive: true, signal: events.signal});
    }
    document.addEventListener("animationend", event => {
      if (event.animationName === "grid-ready") finish();
    }, {signal: events.signal});
  }
  enter();
  let toggle;
  function setTheme(light) {
    root.dataset.theme = light ? "light" : "dark";
    if (!toggle) return;
    toggle.title = light ? "Switch to dark mode" : "Switch to light mode";
    toggle.setAttribute("aria-label", toggle.title);
    document.querySelector('meta[name="theme-color"]').content = light ? "#f7f8f6" : "#101112";
  }
  try { setTheme(localStorage.getItem(key) === "light"); }
  catch { setTheme(false); }
  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.getElementById("theme");
    setTheme(root.dataset.theme === "light");
    toggle.addEventListener("click", () => {
      setTheme(root.dataset.theme !== "light");
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
    });
    addEventListener("pageshow", () => {
      try { setTheme(localStorage.getItem(key) === "light"); } catch {}
    });
  });
})();
