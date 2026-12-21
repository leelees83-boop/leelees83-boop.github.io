/* cards.js — 78장 목록과 카드 상세. 글은 content.js에서 읽습니다. */
(function () {
  "use strict";
  var S = window.SITE || {};
  var CARDS = S.cards || [];
  var COLS = 13, ROWS = 6;
  var grid = document.getElementById("grid");
  var detail = document.getElementById("detail");

  function facePos(i) {
    var col = i % COLS, row = Math.floor(i / COLS);
    return (col * 100 / (COLS - 1)).toFixed(3) + "% " + (row * 100 / (ROWS - 1)).toFixed(3) + "%";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (res) {
      var ta = document.createElement("textarea");
      ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      ta.remove(); res();
    });
  }

  /* 목록 */
  var thumbs = CARDS.map(function (c, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "thumb";
    b.setAttribute("aria-label", c.n);
    b.style.backgroundPosition = facePos(i);
    b.addEventListener("click", function () { show(i); });
    grid.appendChild(b);
    return b;
  });

  /* 상세 */
  function show(i, scroll) {
    var c = CARDS[i];
    if (!c) return;
    thumbs.forEach(function (t, k) { t.classList.toggle("on", k === i); });

    var link = location.origin + location.pathname + "#" + i;
    detail.innerHTML = [
      '<p class="rkicker">' + esc(c.e) + '</p>',
      '<div class="rgrid">',
        '<div class="rcard" style="background-position:' + facePos(i) + '"></div>',
        '<div class="rmeta">',
          '<h2>' + esc(c.n) + '</h2>',
          '<p class="ren">' + esc(c.e) + '</p>',
          '<div class="tags">',
            '<span class="tag on">정방향 · ' + esc(c.a) + '</span>',
            '<span class="tag">역방향 · ' + esc(c.r) + '</span>',
          '</div>',
        '</div>',
      '</div>',
      '<p class="rtext"><b>정방향.</b> ' + esc(c.d) + '</p>',
      '<p class="rtext"><b>역방향.</b> ' + esc(c.dr) + '</p>',
      '<div class="share">',
        '<button class="btn primary" id="copyBtn" type="button">이 카드 링크 복사</button>',
        '<a class="btnlink" href="./">오늘 카드 뽑으러 가기</a>',
      '</div>'
    ].join("");

    detail.hidden = false;
    var b = document.getElementById("copyBtn");
    if (b) b.addEventListener("click", function () {
      copyText(link).then(function () {
        b.textContent = "복사했어";
        setTimeout(function () { b.textContent = "이 카드 링크 복사"; }, 1600);
      });
    });
    if (scroll) detail.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", "#" + i);
  }

  /* 주소에 카드 번호가 있으면 바로 열기 */
  var h = parseInt((location.hash || "").replace("#", ""), 10);
  if (h >= 0 && h < CARDS.length) show(h, true);
})();
