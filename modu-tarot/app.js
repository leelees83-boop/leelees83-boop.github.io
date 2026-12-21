/* app.js — 스크롤 무대와 카드 뽑기 엔진. 글은 content.js에서 읽습니다. */
(function () {
  "use strict";

  var S = window.SITE || {};
  var CARDS = S.cards || [];
  var COLS = 13, ROWS = 6;          // 덱 스프라이트 배치 (13 x 6 = 78장)
  var N = 11;                        // 무대에 까는 카드 수
  var LOCK_KEY = "motd.tarot.v1";

  var stage = document.getElementById("stage");
  var inner = document.getElementById("stageInner");
  var fanEl = document.getElementById("fan");
  var hintEl = document.getElementById("hint");
  var hero = document.getElementById("hero");
  var cards = [];
  var spreadValue = 0;
  var phase = "idle";

  /* ---------- 작은 도구 ---------- */
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function facePos(i) {
    var col = i % COLS, row = Math.floor(i / COLS);
    return (col * 100 / (COLS - 1)).toFixed(3) + "% " + (row * 100 / (ROWS - 1)).toFixed(3) + "%";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (res) {
      var ta = document.createElement("textarea");
      ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove(); res();
    });
  }

  /* ---------- 글 채우기 ---------- */
  document.title = S.name || "타로";
  document.querySelectorAll("[data-brand]").forEach(function (e) { e.textContent = S.name || ""; });
  var kick = document.querySelector("[data-kicker]"); if (kick && S.kicker) kick.textContent = S.kicker;
  var h1 = document.querySelector("[data-headline]"); if (h1 && S.headline) h1.textContent = S.headline;
  var sb = document.querySelector("[data-sub]"); if (sb && S.sub) sb.textContent = S.sub;
  var ft = document.querySelector("[data-footer]"); if (ft && S.footer) ft.textContent = S.footer;
  var dt = document.querySelector("[data-today]");
  if (dt) dt.textContent = new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });

  /* ---------- 카드 만들기 ---------- */
  function buildFan() {
    for (var i = 0; i < N; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.setAttribute("aria-label", "카드 " + (i + 1) + " 고르기");
      b.innerHTML = '<span class="flip"><span class="face back"></span><span class="face front"></span></span>';
      (function (idx, el) {
        el.addEventListener("click", function () { pick(idx); });
      })(i, b);
      fanEl.appendChild(b);
      cards.push(b);
    }
  }

  /* ---------- 스크롤로 카드 펼치기 ---------- */
  function layout() {
    var rect = stage.getBoundingClientRect();
    var total = stage.offsetHeight - window.innerHeight;
    var p = total > 0 ? (-rect.top) / total : 1;
    spreadValue = clamp((p - 0.10) / 0.62, 0, 1);

    var w = inner.clientWidth || 360;
    var span = Math.min(w * 0.72, 430);
    var s = spreadValue;

    cards.forEach(function (el, i) {
      if (el.classList.contains("chosen")) return;
      var t = N === 1 ? 0 : (i / (N - 1) - 0.5);
      var rot = t * 46 * s + (1 - s) * ((i % 5) - 2) * 1.1;
      var x = t * span * s;
      var y = (t * t * 4) * 34 * s - (1 - s) * 6;
      var sc = 0.66 + 0.34 * s;
      el.style.transform = "translate(-50%,-50%) translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
      el.style.zIndex = String(100 + i);
    });

    if (hintEl && phase === "idle") {
      hintEl.textContent = s < 0.35 ? S.hintStack : S.hintFan;
      hintEl.style.opacity = s > 0.98 ? "0.45" : "1";
    }
  }

  /* ---------- 카드 뽑기 ---------- */
  function pick(i) {
    if (phase !== "idle") return;
    if (spreadValue < 0.4) {
      hintEl.textContent = "조금 더 내려서 카드를 퍼뜨려 봐";
      return;
    }
    phase = "picking";
    var idx = Math.floor(Math.random() * CARDS.length);
    var rev = Math.random() < 0.3;
    var el = cards[i];

    cards.forEach(function (c, k) {
      if (k !== i) c.classList.add("gone");
    });
    el.classList.add("chosen");
    el.disabled = false;
    el.style.transform = "translate(-50%,-50%) translate3d(0,0,0) rotate(0deg) scale(1.28)";
    el.style.zIndex = "500";
    el.querySelector(".front").style.backgroundPosition = facePos(idx);

    if (hintEl) hintEl.style.opacity = "0";
    setTimeout(function () { el.classList.add("flipped"); }, 380);
    setTimeout(function () { commit(idx, rev); }, 1250);
  }

  function commit(idx, rev) {
    try { localStorage.setItem(LOCK_KEY, JSON.stringify({ d: todayKey(), c: idx, rev: rev })); } catch (e) {}
    renderReading(idx, rev);
    document.getElementById("reading").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- 해석 그리기 ---------- */
  function renderReading(idx, rev, shared) {
    var c = CARDS[idx];
    if (!c) return;
    var sec = document.getElementById("reading");
    var key = rev ? c.r : c.a;
    var text = rev ? c.dr : c.d;
    var one = rev ? S.oneline.rev : S.oneline.up;
    var share = location.origin + location.pathname + "?c=" + idx + "&r=" + (rev ? 1 : 0);

    sec.innerHTML = [
      '<p class="rkicker">' + esc(S.readingKicker) + '</p>',
      '<div class="rgrid">',
        '<div class="rcard' + (rev ? ' rev' : '') + '" style="background-position:' + facePos(idx) + '"></div>',
        '<div class="rmeta">',
          '<h2>' + esc(c.n) + '</h2>',
          '<p class="ren">' + esc(c.e) + '</p>',
          '<div class="tags">',
            '<span class="tag on">' + esc(rev ? '역방향' : '정방향') + '</span>',
            '<span class="tag">' + esc(key) + '</span>',
          '</div>',
        '</div>',
      '</div>',
      '<p class="rtext">' + esc(text) + '</p>',
      '<div class="oneline"><h3>' + esc(S.onelineTitle) + '</h3><p>' + esc(one) + '</p></div>',
      '<div class="share">',
        '<button class="btn primary" id="copyBtn" type="button">결과 링크 복사</button>',
        '<a class="btnlink" href="./">내 카드 뽑으러 가기</a>',
      '</div>',
      '<p class="rnote">카드는 하루에 한 번만 뽑해. 내일 다시 오면 새 카드가 기다리고 있어.</p>'
    ].join("");

    var b = document.getElementById("copyBtn");
    if (b) b.addEventListener("click", function () {
      var btn = b;
      copyText(share).then(function () {
        btn.textContent = "복사했어";
        setTimeout(function () { btn.textContent = "결과 링크 복사"; }, 1600);
      });
    });
  }

  /* ---------- 시작 ---------- */
  var params = new URLSearchParams(location.search);
  var sharedCard = params.get("c");
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(LOCK_KEY) || "null"); } catch (e) {}

  buildFan();
  layout();
  window.addEventListener("scroll", function () { window.requestAnimationFrame(layout); }, { passive: true });
  window.addEventListener("resize", layout);

  if (sharedCard !== null) {
    var ci = parseInt(sharedCard, 10);
    if (ci >= 0 && ci < CARDS.length) {
      var cre = params.get("r") === "1";
      if (sb) sb.textContent = "공유받은 오늘의 카드야. 내 카드는 내 화면에서 뽑아 봐.";
      stage.style.display = "none";
      renderReading(ci, cre, true);
    }
  } else if (saved && saved.d === todayKey() && typeof saved.c === "number") {
    if (sb) sb.textContent = "오늘 카드는 이미 뽑았어. 아래에서 다시 볼 수 있어.";
    if (h1) h1.textContent = "오늘의 카드";
    stage.style.display = "none";
    renderReading(saved.c, !!saved.rev);
  }
})();
