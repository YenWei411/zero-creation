/* A measuring panel, shown only when the address ends in ?hud. It is for checking the site on a real phone:
   where the page is, how evenly frames are drawn, and how each film that should be playing is loading. */
(() => {
  const t0 = performance.now(), sec = (t) => ((t - t0) / 1000).toFixed(1);
  const log = [];                       // what moved the page while it was loading
  let lastY = scrollY;
  const note = (s) => { if (log.length < 12) log.push(sec(performance.now()) + "s " + s); };
  addEventListener("scroll", () => {
    if (performance.now() - t0 > 9000 || Math.abs(scrollY - lastY) < 40) return;
    note("y" + Math.round(lastY) + ">" + Math.round(scrollY)); lastY = scrollY;
  }, { passive: true });
  const gaps = []; let last = 0;
  const raf0 = window.requestAnimationFrame.bind(window);
  (function tick(t) { if (last) gaps.push([t, t - last]); last = t; while (gaps.length && gaps[0][0] < t - 2000) gaps.shift(); raf0(tick); })(performance.now());
  /* Which of the page's own callbacks took long: every frame, timer, event, observer and play() call is timed.
     If a slow frame has no slow callback to go with it, the time went into drawing, not into script. */
  let slowest = [];   // [ms, label] since the last touch
  const label = (fn, kind, site) => kind + " " + (site || fn.name || String(fn).replace(/\s+/g, " ").slice(0, 40));
  // where in app.js something was scheduled from: the first line of the call stack that is not this file
  const here = () => { const m = (new Error().stack || "").split("\n").filter((l) => /app\.js/.test(l))[0]; const n = m && /app\.js:(\d+)/.exec(m); return n ? "@" + n[1] : ""; };
  const slowPut = (d, text) => { slowest.push([d, text]); slowest.sort((x, y) => y[0] - x[0]); slowest.length = Math.min(slowest.length, 4); };
  /* time a callback together with whatever continues straight after it (an async function picking up after an
     await runs as soon as the callback that woke it returns, and that is where the page's sequences do their work) */
  const timed = (fn, kind, site) => function () {
    const a = performance.now();
    queueMicrotask(() => { const d = performance.now() - a; if (d > 12) slowPut(d, label(fn, kind, site)); });
    return fn.apply(this, arguments);
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) => raf(timed(fn, "raf", here()));
  const st = window.setTimeout.bind(window);
  window.setTimeout = (fn, ms, ...r) => st(typeof fn === "function" ? timed(fn, "timer" + Math.round(ms || 0), here()) : fn, ms, ...r);
  const ael = EventTarget.prototype.addEventListener, wrapped = new WeakMap();
  EventTarget.prototype.addEventListener = function (type, fn, opt) {
    if (typeof fn !== "function") return ael.call(this, type, fn, opt);
    let w = wrapped.get(fn); if (!w) { w = timed(fn, "on" + type, here()); wrapped.set(fn, w); }
    return ael.call(this, type, w, opt);
  };
  for (const name of ["IntersectionObserver", "ResizeObserver", "MutationObserver"]) {
    const O = window[name]; if (!O) continue;
    window[name] = function (cb, opt) { return new O(timed(cb, name.slice(0, 6), here()), opt); };
    window[name].prototype = O.prototype;
  }
  const then = Promise.prototype.then;
  Promise.prototype.then = function (ok, no) {
    const site = here();
    return then.call(this, typeof ok === "function" && site ? timed(ok, "then", site) : ok, no);
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { const a = performance.now(); const r = play.call(this); const d = performance.now() - a; if (d > 8) slowPut(d, "play() " + (this.dataset.film || "")); return r; };

  let worstEver = 0, slowEver = 0, resizes = 0, touching = false, snaps = 0, restY = scrollY, restT = 0;
  // the page moving by itself, with no finger on it and long after the last touch: something re-snapped it
  addEventListener("touchstart", () => { touching = true; }, { passive: true });
  addEventListener("touchend", () => { touching = false; restT = performance.now(); }, { passive: true });
  addEventListener("scroll", () => {
    if (!touching && performance.now() - restT > 1500 && performance.now() - t0 > 9000 && Math.abs(scrollY - restY) > 60) { snaps++; note("self-move y" + Math.round(restY) + ">" + Math.round(scrollY)); }
    restY = scrollY;
  }, { passive: true });
  addEventListener("DOMContentLoaded", () => {
    const el = document.createElement("pre");
    el.style.cssText = "position:fixed;left:4px;top:calc(var(--bar-h,64px) + 4px);z-index:2147483647;margin:0;padding:4px 6px;max-width:92vw;" +
      "font:10px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.72);border-radius:4px;pointer-events:none;white-space:pre-wrap";
    document.body.append(el);
    const probe = document.createElement("div"); probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;visibility:hidden";
    document.body.append(probe);
    const m = document.getElementById("main");
    if (m && window.ResizeObserver) new ResizeObserver(() => resizes++).observe(m);
    addEventListener("pointerdown", () => { worstEver = 0; slowEver = 0; slowest = []; });   // a touch starts a fresh count
    setInterval(() => {
      const g = gaps.map((x) => x[1]), worst = Math.max(0, ...g), slow = g.filter((x) => x > 50).length;
      worstEver = Math.max(worstEver, worst); slowEver += g.filter((x, i) => x > 50 && gaps[i][0] > performance.now() - 500).length;
      const vids = [...document.querySelectorAll("video")].filter((v) => !v.paused || v.dataset.vis === "1").map((v) => {
        const b = v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0, q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : null;
        return (v.dataset.film || v.currentSrc || "-").replace(/.*media\//, "").replace(".mp4", "") + (v.classList.contains("spare") ? " SPARE" : "") + (v.getAttribute("src") ? "" : " (no src)") + " pre=" + v.preload + (v.paused ? " PAUSED" : "") + " rs" + v.readyState + " " +
          v.currentTime.toFixed(0) + "/" + b.toFixed(0) + "/" + (v.duration || 0).toFixed(0) + "s" + (q ? " drop " + q.droppedVideoFrames + "/" + q.totalVideoFrames : "") + (v.error ? " ERR" + v.error.code : "");
      });
      const vh = probe.offsetHeight || innerHeight;
      el.textContent = "y " + Math.round(scrollY) + " = page " + (scrollY / vh).toFixed(2) + "  vh " + vh + " ih " + innerHeight + "  marks " + document.querySelectorAll(".snap-mark").length + "  resized " + resizes + "  self-moves " + snaps + "\n" +
        "fps " + (g.length / 2).toFixed(0) + "  worst " + worst.toFixed(0) + "ms  >50ms " + slow + "   since touch: worst " + worstEver.toFixed(0) + "ms, slow " + slowEver + "\n" +
        (vids.length ? vids.join("\n") + "\n" : "") + (log.length ? "load: " + log.join("  ") : "load: no jump") +
        (slowest.length ? "\nslow script: " + slowest.map((x) => x[0].toFixed(0) + "ms " + x[1]).join(" | ") : "\nslow script: none");
    }, 500);
  });
  window.__hudNote = note;
  window.__hudSlow = (reset) => { const r = slowest.map((x) => x[0].toFixed(0) + "ms " + x[1]); if (reset) slowest = []; return r; };
})();

/* ?hud&off=a,b switches whole kinds of drawing off, to find which one a slow frame is paying for:
   video (nothing plays), films (the strips behind page 1), shadow, filter, anim, ui (the app chrome on the phone mock-ups) */
(() => {
  const m = /[?&]off=([\w,]+)/.exec(location.search); if (!m) return;
  const off = m[1].split(","), css = [];
  if (off.includes("video")) HTMLMediaElement.prototype.play = () => Promise.resolve();
  if (off.includes("films")) css.push("#films{display:none!important}");
  if (off.includes("shadow")) css.push("*,*::before,*::after{box-shadow:none!important;text-shadow:none!important}");
  if (off.includes("filter")) css.push("*,*::before,*::after{filter:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;mix-blend-mode:normal!important}");
  if (off.includes("anim")) css.push("*,*::before,*::after{animation:none!important;transition:none!important}");
  if (off.includes("ui")) css.push(".ui{display:none!important}");
  if (off.includes("mask")) css.push("*,*::before,*::after{-webkit-mask:none!important;mask:none!important}");
  const st = document.createElement("style"); st.textContent = css.join("\n"); document.documentElement.append(st);
})();

/* ?hud&bisect=N arrives on page N again and again, each time with one kind of drawing switched off, and lists
   the longest gap between frames for each: the one that brings the gap down is what the arrival is paying for.
   &sel=a|b adds selectors of your own to hide. */
(() => {
  const m = /[?&]bisect=(\d+)/.exec(location.search); if (!m) return;
  const N = +m[1], extra = (/[?&]sel=([^&]+)/.exec(location.search) || [, ""])[1];
  const all = "*,*::before,*::after";
  const cases = [["nothing off", ""], ["nothing off (again)", ""],
    ["shadows", all + "{box-shadow:none!important;text-shadow:none!important}"],
    ["filters+blend", all + "{filter:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;mix-blend-mode:normal!important}"],
    ["masks", all + "{-webkit-mask:none!important;mask:none!important;-webkit-mask-image:none!important;mask-image:none!important}"],
    ["transitions", all + "{transition:none!important}"],
    ["animations", all + "{animation:none!important}"],
    ["film strips", "#films{display:none!important}"],
    ["videos", "video{display:none!important}"],
    ...decodeURIComponent(extra).split("|").filter(Boolean).map((s) => [s, s + "{display:none!important}"])];
  const plain = /[?&]plain=(\d+)/.exec(location.search);
  if (plain) { cases.length = 0; for (let i = 0; i < +plain[1]; i++) cases.push(["run " + (i + 1), ""]); }
  const st = document.createElement("style"); document.documentElement.append(st);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = document.createElement("pre");
  out.style.cssText = "position:fixed;left:4px;bottom:8px;z-index:2147483647;margin:0;padding:4px 6px;font:10px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(120,0,0,.85);border-radius:4px;pointer-events:none;white-space:pre-wrap";
  addEventListener("load", async () => {
    document.body.append(out);
    const probe = document.createElement("div"); probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;visibility:hidden"; document.body.append(probe);
    const vh = probe.offsetHeight, lines = [];
    await wait(6500);
    for (const [name, css] of cases) {
      st.textContent = css;
      scrollTo({ top: (N - 1) * vh, behavior: "instant" }); await wait(2200);
      let worst = 0, sum = 0, n = 0, last = 0, on = true;
      (function tick(t) { if (last) { const d = t - last; worst = Math.max(worst, d); if (d > 34) sum += d; n++; } last = t; if (on) requestAnimationFrame(tick); })(performance.now());
      if (window.__hudSlow) window.__hudSlow(true);
      scrollTo({ top: N * vh, behavior: "smooth" }); await wait(3200); on = false;
      lines.push(name + ": worst " + worst.toFixed(0) + "ms, late " + sum.toFixed(0) + "ms, frames " + n + (window.__hudSlow ? " [" + window.__hudSlow(true).join("; ") + "]" : ""));
      out.textContent = "arriving on page " + N + " with … off\n" + lines.join("\n");
    }
    st.textContent = ""; out.textContent += "\ndone";
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) fetch("/__hud?bisect=" + N + "&r=" + encodeURIComponent(lines.join(" || "))).catch(() => {});
  });
})();

/* ?hud&auto walks the whole site by itself, a page at a time, and lists the longest gap between frames on each
   arrival; on the team page (wide screens) it also swings the spotlight from side to side. The result is shown,
   and sent to the local preview server's log (serve.mjs prints requests to /__hud), so a browser that cannot be
   driven from outside can still be measured: open the address in it and read the log. */
(() => {
  if (!/[?&]auto\b/.test(location.search)) return;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = document.createElement("pre");
  out.style.cssText = "position:fixed;right:4px;bottom:8px;z-index:2147483647;margin:0;padding:4px 6px;max-width:60vw;font:10px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,60,120,.88);border-radius:4px;pointer-events:none;white-space:pre-wrap";
  const raf = requestAnimationFrame.bind(window);
  // frames while fn runs: [longest gap, time lost to gaps over 34 ms, frames]
  async function watch(fn) {
    let worst = 0, late = 0, n = 0, last = 0, on = true;
    (function tick(t) { if (last) { const d = t - last; worst = Math.max(worst, d); if (d > 34) late += d - 17; n++; } last = t; if (on) raf(tick); })(performance.now());
    await fn(); on = false;
    return [Math.round(worst), Math.round(late), n];
  }
  addEventListener("load", async () => {
    document.body.append(out);
    out.textContent = "auto: waiting for the page";
    await wait(6500);
    const res = {}, marks = [...document.querySelectorAll(".snap-mark")].map((m) => m.offsetTop);
    // &from=7&to=10 walks only those pages (and leaves the spotlight out)
    const q = (n, d) => +((new RegExp("[?&]" + n + "=(\\d+)").exec(location.search) || [])[1] || d);
    const from = q("from", 1), to = Math.min(q("to", marks.length - 1), marks.length - 1), part = from > 1 || to < marks.length - 1;
    if (from > 1) { scrollTo({ top: marks[from - 1], behavior: "instant" }); await wait(3000); }
    for (let k = from; k <= to; k++) {
      res["p" + k] = await watch(async () => { scrollTo({ top: marks[k], behavior: "smooth" }); await wait(2800); });
      out.textContent = "auto: arriving on each page (worst gap ms, ms lost, frames)\n" + Object.entries(res).map(([a, b]) => a + " " + b.join("/")).join("  ");
    }
    const team = document.querySelector("#team");
    if (team && !team.classList.contains("steps") && !part) {
      scrollTo({ top: team.offsetTop, behavior: "instant" }); await wait(4500);
      const r = team.getBoundingClientRect(), t0 = performance.now();
      res.spot = await watch(async () => {
        while (performance.now() - t0 < 6000) {
          const u = (performance.now() - t0) / 1000;
          team.dispatchEvent(new PointerEvent("pointermove", { clientX: r.left + r.width * (.5 + .42 * Math.sin(u * 2.2)), clientY: r.top + r.height * (.5 + .15 * Math.sin(u * 3.1)), pointerType: "mouse", bubbles: true }));
          await new Promise((f) => raf(f));
        }
      });
    }
    const ua = navigator.userAgent, who = (/Version\/[\d.]+.*Safari/.test(ua) ? "Safari" : /Chrome\/\d+/.test(ua) ? "Chrome" : "other") + (/Mobile/.test(ua) ? "-mobile" : "") + " " + innerWidth + "x" + innerHeight + "@" + devicePixelRatio;
    out.textContent = "auto done: " + who + "\n" + Object.entries(res).map(([a, b]) => a + " " + b.join("/")).join("  ");
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) fetch("/__hud?who=" + encodeURIComponent(who) + "&r=" + encodeURIComponent(Object.entries(res).map(([a, b]) => a + ":" + b.join("/")).join(" "))).catch(() => {});
  });
})();
