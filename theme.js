// Set the saved palette before loading the stylesheet.
(() => {
  const root = document.documentElement;
  const key = "airon-theme";
  let toggle;
  function setTheme(light) {
    root.dataset.theme = light ? "light" : "dark";
    if (!toggle) return;
    toggle.title = light ? "Switch to dark mode" : "Switch to light mode";
    toggle.setAttribute("aria-label", toggle.title);
    document.querySelector('meta[name="theme-color"]').content = light ? "#ffffff" : "#101112";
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
