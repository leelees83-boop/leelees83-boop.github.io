/* tabs.js — 한밤타로 공통 메뉴 (2026-12-25 님 작업 지시서 "메뉴 배치 최적화").
   - 휴대폰(720px 미만) 아래 5탭: 홈 · 카드 뽑기 · 친구 뽑기 · 달빛 호수 · 마이
   - 위 헤더(.hn)의 PC 메뉴 6개와 달 숫자 배지는 각 페이지 HTML에 있고, 여기서는 지금 위치 표시와 숫자만 채움.
   - 결제 화면(checkout/success/fail)에는 안 붙음. */
(function () {
  "use strict";
  var B = "/hanbam-tarot/";
  var I = {
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
    draw: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2z"/>',
    friend: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.4 6-5.4s5.4 1.8 6 5.4"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14.8c1.6.7 2.6 2.4 3 5.2"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    my: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>'
  };
  var T = [["home", "홈", B], ["draw", "카드 뽑기", B + "menu.html#reading"], ["friend", "친구 뽑기", B + "#friend"], ["moon", "달빛 호수", B + "moon-lake.html"], ["my", "마이", B + "menu.html#my"]];

  /* 지금 어디인지: home · draw · friend · moon · fill(달 채우기) · my */
  function where() {
    var p = location.pathname, h = (location.hash || "").slice(1).split("?")[0];
    if (p === B || p === B + "index.html") return h === "friend" ? "friend" : /[?&]reading=/.test(location.search) ? "draw" : "home";
    if (p === B + "moon-lake.html") return "moon";
    if (p === B + "menu.html") {
      if (h === "reading") return "draw";
      if (h === "shop" || h === "dal" || h === "deco" || !h) return "fill";
      if (h === "moon") return "moon";
      return "my";
    }
    if (/\/(calendar|cards|deck-79|deck-dalbit|deck-hanbam|deck-mimiel|deck-fantasy|deck-purple|deck-dark|guide)\.html$/.test(p)) return "my";
    return "";
  }
  function mark() {
    var w = where();
    document.querySelectorAll(".htabs a, .hn-menu a").forEach(function (a) {
      var on = a.dataset.t === w; a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  /* 달 숫자: 보유(유료)만. DalStore 가 있으면 그걸, 없으면 이 기기 지갑 */
  function dal() {
    var n = 0;
    try { if (window.DalStore && DalStore.paid) n = DalStore.paid(); else { var s = JSON.parse(localStorage.getItem("mt.dal.v1") || "null"); n = (s && s.paid) || 0; } } catch (e) {}
    document.querySelectorAll("[data-dal]").forEach(function (b) { b.textContent = n; });
  }

  /* 4번째 칸(달빛 호수)은 토글: 달빛 호수에서는 '한밤타로'(홈으로) · 다른 화면에서는 '달빛 호수'(호수로) — 2026-12-27 대표님 */
  var onLake = location.pathname === B + "moon-lake.html";
  if (!document.querySelector(".htabs")) {
    var nav = document.createElement("nav");
    nav.className = "htabs"; nav.setAttribute("aria-label", "아래 메뉴");
    nav.innerHTML = '<div class="in">' + T.map(function (t) {
      var lab = t[1], href = t[2];
      if (t[0] === "moon" && onLake) { lab = "한밤타로"; href = B; }
      return '<a href="' + href + '" data-t="' + t[0] + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' + I[t[0]] + "</svg><span>" + lab + "</span></a>";
    }).join("") + "</div>";
    document.body.appendChild(nav); document.body.classList.add("has-htabs");
  }
  window.HNav = { mark: mark, dal: dal };
  mark(); dal();
  addEventListener("hashchange", mark);
  addEventListener("mt:dal-sync", dal);
  addEventListener("pageshow", function () { mark(); dal(); });
  addEventListener("storage", function (e) { if (!e.key || e.key.indexOf("mt.dal") === 0) dal(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) dal(); });
  setTimeout(dal, 800);
  /* 휴대폰에서만 웹앱(설치): PC 크롬 주소창의 '설치' 아이콘을 없애려고 manifest 링크는 휴대폰에서만 붙인다 (2026-12-26 대표님).
     정적 <link rel="manifest">는 모든 HTML 에서 뺐다. 손가락이 주된 포인터(coarse·hover 없음)이거나 휴대폰 UA 일 때만 붙인다. */
  (function () {
    var phone = false;
    try {
      phone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
        (window.matchMedia && matchMedia("(pointer: coarse)").matches && matchMedia("(hover: none)").matches);
    } catch (e) {}
    if (phone && !document.querySelector('link[rel="manifest"]')) {
      var ml = document.createElement("link");
      ml.rel = "manifest"; ml.href = B + "manifest.webmanifest";
      document.head.appendChild(ml);
    }
  })();
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register(B + "sw.js", { scope: B }).catch(function () {}); });
  /* 2026-12-27 배경 음악을 모든 페이지에: 음악 파일(bgm.js)이 안 붙은 페이지면 여기서 불러 줌 */
  if (!window.__hbBgm && !document.querySelector('script[src*="bgm.js"]')) {
    var bs = document.createElement("script"); bs.src = B + "bgm.js?v=5"; bs.async = true; document.body.appendChild(bs);
  }
})();
