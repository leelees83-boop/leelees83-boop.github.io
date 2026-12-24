/* shell.js — 앱 화면 틀. 주소 뒤 #이름 으로 화면 전환.
   메뉴 순서(님 결정): 상점 · 이벤트 · 마이페이지 · 튜토리얼 · 공지사항 · 고객센터 | 설정 · 약관 */
(function () {
  "use strict";
  var CFG = window.MT_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var view = $("#view");
  var MENU = [
    ["shop", "상점"], ["event", "이벤트"], ["my", "마이페이지"], ["tutorial", "튜토리얼"], ["notice", "공지사항"], ["help", "고객센터"],
    null, ["settings", "설정"], ["terms", "약관"]
  ];
  var ownMap = { deck: "decks", frame: "frames", back: "backs" };
  var ent = { credits: 0, decks: [], frames: [], backs: [] };
  var shopKind = "all", cloud = null;
  var HERO = '<picture class="hero"><source media="(min-width:720px)" srcset="/hanbam-tarot/assets/brand/hero-pc-1280.webp"><img src="/hanbam-tarot/assets/brand/hero-m-720.webp" srcset="/hanbam-tarot/assets/brand/hero-m-720.webp 720w, /hanbam-tarot/assets/brand/hero-m-1200.webp 1200w" sizes="100vw" alt="한밤타로" width="1200" height="800"></picture>';

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function owned(it) { var f = ownMap[it.kind]; if (!f) return false; var g = (it.grant || {})[f] || []; return g.length && g.every(function (x) { return (ent[f] || []).indexOf(x) >= 0; }); }
  function head(kick, title, sub) { return '<p class="kick">' + kick + '</p><h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : ""); }

  var pages = {
    shop: function () {
      var kinds = [["all", "전체"]].concat(Object.keys(MT_CATALOG.kinds).map(function (k) { return [k, MT_CATALOG.kinds[k]]; }));
      var items = MT_CATALOG.items.filter(function (x) { return shopKind === "all" || x.kind === shopKind; });
      return HERO + head("SHOP", "상점", "추가 뽑기, 덱, 테두리, 카드 뒷면. 덱·테두리·뒷면은 한 번 사면 계속 소장이야.") +
        '<div class="chips">' + kinds.map(function (k) { return '<button class="pill' + (k[0] === shopKind ? " on" : "") + '" data-kind="' + k[0] + '">' + k[1] + '</button>'; }).join("") + '</div>' +
        '<div class="grid">' + items.map(function (x) {
          var own = owned(x);
          return '<div class="it">' + (x.badge ? '<span class="bd">' + esc(x.badge) + '</span>' : "") + '<span class="k">' + MT_CATALOG.kinds[x.kind] + '</span><span class="n">' + esc(x.name) + '</span><span class="d">' + esc(x.desc) + '</span><span class="p">' + MTPay.won(x.price) + '</span>' +
            (own ? '<span class="own">보유 중</span>' : '<button class="btn buy" data-buy="' + x.id + '">구매</button>') + '</div>';
        }).join("") + '</div>' +
        '<p class="note" style="margin-top:14px">카드 그림은 심사를 거친 작가 덱만 들어와. 확률로 나오는 상품(랜덤 팩)은 팔지 않아.</p>';
    },
    event: function () {
      return HERO + head("EVENT", "이벤트", "지금 받을 수 있는 혜택이야.") +
        '<div class="card"><b>가입 전 맛보기 ' + (CFG.guestTrial || 1) + '장</b><p class="sub" style="margin:4px 0 0">로그인 없이 한 장 뽑아 보고, 가입하면 그 기록이 계정으로 옮겨져.</p></div>' +
        '<div class="card"><b>매일 무료 ' + (CFG.freePerDay || 2) + '번</b><p class="sub" style="margin:4px 0 0">한국 시간 자정마다 다시 채워져. 친구 점은 횟수에 안 세.</p></div>' +
        '<div class="card soft"><b>준비 중</b><p class="sub" style="margin:4px 0 0">출석·친구 초대 이벤트는 정해지면 여기 올라와.</p></div>';
    },
    my: function () {
      var u = MTAuth.user();
      var rs = (window.TarotStore && TarotStore.all()) || [];
      var top = u
        ? '<div class="card"><div class="row"><div><b>' + esc(u.name || "이름 없음") + '</b><br><small>' + (u.test ? "시험 로그인 (이 기기에만)" : esc(u.email || "구글 로그인")) + '</small></div><button class="pill" data-act="logout">로그아웃</button></div>' +
          (function () { var m = MTAuth.migration(), er = MTAuth.syncError(); return '<div class="row"><small>기기 기록 → 계정</small><span class="' + (er ? "bad" : m ? "ok" : "") + '">' + (er ? "저장 실패 (" + esc(er) + ")" : m ? m.count + "장 저장됨" : "올리는 중") + '</span></div>' + (cloud != null ? '<div class="row"><small>계정에 있는 기록</small><span>' + cloud + '장</span></div>' : ""); })() + '</div>'
        : '<div class="card"><b>로그인이 필요해</b><p class="sub" style="margin:4px 0 12px">로그인하면 기록과 산 아이템이 계정에 남아.</p><button class="btn" data-act="login">로그인</button></div>';
      var owns = [];
      MT_CATALOG.items.forEach(function (x) { if (owned(x)) owns.push(x.name); });
      var orders = MTPay.orders().slice(0, 10);
      var st = { ready: "결제 안 함", done: "완료", fail: "실패", amount_mismatch: "금액 불일치" };
      return HERO + head("MY", "마이페이지") + top +
        '<div class="stats"><div class="stat"><b>' + (ent.credits || 0) + '</b><span>추가 뽑기</span></div><div class="stat"><b>' + TarotStore.freeLeft() + '</b><span>오늘 무료 남음</span></div><div class="stat"><b>' + rs.length + '</b><span>내 기록</span></div></div>' +
        '<h2>소장 아이템</h2><div class="card">' + (owns.length ? owns.map(function (n) { return '<div class="row"><span>' + esc(n) + '</span><span class="ok">보유</span></div>'; }).join("") : '<p class="note" style="margin:0">아직 없어. <a href="#shop">상점 가기</a></p>') + '</div>' +
        '<h2>결제 내역</h2><div class="card">' + (orders.length ? orders.map(function (o) { var it = MT_CATALOG.get(o.itemId); return '<div class="row"><div>' + esc(it ? it.name : o.itemId) + '<br><small>' + new Date(o.at).toLocaleString("ko-KR") + (o.stub ? " · 시험(이 기기)" : "") + '</small></div><div style="text-align:right"><b>' + MTPay.won(o.amount) + '</b><br><small>' + (st[o.status] || o.status) + '</small></div></div>'; }).join("") : '<p class="note" style="margin:0">결제 내역이 없어.</p>') + '</div>' +
        '<a class="btn line" href="/hanbam-tarot/calendar.html" style="margin-top:14px">날짜별 기록 보기</a>';
    },
    tutorial: function () {
      return head("HOW TO", "튜토리얼", "처음이면 이 순서대로 해 봐.") +
        '<ol class="steps"><li><div><b>질문 하나 떠올리기</b><br><small>오늘, 연애, 돈, 일, 관계 중 하나를 골라.</small></div></li>' +
        '<li><div><b>카드 펼치기</b><br><small>바퀴처럼 돌려 보다가 끌리는 카드에서 멈춰.</small></div></li>' +
        '<li><div><b>끝까지 당겨서 뽑기</b><br><small>아래로 끝까지 당겨야 뽑혀.</small></div></li>' +
        '<li><div><b>해석 읽고 친구에게 보내기</b><br><small>친구 점을 쳐서 SNS로 보낼 수 있어.</small></div></li></ol>' +
        '<a class="btn" href="/hanbam-tarot/" style="margin-top:16px">지금 뽑아 보기</a>';
    },
    notice: function () {
      return head("NOTICE", "공지사항") +
        '<details open><summary>앱 시험판 열림 · 2026.12.24</summary><p>로그인과 상점을 시험하는 중이야. 결제는 테스트 모드라 실제로 청구되지 않아.</p></details>' +
        '<details><summary>달빛하루 덱 추가 예정</summary><p>상점에서 소장 덱으로 팔 예정이야. 가격은 정식 오픈 때 확정돼.</p></details>';
    },
    help: function () {
      return head("HELP", "고객센터", "자주 묻는 것부터 봐.") +
        '<details><summary>무료로 몇 번 뽑을 수 있어?</summary><p>하루 ' + (CFG.freePerDay || 2) + '번이야. 한국 시간 자정에 다시 채워져.</p></details>' +
        '<details><summary>산 아이템은 어디서 봐?</summary><p>마이페이지 소장 아이템에 있어. 같은 계정으로 로그인하면 다른 기기에서도 보여.</p></details>' +
        '<details><summary>환불은 어떻게 해?</summary><p>환불 기준은 정식 오픈 전에 약관에 정해서 올릴게.</p></details>' +
        '<details><summary>기록이 사라졌어</summary><p>로그인 전 기록은 그 기기 브라우저에만 있어. 로그인하면 계정으로 옮겨져.</p></details>' +
        '<div class="card soft" style="margin-top:14px"><b>1:1 문의</b><p class="sub" style="margin:4px 0 0">문의 창구는 정식 오픈 때 열어.</p></div>';
    },
    settings: function () {
      var bgm = lsGet("mtBgm", "on") !== "off", deck = lsGet("mtDeck", "basic"), pack = lsGet("mtPack", "fancy");
      var u = MTAuth.user();
      function seg(key, val, opts) { return '<div class="seg" data-key="' + key + '">' + opts.map(function (o) { return '<button data-v="' + o[0] + '" class="' + (o[0] === val ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div>'; }
      return head("SETTINGS", "설정") +
        '<div class="card"><div class="switch"><span>배경음</span>' + seg("mtBgm", bgm ? "on" : "off", [["on", "켜기"], ["off", "끄기"]]) + '</div>' +
        '<div class="switch"><span>덱</span>' + seg("mtDeck", deck, [["basic", "기본"], ["dalbit", "달빛하루"]]) + '</div>' +
        '<div class="switch"><span>카드팩 연출</span>' + seg("mtPack", pack, [["classic", "클래식"], ["fancy", "화려"]]) + '</div></div>' +
        '<div class="card"><div class="row"><span>계정</span>' + (u ? '<button class="pill" data-act="logout">로그아웃</button>' : '<button class="pill on" data-act="login">로그인</button>') + '</div>' +
        '<div class="row"><span>로그인 방식</span><small>' + (MTAuth.isLive() ? "Firebase" : "시험 로그인") + '</small></div>' +
        '<div class="row"><span>결제 모드</span><small>' + (MTPay.isTest() ? "토스 테스트" : "실결제") + (MTPay.hasServer() ? " · 승인 서버 연결" : " · 승인 서버 없음") + '</small></div></div>' +
        '<p class="note">앱처럼 쓰려면: 휴대폰 브라우저 메뉴에서 "홈 화면에 추가".</p>';
    },
    terms: function () {
      return head("POLICY", "약관") +
        '<div class="list"><a href="/hanbam-tarot/terms.html">이용약관</a><a href="/hanbam-tarot/privacy.html">개인정보처리방침</a></div>' +
        '<div class="card soft" style="margin-top:12px"><b>결제·환불 정책 / 사업자 정보</b><p class="sub" style="margin:4px 0 0">통신판매업 신고 뒤 상호·대표자·사업자번호·통신판매업 번호와 환불 기준을 여기 적어야 해. 지금은 비어 있어.</p></div>';
    },
    menu: function () {
      return HERO + head("MORE", "더보기") + '<div class="list">' + MENU.map(function (m) { return m ? '<a href="#' + m[0] + '">' + m[1] + '</a>' : '<div class="div"></div>'; }).join("") + '</div>';
    }
  };

  function render() {
    var k = (location.hash || "#shop").slice(1).split("?")[0];
    if (!pages[k]) k = "shop";
    view.style.opacity = "0"; view.style.transform = "translateY(8px)";
    view.innerHTML = pages[k]();
    requestAnimationFrame(function () { view.style.transition = "opacity .22s ease, transform .22s ease"; view.style.opacity = "1"; view.style.transform = "none"; });
    document.querySelectorAll(".tabs a").forEach(function (a) { a.classList.toggle("on", a.dataset.t === k || (a.dataset.t === "menu" && ["tutorial", "notice", "help", "settings", "terms", "menu"].indexOf(k) >= 0)); });
    scrollTo(0, 0);
  }
  function refresh() {
    return Promise.all([
      MTAuth.entitlements().then(function (e) { ent = e; }).catch(function () {}),
      MTAuth.cloudCount().then(function (n) { cloud = n; })
    ]).then(render);
  }

  /* 로그인 창 */
  var sheet = $("#loginSheet"), pendingBuy = null;
  function openLogin(after) {
    pendingBuy = after || null;
    var p = MTAuth.providers(), live = MTAuth.isLive(), h = "";
    h += '<button class="btn" data-login="google"' + (live && p.google ? "" : " disabled") + '>구글로 계속하기</button>';
    h += '<button class="btn kakao" disabled>카카오로 계속하기 (준비 중)</button>';
    h += '<button class="btn naver" disabled>네이버로 계속하기 (준비 중)</button>';
    if (!live) h += '<button class="btn line" data-login="test">시험 로그인 (이 기기에만)</button>';
    $("#loginBtns").innerHTML = h;
    $("#loginNote").textContent = live ? "구글 계정으로 들어와. 기록과 산 아이템이 계정에 저장돼." : "실제 로그인은 Firebase 설정 뒤 켜져. 지금은 시험 로그인으로 흐름만 볼 수 있어.";
    sheet.hidden = false;
  }
  function afterLogin() { sheet.hidden = true; toast("로그인됐어"); refresh().then(function () { if (pendingBuy) location.href = "checkout.html?item=" + encodeURIComponent(pendingBuy); }); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button,a"); if (!t) return;
    if (t.dataset.close != null || e.target === sheet) { sheet.hidden = true; return; }
    if (t.dataset.kind) { shopKind = t.dataset.kind; render(); return; }
    if (t.dataset.buy) { if (!MTAuth.user()) openLogin(t.dataset.buy); else location.href = "checkout.html?item=" + encodeURIComponent(t.dataset.buy); return; }
    if (t.dataset.act === "login") { openLogin(); return; }
    if (t.dataset.act === "logout") { MTAuth.signOut().then(function () { ent = { credits: 0, decks: [], frames: [], backs: [] }; toast("로그아웃했어"); render(); }); return; }
    if (t.dataset.login === "google") { MTAuth.signInGoogle().then(afterLogin).catch(function (er) { toast(er.message || "로그인 실패"); }); return; }
    if (t.dataset.login === "test") { MTAuth.signInTest().then(afterLogin); return; }
    var seg = t.closest(".seg"); if (seg && t.dataset.v) { lsSet(seg.dataset.key, t.dataset.v); render(); toast("저장했어"); }
  });
  sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.hidden = true; });
  $("#openMenu").addEventListener("click", function () { location.hash = "#menu"; });
  if (!MTPay.isTest()) $("#testBar").hidden = true;
  addEventListener("hashchange", render);
  MTAuth.onChange(function () { refresh(); });
  MTAuth.ready.then(refresh, function () { toast("로그인 모듈을 못 불러왔어"); render(); });
  if (/[?&]login=1/.test(location.search)) MTAuth.ready.then(function () { if (!MTAuth.user()) openLogin(); });

  /* 앱처럼: 홈 화면 추가 + 오프라인 기본 캐시 (이 폴더 /hanbam-tarot/m/ 안에서만 동작) */
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(function () {}); });
})();
