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
          '<div class="share"><button class="pill dark" id="copyBtn" type="button">이 카드 링크 복사</button><a class="pill line" href="./">오늘 밤의 한 장 만나러 가기</a></div>',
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
