/* cards.js — 78장 목록(거르기·검색)과 카드 상세. 글은 content.js */
(function () {
  "use strict";
  var S = window.SITE || {};
  var CARDS = S.cards || [];
  var IMG = "/hanbam-tarot/assets/packs/dalbit/"; /* 달빛하루 덱 (12/25) */
  var grid = document.getElementById("grid");
  var detail = document.getElementById("detail");
  var cnt = document.getElementById("cnt");
  var empty = document.getElementById("empty");
  var qIn = document.getElementById("q");
  var items = Array.prototype.slice.call(grid.querySelectorAll(".pc"));
  var btns = Array.prototype.slice.call(document.querySelectorAll("[data-s]")).filter(function (b) { return b.tagName === "BUTTON"; });
  var NAMES = { major: "메이저 아르카나", wands: "완드", cups: "컵", swords: "소드", pentacles: "펜타클" };
  var params = new URLSearchParams(location.search);
  var suit = NAMES[params.get("s")] ? params.get("s") : "all";
  var q = (params.get("q") || "").trim().toLowerCase();

  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (res) {
      var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove(); res();
    });
  }

  function apply(push) {
    var n = 0;
    items.forEach(function (el) {
      var ok = (suit === "all" || el.dataset.s === suit) && (!q || el.dataset.q.indexOf(q) > -1);
      el.hidden = !ok; if (ok) n++;
    });
    cnt.textContent = "(" + n + ")";
    empty.hidden = n > 0;
    btns.forEach(function (b) { b.classList.toggle("on", b.dataset.s === suit); });
    document.querySelectorAll(".menu a").forEach(function (a) {
      a.classList.toggle("on", a.getAttribute("href").indexOf("s=" + suit) > -1);
    });
    var nm = suit === "all" ? "카드 78장" : NAMES[suit];
    document.getElementById("ttl").textContent = q ? "‘" + q + "’ 찾은 카드" : nm;
    document.title = nm + " · 한밤타로";
    if (push) {
      var u = new URLSearchParams();
      if (suit !== "all") u.set("s", suit);
      if (q) u.set("q", q);
      var s = u.toString();
      history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
    }
  }
  btns.forEach(function (b) { b.addEventListener("click", function () { suit = b.dataset.s; apply(true); }); });
  if (qIn) {
    qIn.value = q;
    qIn.addEventListener("input", function () { q = qIn.value.trim().toLowerCase(); apply(true); });
  }
  var topQ = document.querySelector(".search input"); if (topQ && q) topQ.value = q;

  var LG = {"0":"tarot-card-00-fool","1":"tarot-card-01-magician","2":"tarot-card-02-high-priestess","3":"tarot-card-03-empress","4":"tarot-card-04-emperor","5":"tarot-card-05-hierophant","6":"tarot-card-06-lovers","7":"tarot-card-07-chariot","8":"tarot-card-08-strength","9":"tarot-card-09-hermit","10":"tarot-card-10-wheel-of-fortune","11":"tarot-card-11-justice","12":"tarot-card-12-hanged-man","13":"tarot-card-13-death","14":"tarot-card-14-temperance","15":"tarot-card-15-devil","16":"tarot-card-16-tower","17":"tarot-card-17-star","18":"tarot-card-18-moon","19":"tarot-card-19-sun","20":"tarot-card-20-judgement","21":"tarot-card-21-world","22":"tarot-card-22-ace-of-wands","23":"tarot-card-23-two-of-wands","24":"tarot-card-24-three-of-wands","25":"tarot-card-25-four-of-wands","26":"tarot-card-26-five-of-wands","27":"tarot-card-27-six-of-wands","28":"tarot-card-28-seven-of-wands","29":"tarot-card-29-eight-of-wands","30":"tarot-card-30-nine-of-wands","31":"tarot-card-31-ten-of-wands","32":"tarot-card-32-ace-of-cups","33":"tarot-card-33-two-of-cups","34":"tarot-card-34-three-of-cups","35":"tarot-card-35-four-of-cups","36":"tarot-card-36-five-of-cups","37":"tarot-card-37-six-of-cups","38":"tarot-card-38-seven-of-cups","39":"tarot-card-39-eight-of-cups","40":"tarot-card-40-nine-of-cups","41":"tarot-card-41-ten-of-cups","42":"tarot-card-42-ace-of-swords","43":"tarot-card-43-two-of-swords","44":"tarot-card-44-three-of-swords","45":"tarot-card-45-four-of-swords","46":"tarot-card-46-five-of-swords","47":"tarot-card-47-six-of-swords","48":"tarot-card-48-seven-of-swords","49":"tarot-card-49-eight-of-swords","50":"tarot-card-50-nine-of-swords","51":"tarot-card-51-ten-of-swords","52":"tarot-card-52-ace-of-pentacles","53":"tarot-card-53-two-of-pentacles","54":"tarot-card-54-three-of-pentacles","55":"tarot-card-55-four-of-pentacles","56":"tarot-card-56-five-of-pentacles","57":"tarot-card-57-six-of-pentacles","58":"tarot-card-58-seven-of-pentacles","59":"tarot-card-59-eight-of-pentacles","60":"tarot-card-60-nine-of-pentacles","61":"tarot-card-61-ten-of-pentacles","62":"tarot-card-62-page-of-wands","63":"tarot-card-63-knight-of-wands","64":"tarot-card-64-queen-of-wands","65":"tarot-card-65-king-of-wands","66":"tarot-card-66-page-of-cups","67":"tarot-card-67-knight-of-cups","68":"tarot-card-68-queen-of-cups","69":"tarot-card-69-king-of-cups","70":"tarot-card-70-page-of-swords","71":"tarot-card-71-knight-of-swords","72":"tarot-card-72-queen-of-swords","73":"tarot-card-73-king-of-swords","74":"tarot-card-74-page-of-pentacles","75":"tarot-card-75-knight-of-pentacles","76":"tarot-card-76-queen-of-pentacles","77":"tarot-card-77-king-of-pentacles"};
  function show(i, scroll) {
    var c = CARDS[i]; if (!c) return;
    items.forEach(function (el) { el.classList.toggle("on", +el.dataset.i === i); });
    var link = location.origin + location.pathname + "#" + i;
    detail.innerHTML = [
      '<div class="pdp">',
        '<div class="pdp-img"><img src="' + IMG + i + '.webp" width="640" height="960" alt="' + esc(c.n) + ' 카드"></div>',
        '<div class="pdp-info">',
          '<p class="kick">' + esc(NAMES[items.filter(function (el) { return +el.dataset.i === i; })[0].dataset.s]) + '</p>',
          '<h2>' + esc(c.n) + '</h2>',
          '<p class="en">' + esc(c.e) + '</p>',
          '<div class="tags"><span class="tag on">정방향 · ' + esc(c.a) + '</span><span class="tag">역방향 · ' + esc(c.r) + '</span></div>',
          '<p class="rtext"><b>정방향.</b> ' + esc(c.d) + '</p>',
          '<p class="rtext"><b>역방향.</b> ' + esc(c.dr) + '</p>',
          '<div class="share">' + (LG[i] ? '<a class="pill line" href="/hanbam-tarot/lounge/' + LG[i] + '.html">이 카드 이야기 읽기</a>' : '') + '<button class="pill dark" id="copyBtn" type="button">이 카드 링크 복사</button><a class="pill line" href="./">오늘 밤의 한 장 만나러 가기</a></div>',
        '</div>',
      '</div>'
    ].join("");
    detail.hidden = false;
    var b = document.getElementById("copyBtn");
    b.addEventListener("click", function () {
      copyText(link).then(function () { b.textContent = "복사했어"; setTimeout(function () { b.textContent = "이 카드 링크 복사"; }, 1600); });
    });
    if (scroll) detail.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  grid.addEventListener("click", function (e) {
    var a = e.target.closest(".pc"); if (!a) return;
    e.preventDefault();
    var i = +a.dataset.i;
    history.replaceState(null, "", location.pathname + location.search + "#" + i);
    show(i, true);
  });
  window.addEventListener("hashchange", function () { var h = parseInt(location.hash.slice(1), 10); if (h >= 0 && h < CARDS.length) show(h, true); });

  apply(false);
  var h = parseInt((location.hash || "").slice(1), 10);
  if (h >= 0 && h < CARDS.length) show(h, true);
})();
