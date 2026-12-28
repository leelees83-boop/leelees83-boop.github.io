/* calendar.js — 내 기록 달력. 날짜별 오늘의 카드, 이번 달 통계 한 줄. 기록은 store.js */
(function () {
  "use strict";
  var S = window.SITE || {};
  var CARDS = S.cards || [];
  var TOP = S.topics || {};
  var ST = window.TarotStore;
  var IMG = "/hanbam-tarot/assets/packs/dalbit/"; /* 달빛하루 덱 (12/25) */
  var SUITS = [["major", "메이저"], ["wands", "완드"], ["cups", "컵"], ["swords", "소드"], ["pentacles", "펜타클"]];
  function suit(i) {
    if (i < 22) return "major";
    var k = ["wands", "cups", "swords", "pentacles"];
    return i < 62 ? k[Math.floor((i - 22) / 10)] : k[Math.floor((i - 62) / 4)];
  }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  var grid = document.getElementById("cal");
  var title = document.getElementById("calTitle");
  var stat = document.getElementById("stat");
  var day = document.getElementById("day");
  var today = ST.kstDay();
  var ym = today.slice(0, 7);
  var sel = null;
  var CAP = {};

  function pad(n) { return String(n).padStart(2, "0"); }
  function shift(m, d) {
    var y = +m.slice(0, 4), mo = +m.slice(5, 7) - 1 + d;
    y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12;
    return y + "-" + pad(mo + 1);
  }

  function render() {
    var all = ST.all();
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    title.textContent = y + "년 " + m + "월";
    var first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    var days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var byDay = {};
    all.forEach(function (r) { if (r.date.slice(0, 7) === ym) (byDay[r.date] = byDay[r.date] || []).push(r); });

    var html = ["일", "월", "화", "수", "목", "금", "토"].map(function (w) { return '<span class="wd">' + w + "</span>"; }).join("");
    for (var b = 0; b < first; b++) html += '<span class="cell blank"></span>';
    for (var d = 1; d <= days; d++) {
      var key = ym + "-" + pad(d), list = byDay[key] || [];
      var main = list.filter(function (r) { return r.topic === "today"; })[0] || list[0];
      var cls = "cell" + (key === today ? " now" : "") + (key === sel ? " on" : "") + (main ? " has" : "");
      html += main
        ? '<button type="button" class="' + cls + '" data-d="' + key + '" aria-label="' + d + "일 " + esc(CARDS[main.card].n) + '"><i>' + d + '</i><img src="' + IMG + 't/' + main.card + '.webp" width="640" height="960" alt="" loading="lazy" decoding="async"' + (main.rev ? ' class="rev"' : "") + ">" + (list.length > 1 ? '<em>+' + (list.length - 1) + "</em>" : "") + "</button>"
        : '<span class="' + cls + '"><i>' + d + "</i></span>";
    }
    grid.innerHTML = html;

    /* 이번 달 통계 한 줄 */
    var mon = all.filter(function (r) { return r.date.slice(0, 7) === ym; });
    if (!mon.length) {
      stat.innerHTML = '<p class="statline">이 달엔 아직 만난 카드가 없어. 오늘 밤의 첫 장을 기다리고 있어. <a href="./#draw">오늘 밤의 한 장 만나기</a></p>';
    } else {
      var cnt = {}, sc = {};
      mon.forEach(function (r) { cnt[r.card] = (cnt[r.card] || 0) + 1; var s = suit(r.card); sc[s] = (sc[s] || 0) + 1; });
      var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a - b; })[0];
      var bar = SUITS.map(function (s) {
        var n = sc[s[0]] || 0; if (!n) return "";
        return '<span class="seg s-' + s[0] + '" style="flex:' + n + '" title="' + s[1] + " " + n + '"></span>';
      }).join("");
      var legend = SUITS.map(function (s) { return '<span><i class="s-' + s[0] + '"></i>' + s[1] + " " + (sc[s[0]] || 0) + "</span>"; }).join("");
      /* 12-28 님 "하단에 카드만 표시, 글씨는 눌러야나오게": 이번 달 장수 카드 + 많이 나온 카드 4장, 글은 누르면 */
      /* 12-28 님 "카드뽑은 장수대로 가로나열, 카드클릭해야 글씨": 이번 달 나온 카드 전부, 많이 나온 순으로 옆으로 */
      var tops = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a - b; });
      var nf = function (n) { return Number(n).toLocaleString("ko-KR"); };
      var sumCap = '<p class="statline">이번 달 <b>' + nf(mon.length) + "장</b>을 만났어 · 카드 " + tops.length + "종류</p>" +
        '<div class="bar" role="img" aria-label="수트 분포">' + bar + "</div><div class=\"legend\">" + legend + "</div>";
      CAP = { sum: sumCap };
      tops.forEach(function (c, n) {
        CAP[c] = '<p class="statline"><b class="rk">' + (n + 1) + '.</b> <b>' + esc(CARDS[c].n) + "</b> · 이번 달 <b>" + nf(cnt[c]) + "번</b></p>";
      });
      stat.innerHTML = '<div class="mrow">' +
        '<button type="button" class="mc sum" data-k="sum" aria-label="이번 달 ' + mon.length + '장" aria-expanded="false"><span class="mc-f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 6.6 9 0 0 1 0-18z" fill="#f3dc9a"/></svg><b>' + mon.length + "</b></span></button>" +
        tops.map(function (c, n) {
          return '<button type="button" class="mc' + (n === 0 ? " top" : "") + '" data-k="' + c + '" aria-label="' + (n + 1) + "위 " + esc(CARDS[c].n) + " " + cnt[c] + '번" aria-expanded="false"><img src="' + IMG + "t/" + c + '.webp" width="640" height="960" alt="" decoding="async"' + (n > 5 ? ' loading="lazy"' : "") + '><em>' + (n + 1) + "</em></button>";
        }).join("") + '</div><div class="mcap" id="mcap" hidden></div>';
    }
    if (sel) showDay(sel, false);
  }

  /* 78장 풀이 (readings78.json) 받으면 지금 보는 날 다시 그림 */
  var R78 = null;
  try { fetch("/hanbam-tarot/readings78.json?v=1").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (Array.isArray(d) && d.length === 78) { R78 = d; if (sel) showDay(sel, false); } }).catch(function () {}); } catch (_) {}
  function showDay(key, scroll) {
    sel = key;
    var list = ST.byDate(key);
    if (!list.length) { day.hidden = true; return; }
    var dd = key.slice(5).replace("-", "월 ").replace(/^0/, "") + "일";
    day.innerHTML = '<h2>' + dd.replace(/ 0/, " ") + '</h2>' + list.map(function (r) {
      var c = CARDS[r.card], tp = TOP[r.topic] || { name: r.topic };
      var line = r.topic !== "today" && tp.up ? (r.rev ? tp.rev : tp.up) : (r.rev ? S.oneline.rev : S.oneline.up);
      return '<article class="dcard"><img src="' + IMG + 't/' + r.card + '.webp" width="640" height="960" alt="' + esc(c.n) + ' 카드"' + (r.rev ? ' class="rev"' : "") + ' loading="lazy"><div>' +
        '<p class="kick">' + esc(tp.name) + "</p><h3>" + esc(c.n) + ' <small>' + (r.rev ? "역방향" : "정방향") + "</small></h3>" +
        '<p class="kw">' + esc(r.rev ? c.r : c.a) + "</p><p>" + esc(R78 && R78[r.card] ? R78[r.card].b[0] : (r.rev ? c.dr : c.d)) + '</p><p class="one">' + esc(R78 && R78[r.card] ? R78[r.card].p["한 장 질문"] : line) + "</p></div></article>";
    }).join("");
    day.hidden = false;
    grid.querySelectorAll(".cell.on").forEach(function (c) { c.classList.remove("on"); });
    var b = grid.querySelector('[data-d="' + key + '"]'); if (b) b.classList.add("on");
    if (scroll) day.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* 하단 카드: 누르면 그 카드 글이 열리고, 다시 누르면 닫힘 */
  stat.addEventListener("click", function (e) {
    var b = e.target.closest(".mc"); if (!b) return;
    var cap = document.getElementById("mcap"), k = b.getAttribute("data-k"), on = b.classList.contains("on");
    stat.querySelectorAll(".mc.on").forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-expanded", "false"); });
    if (on || !CAP[k]) { cap.hidden = true; return; }
    b.classList.add("on"); b.setAttribute("aria-expanded", "true");
    cap.innerHTML = CAP[k]; cap.hidden = false;
    try { cap.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) {}
  });
  grid.addEventListener("click", function (e) { var b = e.target.closest("[data-d]"); if (b) showDay(b.getAttribute("data-d"), true); });
  document.getElementById("prevM").addEventListener("click", function () { ym = shift(ym, -1); sel = null; day.hidden = true; render(); });
  document.getElementById("nextM").addEventListener("click", function () { ym = shift(ym, 1); sel = null; day.hidden = true; render(); });

  render();
  /* 12-28: 오늘 풀이도 날짜 카드를 눌러야 열림 (글은 누르면) */
})();
