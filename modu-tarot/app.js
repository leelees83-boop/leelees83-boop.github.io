/* app.js — 오늘의 카드 뽑기. 글은 content.js */
(function () {
  "use strict";
  var S = window.SITE || {};
  var CARDS = S.cards || [];
  var N = 11;
  var LOCK_KEY = "motd.tarot.v1";
  var IMG = "/modu-tarot/assets/card/";

  var stage = document.getElementById("stage");
  var inner = document.getElementById("stageInner");
  var fanEl = document.getElementById("fan");
  var hintEl = document.getElementById("hint");
  var drawSec = document.getElementById("draw");
  var reading = document.getElementById("reading");
  var cta = document.querySelector("[data-cta]");
  var cards = [], spreadValue = 0, phase = "idle", ticking = false, near = true;

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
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

  /* 뽑기 */
  function pick(i) {
    if (phase !== "idle") return;
    if (spreadValue < 0.4) { hintEl.textContent = "조금 더 내려서 카드를 퍼뜨려 봐"; return; }
    phase = "picking";
    var idx = Math.floor(Math.random() * CARDS.length);
    var rev = Math.random() < 0.3;
    var el = cards[i];
    var pre = new Image(); pre.src = IMG + idx + ".webp";
    cards.forEach(function (c, k) { if (k !== i) c.classList.add("gone"); });
    el.classList.add("chosen");
    el.style.transform = "translate(-50%,-50%) translate3d(0,0,0) rotate(0deg) scale(1.28)";
    el.style.zIndex = "500";
    el.querySelector(".front").style.backgroundImage = "url(" + IMG + idx + ".webp)";
    hintEl.style.opacity = "0";
    setTimeout(function () { el.classList.add("flipped"); }, 380);
    setTimeout(function () { commit(idx, rev); }, 1250);
  }
  function commit(idx, rev) {
    try { localStorage.setItem(LOCK_KEY, JSON.stringify({ d: todayKey(), c: idx, rev: rev })); } catch (e) {}
    renderReading(idx, rev);
    reading.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* 해석 */
  function renderReading(idx, rev, shared) {
    var c = CARDS[idx]; if (!c) return;
    var share = location.origin + location.pathname + "?c=" + idx + "&r=" + (rev ? 1 : 0);
    reading.innerHTML = [
      '<div class="pdp">',
        '<div class="pdp-img"><img src="' + IMG + idx + '.webp" width="240" height="412" alt="' + esc(c.n) + ' 카드' + (rev ? ' (역방향)' : '') + '"' + (rev ? ' class="rev"' : '') + '></div>',
        '<div class="pdp-info">',
          '<p class="kick">' + esc(shared ? "공유받은 카드" : (S.readingKicker || "오늘의 카드")) + '</p>',
          '<h2>' + esc(c.n) + '</h2>',
          '<p class="en">' + esc(c.e) + '</p>',
          '<p class="kw">' + esc(rev ? c.r : c.a) + '</p>',
          '<div class="tags"><span class="tag on">' + (rev ? "역방향" : "정방향") + '</span><a class="tag" href="cards.html#' + idx + '">정·역 둘 다 보기</a></div>',
          '<p class="rtext">' + esc(rev ? c.dr : c.d) + '</p>',
          '<div class="oneline"><h3>' + esc(S.onelineTitle || "오늘의 한 줄") + '</h3><p>' + esc(rev ? S.oneline.rev : S.oneline.up) + '</p></div>',
          '<div class="share">',
            '<button class="pill dark" id="copyBtn" type="button">결과 링크 복사</button>',
            shared ? '<a class="pill line" href="./">내 카드 뽑으러 가기</a>' : '<a class="pill line" href="cards.html">카드 78장 둘러보기</a>',
          '</div>',
          '<p class="rnote">카드는 하루에 한 번만 뽑혀. 내일 다시 오면 새 카드가 기다리고 있어.</p>',
        '</div>',
      '</div>'
    ].join("");
    reading.hidden = false;
    var btn = document.getElementById("copyBtn");
    btn.addEventListener("click", function () {
      copyText(share).then(function () {
        btn.textContent = "복사했어";
        setTimeout(function () { btn.textContent = "결과 링크 복사"; }, 1600);
      });
    });
  }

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
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(LOCK_KEY) || "null"); } catch (e) {}

  if (sharedCard !== null && +sharedCard >= 0 && +sharedCard < CARDS.length) {
    done("공유받은 오늘의 카드야. 내 카드는 내 화면에서 뽑아 봐.");
    renderReading(parseInt(sharedCard, 10), params.get("r") === "1", true);
    if (cta) { cta.textContent = "공유받은 카드 보기"; }
  } else if (saved && saved.d === todayKey() && typeof saved.c === "number") {
    if (h1) h1.textContent = "오늘의 카드";
    done("오늘 카드는 이미 뽑았어. 아래에서 다시 볼 수 있어.");
    renderReading(saved.c, !!saved.rev);
  } else {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { near = e[0].isIntersecting; if (near) req(); }, { rootMargin: "200px 0px" }).observe(stage);
    }
    layout();
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
  }
})();
