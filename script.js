/* =========================================================
   Pramod Rajoor — BIO-DATA | "Paper & Ink" behaviour
========================================================= */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- text shown while moving between pages ----------
     ✏️ CHANGE THIS: edit the words ([small label, big title, one-line caption])
     that appear on the coloured screen when you open each page. */
  var PAGES = {
    "index.html":     ["Welcome",    "Hello, I'm Pramod", "Scroll down and take a look around"],
    "about.html":     ["Chapter 01", "About me",          "Who I am and where I come from"],
    "education.html": ["Chapter 02", "Education",         "The road I've travelled so far"],
    "skills.html":    ["Chapter 03", "Skills",            "The tools I build with"],
    "projects.html":  ["Chapter 04", "Projects",          "Things I've made"],
    "contact.html":   ["Chapter 05", "Let's talk",        "Say hello, I'd love to hear from you"]
  };
  function pageInfo(file) { return PAGES[file] || PAGES["index.html"]; }
  function fileOf(path) { var f = (path || "").split("#")[0].split("?")[0].split("/").pop(); return f || "index.html"; }
  function setWipeText(file) {
    var p = pageInfo(file), w = document.getElementById("wipeText");
    if (!w) return;
    w.innerHTML = "<small>" + p[0] + "</small><b>" + p[1] + "</b><em>" + p[2] + "</em>";
  }

  /* ---------- injected UI: wipe, progress ring, toast ---------- */
  var scaf = document.createElement("div");
  scaf.innerHTML =
    '<div id="wipe"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i><i style="--i:3"></i><i style="--i:4"></i><div id="wipeText"></div></div>' +
    '<button id="toTop" aria-label="Back to top"><svg viewBox="0 0 48 48"><circle class="bg" cx="24" cy="24" r="20"/><circle class="fg" cx="24" cy="24" r="20"/></svg><b>&uarr;</b></button>' +
    '<div id="toast"></div>';
  while (scaf.firstChild) document.body.appendChild(scaf.firstChild);

  var CIRC = 2 * Math.PI * 20;
  var ringFg = $("#toTop .fg");
  ringFg.style.strokeDasharray = CIRC;
  ringFg.style.strokeDashoffset = CIRC;
  $("#toTop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* ---------- page transitions ---------- */
  function ready() { document.body.classList.add("ready"); }
  setWipeText(fileOf(location.pathname));   // text for the page you just arrived on
  window.addEventListener("load", function () {
    setTimeout(ready, 900);                  // keep the welcome text visible briefly
    sizeFooter(); buildRoute(); layoutStickers();
  });
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) { document.body.classList.remove("leaving"); setWipeText(fileOf(location.pathname)); ready(); }
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a) return;
    var h = a.getAttribute("href");
    if (!h || h.charAt(0) === "#" || /^(mailto:|tel:|https?:)/.test(h) || a.target === "_blank") return;
    e.preventDefault();
    document.body.classList.remove("menu");
    setWipeText(fileOf(h));                  // text for the page you are going to
    document.body.classList.add("leaving");
    setTimeout(function () { window.location.href = h; }, 1300);
  });

  /* ---------- mobile menu ---------- */
  var burger = $(".burger");
  if (burger) burger.addEventListener("click", function () {
    document.body.classList.toggle("menu");
    burger.textContent = document.body.classList.contains("menu") ? "Close" : "Menu";
  });

  /* ---------- footer reveal sizing ---------- */
  var foot = $(".reveal-foot"), page = $(".page");
  function sizeFooter() { if (foot && page) page.style.marginBottom = foot.offsetHeight + "px"; }
  window.addEventListener("resize", function () { sizeFooter(); buildRoute(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sizeFooter(); buildRoute(); layoutStickers(); });
  sizeFooter();

  /* ---------- mouse parallax variables ---------- */
  window.addEventListener("mousemove", function (e) {
    var root = document.documentElement;
    root.style.setProperty("--mx", ((e.clientX / innerWidth - 0.5) * 2).toFixed(3));
    root.style.setProperty("--my", ((e.clientY / innerHeight - 0.5) * 2).toFixed(3));
  });

  /* ---------- reveal on scroll ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  $$("[data-reveal]").forEach(function (el) { io.observe(el); });

  /* periodic table tiles: wave reveal */
  var tio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); tio.unobserve(e.target); } });
  }, { threshold: 0.2 });
  $$(".tile").forEach(function (t, i) { t.style.setProperty("--d", ((i % 6) * 0.08) + "s"); tio.observe(t); });

  var ptable = $(".ptable");
  if (ptable && window.matchMedia("(hover:hover)").matches) {
    var tiles = $$(".tile", ptable);
    ptable.addEventListener("mousemove", function (e) {
      tiles.forEach(function (t) {
        var r = t.getBoundingClientRect();
        var d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        var s = 1 + Math.max(0, 1 - d / 230) * 0.2;
        t.style.setProperty("--s", s.toFixed(3));
        t.style.zIndex = s > 1.08 ? 3 : 1;
      });
    });
    ptable.addEventListener("mouseleave", function () { tiles.forEach(function (t) { t.style.setProperty("--s", 1); t.style.zIndex = 1; }); });
  }

  /* ---------- counters ---------- */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, to = +el.dataset.count, t0 = null;
      cio.unobserve(el);
      (function step(t) {
        if (!t0) t0 = t;
        var p = clamp((t - t0) / 1500, 0, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach(function (el) { cio.observe(el); });

  /* ---------- highlighter words ---------- */
  var marks = $$(".mark").map(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="w">' + w + "</span>"; }).join(" ");
    return { el: el, words: $$(".w", el) };
  });

  /* ---------- crossing bands ---------- */
  var bands = $$(".band .track").map(function (t, i) {
    var html = t.innerHTML; t.innerHTML = html + html + html + html;
    return { t: t, dir: i % 2 ? -1 : 1, x: 0 };
  });

  /* ---------- stacking cards ---------- */
  var stacks = $$(".stack").map(function (s) { return $$(".card", s); });

  /* ---------- hero variable weight ---------- */
  var vn = $(".vname");

  /* ---------- education route ---------- */
  var route = $(".route"), rbase, rprog, rcar, rdots = [], rpts = [], rlen = 0;
  function buildRoute() {
    if (!route) return;
    var svg = $("svg", route);
    rbase = $(".base", svg); rprog = $(".prog", svg); rcar = $(".car", svg);
    var r = route.getBoundingClientRect();
    rdots = $$(".dot", route);
    rpts = rdots.map(function (d) {
      var b = d.getBoundingClientRect();
      return { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top };
    });
    if (!rpts.length) return;
    var d = "M" + rpts[0].x + "," + (rpts[0].y - 70) + " L" + rpts[0].x + "," + rpts[0].y;
    for (var i = 1; i < rpts.length; i++) {
      var a = rpts[i - 1], b = rpts[i];
      var k = (i % 2 ? 1 : -1) * Math.min(120, r.width * 0.16);
      var my = a.y + (b.y - a.y) * 0.5;
      d += " C" + (a.x + k) + "," + my + " " + (b.x - k) + "," + my + " " + b.x + "," + b.y;
    }
    var last = rpts[rpts.length - 1];
    d += " L" + last.x + "," + (last.y + 80);
    svg.setAttribute("viewBox", "0 0 " + r.width + " " + r.height);
    rbase.setAttribute("d", d); rprog.setAttribute("d", d);
    rlen = rprog.getTotalLength();
    rprog.style.strokeDasharray = rlen;
    rprog.style.strokeDashoffset = rlen;
  }
  function lenAtY(ty) {
    var lo = 0, hi = rlen;
    for (var k = 0; k < 18; k++) {
      var mid = (lo + hi) / 2;
      if (rprog.getPointAtLength(mid).y < ty) lo = mid; else hi = mid;
    }
    return lo;
  }

  /* ---------- flip ID card ---------- */
  var flip = $(".flipWrap"), idcard = $(".idcard");

  /* ---------- draggable stickers ---------- */
  var board = $(".board"), stk = board ? $$(".sticker", board) : [], zTop = 10;
  function layoutStickers() {
    if (!board) return;
    stk.forEach(function (s) {
      if (s.dataset.moved) return;
      var bw = board.clientWidth - s.offsetWidth, bh = board.clientHeight - s.offsetHeight - 30;
      s.style.left = Math.max(0, (+s.dataset.x / 100) * bw) + "px";
      s.style.top = Math.max(0, (+s.dataset.y / 100) * bh) + "px";
    });
  }
  stk.forEach(function (s) {
    var ox = 0, oy = 0, drag = false;
    s.addEventListener("pointerdown", function (e) {
      drag = true; s.setPointerCapture(e.pointerId);
      ox = e.clientX - s.offsetLeft; oy = e.clientY - s.offsetTop;
      s.style.zIndex = ++zTop; s.dataset.moved = "1";
    });
    s.addEventListener("pointermove", function (e) {
      if (!drag) return;
      s.style.left = clamp(e.clientX - ox, 0, board.clientWidth - s.offsetWidth) + "px";
      s.style.top = clamp(e.clientY - oy, 0, board.clientHeight - s.offsetHeight) + "px";
    });
    s.addEventListener("pointerup", function () { drag = false; });
    s.addEventListener("pointercancel", function () { drag = false; });
  });
  layoutStickers();

  /* ---------- copy email + toast ---------- */
  function toast(m) {
    var t = $("#toast"); t.textContent = m; t.classList.add("show");
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("show"); }, 2000);
  }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      var v = b.dataset.copy;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(function () { toast("Email copied to clipboard"); }, function () { toast("Copy this: " + v); });
      } else { toast("Copy this: " + v); }
    });
  });

  /* ---------- postcard tilt ---------- */
  var pc = $(".postcard");
  if (pc) {
    pc.addEventListener("mousemove", function (e) {
      var r = pc.getBoundingClientRect();
      pc.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(2) + "deg");
      pc.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - 0.5) * 6).toFixed(2) + "deg");
    });
    pc.addEventListener("mouseleave", function () { pc.style.setProperty("--rx", "0deg"); pc.style.setProperty("--ry", "0deg"); });
  }

  /* ---------- main loop ---------- */
  var lastY = scrollY, vel = 0;
  function frame() {
    var y = scrollY, docH = document.documentElement.scrollHeight - innerHeight;
    vel += ((y - lastY) - vel) * 0.12; lastY = y;

    ringFg.style.strokeDashoffset = CIRC * (1 - (docH > 0 ? clamp(y / docH, 0, 1) : 0));

    if (vn) vn.style.setProperty("--w", Math.round(900 - clamp(y / (innerHeight * 0.8), 0, 1) * 600));

    bands.forEach(function (b) {
      var period = b.t.scrollWidth / 4;
      b.x += b.dir * (0.7 + Math.abs(vel) * 0.5);
      if (b.x > period) b.x -= period;
      if (b.x < -period) b.x += period;
      b.t.style.transform = "translateX(" + (-b.x) + "px)";
    });

    marks.forEach(function (m) {
      var r = m.el.getBoundingClientRect();
      var p = clamp((innerHeight * 0.85 - r.top) / (innerHeight * 0.5 + r.height), 0, 1);
      var n = Math.floor(p * m.words.length * 1.12);
      m.words.forEach(function (w, i) { w.classList.toggle("on", i < n); });
    });

    stacks.forEach(function (cards) {
      for (var i = 0; i < cards.length - 1; i++) {
        var nt = cards[i + 1].getBoundingClientRect().top;
        var st = parseFloat(getComputedStyle(cards[i + 1]).top) || 0;
        var p = clamp((innerHeight - nt) / (innerHeight - st), 0, 1);
        cards[i].style.transform = "scale(" + (1 - p * 0.07).toFixed(4) + ")";
        cards[i].style.setProperty("--dim", (p * 0.3).toFixed(3));
      }
    });

    if (route && rlen) {
      var rr = route.getBoundingClientRect();
      var ty = clamp(innerHeight * 0.6 - rr.top, 0, rr.height);
      var L = lenAtY(ty);
      rprog.style.strokeDashoffset = rlen - L;
      var pt = rprog.getPointAtLength(L);
      rcar.setAttribute("cx", pt.x); rcar.setAttribute("cy", pt.y);
      rdots.forEach(function (d, i) { d.classList.toggle("on", ty >= rpts[i].y - 4); });
    }

    if (flip && idcard) {
      var fr = flip.getBoundingClientRect();
      var p2 = clamp(-fr.top / (flip.offsetHeight - innerHeight), 0, 1);
      var q = clamp((p2 - 0.08) / 0.7, 0, 1);
      var rot = q * 180;
      idcard.style.transform = "rotateZ(" + (-5 + q * 5).toFixed(2) + "deg) rotateY(" + rot.toFixed(2) + "deg)";
      flip.classList.toggle("flipped", rot > 90);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
