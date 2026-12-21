/* fx.js — 화면 효과만 모아 둔 파일. 페이지마다 이 한 줄만 넣으면 같은 움직임이 붙습니다. */
(function () {
  "use strict";
  var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = mq.matches;

  /* 1. 진입 페이드 */
  document.documentElement.classList.add("js");
  requestAnimationFrame(function () { document.body.classList.add("loaded"); });

  /* 2. 상단 바 축소 */
  var bar = document.querySelector(".bar");
  var lastY = -1;
  function onScrollBar() {
    var y = window.scrollY || 0;
    if (y === lastY) return;
    lastY = y;
    if (bar) bar.classList.toggle("shrink", y > 12);
  }
  window.addEventListener("scroll", onScrollBar, { passive: true });
  onScrollBar();

  /* 3. 스크롤 리빌 */
  var groups = [
    ".hero .kicker", ".hero h1", ".hero .sub", ".hero .share",
    ".doc h2", ".doc p", ".doc ul", ".doc ol", ".doc .card-note",
    ".step", ".faq details", ".listwrap", ".reading .rkicker",
    ".reading .rgrid", ".reading .rtext", ".reading .oneline", ".reading .share"
  ];
  var targets = [];
  groups.forEach(function (sel) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest(".hero")) {
        // 히어로는 CSS에서 따로 처리
        continue;
      }
      if (el.classList.contains("rv")) continue;
      el.classList.add("rv");
      targets.push(el);
    }
  });

  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var sibs = el.parentNode ? Array.prototype.filter.call(el.parentNode.children, function (c) {
          return c.classList && c.classList.contains("rv");
        }) : [];
        var idx = Math.max(0, sibs.indexOf(el));
        el.style.transitionDelay = Math.min(idx, 5) * 70 + "ms";
        el.classList.add("in");
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* 4. 히어로 시차 이동 */
  var hero = document.querySelector(".hero");
  var heroIn = hero ? hero.querySelector("h1") : null;
  if (hero && heroIn && !reduce) {
    var raf = 0;
    var tick = function () {
      raf = 0;
      var y = window.scrollY || 0;
      var h = hero.offsetHeight || 1;
      if (y > h * 1.2) return;
      var p = Math.min(y / h, 1);
      heroIn.style.transform = "translate3d(0," + (p * 46).toFixed(1) + "px,0)";
      heroIn.style.opacity = String(1 - p * 0.55);
    };
    window.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
  }

  /* 5. 흐르는 글자 띠 */
  var words = (window.SITE && window.SITE.ticker) || "하루 한 장 · 묻는 데까지 · 78장 · 오늘의 카드 ·";
  if (!document.querySelector(".ticker")) {
    var heroEl = document.querySelector(".hero");
    if (heroEl && heroEl.parentNode) {
      var band = document.createElement("div");
      band.className = "ticker" + (reduce ? " still" : "");
      band.setAttribute("aria-hidden", "true");
      var inner = document.createElement("div");
      inner.className = "tickerIn";
      inner.textContent = (words + " ").repeat(8);
      band.appendChild(inner);
      heroEl.parentNode.insertBefore(band, heroEl.nextSibling);
    }
  }

  /* 6. 카드·썸네일 미세 기울임 (마우스 있는 화면만) */
  if (window.matchMedia("(hover:hover) and (pointer:fine)").matches && !reduce) {
    document.addEventListener("pointermove", function (ev) {
      var t = ev.target.closest ? ev.target.closest(".card, .thumb") : null;
      if (!t) return;
      var r = t.getBoundingClientRect();
      var dx = (ev.clientX - r.left) / r.width - 0.5;
      var dy = (ev.clientY - r.top) / r.height - 0.5;
      t.style.setProperty("--tx", (dx * 7).toFixed(2) + "deg");
      t.style.setProperty("--ty", (-dy * 7).toFixed(2) + "deg");
    }, { passive: true });
    document.addEventListener("pointerout", function (ev) {
      var t = ev.target.closest ? ev.target.closest(".card, .thumb") : null;
      if (!t) return;
      t.style.removeProperty("--tx");
      t.style.removeProperty("--ty");
    }, { passive: true });
  }
})();
