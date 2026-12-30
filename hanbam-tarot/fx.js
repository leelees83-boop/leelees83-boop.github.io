/* fx.js — 모든 페이지 공통: 날짜, 메뉴 숨김, 서랍 메뉴, 알림 띠, 가로 줄 화살표 */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var dt = document.querySelector("[data-today]");
  if (dt) dt.textContent = new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
  var S = window.SITE || {};
  var ft = document.querySelector("[data-footer]"); if (ft && S.footer) ft.textContent = S.footer;

  /* 내리면 메뉴 숨기고, 올리면 보이기 */
  var nav = document.getElementById("nav"), lastY = window.scrollY, tick = false;
  function onScroll() {
    tick = false;
    var y = window.scrollY;
    if (nav) nav.classList.toggle("hide", y > 160 && y > lastY + 2);
    if (y < lastY - 2 || y < 160) nav && nav.classList.remove("hide");
    lastY = y;
  }
  window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* 서랍 메뉴 */
  var drawer = document.getElementById("drawer"), burger = document.querySelector(".burger");
  function setDrawer(open) {
    if (!drawer) return;
    drawer.hidden = !open;
    burger && burger.setAttribute("aria-expanded", String(open));
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) drawer.querySelector(".close").focus(); else burger && burger.focus();
  }
  if (burger) burger.addEventListener("click", function () { setDrawer(true); });
  if (drawer) {
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer || e.target.closest(".close")) setDrawer(false);
      else if (e.target.closest("a")) { drawer.hidden = true; document.documentElement.style.overflow = ""; }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !drawer.hidden) setDrawer(false); });
  }

  /* 알림 띠 돌리기 */
  var promo = document.querySelector("[data-promo]");
  var msgs = [
    ['하루 한 장, 가입 없이 무료로', '이용 안내 보기', 'guide.html'],
    ['밤 12시가 지나면 새 카드가 열려', '오늘 카드 뽑기', './#draw'],
    ['78장 카드 뜻을 한 장씩', '카드 둘러보기', 'cards.html']
  ];
  /* 2026-12-30 님: 사주 쪽(html.sj-room)은 사주 문구만 */
  if (document.documentElement.classList.contains("sj-room")) msgs = [
    ['사주 기초부터 한 편씩, 서재에서', '서재 보기', 'saju/seojae.html'],
    ['여덟 글자가 뭔지 처음부터', '첫 글 읽기', 'saju/saju-palja-first-step.html'],
    ['결과 전 광고 없이, 웹에서 전부', '사주 홈', 'saju/']
  ];
  if (promo && !reduce) {
    var k = 0;
    setInterval(function () {
      if (document.hidden) return;
      k = (k + 1) % msgs.length;
      promo.style.opacity = "0";
      setTimeout(function () {
        var m = msgs[k];
        promo.innerHTML = m[0] + '<small><a href="/hanbam-tarot/' + m[2].replace("./", "") + '">' + m[1] + '</a></small>';
        promo.style.opacity = "1";
      }, 350);
    }, 4500);
  }


  /* 나타나기 (CSS 전환, 라이브러리 없음) */
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    document.querySelectorAll(".sec, .page-h, .doc > *, .calwrap, .foot .cols").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; /* 첫 화면은 그대로 */
      el.classList.add("rv"); io.observe(el);
    });
  }

  /* 가로 줄 화살표 */
  function sync(rail) {
    var ar = document.querySelectorAll('[data-rail="' + rail.id + '"]');
    for (var i = 0; i < ar.length; i++) {
      var d = +ar[i].dataset.dir;
      ar[i].disabled = d < 0 ? rail.scrollLeft < 4 : rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4;
    }
  }
  document.querySelectorAll(".rail").forEach(function (rail) {
    sync(rail);
    rail.addEventListener("scroll", function () { sync(rail); }, { passive: true });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-rail]"); if (!b) return;
    var rail = document.getElementById(b.dataset.rail); if (!rail) return;
    rail.scrollBy({ left: +b.dataset.dir * rail.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  });
})();
