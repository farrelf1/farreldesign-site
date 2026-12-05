(() => {
  "use strict";

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const clampN = (v, min, max) => Math.min(max, Math.max(min, v));

  let charIndex = 0;
  $$("[data-split]").forEach((line) => {
    const text = line.textContent;
    line.textContent = "";
    line.setAttribute("aria-hidden", "true");
    for (const ch of text) {
      const span = document.createElement("span");
      span.className = "char";
      span.textContent = ch;
      span.style.setProperty("--i", charIndex++);
      line.appendChild(span);
    }
  });

  const nameEl = $(".hero-name");
  const chars = $$(".char", nameEl).map((el) => ({ el, cx: 0, cy: 0, h: 1, y: 0, vy: 0, r: 0, vr: 0, s: 1, vs: 0 }));
  const pointer = { x: 0, y: 0, active: false };
  let waveRunning = false, lastT = 0;
  let pagePaused = false;
  const FLOAT_SPEED = 0.55;
  const FLOAT_LIFT = 0.03;
  const FLOAT_TILT = 1.6;
  let heroOnScreen = true;
  let introStart = null, startIntro = null;

  const measure = () => chars.forEach((c) => {
    const r = c.el.getBoundingClientRect();
    c.cx = r.left + r.width / 2;
    c.cy = r.top + r.height / 2 - c.y;
    c.h = r.height;
  });

  const stepWave = (t) => {
    const dt = Math.min(0.032, (t - lastT) / 1000 || 0.016);
    lastT = t;
    let moving = false;
    const s = (t / 1000) * FLOAT_SPEED;
    chars.forEach((c, i) => {
      if (introStart !== null && t < introStart + c.delay) {
        c.y = c.h * 1.15; c.r = 12; c.vy = c.vr = 0;
        c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0) rotate(12deg)`;
        moving = true;
        return;
      }
      let ty = -c.h * FLOAT_LIFT * (Math.sin(s * 1.6 - i * 0.45) * 0.7 + Math.sin(s * 0.9 + i * 1.3) * 0.3);
      let tr = FLOAT_TILT * Math.sin(s * 1.2 - i * 0.5 + 1.1);
      let ts = 1;
      if (pointer.active) {
        const dx = (pointer.x - c.cx) / (c.h * 0.8);
        const dy = (pointer.y - c.cy) / (c.h * 1.1);
        const f = Math.exp(-(dx * dx) / 2) * Math.exp(-(dy * dy) / 2);
        ty += -c.h * 0.2 * f;
        tr += clampN(-dx, -1, 1) * 7 * f;
        ts += 0.1 * f;
      }
      c.vy += (160 * (ty - c.y) - 16 * c.vy) * dt; c.y += c.vy * dt;
      c.vr += (160 * (tr - c.r) - 16 * c.vr) * dt; c.r += c.vr * dt;
      c.vs += (160 * (ts - c.s) - 16 * c.vs) * dt; c.s += c.vs * dt;
      if (Math.abs(c.vy) + Math.abs(c.y - ty) > 0.05 || Math.abs(c.vr) + Math.abs(c.r - tr) > 0.01) moving = true;
      c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0) rotate(${c.r.toFixed(2)}deg) scale(${c.s.toFixed(4)})`;
    });
    if (!pagePaused && (moving || pointer.active || heroOnScreen)) requestAnimationFrame(stepWave);
    else waveRunning = false;
  };
  const kick = () => {
    if (waveRunning || introStart === null) return;
    waveRunning = true;
    lastT = performance.now();
    requestAnimationFrame(stepWave);
  };

  if (!reduceMotion) {
    const heroCard = $(".hero-card");
    heroCard.addEventListener("pointerenter", measure);
    heroCard.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
      kick();
    });
    heroCard.addEventListener("pointerleave", () => { pointer.active = false; });
    addEventListener("scroll", () => { if (pointer.active) measure(); }, { passive: true });
    addEventListener("resize", measure);
    chars.forEach((c, i) => { c.delay = 150 + i * 45; c.el.style.transition = "none"; });
    startIntro = () => {
      chars.forEach((c) => (c.el.style.transform = "none"));
      measure();
      chars.forEach((c) => {
        c.y = c.h * 1.15; c.r = 12;
        c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0) rotate(12deg)`;
      });
      introStart = performance.now();
      kick();
      setTimeout(() => nameEl.classList.add("is-live"), 150 + chars.length * 45 + 900);
    };
    new IntersectionObserver(([en]) => { heroOnScreen = en.intersectionRatio > 0.7; if (heroOnScreen) kick(); }, { threshold: [0, 0.7, 1] }).observe(heroCard);
  }

  const ready = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    document.body.classList.add("is-ready");
    if (startIntro) startIntro();
  }));
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]).then(ready);

  const fields = [
    {
      root: $(".hero-card"),
      base: "#EAD3A2",
      follow: 0.16,
      blobs: [
        { c: "#B9CBD2", x: -0.36, y: -0.3, r: 0.62, ax: 0.08, ay: 0.08, sp: 0.11 },
        { c: "#F7C35A", x: 0.0, y: 0.05, r: 0.5, ax: 0.1, ay: 0.1, sp: 0.09 },
        { c: "#F2802A", x: 0.36, y: 0.22, r: 0.48, ax: 0.07, ay: 0.12, sp: 0.13 },
        { c: "#FFE2A8", x: -0.1, y: 0.46, r: 0.34, ax: 0.12, ay: 0.06, sp: 0.07 },
      ],
    },
    {
      root: $(".contact-card"),
      base: "#1E3D59",
      follow: 0.1,
      blobs: [
        { c: "#3E6E99", x: -0.4, y: -0.5, r: 0.5, ax: 0.08, ay: 0.1, sp: 0.08 },
        { c: "#FA9819", x: 0.42, y: 0.55, r: 0.5, ax: 0.08, ay: 0.12, sp: 0.1 },
        { c: "#5C8FBF", x: 0.12, y: -0.45, r: 0.3, ax: 0.12, ay: 0.1, sp: 0.12, a: 0.55 },
      ],
    },
  ].filter((f) => f.root && $(".field", f.root));

  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  };

  fields.forEach((f) => {
    f.canvas = $(".field", f.root);
    f.ctx = f.canvas.getContext("2d");
    f.visible = false;
    f.px = 0; f.py = 0;
    f.cx = 0; f.cy = 0;
    f.blobs.forEach((b) => (b.phase = Math.random() * Math.PI * 2));
    const size = () => {
      const r = f.root.getBoundingClientRect();
      f.canvas.width = 80;
      f.canvas.height = Math.max(20, Math.round((80 * r.height) / r.width));
    };
    size();
    new ResizeObserver(size).observe(f.root);
    new IntersectionObserver(([en]) => (f.visible = en.isIntersecting)).observe(f.root);
    f.root.addEventListener("pointermove", (e) => {
      const r = f.root.getBoundingClientRect();
      f.px = (e.clientX - r.left) / r.width - 0.5;
      f.py = (e.clientY - r.top) / r.height - 0.5;
    });
    f.root.addEventListener("pointerleave", () => { f.px = 0; f.py = 0; });
  });

  const paint = (f, s) => {
    const { ctx } = f, w = f.canvas.width, h = f.canvas.height;
    ctx.fillStyle = f.base;
    ctx.fillRect(0, 0, w, h);
    f.blobs.forEach((b, i) => {
      const dir = i % 2 ? -1 : 1;
      const x = (0.5 + b.x + Math.sin(s * b.sp * 2 + b.phase) * b.ax + f.cx * f.follow * dir * (1 + i * 0.5)) * w;
      const y = (0.5 + b.y + Math.cos(s * b.sp * 1.6 + b.phase) * b.ay + f.cy * f.follow * dir * (1 + i * 0.5)) * h;
      const r = b.r * w * (1 + Math.sin(s * b.sp + b.phase) * 0.08);
      const a = b.a || 1;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(b.c, a));
      g.addColorStop(0.45, rgba(b.c, a * 0.6));
      g.addColorStop(1, rgba(b.c, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  };

  const drawFields = (t) => {
    const s = t / 1000;
    for (const f of fields) {
      if (!f.visible || pagePaused) continue;
      f.cx = lerp(f.cx, f.px, 0.04);
      f.cy = lerp(f.cy, f.py, 0.04);
      paint(f, s);
    }
    requestAnimationFrame(drawFields);
  };
  if (reduceMotion) fields.forEach((f) => paint(f, 0));
  else requestAnimationFrame(drawFields);

  const portrait = $(".story-photo img");
  if (portrait) {
    const drop = () => portrait.remove();
    portrait.addEventListener("error", drop);
    if (portrait.complete && !portrait.naturalWidth) drop();
  }

  const clock = $("#clock");
  const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Jakarta" });
  const tick = () => clock && (clock.textContent = fmt.format(new Date()));
  tick();
  setInterval(tick, 15000);

  const nav = $("#nav");
  const links = $$(".nav-links a");
  const linkBox = $(".nav-links");
  const bean = $(".nav-bean");
  const root = document.documentElement;
  const heroEl = $(".hero");
  const mainEl = $("#main");
  let blurTick = false;
  let heroH = 0, heroEnd = 1, mainEnd = 0;
  const measureSizes = () => {
    heroH = heroEl.offsetHeight;
    heroEnd = heroEl.offsetTop + heroH;
    mainEnd = mainEl.offsetTop + mainEl.offsetHeight;
    const changed = root.style.getPropertyValue("--hero-h") !== `${heroH}px` || root.style.getPropertyValue("--hero-end") !== `${heroEnd}px`;
    root.style.setProperty("--hero-h", `${heroH}px`);
    root.style.setProperty("--hero-end", `${heroEnd}px`);
    if (cssScroll && changed) { root.classList.remove("css-scroll"); void root.offsetWidth; root.classList.add("css-scroll"); }
    onScroll();
  };
  const cssScroll = !reduceMotion && !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"));
  if (cssScroll) root.classList.add("css-scroll");
  const updateBlur = () => {
    blurTick = false;
    const y = scrollY;
    if (!cssScroll) {
      const out = clamp01((y - heroEnd * 0.25) / (heroEnd * 0.75));
      root.style.setProperty("--hero-out", (out * out * (3 - 2 * out)).toFixed(3));
      root.style.setProperty("--hero-y", `${Math.min(Math.max(y, 0), heroH).toFixed(1)}px`);
    }
    root.style.setProperty("--edge-blur", clamp01(y / 120).toFixed(3));
    root.style.setProperty("--edge-wash", clamp01((mainEnd - y) / 104).toFixed(3));
  };
  const onScroll = () => {
    nav.classList.toggle("is-scrolled", scrollY > 30);
    if (!blurTick) { blurTick = true; requestAnimationFrame(updateBlur); }
  };
  addEventListener("scroll", onScroll, { passive: true });
  new ResizeObserver(measureSizes).observe(document.body);
  onScroll();

  const moveBean = (link) => {
    links.forEach((a) => a.classList.toggle("is-active", a === link));
    linkBox.classList.toggle("has-active", !!link);
    if (!link) return;
    bean.style.width = `${link.offsetWidth}px`;
    bean.style.transform = `translateX(${link.offsetLeft}px)`;
  };

  const sections = links.map((a) => $(a.dataset.spy || a.getAttribute("href"))).filter(Boolean);
  const visible = new Map();
  const sectionIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => visible.set(en.target, en.isIntersecting));
    const current = [...sections].reverse().find((sec) => visible.get(sec));
    moveBean(current ? links.find((a) => (a.dataset.spy || a.getAttribute("href")) === `#${current.id}`) : null);
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => sectionIO.observe(s));
  addEventListener("resize", () => moveBean($(".nav-links a.is-active")));

  const work = window.WORK || [];
  const projectsEl = $("#projects");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const logoHTML = (p) =>
    p.logo
      ? `<img src="${esc(p.logo)}" alt="${esc(p.name)} logo" decoding="async">`
      : `<span class="logo-text">${esc(p.name)}</span>`;

  projectsEl.innerHTML = work.map((p) => `
    <div class="project reveal" data-theme="${esc(p.theme)}" data-id="${esc(p.id)}" tabindex="0" role="button" aria-haspopup="dialog">
      <div class="project-panel">
        ${p.cover ? `<img class="project-cover" src="${esc(p.cover)}" alt="" loading="lazy" decoding="async">` : ""}
        ${p.cover && !p.logo ? "" : `<div class="logo">${logoHTML(p)}</div>`}
      </div>
      <div class="project-info">
        <h3>${esc(p.title)}</h3>
        <ul class="tags">${p.discipline.split(" · ").map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </div>
    </div>`).join("");

  const TOOLS = {
    illustrator: "Adobe Illustrator", photoshop: "Adobe Photoshop", premiere: "Adobe Premiere Pro", aftereffects: "Adobe After Effects",
    blender: "Blender", unity: "Unity", maya: "Autodesk Maya", "3dsmax": "3ds Max", ue5: "Unreal Engine 5",
  };
  const toolsHTML = (list) => (list || []).filter((t) => TOOLS[t]).map((t) =>
    `<li><img src="images/tools/${t}.svg?v=2" alt="" width="22" height="22" decoding="async"><span>${TOOLS[t]}</span></li>`).join("");
  const PLAY_OPT = new Set(["forest-shrine-1","forest-shrine-2","forest-shrine-3","forest-shrine-4","lost-castle-1","lost-castle-2","lost-castle-3","lost-castle-4","lost-castle-5","ue5-lighting-1","ue5-lighting-2","ue5-lighting-3","ue5-lighting-4","wasteland-1","wasteland-2","wasteland-3","wasteland-4","wasteland-5","wasteland-6","wasteland-7","wolverine-1","wolverine-2","wolverine-3"]);
  const optOf = (src, variant = "") => {
    const m = src && /^images\/play\/([^/]+)\.(jpe?g|png|mp4)$/i.exec(src);
    if (!m || !PLAY_OPT.has(m[1])) return src;
    return `images/play/opt/${m[1]}${variant}.${/mp4/i.test(m[2]) ? "mp4" : "webp"}`;
  };

  const playRow = $("#play-row");
  if (playRow) {
    const play = window.PLAY || [];
    playRow.innerHTML = play.map((p, i) => `
      <div class="play-card" data-index="${i}" data-tone="${(i % 5) + 1}" tabindex="0" role="button" aria-haspopup="dialog">
        <div class="play-art">${p.image ? `<img src="${esc(optOf(p.image, "-sm"))}" alt="${esc(p.title)}" loading="lazy" decoding="async">` : `<span>${String(i + 1).padStart(2, "0")}</span>`}</div>
        <div class="play-info"><h3>${esc(p.title)}</h3>${p.note ? `<p>${esc(p.note)}</p>` : ""}</div>
      </div>`).join("");
    const prev = $(".play-prev"), next = $(".play-next");
    const step = () => { const c = $(".play-card", playRow); return c ? c.offsetWidth + 20 : 320; };
    const sync = () => {
      prev.disabled = playRow.scrollLeft < 4;
      next.disabled = playRow.scrollLeft > playRow.scrollWidth - playRow.clientWidth - 4;
    };
    prev.addEventListener("click", () => playRow.scrollBy({ left: -step(), behavior: "smooth" }));
    next.addEventListener("click", () => playRow.scrollBy({ left: step(), behavior: "smooth" }));
    playRow.addEventListener("scroll", sync, { passive: true });
    if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const clipOf = (c) => { const p = play[+c.dataset.index]; const v = p && (p.media || []).find((m) => m.video); return v && optOf(v.video, "-preview"); };
      const startPreview = (c) => {
        const src = clipOf(c);
        if (!src || playRow.classList.contains("is-dragging")) return;
        let v = $(".play-preview", c);
        if (!v) {
          v = document.createElement("video");
          v.className = "play-preview"; v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
          v.setAttribute("aria-hidden", "true"); v.src = src;
          v.addEventListener("playing", () => { if (c.classList.contains("is-previewing")) v.classList.add("is-on"); });
          $(".play-art", c).appendChild(v);
        }
        c.classList.add("is-previewing");
        clearTimeout(v._stop);
        const go = v.play(); if (go) go.catch(() => {});
        if (!v.paused && v.readyState > 2) v.classList.add("is-on");
      };
      const stopPreview = (c) => {
        const v = $(".play-preview", c);
        c.classList.remove("is-previewing");
        if (!v) return;
        v.classList.remove("is-on");
        clearTimeout(v._stop); v._stop = setTimeout(() => v.pause(), 400);
      };
      playRow.addEventListener("pointerover", (e) => { const c = e.target.closest(".play-card"); if (c && !c.contains(e.relatedTarget)) startPreview(c); });
      playRow.addEventListener("pointerout", (e) => { const c = e.target.closest(".play-card"); if (c && !c.contains(e.relatedTarget)) stopPreview(c); });
      window.stopPlayPreviews = () => $$(".play-card.is-previewing", playRow).forEach(stopPreview);
    }
    addEventListener("resize", sync);
    sync();
  }

  const revealIO = new IntersectionObserver((entries) => {
    let n = 0;
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const step = en.target.classList.contains("project") ? 160 : 90;
      en.target.style.setProperty("--d", `${n++ * step}ms`);
      en.target.classList.add("in");
      revealIO.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach((el) => revealIO.observe(el));

  document.addEventListener("transitionend", (e) => {
    if (e.target.classList && e.target.classList.contains("in")) e.target.style.removeProperty("--d");
  });

  const sheet = $("#sheet");
  const sheetBody = $("#sheet-body");
  let lastFocus = null;

  const sheetHTML = (p) => {
    let i = 0;
    const st = () => `class="stagger" style="--i:${i++}"`;
    const imgs = p.images || [];
    const logo = p.logo ? `<img src="${esc(p.logo)}" alt="${esc(p.name)}">` : `<span>${esc(p.name)}</span>`;
    const art = p.hero
      ? `<img class="cover" src="${esc(p.hero)}" alt="">`
      : `<div class="art-logo">${logo}</div>`;
    const headline = esc(p.headline || p.title).replace(/\*(.+?)\*/g, "<mark>$1</mark>");
    const fmtFig = (f, alt) => `<figure class="fmt" style="--ar:${f.ratio || 1}" data-src="${esc(f.src)}" data-label="${esc(f.label || "")}"><img src="${esc(f.src)}" alt="${esc(alt + (f.label ? ", " + f.label : ""))}" loading="lazy" decoding="async" onload="this.parentNode.style.setProperty('--ar', (this.naturalWidth / this.naturalHeight).toFixed(3))"></figure>`;
    const setFig = (src, label, cls, lazy) => `<figure class="fmt ${cls}" data-src="${esc(src)}" data-label="${esc(label)}">${pic(src, label, lazy)}</figure>`;
    const kvRows = (fs, lazy, perRow) => {
      if (perRow) {
        const rows = []; for (let j = 0; j < fs.length; j += perRow) rows.push(fs.slice(j, j + perRow));
        const w = (row) => Math.min(100, row.reduce((a, f) => a + (f.ratio || 1), 0) / 2.6 * 100).toFixed(1);
        return `<div class="kv-set">${rows.map((row) => `<div class="kv-row" style="width:${w(row)}%">${row.map((f) =>
          `<figure class="fmt" style="--ar:${f.ratio || 1}" data-src="${esc(f.src)}" data-label="">${pic(f.src, f.alt || "", lazy)}</figure>`).join("")}</div>`).join("")}</div>`;
      }
      const wide = fs.filter((f) => (f.ratio || 1) >= 2.5);
      fs = fs.filter((f) => (f.ratio || 1) < 2.5);
      const rs = fs.map((f) => f.ratio || 1);
      const total = rs.reduce((a, b) => a + b, 0);
      const n = Math.min(fs.length, Math.max(1, Math.round(total / 3.4)));
      const rows = [[]]; let sum = 0, left = total;
      fs.forEach((f, j) => {
        const target = left / (n - rows.length + 1);
        if (rows[rows.length - 1].length && rows.length < n && sum + rs[j] / 2 > target) { left -= sum; rows.push([]); sum = 0; }
        rows[rows.length - 1].push(f); sum += rs[j];
      });
      if (!rows[0].length) rows.shift();
      wide.forEach((f) => {
        const last = rows[rows.length - 1], r = f.ratio || 1;
        if (last && last.length === 1 && last.wide && (last[0].ratio || 1) + r <= 6.8) last.push(f);
        else { const row = [f]; row.wide = true; rows.push(row); }
      });
      const w = (row) => Math.min(100, row.reduce((a, f) => a + (f.ratio || 1), 0) / (row.wide ? 4.2 : 2.6) * 100).toFixed(1);
      return `<div class="kv-set">${rows.map((row) => `<div class="kv-row" style="width:${w(row)}%">${row.map((f) =>
        `<figure class="fmt" style="--ar:${f.ratio || 1}" data-src="${esc(f.src)}" data-label="">${pic(f.src, f.alt || "", lazy)}</figure>`).join("")}</div>`).join("")}</div>`;
    };
    const thumbOf = (src) => "images/thumbs/" + String(src).replace(/^images\//, "").replace(/\.\w+$/, ".webp");
    const pic = (src, alt, later) => `<img ${later ? "data-src" : "src"}="${esc(src)}" alt="${esc(alt)}" decoding="async">`;
    const galleryBar = (thumbs, cls, label) => `<div class="reel-bar">
          <div class="reel-thumbs" role="tablist" aria-label="${label}">${thumbs.map((src, k) =>
            `<button class="reel-thumb ${cls}" type="button" role="tab" data-k="${k}" aria-label="${k + 1} of ${thumbs.length}" aria-selected="${k ? "false" : "true"}" tabindex="${k ? -1 : 0}"><img src="${esc(thumbOf(src))}" onerror="this.onerror=null;this.src='${esc(src)}'" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>
          <span class="mset-count" aria-hidden="true">1 / ${thumbs.length}</span>
          <button class="mset-arrow ${cls === "mset-tab" ? "mset-prev" : "reel-prev"}" type="button" aria-label="Previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button class="mset-arrow ${cls === "mset-tab" ? "mset-next" : "reel-next"}" type="button" aria-label="Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>`;
    const setsHTML = (d) => `<article class="design msets stagger" style="--i:${i++}">
        <div class="mset-stage">${d.sets.map((s, k) => `
          <div class="mset${k ? "" : " is-on"}" role="tabpanel" aria-label="Set ${k + 1}" data-k="${k}"${k ? ' aria-hidden="true"' : ""}>
            ${s.formats ? kvRows(s.formats, k, s.perRow) : `${setFig(s.landing, "Landing site", "mset-landing", k)}
            <div class="mset-side">
              ${setFig(s.microsite, "Microsite", "mset-micro", k)}
              ${setFig(s.wa, "WA blast", "mset-wa", k)}
            </div>`}
          </div>`).join("")}
        </div>
        ${galleryBar(d.sets.map((s) => (s.formats ? s.formats[0].src : s.landing)), "mset-tab", "Sets")}
      </article>`;
    const arrows = (n) => `<span class="mset-count" aria-hidden="true">1 / ${n}</span>
          <button class="mset-arrow reel-prev" type="button" aria-label="Previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button class="mset-arrow reel-next" type="button" aria-label="Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
    const reelHTML = (d) => `<article class="design reel stagger" style="--i:${i++}">
        <div class="reel-stage">${d.reel.map((m, k) => `
          <figure class="reel-item${k ? "" : " is-on"}" data-k="${k}"${k ? ' aria-hidden="true"' : ""}>
            ${m.video
              ? `<video muted loop playsinline preload="none" poster="${esc(m.poster)}" data-src="${esc(m.video)}" disablepictureinpicture controlslist="nodownload nofullscreen noremoteplayback" aria-label="${esc(m.alt || "")}"></video><span class="reel-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>`
              : pic(m.src, m.alt || "", k)}
          </figure>`).join("")}
        </div>
        ${galleryBar(d.reel.map((m) => m.poster || m.src), "", "Pieces")}
      </article>`;
    const designHTML = (d) => {
      if (d.sets && d.sets.length) return setsHTML(d);
      if (d.reel && d.reel.length) return reelHTML(d);
      const f = d.formats || [];
      if (!f.length) return "";
      if (!d.collage) return reelHTML({ reel: f.map((x) => ({ src: x.src, alt: [d.title, x.label].filter(Boolean).join(", ") || p.name })) });
      return `<article class="design stagger" style="--i:${i++}">
        ${d.title || d.note ? `<div class="design-info">
          <div><h4>${esc(d.title || "")}</h4>${d.note ? `<p>${esc(d.note)}</p>` : ""}</div>
        </div>` : ""}
        <div class="collage">${f.map((x) => fmtFig(x, d.title || p.name)).join("")}</div>
      </article>`;
    };
    const galleryHTML = (list) => `<div class="jgallery">${list.map((im) => `<figure class="stagger" style="--i:${i++};--ar:${im.ratio || 1.5}"><img src="${esc(im.src)}" alt="${esc(im.title || p.name)}" loading="lazy" decoding="async" onload="this.parentNode.style.setProperty('--ar', (this.naturalWidth / this.naturalHeight).toFixed(3))"></figure>`).join("")}</div>`;
    const groups = (p.groups && p.groups.length) ? p.groups : imgs.length ? [{ images: imgs }] : [];
    const works = groups.length
      ? `<div class="work-groups">${groups.map((g) => `
          <div class="work-group">
            ${g.title || g.subtitle ? `<div class="work-group-head stagger" style="--i:${i++}">${g.title ? `<h3>${esc(g.title)}</h3>` : ""}${g.subtitle ? `<p>${esc(g.subtitle)}</p>` : ""}</div>` : ""}
            ${g.designs ? `<div class="designs-list">${g.designs.map(designHTML).join("")}</div>` : ""}
            ${g.images && g.images.length ? galleryHTML(g.images) : ""}
          </div>`).join("")}</div>`
      : `<p class="sheet-empty" ${st()}>${esc(p.emptyNote || "Renders from the 3D greeting series are coming soon.")}</p>`;
    const csMedia = (m) => {
      if (m.ph) return `<figure class="cs-ph" style="--ar:${esc(m.ratio || "16/9")}"><div><b>${esc(m.ph)}</b>${m.hint ? `<span>${esc(m.hint)}</span>` : ""}</div></figure>`;
      if (m.clip) return `<figure class="cs-media" style="--ar:${esc(m.ratio || "16/9")}"><video data-src="${esc(m.clip)}" ${m.poster ? `poster="${esc(m.poster)}"` : ""} muted loop playsinline preload="none" disablepictureinpicture controlslist="nodownload nofullscreen noremoteplayback"></video>${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ""}</figure>`;
      if (m.src) return `<figure class="cs-media"><img src="${esc(m.src)}" alt="${esc(m.caption || p.name)}" loading="lazy" decoding="async">${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ""}</figure>`;
      if (m.flow) return `<ol class="cs-flow">${m.flow.map((f, k) => `<li><span>${String(k + 1).padStart(2, "0")}</span>${esc(f)}</li>`).join("")}</ol>`;
      if (m.code) return `<figure class="cs-code"><figcaption>${esc(m.lang || "Code")}</figcaption><pre><code>${esc(m.code)}</code></pre></figure>`;
      if (m.cards) return `<div class="cs-cards">${m.cards.map(([big, small]) => `<div><b>${esc(big)}</b><span>${esc(small || "")}</span></div>`).join("")}</div>`;
      return "";
    };
    const caseHTML = (p.caseStudy || []).length ? `
      <div class="cs">${p.caseStudy.map((c, n) => {
        const media = (c.media || []).filter((m) => !m.cards && !m.flow && !m.code).length > 1
          ? `<div class="cs-grid">${c.media.map(csMedia).join("")}</div>` : (c.media || []).map(csMedia).join("");
        return `
        <section class="cs-step stagger" style="--i:${i++}">
          <header class="cs-head">
            <span class="cs-num">${String(n + 1).padStart(2, "0")}</span>
            <div>${c.kicker ? `<p class="cs-kicker">${esc(c.kicker)}</p>` : ""}<h3>${esc(c.title || "")}</h3></div>
          </header>
          ${c.text ? `<p class="cs-text">${esc(c.text)}</p>` : ""}
          ${media}
          ${(c.moments || []).map((m, k) => `
            <div class="cs-moment${k % 2 ? " is-flip" : ""}">
              ${csMedia(m.media || {})}
              <div><span class="cs-moment-num">${k + 1}</span><h4>${esc(m.title)}</h4><p>${esc(m.text || "")}</p></div>
            </div>`).join("")}
        </section>`;
      }).join("")}
      ${p.demo ? `<a class="cs-demo stagger" style="--i:${i++}" href="${esc(p.demo)}" target="_blank" rel="noopener">Watch the full demo</a>` : ""}
      </div>` : "";
    return `
      <div class="sheet-art">${art}</div>
      <div class="sheet-page">
        <header class="sheet-head">
          <h2 id="sheet-title" class="stagger" style="--i:${i++}">${headline}</h2>
        </header>
        <dl class="sheet-rows">
          <div ${st()}><dt>Position</dt><dd>${esc(p.role)}</dd></div>
          <div ${st()}><dt>Overview</dt><dd>${esc(p.intro)}</dd></div>
          <div ${st()}><dt>Categories</dt><dd class="cats">${p.discipline.split(" · ").map((c) => `<span>${esc(c)}</span>`).join("")}</dd></div>
          ${p.tools && p.tools.length ? `<div ${st()}><dt>Tools</dt><dd><ul class="tools">${toolsHTML(p.tools)}</ul></dd></div>` : ""}
          <div ${st()}><dt>Date</dt><dd>${esc(p.period)}</dd></div>
          ${p.link ? `<div ${st()}><dt>${esc(p.linkLabel || "Link")}</dt><dd><a class="sheet-link" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkText || "Open")} <span aria-hidden="true">↗</span></a></dd></div>` : ""}
        </dl>
        ${caseHTML || `<section class="sheet-section">
          ${works}
        </section>`}
      </div>`;
  };

  let sheetCloseT = 0;
  let sheetSmooth = null;
  const openSheet = (p, html) => {
    clearTimeout(sheetCloseT);
    if (sheet.open) sheet.close();
    lastFocus = document.activeElement;
    sheetBody.innerHTML = html || sheetHTML(p);
    sheet.classList.remove("is-closing");
    sheet.showModal();
    $(".sheet-inner", sheet).scrollTop = 0;
    if (sheetSmooth) sheetSmooth.reset();
    document.documentElement.style.overflow = "hidden";
    pagePaused = true;
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add("is-open")));
  };
  const fitKv = () => sheetBody.querySelectorAll(".mset-stage").forEach((st) => {
    if (!st.querySelector(".kv-set")) return;
    const H = st.clientHeight;
    st.querySelectorAll(".mset.is-on .kv-set").forEach((s) => {
      s.style.width = "100%";
      for (let n = 0; n < 4; n++) {
        const h = s.offsetHeight;
        if (h <= H + 1) break;
        s.style.width = (parseFloat(s.style.width) * (H - 4) / h).toFixed(2) + "%";
      }
    });
  });
  let fitT;
  addEventListener("resize", () => { clearTimeout(fitT); fitT = setTimeout(() => { if (sheet.open) fitKv(); }, 120); });

  const closeSheet = () => {
    if (!sheet.open || sheet.classList.contains("is-closing")) return;
    sheet.classList.add("is-closing");
    sheet.classList.remove("is-open");
    $$("video", sheet).forEach((v) => v.pause());
    setRoute("");
    sheetCloseT = setTimeout(() => {
      sheet.close();
      lightbox.classList.remove("is-open");
      sheet.classList.remove("is-closing");
      if (playModal && playModal.open) return;
      pagePaused = false;
      kick();
      document.documentElement.style.overflow = "";
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 500);
  };

  const setRoute = (r) => { try { history.replaceState(null, "", r ? `#${r}` : location.pathname + location.search); } catch (e) {} };
  const playSlug = (p) => String(p.title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const openCard = (card) => {
    const p = card && work.find((w) => w.id === card.dataset.id);
    if (p) { openSheet(p); setRoute(`work/${p.id}`); }
  };
  projectsEl.addEventListener("click", (e) => openCard(e.target.closest(".project")));
  projectsEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCard(e.target.closest(".project")); }
  });
  const playModal = $("#play-modal");
  const PLAY_SECTIONS = [["video", "Video"], ["photo", "Photo"], ["breakdown", "Breakdown"]];
  const pm = { p: null, groups: [], tab: 0, idx: 0 };
  let playLastFocus = null;
  const kindOf = (m) => m.kind || (m.video ? "video" : "photo");
  const thumbOf = (m) => m.src || m.poster || "";
  const pmLive = playModal && $(".pm-live", playModal);

  const pmRender = (fresh) => {
    const group = pm.groups[pm.tab];
    const items = group ? group.items : [];
    const m = items[pm.idx];
    const stage = $(".pm-stage-media", pmLive);
    $$(".pm-tab", pmLive).forEach((t, i) => t.setAttribute("aria-selected", i === pm.tab));
    const active = $$(".pm-tab", pmLive)[pm.tab], bean = $(".pm-tab-bean", pmLive);
    if (active) { bean.style.width = `${active.offsetWidth}px`; bean.style.transform = `translateX(${active.offsetLeft}px)`; }
    $$("video", stage).forEach((v) => v.pause());
    const el = document.createElement("div");
    el.className = "pm-piece";
    el.innerHTML = !m ? "" : m.video
      ? `<video src="${esc(optOf(m.video))}" ${m.poster ? `poster="${esc(optOf(m.poster))}"` : ""} autoplay muted loop playsinline controls></video>`
      : `<img src="${esc(optOf(m.src))}" alt="${esc(pm.p.title)}" decoding="async">`;
    stage.querySelectorAll(".pm-piece").forEach((old) => { old.classList.add("is-leaving"); setTimeout(() => old.remove(), 450); });
    stage.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-in"));
    playModal.classList.toggle("is-photo", !!(m && !m.video));
    $(".pm-count", pmLive).textContent = items.length > 1 ? `${pm.idx + 1} / ${items.length}` : "";
    playModal.classList.toggle("is-single", pm.groups.reduce((n, g) => n + g.items.length, 0) < 2);
    if (fresh) {
      $(".pm-thumbs", pmLive).innerHTML = items.map((it, i) => `
        <button class="pm-thumb${it.video ? " is-video" : ""}" type="button" data-i="${i}" aria-label="${esc(group.label)} ${i + 1}">
          ${thumbOf(it) ? `<img src="${esc(optOf(thumbOf(it), "-sm"))}" alt="" loading="lazy" decoding="async">` : ""}
        </button>`).join("");
    }
    $$(".pm-thumb", pmLive).forEach((t, i) => t.classList.toggle("is-active", i === pm.idx));
    pmPreload();
  };
  const pmPreload = () => {
    const flat = pm.groups.flatMap((g) => g.items), cur = (pm.groups[pm.tab] || { items: [] }).items[pm.idx], k = flat.indexOf(cur);
    [flat[k + 1], flat[k - 1]].forEach((m) => { if (m && !m.video && m.src) { const im = new Image(); im.src = optOf(m.src); } });
  };
  const pmGo = (d) => {
    let tab = pm.tab, idx = pm.idx + d;
    if (idx >= pm.groups[tab].items.length) { tab = (tab + 1) % pm.groups.length; idx = 0; }
    else if (idx < 0) { tab = (tab - 1 + pm.groups.length) % pm.groups.length; idx = pm.groups[tab].items.length - 1; }
    const changedTab = tab !== pm.tab;
    pm.tab = tab; pm.idx = idx;
    pmRender(changedTab);
  };
  const pmTab = (t) => { pm.tab = t; pm.idx = 0; pmRender(true); };

  const loadPlay = (i) => {
    const list = window.PLAY || [];
    const p = list[i];
    if (!p) return false;
    pm.i = i;
    const media = p.media && p.media.length ? p.media : p.image ? [{ src: p.image }] : [];
    pm.p = p;
    pm.groups = PLAY_SECTIONS
      .map(([k, label]) => ({ label, items: media.filter((m) => kindOf(m) === k) }))
      .filter((g) => g.items.length);
    pm.tab = 0; pm.idx = 0;
    $("#play-modal-title").textContent = p.title;
    $(".pm-note", pmLive).textContent = p.note || "";
    $(".pm-tools", pmLive).innerHTML = toolsHTML(p.tools);
    $(".pm-tabs", pmLive).innerHTML = `<span class="pm-tab-bean" aria-hidden="true"></span>` + pm.groups.map((g, i) =>
      `<button class="pm-tab" type="button" role="tab" data-t="${i}">${esc(g.label)}<small>${g.items.length}</small></button>`).join("");
    playModal.classList.toggle("is-one-tab", pm.groups.length < 2);
    return true;
  };
  let playCloseT = 0;
  const openPlay = (card) => {
    if (!card || !playModal || !loadPlay(+card.dataset.index)) return;
    clearTimeout(playCloseT);
    if (window.stopPlayPreviews) window.stopPlayPreviews();
    if (playModal.open) playModal.close();
    $(".pm-stage-media", pmLive).innerHTML = "";
    playLastFocus = document.activeElement;
    playModal.classList.remove("is-closing", "has-zoom");
    playModal.showModal();
    document.documentElement.style.overflow = "hidden";
    pmRender(true);
    requestAnimationFrame(() => requestAnimationFrame(() => playModal.classList.add("is-open")));
    setRoute(`play/${playSlug(pm.p)}`);
  };
  const closePlay = () => {
    if (!playModal.open || playModal.classList.contains("is-closing")) return;
    $$("video", playModal).forEach((v) => v.pause());
    playModal.classList.add("is-closing");
    playModal.classList.remove("is-open");
    setRoute("");
    playCloseT = setTimeout(() => {
      playModal.close();
      $(".pm-stage-media", pmLive).innerHTML = "";
      playModal.classList.remove("is-closing", "has-zoom");
      if (sheet.open) return;
      document.documentElement.style.overflow = "";
      if (playLastFocus) playLastFocus.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 380);
  };
  if (playModal) {
    const zoom = $(".pm-zoom", playModal);
    playModal.addEventListener("click", (e) => {
      if (e.target === playModal) return closePlay();
      if (e.target.closest(".pm-close")) return closePlay();
      const tab = e.target.closest(".pm-tab");
      if (tab) return pmTab(+tab.dataset.t);
      const th = e.target.closest(".pm-thumb");
      if (th) { pm.idx = +th.dataset.i; return pmRender(false); }
      if (e.target.closest(".pm-prev")) return pmGo(-1);
      if (e.target.closest(".pm-next")) return pmGo(1);
      const img = e.target.closest(".pm-piece img");
      if (img) { $("img", zoom).src = img.src; playModal.classList.add("has-zoom"); }
    });
    zoom.addEventListener("click", (e) => { e.stopPropagation(); playModal.classList.remove("has-zoom"); });
    playModal.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); pmGo(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); pmGo(-1); }
    });
    playModal.addEventListener("cancel", (e) => {
      e.preventDefault();
      if (playModal.classList.contains("has-zoom")) playModal.classList.remove("has-zoom"); else closePlay();
    });
    addEventListener("resize", () => { if (playModal.open) pmRender(false); });

  }
  const playRowEl = $("#play-row");
  if (playRowEl) {
    playRowEl.addEventListener("click", (e) => openPlay(e.target.closest(".play-card")));
    playRowEl.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.closest(".play-card")) { e.preventDefault(); openPlay(e.target.closest(".play-card")); }
    });
    let drag = null, dragged = false, glideRaf = 0;
    const snapPoints = () => {
      const pad = parseFloat(getComputedStyle(playRowEl).paddingLeft) || 0, rl = playRowEl.getBoundingClientRect().left;
      const max = playRowEl.scrollWidth - playRowEl.clientWidth;
      return $$(".play-card", playRowEl).map((c) => Math.min(max, Math.max(0, c.getBoundingClientRect().left - rl + playRowEl.scrollLeft - pad)));
    };
    const glideRow = (to) => {
      cancelAnimationFrame(glideRaf);
      const from = playRowEl.scrollLeft, t0 = performance.now(), dur = reduceMotion ? 0 : 520;
      const step = (t) => {
        const k = dur ? Math.min(1, (t - t0) / dur) : 1;
        playRowEl.scrollLeft = from + (to - from) * (1 - Math.pow(1 - k, 3));
        if (k < 1) glideRaf = requestAnimationFrame(step); else playRowEl.classList.remove("is-dragging");
      };
      glideRaf = requestAnimationFrame(step);
    };
    playRowEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(glideRaf);
      drag = { x: e.clientX, sl: playRowEl.scrollLeft, lx: e.clientX, lt: performance.now(), v: 0 };
      dragged = false;
    });
    addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!dragged && Math.abs(dx) > 6) { dragged = true; playRowEl.classList.add("is-dragging"); }
      if (!dragged) return;
      const now = performance.now(), dt = Math.max(1, now - drag.lt);
      drag.v = drag.v * 0.6 + ((e.clientX - drag.lx) / dt) * 0.4;
      drag.lx = e.clientX; drag.lt = now;
      playRowEl.scrollLeft = drag.sl - dx;
    });
    const endDrag = () => {
      if (!drag) return;
      const v = performance.now() - drag.lt > 80 ? 0 : drag.v;
      drag = null;
      if (!dragged) return;
      const aim = playRowEl.scrollLeft - v * 260;
      const pts = snapPoints();
      glideRow(pts.reduce((best, p) => (Math.abs(p - aim) < Math.abs(best - aim) ? p : best), pts[0] || 0));
    };
    addEventListener("pointerup", endDrag);
    addEventListener("pointercancel", endDrag);
    playRowEl.addEventListener("click", (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
    playRowEl.addEventListener("dragstart", (e) => e.preventDefault());
  }
  $(".sheet-close", sheet).addEventListener("click", closeSheet);
  const lightbox = document.createElement("div");
  lightbox.className = "lightbox";
  lightbox.innerHTML = `<img alt=""><video muted loop playsinline disablepictureinpicture controlslist="nodownload nofullscreen noremoteplayback" hidden></video><p></p>`;
  sheet.addEventListener("contextmenu", (e) => { if (e.target.closest(".reel-item, .lightbox video, .cs-media video")) e.preventDefault(); });
  lightbox.querySelector("video").addEventListener("pause", (e) => { if (lightbox.classList.contains("is-open")) e.target.play().catch(() => {}); });
  sheet.appendChild(lightbox);
  const closeLightbox = () => {
    lightbox.classList.remove("is-open");
    const lv = $("video", lightbox);
    lv.pause(); lv.removeAttribute("src"); lv.load(); lv.hidden = true;
    $("img", lightbox).hidden = false;
    sheetBody.querySelectorAll(".reel").forEach(reelPlay);
  };
  const hydrate = (items, k) => [k, (k + 1) % items.length].forEach((n) => items[n] && items[n].querySelectorAll("img[data-src]").forEach((im) => { im.src = im.dataset.src; im.removeAttribute("data-src"); }));
  const msetGo = (box, k) => {
    const tabs = [...box.querySelectorAll(".mset-tab")];
    k = (k + tabs.length) % tabs.length;
    hydrate(box.querySelectorAll(".mset"), k);
    box.querySelectorAll(".mset").forEach((m, n) => m.classList.toggle("is-on", n === k));
    fitKv();
    tabs.forEach((t, n) => { t.setAttribute("aria-selected", n === k ? "true" : "false"); t.tabIndex = n === k ? 0 : -1; });
    box.querySelectorAll(".mset").forEach((m, n) => {
      m.classList.toggle("is-on", n === k);
      if (n === k) m.removeAttribute("aria-hidden"); else m.setAttribute("aria-hidden", "true");
    });
    box.querySelector(".mset-count").textContent = `${k + 1} / ${tabs.length}`;
    const strip = box.querySelector(".reel-thumbs");
    if (strip) strip.scrollTo({ left: tabs[k].offsetLeft - (strip.clientWidth - tabs[k].offsetWidth) / 2, behavior: "smooth" });
    return tabs[k];
  };
  sheetBody.addEventListener("click", (e) => {
    const t = e.target.closest(".mset-tab");
    if (t) msetGo(t.closest(".msets"), +t.dataset.k);
    const a = e.target.closest(".mset-prev, .mset-next");
    if (a) {
      const box = a.closest(".msets");
      msetGo(box, +box.querySelector('.mset-tab[aria-selected="true"]').dataset.k + (a.classList.contains("mset-next") ? 1 : -1));
    }
  });
  sheetBody.addEventListener("keydown", (e) => {
    const t = e.target.closest(".mset-tab");
    if (!t || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault();
    msetGo(t.closest(".msets"), +t.dataset.k + (e.key === "ArrowRight" ? 1 : -1)).focus();
  });
  const reelPlay = (box) => {
    box.querySelectorAll(".reel-item video").forEach((v) => {
      const on = v.closest(".reel-item").classList.contains("is-on") && box.classList.contains("is-seen");
      if (on) {
        if (!v.getAttribute("src")) v.src = v.dataset.src;
        const pr = v.play();
        if (pr) pr.catch(() => {});
      } else if (!v.paused) v.pause();
    });
  };
  const reelGo = (box, k) => {
    const thumbs = [...box.querySelectorAll(".reel-thumb")];
    k = (k + thumbs.length) % thumbs.length;
    hydrate(box.querySelectorAll(".reel-item"), k);
    thumbs.forEach((t, n) => { t.setAttribute("aria-selected", n === k ? "true" : "false"); t.tabIndex = n === k ? 0 : -1; });
    box.querySelectorAll(".reel-item").forEach((m, n) => {
      m.classList.toggle("is-on", n === k);
      if (n === k) m.removeAttribute("aria-hidden"); else m.setAttribute("aria-hidden", "true");
    });
    box.querySelector(".mset-count").textContent = `${k + 1} / ${thumbs.length}`;
    const strip = box.querySelector(".reel-thumbs");
    const t = thumbs[k];
    strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: "smooth" });
    reelPlay(box);
    return t;
  };
  const reelCur = (box) => +box.querySelector('.reel-thumb[aria-selected="true"]').dataset.k;
  const reelIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    e.target.classList.toggle("is-seen", e.isIntersecting);
    reelPlay(e.target);
    if (e.isIntersecting) hydrate(e.target.querySelectorAll(".reel-item"), reelCur(e.target));
  }), { threshold: 0.35 }) : null;
  const clipIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.getAttribute("src")) v.src = v.dataset.src; const pr = v.play(); if (pr) pr.catch(() => {}); }
    else if (!v.paused) v.pause();
  }), { threshold: 0.25 }) : null;
  const msetIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    msetIO.unobserve(e.target);
    hydrate(e.target.querySelectorAll(".mset"), 0);
    fitKv();
  }), { rootMargin: "200px" }) : null;
  new MutationObserver(() => {
    sheetBody.querySelectorAll(".reel:not([data-io])").forEach((r) => {
      r.dataset.io = "1";
      if (reelIO) reelIO.observe(r); else { r.classList.add("is-seen"); reelPlay(r); }
    });
    if (msetIO) sheetBody.querySelectorAll(".msets:not([data-io])").forEach((m) => { m.dataset.io = "1"; msetIO.observe(m); });
    if (clipIO) sheetBody.querySelectorAll(".cs-media video:not([data-io])").forEach((v) => { v.dataset.io = "1"; clipIO.observe(v); });
  }).observe(sheetBody, { childList: true });
  sheetBody.addEventListener("click", (e) => {
    const t = e.target.closest(".reel .reel-thumb");
    if (t) return void reelGo(t.closest(".reel"), +t.dataset.k);
    const a = e.target.closest(".reel-prev, .reel-next");
    if (a) { const box = a.closest(".reel"); return void reelGo(box, reelCur(box) + (a.classList.contains("reel-next") ? 1 : -1)); }
    const it = e.target.closest(".reel-item.is-on");
    if (!it) return;
    const v = $("video", it), im = $("img", it);
    const lv = $("video", lightbox), li = $("img", lightbox);
    if (v) {
      v.pause();
      li.hidden = true; lv.hidden = false;
      lv.src = v.dataset.src; lv.poster = v.poster;
      const pr = lv.play();
      if (pr) pr.catch(() => {});
    } else {
      lv.hidden = true; li.hidden = false;
      li.src = im.currentSrc || im.src;
    }
    $("p", lightbox).textContent = "";
    lightbox.classList.add("is-open");
  });
  sheetBody.addEventListener("keydown", (e) => {
    const t = e.target.closest(".reel .reel-thumb");
    if (!t || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault();
    reelGo(t.closest(".reel"), +t.dataset.k + (e.key === "ArrowRight" ? 1 : -1)).focus();
  });
  let msetX = null;
  sheetBody.addEventListener("touchstart", (e) => { msetX = e.target.closest(".mset-stage, .reel-stage") ? e.touches[0].clientX : null; }, { passive: true });
  sheetBody.addEventListener("touchend", (e) => {
    if (msetX === null) return;
    const dx = e.changedTouches[0].clientX - msetX;
    msetX = null;
    if (Math.abs(dx) < 50) return;
    const reel = e.target.closest(".reel");
    if (reel) return void reelGo(reel, reelCur(reel) + (dx < 0 ? 1 : -1));
    const box = e.target.closest(".msets");
    const cur = +box.querySelector('.mset-tab[aria-selected="true"]').dataset.k;
    msetGo(box, cur + (dx < 0 ? 1 : -1));
  });
  sheetBody.addEventListener("click", (e) => {
    const f = e.target.closest(".fmt");
    if (!f || f.closest('.mset[aria-hidden="true"]')) return;
    $("video", lightbox).hidden = true; $("img", lightbox).hidden = false;
    $("img", lightbox).src = f.dataset.src;
    $("p", lightbox).textContent = f.dataset.label;
    lightbox.classList.add("is-open");
  });
  lightbox.addEventListener("click", (e) => { if (e.target.tagName !== "VIDEO") closeLightbox(); });
  sheet.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (lightbox.classList.contains("is-open")) closeLightbox(); else closeSheet();
  });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });

  const SMOOTH_EASE = 0.1;
  const smoother = (box) => {
    const get = () => (box ? box.scrollTop : scrollY);
    const max = () => (box ? box.scrollHeight - box.clientHeight : document.documentElement.scrollHeight - innerHeight);
    const set = (y) => (box ? (box.scrollTop = y) : scrollTo(0, y));
    let target = get(), cur = target, running = false, last = 0, glide = null;
    const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      if (glide) {
        const k = Math.min(1, (t - glide.start) / glide.dur);
        cur = target = glide.from + (glide.to - glide.from) * easeInOut(k);
        if (k === 1) glide = null;
      } else {
        cur += (target - cur) * (1 - Math.pow(1 - SMOOTH_EASE, dt * 60));
        if (Math.abs(target - cur) < 0.5) cur = target;
      }
      set(cur);
      if (glide || cur !== target) requestAnimationFrame(tick); else running = false;
    };
    const start = () => {
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    };
    const to = (y) => {
      glide = null;
      if (!running) cur = get();
      target = Math.min(Math.max(y, 0), max());
      start();
    };
    const glideTo = (y) => {
      const from = get(), dest = Math.min(Math.max(y, 0), max());
      glide = { from, to: dest, start: performance.now(), dur: Math.min(1400, Math.max(700, Math.abs(dest - from) * 0.45)) };
      cur = from;
      start();
    };
    (box || window).addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (!box && (sheet.open || (playModal && playModal.open))) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
      to((running ? target : get()) + d);
    }, { passive: false });
    (box || window).addEventListener("scroll", () => { if (!running) target = cur = get(); }, { passive: true });
    const reset = () => { glide = null; target = cur = get(); };
    return { to, glideTo, reset };
  };

  if (!reduceMotion) {
    const page = smoother(null);
    sheetSmooth = smoother($(".sheet-inner", sheet));
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      const el = a && a.getAttribute("href").length > 1 && document.querySelector(a.getAttribute("href"));
      if (!el || sheet.open) return;
      e.preventDefault();
      if (el.id === "contact") { page.glideTo(Infinity); return; }
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      page.glideTo(el.getBoundingClientRect().top + scrollY - margin);
    });
  }

  const openRoute = () => {
    const m = /^#(work|play)\/([\w-]+)$/.exec(location.hash);
    if (!m) return;
    if (m[1] === "play" && sheet.open) closeSheet();
    if (m[1] === "work" && playModal && playModal.open) closePlay();
    const section = $(m[1] === "work" ? "#work" : "#play");
    if (section) scrollTo(0, section.getBoundingClientRect().top + scrollY - 80);
    if (m[1] === "work") {
      const card = $(`.project[data-id="${m[2]}"]`);
      if (card) openCard(card); else { setRoute(""); if (sheet.open) closeSheet(); }
    } else {
      const k = (window.PLAY || []).findIndex((p) => playSlug(p) === m[2]);
      const card = k >= 0 && $(`.play-card[data-index="${k}"]`);
      if (card) openPlay(card); else { setRoute(""); if (playModal && playModal.open) closePlay(); }
    }
  };
  addEventListener("hashchange", openRoute);
  if (location.hash.length > 1) setTimeout(openRoute, 250);

  const FADE_IMGS = ".play-art img, .fmt img, .jgallery img, .pm-piece img, .cs-media img";
  const markLoaded = (e) => { const t = e.target; if (t.tagName === "IMG" && t.matches(FADE_IMGS)) t.classList.add("is-loaded"); };
  document.addEventListener("load", markLoaded, true);
  document.addEventListener("error", markLoaded, true);
  const markDone = () => $$(FADE_IMGS).forEach((i) => { if (i.complete) i.classList.add("is-loaded"); });
  markDone();
  new MutationObserver(markDone).observe(document.body, { childList: true, subtree: true });

  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const copyBtn = $("#copy");
  const colours = ["#FA9819", "#F7C35A", "#C6EBF7", "#FFFFFF", "#E0611A"];

  const confetti = (x, y) => {
    if (reduceMotion) return;
    for (let i = 0; i < 22; i++) {
      const bit = document.createElement("span");
      const size = 8 + Math.random() * 10;
      const shape = i % 3;
      Object.assign(bit.style, {
        width: `${shape === 1 ? size * 2 : size}px`,
        height: `${size}px`,
        background: colours[i % colours.length],
        borderRadius: shape === 2 ? "30%" : "999px",
      });
      bit.className = "confetti";
      document.body.appendChild(bit);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
      const dist = 90 + Math.random() * 140;
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
      const rot = (Math.random() - 0.5) * 720;
      bit.animate([
        { transform: `translate(${x}px, ${y}px) rotate(0) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + dx}px, ${y + dy}px) rotate(${rot / 2}deg) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${x + dx * 1.2}px, ${y + dy + 160}px) rotate(${rot}deg) scale(.8)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = () => bit.remove();
    }
  };

  if (copyBtn) {
    let timer;
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        location.href = `mailto:${email}`;
        return;
      }
      const r = copyBtn.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2);
      copyBtn.classList.add("is-copied");
      clearTimeout(timer);
      timer = setTimeout(() => copyBtn.classList.remove("is-copied"), 1800);
    });
  }
})();
