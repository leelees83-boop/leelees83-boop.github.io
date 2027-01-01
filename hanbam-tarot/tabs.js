/* tabs.js — 한밤타로 공통 메뉴 (2026-12-25 님 작업 지시서 "메뉴 배치 최적화").
   - 휴대폰(720px 미만) 아래 5탭: 홈 · 카드 뽑기 · 라운지 · 카드 · 마이 (2026-12-30 님: 이벤트 → 사주, 이벤트는 menu.html 더 보기에 / 같은 날 님: 달빛 호수는 마이 더 보기로, 그 자리에 카드 탭 = cards.html 78장)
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
    event: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zM12 9c2-4 6-4 6-1.5S14 9 12 9z"/>',
    saju: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M8 4v16M12 4v16M16 4v16M4 12h16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    shelf: '<path d="M3 20h18"/><rect x="4" y="6" width="3" height="14"/><rect x="8" y="4" width="3" height="16"/><path d="M13 7.5l2.8-.8 3.6 12.5-2.8.8z"/>',
    pillar: '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/><path d="M3 12h4M10 12h4M17 12h4"/>',
    cards: '<rect x="3.5" y="6" width="10" height="15" rx="1.6" transform="rotate(-10 8.5 13.5)"/><rect x="10" y="3.5" width="10" height="15" rx="1.6" transform="rotate(8 15 11)"/>',
    my: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>'
  };
  var T = [["home", "홈", B], ["draw", "카드 뽑기", B + "menu.html#reading"], ["saju", "사주", B + "saju/"], ["cards", "카드", B + "menu.html#cards"], ["my", "마이", B + "menu.html#my"]];

  /* 지금 어디인지: home · draw · saju · friend · moon · fill(달 채우기) · my */
  function where() {
    var p = location.pathname, h = (location.hash || "").slice(1).split("?")[0];
    if (p === B || p === B + "index.html") return h === "friend" ? "draw" : /[?&]reading=/.test(location.search) ? "draw" : "home";
    if (p === B + "moon-lake.html") return "moon";
    if (p === B + "cards.html") return "cards";
    if (p.indexOf(B + "lounge/") === 0) return "saju";
    if (p === B + "saju/" || p === B + "saju/index.html") return h === "today" ? "stoday" : h === "me" ? "sme" : "shome";
    if (p === B + "saju/records.html") return "my";
    if (p.indexOf(B + "saju/") === 0) return "seojae";
    if (p === B + "menu.html") {
      if (h === "reading") return "draw";
      if (h === "event") return "event";
      if (h === "shop" || h === "dal" || h === "deco" || !h) return "fill";
      if (h === "moon") return "moon";
      if (h === "cards") return "cards";
      return "my";
    }
    if (/\/(calendar|deck-79|deck-dalbit|deck-hanbam|deck-mimiel|deck-fantasy|deck-purple|deck-dark|deck-baekya|deck-sogeum|deck-romance|guide)\.html$/.test(p)) return "my";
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
  var onLake = location.pathname === B + "moon-lake.html", onSaju = document.documentElement.classList.contains("sj-room");
  /* 2026-12-30 님: 사주 쪽은 따로 돌아가는 홈처럼 — 홈 · 오늘 운세 · 서재 · 내 사주 · 마이 */
  if (onSaju) T = [["shome", "홈", B + "saju/", "home"], ["stoday", "오늘 운세", B + "saju/#today", "sun"], ["seojae", "서재", B + "saju/seojae.html", "shelf"], ["sme", "내 사주", B + "saju/#me", "pillar"], ["my", "마이", B + "menu.html?sj=1#my"]];
  if (!document.querySelector(".htabs")) {
    var nav = document.createElement("nav");
    nav.className = "htabs"; nav.setAttribute("aria-label", "아래 메뉴");
    nav.innerHTML = '<div class="in">' + T.map(function (t) {
      var lab = t[1], href = t[2];
      if (t[0] === "moon" && onLake) { lab = "한밤타로"; href = B; }
      /* 2026-12-30 님: 가운데 칸은 그쪽 글 모음 — 타로 쪽 '라운지'(타로 글), 사주 쪽(html.sj-room) '서재'(사주 글). 두 쪽 오가기는 위 전환 버튼 */
      if (t[0] === "saju") { lab = "라운지"; href = B + "lounge/"; }
      return '<a href="' + href + '" data-t="' + t[0] + '"' + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' + I[t[3] || t[0]] + "</svg><span>" + lab + "</span></a>";
    }).join("") + "</div>";
    document.body.appendChild(nav); document.body.classList.add("has-htabs");
  }
  /* 2026-12-27 님: 위쪽 달 배지 옆에 지금 장착한 카드(덱)를 작게, 1초마다 뒤집힘. 누르면 마이의 카드 장착으로 */
  var EQI = { random: '<path d="M4 7h3.5c2 0 3 1 4.5 3.5S14.5 17 16.5 17H20M4 17h3.5c1.2 0 2-.4 2.8-1.2M14.2 8.2C15 7.4 15.8 7 17 7h3M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>', rotate: '<path d="M19 12a7 7 0 1 1-2-4.9M19 4v4h-4"/>' };
  function eq() {
    var dalB = document.querySelector(".hn .hn-dal"); if (!dalB || !window.HB_DECKS || onSaju) return; /* 12-31 사주 쪽은 달 숫자만, 타로 장착 카드는 안 띄움 */
    var D = HB_DECKS, d = D.by[D.current()], m = D.mode(); if (!d) return;
    var a = document.querySelector(".hn-eq");
    if (!a) { a = document.createElement("a"); a.className = "hn-eq"; a.href = B + "menu.html#cards"; dalB.parentNode.insertBefore(a, dalB); }
    var key = d.id + ":" + m; if (a.dataset.k === key) return; a.dataset.k = key;
    a.setAttribute("aria-label", "장착한 카드 · " + d.name + (m === "random" ? " · 랜덤" : m === "rotate" ? " · 로테이션" : ""));
    var f = d.dir + "t/" + d.art[0] + ".webp", b = d.dir + "t/back.webp", n = 0;
    function put() { if (++n < 2 || a.dataset.k !== key) return; a.innerHTML = '<i><img src="' + f + '" alt="" width="64" height="96"><img class="b" src="' + b + '" alt="" width="64" height="96"></i>' + (EQI[m] ? '<b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + EQI[m] + "</svg></b>" : ""); }
    [f, b].forEach(function (u) { var im = new Image(); im.onload = im.onerror = function () { (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(put); }; im.src = u; });
  }
  if (window.HB_DECKS) eq(); else if (!onSaju && document.querySelector(".hn .hn-dal")) { var dk = document.createElement("script"); dk.src = B + "decks.js?v=6"; dk.onload = eq; document.head.appendChild(dk); }
  addEventListener("hb:deck", eq);
  addEventListener("storage", function (e) { if (e.key && e.key.indexOf("mtDeck") === 0) eq(); });
  window.HNav = { mark: mark, dal: dal, eq: eq };
  mark(); dal();
  addEventListener("hashchange", mark);
  addEventListener("mt:dal-sync", dal);
  addEventListener("pageshow", function () { mark(); dal(); eq(); });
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
    var bs = document.createElement("script"); bs.src = B + "bgm.js?v=7"; bs.async = true; document.body.appendChild(bs);
  }
  /* 2026-12-28 폰 가로 덮개(brand.css)가 글자 입력 중 키보드 때문에 잘못 뜨지 않게 */
  (function () { var R = document.documentElement, t = function (e) { return e && e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || (e && e.target && e.target.isContentEditable); };
    document.addEventListener("focusin", function (e) { if (t(e)) R.classList.add("hb-kb"); });
    document.addEventListener("focusout", function (e) { if (t(e)) setTimeout(function () { var a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) R.classList.remove("hb-kb"); }, 300); }); })();
})();

