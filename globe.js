// SPDX-License-Identifier: GPL-3.0
// Adapted 2026-12-15 from the ascii-live contributors' wireframe globe.
// https://github.com/hugomd/ascii-live/blob/master/frames/globe.go
// Browser port with a smaller grid, custom shading and motion controls.
// Distributed without warranty. See LICENSE-globe.txt.
(() => {
  const button = document.querySelector(".globe");
  const output = button.querySelector("span");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const land = [
    "................................................................",
    "..............####..............................................",
    "..........##########.....................###....................",
    "........##############.................#####....................",
    ".......################..............########...####............",
    "......########..########............################............",
    "......######......######...........##################...........",
    ".....######........#####..........########...#########..........",
    ".....#####..........####.........#######.......#######..........",
    ".....####...........####.........######.........######..........",
    "......###...........###..........#####...........#####..........",
    ".......##..........###...........####.............#####.........",
    "........##........###.............###..............####.........",
    ".........###.....###...............##..............####.........",
    "..........########..................#..............###..........",
    "...........######.................................####..........",
    "............####.................................####...........",
    ".............###................................#####...........",
    "..............##...............................######...........",
    "...............#..............................#######...........",
    ".............................................#######............",
    "............................................######..............",
    "...........................................#####................",
    "..........................................####..................",
    "................................................................",
    "................................................................",
  ];
  const pi = Math.PI;
  const onGrid = angle => Math.abs(Math.sin(4 * angle)) < 0.095;
  function frame(yaw) {
    const lines = [];
    for (let row = -10; row <= 10; row++) {
      const y = row / 10.25;
      const lat = Math.asin(y);
      const map = land[Math.floor((0.5 - lat / pi) * land.length)];
      let line = "";
      for (let col = -20; col <= 20; col++) {
        const x = col / 20.5;
        const depth = 1 - x*x - y*y;
        if (depth < 0) {
          line += " ";
          continue;
        }
        let char = depth < 0.09 ? ":" : " ";
        for (const side of [-1, 1]) {
          const lon = Math.atan2(x, side * Math.sqrt(depth)) + yaw;
          const index = Math.floor((lon / pi + 3) * map.length / 2) % map.length;
          if (map[index] === "#") char = side > 0 ? "#" : ".";
          else if (onGrid(lat) || onGrid(lon)) char = side > 0 ? "+" : ".";
        }
        line += char;
      }
      lines.push(line);
    }
    return lines.join("\n");
  }

  let angle = 0;
  let timer;
  let paused = motion.matches;
  let visible = true;
  function update() {
    clearInterval(timer);
    const label = paused ? "Play globe animation" : "Pause globe animation";
    button.setAttribute("aria-label", label);
    button.title = label;
    if (paused || document.hidden || !visible) return;
    timer = setInterval(() => {
      angle = (angle + 1) % 144;
      output.textContent = frame(angle * pi / 72);
    }, 110);
  }
  output.textContent = frame(0);
  button.hidden = false;
  button.addEventListener("click", () => { paused = !paused; update(); });
  motion.addEventListener("change", () => { paused = motion.matches; update(); });
  document.addEventListener("visibilitychange", update);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(button);
  update();
})();
