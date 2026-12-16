/* =========================================================
   Zero Creation — guided scroll site
   - A teal "guide" cursor tours the page: it draws the teal
     underlines and the words go bold after it.
   - Page 8 (Who's on the table): a stage spotlight beams from
     the top centre to the visitor's cursor; hover a person to
     swap their cartoon for the real photo and read their bio.
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const linear = t => t;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // phones and tablets: lighter versions of the heavy effects so scrolling stays smooth
  const LITE = matchMedia("(hover: none), (max-width: 860px)");


  /* VH: how tall a page is, in px. It is 100vh, which on a phone is the screen with the browser's bars folded
     away, and it does NOT change as those bars come and go while you scroll (innerHeight does). Pages are a fixed
     height so that nothing moves when the bars do: when they were as tall as the visible part, every show or hide
     of Safari's bar resized every page, moved every snap point and step boundary, and the page re-laid itself out
     mid-scroll (people on the team page swapping back and forth, films on the client pages loading over again). */
  const vhProbe = document.createElement("div");
  vhProbe.style.cssText = "position:fixed;left:0;top:0;width:0;height:100vh;visibility:hidden;pointer-events:none";
  document.body.append(vhProbe);
  let VH = vhProbe.offsetHeight || innerHeight;
  /* onResize: run when the window really changes size. On a touch screen a change in height alone is the
     browser's bars or the keyboard, and is left alone. */
  const TOUCH = matchMedia("(hover: none)");
  const resizeFns = [];
  const onResize = (fn) => { resizeFns.push(fn); };
  let sizedW = innerWidth;
  addEventListener("resize", () => {
    if (TOUCH.matches && innerWidth === sizedW) return;
    sizedW = innerWidth; VH = vhProbe.offsetHeight || innerHeight;
    resizeFns.forEach((fn) => fn());
  });

  let bootAt = performance.now();   // when the first page starts coming in
  const sections = $$("main > section");
  const navLinks = $$(".nav a[data-group]");
  const topbar = $("#topbar");

  /* With a mouse, the lens cap from the logo is the cursor: it sits right on the pointer,
     rolls as you move it sideways (like a cap rolling on its rim), grows over anything you
     can click and sinks a little while you press. Text fields keep the usual text cursor. */
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  if (finePointer.matches) {
    const cap = document.createElement("i");
    cap.className = "cap-cursor"; cap.setAttribute("aria-hidden", "true");
    document.body.append(cap);
    document.documentElement.classList.add("cap-on");
    const R = 17;                                   // its radius, for the roll
    let x = -100, y = -100, lastX = null, turn = 0, raf = 0;
    const put = () => { raf = 0; cap.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${turn.toFixed(1)}deg)`; };
    const CLICKABLE = "a, button, [role=button], summary, label, .node, .person, .np-clip, .theme-pick button";
    /* Over a tab in the bar the cap lets go of the pointer and turns into that tab's underline,
       held under it like a magnet (the way a pointer snaps onto a button on a Mac or an iPad):
       it leans a little after the pointer as it moves over the tab, the tab leans with it, and it
       gives as you press. Off the tab it shrinks back into the cap, under the pointer. */
    const TABS = ".nav > a, .nav-drop > a";
    const bar = document.createElement("i");
    bar.className = "cap-bar"; bar.setAttribute("aria-hidden", "true");
    document.body.append(bar);
    let tab = null, base = null, pressed = false, braf = 0;
    const B = { x: 0, y: 0, w: 0, h: 0, o: 0 };
    function toTab(el) {
      if (el && getComputedStyle($("#menuBtn")).display !== "none") el = null;   // the folded phone menu has no bar to snap to
      if (el === tab) { if (tab) barGo(); return; }
      if (tab) tab.style.translate = "";
      if (el && !tab && B.o < .05) Object.assign(B, { x, y, w: 22, h: 22, o: 1 });   // it starts as the cap, where the pointer is
      tab = el; base = el && el.getBoundingClientRect();
      cap.classList.toggle("snapped", !!el);
      barGo();
    }
    function barGo() { if (!braf) braf = requestAnimationFrame(barStep); }
    function barStep() {
      braf = 0;
      let T;
      if (tab) {
        const cx = base.left + base.width / 2, cy = base.top + base.height / 2, dx = x - cx, dy = y - cy;
        tab.style.translate = `${(dx * .07).toFixed(2)}px ${(dy * .12).toFixed(2)}px`;
        T = { x: cx + dx * .12, y: base.bottom - 1 + dy * .08, w: base.width + 8 - (pressed ? 10 : 0), h: pressed ? 5 : 3, o: 1 };
      } else T = { x, y, w: 22, h: 22, o: 0 };
      let still = true;
      for (const k in T) { const d = T[k] - B[k]; B[k] += d * (k === "o" ? .35 : .3); if (Math.abs(d) > .05) still = false; }
      bar.style.width = `${B.w.toFixed(2)}px`; bar.style.height = `${B.h.toFixed(2)}px`;
      bar.style.transform = `translate3d(${(B.x - B.w / 2).toFixed(2)}px, ${(B.y - B.h / 2).toFixed(2)}px, 0)`;
      bar.style.opacity = B.o.toFixed(3);
      if (!still) barGo();
    }
    const TEXT = "input, textarea, select, [contenteditable]";
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      if (lastX != null) turn += (x - lastX) / R * 180 / Math.PI;
      lastX = x;
      const t = e.target instanceof Element ? e.target : null;
      toTab(t?.closest(TABS));
      cap.classList.toggle("over", !!t?.closest(CLICKABLE));
      cap.classList.toggle("text", !!t?.closest(TEXT));
      cap.classList.add("on");
      if (!raf) raf = requestAnimationFrame(put);
    }, { passive: true });
    addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") { cap.classList.add("down"); pressed = true; barGo(); } });
    addEventListener("pointerup", () => { cap.classList.remove("down"); pressed = false; barGo(); });
    document.documentElement.addEventListener("mouseleave", () => { cap.classList.remove("on"); lastX = null; toTab(null); });
    // a dialog sits in its own top layer: the cap goes in with it while it's open
    const keepOnTop = () => { const d = $("dialog[open]"); (d || document.body).append(cap); };
    $$("dialog").forEach((d) => {
      new MutationObserver(keepOnTop).observe(d, { attributes: true, attributeFilter: ["open"] });
      d.addEventListener("close", keepOnTop);
    });
  }

  /* tablets and phones: the nav folds into a menu under the bar */
  const menuBtn = $("#menuBtn");
  function setMenu(open) {
    topbar.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Menu");
  }
  menuBtn.addEventListener("click", () => setMenu(!topbar.classList.contains("menu-open")));
  $(".nav").addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------------------------------------------------------
     Stacked pages: every page is sticky, so the next one slides
     up over it; the covered page shrinks back and darkens.
     NAT keeps each page's natural (unstuck) place in the document.
     --------------------------------------------------------- */
  const main = $("#main");
  const NAT = new Map();
  /* A covered page shrinks and darkens by how far the next one has come up. Where the browser can tie an
     animation to the scroll itself, it does that (style.css, section.sd): the page then moves on the very frame
     the scroll does, on a phone too, where a script only hears about a scroll a frame or two late. Elsewhere
     updateStack sets it by hand, as before. */
  const SDA = !!window.CSS && CSS.supports("animation-timeline: scroll()") && CSS.supports("animation-range: 0px 1px") && !/[?&]nosd\b/.test(location.search);   // ?nosd: by hand, to compare
  let mainTop = 0, mainH = 0, stackCur = null;
  function layoutStack() {
    mainTop = main.getBoundingClientRect().top + scrollY;
    let y = 0;
    for (const s of sections) {
      const h = s.offsetHeight, stick = Math.min(0, VH - h);
      s.style.setProperty("--stick", stick + "px");
      NAT.set(s, { top: mainTop + y, rel: y, h, stick });
      y += h;
      // where on the scroll the next page comes up over this one, for the browser to shrink it by (see SDA)
      if (SDA) {
        const c1 = Math.round(mainTop + y);
        s.style.setProperty("--c0", c1 - VH + "px"); s.style.setProperty("--c1", c1 + "px");
        s.style.setProperty("--oy", (VH / 2 - stick).toFixed(1) + "px");
        // and where this page itself comes up (the team's picture is held still over that stretch on a phone)
        const a1 = Math.round(mainTop + y - h);
        s.style.setProperty("--a0", a1 - VH + "px"); s.style.setProperty("--a1", a1 + "px");
      }
    }
    mainH = y;
    // scroll-snap points live outside the sticky pages, at their natural tops.
    // Work them all out first, then move the marks that are already there (adding or dropping only at the end):
    // Safari holds on to the mark the page is resting on, and when the marks were thrown away and made again
    // (as fonts and pictures came in while the page loaded) it would land on some other one, pages down.
    const tops = [];
    for (const s of sections) {
      const n = NAT.get(s);
      if (s.id === "work") $$(".work-anchor", s).forEach((a) => tops.push(n.rel + a.offsetTop));
      else if (s.classList.contains("steps") || s.classList.contains("beats")) for (let y = 0; y < n.h - VH / 2; y += VH) tops.push(n.rel + y);
      else tops.push(n.rel);
    }
    const marks = $$(":scope > .snap-mark", main);
    tops.forEach((top, k) => {
      let m = marks[k];
      if (!m) { m = document.createElement("span"); m.className = "snap-mark"; m.setAttribute("aria-hidden", "true"); }
      const v = top + "px";
      if (m.style.top !== v) m.style.top = v;
      if (!marks[k]) main.appendChild(m);
    });
    marks.slice(tops.length).forEach((m) => m.remove());
    updateStack();
  }
  /** where a page's top is on screen right now (ignoring the shrink) */
  function viewTop(s) {
    const n = NAT.get(s);
    if (!n) return s.getBoundingClientRect().top;
    return Math.min(Math.max(n.top - scrollY, n.stick), mainTop + mainH - scrollY - n.h);
  }
  /** how far a stuck page has been carried away from its natural place */
  function drift(s) { const n = s && NAT.get(s); return n ? viewTop(s) - (n.top - scrollY) : 0; }
  const shades = new Map();
  // phones: the team page doesn't slide up over Other Work. The moment you scroll on,
  // its picture is held in place over Other Work and the clippings start falling
  // from the sky (see paperSync), while the scroll itself finishes underneath.
  const teamSec = $("#team"), teamPinEl = $("#teamPin");
  if (teamSec && !reduced) teamSec.classList.add("await-head");   // SMALL TE4M. comes in when the page is reached
  var teamFromAbove = true;   // set once the team page is wholly below the screen, cleared once it has arrived
  var teamLanding = false;    // on its way up from Other Work: held in place
  function updateStack() {
    const H = VH;
    if (teamSec) {
      const t = viewTop(teamSec);
      if (t >= H - 1) teamFromAbove = true; else if (t <= .5) teamFromAbove = false;
      const coming = teamSec.classList.contains("steps") && teamFromAbove && t > .5;
      teamLanding = coming && t < H - 1.5;
      teamSec.classList.toggle("arriving", coming && !teamLanding);
      teamSec.classList.toggle("landing", teamLanding);
      teamSec.classList.toggle("held", teamLanding && SDA);   // the browser holds it (style.css); by hand where it can't
      teamPinEl.style.transform = teamLanding && !SDA ? `translateY(${(-t).toFixed(1)}px)` : "";
      paperSync();
    }
    sections.forEach((s, i) => {
      const next = sections[i + 1];
      const p = next && !next.classList.contains("arriving") && !next.classList.contains("landing") ? clamp((H - viewTop(next)) / H, 0, 1) : 0;
      // the browser does the shrinking itself where it can; not for the page under the team on a phone while
      // the team is landing on it (it stays as it is then, and only shrinks on the way back)
      const sd = SDA && !!next && !next.classList.contains("arriving") && !next.classList.contains("landing");
      let swap = false;   // changing hands: whoever has it now is set right, even if the page hasn't moved
      if (sd !== !!s._sd) {
        s._sd = sd; s.classList.toggle("sd", sd); swap = true;
        if (sd) { s.style.transform = ""; s.style.transformOrigin = ""; const sh = shades.get(s); if (sh) sh.style.opacity = ""; }
      }
      if (p !== s._cover || swap) {
        // as the next page starts up over "remembered", the word stays on the eye
        if (s.id === "about" && p > .02 && p < .5 && (s._cover || 0) <= .02) afterimage();
        const hid = p >= 1 !== (s._cover || 0) >= 1;
        s._cover = p;
        if (hid) { $$("video", s).forEach(syncVideo); if (s.id === "about") filmsSync(); }   // wholly under the next page: its videos and its film stop (and start again when it shows)
        let sh = shades.get(s);
        if (!sh) { sh = document.createElement("i"); sh.className = "page-shade"; sh.setAttribute("aria-hidden", "true"); s.appendChild(sh); shades.set(s, sh); }
        if (sd) return;
        sh.style.opacity = (p * .62).toFixed(3);
        if (p > 0) {
          s.style.transformOrigin = `50% ${(H / 2 - viewTop(s)).toFixed(1)}px`;
          s.style.transform = `scale(${(1 - .07 * p).toFixed(4)})`;
        } else { s.style.transform = ""; s.style.transformOrigin = ""; }
      }
    });
    /* A page two deep (the page over it is itself wholly covered) is put away: not drawn at all, so a phone isn't
       holding every page you have scrolled past in memory. The page right under the top one stays, ready to show
       the moment you scroll back. On phones its videos are let go of too, and picked up again when it returns. */
    sections.forEach((s, i) => {
      const away = !!sections[i + 1] && (sections[i + 1]._cover || 0) >= 1;
      if (away === !!s._away) return;
      s._away = away; s.classList.toggle("away", away);
      if (!LITE.matches) return;
      clearTimeout(s._awayT);
      // letting go of films is heavy work for a phone, and this is the moment the page over it has just arrived
      // (on the team page, with its clippings still falling): it waits until that is over
      if (away) s._awayT = setTimeout(() => {
        if (!s._away) return;
        for (const v of $$("video", s)) if (v.getAttribute("src")) { v.pause(); v.preload = "none"; v.removeAttribute("src"); v.load(); }
      }, 2000);
      else for (const v of $$("video", s)) if (v.dataset.film && !v.getAttribute("src")) { v.setAttribute("src", v.dataset.film); syncVideo(v); }
    });
  }

  /* ---------------------------------------------------------
     Guide cursor engine
     --------------------------------------------------------- */
  const guideEl = $("#guide");
  const guideTag = $("#guideTag");
  const G = { x: innerWidth * .78, y: innerHeight * .72 };
  const ABORT = Symbol("abort");
  let ctx = null;

  function place(x, y) {
    G.x = x; G.y = y;
    renderGuide();
  }
  // The guide is a screen cursor on its own layer, above everything. G is where it is on the
  // screen; nothing moves it while you scroll, so it can't lag behind a page or a phone and shake.
  // (on touch screens the guide is the lens cap, and it rolls as it goes sideways)
  const guideCap = $(".guide-cap", guideEl);
  let capX = null, capTurn = 0;
  function renderGuide() {
    if (guideEl.parentNode !== document.body) document.body.appendChild(guideEl);
    const t = `translate3d(${(G.x - 3).toFixed(1)}px, ${(G.y - 3).toFixed(1)}px, 0)`;
    if (guideEl.style.transform !== t) guideEl.style.transform = t;
    if (capX != null) capTurn += (G.x - capX) / 15 * 180 / Math.PI;
    capX = G.x;
    guideCap.style.setProperty("--turn", capTurn.toFixed(1) + "deg");
  }
  function showGuide(on) { guideEl.classList.toggle("on", on); }
  function setTag(text) {
    if (guideTag.textContent === text) return;
    guideTag.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }],
      { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
    guideTag.textContent = text;
  }
  function newCtx() { if (ctx) ctx.cancelled = true; ctx = { cancelled: false }; return ctx; }
  const nextFrame = () => new Promise(r => requestAnimationFrame(r));

  async function tween(c, dur, fn, ease = easeInOut) {
    const t0 = performance.now();
    for (;;) {
      await nextFrame();
      if (c.cancelled) throw ABORT;
      const p = Math.min(1, (performance.now() - t0) / dur);
      fn(ease(p), p);
      if (p >= 1) return;
    }
  }
  const wait = (c, ms) => tween(c, ms, () => {}, linear);

  /** where an element sits on the screen once its page has settled (top of the page at the top
      of the screen), even while the page is still sliding in; the work stage is its own page */
  function docRect(el) {
    const r = el.getBoundingClientRect(), stage = el.closest("#workStage, .spin-pin"), sec = el.closest("#main > section");
    const d = stage ? stage.getBoundingClientRect().top : sec ? viewTop(sec) : 0;
    return { left: r.left, top: r.top - d, right: r.right, bottom: r.bottom - d, width: r.width, height: r.height };
  }

  /** glide to (x,y). If the guide is off screen, it first enters from the nearest screen edge. */
  async function moveTo(c, x, y, dur) {
    if (G.y < -30) place(clamp(G.x, 40, innerWidth - 40), -30);
    else if (G.y > innerHeight + 30) place(clamp(G.x, 40, innerWidth - 40), innerHeight + 30);
    const x0 = G.x, y0 = G.y;
    const dist = Math.hypot(x - x0, y - y0);
    if (dist < 1) return;
    dur = dur ?? clamp(dist * .85, 420, 1100);
    const bow = Math.min(70, dist * .12);
    const nx = -(y - y0) / dist, ny = (x - x0) / dist;
    await tween(c, dur, (e) => {
      const arc = Math.sin(Math.PI * e) * bow;
      place(x0 + (x - x0) * e + nx * arc, y0 + (y - y0) * e + ny * arc);
    });
  }

  async function press(c) {
    guideEl.classList.add("press");
    await wait(c, 140);
    guideEl.classList.remove("press");
  }

  /* ---------------------------------------------------------
     Small helpers used by the section scripts
     --------------------------------------------------------- */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------------------------------------------------
     Cube roll: text rolls over like a lottery drum to its next value
     --------------------------------------------------------- */
  function settleRoll(el) {
    el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    while (el.children.length > 1) el.firstElementChild.remove();
    el.style.width = "";
  }
  function roll(el, html, dir = 1, delay = 0) {
    settleRoll(el);
    const old = el.lastElementChild;
    if (old && old.innerHTML === html) return;
    const face = document.createElement("span");
    face.className = "face";
    face.innerHTML = html;
    if (!old || !dir || reduced) { el.replaceChildren(face); return; }
    const inline = getComputedStyle(el).display === "inline-grid";
    const w0 = el.getBoundingClientRect().width;
    el.append(face);
    const h = Math.max(old.offsetHeight, face.offsetHeight);
    old.style.setProperty("--h", h + "px"); face.style.setProperty("--h", h + "px");
    const dur = 760;
    old.animate([{ transform: "rotateX(0deg)", opacity: 1 }, { transform: `rotateX(${dir * 90}deg)`, opacity: 0 }],
      { duration: dur * .8, delay, easing: "cubic-bezier(.55,0,.7,.4)", fill: "both" });
    const a = face.animate([{ transform: `rotateX(${-dir * 90}deg)`, opacity: 0 }, { transform: "rotateX(0deg)", opacity: 1 }],
      { duration: dur, delay: delay + dur * .12, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" });
    if (inline) {
      old.style.position = "absolute"; // let the box take the new word's width
      const w1 = face.getBoundingClientRect().width;
      el.animate([{ width: w0 + "px" }, { width: w1 + "px" }], { duration: dur, delay, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" });
    }
    a.finished.then(() => { if (old.isConnected) settleRoll(el); }).catch(() => {});
  }

  /* ---------------------------------------------------------
     Letter reels: every character is its own little lottery drum
     that spins through random letters before landing on the new one
     --------------------------------------------------------- */
  const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", az = AZ.toLowerCase(), DIG = "0123456789";
  const pick = (s) => s[Math.floor(Math.random() * s.length)];
  function randLike(ch) {
    if (isDigit(ch)) return pick(DIG);
    if (ch >= "a" && ch <= "z") return pick(az);
    return pick(AZ);
  }
  function htmlLines(html) {
    const t = document.createElement("textarea");
    return html.split(/<br\s*\/?>/i).map((s) => { t.innerHTML = s; return [...t.value]; });
  }
  function makeCh(c) {
    const s = document.createElement("span");
    s.className = "ch";
    const f = document.createElement("i");
    f.textContent = c;
    s.append(f);
    s._c = c;
    return s;
  }
  function stepFace(cell, c, dir, dur, last) {
    while (cell.children.length > 1) cell.firstElementChild.remove();
    const old = cell.firstElementChild;
    const f = document.createElement("i");
    f.textContent = c;
    cell.append(f);
    cell._c = c;
    old.animate([{ transform: "rotateX(0deg)", opacity: 1 }, { transform: `rotateX(${dir * 90}deg)`, opacity: 0 }],
      { duration: dur, easing: "ease-in", fill: "forwards" });
    return f.animate([{ transform: `rotateX(${-dir * 90}deg)`, opacity: 0 }, { transform: "rotateX(0deg)", opacity: 1 }],
      { duration: dur, easing: last ? "cubic-bezier(.2,.7,.2,1)" : "linear" }).finished
      .then(() => { if (old.isConnected) old.remove(); });
  }
  // a cell showing just its letter, still: whatever was spinning in it is gone
  function settleCell(cell, c) {
    cell.getAnimations({ subtree: true }).forEach((x) => x.cancel());
    const f = document.createElement("i");
    f.textContent = c;
    cell.replaceChildren(f);
    cell._c = c; cell._spin = false;
  }
  async function spinCell(cell, target, dir, delay, steps, token) {
    cell._spin = true;
    await sleep(delay);
    if (cell._tok !== token) return;
    const seq = [];
    if (target.trim()) for (let k = 0; k < steps; k++) seq.push(randLike(target));
    seq.push(target);
    try {
      for (let i = 0; i < seq.length; i++) {
        if (cell._tok !== token) return;
        const last = i === seq.length - 1;
        await stepFace(cell, seq[i], dir, last ? 260 : 55, last);
      }
    } catch (e) { /* cut short */ }
    // it always comes to rest on the right letter, however it was interrupted
    if (cell._tok === token) settleCell(cell, target);
  }
  // a line's character cells, in order (words are wrapped in .w so lines only break between words)
  const cellsOf = (ln) => [...ln.querySelectorAll(".ch")];
  function groupWords(ln, chars) {
    const out = []; let w = null;
    cellsOf(ln).forEach((c, i) => {
      if (!(chars[i] ?? " ").trim()) { w = null; out.push(c); return; }
      if (!w) { w = document.createElement("span"); w.className = "w"; out.push(w); }
      w.append(c);
    });
    ln.replaceChildren(...out);
  }
  /** phones: no lottery for the words. The old ones lift away and fade, the new ones come up after them, a line
      at a time down the page. (The numbers keep their flip: see flipTo.) A title keeps its underline, which glides
      to the new word's width; only its letters change. */
  function reelLite(el, html, dir, base) {
    const lines = htmlLines(html);
    const set = () => el.replaceChildren(...lines.map((chars) => {
      const ln = document.createElement("span"); ln.className = "ln"; ln.textContent = chars.join(""); return ln;
    }));
    el.removeAttribute("aria-label");
    if (!el._reel || !dir || reduced || el._lite !== true) {
      el._token = null; el.getAnimations().forEach((x) => x.cancel());
      set(); el._reel = true; el._lite = true; return;
    }
    const mid = !!el._token;                    // the last change is still on its way
    if (!mid && [...el.children].map((l) => l.textContent).join("\n") === lines.map((l) => l.join("")).join("\n")) return;   // the same words: they stay
    const token = {}; el._token = token;
    const title = el.classList.contains("u"), parts = () => (title ? [...el.children] : [el]), rise = dir * .45;
    const come = () => {
      if (el._token !== token) return;
      el.getAnimations().forEach((x) => x.cancel());
      set();
      parts().forEach((q, j) => q.animate([{ opacity: 0, transform: `translateY(${rise}em)` }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 460, delay: j * 60, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
      if (el.closest(".head")) fitHeads();
      // the underline may still be gliding: let it arrive, then hand it back to the word
      if (title) setTimeout(() => { if (el._token === token) underlineRest(el); }, 800);
      setTimeout(() => { if (el._token === token) el._token = null; }, title ? 820 : 560);
    };
    parts().forEach((q) => q.getAnimations().forEach((x) => x.cancel()));
    if (title) glideUnderline(el, lines);
    if (mid) { come(); return; }                // caught half way: straight to the new words
    Promise.all(parts().map((q) => q.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: `translateY(${-rise}em)` }],
      { duration: 180, delay: base * .3, easing: "ease-in", fill: "forwards" }).finished)).then(come).catch(() => {});
  }
  /** the underline under a title word slides from the old word's width to the new word's
      (the word itself is as wide as the longer of the two while its letters turn) */
  function glideUnderline(el, lines) {
    const fs = parseFloat(getComputedStyle(el).fontSize) || 1;
    const probe = el.cloneNode(false);
    probe.removeAttribute("data-k");
    probe.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;white-space:pre;--u:1";
    probe.textContent = lines.map((l) => l.join("")).join(" ");
    el.parentNode.append(probe);
    const to = probe.getBoundingClientRect().width / fs;
    probe.remove();
    // start from exactly where the line is now (it may still be on its way from the last change)
    const from = el.getBoundingClientRect().width ? underlineNow(el) / fs : to;
    const wb = Math.max(from, to, .01);
    el.style.setProperty("--uwt", "0s");
    el.style.setProperty("--uwb", `${wb.toFixed(4)}em`);
    el.style.setProperty("--us", (from / wb).toFixed(4));
    getComputedStyle(el, "::after").transform;
    el.style.removeProperty("--uwt");
    el.style.setProperty("--us", (to / wb).toFixed(4));
  }
  // how long the underline is drawn this moment, mid-glide included
  function underlineNow(el) {
    const cs = getComputedStyle(el, "::after"), w = parseFloat(cs.width) || 0;
    const m = cs.transform && cs.transform !== "none" ? new DOMMatrix(cs.transform).a : 1;
    return w * m / (parseFloat(getComputedStyle(el).getPropertyValue("--u")) || 1);
  }
  // the glide is over: the underline goes back to following the word's own width
  function underlineRest(el) {
    el.style.setProperty("--uwt", "0s");
    el.style.removeProperty("--uwb"); el.style.removeProperty("--us");
  }
  /** roll an element's text to `html` one character at a time (lines split on <br>) */
  function reel(el, html, dir = 1, base = 0, steps = 3) {
    // steps 0: no lottery for this one, its lines just change places (the long paragraphs: a drum for each of some
    // 200 letters held Safari up for most of a second on every change of client)
    if (LITE.matches || !steps) return reelLite(el, html, dir, base);
    if (el._lite) { el._lite = false; el._reel = false; }
    const lines = htmlLines(html);
    el.setAttribute("aria-label", lines.map((l) => l.join("")).join(" "));
    if (!el._reel || !dir || reduced) {
      el.replaceChildren(...lines.map((chars) => {
        const ln = document.createElement("span");
        ln.className = "ln"; ln.setAttribute("aria-hidden", "true");
        ln.append(...chars.map(makeCh));
        groupWords(ln, chars);
        return ln;
      }));
      el._reel = true;
      return;
    }
    const token = {}; el._token = token;
    if (el.classList.contains("u")) glideUnderline(el, lines);
    while (el.children.length < lines.length) {
      const ln = document.createElement("span"); ln.className = "ln"; ln.setAttribute("aria-hidden", "true"); el.append(ln);
    }
    let longest = 0;
    [...el.children].forEach((ln, j) => {
      const chars = lines[j] || [];
      while (cellsOf(ln).length < chars.length) ln.append(makeCh(" "));
      groupWords(ln, chars);
      cellsOf(ln).forEach((cell, i) => {
        const target = chars[i] ?? " ";
        cell._tok = token;   // any older spin in this cell stops here
        if (cell._c === target && !cell._spin && cell.children.length === 1) return;
        const d = base * .6 + Math.min(i * 11, 360) + j * 40 + Math.random() * 40;
        longest = Math.max(longest, d);
        spinCell(cell, target, dir, d, steps, token);
      });
    });
    // tidy up the blank cells / lines the old text left behind, and check every letter landed right
    setTimeout(() => {
      if (el._token !== token) return;
      [...el.children].forEach((ln, j) => {
        if (j >= lines.length) { ln.remove(); return; }
        const cells = cellsOf(ln);
        cells.slice(lines[j].length).forEach((c) => c.remove());
        cells.slice(0, lines[j].length).forEach((c, i) => { if (c._c !== lines[j][i] || c._spin || c.children.length !== 1) settleCell(c, lines[j][i]); });
        $$(".w:empty", ln).forEach((w) => w.remove());
        groupWords(ln, lines[j]);
      });
      if (el.classList.contains("u")) underlineRest(el);   // back to the word's own width
    }, longest + (steps + 1) * 90 + 500);
  }

  /* ---------------------------------------------------------
     Split-flap numbers (old flip-clock): digits flip through 0…n
     --------------------------------------------------------- */
  const isDigit = (ch) => ch >= "0" && ch <= "9";
  function makeCell(ch = " ") {
    const c = document.createElement("span");
    c.className = "fc";
    c.innerHTML = '<span class="h t"><i></i></span><span class="h b"><i></i></span>';
    c._ch = ch; c._busy = Promise.resolve();
    c.querySelectorAll("i").forEach((i) => (i.textContent = ch));
    c.classList.toggle("sp", ch === " "); c.classList.toggle("nar", ch === ".");
    return c;
  }
  function flipOnce(cell, next, dur) {
    const run = async () => {
      const [top, bot] = cell.children;
      cell.classList.toggle("sp", next === " "); cell.classList.toggle("nar", next === ".");
      const flapT = top.cloneNode(true); flapT.classList.add("flap");
      const flapB = bot.cloneNode(true); flapB.classList.add("flap");
      flapB.firstChild.textContent = next; flapB.style.transform = "rotateX(90deg)";
      top.firstChild.textContent = next;
      cell.append(flapT, flapB);
      await flapT.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-90deg)" }], { duration: dur / 2, easing: "ease-in" }).finished;
      flapT.remove();
      await flapB.animate([{ transform: "rotateX(90deg)" }, { transform: "rotateX(0deg)" }], { duration: dur / 2, easing: "ease-out" }).finished;
      bot.firstChild.textContent = next;
      flapB.remove();
      cell._ch = next;
    };
    cell._busy = cell._busy.then(run, run);
    return cell._busy;
  }
  async function flipCell(cell, to, delay, flipEl, token) {
    await sleep(delay);
    await cell._busy;
    const from = cell._ch;
    if (from === to || flipEl._token !== token) return;
    let seq = [to];
    if (isDigit(to)) {
      seq = [];
      let d = isDigit(from) ? (+from + 1) % 10 : 0;
      for (;;) { seq.push(String(d)); if (String(d) === to) break; d = (d + 1) % 10; }
    }
    const each = seq.length > 1 ? 95 : 280;
    for (const ch of seq) {
      if (flipEl._token !== token) return;
      await flipOnce(cell, ch, each);
    }
  }
  async function flipTo(flipEl, str, animate = true) {
    const token = {}; flipEl._token = token;
    const chars = [...str];
    while (flipEl.children.length < chars.length) flipEl.append(makeCell(" "));
    const cells = [...flipEl.children];
    if (!animate || reduced) {
      flipEl.replaceChildren(...chars.map((ch) => makeCell(ch)));
      return;
    }
    await Promise.all(cells.map((c, i) => flipCell(c, chars[i] ?? " ", i * 80, flipEl, token)));
    if (flipEl._token === token) cells.slice(chars.length).forEach((c) => c.remove());
  }

  /* ---------------------------------------------------------
     Our Work: one sticky stage, the clients roll through it
     --------------------------------------------------------- */
  const CLIENTS = [
    { name: "zeekr", dark: true, l1: "ZEEKR", l2: "MALAYSIA",
      kicker: "Monthly social content retainer",
      brief: "Launch content for the brand's entry into Malaysia,<br>building awareness around its luxury positioning",
      did: "We run three platforms for Zeekr Malaysia:<br>Meta, TikTok and LinkedIn,<br>each with its own strategy",
      stats: [["20", "Videos a month"], ["3 YEARS", "Retainer contract"], ["1.3M", "Views to date"]],
      logo: { src: "media/client/zeekr.png", ar: 4.04, mono: true, alt: "Zeekr" },
      vids: ["zeekr-meta", "zeekr-tiktok", "zeekr-linkedin"] },
    { name: "kinzo", dark: false, l1: "KINZO", l2: "LAND",
      kicker: "Short-form video ads",
      brief: "Monthly social videos made to run as ads",
      did: "We shot buzz reels that show off the park's<br>facilities and its safety standards",
      stats: [["10", "Videos"], ["327%", "Sales conversion"], ["200K+", "Views to date"]],
      logo: { src: "media/client/kinzo.webp", ar: 1.835, alt: "Kinzo Land" },
      vids: ["kinzo-1", "kinzo-2", "kinzo-3"] },
    { name: "fit", dark: true, l1: "FIT", l2: "METRICS",
      kicker: "Instagram content",
      brief: "Tell more people there's a fitness centre built<br>for senior citizens who want to challenge themselves",
      did: "With our partner, we built an emotion-led strategy<br>around a series of interviews with real members",
      stats: [["6 MONTHS", "Retainer contract"], ["50K+", "Views to date"]],
      logo: { src: "media/client/fit.png", ar: 1.818, mono: true, alt: "Fit Metrics" },
      vids: ["fit-1", "fit-2", "fit-3"] },
    { name: "mega", dark: false, l1: "MEGAHOME", l2: "MALAYSIA",
      kicker: "Buzz marketing reels",
      brief: "Three reels to build awareness for an upcoming expo,<br>each carrying the details people need to attend",
      did: "We delivered three videos as a same-day edit package,<br>each covering a different part of the show",
      stats: [["3", "Videos"], ["5 HOURS", "Same-day edit turnaround"]],
      logo: { src: "media/client/mega.webp", ar: 1.117, alt: "Megahome Expo" },
      vids: ["mega-1", "mega-2", "mega-3"] },
  ];
  const work = $("#work");
  const workStage = $("#workStage");
  const statEls = $$(".stat", workStage);
  const phoneEls = $$(".phone", workStage);
  const pagerLinks = $$(".pager a", workStage);
  let wi = -1, statsShown = false, holdWork = false;   // holdWork: under a jump's wipe, keep the old client until uncovered

  /* A film starts the moment its page arrives because it was made ready one step earlier: warm(v) has the browser
     fetch a video's opening seconds while it is still out of sight (the next step of the first page, the next
     client's three films, the next window of the stack). Checked on iOS Safari: a warmed video sits paused with
     its opening seconds (a short film, all of it) already in hand. */
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  let warmOpen = false; const warmWait = new Set();
  function warm(v) {
    if (!v || saveData || !v.dataset.film) return;
    if (!warmOpen) { warmWait.add(v); return; }   // not while the first page is still coming up
    const sec = v.closest("main > section");
    if (LITE.matches && sec && sec._away) return;
    if (v.preload === "auto" && v.getAttribute("src") === v.dataset.film) return;
    v.preload = "auto";
    if (v.getAttribute("src") !== v.dataset.film) v.setAttribute("src", v.dataset.film);   // setting it starts the fetch
    else if (v.paused && v.readyState < 3) v.load();
  }

  /* A video plays only while it can really be seen: on screen, on a page that no other page has come up over
     (the pages stack, so one you have scrolled past is still "on screen" underneath), and on the first page only
     in the step that is up; of the three brand film windows, only the one in front. Everything else is paused,
     so a phone is never decoding films nobody is looking at. */
  function wantVideo(v) {
    if (v.dataset.vis !== "1" || !v.getAttribute("src") || v.classList.contains("spare")) return false;
    const sec = v.closest("main > section");
    if (sec && (sec._cover || 0) >= 1) return false;
    const beat = v.closest(".beat");
    if (beat) { if (!beat._on) return false; if (v.closest(".deck")) return v === deckVids[deckAt]; }
    return true;
  }
  function syncVideo(v) { if (wantVideo(v)) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); }
  // the two loops on the Other Work page: phones play the 640 px copies
  if (LITE.matches) $$("#gallery video").forEach((v) => v.setAttribute("src", v.getAttribute("src").replace(/^media\//, "media/m/")));
  $$("video[src]").forEach((v) => { v.dataset.film = v.getAttribute("src"); });
  /* Each client phone holds two videos, one over the other: the one showing, and a spare that is given the next
     client's film ahead of time. When the phone turns over, the spare (already fetched) comes to the front and
     the other becomes the spare. */
  phoneEls.forEach((fig) => {
    const a = $("video", fig), b = a.cloneNode(false);
    b.classList.add("spare"); a.after(b);
    fig._v = a; fig._spare = b;
  });
  const filmOf = (name) => (LITE.matches ? `media/m/${name}.mp4` : `media/${name}.mp4`);   // the phone mock-ups are ~90 px wide on a phone: play the 288 × 512 copies there
  function giveFilm(v, name) {
    const u = filmOf(name);
    v.poster = `media/${name}.jpg`;
    if (v.dataset.film === u && v.getAttribute("src") === u) return;
    v.dataset.film = u;
    const sec = v.closest("main > section");
    if (!(LITE.matches && sec && sec._away)) v.setAttribute("src", u);   // a page that is put away gets its films back when it returns (updateStack)
  }
  /** show this film in this phone, and get `next` (the film it will most likely be asked for after this) ready behind it */
  function setVideo(fig, name, next) {
    if (fig._spare.dataset.film === filmOf(name)) {
      [fig._v, fig._spare] = [fig._spare, fig._v];
      fig._v.classList.remove("spare"); fig._spare.classList.add("spare");
    } else giveFilm(fig._v, name);
    syncVideo(fig._spare); syncVideo(fig._v);
    if (next && next !== name) { giveFilm(fig._spare, next); warm(fig._spare); }
  }
  async function swapPhone(fig, name, delay, dir, next) {
    const scr = $(".screen", fig);
    await sleep(delay);
    await scr.animate([{ transform: "rotateY(0deg)" }, { transform: `rotateY(${dir * 90}deg)` }], { duration: 230, easing: "ease-in" }).finished;
    setVideo(fig, name, next);
    await scr.animate([{ transform: `rotateY(${-dir * 90}deg)` }, { transform: "rotateY(0deg)" }], { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" }).finished;
  }
  const markEl = $(".client-mark .cm", workStage);
  CLIENTS.forEach((d) => { new Image().src = d.logo.src; });   // ready before the turn reaches them
  function setMark(d) {
    const L = d.logo;
    markEl.style.setProperty("--logo", `url("${L.src}")`);
    markEl.style.setProperty("--ar", L.ar);
    // about the same area each: height falls with the square root of the width
    markEl.style.setProperty("--lh", Math.min(1, 1.12 / Math.sqrt(L.ar)).toFixed(3));
    markEl.classList.toggle("mono", !!L.mono);
    markEl.setAttribute("aria-label", L.alt);
  }
  async function swapMark(d, dir) {
    await markEl.animate([{ transform: "rotateX(0deg)" }, { transform: `rotateX(${-dir * 90}deg)` }], { duration: 200, easing: "ease-in" }).finished;
    if (CLIENTS[wi] !== d) return;
    setMark(d);
    await markEl.animate([{ transform: `rotateX(${dir * 90}deg)` }, { transform: "rotateX(0deg)" }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" }).finished;
  }
  function showStats(d, animate) {
    statEls.forEach((el, i) => {
      const s = d.stats[i];
      const flip = $(".flip", el);
      if (s) { el.classList.remove("gone"); flipTo(flip, s[0], animate); }
      else if (animate) flipTo(flip, " ".repeat(flip.children.length)).then(() => { if (!d.stats[i] && CLIENTS[wi] === d) el.classList.add("gone"); });
      else el.classList.add("gone");
    });
  }
  function showClient(i, dir) {
    const d = CLIENTS[i];
    const animate = dir !== 0;
    workStage.classList.toggle("is-dark", d.dark);
    if (current === work) topbar.classList.toggle("on-dark", d.dark);
    pagerLinks.forEach((a, k) => a.classList.toggle("active", k === i));
    // [element, text, start delay, how many random letters each reel spins through (0: the lines change places instead)]
    const reels = [
      [$('[data-k="l1"]', workStage), d.l1, 60, 4],
      [$('[data-k="l2"]', workStage), d.l2, 160, 4],
      [$('[data-k="kicker"]', workStage), d.kicker, 260, 0],
      [$('[data-k="brief"]', workStage), d.brief, 340, 0],
      [$('[data-k="did"]', workStage), d.did, 420, 0],
      ...statEls.map((el, k) => [$(".label", el), d.stats[k] ? d.stats[k][1] : "", 500, 0]),
    ];
    reels.forEach(([el, html, delay, steps]) => reel(el, html, dir, delay, steps));
    // the title is new: re-fit it once its letters have landed
    clearTimeout(showClient._fit); showClient._fit = setTimeout(fitHeads, animate && !LITE.matches ? 1400 : 30);
    if (animate && !reduced) swapMark(d, dir); else setMark(d);
    // the client a visitor reaches next: the one further on in the direction they are going, else the one behind
    const nx = CLIENTS[i + (dir || 1)] || CLIENTS[i - (dir || 1)];
    phoneEls.forEach((fig, k) => {
      const next = nx && nx.vids[k];
      if (animate) swapPhone(fig, d.vids[k], 120 + k * 110, dir, next); else setVideo(fig, d.vids[k], next);
    });
    if (i >= CLIENTS.length - 1) $$("#gallery video").forEach(warm);   // the page after the last client
    if (statsShown) showStats(d, animate);
    else statEls.forEach((el, k) => el.classList.toggle("gone", !d.stats[k]));
  }
  /** title, kicker, brief and what-we-did each get a holder as tall as the tallest of any
      client, so the page doesn't shift as the words change */
  function sizeWorkHolders() {
    const col = $(".copycol", workStage);
    if (!col || !col.offsetWidth) return;
    // free: as wide as its own words want, up to `free` px (a number's label is as wide as its words, so the width
    // of the label that happens to be showing now says nothing about how another client's will wrap)
    const measure = (el, html, free) => {
      const probe = el.cloneNode(false);
      probe.removeAttribute("data-k");
      probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;min-height:0;` + (free ? `width:max-content;max-width:${free}px` : `width:${el.getBoundingClientRect().width}px`);
      probe.append(...htmlLines(html).map((chars) => { const ln = document.createElement("span"); ln.className = "ln"; ln.textContent = chars.join(""); return ln; }));
      col.append(probe);
      const h = probe.getBoundingClientRect().height;
      probe.remove();
      return h;
    };
    for (const k of ["kicker", "brief", "did"]) {
      const el = $(`[data-k="${k}"]`, workStage);
      el.style.minHeight = Math.ceil(Math.max(...CLIENTS.map((d) => measure(el, d[k])))) + "px";
    }
    // the title: two lines at its full size, even when a long name is shrunk to fit
    const head = $(".head", col), fs = head.style.fontSize;
    head.style.fontSize = ""; head.style.minHeight = "";
    const hh = head.getBoundingClientRect().height;
    head.style.fontSize = fs;
    head.style.minHeight = Math.ceil(hh) + "px";
    // the stats: as tall as the tallest set of labels
    const stats = $(".stats", workStage);
    stats.style.minHeight = "";
    const labels = $$(".stat .label", workStage);
    const lh = Math.max(...CLIENTS.flatMap((d) => d.stats.map((st, k) => measure(labels[k] || labels[0], st[1], col.getBoundingClientRect().width / d.stats.length))));
    const flipH = $(".flip", workStage).getBoundingClientRect().height;
    stats.style.minHeight = Math.ceil(flipH + parseFloat(getComputedStyle(labels[0]).marginTop) + lh) + "px";
    fitPhones();
  }
  /** phones: the three film windows are as wide as the room under the words allows, so that they end clear of the
      row of client numbers at the foot of the page (style.css: --pw) */
  const NARROW = matchMedia("(max-width: 600px)");
  function fitPhones() {
    const row = $(".phones", workStage), pager = $(".pager", workStage);
    workStage.style.removeProperty("--pw"); workStage.classList.remove("tight");
    if (!NARROW.matches || !row || !pager) return;
    // in the stage's own pixels: the page may be drawn slightly small while another page is over it
    const st = workStage.getBoundingClientRect(), f = st.height / workStage.offsetHeight || 1;
    const scr = $(".screen", row), full = scr.getBoundingClientRect().width / f;
    const fit = () => Math.min(full, ((pager.getBoundingClientRect().top - row.getBoundingClientRect().top) / f - 14) * 9 / 18.6);
    let w = fit();
    // a very short screen: the logo and "What we did" make way, or the films would be too small to see
    if (w < 64) { workStage.classList.add("tight"); w = fit(); }
    if (w < full - .5) workStage.style.setProperty("--pw", Math.max(56, Math.floor(w)) + "px");
  }
  function updateWork() {
    if (holdWork) return;
    const r = work.getBoundingClientRect();
    const i = clamp(Math.floor((-r.top + VH * .5) / VH), 0, CLIENTS.length - 1);
    if (i === wi) return;
    const dir = wi < 0 ? 0 : (i > wi ? 1 : -1);
    wi = i;
    showClient(i, dir);
  }

  /* ---------------------------------------------------------
     Page 1: film strips of past work. Each one shoots out of one side
     of the page to the other, fast, then slows to a drift and fades back
     behind the words. Their frames are stills from the videos we've
     made; one strip is Zero Creation itself.
     --------------------------------------------------------- */
  const filmsEl = $("#films");
  const still = (names) => names.map((n) => `media/film/${n}.jpg`);   // mixed up, so no two frames in a row come from the same client
  const FILMS = [
    { y: "13%", rot: -5, dir: 1, rest: .26, at: 0,
      frames: still(["zeekr-linkedin-1", "kinzo-1-2", "fit-1-3", "event-1", "kinzo-3-3", "fit-2-2", "mega-3-1", "fit-3-2", "kinzo-3-2", "mega-3-2", "fit-3-1", "zeekr-tiktok-3", "kinzo-1-3", "mega-1-2", "corporate-3", "mega-2-2", "zeekr-tiktok-2", "fit-3-3", "mega-1-3"]) },
    { y: "60%", yp: "73%", rot: 3, dir: -1, rest: .3, at: 260, zc: true,
      frames: ["logo", "toon-jackson-1", "word", "toon-charlene-2", "cap", "toon-tzeling-1", "toon-racheal-2", "logo", "toon-jackson-2", "word", "toon-racheal-1", "cap", "toon-charlene-1", "toon-tzeling-2"] },
    { y: "86%", yp: "88%", rot: -2.5, dir: 1, rest: .22, at: 520,
      frames: still(["event-2", "fit-2-3", "mega-3-3", "zeekr-linkedin-2", "fit-1-2", "zeekr-meta-3", "mega-2-3", "corporate-2", "zeekr-tiktok-1", "event-3", "zeekr-meta-2", "fit-2-1", "mega-2-1", "kinzo-3-1", "zeekr-meta-1", "fit-1-1", "zeekr-linkedin-3", "mega-1-1", "corporate-1"]) },
  ];
  const cellHTML = (f) => {
    if (f === "logo") return '<span class="film-zc"><i></i></span>';
    if (f === "cap") return '<span class="film-cap"><i></i></span>';
    if (f === "word") return '<span class="film-word"><span>Zero<br><b>Creation</b></span></span>';
    if (f.startsWith("toon-")) return `<img class="film-toon" src="media/film/${f}.webp" alt="" decoding="async">`;   // the team, close up
    return `<img src="${f}" alt="" loading="eager" decoding="async">`;
  };
  const films = filmsEl ? FILMS.map((F) => {
    const el = document.createElement("div");
    el.className = "film" + (F.dir < 0 ? " rev" : "");
    el.style.setProperty("--y", F.y); if (F.yp) el.style.setProperty("--yp", F.yp); el.style.setProperty("--rot", F.rot + "deg"); el.style.setProperty("--rest", F.rest);
    const track = document.createElement("div"); track.className = "film-track";
    const set = F.frames.map((f) => `<span class="film-cell">${cellHTML(f)}</span>`).join("");
    track.innerHTML = set + set + set;      // enough to cover the page while it slides; it wraps round every set
    el.append(track); filmsEl.append(el);
    return { F, el, track, set, x: 0, setW: 0 };
  }) : [];
  function sizeFilms() {
    for (const f of films) {
      if (f.anim) filmTake(f);                        // measured again: the loop hands it back once it has
      const n = f.F.frames.length, c = f.track.children;
      f.setW = c[n].offsetLeft - c[0].offsetLeft;     // one whole set, gaps included
      // the track must reach past the strip's far end by a whole set, or the wrap would show
      const need = f.el.offsetWidth + f.setW;
      while (f.track.scrollWidth < need && c.length < 400) f.track.insertAdjacentHTML("beforeend", f.set);
    }
  }
  let filmT0 = 0, filmLast = 0, filmRaf = 0;
  // a scroll gives the film a push: it races on for a moment, then eases back to its drift
  // (always onwards, whichever way you scroll)
  let filmKick = 0, filmY = scrollY;
  addEventListener("scroll", () => {
    const dy = Math.abs(scrollY - filmY); filmY = scrollY;
    if (filmsOn && !reduced) { filmKick = Math.min(LITE.matches ? 2600 : 4200, filmKick + dy * 2.4); filmWake(); }
  }, { passive: true });
  /* Phones: a strip is moved by the browser's own animation from the start, which runs off the page's thread and
     so stays even whatever else the page is doing (filmHand). Racing out and the push a scroll gives are that same
     animation played faster (filmLoop sets its speed, a few times a second), so the strip never waits on the page:
     it used to be moved from here, frame by frame, for as long as a push lasted, and a page change is exactly when
     the page is busiest, so the film stuttered as you scrolled. filmTake gives a strip back, to be measured again. */
  function filmHand(f, drift) {
    const w = f.setW, dur = w / drift * 1000, ends = f.F.dir > 0 ? [-w, 0] : [0, -w];
    f.aw = w; f.adur = dur; f.rate = 1; f.rateAt = 0;
    f.anim = f.track.animate(ends.map((x) => ({ transform: `translate3d(${x}px, 0, 0)` })), { duration: dur, iterations: Infinity, easing: "linear" });
    f.anim.currentTime = (f.F.dir > 0 ? (f.x + w) / w : -f.x / w) * dur;
    if (!filmsOn) f.anim.pause();
  }
  function filmTake(f) {
    const a = f.anim; f.anim = null;
    const pr = ((((+a.currentTime || 0) % f.adur) + f.adur) % f.adur) / f.adur;
    f.x = f.F.dir > 0 ? -f.aw + pr * f.aw : -pr * f.aw;
    a.cancel();
    f.track.style.transform = `translate3d(${f.x.toFixed(1)}px, 0, 0)`;
  }
  function filmLoop(now) {
    filmRaf = 0;
    if (!filmT0) filmT0 = now;
    const dt = filmLast ? Math.min(.05, (now - filmLast) / 1000) : 0; filmLast = now;
    const drift = LITE.matches ? 22 : 30;
    let live = false;                 // is there still something for this loop to move?
    for (const f of films) {
      const t = now - filmT0 - f.F.at;
      if (t < 0) { live = true; continue; }
      // shooting out: the strip unrolls across the page while its film races, then slows to a drift
      const p = reduced ? 1 : easeOut(clamp(t / 1150, 0, 1));
      if (!f.open) {
        const cut = ((1 - p) * 100).toFixed(2) + "%";
        f.el.style.clipPath = f.F.dir > 0 ? `inset(0 ${cut} 0 0)` : `inset(0 0 0 ${cut})`;
        if (p >= 1) { f.open = true; f.el.style.clipPath = "none"; }
      }
      if (!f.settled && t > 1500) { f.settled = true; f.el.classList.add("settled"); }
      const push = 2200 * Math.exp(-t / 360) + filmKick;
      if (LITE.matches && !reduced && f.setW) {
        if (!f.anim) filmHand(f, drift);
        // how many times its drift the film is running at; changed in steps, and no more often than the eye can tell
        const rate = push < 3 ? 1 : 1 + push / drift;
        if (rate !== f.rate && (rate === 1 || (now - f.rateAt > 110 && Math.abs(rate - f.rate) > f.rate * .1))) {
          f.anim.updatePlaybackRate(rate); f.rate = rate; f.rateAt = now;
        }
        if (rate !== 1 || !f.open || !f.settled) live = true;
        continue;
      }
      if (f.anim) filmTake(f);
      if (!reduced) live = true;
      const v = reduced ? 0 : (drift + push) * f.F.dir;
      if (f.setW) {
        f.x = (f.x + v * dt) % f.setW;
        if (f.x > 0) f.x -= f.setW;            // always between one set to the left and none
        f.track.style.transform = `translate3d(${f.x.toFixed(1)}px, 0, 0)`;
      }
    }
    filmKick *= Math.exp(-dt * (LITE.matches ? 4.5 : 3.2));
    if (filmsOn && live) filmRaf = requestAnimationFrame(filmLoop);
  }
  // the film runs only while its page can be seen: on screen, and not under the page after it
  let filmsOn = false, filmsSeen = false;
  function filmWake() { if (filmsOn && !filmRaf) { filmLast = 0; filmRaf = requestAnimationFrame(filmLoop); } }
  function filmsSync() {
    const on = filmsSeen && ($("#about")._cover || 0) < 1;
    if (on === filmsOn) return;
    filmsOn = on;
    for (const f of films) if (f.anim) { if (on) f.anim.play(); else f.anim.pause(); }
    filmWake();
  }
  if (films.length) {
    sizeFilms();
    onResize(() => { sizeFilms(); filmWake(); });
    new IntersectionObserver(([en]) => { filmsSeen = en.isIntersecting; filmsSync(); }).observe($("#about"));
  }

  /* ---------------------------------------------------------
     Page 1, scrolled: the page stays put for four screens. The title is the first;
     each scroll after it tells one thing about us, in the order a stranger needs it:
     who we are (a creative agency in KL), what we make (social content, brand films,
     event videos) and why it works (remembered, not just seen). The words follow the
     scroll itself, and the page snaps to each step so it can be read.
     --------------------------------------------------------- */
  const aboutSec = $("#about");
  const beats = aboutSec ? $$(".beat", aboutSec) : [];

  const smooth = (t) => t * t * (3 - 2 * t);

  /* ---------------------------------------------------------
     Words that act out what they say.
     ZER0.: its 0 twists into an infinity sign and back, as the line
     under it says "Infinite Stories". The 0 is the font's own glyph;
     the twist is drawn as one thick line (a ring pinched into a figure
     of eight) and only its outline shown, in the title's own pen.
     --------------------------------------------------------- */
  const zInf = $(".z-inf"), infO = zInf && $(".inf-o", zInf), infI = zInf && $(".inf-i", zInf);
  /* The drawing is the 0 itself at rest, not a stand-in that takes over when it starts to move: Z_OUT and Z_IN are
     the font's own 0 (Archivo 900 / wdth 112), traced: how far its outer and its inner outline lie from its centre,
     every 3 degrees over a quarter turn, in hundredths of an em. Between them runs a band; the band's middle line is
     what turns over into the figure of eight, and the band evens out to one width as it goes. */
  const Z_OUT = [32.7, 32.7, 32.8, 32.91, 33.09, 33.29, 33.55, 33.83, 34.17, 34.5, 34.89, 35.24, 35.56, 35.87, 36.15, 36.41, 36.61, 36.71, 36.8, 36.77, 36.72, 36.62, 36.51, 36.37, 36.23, 36.05, 35.9, 35.78, 35.67, 35.6, 35.6];
  const Z_IN = [11.39, 11.4, 11.45, 11.53, 11.64, 11.79, 11.96, 12.17, 12.42, 12.72, 13.05, 13.43, 13.85, 14.32, 14.84, 15.42, 16.04, 16.72, 17.41, 18.14, 18.86, 19.56, 20.16, 20.66, 21.08, 21.39, 21.59, 21.73, 21.78, 21.82, 21.85];
  const INF = { n: 120, pen: 2.4, h0: 9.5, h1: 5.1, ax: 50.5, ay: 43.9, s0: 304, s1: 285, w0: 3.7, w1: 4.4 };
  // h: half the band's width as a 0 and as an infinity sign; ax, ay: the sign's reach;
  // s: where on the ring the slash's upper end sits, in degrees, as a 0 and as the sign; w: half the slash's width
  const zRing = [];   // per sample: the band's middle and its half width as a vector, at rest
  for (let i = 0; i < INF.n; i++) {
    const q = i % 60, k = q <= 30 ? q : 60 - q, t = i / INF.n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    zRing.push([c, s, (Z_OUT[k] + Z_IN[k]) / 2, (Z_OUT[k] - Z_IN[k]) / 2]);
  }
  function infDraw(m) {
    if (!zInf) return;
    const N = INF.n, C = new Array(N), u = smooth(clamp(m / .45, 0, 1)), h = INF.h0 + (INF.h1 - INF.h0) * m;
    // the ring, with one half turned over: (cos t, sin t) becomes (cos t, sin t cos t)
    for (let i = 0; i < N; i++) {
      const [c, s, r] = zRing[i];
      C[i] = [(1 - m) * r * c + m * INF.ax * c, (1 - m) * r * s + m * INF.ay * s * c];
    }
    let dW = "", dB = "", px = 1, py = 0;
    const W = new Array(N), B = new Array(N);
    for (let i = 0; i < N; i++) {
      const a = C[(i + N - 1) % N], b = C[(i + 1) % N], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty);
      if (tl > 1e-4) { px = ty / tl; py = -tx / tl; }               // across the band, where it now runs
      const [c, s, , d] = zRing[i];
      const ox = d * c + (px * h - d * c) * u, oy = d * s + (py * h - d * s) * u, ol = Math.hypot(ox, oy) || 1;
      const kw = (ol + INF.pen / 2) / ol, kb = Math.max(0, ol - INF.pen / 2) / ol;
      W[i] = [C[i][0] + ox * kw, C[i][1] + oy * kw, C[i][0] - ox * kw, C[i][1] - oy * kw];
      B[i] = [C[i][0] + ox * kb, C[i][1] + oy * kb, C[i][0] - ox * kb, C[i][1] - oy * kb];
    }
    // the band as triangles, each wound the same way, so that where it lies over itself it still reads as one shape;
    // the pen's outline is the band a little wider (white in the mask) less the band a little narrower (black)
    const tri = (x1, y1, x2, y2, x3, y3) => {
      const f = (v) => v.toFixed(2);
      return (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1) < 0
        ? `M${f(x1)} ${f(y1)}L${f(x3)} ${f(y3)}L${f(x2)} ${f(y2)}Z` : `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}Z`;
    };
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      for (const [P, add] of [[W, 0], [B, 1]]) {
        const p = P[i], q = P[j], d = tri(p[0], p[1], q[0], q[1], p[2], p[3]) + tri(q[0], q[1], q[2], q[3], p[2], p[3]);
        if (add) dB += d; else dW += d;
      }
    }
    /* The slash is part of the same shape: a bar through the middle, joined to the ring at both ends. Its upper
       end rides the ring round to where the sign's rising stroke leaves the crossing, and its lower end stays on
       whatever the ring has become below it, so by the end the slash is lying in that stroke: it is the crossing. */
    const si = (INF.s0 + (INF.s1 - INF.s0) * smooth(m)) / 360 * N, i0 = Math.floor(si), f = si - i0;
    const qa = C[i0 % N], qb = C[(i0 + 1) % N], qx = qa[0] + (qb[0] - qa[0]) * f, qy = qa[1] + (qb[1] - qa[1]) * f;
    const ql = Math.hypot(qx, qy) || 1, dx = -qx / ql, dy = -qy / ql;       // from the middle, down the slash
    let far = Infinity;
    for (let i = 0; i < N; i++) {
      const a = C[i], b = C[(i + 1) % N], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const s = (a[0] * ey - a[1] * ex) / den, v = (a[0] * dy - a[1] * dx) / den;
      if (s > .01 && s < far && v >= 0 && v <= 1) far = s;
    }
    if (far === Infinity) far = 0;
    const rx = dx * far, ry = dy * far, w = INF.w0 + (INF.w1 - INF.w0) * m;
    for (const [hw, add] of [[w + INF.pen / 2, 0], [w - INF.pen / 2, 1]]) {
      const nx = -dy * hw, ny = dx * hw;
      const d = tri(qx + nx, qy + ny, rx + nx, ry + ny, qx - nx, qy - ny) + tri(rx + nx, ry + ny, rx - nx, ry - ny, qx - nx, qy - ny);
      if (add) dB += d; else dW += d;
    }
    infO.setAttribute("d", dW); infI.setAttribute("d", dB);
    zInf.style.setProperty("--inf", m.toFixed(4));
  }
  const runFor = (ms, fn) => new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => { const u = clamp((now - t0) / ms, 0, 1); fn(u); if (u < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
  let infBusy = false;
  async function playInf() {
    if (reduced || !zInf || infBusy) return;
    infBusy = true;
    const hero = zInf.closest(".hero"), ease = (u) => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
    await runFor(1000, (u) => infDraw(ease(u)));
    hero.classList.add("inf-on");                       // and "Infinite" is underlined while it holds
    await new Promise((r) => setTimeout(r, 2000));
    hero.classList.remove("inf-on");
    await runFor(850, (u) => infDraw(1 - ease(u)));
    infDraw(0); infBusy = false;
  }
  if (zInf) { infDraw(0); zInf.classList.add("drawn"); }

  /* BRAND FILMS: three windows, one each for company profiles, interviews and brand stories, stacked like open
     windows. The one in front plays; when it ends the next comes forward, and its strap is lit. Pointing at a
     strap brings its window forward and keeps it there. A finger (or the mouse) dragged sideways turns the stack
     with it, and a tap on a window at the back brings that one forward.
     dkP is how far the stack has turned, in windows (a whole number: one of them is square in front); window k is
     in slot (k - dkP), 0 being the front. Where a window is drawn comes from that alone (deckDraw). Between the
     last slot and the front it goes the long way round: it swings out below the others, and is on top of them
     only on the near side of that swing, so it never cuts through them. */
  const deck = $(".deck"), deckWins = deck ? $$(".scr", deck) : [], deckVids = deckWins.map((w) => $("video", w));
  const ltBox = $(".lt"), ltRows = $$(".lt-row");
  // the slots, as in style.css [x %, y %, scale]; where the swing takes a window, and how far round the swing that is
  const DECK_S = [[0, 0, 1], [10, -12, .94], [20, -24, .88]], DECK_OUT = [-7, 13, .97], DECK_ROT = -3.5, DECK_TURN = .58;
  let deckAt = 0, ltHold = -1, dkP = 0, dkTo = 0, dkRaf = 0, dkDrag = null;
  const wrap = (a, n) => ((a % n) + n) % n;
  function deckDraw() {
    const n = deckWins.length, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    deckWins.forEach((w, k) => {
      const s = wrap(k - dkP, n);
      let q, rot = 0, z, dim;
      if (s <= n - 1) {                       // from one slot to the next one back
        const i = Math.min(n - 2, Math.floor(s));
        q = mix(DECK_S[i], DECK_S[i + 1], s - i); z = Math.round((n - s) * 10); dim = 1 - .2 * s;
      } else {                                // round from the back to the front, by way of the swing
        const u = s - (n - 1);
        if (u < DECK_TURN) { const t = u / DECK_TURN; q = mix(DECK_S[n - 1], DECK_OUT, t); rot = DECK_ROT * t; z = 1; }
        else { const t = (u - DECK_TURN) / (1 - DECK_TURN); q = mix(DECK_OUT, DECK_S[0], t); rot = DECK_ROT * (1 - t); z = (n + 1) * 10; }
        dim = 1 - .2 * (n - 1) * (1 - u);
      }
      w.style.transform = `translate(${q[0].toFixed(2)}%, ${q[1].toFixed(2)}%) rotate(${rot.toFixed(2)}deg) scale(${q[2].toFixed(4)})`;
      w.style.zIndex = z;
      deckVids[k].style.opacity = dim.toFixed(3);
      w.dataset.slot = wrap(k - Math.round(dkP), n);
    });
  }
  function deckPlay() {
    const v = deckVids[deckAt];
    if (!v) return;
    v._n = 0;
    try { v.currentTime = 0; } catch (e) {}
    syncVideo(v);
  }
  /** turn the stack to `to`; soft: ease in as well as out (when it moves by itself) */
  function deckTurn(to, ms, soft) {
    cancelAnimationFrame(dkRaf); dkTo = to;
    const at = wrap(to, deckWins.length);
    ltRows.forEach((r, k) => r.classList.toggle("lit", k === at));
    if (at !== deckAt) { deckVids[deckAt].pause(); deckAt = at; deckPlay(); warm(deckVids[(at + 1) % deckVids.length]); }
    if (reduced || !ms) { dkP = to; deckDraw(); return; }
    const from = dkP, t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / ms, 0, 1);
      dkP = from + (to - from) * (soft ? easeInOut(t) : easeOut(t)); deckDraw();
      if (t < 1) dkRaf = requestAnimationFrame(step);
    };
    dkRaf = requestAnimationFrame(step);
  }
  /** bring window i to the front, the short way round */
  function deckGo(i, quiet) {
    if (!deck) return;
    const n = deckWins.length;
    ltRows.forEach((r, k) => r.classList.toggle("lit", k === i));
    let d = wrap(i - Math.round(dkTo), n);
    if (d > n / 2) d -= n;
    if (d) deckTurn(dkTo + d, quiet ? 0 : 640, true);
  }
  deckVids.forEach((v, k) => v.addEventListener("ended", () => {
    if (k !== deckAt) return;
    v._n = (v._n || 0) + 1;
    // while a strap is pointed at (or the stack is held), its window stays; and a short clip runs twice before the next takes over
    if (ltHold >= 0 || dkDrag || v._n * (v.duration || 3) < 3) { try { v.currentTime = 0; } catch (e) {} v.play().catch(() => {}); }
    else deckGo((deckAt + 1) % deckWins.length);
  }));
  ltRows.forEach((row, i) => {
    row.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || !deck) return; ltHold = i; ltBox.classList.add("synced"); deckGo(i); });
    row.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") ltHold = -1; });
  });
  if (deck) {
    deck.classList.add("live");   // from here the script places the windows, frame by frame
    deckDraw(); deckGo(0);
    const drop = (to, ms) => { dkDrag = null; deck.classList.remove("drag"); deckTurn(to, ms); };
    deck.addEventListener("dragstart", (e) => e.preventDefault());
    deck.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dkDrag = { x: e.clientX, y: e.clientY, win: e.target.closest(".scr"), id: e.pointerId, p: dkP, to: dkTo, w: deck.offsetWidth * .55 || 1, way: 0 };
    });
    addEventListener("pointermove", (e) => {
      const d = dkDrag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.way) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        d.way = Math.abs(dx) > Math.abs(dy) ? 1 : -1;
        if (d.way > 0) { cancelAnimationFrame(dkRaf); d.p = dkP; deck.classList.add("drag"); }
      }
      if (d.way < 0) return;                 // up or down: that is the page being scrolled
      dkP = d.p - dx / d.w; deckDraw();      // the stack turns with the finger
    });
    addEventListener("pointerup", (e) => {
      const d = dkDrag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      if (d.way > 0) {
        let to = Math.round(dkP);
        if (to === d.to && Math.abs(dx) > 34) to += dx < 0 ? 1 : -1;   // a short flick still turns it one on
        drop(to, 520);
      } else {
        dkDrag = null;
        if (!d.way && d.win && +d.win.dataset.slot) deckGo(deckWins.indexOf(d.win));   // a tap on one at the back
      }
    });
    addEventListener("pointercancel", (e) => {
      const d = dkDrag;
      if (!d || e.pointerId !== d.id) return;
      if (d.way > 0) drop(Math.round(dkP), 420); else dkDrag = null;
    });
  }

  /* SOCIAL CONTENT: the three phones stand on a ring seen from the front, and it turns: by itself every few seconds,
     either way; under a finger dragged sideways; or to a phone at the back when that one is tapped. RING is their
     order round it. phP is how far the ring has turned, in phones (whole number: one of them is square in front);
     phone k is at angle (k - phP) x 120deg, 0 being the front. Everything about where a phone is drawn comes from
     that angle (phDraw), so the one coming forward swings out to the side, grows and brightens, and is on top only
     once it is the nearer of the two, when they have moved apart. */
  const phBox = $(".beat-media.phones"), RING = phBox ? [".ph-a", ".ph-b", ".ph-c"].map((q) => $(q, phBox)) : [];
  const PH_STEP = 2 * Math.PI / 3, PH_SIDE = Math.sin(PH_STEP);
  let phP = 1, phTo = 1, phRaf = 0, phTimer = 0, phQuiet = 0, phDrag = null, phTx = 58, phSc = .84;
  function phMeasure() {
    const cs = getComputedStyle(RING[0]);
    phTx = parseFloat(cs.getPropertyValue("--tx")) || 58; phSc = parseFloat(cs.getPropertyValue("--sc")) || .84;
  }
  function phDraw() {
    const n = RING.length, front = Math.round(phP);
    RING.forEach((el, k) => {
      const a = (k - phP) * PH_STEP, s = Math.sin(a) / PH_SIDE, c = Math.cos(a), back = (1 - c) / 1.5;   // back: 0 in front, 1 where the side ones stand
      el.style.transform = `translateX(${(s * phTx).toFixed(2)}%) rotate(${(s * 7).toFixed(2)}deg) scale(${(1 - (1 - phSc) * back).toFixed(4)})`;
      el.style.zIndex = Math.round(c * 100) + 100;
      el.style.filter = back > .02 ? `brightness(${(1 - .13 * back).toFixed(3)})` : "";
      el.dataset.s = ((((k - front) % n) + n + 1) % n) - 1;
    });
  }
  /** turn the ring to `to`; soft: ease in as well as out (when it moves by itself) */
  function phGo(to, ms, soft) {
    cancelAnimationFrame(phRaf); phTo = to;
    if (reduced || !ms) { phP = to; phDraw(); return; }
    const from = phP, t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / ms, 0, 1), e = soft ? (t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2) : 1 - Math.pow(1 - t, 3);
      phP = from + (to - from) * e; phDraw();
      if (t < 1) phRaf = requestAnimationFrame(step);
    };
    phRaf = requestAnimationFrame(step);
  }
  function phAuto(on) {
    clearTimeout(phTimer);
    if (!on || reduced || !phBox) return;
    phTimer = setTimeout(() => {
      if (performance.now() > phQuiet && !document.hidden && !phDrag) phGo(phTo + (Math.random() < .5 ? 1 : -1), 1150, true);
      phAuto(true);
    }, 3400 + Math.random() * 1500);
  }
  if (phBox) {
    phMeasure(); phDraw();
    onResize(() => { phMeasure(); phDraw(); });
    const drop = (to, ms) => { phDrag = null; phBox.classList.remove("drag"); phQuiet = performance.now() + 7000; phGo(to, ms); };   // then leave it where they put it for a while
    phBox.addEventListener("dragstart", (e) => e.preventDefault());
    phBox.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      phDrag = { x: e.clientX, y: e.clientY, ph: e.target.closest(".ph"), id: e.pointerId, p: phP, to: phTo, w: RING[0].offsetWidth || 1, way: 0 };
    });
    addEventListener("pointermove", (e) => {
      const d = phDrag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.way) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        d.way = Math.abs(dx) > Math.abs(dy) ? 1 : -1;
        if (d.way > 0) { cancelAnimationFrame(phRaf); d.p = phP; phBox.classList.add("drag"); }
      }
      if (d.way < 0) return;                 // up or down: that is the page being scrolled
      phP = d.p - dx / d.w; phDraw();        // the ring comes round with the finger
    });
    addEventListener("pointerup", (e) => {
      const d = phDrag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      if (d.way > 0) {
        let to = Math.round(phP);
        if (to === d.to && Math.abs(dx) > 34) to += dx < 0 ? 1 : -1;   // a short flick still turns it one on
        drop(to, 560);
      } else if (!d.way && d.ph && +d.ph.dataset.s) drop(Math.round(phP) + +d.ph.dataset.s, 760);   // a tap on one at the back
      else { phDrag = null; phQuiet = performance.now() + 7000; }
    });
    addEventListener("pointercancel", (e) => {
      const d = phDrag;
      if (!d || e.pointerId !== d.id) return;
      if (d.way > 0) drop(Math.round(phP), 420); else phDrag = null;
    });
  }

  /** hearts float up out of the like badge, n at a time */
  function hearts(badge, n) {
    const host = badge.parentNode;
    for (let i = 0; i < n; i++) {
      const h = document.createElement("i");
      h.className = "soc-heart" + (Math.random() < .3 ? " b" : "");
      host.appendChild(h);
      const dx = (Math.random() - .3) * 3.2, up = 3 + Math.random() * 3.4, s = .75 + Math.random() * .75, r = (Math.random() - .5) * 56;
      const a = h.animate([
        { transform: "translate(0, 0) scale(.2)", opacity: 0 },
        { transform: `translate(${(dx * .3).toFixed(2)}em, ${(-up * .28).toFixed(2)}em) scale(${s.toFixed(2)}) rotate(${(r * .4).toFixed(1)}deg)`, opacity: 1, offset: .18 },
        { transform: `translate(${(dx * .55).toFixed(2)}em, ${(-up * .7).toFixed(2)}em) scale(${s.toFixed(2)}) rotate(${(-r * .3).toFixed(1)}deg)`, opacity: .9, offset: .6 },
        { transform: `translate(${dx.toFixed(2)}em, ${(-up).toFixed(2)}em) scale(${(s * .85).toFixed(2)}) rotate(${r.toFixed(1)}deg)`, opacity: 0 },
      ], { duration: 1400 + Math.random() * 800, delay: i * 80, easing: "cubic-bezier(.25, .6, .35, 1)", fill: "both" });
      a.onfinish = () => h.remove();
    }
  }

  /** a step of the About page has come up: its words play */
  function beatOn(el, k) {
    const badge = $(".soc-badge", el);
    if (badge && !reduced) {
      // the badge counts up as the likes come in
      badge.textContent = "1";
      el._timers = [[1000, "3", 2], [1300, "12", 3], [1550, "48", 4], [1800, "99+", 7]].map(([ms, v, n]) => setTimeout(() => {
        badge.textContent = v;
        badge.animate([{ transform: "scale(1.28)" }, { transform: "scale(1)" }], { duration: 240, easing: "cubic-bezier(.3, 1.6, .5, 1)" });
        hearts(badge, n);   // more of them each time the count jumps
      }, ms));
      // and they keep coming, one or two at a time, for as long as the step is up
      el._timers.push(setTimeout(() => { el._hearts = setInterval(() => { if (!document.hidden) hearts(badge, Math.random() < .3 ? 2 : 1); }, 800); }, 2250));
    } else if (badge) badge.textContent = "99+";
    const tc = $(".tc", el);
    if (tc && !reduced) {
      // the timecode runs for as long as the step is up
      const t0 = performance.now() + 600, two = (n) => String(n).padStart(2, "0");
      el._tick = setInterval(() => {
        const t = Math.max(0, performance.now() - t0) / 1000, s = Math.floor(t);
        tc.textContent = `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}:${two(Math.floor((t - s) * 25))}`;
      }, 40);
    }
    if (k === 0 && el._left) setTimeout(playInf, 600);   // back on the title: the 0 turns over once more
    // the films of the step after this one are fetched now (of the stack of windows, the one in front)
    if (beats[k + 1]) $$("video", beats[k + 1]).forEach((v) => { if (!v.closest(".deck") || v === deckVids[0]) warm(v); });
    if (k >= beats.length - 1) phoneEls.forEach((fig) => warm(fig._v));
    if (phBox && el.contains(phBox)) phAuto(true);
    // the straps come in first, then start following the windows, which begin again from the first
    if (ltBox && el.contains(ltBox)) {
      deckGo(0, true); deckPlay(); warm(deckVids[1]);
      el._lt = setTimeout(() => ltBox.classList.add("synced"), reduced ? 0 : 1800);
    }
  }
  function beatOff(el) {
    (el._timers || []).forEach(clearTimeout); el._timers = null;
    clearInterval(el._tick); el._tick = null;
    clearInterval(el._hearts); el._hearts = null;
    if (phBox && el.contains(phBox)) phAuto(false);
    const tc = $(".tc", el); if (tc) tc.textContent = "00:00:00:00";
    if (ltBox && el.contains(ltBox)) { clearTimeout(el._lt); ltBox.classList.remove("synced"); }
    el._left = true;
  }
  /** REMEMBERED, left on the eye over the page that comes up after it */
  function afterimage() {
    const why = $(".beat-why"), src = why && $(".bu", why);
    if (reduced || !src || !why.classList.contains("on")) return;
    const r = src.getBoundingClientRect(), cs = getComputedStyle(src);
    for (const old of $$(".afterimage")) old.hidden = true;
    const g = document.createElement("p");
    g.className = "afterimage"; g.setAttribute("aria-hidden", "true"); g.textContent = src.textContent;
    Object.assign(g.style, { left: r.left + "px", top: r.top + "px", fontSize: cs.fontSize, lineHeight: cs.lineHeight });
    document.body.appendChild(g);
    g.addEventListener("animationend", () => document.body.removeChild(g), { once: true });
  }

  function updateAbout() {
    const n = aboutSec && NAT.get(aboutSec);
    if (!n) return;
    const H = VH, room = n.h - H, last = beats.length - 1;
    const b = room > 0 ? clamp(-viewTop(aboutSec) / room, 0, 1) * last : 0;
    // the guide cursor waits by the title; while the steps are up it keeps out of the way
    guideEl.classList.toggle("hush", b > .3 && viewTop($("#clients")) > H * .5);
    if (b === aboutSec._b) return;
    aboutSec._b = b;
    beats.forEach((el, k) => {
      // d < 0: still to come, from below; d > 0: read, moving off upwards. The last one stays.
      const d = k === last ? Math.min(0, b - k) : b - k;
      const a = smooth(clamp(1 - Math.abs(d) / .55, 0, 1));
      el.style.opacity = k === 0 && b === 0 ? "" : a.toFixed(3);
      el.style.transform = d ? `translate3d(0, ${(-d * (d < 0 ? 90 : 70)).toFixed(1)}px, 0) scale(${(1 - Math.abs(d) * .06).toFixed(4)})` : "";
      el.style.visibility = a > 0 ? "" : "hidden";
      el.style.pointerEvents = a > .5 ? "auto" : "";
      el.style.setProperty("--d", d.toFixed(3));   // the work slides a little further than the words
      // the work plays only while its step is up
      const on = a > .15;
      if (on !== !!el._on) {
        el._on = on;
        $$("video", el).forEach(syncVideo);
      }
      // the key word is underlined as you arrive on its step
      const bu = $(".bu", el);
      if (bu) bu.style.setProperty("--bu", smooth(clamp((b - (k - .45)) / .45, 0, 1)).toFixed(4));
      // where we are plays once you're on the "creative agency" step, and starts over once you've gone
      if (k === 1) {
        klPlay(a > .6, a < .05);
        if (a > .5) el.classList.add("stuck"); else if (a < .05) el.classList.remove("stuck");   // the CREATIVE stickers
      }
      // each step's words play once as it comes up (.on), and are set back once it has gone
      if (a > .5) { if (!el._lit) { el._lit = true; el.classList.add("on"); beatOn(el, k); } }
      else if (a < .05 && el._lit) { el._lit = false; el.classList.remove("on"); beatOff(el); }
    });
    // the film dims once the "creative agency" step has been read (see .films.dim), and stays dimmed for the steps after
    if (filmsEl) { if (b > 1.3 || $(".beat-who.stuck")) filmsEl.classList.add("dim"); else if (b < .3) filmsEl.classList.remove("dim"); }
  }

  /* ---------------------------------------------------------
     Where we are: a small dotted map under "a creative agency". On
     arriving it plays once by itself: the world with a dot on Kuala
     Lumpur, closer on Malaysia, closer on the dot, then the city's
     skyline rises and the words come up.
     --------------------------------------------------------- */
  const klMap = $("#klMap"), klWho = klMap && klMap.closest(".beat-who");
  const klFlag = klWho && $(".kl-flag", klWho), klDot = klWho && $(".ag-dot", klWho);
  const merc = (lat) => -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  const KL = [101.69, merc(3.14)], MY = [102.3, merc(5.4)];   // Kuala Lumpur; the middle of the peninsula
  let klCv = null, klG = null, klDots = [], klInk = null, klCam = 0, klS = -99, klRaf = 0, klT0 = 0, klOn = false;
  const KL_WAIT = 2.05;   // the words are read first (A, CREATIVE, AGENCY, FROM), the map comes in, the pin drops; then it moves
  const KL_RATE = 1.4;    // and how fast it then plays, against the times written below
  function klViews(W, H) {
    return W / H < 1.8
      ? [{ x: 62, y: merc(14), w: 270 }, { x: 108.4, y: merc(3.8), w: 24 }, { x: KL[0], y: KL[1], w: 1.4 }]
      : [{ x: 18, y: merc(14), w: 360 }, { x: 109.4, y: merc(3.8), w: 33 }, { x: KL[0], y: KL[1], w: 1.4 }];
  }
  // the pin's journey in time: on the full stop, off to Malaysia, the map closes in,
  // a hop to Kuala Lumpur, the map closes in on the city and the pin drops away,
  // then it's back on the full stop
  const klCamAt = (s) => s < 1.45 ? 0 : s < 2.55 ? smooth((s - 1.45) / 1.1) : s < 3.3 ? 1 : s < 4.3 ? 1 + smooth((s - 3.3) / 1) : 2;
  function klDraw() {
    if (!klMap) return;
    const W = klMap.clientWidth, H = klMap.clientHeight, V = klViews(W, H);
    const t = clamp(klCam, 0, 2), k = Math.min(1, Math.floor(t)), u = smooth(t - k);
    const A = V[k], B = V[k + 1];
    // zoom at an even pace: the width shrinks geometrically, while the place being
    // zoomed into slides steadily from where it was to the middle
    const w = A.w * Math.pow(B.w / A.w, u), g = (1 - u) * w / A.w;
    const cx = B.x - (B.x - A.x) * g, cy = B.y - (B.y - A.y) * g, h = w * H / W;
    if (klCv) {
      // the world's coarse dots hand over to the fine ones round Malaysia, which go as the city rises
      const near = smooth(clamp((t - .42) / .3, 0, 1));
      klPaint(W, H, cx - w / 2, cy - h / 2, w, h, { world: 1 - near, near: near * (1 - smooth(clamp((t - 1.3) / .4, 0, 1))) });
    }
    klPlace((p) => [(p[0] - cx + w / 2) / w * W, (p[1] - cy + h / 2) / h * H]);
  }
  /* The map is some 15,000 dots. They are painted on a canvas, and only those in view: as one SVG shape, Safari
     drew every one of them again for each frame of the zoom and each time the step came or went, and the whole
     page stood still for most of a second while it did.
     x0, y0, w, h: the part of the map in view (the file's own units); alpha: how strongly each layer shows. */
  function klPaint(W, H, x0, y0, w, h, alpha) {
    const dpr = Math.min(devicePixelRatio || 1, 3), cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    const key = [cw, ch, x0.toFixed(4), y0.toFixed(4), w.toFixed(4), alpha.world.toFixed(3), alpha.near.toFixed(3), klInk.key].join();
    if (key === klCv._key) return;   // the same picture: nothing to paint
    klCv._key = key;
    if (klCv.width !== cw || klCv.height !== ch) { klCv.width = cw; klCv.height = ch; }
    const g = klG, k = cw / w;       // canvas pixels to one unit of the map
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch);
    // top to bottom the dots go from the accent to a faint ink, as the file's own gradient did
    const fade = g.createLinearGradient(0, (-129.1 - y0) * k, 0, (67.9 - y0) * k);
    fade.addColorStop(0, klInk.accent); fade.addColorStop(.27, klInk.accent); fade.addColorStop(.78, klInk.faint); fade.addColorStop(1, klInk.faint);
    for (const L of klDots) {
      const a = alpha[L.layer];
      if (a < .004) continue;
      const r = L.sw / 2 * k, m = L.sw / 2, x1 = x0 + w + m, y1 = y0 + h + m, xa = x0 - m, ya = y0 - m, P = L.pts;
      g.globalAlpha = a; g.fillStyle = L.my ? klInk.accent : fade;
      g.beginPath();
      for (let i = 0; i < P.length; i += 2) {
        const x = P[i], y = P[i + 1];
        if (x < xa || x > x1 || y < ya || y > y1) continue;
        const px = (x - x0) * k, py = (y - y0) * k;
        g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.2832);
      }
      g.fill();
    }
    g.globalAlpha = 1;
  }
  /** the two colours the dots are drawn in, read from the theme (and again when the theme changes) */
  function klColors() {
    const probe = document.createElement("i");
    probe.style.cssText = "position:absolute;visibility:hidden;color:var(--ink)"; klMap.append(probe);
    const rgb = (getComputedStyle(probe).color.match(/[\d.]+/g) || [18, 18, 18]).slice(0, 3).join(",");
    probe.style.color = "var(--teal-deep)";
    const accent = getComputedStyle(probe).color;
    probe.remove();
    klInk = { accent, faint: `rgba(${rgb},.25)`, key: accent + rgb };
  }
  function klPlace(onMap) {
    if (!klFlag) return;
    // everything in the step's own pixels (it may be part-way through a scale as it arrives)
    const r = klWho.getBoundingClientRect(), f = r.width / klWho.offsetWidth || 1;
    const d = klDot.getBoundingClientRect(), m = klMap.getBoundingClientRect();
    const fw = klFlag.offsetWidth, fh = klFlag.offsetHeight;
    const stop = [(d.left + d.width / 2 - r.left) / f, (d.bottom - r.top) / f], big = d.width / f / fw;
    const at = (p) => { const q = onMap(p); return [(m.left - r.left) / f + q[0], (m.top - r.top) / f + q[1]]; };
    const my = at(MY), kl = at(KL), s = klS;
    const fly = (p, q, v, lift) => [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v - Math.sin(Math.PI * v) * lift];
    let pos = stop, sc = big, op = 1, landed = false;
    if (s < .45) {
      // the full stop drops in once AGENCY has been read
      const v = clamp((s + .45) / .45, 0, 1);
      op = v; sc = big * (v < 1 ? .4 + .6 * (1 - Math.pow(1 - v, 3)) + Math.sin(v * Math.PI) * .12 : 1);
    } else if (s < 4.6) {
      const v1 = smooth(clamp((s - .45) / .85, 0, 1)), v2 = smooth(clamp((s - 2.75) / .45, 0, 1));
      if (s < 1.3) { pos = fly(stop, my, v1, Math.min(140, Math.hypot(my[0] - stop[0], my[1] - stop[1]) * .45)); sc = big + (1 - big) * v1; }
      else if (s < 2.75) { pos = my; sc = 1; landed = true; }
      else if (s < 3.2) { pos = fly(my, kl, v2, 34); sc = 1; }
      else { pos = kl; sc = 1 + .35 * smooth(clamp((s - 3.3) / .9, 0, 1)); op = 1 - smooth(clamp((s - 3.85) / .35, 0, 1)); landed = s < 3.9; }
    } else if (s >= 4.6) {
      // back on the full stop: it drops in
      const v = clamp((s - 4.6) / .45, 0, 1);
      op = v; sc = big * (v < 1 ? .4 + .6 * (1 - Math.pow(1 - v, 3)) + Math.sin(v * Math.PI) * .12 : 1);
    }
    klFlag.style.transform = `translate3d(${(pos[0] - fw / 2).toFixed(1)}px, ${(pos[1] - fh).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
    klFlag.style.opacity = op.toFixed(3);
    klFlag.classList.toggle("landed", landed);
  }
  function klStep(now) {
    klS = ((now - klT0) / 1000 - KL_WAIT) * (now - klT0 > KL_WAIT * 1000 ? KL_RATE : 1);
    klCam = klCamAt(klS);
    klDraw();
    klMap.classList.toggle("city", klS > 4.05);
    // the place is named as the map gets there: Malaysia, then Kuala Lumpur
    klMap.classList.toggle("say-my", klS > 2.05);   // and it stays: Kuala Lumpur joins it
    klMap.classList.toggle("say-kl", klS >= 3.15);
    klRaf = klS < 5.1 ? requestAnimationFrame(klStep) : 0;
  }
  function klPlay(on, gone) {
    if (!klMap) return;
    if (on && !klOn) {
      klOn = true;
      if (reduced) { klCam = 2; klS = 99; klDraw(); klMap.classList.add("city", "say-my", "say-kl"); return; }
      klT0 = performance.now();
      cancelAnimationFrame(klRaf); klRaf = requestAnimationFrame(klStep);
    } else if (gone && klOn) {
      klOn = false;
      cancelAnimationFrame(klRaf); klRaf = 0;
      klCam = 0; klS = -99; klMap.classList.remove("city", "say-my", "say-kl"); klDraw();
    } else if (!klRaf) klDraw();   // keep the pin on its full stop while the step moves in and out
  }
  if (klMap) {
    // the map's dots are fetched once the page is up, so the first screen isn't kept waiting
    setTimeout(() => fetch("media/map/world.svg").then((r) => r.text()).then((txt) => {
      // the file is an SVG of dots ("M x y h0" each), in two layers; only the dots' places are taken from it
      const layers = txt.split(/<g class="dots-/).slice(1);
      for (const part of layers) {
        const layer = part.slice(0, part.indexOf('"'));
        for (const m of part.matchAll(/<path class="dots( my)?" stroke-width="([\d.]+)" d="([^"]*)"/g)) {
          const nums = m[3].match(/-?\d*\.?\d+/g) || [], pts = new Float32Array(Math.floor(nums.length / 3) * 2);
          for (let i = 0, j = 0; i + 2 < nums.length; i += 3) { pts[j++] = +nums[i]; pts[j++] = +nums[i + 1]; }   // x, y, then the 0 of "h0"
          klDots.push({ layer, my: !!m[1], sw: +m[2], pts });
        }
      }
      const cv = document.createElement("canvas");
      cv.className = "kl-svg"; cv.setAttribute("aria-hidden", "true");
      klG = cv.getContext("2d"); klColors();
      klMap.prepend(cv); klCv = cv;
      klDraw();
    }).catch(() => {}), 1200);
    onResize(klDraw);
    new MutationObserver(() => requestAnimationFrame(() => { if (klCv) { klColors(); klDraw(); } })).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  /* ---------------------------------------------------------
     Client globe: a slowly turning globe of stars with Zero Creation at
     its heart. It is drawn on two layers, one behind the mark and one in
     front of it, so the stars round the back pass behind it and the ones
     round the front pass in front. Each client is a dot on the globe
     carrying its logo. It keeps turning beside the words; one swipe on goes
     straight to the work, and the swipe sets the globe spinning, a few quick
     turns that slow back down to its own pace.
     --------------------------------------------------------- */
  const clientsSec = $("#clients");
  const globe = $("#globe");                       // where the globe sits
  const spinPin = $(".spin-pin", clientsSec), sky = $("#sky", clientsSec), clientsCopy = $(".clients-copy", clientsSec);
  const backCv = $(".sky-back", sky), frontCv = $(".sky-front", sky);
  const backG = backCv.getContext("2d"), frontG = frontCv.getContext("2d");
  const coreEl = $(".globe-core", sky);
  const nodes = $$(".node", sky).map((el) => {
    const la = +el.dataset.lat * Math.PI / 180, lo = +el.dataset.lon * Math.PI / 180;
    return { el, p: [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)] };
  });
  const slot = $("#slot");
  const slotText = $("#slotText");
  const SLOT_COPY = "Your logo\nhere";
  // a fixed random sequence, so the sky is the same on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  // a colour for each speck: nearly all the ink, one in ten the accent
  const hue = () => (rnd() < .9 ? 0 : 1);
  // the stars: spread over the globe (a Fibonacci sphere, nudged so it doesn't look like a grid)
  const STARS = (() => {
    const n = LITE.matches ? 300 : 560, out = [], ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), t = i * ga;
      let p = [Math.cos(t) * r + (rnd() - .5) * .16, y + (rnd() - .5) * .16, Math.sin(t) * r + (rnd() - .5) * .16];
      const l = Math.hypot(...p); p = p.map((v) => v / l);
      out.push({ p, size: .9 + rnd() * rnd() * 2, tw: rnd() * 6.28, bright: rnd() < .42, c: hue() });
    }
    return out;
  })();
  // dust: fine specks floating in and around the globe, at every depth
  const DUST = Array.from({ length: LITE.matches ? 340 : 720 }, () => {
    const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, r = .3 + rnd() ** .7 * 1.1, s = Math.sqrt(1 - u * u);
    return { p: [Math.cos(t) * s * r, u * r * .9, Math.sin(t) * s * r], size: .7 + rnd() * rnd() * 2, tw: rnd() * 6.28, sp: .6 + rnd() * 1.8, c: hue() };
  });

  const TILT = -.3;                               // we look at it a little from above
  const G3 = { W: 0, H: 0, size: 0, dpr: 1, cx0: 0, cy0: 0, R0: 0, flat: null,
               spin: 0, vel: 0, cLast: 0, wake: 0, woke: false, ink: "#000", hl: "#f00", raf: 0, t: 0 };
  function globeColors() {
    const cs = getComputedStyle(sky);
    G3.ink = cs.getPropertyValue("--ink").trim() || "#121212";
    G3.hl = cs.getPropertyValue("--hl").trim() || "#2bb39f";
    G3.pal = [G3.ink, G3.hl];
  }
  new MutationObserver(() => requestAnimationFrame(globeColors)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  function sizeGlobe() {
    const W = spinPin.clientWidth, H = spinPin.clientHeight, s = globe.clientWidth;
    if (!W || !H || !s) return;
    const pr = spinPin.getBoundingClientRect(), gr = globe.getBoundingClientRect();
    Object.assign(G3, { W, H, size: s, R0: s * .42, cx0: gr.left - pr.left + gr.width / 2, cy0: gr.top - pr.top + gr.height / 2 });
    let dpr = Math.min(2, devicePixelRatio || 1);
    if (W * H * dpr * dpr > 5e6) dpr = Math.sqrt(5e6 / (W * H));    // two full-page layers: keep them light
    G3.dpr = dpr;
    for (const cv of [backCv, frontCv]) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    sky.style.setProperty("--g", s + "px");
    globeColors();
    drawGlobe();
  }
  /** a point on the unit globe → where it lands on the page and how near it is (z: -1 back … 1 front) */
  function project(p, th) {
    const c = Math.cos(th), s = Math.sin(th), ct = Math.cos(TILT), st = Math.sin(TILT);
    const x = p[0] * c + p[2] * s, z0 = -p[0] * s + p[2] * c;
    const y = p[1] * ct - z0 * st, z = p[1] * st + z0 * ct;
    const k = 4 / (4 - z);
    return [G3.cx0 + x * G3.R0 * k, G3.cy0 - y * G3.R0 * k, z, k];
  }
  function drawGlobe(dt = 0) {
    if (!G3.size) return;
    const th = G3.spin, w = clamp(G3.wake, 0, 1), { W, H } = G3;
    G3.t += dt;
    for (const g of [backG, frontG]) { g.setTransform(G3.dpr, 0, 0, G3.dpr, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = G3.ink; g.strokeStyle = G3.ink; }
    const lay = (z) => (z > 0 ? frontG : backG), pal = G3.pal || [G3.ink];
    // a faint dotted grid of latitudes and longitudes; no rim
    const steps = LITE.matches ? 56 : 84;
    const dot = (q) => { const g = lay(q[2]); g.fillStyle = G3.ink; g.globalAlpha = q[2] > 0 ? .1 + .16 * q[2] : .05; g.fillRect(q[0] - .6, q[1] - .6, 1.2, 1.2); };
    for (const lat of [-60, -30, 0, 30, 60]) {
      const la = lat * Math.PI / 180, cl = Math.cos(la), sl = Math.sin(la);
      for (let i = 0; i < steps; i++) { const a = i / steps * Math.PI * 2; dot(project([cl * Math.sin(a), sl, cl * Math.cos(a)], th)); }
    }
    for (let lo = 0; lo < 180; lo += 30) {
      const a = lo * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a);
      for (let i = 0; i < steps; i++) { const b = i / steps * Math.PI * 2, cb = Math.cos(b); dot(project([cb * sa, Math.sin(b), cb * ca], th)); }
    }
    // dust turns a little slower than the globe, so the layers slide past each other
    for (const d of DUST) {
      const q = project(d.p, th * .7), f = clamp((q[2] + 1.4) / 2.8, 0, 1), g = lay(q[2]), sz = d.size * q[3];
      g.fillStyle = pal[d.c % pal.length];
      g.globalAlpha = (.12 + .5 * f) * (.55 + .45 * Math.sin(G3.t * d.sp + d.tw)) * (.4 + .6 * w);
      g.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz);
    }
    // the stars
    STARS.forEach((st) => {
      const q = project(st.p, th), g = lay(q[2]), tw = reduced ? 1 : .6 + .4 * Math.sin(G3.t * 1.7 + st.tw);
      g.fillStyle = pal[st.c % pal.length];
      g.globalAlpha = (q[2] > 0 ? .35 + .55 * q[2] : .14) * (.4 + .6 * w) * tw;
      g.beginPath(); g.arc(q[0], q[1], st.size * (q[2] > 0 ? 1 : .7) * q[3] * (st.bright ? 1.25 : 1), 0, Math.PI * 2); g.fill();
    });
    backG.globalAlpha = frontG.globalAlpha = 1;
    // Zero Creation at the heart of it
    coreEl.style.transform = `translate3d(${G3.cx0.toFixed(1)}px, ${G3.cy0.toFixed(1)}px, 0) translate(-50%, -50%)`;
    // every client: a dot with its logo, popping up one after another as the globe wakes;
    // smaller, fainter and behind the middle when it's round the back
    nodes.forEach((n, i) => {
      const q = project(n.p, th), z = q[2], f = (z + 1) / 2, x = q[0], y = q[1];
      const wi = clamp(w * (nodes.length + 1.5) - i, 0, 1), pop = wi < 1 ? 1 - (1 - wi) ** 3 * (1 - 2.2 * wi) : 1;
      const sc = (.55 + .45 * f) * q[3] * pop, op = (.32 + .68 * f ** 1.2) * clamp(wi * 2, 0, 1);
      n.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${Math.max(0, sc).toFixed(3)})`;
      n.el.style.opacity = op.toFixed(3);
      n.el.style.zIndex = String(Math.round(50 + z * 40));
      n.el.classList.toggle("back", z < -.15);
    });
  }
  let lastT = 0;
  function globeLoop(now) {
    G3.raf = 0;
    const dt = Math.min(.05, lastT ? (now - lastT) / 1000 : 0); lastT = now;
    const n = NAT.get(clientsSec), vt = viewTop(clientsSec);
    const onScreen = vt < VH && vt + (n ? n.h : VH) > 0 && (clientsSec._cover || 0) < 1;
    if (!onScreen) { lastT = 0; return; }
    // it turns on its own at one steady speed (a turn every 20 s). Swiping on to the work
    // sets it spinning: a kick of a couple of quick turns that slows back down to its own pace
    // (and if you come back before it has, it's still winding down)
    const p = clientsSec._cover || 0;                             // how far the work has come up over it
    if (!reduced && p > .01 && G3.cLast <= .01) G3.vel += 13;     // ≈ 2 turns in all
    G3.cLast = p;
    if (!reduced) G3.spin += dt * (.314 + G3.vel);
    G3.vel *= Math.exp(-dt / .9);
    if (G3.woke && G3.wake < 1) G3.wake = Math.min(1, G3.wake + dt / 1.6);
    drawGlobe(dt);
    G3.raf = requestAnimationFrame(globeLoop);
  }
  function runGlobe() { if (!G3.raf) G3.raf = requestAnimationFrame(globeLoop); }
  /** the client dots pop up one after another (at once when skipping ahead) */
  function wakeGlobe(now) {
    G3.woke = true;
    if (now || reduced) G3.wake = 1;
    $$("[data-logo]", sky).forEach((l) => l.classList.add("lit"));
    runGlobe();
  }
  sizeGlobe();
  const globeRO = new ResizeObserver(sizeGlobe);
  globeRO.observe(globe); globeRO.observe(spinPin);
  // the globe can move without changing size (the words beside it settle as the fonts load)
  globeRO.observe(clientsCopy);
  document.fonts?.ready.then(sizeGlobe);

  /* ---------------------------------------------------------
     Section scripts
     --------------------------------------------------------- */
  const played = new Set();
  const us = (sec) => $$(".u", sec).sort((a, b) => a.dataset.u - b.dataset.u);

  function restPoint(sec) {
    if (sec.id === "clients") { const r = docRect(coreEl); return [r.right - r.width * .14, r.bottom - r.height * .12]; }
    if (sec.id === "work") { const r = docRect($(".screen", phoneEls[1])); return [r.left + r.width * .72, r.top + r.height * .62]; }
    const list = us(sec);
    const last = list[list.length - 1];
    if (!last) { const r = docRect(sec); return [r.left + r.width * .7, r.top + r.height * .6]; }
    const r = docRect(last);
    return [r.right + 4, r.bottom + 6];
  }

  /** put a section into its finished state (used when the visitor scrolls past mid-animation) */
  /** FROM Zer0 (contact): the film reel drops out of the sky onto the M of FROM (which gives a
      little under it), bounces twice, rolls off the M and along the line, paying out its film as
      it turns. The strip lies down behind it and curls up into "Zer", written in one line, and it
      still runs into the reel when the reel stops in the 0's place. */
  const zer0 = $(".zer0");
  if (zer0 && !reduced) zer0.classList.add("pre");
  // "Zer" as one stroke, in units of the cap height (100) from the left of the word with the
  // baseline at 0; after the r it runs straight along the line into the reel's side
  const ZER_D = "M4 -78 C6 -96 30 -102 48 -95 C62 -90 70 -92 77 -98 C81 -101 81 -96 78 -92 C62 -68 34 -32 15 -7 C11 -2 15 3 22 0 C34 -8 42 -5 50 0 C58 6 70 -2 80 -8 C94 -16 110 -36 104 -50 C98 -60 82 -50 84 -30 C86 -10 100 0 114 -2 C124 -4 132 -14 138 -24 C142 -34 146 -48 150 -56 C154 -50 160 -44 166 -48 C170 -50 170 -40 168 -30 C166 -16 169 0 184 0 L250 0";
  const ZK = .00685;   // one unit in em (the cap height is .685em)
  // the strip's points in the word's own pixels, one every ~3px along the writing, and how it lies
  // at each: a signed width, + its front, - its back, near 0 where it has turned onto its edge
  function zPts() {
    const svg = $(".zline", zer0), zr = $(".zr", zer0), z0 = $(".z0", zer0);
    if (!svg || !zr || !z0) return null;
    const fs = parseFloat(getComputedStyle(zer0).fontSize), W = zer0.offsetWidth, H = zer0.offsetHeight;
    const k = ZK * fs, ox = zr.offsetLeft, oy = z0.offsetTop + z0.offsetHeight - .1375 * fs;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
    let src = $(".zsrc", svg);
    if (!src) { src = document.createElementNS("http://www.w3.org/2000/svg", "path"); src.setAttribute("class", "zsrc"); src.setAttribute("d", ZER_D); svg.appendChild(src); }
    const Lu = src.getTotalLength(), n = Math.max(40, Math.ceil(Lu * k / 3)), pts = [], xs = [];
    const fw = Math.max(11, .17 * fs);   // the film's full width
    // above the line the writing is pressed down a touch, so the film's top edge is level with FROM's top
    const top = (100 + fw / 2 / k) / 100;
    for (let i = 0; i <= n; i++) { const q = src.getPointAtLength(Lu * i / n); xs.push(q.x); pts.push([ox + q.x * k, oy + (q.y < 0 ? q.y / top : q.y) * k]); }
    // flat to the page on the downstrokes, turned onto its edge on the hairlines going up and across
    let w = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], ty = dy / (Math.hypot(dx, dy) || 1);
      return Math.min(1, Math.max(0, (ty + .3) / .95)) ** .9;
    });
    for (let pass = 0; pass < 3; pass++) w = w.map((v, i) => (w[Math.max(0, i - 2)] + w[Math.max(0, i - 1)] + v + w[Math.min(n, i + 1)] + w[Math.min(n, i + 2)]) / 5);
    // the r's tail runs straight along the line into the reel's side, turning onto its edge as it goes in
    w = w.map((v, i) => { const u = Math.min(1, Math.max(0, (xs[i] - 176) / 32)) * (i > n * .8 ? 1 : 0); return v * (1 - u * u * (3 - 2 * u)); });
    // each time it goes over onto its edge it comes back down on its other face
    let s = 1, thin = false;
    const c = w.map((v) => { if (v < .1) thin = true; else if (thin) { thin = false; s = -s; } return s * v; });
    const zi = c.slice(0, n * .3 | 0).reduce((b, v, i) => Math.abs(v) > Math.abs(c[b]) ? i : b, 0);
    if (c[zi] < 0) c.forEach((v, i) => (c[i] = -v));   // the Z's long stroke shows the film's front
    const [line, back, front, holes] = ["fl", "fk", "ff", "fh"].map((cl) => $("." + cl, svg));
    line.style.strokeWidth = Math.max(1.2, .012 * fs);
    return { pts, c, fw, ds: Lu * k / n, paths: { line, back, front, holes } };
  }
  // the film as drawn: a ribbon either side of its line, front and back faces apart, and its holes
  function zDraw(z, pts, cs) {
    const N = pts.length, f = (v) => v.toFixed(1);
    if (N < 2) { Object.values(z.paths).forEach((p) => p.setAttribute("d", "")); return; }
    const nx = [], ny = [];
    for (let i = 0; i < N; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      nx.push(-dy / l); ny.push(dx / l);
    }
    const h = cs.map((v) => z.fw / 2 * Math.abs(v));
    let dF = "", dB = "";
    for (let i = 0; i < N - 1;) {
      let j = i + 1;
      while (j < N - 1 && (cs[j] >= 0) === (cs[i] >= 0)) j++;
      let d = "M";
      for (let q = i; q <= j; q++) d += `${f(pts[q][0] + nx[q] * h[q])} ${f(pts[q][1] + ny[q] * h[q])}L`;
      for (let q = j; q >= i; q--) d += `${f(pts[q][0] - nx[q] * h[q])} ${f(pts[q][1] - ny[q] * h[q])}${q > i ? "L" : "Z"}`;
      if (cs[i] >= 0) dF += d; else dB += d;
      i = j;
    }
    // sprocket holes in a row down each side, riding with the film; they narrow as it turns
    let dH = "";
    const per = .42 * z.fw / z.ds;   // one hole every so many points
    for (let m = per / 2; m < N - 1; m += per) {
      const i = Math.floor(m), u = m - i, cv = cs[i] + (cs[i + 1] - cs[i]) * u, a = Math.abs(cv);
      if (a < .3) continue;
      const px = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, py = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u;
      const ex = nx[i], ey = ny[i], tx = ey, ty = -ex, hh = z.fw / 2 * a;
      const along = .09 * z.fw, across = .09 * z.fw * a;
      for (const sd of [-1, 1]) {
        const cx = px + ex * hh * .68 * sd, cy = py + ey * hh * .68 * sd;
        dH += `M${f(cx - tx * along - ex * across)} ${f(cy - ty * along - ey * across)}L${f(cx + tx * along - ex * across)} ${f(cy + ty * along - ey * across)}` +
              `L${f(cx + tx * along + ex * across)} ${f(cy + ty * along + ey * across)}L${f(cx - tx * along + ex * across)} ${f(cy - ty * along + ey * across)}Z`;
      }
    }
    z.paths.line.setAttribute("d", "M" + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L"));
    z.paths.front.setAttribute("d", dF); z.paths.back.setAttribute("d", dB); z.paths.holes.setAttribute("d", dH);
  }
  function zDone() {
    const z = zPts();
    if (z) zDraw(z, z.pts, z.c);
    zer0.classList.remove("pre", "fly"); zer0.classList.add("zdone");
  }
  if (zer0 && reduced) (document.fonts ? document.fonts.ready : Promise.resolve()).then(zDone);
  onResize(() => { if (zer0 && zer0.classList.contains("zdone")) zDone(); });
  function rollZero(sec) {
    if (!zer0 || reduced) return;
    const z0 = $(".z0", zer0), reel = $(".reel", z0);
    const from = zer0.previousElementSibling, fm = $(".fm", from);
    cancelAnimationFrame(zer0._raf);
    z0.style.transform = ""; if (fm) fm.style.transform = "";
    zer0.classList.remove("zdone");
    const z = zPts();
    if (!z || !fm) { zDone(); return; }
    // where the reel rests, and the M it lands on (FROM is drawn stretched 1.12 tall about its middle)
    const zb = zer0.getBoundingClientRect(), rb = reel.getBoundingClientRect(), r = rb.width / 2;
    const cx0 = rb.left + r, cy0 = rb.top + r, cxRel = cx0 - zb.left, baseY = z.pts[z.pts.length - 1][1];
    const mb = fm.getBoundingClientRect(), fb = from.getBoundingClientRect(), fcs = getComputedStyle(from);
    const ffs = parseFloat(fcs.fontSize), sc = new DOMMatrix(fcs.transform === "none" ? undefined : fcs.transform).d || 1;
    const g = (zPts.cv || (zPts.cv = document.createElement("canvas"))).getContext("2d"); g.font = `400 ${ffs}px ${fcs.fontFamily}`;
    const m = g.measureText("M"), asc = m.fontBoundingBoxAscent ?? ffs * .8, dsc = m.fontBoundingBoxDescent ?? ffs * .2;
    const mid = (fb.top + fb.bottom) / 2, h = fb.height / sc, top = mid - h / 2;
    const capTop = mid + (top + (h - asc - dsc) / 2 + asc - m.actualBoundingBoxAscent - mid) * sc;
    // the reel's path, as offsets of its centre from where it rests
    const xL = (mb.left + mb.right) / 2 - cx0, yL = capTop - r - cy0;     // sitting on the M
    const y0 = -(cy0 + r + 40);                                            // out of sight above
    const xE = mb.right - cx0 + r * .15;                                   // tipping off the M
    const T1 = 520, B1 = 250, B2 = 150, P = 130, R1 = 320, F = 260, TAU = 380;
    const v = 2 * (xE - xL) / R1, drop = -yL, xF = xE + v * F;
    const D3 = Math.max(1, -xF), T3 = Math.min(1500, Math.max(1100, 2 * D3 / Math.max(v, .05)));
    const h1 = r * .5, h2 = r * .18;
    const t1 = T1, t2 = t1 + B1, t3 = t2 + B2, t4 = t3 + P, t5 = t4 + R1, t6 = t5 + F, t7 = t6 + T3, t8 = t7 + TAU;
    // the M gives under each landing: it dips, springs back a touch past, and settles
    const capH = m.actualBoundingBoxAscent * sc;
    const give = (t) => {
      let s = 0;
      for (const [t0, a] of [[t1, 1], [t2, .55], [t3, .25]]) {
        const d = t - t0;
        if (d >= 0 && d < 480) s += a * Math.sin(d / 150 * Math.PI) * Math.exp(-d / 170);
      }
      return s;
    };
    // it turns as it rolls, by just so much that it stops the way it sits at rest (its spokes repeat
    // every 60deg), so nothing jumps when the animation lets go of it
    const turn = -xL / r * 180 / Math.PI, spin = (Math.round(turn / 60) * 60 || 60) / (turn || 1) / r * 180 / Math.PI;
    const sq = (dt) => dt >= 0 && dt < 110 ? Math.sin(dt / 110 * Math.PI) : 0;   // a squash as it hits
    const at = (t) => {
      let x = xL, y = yL, k = 0;
      if (t < t1) { const u = t / T1; y = y0 + (yL - y0) * u * u; }
      else if (t < t2) { const s = (t - t1) / B1; y = yL - h1 * 4 * s * (1 - s); k = sq(t - t1); }
      else if (t < t3) { const s = (t - t2) / B2; y = yL - h2 * 4 * s * (1 - s); k = sq(t - t2) * .6; }
      else if (t < t4) { k = sq(t - t3) * .35; }
      else if (t < t5) { const s = (t - t4) / R1; x = xL + (xE - xL) * s * s; }
      else if (t < t6) { const s = t - t5; x = xE + v * s; y = yL + drop * (s / F) ** 2; }
      else if (t < t7) { const s = (t - t6) / T3; x = xF + D3 * (1 - (1 - s) ** 2); y = 0; k = sq(t - t6) * .5; }
      else { x = 0; y = 0; }
      return { x, y, k };
    };
    // the film comes off the reel's foot as it rolls, the start of "Zer" first, and lies there
    // a moment before springing up into its place in the writing
    const n = z.pts.length - 1, rel = z.pts.map((_, i) => t6 + T3 * i / n), Q = rel.map((tr) => [cxRel + at(tr).x, baseY]);
    const back = (u) => 1 + 2.3 * (u - 1) ** 3 + 1.3 * (u - 1) ** 2;
    // it comes off the side of the reel on its edge, opens face up along the line, and twists to
    // how it lies in the writing as it springs into place
    const sm = (u) => u * u * (3 - 2 * u);
    const film = (t, x) => {
      const out = [], cs = [];
      if (t < t6) return [out, cs];
      for (let i = 0; i <= n && rel[i] <= t; i++) {
        const v = Math.min(1, (t - rel[i]) / TAU), e = back(v), a = sm(Math.min(1, (t - rel[i]) / 180)), [px, py] = z.pts[i], [qx, qy] = Q[i];
        out.push([qx + (px - qx) * e, qy + (py - qy) * e]);
        cs.push(a + (z.c[i] - a) * sm(v));
      }
      if (t < t7) { out.push([cxRel + x, baseY]); cs.push(0); }   // and on its edge into the reel's side
      return [out, cs];
    };
    const frame = (t) => {
      const { x, y: yb, k } = at(t), rot = (x - xL) * spin;
      const gv = t < t5 ? give(t) : 0;
      fm.style.transform = gv ? `scaleY(${(1 - .1 * gv).toFixed(4)})` : "";
      const y = yb + (t < t5 ? capH * .1 * Math.max(0, gv) : 0);   // riding the M down as it gives
      const sx = 1 + .12 * k, sy = 1 - .14 * k;
      z0.style.transform = `translate(${x.toFixed(1)}px, ${(y + r * (1 - sy)).toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      zDraw(z, ...film(t, x));
    };
    zer0.classList.remove("pre"); zer0.classList.add("fly");
    const T0 = performance.now();
    frame(0);
    const loop = (now) => {
      const t = now - T0;
      if (t >= t8) { z0.style.transform = ""; fm.style.transform = ""; zDone(); return; }
      frame(t); zer0._raf = requestAnimationFrame(loop);
    };
    zer0._raf = requestAnimationFrame(loop);
  }
  function complete(sec) {
    us(sec).forEach((el) => { el.style.setProperty("--u", 1); el.classList.add("bold"); });
    sec.classList.add("done");
    $$(".phones", sec).forEach((p) => p.classList.add("show"));
    $$("[data-count]", sec).forEach((b) => (b.textContent = b.dataset.count));
    if (sec.id === "clients") {
      sec.classList.add("said");
      wakeGlobe(true);
      slotText.textContent = SLOT_COPY; slotText.classList.remove("typing");
    }
    if (sec.id === "team") {
      // the people rise first, then the light comes on (at once on portrait screens)
      const later = !reduced && !sec.classList.contains("steps") && !sec.classList.contains("risen");
      sec.classList.add("risen"); sec.classList.remove("await-head");
      if (later) setTimeout(() => sec.classList.remove("lights-off"), 1150); else sec.classList.remove("lights-off");
      fitDreams(); sec.classList.remove("dreams-intro"); sec.classList.add("dreaming", "letters-drop");
      $$("#dreams i").forEach((i) => i.getAnimations().forEach((a) => a.finish()));
      stopQuakes();
    }
    if (sec.id === "gallery") typeDone(sec);
    if (sec.id === "work" && !statsShown) { statsShown = true; showStats(CLIENTS[Math.max(0, wi)], false); }
    played.add(sec.id);
  }

  /* the gallery's title is typed on a letter at a time: it is cut into letters here and put back whole when done */
  const galSec = $("#gallery"), typed = [];
  if (galSec && !reduced) {
    const cut = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 1) { if (n.tagName !== "BR") cut(n); continue; }
        if (n.nodeType !== 3 || !n.textContent.trim()) continue;
        typed.push([node, n.textContent]);
        const f = document.createDocumentFragment();
        for (const ch of n.textContent) {
          if (ch === " ") { f.append(" "); continue; }
          const s = document.createElement("span"); s.className = "ch"; s.textContent = ch; f.append(s);
        }
        n.replaceWith(f);
      }
    };
    cut($(".head", galSec));
    galSec.classList.add("pre-type");
  }
  function typeDone(sec) {
    if (!sec.classList.contains("pre-type")) return;
    sec.classList.remove("pre-type");
    for (const [el, text] of typed) el.textContent = text;
  }
  // the postmark on the contact page carries today's date
  const pmDay = $(".pc-cancel .day"), pmYr = $(".pc-cancel .yr");
  if (pmDay && pmYr) {
    const d = new Date();
    pmDay.textContent = `${String(d.getDate()).padStart(2, "0")} ${["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()]}`;
    pmYr.textContent = d.getFullYear();
  }
  const csDate = $(".cs-date");
  if (csDate) csDate.textContent = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  const scripts = {
    async about(c, sec) {
      setTag("Zero Creation");
      // on the first visit the film strips shoot across first and the title rises after them
      if (!reduced && performance.now() - bootAt < 2950) await wait(c, 2950 - (performance.now() - bootAt));
      // the guide draws ZER0.'s underline, left to right
      const u = $(".u", sec), fs = parseFloat(getComputedStyle(u).fontSize);
      const r = docRect(u), h = Math.max(4, fs * .075), y = r.bottom + fs * .04 - h / 2;
      await wait(c, 150);
      await moveTo(c, r.left, y, 700);
      await press(c);
      await tween(c, 1100, (e) => { u.style.setProperty("--u", e.toFixed(4)); place(r.left + r.width * e, y); }, easeInOut);
      u.style.setProperty("--u", 1);
      setTimeout(playInf, 500);   // and its 0 turns over into an infinity sign, for "Infinite Stories"
      const [x, y2] = restPoint(sec);
      await moveTo(c, x, y2, 450);
    },

    async clients(c, sec) {
      setTag("Zero Creation");
      sec.classList.add("done", "said");   // the line under the title plays out (CSS)
      // click Zero Creation in the middle: the lines run out to every client, one after another
      const r = docRect(coreEl);
      await moveTo(c, r.left + r.width * .6, r.top + r.height * .62);
      await press(c);
      wakeGlobe(false);
      await wait(c, 1000);
      // and the empty one writes itself: "Your logo here"
      setTag("You're next?");
      slotText.classList.add("typing");
      for (let i = 1; i <= SLOT_COPY.length; i++) {
        slotText.textContent = SLOT_COPY.slice(0, i);
        await wait(c, SLOT_COPY[i - 1] === " " ? 30 : 60);
      }
      await wait(c, 500);
      slotText.classList.remove("typing");
      const [x, y] = restPoint(sec);
      await moveTo(c, x, y, 500);
    },

    // No repeated underline routine here: the copy rolls between clients on its own.
    // The guide just points at the reels and rides along with the sticky stage.
    async work(c, sec) {
      setTag("Zero Creation");
      sec.classList.add("done");
      statsShown = true;
      showStats(CLIENTS[Math.max(0, wi)], true);
      const [x, y] = restPoint(sec);
      if (LITE.matches) { showGuide(false); return; }
      await moveTo(c, x, y);
      await press(c);
    },

    async gallery(c, sec) {
      setTag("Zero Creation");
      // the title is typed on, as on a call sheet
      const chs = sec.classList.contains("pre-type") ? $$(".head .ch", sec) : [];
      let prev = null;
      for (const ch of chs) {
        const newLine = prev && prev.closest(".u") !== ch.closest(".u");
        if (newLine) await wait(c, 170);
        if (prev) prev.classList.remove("cur");
        ch.classList.add("on", "cur"); prev = ch;
        await wait(c, 28 + Math.random() * 30);
      }
      if (chs.length) await wait(c, 250);
      typeDone(sec);
      sec.classList.add("done");
      let r = docRect($(".rec", sec));
      await moveTo(c, r.left + r.width * .62, r.top + r.height * .55);
      await press(c);
      await wait(c, 500);
      r = docRect($(".laptop", sec));
      await moveTo(c, r.left + r.width * .6, r.top + r.height * .5);
      await press(c);
    },

    async team(c, sec) {
      setTag("Zero Creation");
      // portrait screens: BIG DREAMS waits for the group shot, so go straight to the lights
      if (sec.classList.contains("steps")) { fitDreams(); sec.classList.remove("await-head"); sec.classList.add("dreaming", "risen"); showGuide(false); sec.classList.remove("lights-off"); return; }
      fitDreams();
      // first SMALL TE4M. comes in, and the guide draws its underline
      const u = $(".team-head .u", sec);
      u.style.setProperty("--u", 0);
      sec.classList.remove("await-head");
      await wait(c, 300);
      const fs = parseFloat(getComputedStyle(u).fontSize), r = docRect(u);
      const y = r.bottom + fs * .12 - Math.max(3, fs * .1) / 2;
      await moveTo(c, r.left, y, 450);
      await press(c);
      await tween(c, 560, (e) => { u.style.setProperty("--u", e.toFixed(4)); place(r.left + r.width * e, y); });
      u.style.setProperty("--u", 1);
      // then BIG DREAMS. falls from the sky, one letter at a time
      await wait(c, dropDreams() + 150);
      // then the team rises from below the page: Jackson, Racheal, Charlene, Tze Ling
      sec.classList.add("risen");
      await wait(c, 1150);
      // lights out — the spotlight takes over from the guide
      showGuide(false);
      sec.classList.remove("lights-off");
    },

    async contact(c, sec) {
      setTag("You");
      sec.classList.add("done");
      const [x, y] = restPoint(sec);
      await moveTo(c, x + 6, y + 4, 500);
    },
  };

  /* Start a project: name + what they'd like, then WhatsApp opens with it already written */
  const WA_NUMBER = "60129123818";
  const startBtn = $("#startBtn"), startDlg = $("#startDlg");
  if (startBtn && startDlg) {
    const form = $("#startForm"), nameIn = $("#startName"), needIn = $("#startNeed"), err = $("#startErr"), msgEl = $("#startMsg");
    const clean = (v) => v.replace(/\s+/g, " ").trim();
    const message = () => {
      const name = clean(nameIn.value) || "[your name]";
      let need = clean(needIn.value).replace(/^(i\s*(would|'d|wd)\s*like\s*to)\s*/i, "");
      if (!need) need = "[what you'd like to make]";
      else if (!/[.!?]$/.test(need)) need += ".";
      return `Hi, I'm ${name}. I would like to ${need}`;
    };
    const update = () => { msgEl.textContent = message(); };
    startBtn.addEventListener("click", () => {
      err.textContent = ""; [nameIn, needIn].forEach((f) => f.classList.remove("bad"));
      update(); startDlg.showModal();
      setTimeout(() => (nameIn.value ? needIn : nameIn).focus(), 30);
    });
    $("#startClose").addEventListener("click", () => startDlg.close());
    startDlg.addEventListener("click", (e) => { if (e.target === startDlg) startDlg.close(); });   // click outside the card
    [nameIn, needIn].forEach((f) => f.addEventListener("input", () => { f.classList.remove("bad"); err.textContent = ""; update(); }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const missing = [nameIn, needIn].filter((f) => !clean(f.value));
      missing.forEach((f) => f.classList.add("bad"));
      if (missing.length) {
        err.textContent = missing.length === 2 ? "Tell us your name and what you'd like to make." : missing[0] === nameIn ? "Tell us your name." : "Tell us what you'd like to make.";
        missing[0].focus();
        return;
      }
      window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message())}`, "_blank", "noopener");
      startDlg.close();
    });
  }

  let current = null;
  /** call back once the page has stopped moving (a swipe has landed on its page) */
  function scrollRest(fn) {
    let y = scrollY, t = performance.now();
    const tick = () => {
      if (scrollY !== y) { y = scrollY; t = performance.now(); }
      if (performance.now() - t >= 90) fn(); else setTimeout(tick, 30);
    };
    setTimeout(tick, 30);
  }

  async function enter(sec) {
    if (current === sec) return;
    const prev = current;
    current = sec;
    stackCur = sec;
    // finish whatever the previous section was in the middle of
    if (prev && !played.has(prev.id)) complete(prev);

    // the reel rolls in once the page has landed: working out its path takes a moment, and in the middle of
    // the slide that moment showed as a hitch. Until then the word waits out of sight, as it does before a roll.
    if (sec.id === "contact" && zer0 && !reduced) {
      cancelAnimationFrame(zer0._raf); zer0.classList.remove("zdone", "fly"); zer0.classList.add("pre");
      scrollRest(() => { if (current === sec) rollZero(sec); });
    }
    document.documentElement.classList.toggle("at-end", sec === sections[sections.length - 1]);
    if (sec.id === "gallery") warmPaper();
    updateStack();
    navLinks.forEach((a) => a.classList.toggle("active", a.dataset.group === sec.dataset.group));
    topbar.classList.toggle("on-dark", sec === work ? workStage.classList.contains("is-dark") : sec.classList.contains("dark"));

    const c = newCtx();
    const isTeam = sec.id === "team";
    if (reduced) { complete(sec); showGuide(!isTeam); const [x, y] = restPoint(sec); place(x, y); return; }

    if (played.has(sec.id)) {
      showGuide(!isTeam);
      if (isTeam) return;
      setTag(sec.dataset.label || "Zero Creation");
      const [x, y] = restPoint(sec);
      if (sec === work && LITE.matches) { showGuide(false); return; }
      try { await moveTo(c, x, y); } catch (e) { if (e !== ABORT) throw e; }
      return;
    }

    showGuide(true);
    const run = scripts[sec.id] || (sec.classList.contains("work") ? scripts.work : null);
    try {
      if (run) await run(c, sec);
      played.add(sec.id);
    } catch (e) {
      if (e !== ABORT) throw e;
      complete(sec);
    }
  }

  // which section owns the middle of the screen?

  let ticking = false, booted = false;
  function pickSection() {
    ticking = false;
    updateStack();
    updateAbout();
    updateWork();
    runGlobe();
    renderGuide();
    if (!booted) return;
    const mid = VH * .5;
    // pages stack, so the last one reaching the middle is the one on top
    for (let i = sections.length - 1; i >= 0; i--) {
      const s = sections[i], t = viewTop(s), n = NAT.get(s);
      if (t <= mid && t + (n ? n.h : s.offsetHeight) > mid) { enter(s); return; }
    }
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(pickSection); } }, { passive: true });

  /* The very end of the page gives like a rubber band: pull past it and the last page comes up after the finger,
     less and less the further you pull, and springs back when you let go. iPhones, iPads and Macs do this by
     themselves, so there it is left to them; this is for Android phones (touch) and for a wheel or a touchpad
     on other computers. ?rubber turns it on anywhere, to try it. */
  (function rubberBand() {
    const last = sections[sections.length - 1], root = document.documentElement;
    const apple = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
    if (!last || reduced || (apple && !/[?&]rubber\b/.test(location.search))) return;
    root.classList.add("rubber");                      // on the last page the browser's own glow or stretch makes way for it (enter)
    const EASE = "cubic-bezier(.22,1,.36,1)";
    let off = 0, anim = null, anchor = null, maxY = 0, raf = 0, want = 0, wheelPull = 0, wheelT = 0;
    // as iOS has it: the page follows by a little over half at first, and never by more than the screen
    const band = (x) => { const d = innerHeight; return (1 - 1 / (x * .55 / d + 1)) * d; };
    const unband = (v) => { const d = innerHeight; return (1 / (1 - Math.min(v, d * .9) / d) - 1) * d / .55; };
    const now = () => anim ? Math.max(0, -new DOMMatrixReadOnly(getComputedStyle(last).transform).m42) : off;
    const atEnd = () => scrollY >= maxY - 1.5;
    const measure = () => { maxY = root.scrollHeight - innerHeight; };
    function put(v, ms) {
      const from = now();
      if (anim) { anim.cancel(); anim = null; }
      off = v;
      last.classList.toggle("pulled", v > 0 || !!ms);
      last.style.transform = v > 0 ? `translate3d(0, ${(-v).toFixed(1)}px, 0)` : "";
      if (!ms || Math.abs(from - v) < .5) { if (!v) last.classList.remove("pulled"); return; }
      const a = anim = last.animate([{ transform: `translate3d(0, ${(-from).toFixed(1)}px, 0)` }, { transform: `translate3d(0, ${(-v).toFixed(1)}px, 0)` }], { duration: ms, easing: EASE });
      a.onfinish = a.oncancel = () => { if (anim === a) { anim = null; if (!off) last.classList.remove("pulled"); } };
    }
    const letGo = () => { anchor = null; wheelPull = 0; cancelAnimationFrame(raf); raf = 0; if (now() > 0) put(0, 520); };
    // a finger: it only counts from where the page ran out, and only while the page is still at its end
    addEventListener("touchstart", (e) => { anchor = null; if (e.touches.length === 1 && !(e.target.closest && e.target.closest("dialog"))) measure(); else maxY = Infinity; }, { passive: true });
    addEventListener("touchmove", (e) => {
      if (e.touches.length !== 1 || maxY === Infinity) return;
      const y = e.touches[0].clientY;
      if (!atEnd()) { if (anchor != null) letGo(); return; }
      if (anchor == null) anchor = y + unband(now());
      want = band(Math.max(0, anchor - y));
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (anchor != null) put(want, 0); });
    }, { passive: true });
    addEventListener("touchend", letGo, { passive: true });
    addEventListener("touchcancel", letGo, { passive: true });
    // a wheel or a touchpad: each push past the end stretches it a little further; it springs back when they stop
    addEventListener("wheel", (e) => {
      if (current !== last || e.ctrlKey) return;
      if (e.deltaY <= 0) { if (wheelPull) { clearTimeout(wheelT); letGo(); } return; }
      measure();
      if (!atEnd()) return;
      const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      wheelPull = Math.min(innerHeight * 1.2, wheelPull + d * .5);
      put(band(wheelPull), 140);
      clearTimeout(wheelT); wheelT = setTimeout(letGo, 150);
    }, { passive: true });
  })();
  onResize(() => { fitHeads(); sizeWorkHolders(); layoutTeam(); layoutStack(); layoutSpot(); fitDreams(); });
  sizeWorkHolders();
  document.fonts?.ready.then(sizeWorkHolders);
  // page heights change as fonts, images and video load
  let relayout = 0;
  new ResizeObserver(() => { cancelAnimationFrame(relayout); relayout = requestAnimationFrame(layoutStack); })
    .observe(main);

  /** Go to a place on the page. The next page or so glides there. Anything further would
      scroll every page in between past the eye (and take longer with every client added),
      so a wipe covers the screen instead: a band of the highlight colour, then a dark panel
      carrying the name of where you're going. The page changes under it, and as the panel
      pulls away a client page reels its words over from the last client to this one. */
  const wipe = document.createElement("div");
  wipe.className = "wipe"; wipe.setAttribute("aria-hidden", "true");
  wipe.innerHTML = '<i class="wipe-a"></i><div class="wipe-b"><p class="wipe-t"><span></span></p></div>';
  document.body.appendChild(wipe);
  const wipeA = $(".wipe-a", wipe), wipeB = $(".wipe-b", wipe), wipeT = $(".wipe-t span", wipe);
  let jumpId = 0;
  async function jumpTo(y, label = "") {
    const far = Math.abs(y - scrollY) > VH * 1.5;
    if (reduced || !far) { scrollTo({ top: y, behavior: reduced ? "instant" : "smooth" }); return; }
    const my = ++jumpId, down = y > scrollY;
    const from = `0 ${down ? 100 : -100}%`, to = `0 ${down ? -100 : 100}%`;
    const ease = "cubic-bezier(.76,0,.24,1)", opt = (d, delay = 0) => ({ duration: d, delay, easing: ease, fill: "both" });
    wipe.getAnimations({ subtree: true }).forEach((x) => x.cancel());
    wipeT.textContent = label;
    wipe.classList.add("on"); document.body.classList.add("wiping");
    // cover: the band leads, the panel follows
    wipeA.animate([{ translate: from }, { translate: "0 0" }], opt(460));
    const cover = wipeB.animate([{ translate: from }, { translate: "0 0" }], opt(460, 80));
    wipeT.animate([{ translate: "0 110%" }, { translate: "0 0" }], { duration: 420, delay: 300, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" });
    await cover.finished.catch(() => {});
    if (my !== jumpId) return;
    holdWork = true;                      // the client page keeps its old words until it is uncovered
    scrollTo({ top: y, behavior: "instant" });
    await sleep(320);
    if (my !== jumpId) { holdWork = false; return; }
    holdWork = false;
    updateWork();                         // the text lottery starts as the panel lifts
    // uncover: the panel goes on its way, the band trails after it
    wipeT.animate([{ translate: "0 0" }, { translate: "0 -110%" }], { duration: 300, easing: "cubic-bezier(.5,0,.75,0)", fill: "both" });
    wipeB.animate([{ translate: "0 0" }, { translate: to }], opt(520, 120));
    await wipeA.animate([{ translate: "0 0" }, { translate: to }], opt(520, 200)).finished.catch(() => {});
    if (my === jumpId) { wipe.classList.remove("on"); document.body.classList.remove("wiping"); }
  }
  const linkLabel = (a) => ((a.querySelector("b") || a).textContent || "").replace(/[→\s]+$/, "").trim();

  // In-page links: a page that is stuck under others can't be scrolled to by
  // the browser itself, so go to its natural place instead.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute("href").slice(1), t = id && document.getElementById(id);
    const sec = t && t.closest("#main > section"), n = sec && NAT.get(sec);
    if (!n) return;
    e.preventDefault();
    jumpTo(n.top + (t === sec ? 0 : t.offsetTop), linkLabel(a));
    history.replaceState(null, "", "#" + id);
    const drop = a.closest(".nav-drop");
    if (drop) {
      drop.classList.add("shut");
      a.blur();
      drop.addEventListener("pointerleave", () => drop.classList.remove("shut"), { once: true });
    }
  });

  /** Titles never cross the page's side lines: a heading whose widest line
      runs past the right-hand line shrinks until it fits (phones mostly). */
  function fitHeads() {
    for (const h of $$(".head, .hero-title")) {
      h.style.fontSize = "";
      const page = h.closest(".work-stage") || h.closest("#main > section");
      const fr = page && $(".frame", page);
      if (!fr || !h.offsetWidth) continue;
      const f = fr.getBoundingClientRect(), limL = f.left + 10, limR = f.right - 10;
      let minL = Infinity, maxR = -Infinity;
      for (const el of $$(".u, .line, .serif", h)) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        minL = Math.min(minL, r.left); maxR = Math.max(maxR, r.right);
      }
      if (maxR <= limR && minL >= limL) continue;
      const centred = getComputedStyle(h).textAlign === "center";
      const k = centred ? (limR - limL) / (maxR - minL) : (limR - minL) / (maxR - minL);
      h.style.fontSize = (parseFloat(getComputedStyle(h).fontSize) * Math.min(1, k) * .985).toFixed(2) + "px";
    }
  }

  /** BIG DREAMS.: one line as wide as the page, stretched to the page height.
      Narrow screens: BIG / DREAMS. on two lines, both stretched to the same
      width so B and D line up on the left and G and the end of DREAMS. on the right.
      Also works out the small "intro" spot under SMALL TE4M. */
  let capM = null;
  function capMetrics() {
    if (capM) return capM;
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = '900 100px "Archivo"';
    const m = ctx.measureText("BIGDREAMS");
    const r = { cap: m.actualBoundingBoxAscent / 100, asc: m.fontBoundingBoxAscent / 100 };
    // only cache once Archivo itself is in: the fallback font's numbers are close
    // enough to pass a sanity check, but stretched 8× they are visibly off
    if (r.cap > .3 && r.asc > r.cap && document.fonts?.check('900 100px "Archivo"')) capM = r;
    return r.cap > .3 ? r : { cap: .72, asc: .93 };
  }
  const inkCache = {};
  function letterInk(c) {
    if (inkCache[c]) return inkCache[c];
    const ctx = (letterInk.ctx ||= document.createElement("canvas").getContext("2d"));
    ctx.font = '900 100px "Archivo"';
    const m = ctx.measureText(c);
    const r = { a: m.actualBoundingBoxAscent / 100, d: m.actualBoundingBoxDescent / 100, asc: m.fontBoundingBoxAscent / 100 };
    if (document.fonts?.check('900 100px "Archivo"')) inkCache[c] = r;
    return r;
  }
  /** letters of `span` (one <i> each) stretched so their ink fills [y, y + H] in the span */
  function inkAlign(span, f, y, H) {
    for (const i of span.children) {
      if (i.classList.contains("sp")) continue;
      if (/[^A-Z0-9]/.test(i.textContent)) {          // punctuation keeps its shape and sits on the bottom line
        i.style.transform = `translateY(${(y + H - i.offsetTop - letterInk("H").asc * f).toFixed(2)}px)`;
        continue;
      }
      const { a, d, asc } = letterInk(i.textContent);
      const sc = clamp(H / ((a + d) * f), .2, 14);
      const t = y - i.offsetTop - sc * (asc - a) * f;   // ink top lands on the line
      i.style.transform = `translateY(${t.toFixed(2)}px) scaleY(${sc.toFixed(4)})`;
    }
  }
  /** BIG DREAMS. in its full-page place at once, each letter falling into it from above the
      page, one after another, with a small bounce as it lands. Returns how long it all takes. */
  function dropDreams() {
    const box = $("#dreams"), inner = $(".dreams-in", box);
    team.classList.remove("dreams-intro");
    team.classList.add("letters-drop", "dreaming");
    const sy = parseFloat(inner.style.getPropertyValue("--sy")) || 1;
    const letters = $$(".dreams-in i:not(.sp)", box);
    // the letters are stretched by --sy, so a fall measured on the screen is divided by it
    const fall = (box.getBoundingClientRect().bottom + 60) / sy, D = 760, GAP = 105;
    // where each letter will hit the floor (measured before the fall is applied)
    const pinR = teamPinEl.getBoundingClientRect(), floor = pinR.height - 1;
    const hits = letters.map((i) => {
      const r = i.getBoundingClientRect();
      return { x0: r.left - pinR.left, x1: r.right - pinR.left, y: Math.min(r.bottom - pinR.top, floor), color: getComputedStyle(i).color };
    });
    stopQuakes();
    hits.forEach((h, k) => team._quakes.push(setTimeout(() => { quake(k === 0 ? 1.3 : 1); debris(h); }, k * GAP + D * .74)));
    letters.forEach((i, k) => i.animate([
      { translate: `0 ${(-fall).toFixed(1)}px`, easing: "cubic-bezier(.55,0,1,.45)" },          // gravity
      { translate: "0 0", offset: .74, easing: "cubic-bezier(.2,.7,.4,1)" },
      { translate: `0 ${(-fall * .03).toFixed(1)}px`, offset: .87, easing: "cubic-bezier(.5,0,1,.5)" },  // a small bounce
      { translate: "0 0" },
    ], { duration: D, delay: k * GAP, fill: "backwards" }));
    return (letters.length - 1) * GAP + D;
  }
  /* each landing: the whole picture jolts a few pixels and settles, and bits of the floor
     chip off where the letter hit: a spray of shards and a little puff of dust */
  function stopQuakes() {
    (team._quakes || []).forEach(clearTimeout);
    team._quakes = [];
    teamPinEl.getAnimations().forEach((a) => a.id === "quake" && a.cancel());
  }
  function quake(f = 1) {
    const a = (v) => `${(v * f).toFixed(1)}px`;
    const anim = teamPinEl.animate([
      { translate: "0 0" }, { translate: `${a(-3.5)} ${a(10)}` }, { translate: `${a(3.5)} ${a(-6.5)}` },
      { translate: `${a(-2.5)} ${a(4.5)}` }, { translate: `${a(1.5)} ${a(-2.5)}` }, { translate: `${a(-.6)} ${a(1)}` }, { translate: "0 0" },
    ], { duration: 380, easing: "linear" });
    anim.id = "quake";
  }
  let dustCv = null, dustBits = [], dustRaf = 0, dustLast = 0;
  function debris(h) {
    if (!dustCv) {
      dustCv = document.createElement("canvas");
      dustCv.className = "debris"; dustCv.setAttribute("aria-hidden", "true");
      teamPinEl.appendChild(dustCv);
    }
    const W = teamPinEl.clientWidth, H = teamPinEl.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (dustCv.width !== Math.round(W * dpr) || dustCv.height !== Math.round(H * dpr)) { dustCv.width = Math.round(W * dpr); dustCv.height = Math.round(H * dpr); }
    const ink = getComputedStyle(team).getPropertyValue("--ink").trim() || "#121212";
    const w = h.x1 - h.x0, mid = (h.x0 + h.x1) / 2, R = Math.random;
    const n = Math.round(clamp(w / 4, 26, 55));
    for (let j = 0; j < n; j++) {                       // shards: paint off the letter, grit off the floor
      const x = h.x0 + R() * w, side = x < mid ? -1 : 1;
      const s = 2 + R() * R() * 8, corners = R() < .5 ? 3 : 4;
      const pts = [];
      for (let q = 0; q < corners; q++) {
        const t = q / corners * 6.283 + R() * .9, m = s * (.6 + R() * .6);
        pts.push([Math.cos(t) * m, Math.sin(t) * m]);
      }
      dustBits.push({
        kind: 0, x, y: h.y - 2, vx: side * (40 + R() * 260), vy: -(160 + R() * 420),
        rot: R() * 6.3, vr: (R() - .5) * 18, life: 0, max: 1.6,
        color: R() < .45 ? h.color : ink, a: .55 + R() * .45, pts,
      });
    }
    for (let j = 0; j < 12; j++) {                       // dust: soft and slow, it rises and thins out
      dustBits.push({
        kind: 1, x: h.x0 + R() * w, y: h.y - 4 - R() * 10, vx: (R() - .5) * 70, vy: -(12 + R() * 40),
        s: 10 + R() * 18, grow: 26 + R() * 30, life: 0, max: .9 + R() * .5, color: ink, a: .07 + R() * .06,
      });
    }
    if (!dustRaf) { dustLast = performance.now(); dustRaf = requestAnimationFrame(stepDebris); }
  }
  function stepDebris(now) {
    const dt = clamp((now - dustLast) / 1000, 0, .05); dustLast = Math.max(dustLast, now);
    const ctx = dustCv.getContext("2d"), dpr = dustCv.width / Math.max(1, teamPinEl.clientWidth), H = dustCv.height / dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, dustCv.width, dustCv.height); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dustBits = dustBits.filter((b) => (b.life += dt) < b.max && b.y < H + 20);
    for (const b of dustBits) {
      const k = b.life / b.max;
      if (b.kind === 0) {
        b.vy += 1500 * dt; b.vx *= Math.exp(-dt * .8); b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.globalAlpha = b.a * (k > .75 ? (1 - k) / .25 : 1); ctx.fillStyle = b.color;
        ctx.beginPath(); b.pts.forEach(([px, py], q) => (q ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        b.vx *= Math.exp(-dt * 2); b.vy *= Math.exp(-dt * 1.5); b.x += b.vx * dt; b.y += b.vy * dt;
        const r = b.s + b.grow * Math.sqrt(k);
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        ctx.globalAlpha = b.a * Math.sin(Math.PI * Math.min(1, k * 1.6 + .1)) * (1 - k);
        g.addColorStop(0, b.color); g.addColorStop(1, "transparent");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    dustRaf = dustBits.length ? requestAnimationFrame(stepDebris) : 0;
    if (!dustRaf) ctx.clearRect(0, 0, dustCv.width, dustCv.height);
  }
  const lettered = (el) => { if (!el.querySelector("i")) el.innerHTML = [...el.textContent].map((c) => c === " " ? '<i class="sp"> </i>' : `<i>${c}</i>`).join(""); };
  function fitDreams() {
    const box = $("#dreams");
    if (!box) return;
    const inner = $(".dreams-in", box), [big, dr] = $$(".dreams-in > span", box);
    lettered(big); lettered(dr);
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    const two = W < H * 1.05;
    box.classList.toggle("two", two);
    [big, dr].forEach((s) => { s.style.fontSize = "100px"; s.style.transform = ""; });
    const wB = big.offsetWidth, wD = dr.offsetWidth;
    const { cap, asc } = capMetrics();
    let f, rows;
    if (!two) {
      const gap = 22;                                   // word space at 100px
      f = 100 * W / (wB + gap + wD);
      const k = f / 100;
      big.style.left = "0px"; dr.style.left = ((wB + gap) * k).toFixed(1) + "px";
      big.style.top = dr.style.top = (-(asc - cap) * f).toFixed(1) + "px";
      rows = cap * f;
    } else {
      f = 100 * W / Math.max(wB, wD);
      const capH = cap * f, gapY = capH * .1;
      big.style.left = dr.style.left = "0px";
      big.style.top = (-(asc - cap) * f).toFixed(1) + "px";
      dr.style.top = (capH + gapY - (asc - cap) * f).toFixed(1) + "px";
      if (wB < wD) big.style.transform = `scaleX(${(wD / wB).toFixed(4)})`;
      else dr.style.transform = `scaleX(${(wB / wD).toFixed(4)})`;
      rows = capH * 2 + gapY;
    }
    big.style.fontSize = dr.style.fontSize = f.toFixed(2) + "px";
    [big, dr].forEach((s) => inkAlign(s, f, (asc - cap) * f, cap * f));   // G and S as tall as B and I
    inner.style.setProperty("--sy", (H / rows).toFixed(4));
    // intro: same cap height as SMALL TE4M., right-aligned just under it
    const b = box.getBoundingClientRect(), headEl = $(".team-head");
    const head = headEl.getBoundingClientRect();
    const k = (parseFloat(getComputedStyle(headEl).fontSize) * .72) / (cap * f);
    const iw = W * k;
    inner.style.setProperty("--ik", k.toFixed(5));
    inner.style.setProperty("--ix", (head.right - b.left - iw).toFixed(1) + "px");
    inner.style.setProperty("--iy", (head.bottom + 18 - b.top).toFixed(1) + "px");
  }

  /* ---------------------------------------------------------
     Videos: play only while on screen
     --------------------------------------------------------- */
  const vio = new IntersectionObserver((entries) => {
    for (const en of entries) { en.target.dataset.vis = en.isIntersecting ? "1" : "0"; syncVideo(en.target); }
  }, { threshold: .35 });
  $$("video").forEach((v) => vio.observe(v));

  /* ---------------------------------------------------------
     Page 8 — cartoons, spotlight, hover reveal
     --------------------------------------------------------- */
  const team = $("#team");
  const stage = $("#stage");
  const bio = $("#bio");
  bio.insertAdjacentHTML("beforeend", '<i class="bio-bar" aria-hidden="true"></i>');
  team.classList.add("lights-off");

  // ⚠ Placeholder bios — replace with the team's real write-ups.
  const BIOS = {
    jackson:  { name: "Jackson", role: "Managing director", text: "The boss at the head of the table. Jackson sets the direction for every brief and every client, and makes sure each project really does start from zero." },
    racheal:  { name: "Racheal",      role: "Account director",  text: "Your first call and your last check. Racheal keeps briefs, timelines and people in sync so the work lands on time." },
    charlene: { name: "Charlene",     role: "Strategy director", text: "Finds the angle before the camera rolls: the audience, the platform and the reason someone stops scrolling." },
    tzeling:  { name: "Tze Ling",     role: "Creative director", text: "Turns the strategy into pictures. Tze Ling leads the concepts, the shoots and the final cut." },
  };

  const people = $$(".person", stage).map((btn) => ({
    id: btn.dataset.id, btn,
    img: $(".real", btn), canvas: $(".toon", btn),
    mask: null, mw: 0, mh: 0,
  }));
  // the photos: phones take the WebP copies (same size, a tenth of the weight)
  people.forEach((p) => { p.img.src = LITE.matches ? `media/m/${p.id}-real.webp` : `media/${p.id}-real.png`; });
  // hit-test order: front-most first
  const byDepth = () => [...people].sort((a, b) => (+getComputedStyle(b.btn).zIndex) - (+getComputedStyle(a.btn).zIndex));

  /** Draw each person's AI cartoon (media/<id>-toon.png) into their canvas.
      The real photo (media/<id>-real.png) was pre-aligned to the cartoon's body
      and rendered at the same size, so both share one box and the hover swap
      lands exactly in place. The cartoon's alpha is the hit mask. */
  function drawToon(p, toon) {
    const scale = Math.min(1, 900 / toon.naturalHeight);
    const W = Math.round(toon.naturalWidth * scale), H = Math.round(toon.naturalHeight * scale);
    const cv = p.canvas; cv.width = W; cv.height = H;
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.drawImage(toon, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, A = new Uint8Array(W * H);
    for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    p.mask = A; p.mw = W; p.mh = H;
    // where the hair starts: the empty band above the head differs from picture to picture
    let top = 0;
    while (top < H && !A.subarray(top * W, top * W + W).some((v) => v)) top++;
    p.top = top / H;
  }
  const loaded = (im) => im.complete && im.naturalWidth ? Promise.resolve(im)
    : new Promise((res, rej) => { im.addEventListener("load", () => res(im), { once: true }); im.addEventListener("error", rej, { once: true }); });
  /* The cartoons are only seen in the one-row layout (wide screens). An upright phone shows one person at a time,
     as their photo, so there they are never fetched (1.2 to 1.6 MB each); layoutTeam asks for them when the row is up. */
  let toonsAsked = false;
  function loadToons() {
    if (toonsAsked) return;
    toonsAsked = true;
    people.forEach((p) => {
      const toon = new Image();
      toon.src = `media/${p.id}-toon.png`;
      Promise.all([loaded(p.img), loaded(toon)])
        .then(() => { drawToon(p, toon); if (stepsMode) layoutTeam(); })   // now we know where their hair starts
        .catch((e) => console.warn("cartoon failed", p.id, e));
    });
  }

  function personAt(cx, cy) {
    for (const p of byDepth()) {
      if (!p.mask) continue;
      const r = p.canvas.getBoundingClientRect();
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) continue;
      const u = Math.floor((cx - r.left) / r.width * p.mw), v = Math.floor((cy - r.top) / r.height * p.mh);
      if (p.mask[clamp(v, 0, p.mh - 1) * p.mw + clamp(u, 0, p.mw - 1)]) return p;
    }
    return null;
  }

  /* ---------------------------------------------------------
     Team layout: solved again for every screen size.
     Wide screens: one row, tuned by hand at a 1440 × 802 stage, with
     Jackson — the boss — standing tallest in the middle. The group
     keeps its head sizes tied to the page height, then the gaps
     between people stretch or tighten to fill the width; only if
     even the tightest spacing will not fit does the whole group shrink.
     Portrait screens ("steps"): a row that fits would leave the faces
     tiny, so the page grows five screens tall and its picture stays
     pinned while you scroll. The first screen is the whole team as a
     newspaper front page (tap a story to jump to that person); each
     screen after it brings one person onto the stage — Jackson first.
     Everyone is drawn at the same scale, so Jackson stays the tallest.
     x = centre (% of width), h = height and b = bottom (% of height).
     vis = the part of each picture's width that shows (the rest is
     legs below the page or empty corners), used to measure the group.
     --------------------------------------------------------- */
  // where each face sits in its picture (fractions of width, height)
  // (x measured as the middle of each head in the picture's alpha; Charlene's from
  // the skin of her face under the cap, which sits right of the cap's middle)
  const FACE = { jackson: [.5, .3], racheal: [.58, .25], charlene: [.76, .14], tzeling: [.48, .2] };
  const TOON_ASPECT = { jackson: 1024 / 1529, racheal: 1020 / 1532, charlene: 989 / 1468, tzeling: 1019 / 1525 };
  // slot: the quarter of the width each one stands in (their face in its middle)
  const TEAM_ROW = { W: 1440, H: 802, cMin: .8, cMax: 1.24, people: {
    racheal:  { x: 14.1, h: 68.4,  b: -7.6,  z: 4, vis: [0, 1], slot: 0 },
    jackson:  { x: 42.8, h: 74.3,  b: 0.1,   z: 5, vis: [0, 1], slot: 1 },
    charlene: { x: 51,   h: 135.5, b: -78.6, z: 3, vis: [.42, 1], xTight: 45.5, slot: 2 },
    tzeling:  { x: 87.7, h: 71,    b: -9.7,  z: 2, vis: [0, 1], slot: 3 },
  } };
  // until a cartoon is drawn its canvas is already the cartoon's shape, so each person's box is the right width
  people.forEach((p) => { p.canvas.width = Math.round(900 * TOON_ASPECT[p.id]); p.canvas.height = 900; });
  const STEP_ORDER = ["jackson", "racheal", "charlene", "tzeling"];   // who steps up first
  const STEPS = STEP_ORDER.length + 1;                                 // + the front page, first
  /** fit the row into a W × H stage; returns px boxes and the face scale */
  function solveTeam(L, W, H) {
    const ids = Object.keys(L.people);
    const ref = ids.map((id) => {
      const q = L.people[id], h = q.h / 100 * L.H, w = h * TOON_ASPECT[id];
      return { id, x: q.x / 100 * L.W, h, w, b: q.b / 100 * L.H, z: q.z,
               l: -w / 2 + q.vis[0] * w, r: -w / 2 + q.vis[1] * w };   // visible edges, from the centre
    });
    const cs = ref.map((p) => p.x), cmid = (Math.min(...cs) + Math.max(...cs)) / 2;
    // group width at scale k and spacing c
    const widthAt = (k, c) => {
      const L0 = Math.min(...ref.map((p) => c * (p.x - cmid) + p.l)), R0 = Math.max(...ref.map((p) => c * (p.x - cmid) + p.r));
      return { w: (R0 - L0) * k, mid: (L0 + R0) / 2 * k };
    };
    const room = W * 1.02;                         // the outer people may just touch the edges
    let k = H / L.H, c = 1;
    // stretch or tighten the gaps (binary search: width grows with c)
    let lo = L.cMin, hi = L.cMax;
    if (widthAt(k, hi).w <= room) c = hi;
    else if (widthAt(k, lo).w > room) { c = lo; k = room / (widthAt(1, lo).w); }
    else { for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (widthAt(k, m).w <= room) lo = m; else hi = m; } c = lo; }
    const { mid } = widthAt(k, c);
    // when the row has to tighten, people with an xTight move towards it, so the
    // squeeze lands behind the front person instead of on the next face
    const t = c < 1 ? clamp((1 - c) / (1 - L.cMin), 0, 1) : 0;
    const xOf = (p) => { const q = L.people[p.id]; return q.xTight == null ? p.x : p.x + (q.xTight / 100 * L.W - p.x) * t; };
    // the row itself: four even quarters, each face in the middle of its own
    const boxes = ref.map((p) => ({ id: p.id, z: p.z, h: p.h * k, b: p.b * k,
      x: L.people[p.id].slot == null ? W / 2 + c * k * (xOf(p) - cmid) - mid : W * (L.people[p.id].slot + .5) / 4 - (FACE[p.id][0] - .5) * p.w * k }));
    const jack = boxes.find((p) => p.id === "jackson");
    return { boxes, face: jack ? jack.h : k * L.H };
  }
  /** steps mode: each person alone on their screen, the part of them that shows standing
      about 65% of the page tall on its bottom edge, centred on their face */
  function soloBoxes(L, W, H) {
    return Object.keys(L.people).map((id) => {
      const q = L.people[id], tf = people.find((x) => x.id === id)?.top || 0;
      // the part that shows: from the top of the hair down to the bottom edge
      const k = H * .65 / ((q.h * (1 - tf) + q.b) / 100 * L.H);
      const h = q.h / 100 * L.H * k, w = h * TOON_ASPECT[id];
      return { id, z: q.z, h, b: q.b / 100 * L.H * k, x: W / 2 - (FACE[id][0] - .5) * w };
    });
  }

  const pin = $("#teamPin");
  // steps mode: behind each person their own name and position (the way BIG
  // DREAMS stands behind the group), their description on either side
  const WHO_NAME = { jackson: "JACKSON", racheal: "RACHEAL", charlene: "CHARLENE", tzeling: "TZE LING" };
  const whoBox = document.createElement("div");
  whoBox.className = "who"; whoBox.setAttribute("aria-hidden", "true");
  const whoEls = {};
  for (const id of STEP_ORDER) {
    const el = document.createElement("div");
    el.className = "who-one";
    // the name four times over. The solid one is on the first row for everybody (a row lower per person
    // put the later names behind their owners' heads); the rest are outlined echoes that fade
    // the further they are from it, and slide in after it. One box per letter, so each can
    // be stretched to its row's top and bottom line.
    const letters = [...WHO_NAME[id]].map((c) => c === " " ? '<i class="sp"> </i>' : `<i>${c}</i>`).join("");
    const solidAt = 0, ECHO = [0, 78, 50, 26];
    el.innerHTML = '<span class="who-role" style="--k:1"></span>' + [0, 1, 2, 3].map((j) => {
      const d = Math.abs(j - solidAt);
      return d ? `<span class="who-row echo" style="--k:${d};--a:${ECHO[d]}%">${letters}</span>` : `<span class="who-row solid" style="--k:0">${letters}</span>`;
    }).join("");
    el.children[0].textContent = `0${STEP_ORDER.indexOf(id) + 1} — ${BIOS[id].role.toUpperCase()}`;
    whoBox.append(el); whoEls[id] = el;
  }
  const descL = document.createElement("p"), descR = document.createElement("p");
  descL.className = "who-desc l"; descR.className = "who-desc r";
  descL.setAttribute("aria-hidden", "true"); descR.setAttribute("aria-hidden", "true");
  pin.insertBefore(whoBox, stage);
  pin.append(descL, descR);
  const picTop = (bx) => pin.clientHeight - bx.b - bx.h;   // the stage sits on the pin's bottom edge
  /** the page frame's side lines, in the pin's coordinates */
  function frameLines() {
    const f = $(".frame", pin), pr = pin.getBoundingClientRect();
    if (!f) return { l: 0, r: pin.clientWidth };
    const r = f.getBoundingClientRect();
    return { l: r.left - pr.left, r: r.right - pr.left };
  }
  /** steps mode layout, the same on all four screens: the role as a label under the
      frame's top line, the description under it, and below that the name stack, its solid row
      ending just behind the highest head */
  let whoL = null;
  function fitWho() {
    if (!stepsMode) return;
    const pr = pin.getBoundingClientRect(), { l: lineL, r: lineR } = frameLines();
    const side = lineL + 12, Wt = lineR - 12 - side;
    const frameTop = $(".frame", pin).getBoundingClientRect().top;   // the role sits a little under the frame's top line
    const roleTop = Math.round(frameTop + 7 - pr.top + 26);
    const descTop = roleTop + 24;
    // the description block is as tall as the longest of the four
    descL.style.width = Wt + "px";
    let dh = 0;
    for (const id of STEP_ORDER) { descL.textContent = BIOS[id].text; dh = Math.max(dh, descL.offsetHeight); }
    descL.textContent = descL._who ? BIOS[descL._who].text : "";
    const rowsTop = descTop + dh + 26;
    const rowsBottom = Math.max(rowsTop + 150, Math.min(...STEP_ORDER.map((id) => {
      const bx = solo.find((q) => q.id === id);
      return picTop(bx) + bx.h * .16;                                      // the lower rows pass behind the face
    })));
    const gap = 5, rowH = (rowsBottom - rowsTop - gap * 3) / 4;
    for (const id of STEP_ORDER) {
      const [role, ...rows] = whoEls[id].children;
      Object.assign(role.style, { left: side + "px", top: roleTop + "px" });
      rows.forEach((row, j) => {
        row.style.fontSize = "100px"; row.style.transform = "";
        const fn = 100 * Wt / row.offsetWidth;                             // every row spans the full width
        const top = rowsTop + j * (rowH + gap);
        stretchLetters(row, fn, side, top, top + rowH);
      });
    }
    whoL = { side, Wt, descTop };
    descL._key = null;
  }
  /** stretch type: every letter's ink runs exactly from top to bottom, so the round
      ones (C, J, O, S, G) don't poke past the flat ones the way they do when a
      whole word is scaled */
  function stretchLetters(span, f, left, top, bottom) {
    Object.assign(span.style, { fontSize: f.toFixed(2) + "px", left: left + "px", top: top.toFixed(1) + "px", transform: "" });
    inkAlign(span, f, 0, Math.max(bottom - top, 10));
  }
  /** phones, first screen: a collage of newspaper clippings, one per story */
  const paper = $("#news", pin);
  // torn edges: which sides of each clipping were torn rather than cut
  const TORN = { "c-front": "b", "c-jackson": "", "c-racheal": "tr", "c-charlene": "b", "c-tzeling": "l" };
  function tearEdges() {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const jag = (n) => Array.from({ length: n + 1 }, (_, k) => [k / n * 100, rnd() * 3.2]);
    for (const clip of $$(".np-clip", paper)) {
      const sides = TORN[[...clip.classList].find((c) => c in TORN)] || "";
      const pts = [];
      // top edge, left to right
      if (sides.includes("t")) jag(24).forEach(([p, d]) => pts.push(`${p}% ${d}px`)); else pts.push("0 0", "100% 0");
      // right edge, top to bottom
      if (sides.includes("r")) jag(18).forEach(([p, d]) => pts.push(`calc(100% - ${d}px) ${p}%`));
      // bottom edge, right to left
      if (sides.includes("b")) jag(24).forEach(([p, d]) => pts.push(`${100 - p}% calc(100% - ${d}px)`)); else pts.push("100% 100%", "0 100%");
      // left edge, bottom to top
      if (sides.includes("l")) jag(18).forEach(([p, d]) => pts.push(`${d}px ${100 - p}%`));
      $(".np-sheet", clip).style.clipPath = sides ? `polygon(${pts.join(",")})` : "";
    }
  }
  function layoutPaper() {
    if (!paper || !stepsMode) return;
    for (const art of $$("article", paper)) $(".np-body", art).textContent = BIOS[art.dataset.id].text;
    if (!paper._torn) { tearEdges(); paper._torn = true; }
    // masthead as wide as the space between the ears
    const t = $(".np-title", paper), cell = t.getBoundingClientRect().width || 200;
    t.style.fontSize = "40px";
    t.style.fontSize = Math.min(46, 40 * cell / t.scrollWidth).toFixed(2) + "px";
    placePics();
    // BIG DREAMS. stretched to fill its box
    const box = $(".np-head", paper), span = $(".np-head > span", paper);
    lettered(span);
    [...span.children].slice(4, 10).forEach((i) => i.classList.add("hl"));
    span.style.fontSize = "100px";
    [...span.children].forEach((i) => (i.style.transform = ""));
    const f = 100 * box.clientWidth / span.offsetWidth;
    stretchLetters(span, f, 0, 0, box.clientHeight);
  }
  /** the clippings' pictures are fetched and unpacked a page early, so the fall isn't kept waiting for them */
  function warmPaper() {
    if (!paper || !stepsMode || paper._warm) return;
    paper._warm = true;
    for (const img of $$("img", paper)) { img.loading = "eager"; if (img.decode) img.decode().catch(() => {}); }
  }
  const NP_ZOOM = { charlene: 1.85, tzeling: 1.12 };   // Charlene sits, so her head is small in the picture
  const NP_FACE = { racheal: [.48, .25] };  // her head tilts left of where the spotlight aims
  const NP_FACE_AT = { charlene: .5 };      // her face in the middle, so the cap isn't cut off
  /** portraits: head, shoulders and chest, the face a third of the way down.
      The photos are cut-outs, so a frame wider than the person just shows more studio grey. */
  function placePics() {
    for (const art of $$("article", paper)) {
      const id = art.dataset.id, fig = $(".np-pic", art), img = $("img", fig);
      const bw = fig.clientWidth, bh = fig.clientHeight;
      if (!bw || !bh) continue;
      const a = TOON_ASPECT[id];
      const [fx, fy] = NP_FACE[id] || FACE[id];
      const fyAt = NP_FACE_AT[id] || .34;                    // where the face sits in the frame
      const h = Math.max(bh * 1.3, bw * .92 / a) * (NP_ZOOM[id] || 1), w = h * a;   // the person fills the frame side to side
      let x = bw / 2 - fx * w, y = bh * fyAt - fy * h;
      if (w > bw) x = clamp(x, bw - w, 0);
      y = clamp(y, bh - h, 0);
      Object.assign(img.style, { width: w.toFixed(1) + "px", height: h.toFixed(1) + "px", left: x.toFixed(1) + "px", top: y.toFixed(1) + "px" });
    }
  }
  /** the description: one block across the page under the role; it slides out and in
      with the person */
  function placeDesc(p) {
    if (!whoL) return;
    const was = descL._who;
    Object.assign(descL.style, { left: whoL.side + "px", top: whoL.descTop + "px", width: whoL.Wt + "px" });
    if (was === p.id) return;
    descL._who = p.id;
    const put = () => { descL.textContent = BIOS[p.id].text; };
    descL.getAnimations().forEach((x) => x.cancel());
    if (!was || reduced) { put(); return; }
    const dir = STEP_ORDER.indexOf(p.id) > STEP_ORDER.indexOf(was) ? 1 : -1;
    descL.animate([{ translate: "0 0", opacity: 1 }, { translate: `${-dir * 48}px 0`, opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" })
      .finished.then(() => {
        if (descL._who !== p.id) return;
        put(); descL.getAnimations().forEach((x) => x.cancel());
        descL.animate([{ translate: `${dir * 72}px 0`, opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 640, easing: "cubic-bezier(.2,.7,.2,1)" });
      }).catch(() => {});
  }
  const dots = $$(".team-dots i", team);
  let focused = null, stepsMode = false, step = -1, rowBoxes = [], solo = [];
  function putBoxes(boxes) {
    for (const bx of boxes) {
      const p = people.find((q) => q.id === bx.id);
      if (p) Object.assign(p.btn.style, { left: bx.x.toFixed(1) + "px", height: bx.h.toFixed(1) + "px", bottom: bx.b.toFixed(1) + "px", zIndex: bx.z });
    }
  }
  function layoutTeam() {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return;
    const row = solveTeam(TEAM_ROW, W, H);
    rowBoxes = row.boxes;
    // faces shorter than half the stage are too small: one person at a time
    const want = row.face < H * .5;
    team.dataset.layout = want ? "steps" : "row";
    if (want !== stepsMode) {
      stepsMode = want;
      team.classList.toggle("steps", want);
      if (!want) {
        team.classList.remove("all-lit");
        people.forEach((p) => p.btn.classList.remove("on", "off-l", "off-r"));
        setFocus(null);
      }
    }
    if (stepsMode) { solo = soloBoxes(TEAM_ROW, W, H); fitWho(); layoutPaper(); applyStep(true); }
    else { loadToons(); putBoxes(rowBoxes); if (focused) requestAnimationFrame(() => placeBio(focused, true)); }
  }

  /** steps mode: which screen of the page we are on */
  function applyStep(force) {
    if (!stepsMode) return;
    const i = clamp(Math.round(-viewTop(team) / VH), 0, STEPS - 1);
    if (i === step && !force) return;
    step = i;
    const lit = !team.classList.contains("lights-off");
    const group = i === 0;                 // the front page comes first
    const wasGroup = team.classList.contains("all-lit");
    team.classList.toggle("all-lit", group);
    if (group && !wasGroup && lit && !reduced && !stepsMode) {
      fitDreams();
      team.classList.remove("dreaming"); team.classList.add("dreams-intro");
      clearTimeout(team._dreamT);
      team._dreamT = setTimeout(() => { team.classList.remove("dreams-intro"); team.classList.add("dreaming"); }, 900);
    }
    dots.forEach((d, k) => d.classList.toggle("cur", k === i));
    STEP_ORDER.forEach((id, k) => {           // the names travel with their people
      const e = whoEls[id];
      e.classList.toggle("cur", k + 1 === i); e.classList.toggle("off-l", k + 1 < i); e.classList.toggle("off-r", k + 1 > i);
    });
    paperSync();
    if (group) {
      // the front page: everyone waits off to the right for their own screen
      people.forEach((p) => { p.btn.classList.remove("on", "off-l"); p.btn.classList.add("off-r"); });
      setFocus(null);
      return;
    }
    putBoxes(solo);
    people.forEach((p) => {
      const k = STEP_ORDER.indexOf(p.id) + 1;
      p.btn.classList.toggle("on", k === i);
      p.btn.classList.toggle("off-l", k < i);     // already met: gone to the left
      p.btn.classList.toggle("off-r", k > i);     // still to come: waiting on the right
    });
    const p = people.find((q) => q.id === STEP_ORDER[i - 1]);
    // aim from the box itself (the person may still be sliding in)
    const bx = solo.find((b) => b.id === p.id), f = FACE[p.id];
    S.tx = bx.x + (f[0] - .5) * bx.h * TOON_ASPECT[p.id];
    S.ty = pin.clientHeight - bx.b - bx.h + f[1] * bx.h;
    S.x = S.tx; S.y = S.ty; S.dirty = true;   // everyone stands under the lamp here: the beam has nowhere to swing to
    setFocus(lit ? p : null);
    placeDesc(p);
  }

  function setFocus(p) {
    if (focused === p) return;
    focused = p;
    stage.classList.toggle("has-focus", !!p);
    people.forEach((q) => q.btn.classList.toggle("focus", q === p));
    if (!p) { bio.classList.remove("show"); return; }
    const info = BIOS[p.id];
    $(".bio-role", bio).textContent = info.role;
    $(".bio-name", bio).textContent = info.name;
    $(".bio-text", bio).textContent = info.text;
    const fresh = !bio.classList.contains("show");
    placeBio(p, fresh);
    bio.classList.add("show");
  }
  /** wide screens: the card stands beside the lit person, on whichever side has
      more room before the next face, about level with their face */
  function placeBio(p, jump) {
    if (stepsMode || !p) return;
    const pr = pin.getBoundingClientRect(), W = pin.clientWidth, H = pin.clientHeight;
    const faceAt = (q) => { const r = q.canvas.getBoundingClientRect(), f = FACE[q.id]; return [r.left + r.width * f[0] - pr.left, r.top + r.height * f[1] - pr.top]; };
    const [fx, fy] = faceAt(p);
    const head = people[0].canvas.getBoundingClientRect().height * .1;    // half a head, the same for everyone
    const xs = people.filter((q) => q !== p).map((q) => faceAt(q)[0]);
    const leftN = Math.max(0, ...xs.filter((x) => x < fx)), rightN = Math.min(W, ...xs.filter((x) => x > fx));
    const right = rightN - fx >= fx - leftN;
    const room = (right ? rightN - fx : fx - leftN) - head * 2.4;
    const bw = clamp(room, 240, 340);
    bio.style.width = bw + "px";
    const bh = bio.offsetHeight, gap = head * 1.2;
    let x = right ? fx + gap : fx - gap - bw;
    x = clamp(x, 24, W - 24 - bw);
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h")) || 64;
    const y = clamp(fy - bh * .35, bar + 16, H - bh - 24);
    bio.classList.toggle("from-left", !right);
    if (jump) bio.style.transition = "none";
    Object.assign(bio.style, { left: x.toFixed(0) + "px", top: y.toFixed(0) + "px" });
    if (jump) { void bio.offsetWidth; bio.style.transition = ""; }
  }

  // spotlight geometry (in the pinned picture's own coordinates)
  const spot = $("#spot");
  const S = { w: 0, h: 0, tx: 0, ty: 0, x: 0, y: 0, live: false };
  const spotTurn = $("#spotTurn");
  function layoutSpot() {
    S.w = pin.clientWidth; S.h = pin.clientHeight;
    spot.style.setProperty("--sr", Math.ceil(Math.hypot(S.w / 2, S.h)) + 8 + "px");   // from the lamp to the furthest corner
    spot.style.setProperty("--sd", S.h + "px");
    if (!S.tx && !S.ty) { // start on Jackson's face
      const j = people[0].canvas.getBoundingClientRect(), t = pin.getBoundingClientRect();
      S.tx = S.x = (j.left + j.right) / 2 - t.left || S.w * .45;
      S.ty = S.y = j.top - t.top + j.height * .2 || S.h * .5;
    }
  }
  layoutTeam();
  // The lamp hangs at the top centre. The cursor only aims it: the beam runs
  // from the lamp through the cursor and straight on off the bottom of the page.
  function drawSpot() {
    const sx = S.w / 2, sy = 2, drop = S.h - sy;
    // where the aim ray crosses the bottom edge; a cursor near the lamp still points down
    const dy = Math.max(S.y - sy, drop * .08);
    const xc = clamp(sx + (S.x - sx) * drop / dy, S.w * .06, S.w * .94);
    const turn = `rotate(${(-Math.atan2(xc - sx, drop)).toFixed(4)}rad)`;
    if (turn === S.turn) return;                     // the same beam
    S.turn = turn;
    spotTurn.style.transform = turn;                 // the wedge is drawn pointing straight down: turn it about the lamp
  }
  // the beam only redraws while it is still moving
  function spotLoop() {
    if (!S.live) return;
    const dx = S.tx - S.x, dy = S.ty - S.y;
    if (Math.abs(dx) > .3 || Math.abs(dy) > .3 || S.dirty) {
      S.x += dx * .14; S.y += dy * .14; S.dirty = false;
      drawSpot();
    }
    requestAnimationFrame(spotLoop);
  }
  new IntersectionObserver(([en]) => {
    const was = S.live; S.live = en.isIntersecting;
    if (S.live && !was) { layoutSpot(); S.dirty = true; requestAnimationFrame(spotLoop); }
  }).observe(pin);

  const soloStep = () => stepsMode && step > 0;
  function onPointer(e) {
    if (soloStep()) return;          // the scroll picks who is on stage
    const t = pin.getBoundingClientRect();
    S.tx = e.clientX - t.left; S.ty = e.clientY - t.top;
    if (team.classList.contains("lights-off")) return;
    const p = personAt(e.clientX, e.clientY);
    setFocus(p);
    if (e.pointerType !== "mouse" && e.type === "pointerdown") holdTour(p);
  }
  team.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") onPointer(e); });
  team.addEventListener("pointerdown", onPointer);
  // a finger lifting also "leaves"; only a mouse leaving clears the focus
  team.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !soloStep()) setFocus(null); });
  addEventListener("scroll", () => applyStep(), { passive: true });
  new ResizeObserver(() => requestAnimationFrame(() => applyStep(true))).observe(team);

  /* Phones and tablets have no hover. In the one-row layout the
     spotlight tours the team by itself: it swings to each face in turn
     and plays their card. A tap picks someone; the tour waits a while,
     then carries on from them. (In steps mode the scroll does this.) */
  const touchOnly = matchMedia("(hover: none)");
  const TOUR_MS = 3600, HOLD_MS = 8000;
  let tourTimer = 0, tourIdx = -1, tourHoldUntil = 0;
  function aimAt(p) {
    const t = pin.getBoundingClientRect(), r = p.canvas.getBoundingClientRect(), f = FACE[p.id] || [.5, .3];
    S.tx = r.left + r.width * f[0] - t.left; S.ty = r.top + r.height * f[1] - t.top;
  }
  const touring = () => touchOnly.matches && !stepsMode && S.live && !team.classList.contains("lights-off");
  function playBar(ms) {
    bio.classList.remove("auto"); void bio.offsetWidth;
    bio.style.setProperty("--tour", ms + "ms"); bio.classList.add("auto");
  }
  function tourStep() {
    tourTimer = 0;
    if (!touring()) return;
    const wait = tourHoldUntil - performance.now();
    if (wait > 0) { tourTimer = setTimeout(tourStep, wait); return; }
    tourIdx = (tourIdx + 1) % people.length;
    const p = people[tourIdx];
    aimAt(p); setFocus(p); playBar(TOUR_MS);
    tourTimer = setTimeout(tourStep, TOUR_MS);
  }
  function startTour() { if (!tourTimer && touchOnly.matches && !stepsMode) tourTimer = setTimeout(tourStep, 600); }
  function stopTour() { clearTimeout(tourTimer); tourTimer = 0; bio.classList.remove("auto"); }
  function holdTour(p) {
    if (stepsMode) return;
    tourHoldUntil = performance.now() + HOLD_MS;
    if (p) { tourIdx = people.indexOf(p); playBar(HOLD_MS); } else bio.classList.remove("auto");
    if (!tourTimer) startTour();
  }
  let wasLit = false;
  new MutationObserver(() => {
    const lit = !team.classList.contains("lights-off");
    if (lit === wasLit) return;
    wasLit = lit;
    if (!stepsMode && lit) {
      // the first beam lands on Jackson, already there as it fades in
      const j = people.find((q) => q.id === "jackson");
      aimAt(j); S.x = S.tx; S.y = S.ty; S.dirty = true;
      setFocus(j);
      if (touring()) { tourIdx = people.indexOf(j); tourHoldUntil = performance.now() + TOUR_MS; playBar(TOUR_MS); }
    }
    if (stepsMode) applyStep(true); else if (touring()) startTour();
  }).observe(team, { attributes: true, attributeFilter: ["class"] });
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { if (stepsMode) applyStep(true); else startTour(); }
    else { stopTour(); if (touchOnly.matches && !stepsMode) setFocus(null); }
  }, { threshold: .35 }).observe(pin);
  touchOnly.addEventListener?.("change", () => (touchOnly.matches ? startTour() : stopTour()));
  /* ---------------------------------------------------------
     The clippings drop in one after another: each falls from right
     in front of your eyes (big, blurred, turning), lands on the page
     with a small bounce and stays where it fell. Scrolling on sweeps
     them away; coming back drops them again. Pressing a clipping
     bends it down under your finger.
     --------------------------------------------------------- */
  // var: applyStep can run before this point while the page first lays out
  var drop = $("#npDrop"), paperOn = false;
  const clips = () => $$(".np-clip", drop);
  const rotOf = (el) => parseFloat(getComputedStyle(el).getPropertyValue("--r")) || 0;
  function paperSync() {
    if (!drop) return;
    // as soon as you scroll on from Other Work (see updateStack), or while you are on the front page
    // (back from Jackson they come in as he goes, not once the scroll has settled)
    if (drop._back && (step !== 0 || viewTop(team) < 2)) drop._back = false;   // arrived (or off again)
    const want = stepsMode && step === 0 && (teamLanding || (current === team && (viewTop(team) < 2 || !!drop._sweep || drop._back)));
    // back up to Other Work: the clippings ride down with the page and are put away once it has gone
    if (drop._leaving && !want && viewTop(team) >= VH - 1) { drop._leaving = false; paperReset(); }
    if (want === paperOn) return;
    paperOn = want;
    clearTimeout(drop._thud); clearTimeout(drop._offT);
    const sweep = drop._sweep;
    if (want) {
      drop.classList.add("on");
      if (drop._leaving) { drop._leaving = false; return; }   // turned round before the page had gone: they are still there
      if (sweep) {
        // back from Jackson: the front page slides back in from the left as he goes off to the
        // right, at the same pace (played forward, not the push run backwards, so it
        // doesn't start slowly)
        drop.classList.remove("swept");
        if (sweep.every((a) => a.playState === "finished")) {
          const ease = getComputedStyle(document.documentElement).getPropertyValue("--ease").trim() || "ease-out";
          clips().forEach((c, k) => {
            const kf = sweep[k].effect.getKeyframes(), d = sweep[k].effect.getTiming().delay || 0;
            c.animate([{ transform: kf[kf.length - 1].transform }, { transform: kf[0].transform }],
              { duration: 900, delay: 90 - d, easing: ease, fill: "backwards" });
          });
          sweep.forEach((a) => a.cancel()); drop._sweep = null; drop._back = true;
          return;
        }
        sweep.forEach((a) => { a.playbackRate = -1; a.play(); });   // caught half way out: turn round
        Promise.all(sweep.map((a) => a.finished)).then(() => {
          if (paperOn && drop._sweep === sweep) { sweep.forEach((a) => a.cancel()); drop._sweep = null; }
        }).catch(() => {});
        return;
      }
      clips().forEach((c) => c.getAnimations().forEach((a) => a.cancel()));
      if (reduced) return;
      const P = "perspective(1100px) ";
      clips().forEach((c, k) => {
        const r = rotOf(c), side = k % 2 ? 1 : -1;
        // phones: the same fall, without the blur and the moving shadow (a phone redraws a changing filter by hand, every frame)
        if (LITE.matches) {
          c.animate([
            { transform: `${P}translate3d(${side * 6}%, -10%, 620px) rotateX(${20 + k * 3}deg) rotateY(${side * 9}deg) rotate(${r - side * 14}deg)`, opacity: 0, easing: "cubic-bezier(.5,0,.85,.5)" },
            { offset: .16, opacity: 1 },
            { offset: .66, transform: `${P}translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotate(${r * .6}deg)`, easing: "cubic-bezier(.2,.7,.3,1)" },
            { offset: .8, transform: `${P}translate3d(0, -1%, 24px) rotateX(-3deg) rotateY(0deg) rotate(${r * 1.25}deg)`, easing: "cubic-bezier(.5,0,.6,1)" },
            { transform: `${P}translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotate(${r}deg)`, opacity: 1 },
          ], { duration: 900, delay: k * 150, fill: "backwards" });
          return;
        }
        c.animate([
          { transform: `${P}translate3d(${side * 6}%, -10%, 620px) rotateX(${20 + k * 3}deg) rotateY(${side * 9}deg) rotate(${r - side * 14}deg)`,
            opacity: 0, filter: "blur(6px)", easing: "cubic-bezier(.5,0,.85,.5)" },
          { offset: .16, opacity: 1 },
          { offset: .66, transform: `${P}translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotate(${r * .6}deg)`,
            filter: "blur(0px)", easing: "cubic-bezier(.2,.7,.3,1)" },
          { offset: .8, transform: `${P}translate3d(0, -1%, 24px) rotateX(-3deg) rotateY(0deg) rotate(${r * 1.25}deg)`, easing: "cubic-bezier(.5,0,.6,1)" },
          { transform: `${P}translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotate(${r}deg)`, opacity: 1,
            filter: "blur(0px)" },
        ], { duration: 900, delay: k * 150, fill: "backwards" });
      });
      // the thud of the first one landing
      drop._thud = setTimeout(() => { try { navigator.vibrate?.(10); } catch {} }, 600);
      return;
    }
    const away = stepsMode && current === team && step > 0;
    if (away && !reduced) {
      // on to Jackson: he slides in from the right and pushes the whole front page out to
      // the left, at his pace, the clippings nearest the left edge going first; they wait
      // there (so they can come back the same way)
      let anims = sweep;
      if (anims) anims.forEach((a) => { a.playbackRate = 1; a.play(); });   // they were still coming back: turn round
      else {
        const all = clips();
        all.forEach((c) => c.getAnimations().forEach((a) => a.finish()));   // a drop still going lands first
        const ease = getComputedStyle(document.documentElement).getPropertyValue("--ease").trim() || "ease-out";
        anims = all.map((c, k) => {
          // far enough that even its rightmost corner clears the left of the screen
          const rr = c.getBoundingClientRect(), dx = rr.right + 40, r = rotOf(c);
          const dy = (k % 2 ? -1 : 1) * 10, spin = -3 - (k % 3) * 2;
          return c.animate([
            { transform: `translate(0px, 0px) rotate(${r}deg)` },
            { transform: `translate(${(-dx).toFixed(0)}px, ${dy}px) rotate(${r + spin}deg)` }],
            { duration: 900, delay: Math.round(Math.max(0, rr.left) / innerWidth * 90), easing: ease, fill: "both" });
        });
        drop._sweep = anims;
      }
      Promise.all(anims.map((a) => a.finished)).then(() => {
        if (!paperOn && drop._sweep === anims) drop.classList.add("swept");
      }).catch(() => {});
      return;
    }
    // the page itself is moving off (back up to Other Work): leave them on it
    if (stepsMode && !reduced && step === 0 && !sweep && drop.classList.contains("on") && viewTop(team) < VH - 1) { drop._leaving = true; return; }
    paperReset();
  }
  /** everything back, out of sight, ready to drop again */
  function paperReset() {
    if (paperOn) return;
    clips().forEach((c) => c.getAnimations().forEach((a) => a.cancel()));
    drop._sweep = null; drop._leaving = false; drop._back = false; drop.classList.remove("on", "swept");
  }
  // press: the clipping bends down where you touch it and catches the light
  if (paper) {
    let held = null;
    const tilt = (clip, e, k, ps) => {
      const sh = $(".np-sheet", clip), r = sh.getBoundingClientRect();
      const nx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), ny = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
      sh.style.setProperty("--ry", (nx * k).toFixed(2) + "deg");
      sh.style.setProperty("--rx", (-ny * k).toFixed(2) + "deg");
      sh.style.setProperty("--gx", (50 - nx * 40).toFixed(0) + "%");
      sh.style.setProperty("--gy", (50 - ny * 40).toFixed(0) + "%");
      sh.style.setProperty("--ps", ps); sh.style.setProperty("--sh", 1);
      clip.classList.add("lit");
    };
    const release = (clip) => {
      if (!clip) return;
      clip.classList.remove("pressing", "lit");
      const sh = $(".np-sheet", clip);
      ["--rx", "--ry", "--ps", "--sh"].forEach((v) => sh.style.removeProperty(v));
    };
    paper.addEventListener("pointerdown", (e) => {
      const clip = e.target.closest(".np-clip"); if (!clip || reduced) return;
      release(held); held = clip; clip.classList.add("pressing"); tilt(clip, e, 12, .96);
    });
    paper.addEventListener("pointermove", (e) => {
      if (reduced) return;
      if (held) { tilt(held, e, 12, .96); return; }
      const clip = e.target.closest(".np-clip");
      if (e.pointerType === "mouse") { clips().forEach((c) => c !== clip && release(c)); if (clip) tilt(clip, e, 5, 1); }
    });
    ["pointerup", "pointercancel"].forEach((t) => addEventListener(t, () => { release(held); held = null; }));
    paper.addEventListener("pointerleave", () => clips().forEach(release));
  }
  /** steps mode: scroll to that person's own screen (the front page is screen 0) */
  function goToPerson(id) {
    const n = NAT.get(team);
    if (n) scrollTo({ top: n.top + (STEP_ORDER.indexOf(id) + 1) * VH, behavior: reduced ? "auto" : "smooth" });
  }
  // the front page: each story opens its person's screen
  if (paper) for (const art of $$("article", paper)) {
    const id = art.dataset.id;
    art.tabIndex = 0; art.setAttribute("role", "link");
    art.setAttribute("aria-label", `${BIOS[id].name}, ${BIOS[id].role.toLowerCase()}: read more`);
    art.addEventListener("click", () => stepsMode && goToPerson(id));
    art.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (stepsMode) goToPerson(id); } });
  }
  // keyboard: tab through the team in seniority order
  people.forEach((p) => {
    p.btn.addEventListener("focus", () => {
      team.classList.remove("lights-off");
      if (stepsMode) { goToPerson(p.id); return; }
      aimAt(p);
      setFocus(p);
    });
    p.btn.addEventListener("blur", () => { if (!stepsMode) setFocus(null); });
  });

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */
  layoutStack();
  runGlobe();
  updateWork();
  place(G.x, G.y);
  const boot = () => {
    document.body.classList.add("ready"); bootAt = performance.now();
    fitHeads();
    sizeWorkHolders();   // again now the fonts are in: the words' heights decide how much room the film windows get
    fitDreams();
    layoutTeam();
    setTimeout(() => { booted = true; pickSection(); }, reduced ? 0 : 1500); // let the hero text float in first
    // once the first page is up, films may be fetched ahead: first those of the first step that has any
    setTimeout(() => {
      warmOpen = true;
      const first = beats.find((b) => $("video", b));
      if (first) $$("video", first).forEach((v) => { if (!v.closest(".deck")) warm(v); });
      warmWait.forEach(warm); warmWait.clear();
    }, reduced ? 300 : 2600);
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
})();

/* Theme picker: only on localhost (or with ?themes in the address), to compare colour
   schemes while designing. The choice is remembered; brown is the site's theme (data-theme on <html>). */
(() => {
  const pick = document.getElementById("themePick");
  if (!pick) return;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]themes\b/.test(location.search);
  if (!local) return;
  const root = document.documentElement, btns = [...pick.querySelectorAll("button")];
  const mark = () => btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === (root.dataset.theme || "teal"))));
  btns.forEach((b) => b.addEventListener("click", () => {
    const t = b.dataset.theme;
    if (t === "teal") delete root.dataset.theme; else root.dataset.theme = t;
    try { localStorage.setItem("zc-theme-2", t); } catch (e) {}
    mark();
  }));
  mark();
  pick.classList.add("on");
})();
