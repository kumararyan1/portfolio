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
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // The original heading keeps its width and accessible name throughout.
  function setupDecode() {
    const code = 'std::cout << "K";';
    const glyphs = "<>{}[]*&:;01_+";
    let frame;
    function decode(heading) {
      if (frame || reduced.matches || heading.closest("[hidden]")) return;
      const name = heading.textContent;
      const overlay = document.createElement("span");
      overlay.className = "decode";
      overlay.setAttribute("aria-hidden", "true");
      const prefix = document.createTextNode("");
      const tail = document.createElement("span");
      overlay.append(prefix, tail);
      heading.append(overlay);
      const start = performance.now();
      let last = -1;
      function draw(now) {
        const step = Math.max(0, Math.floor((now - start - 240) / 40));
        if (step >= name.length || reduced.matches || heading.closest("[hidden]")) {
          overlay.remove();
          frame = null;
          return;
        }
        if (step !== last) {
          last = step;
          prefix.data = name.slice(0, step);
          let rest = code.slice(step);
          if (step) {
            const noise = Array.from({length: Math.min(4, rest.length)},
              () => glyphs[Math.floor(Math.random() * glyphs.length)]).join("");
            rest = noise + rest.slice(noise.length);
          }
          tail.textContent = rest;
        }
        frame = requestAnimationFrame(draw);
      }
      draw(start);
    }
    // The fade can start while scripts at the end of the page are still loading.
    document.addEventListener("animationstart", event => {
      if (event.animationName === "fade" && root.classList.contains("entering") &&
          event.target.matches(".intro h1")) decode(event.target);
    });
    document.addEventListener("DOMContentLoaded", () => {
      const heading = document.querySelector(".intro h1");
      heading?.addEventListener("pointerenter", event => {
        if (event.pointerType === "mouse" && !root.classList.contains("entering")) decode(heading);
      });
    });
  }
  setupDecode();

  // Intersect a growing circle with each row of tiles. Only the two
  // endpoints per row move. Reuse each outline for the trailing wave.
  function pixelFrames(x, y) {
    const w = innerWidth, h = innerHeight;
    const size = Math.max(16, Math.round(Math.max(w, h) / 46));
    const radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + size;
    const rows = Math.ceil(h / size);
    const outlines = Array.from({length: 61}, (_, i) => {
      const t = i / 60;
      const r = radius * (1 - Math.pow(1 - t, 1.45));
      const left = [], right = [];
      for (let row = 0; row < rows; row++) {
        const top = row * size;
        const dy = top + size / 2 - y;
        const dx = Math.sqrt(Math.max(0, r * r - dy * dy));
        const a = Math.round((x - dx) / size) * size;
        const b = Math.round((x + dx) / size) * size;
        for (const edge of [top, top + size]) {
          left.push(a + "px " + edge + "px");
          right.push(b + "px " + edge + "px");
        }
      }
      return [...left, ...right.reverse(), left[0]].join(",");
    });
    const step = path => ({clipPath: path, easing: "steps(1, end)"});
    return {
      front: outlines.map(edge => step("polygon(" + edge + ")")),
      // Offset the inner edge by two frames so the crest narrows as it slows.
      echo: outlines.map((edge, i) => step("polygon(evenodd, " + edge + "," +
        outlines[Math.max(0, i - 2)] + ")"))
    };
  }

  let wiping = false;
  async function switchTheme() {
    if (wiping) return;
    const light = root.dataset.theme !== "light";
    function apply() {
      setTheme(light);
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
    }
    if (reduced.matches || !document.startViewTransition || !("pseudoElement" in KeyframeEffect.prototype)) {
      apply();
      return;
    }
    const box = toggle.getBoundingClientRect();
    wiping = true;
    const wave = document.createElement("div");
    wave.className = "theme-wave";
    wave.setAttribute("aria-hidden", "true");
    root.classList.add("wiping");
    try {
      const press = toggle.animate({transform: ["scale(1)", "translateY(3px) scale(.82)"]}, {
        duration: 85, easing: "ease-in", fill: "forwards"
      });
      const frames = pixelFrames(box.left + box.width / 2, box.top + box.height / 2);
      await press.finished;
      const transition = document.startViewTransition(() => {
        press.cancel();
        apply();
        document.body.append(wave);
        toggle.animate({transform: ["translateY(3px) scale(.82)", "scale(1.1)", "scale(.97)", "scale(1)"]},
          {duration: 360, easing: "ease-out"});
      });
      await transition.ready;
      const duration = 1000;
      root.animate(frames.front, {
        pseudoElement: "::view-transition-new(root)",
        duration
      });
      wave.animate(frames.echo, {duration, delay: 105});
      wave.animate([{opacity: .18}, {opacity: .09, offset: .55}, {opacity: 0}],
        {duration, delay: 105});
      await transition.finished;
    } catch {
      if ((root.dataset.theme === "light") !== light) apply();
    } finally {
      wave.remove();
      root.classList.remove("wiping");
      wiping = false;
    }
  }

  try { setTheme(localStorage.getItem(key) === "light"); }
  catch { setTheme(false); }
  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.getElementById("theme");
    setTheme(root.dataset.theme === "light");
    toggle.addEventListener("click", switchTheme);
    addEventListener("pageshow", () => {
      try { setTheme(localStorage.getItem(key) === "light"); } catch {}
    });
  });
})();