/* 12-31 님 "마이 누르면 바로 나가 제일 먼저": 마이로 가는 링크를 누르면 마이 책을 첫 장(나)부터 */
document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href$="menu.html#my"],a[href="#my"]'); if (a) try { sessionStorage.removeItem("hbBookP"); } catch (x) {} }, true);

/* 01-01 님 "친구에게 보내기 누르면 밑에서 카톡 창이 올라와야지, 링크 복사만 돼": 공유는 전부 여기로.
   1) 카카오 JavaScript 키가 있으면 → 카톡 공유 창(카드 그림·제목·버튼)이 바로 뜸 (카카오 개발자 사이트에 도메인 등록 필요)
   2) 없으면 → 폰 기본 공유창(카톡·문자·인스타 등 고르는 창)
   3) 둘 다 안 되는 곳(카톡 안 브라우저 등) → 글과 링크 복사 + '다른 브라우저로 열기' 안내를 아래에 띄움
   카카오 키는 공개돼도 되는 'JavaScript 키'만 (REST·Admin 키는 절대 넣지 마). 비어 있으면 카카오 코드는 아예 안 불러옴(밖으로 나가는 요청 0). */
(function () {
  "use strict";
  var KAKAO_JS_KEY = ""; /* ← 카카오 개발자 사이트 > 내 애플리케이션 > 앱 키 > JavaScript 키 */
  var UA = navigator.userAgent || "", IN_KAKAO = /KAKAOTALK/i.test(UA);
  var kP = null;
  function kakao() {
    if (!KAKAO_JS_KEY) return Promise.reject(new Error("no key"));
    if (kP) return kP;
    kP = new Promise(function (ok, no) {
      if (window.Kakao && Kakao.Share) { try { if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY); } catch (_) {} return ok(Kakao); }
      var s = document.createElement("script");
      s.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js"; s.crossOrigin = "anonymous"; s.async = true;
      s.onload = function () { try { if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY); ok(Kakao); } catch (e) { no(e); } };
      s.onerror = function () { kP = null; no(new Error("sdk")); };
      document.head.appendChild(s);
    });
    return kP;
  }
  /* 공유 버튼이 있는 화면에서 손이 닿는 순간 미리 불러 둠(누르자마자 카톡 창이 뜨게) */
  if (KAKAO_JS_KEY) document.addEventListener("pointerdown", function once() { document.removeEventListener("pointerdown", once, true); kakao().catch(function () {}); }, true);
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return legacy(t); });
    return Promise.resolve(legacy(t));
  }
  function legacy(t) { var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0"; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (_) {} ta.remove(); return ok; }
  function note(msg, ext) {
    var d = document.getElementById("hbShareNote");
    if (!d) { d = document.createElement("div"); d.id = "hbShareNote"; d.setAttribute("role", "status"); d.style.cssText = "position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:10000;width:min(92vw,420px);box-sizing:border-box;padding:14px 16px;border-radius:14px;background:#2A2130;color:#FFFDF6;font:15px/1.5 inherit;box-shadow:0 8px 28px rgba(0,0,0,.35);text-align:center"; document.body.appendChild(d); }
    d.innerHTML = "<p style=\"margin:0\"></p>" + (ext ? "<p style=\"margin:10px 0 0;display:flex;gap:8px;justify-content:center;flex-wrap:wrap\"><a href=\"" + ext + "\" style=\"display:inline-block;padding:9px 16px;border-radius:999px;background:#F3DC9A;color:#291448;font-weight:700;text-decoration:none\">다른 브라우저로 열기</a><button type=\"button\" style=\"padding:9px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.5);background:none;color:#fff;font:inherit\">닫기</button></p>" : "");
    d.firstChild.textContent = msg;
    var b = d.querySelector("button"); if (b) b.onclick = function () { d.remove(); };
    clearTimeout(d.__t); d.__t = setTimeout(function () { if (d.parentNode) d.remove(); }, ext ? 9000 : 3500);
  }
  function share(o) {
    o = o || {};
    var title = o.title || "한밤타로", text = o.text || "", url = o.url || location.href, img = o.img || (location.origin + "/hanbam-tarot/assets/share/saju-brand.jpg");
    var viaSheet = function () {
      if (navigator.share) return navigator.share({ title: title, text: text, url: url }).then(function () { return "sheet"; }, function (e) { return e && e.name === "AbortError" ? "cancel" : fallback(); });
      return fallback();
    };
    var fallback = function () {
      return copyText(text + " " + url).then(function (ok) {
        if (IN_KAKAO) { note(ok ? "카톡 안에서는 공유창이 안 떠서 링크를 복사했어. 대화창에 붙여 넣거나, 다른 브라우저로 열어서 보내 줘." : "카톡 안에서는 공유창이 안 떠. 다른 브라우저로 열어서 보내 줘.", "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href)); return "copied-kakao"; }
        note(ok ? "이 브라우저엔 공유창이 없어서 링크를 복사했어. 메신저에 붙여 넣어 줘." : "복사가 안 됐어. 링크를 길게 눌러 복사해 줘.");
        return ok ? "copied" : "fail";
      });
    };
    if (!KAKAO_JS_KEY) return viaSheet();
    return kakao().then(function (K) {
      K.Share.sendDefault({ objectType: "feed", content: { title: title, description: text, imageUrl: img, link: { mobileWebUrl: url, webUrl: url } }, buttons: [{ title: o.button || "카드 보러 가기", link: { mobileWebUrl: url, webUrl: url } }] });
      return "kakao";
    }).catch(viaSheet);
  }
  window.HBShare = share;
  window.HBShare.kakaoOn = function () { return !!KAKAO_JS_KEY; };
  window.HBShare.inKakao = IN_KAKAO;
})();
