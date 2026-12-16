(() => {
  const list = document.querySelector(".project-index");
  const items = [...list.children];
  const desktop = matchMedia("(min-width: 701px) and (hover: hover)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.setAttribute("aria-hidden", "true");

  // Draw a low-resolution intensity map, then typeset it with mint glyphs.
  const mask = document.createElement("canvas");
  const w = mask.width = 72, h = mask.height = 46;
  const ink = mask.getContext("2d", {willReadFrequently:true});
  ink.lineJoin = ink.lineCap = "round";
  const {sin, cos, PI} = Math;
  const tau = 2*PI;
  function line(points, alpha=1, weight=1.5) {
    ink.globalAlpha = alpha;
    ink.lineWidth = weight;
    ink.beginPath();
    for (const [x,y] of points) ink.lineTo(x,y);
    ink.stroke();
  }
  function box(x,y,width,height,alpha=1,fill=false) {
    ink.globalAlpha = alpha;
    ink.lineWidth = 1.4;
    if (fill) ink.fillRect(x,y,width,height);
    else ink.strokeRect(x,y,width,height);
  }
  function dot(x,y,r,alpha=1) {
    ink.globalAlpha = alpha;
    ink.beginPath();
    ink.arc(x,y,r,0,tau);
    ink.fill();
  }
  function pulse(a,b,t) {
    const u = t%1;
    dot(a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),1.5);
  }
  const scenes = {
    network(t) {
      for(let i=0;i<6;i++) {
        const a=i*tau/6+t*.17, p=[36+21*cos(a),23+15*sin(a)];
        line([[36,23],p],.45,1);
        pulse([36,23],p,t*.55+i/6);
        dot(...p,2.7);
      }
      dot(36,23,4.5);
    },
    tree(t) {
      for(let level=0;level<4;level++) {
        const n=2**level, y=8+level*10;
        for(let i=0;i<n;i++) {
          const x=8+(i+.5)*56/n;
          const glow=.6+.4*cos(t*2-level*1.4);
          if(level) {
            const parent=x+(i%2 ? -1:1)*28/n;
            line([[parent,y-10],[x,y]],glow,1.3);
          }
          dot(x,y,level===3?1.8:2.35,.5+.5*glow);
        }
      }
    },
    bag(t) {
      const y=16+1.4*sin(t*2);
      line([[21,y],[51,y],[54,y+21],[18,y+21],[21,y]],1,2);
      ink.beginPath();
      ink.arc(36,y,9,PI,tau);
      ink.stroke();
      line([[28,y+10],[34,y+15],[44,y+5]],.7+.3*sin(t*2),2);
    },
    game(t) {
      const hill=x=>32+3*sin(x*.17+t*.55);
      for(let x=5;x<67;x++) line([[x,hill(x)],[x,39]],.3,1);
      line(Array.from({length:62},(_,i)=>[5+i,hill(i+5)]));
      for(let i=0;i<3;i++) {
        const x=10+i*20+3*sin(t*.6+i), y=9+i%2*5;
        box(x,y,10,2,.48,true);
        box(x+3,y-2,4,2,.48,true);
      }
      const x=36+12*sin(t*.78), y=hill(x)-4;
      box(x-7,y,14,4,1,true);
      box(x-4,y-3,8,3,.9,true);
      line([[x,y-2],[x+10,y-6]],1,1.8);
    }
  };

  const pause=document.createElement("button");
  pause.type="button";
  let active, paused=false, frame=0, last=0, time=0;
  function draw() {
    if (!active?.dataset.scene || !canvas.width) return;
    ink.clearRect(0,0,w,h);
    scenes[active.dataset.scene](time);
    const map=ink.getImageData(0,0,w,h).data;
    const step=Math.min(canvas.width/w,canvas.height/h);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.font="bold "+step*1.23+"px monospace";
    ctx.textBaseline="middle";
    ctx.textAlign="center";
    ctx.fillStyle=getComputedStyle(list).getPropertyValue("--mint").trim();
    const glyphs=".:+ox#@";
    for(let i=0;i<w*h;i++) {
      const value=map[i*4+3]/255;
      if(value<.06) continue;
      ctx.globalAlpha=.42+.58*value;
      ctx.fillText(glyphs[Math.round(value*6)],canvas.width/2+(i%w-35.5)*step,
        canvas.height/2+(Math.floor(i/w)-22.5)*step);
    }
  }
  function tick(now) {
    if(now-last>=32) {
      if(last) time+=Math.min(64,now-last)/1000;
      last=now;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function play() {
    cancelAnimationFrame(frame);
    last=0;
    pause.textContent=paused?"▷":"Ⅱ";
    pause.setAttribute("aria-label",paused?"Play animation":"Pause animation");
    if(!list.closest("[hidden]") && active?.dataset.scene && !paused && !reduced.matches && !document.hidden) frame=requestAnimationFrame(tick);
  }
  pause.onclick=()=>{paused=!paused;play();};
  new ResizeObserver(()=>{
    const scale=Math.max(2,devicePixelRatio);
    canvas.width=Math.round(canvas.clientWidth*scale);
    canvas.height=Math.round(canvas.clientHeight*scale);
    draw();
  }).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  reduced.addEventListener("change",play);
  document.addEventListener("visibilitychange",play);
  document.addEventListener("viewchange",play);

  function select(item) {
    clearTimeout(pending);
    active=item;
    for(const entry of items) {
      const selected=entry===active, row=entry.firstElementChild;
      entry.classList.toggle("selected",selected);
      entry.querySelector(".project-panel").inert=!selected;
      if(row.tagName==="BUTTON") row.setAttribute("aria-expanded",String(selected));
      row.lastElementChild.textContent=desktop.matches ? (row.href?"↗":"›") : (selected?"−":"+");
    }
    observePanel();
    sizeList();
    time=0;
    if(active?.dataset.scene) active.querySelector(".drawing").append(canvas,pause);
    draw();
    play();
  }
  // Keep the desktop frame at least as tall as the active preview panel.
  const panelResize=new ResizeObserver(()=>sizeList());
  function sizeList() {
    if(!desktop.matches || !active) { list.style.minHeight=""; return; }
    const panel=active.querySelector(".project-panel");
    if(panel) list.style.minHeight=Math.ceil(panel.getBoundingClientRect().height+6)+"px";
  }
  function observePanel() {
    panelResize.disconnect();
    if(desktop.matches && active) panelResize.observe(active.querySelector(".project-panel"));
  }
  // Delay changes while the pointer crosses other rows toward the preview.
  let pending;
  function configure() {
    clearTimeout(pending);
    for(const item of items) {
      const old=item.firstElementChild;
      const link=item.querySelector(".project-caption a");
      const row=document.createElement(desktop.matches && link?"a":"button");
      row.className="project-row";
      row.append(...old.childNodes);
      if(row.tagName==="A") {
        row.href=link.href;
        row.target="_blank";
        row.rel="noopener noreferrer";
      } else {
        row.type="button";
        row.setAttribute("aria-controls",item.querySelector(".project-panel").id);
        row.onclick=()=>{
          select(active===item && !desktop.matches ? null : item);
          if (!desktop.matches && active && item.getBoundingClientRect().bottom>innerHeight) {
            item.scrollIntoView({block:"start",behavior:reduced.matches?"instant":"smooth"});
          }
        };
      }
      if(desktop.matches) {
        row.onpointermove=event=>{
          if (event.pointerType==="touch" || active===item) return;
          clearTimeout(pending);
          pending=setTimeout(()=>select(item),event.movementX>0 ? 130 : 55);
        };
        row.onpointerleave=()=>clearTimeout(pending);
        row.onfocus=()=>{if(active!==item) select(item);};
      }
      old.replaceWith(row);
    }
    select(desktop.matches ? active || items[0] : null);
  }
  list.classList.add("interactive");
  configure();
  desktop.addEventListener("change",configure);
})();
