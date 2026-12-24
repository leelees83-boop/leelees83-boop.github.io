/* tabs.js — 휴대폰 아래 탭(뽑기·상점·이벤트·마이페이지·더보기). 모든 페이지 공통. 메뉴 페이지(menu.html)는 자체 탭이 있어서 안 붙임 */
(function () {
  "use strict";
  if (document.querySelector(".tabs, .htabs")) return;
  var B = "/hanbam-tarot/", p = location.pathname, h = location.hash;
  var I = {
    draw: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2z"/>',
    shop: '<path d="M4 8h16l-1.5 11H5.5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    event: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13"/><path d="M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
    my: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
  };
  var T = [["draw", "뽑기", B], ["shop", "상점", B + "menu.html#shop"], ["event", "이벤트", B + "menu.html#event"], ["my", "마이페이지", B + "menu.html#my"], ["more", "더보기", B + "menu.html#menu"]];
  var home = p === B || p === B + "index.html";
  var nav = document.createElement("nav");
  nav.className = "htabs"; nav.setAttribute("aria-label", "아래 메뉴");
  nav.innerHTML = '<div class="in">' + T.map(function (t) {
    return '<a href="' + t[2] + '"' + (t[0] === "draw" && home ? ' class="on"' : "") + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">' + I[t[0]] + "</svg>" + t[1] + "</a>";
  }).join("") + "</div>";
  document.body.appendChild(nav); document.body.classList.add("has-htabs");
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register(B + "sw.js", { scope: B }).catch(function () {}); });
})();
