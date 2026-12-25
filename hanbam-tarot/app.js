/* app.js — 오늘의 카드 뽑기와 주제 뽑기. 글은 content.js, 기록은 store.js */
(function () {
  "use strict";
  var S = window.SITE || {};
  var CARDS = S.cards || [];
  var TOP = S.topics || {};
  var ST = window.TarotStore;
  var N = 11;
  var IMG = "/hanbam-tarot/assets/packs/dalbit/"; /* 달빛하루 덱 (12/25) */

  var stage = document.getElementById("stage");
  var inner = document.getElementById("stageInner");
  var fanEl = document.getElementById("fan");
  var hintEl = document.getElementById("hint");
  var drawSec = document.getElementById("draw");
  var reading = document.getElementById("reading");
  var more = document.getElementById("more");
  var cta = document.querySelector("[data-cta]");
  var cards = [], spreadValue = 0, phase = "idle", ticking = false, near = true;

  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (res) {
      var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove(); res();
    });
  }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function rnd() {
    if (window.crypto && crypto.getRandomValues) { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  }

  /* 글 채우기 */
  var kick = document.querySelector("[data-kicker]"); if (kick && S.kicker) kick.textContent = S.kicker;
  var h1 = document.querySelector("[data-headline]"); if (h1 && S.headline) h1.textContent = S.headline;
  var sb = document.querySelector("[data-sub]"); if (sb && S.sub) sb.textContent = S.sub;

  /* 카드 깔기 */
  for (var i = 0; i < N; i++) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "card";
    b.setAttribute("aria-label", "카드 " + (i + 1) + " 고르기");
    b.innerHTML = '<span class="flip"><span class="face back"></span><span class="face front"></span></span>';
    b.addEventListener("click", pick.bind(null, i));
    fanEl.appendChild(b); cards.push(b);
  }

  /* 스크롤로 펼치기 */
  function layout() {
    ticking = false;
    if (!near || phase !== "idle") return;
    var rect = stage.getBoundingClientRect();
    var total = stage.offsetHeight - window.innerHeight;
    var p = total > 0 ? (-rect.top) / total : 1;
    spreadValue = clamp((p - 0.06) / 0.6, 0, 1);
    var w = inner.clientWidth || 360, span = Math.min(w * 0.72, 460), s = spreadValue;
    for (var k = 0; k < N; k++) {
      var t = k / (N - 1) - 0.5;
      var rot = t * 46 * s + (1 - s) * ((k % 5) - 2) * 1.1;
      var x = t * span * s, y = t * t * 4 * 34 * s - (1 - s) * 6, sc = 0.66 + 0.34 * s;
      cards[k].style.transform = "translate(-50%,-50%) translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
      cards[k].style.zIndex = String(100 + k);
    }
    hintEl.textContent = s < 0.35 ? S.hintStack : S.hintFan;
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(layout); } }

  /* 오늘의 카드 뽑기 */
  function pick(i) {
    if (phase !== "idle") return;
    if (spreadValue < 0.4) { hintEl.textContent = "조금 더 내려서 카드를 퍼뜨려 봐"; return; }
    if (ST && ST.today()) { location.reload(); return; } /* 다른 탭에서 이미 뽑음 */
    phase = "picking";
    buzz(18);
    var idx = Math.floor(rnd() * CARDS.length);
    var rev = rnd() < 0.3;
    var el = cards[i];
    var pre = new Image(); pre.src = IMG + idx + ".webp";
    cards.forEach(function (c, k) { if (k !== i) c.classList.add("gone"); });
    el.classList.add("chosen");
    el.style.transform = "translate(-50%,-50%) translate3d(0,0,0) rotate(0deg) scale(1.28)";
    el.style.zIndex = "500";
    el.querySelector(".front").style.backgroundImage = "url(" + IMG + idx + ".webp)";
    hintEl.style.opacity = "0";
    setTimeout(function () { el.classList.add("flipped"); buzz([10, 40, 22]); }, 380);
    setTimeout(function () {
      if (ST) ST.add("today", idx, rev);
      renderReading(reading, idx, rev, "today");
      renderMore();
      reading.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 1250);
  }

  /* 해석 그리기 (오늘의 카드·주제 뽑기·공유 같이 씀) */
  function renderReading(box, idx, rev, topic, shared) {
    var c = CARDS[idx]; if (!c) return;
    var tp = TOP[topic] || TOP.today || { name: "오늘의 카드" };
    var line = topic && topic !== "today" && tp.up ? (rev ? tp.rev : tp.up) : (rev ? S.oneline.rev : S.oneline.up);
    var share = location.origin + location.pathname + "?c=" + idx + "&r=" + (rev ? 1 : 0) + (topic && topic !== "today" ? "&t=" + topic : "");
    box.innerHTML = [
      '<div class="pdp">',
        '<div class="pdp-img"><img src="' + IMG + idx + '.webp" width="240" height="412" alt="' + esc(c.n) + ' 카드' + (rev ? ' (역방향)' : '') + '"' + (rev ? ' class="rev"' : '') + '></div>',
        '<div class="pdp-info">',
          '<p class="kick">' + esc(shared ? "공유받은 " + tp.name : tp.name) + '</p>',
          '<h2>' + esc(c.n) + '</h2>',
          '<p class="en">' + esc(c.e) + '</p>',
          '<p class="kw">' + esc(rev ? c.r : c.a) + '</p>',
          '<div class="tags"><span class="tag on">' + (rev ? "역방향" : "정방향") + '</span><a class="tag" href="cards.html#' + idx + '">정·역 둘 다 보기</a></div>',
          '<p class="rtext">' + esc(rev ? c.dr : c.d) + '</p>',
          '<div class="oneline"><h3>' + esc(topic && topic !== "today" ? tp.name + " 한 줄" : (S.onelineTitle || "오늘의 한 줄")) + '</h3><p>' + esc(line) + '</p></div>',
          '<div class="share">',
            '<button class="pill dark" data-copy="' + esc(share) + '" type="button">결과 링크 복사</button>',
            shared ? '<a class="pill line" href="./">내 카드 뽑으러 가기</a>' : '<a class="pill line" href="calendar.html">내 달력에서 보기</a>',
          '</div>',
          shared ? '' : '<p class="rnote">이 결과는 이 기기에 저장됐어. 밤 12시(한국 시간)가 지나면 새 카드가 열려.</p>',
        '</div>',
      '</div>'
    ].join("");
    box.hidden = false;
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (!b) return;
    copyText(b.getAttribute("data-copy")).then(function () {
      var t = b.textContent; b.textContent = "복사했어";
      setTimeout(function () { b.textContent = t; }, 1600);
    });
  });

  /* 주제로 한 장 더 (하루 통합 무료 횟수 안에서) */
  var topicOut = null;
  function renderMore() {
    if (!more || !ST) return;
    var left = ST.freeLeft();
    var done = ST.byDate(ST.kstDay()).filter(function (r) { return r.topic !== "today"; });
    var chips = ["love", "money", "work", "relation"].map(function (k) {
      return '<button class="pill line" type="button" data-topic="' + k + '"' + (left ? "" : " disabled") + '>' + esc(TOP[k].name) + '</button>';
    }).join("");
    var prev = done.map(function (r) {
      var c = CARDS[r.card];
      return '<li><b>' + esc(TOP[r.topic] ? TOP[r.topic].name : r.topic) + '</b> ' + esc(c.n) + (r.rev ? " (역)" : "") + ' · ' + esc(r.rev ? c.r : c.a) + '</li>';
    }).join("");
    more.innerHTML = [
      '<div class="sec-h"><h2>주제로 한 장 더</h2><span class="left" aria-live="polite">오늘 무료 <b>' + left + '</b>/' + ST.FREE_PER_DAY + '회 남음</span></div>',
      '<p class="more-sub">' + (left ? "오늘의 카드까지 합쳐 하루 " + ST.FREE_PER_DAY + "번 무료야. 궁금한 주제를 골라." : "오늘 무료 횟수를 다 썼어. 내일 다시 와 줘. 추가 뽑기는 준비 중이야.") + '</p>',
      '<div class="topics">' + chips + '</div>',
      prev ? '<ul class="done">' + prev + '</ul>' : '',
      '<div class="reading sub" id="topicOut" hidden></div>'
    ].join("");
    more.hidden = false;
    topicOut = document.getElementById("topicOut");
  }
  if (more) more.addEventListener("click", function (e) {
    var b = e.target.closest("[data-topic]"); if (!b || b.disabled || !ST) return;
    if (ST.freeLeft() < 1) { renderMore(); return; }
    buzz(18);
    var topic = b.getAttribute("data-topic");
    var idx = Math.floor(rnd() * CARDS.length), rev = rnd() < 0.3;
    ST.add(topic, idx, rev);
    renderMore();
    topicOut.classList.add("pop");
    renderReading(topicOut, idx, rev, topic);
    topicOut.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function done(msg) {
    if (sb) sb.textContent = msg;
    drawSec.hidden = true;
    drawSec.removeAttribute("id");
    var a = document.createElement("span"); a.id = "draw"; reading.parentNode.insertBefore(a, reading);
    if (location.hash === "#draw") setTimeout(function () { reading.scrollIntoView(); }, 0);
    if (cta) { cta.textContent = "오늘 카드 보기"; cta.setAttribute("href", "#reading"); }
  }

  /* 시작 */
  var params = new URLSearchParams(location.search);
  var sharedCard = params.get("c");
  var saved = ST ? ST.today() : null;

  if (sharedCard !== null && +sharedCard >= 0 && +sharedCard < CARDS.length) {
    var st = params.get("t"); if (!TOP[st]) st = "today";
    done("공유받은 카드야. 내 카드는 내 화면에서 뽑아 봐.");
    if (cta) { cta.textContent = "공유받은 카드 보기"; }
    renderReading(reading, parseInt(sharedCard, 10), params.get("r") === "1", st, true);
  } else if (saved) {
    if (h1) h1.textContent = "오늘의 카드";
    done("오늘 카드는 이미 뽑았어. 아래에서 다시 볼 수 있어.");
    renderReading(reading, saved.card, saved.rev, "today");
    renderMore();
  } else {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { near = e[0].isIntersecting; if (near) req(); }, { rootMargin: "200px 0px" }).observe(stage);
    }
    layout();
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
  }
})();
