/* calendar.js — 지나온 밤의 기록. 기록은 store.js
   12-28 님 "지나온 밤의 기록 에서 뽑은카드 전부 기록 보기 쉽게 구성 카드누르면 리딩도 나옴"
   - 모아보기(기본): 뽑은 카드 전부, 날짜별로 카드 그림만. 3장·7장은 부채꼴로 겹쳐 한 장처럼
   - 달력: 날짜 칸에 그날 카드. 날짜를 누르면 그날 카드들
   - 어느 카드든 누르면 그때 리딩이 다시 열림(카드 그림 → 자리별 풀이 → 통합 리딩) */
(function () {
  "use strict";
  var S = window.SITE || {};
  var CARDS = S.cards || [];
  var TOP = S.topics || {};
  var ST = window.TarotStore;
  var DK = "/hanbam-tarot/assets/packs/dalbit/"; /* 달빛하루(황금 달밤) 덱 — 덱 정보가 없는 옛 기록 */
  var SUITS = [["major", "메이저"], ["wands", "완드"], ["cups", "컵"], ["swords", "소드"], ["pentacles", "펜타클"]];
  var SPREAD = { basic: ["지나온 밤", "지금의 달", "다가올 새벽"], deep: ["지나온 밤", "지금의 달", "다가올 새벽", "조언", "숨은 변수", "걸림돌", "최종 흐름"] };
  var KIND = {
    today: { n: "오늘의 한 장", s: "오늘" },
    light: { n: "한 장 타로", s: "1장" },
    basic: { n: "세 장 리딩", s: "3장" },
    deep: { n: "일곱 장 리딩", s: "7장" }
  };
  var PH5 = ["그믐", "초승", "상현", "차오름", "보름"];
  var WD = ["일", "월", "화", "수", "목", "금", "토"];
  function suit(i) {
    if (i < 22) return "major";
    var k = ["wands", "cups", "swords", "pentacles"];
    return i < 62 ? k[Math.floor((i - 22) / 10)] : k[Math.floor((i - 62) / 4)];
  }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function card(i) { return CARDS[i] || { n: "카드 " + i, e: "", a: "", r: "", d: "", dr: "" }; }
  function dir(r) { var D = window.HB_DECKS; return (D && r && D.by && D.by[r.dk]) ? D.by[r.dk].dir : DK; }
  function thumb(r, c) { return dir(r) + "t/" + c + ".webp"; }
  function full(r, c) { return dir(r) + c + ".webp"; }
  function kindOf(r) { return KIND[r.topic] || { n: (TOP[r.topic] && TOP[r.topic].name) || "오늘의 한 장", s: "1장" }; }
  /* 기록의 카드들: 3장·7장은 [{c,rev,p}], 옛 기록(펼친 카드 안 남음)은 그 한 장만 */
  function cardsOf(r) {
    var P = SPREAD[r.topic];
    /* 12-28 님 지시서: 새 기록은 cards:[{c,rev,pos}] (store.js) — 1·3·7장 모두 */
    if (Array.isArray(r.cards) && r.cards.length) return r.cards.map(function (x, k) { return { c: x.c, rev: !!x.rev, p: x.pos || (P && P[k]) || "" }; });
    if (P && Array.isArray(r.sp) && r.sp.length) return r.sp.map(function (x, k) { return { c: x[0], rev: !!x[1], p: P[k] || "" }; });
    return [{ c: r.card, rev: !!r.rev, p: P ? "지금의 달" : "" }];
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function dayName(key) { var d = new Date(key + "T00:00:00Z"); return (+key.slice(5, 7)) + "월 " + (+key.slice(8, 10)) + "일 " + WD[d.getUTCDay()] + "요일"; }
  function timeOf(ts) { if (!ts) return ""; var d = new Date(ts + 9 * 3600e3), h = d.getUTCHours(), m = d.getUTCMinutes(); return (h < 12 ? "오전 " : "오후 ") + ((h % 12) || 12) + ":" + pad(m); }

  var grid = document.getElementById("cal");
  var title = document.getElementById("calTitle");
  var stat = document.getElementById("stat");
  var day = document.getElementById("day");
  var allBox = document.getElementById("allRec");
  var vAll = document.getElementById("vAll"), vCal = document.getElementById("vCal");
  var today = ST.kstDay();
  var ym = today.slice(0, 7);
  var sel = null, CAP = {}, FIL = "all", ORDER = [];

  function shift(m, d) {
    var y = +m.slice(0, 4), mo = +m.slice(5, 7) - 1 + d;
    y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12;
    return y + "-" + pad(mo + 1);
  }
  function newest() { return ST.all().filter(function (r) { return r && typeof r.card === "number" && r.date; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }); }

  /* 카드 한 묶음(기록 하나) = 카드 그림 하나. 여러 장이면 부채꼴 */
  function tile(r, lazy) {
    var cs = cardsOf(r), k = kindOf(r), many = cs.length > 1, show = many ? cs.slice(0, 3) : cs;
    var nm = many ? k.n : card(cs[0].c).n;
    var imgs = show.map(function (x, j) {
      return '<img src="' + thumb(r, x.c) + '" width="640" height="960" alt="" decoding="async"' + (lazy ? ' loading="lazy"' : "") + ' class="f' + (many ? j : "") + (x.rev ? " rev" : "") + '">';
    }).join("");
    return '<button type="button" class="rt' + (many ? " many" : "") + '" data-id="' + esc(r.id) + '" aria-label="' + esc(k.n + " " + nm + " " + timeOf(r.ts)) + ' 리딩 다시 보기">' +
      '<span class="rt-a">' + imgs + '<em class="k-' + esc(r.topic) + '">' + esc(cs.length > 1 ? cs.length + "장" : k.s) + "</em></span>" +
      '<span class="rt-n">' + esc(nm) + "</span></button>";
  }

  /* ── 모아보기 ── */
  function renderAll() {
    var L = newest();
    if (!L.length) {
      allBox.innerHTML = '<div class="rempty"><span class="rt-a"><img src="' + DK + 'back.webp" width="640" height="960" alt="" decoding="async"></span><p>아직 만난 카드가 없어</p><a class="pill dark" href="/hanbam-tarot/#draw">오늘 밤의 한 장 만나기</a></div>';
      ORDER = []; return;
    }
    var cnt = { all: L.length }, cards = 0;
    L.forEach(function (r) { var t = KIND[r.topic] ? r.topic : "today"; cnt[t] = (cnt[t] || 0) + 1; cards += cardsOf(r).length; });
    if (FIL !== "all" && !cnt[FIL]) FIL = "all";
    var chips = [["all", "전체"], ["today", "오늘의 한 장"], ["light", "한 장"], ["basic", "세 장"], ["deep", "일곱 장"]].filter(function (x) { return cnt[x[0]]; });
    var V = L.filter(function (r) { return FIL === "all" || (KIND[r.topic] ? r.topic : "today") === FIL; });
    ORDER = V.map(function (r) { return r.id; });
    var html = '<div class="rsum"><span><b>' + cards + '</b>장</span><span><b>' + L.length + '</b>번의 밤</span></div>' +
      (chips.length > 2 ? '<div class="rchips" role="group" aria-label="리딩 종류">' + chips.map(function (x) {
        return '<button type="button" data-f="' + x[0] + '" aria-pressed="' + (FIL === x[0]) + '">' + x[1] + " <i>" + cnt[x[0]] + "</i></button>";
      }).join("") + "</div>" : "");
    var last = "", n = 0;
    V.forEach(function (r) {
      if (r.date !== last) { if (last) html += "</div></section>"; last = r.date; html += '<section class="rday"><h3>' + esc(dayName(r.date)) + '</h3><div class="rgrid">'; }
      html += tile(r, n++ > 11);
    });
    html += "</div></section>";
    allBox.innerHTML = html;
  }
  allBox.addEventListener("click", function (e) {
    var f = e.target.closest("[data-f]"); if (f) { FIL = f.getAttribute("data-f"); renderAll(); return; }
    var t = e.target.closest(".rt"); if (t) openRec(t.getAttribute("data-id"));
  });

  /* ── 달력 ── */
  function render() {
    var all = ST.all();
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    title.textContent = y + "년 " + m + "월";
    var first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    var days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var byDay = {};
    all.forEach(function (r) { if (r.date.slice(0, 7) === ym) (byDay[r.date] = byDay[r.date] || []).push(r); });

    var html = WD.map(function (w) { return '<span class="wd">' + w + "</span>"; }).join("");
    for (var b = 0; b < first; b++) html += '<span class="cell blank"></span>';
    for (var d = 1; d <= days; d++) {
      var key = ym + "-" + pad(d), list = byDay[key] || [];
      var main = list.filter(function (r) { return r.topic === "today"; })[0] || list[0];
      var cls = "cell" + (key === today ? " now" : "") + (key === sel ? " on" : "") + (main ? " has" : "");
      var spx = list.reduce(function (m, r) { return Math.max(m, spreadN(r)); }, 1); /* 그날 3장·7장 기록이 있으면 오른쪽 위 작은 배지 */
      html += main
        ? '<button type="button" class="' + cls + '" data-d="' + key + '" aria-label="' + d + "일 " + esc(card(main.card).n) + '"><i>' + d + '</i><img src="' + thumb(main, main.card) + '" width="640" height="960" alt="" loading="lazy" decoding="async"' + (main.rev ? ' class="rev"' : "") + ">" + (spx > 1 ? '<b class="spb n' + spx + '">' + spx + "장</b>" : "") + (list.length > 1 ? '<em>+' + (list.length - 1) + "</em>" : "") + "</button>"
        : '<span class="' + cls + '"><i>' + d + "</i></span>";
    }
    grid.innerHTML = html;

    /* 이번 달 통계: 장수 카드 + 많이 나온 순으로 옆으로, 글은 누르면 */
    var mon = all.filter(function (r) { return r.date.slice(0, 7) === ym; });
    if (!mon.length) {
      stat.innerHTML = '<p class="statline">이 달엔 아직 만난 카드가 없어. <a href="/hanbam-tarot/#draw">오늘 밤의 한 장 만나기</a></p>';
    } else {
      var cnt = {}, sc = {}, tot = 0;
      mon.forEach(function (r) { cardsOf(r).forEach(function (x) { tot++; cnt[x.c] = (cnt[x.c] || 0) + 1; var s = suit(x.c); sc[s] = (sc[s] || 0) + 1; }); });
      var bar = SUITS.map(function (s) {
        var n = sc[s[0]] || 0; if (!n) return "";
        return '<span class="seg s-' + s[0] + '" style="flex:' + n + '" title="' + s[1] + " " + n + '"></span>';
      }).join("");
      var legend = SUITS.map(function (s) { return '<span><i class="s-' + s[0] + '"></i>' + s[1] + " " + (sc[s[0]] || 0) + "</span>"; }).join("");
      var tops = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a - b; });
      var nf = function (n) { return Number(n).toLocaleString("ko-KR"); };
      CAP = { sum: '<p class="statline">이번 달 <b>' + nf(tot) + "장</b>을 만났어 · 카드 " + tops.length + "종류</p>" +
        '<div class="bar" role="img" aria-label="수트 분포">' + bar + "</div><div class=\"legend\">" + legend + "</div>" };
      tops.forEach(function (c, n) {
        CAP[c] = '<p class="statline"><b class="rk">' + (n + 1) + '.</b> <b>' + esc(card(c).n) + "</b> · 이번 달 <b>" + nf(cnt[c]) + "번</b></p>";
      });
      stat.innerHTML = '<div class="mrow">' +
        '<button type="button" class="mc sum" data-k="sum" aria-label="이번 달 ' + tot + '장" aria-expanded="false"><span class="mc-f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 6.6 9 0 0 1 0-18z" fill="#f3dc9a"/></svg><b>' + tot + "</b></span></button>" +
        tops.map(function (c, n) {
          return '<button type="button" class="mc' + (n === 0 ? " top" : "") + '" data-k="' + c + '" aria-label="' + (n + 1) + "위 " + esc(card(c).n) + " " + cnt[c] + '번" aria-expanded="false"><img src="' + DK + "t/" + c + '.webp" width="640" height="960" alt="" decoding="async"' + (n > 5 ? ' loading="lazy"' : "") + '><em>' + (n + 1) + "</em></button>";
        }).join("") + '</div><div class="mcap" id="mcap" hidden></div>';
    }
    if (sel) showDay(sel, false);
  }
  function dayList(key) { return ST.byDate(key).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }); }
  /* 12-28 님 지시서: 날짜를 누르면 그날 기록마다 — 주제·시각·배지, 뽑은 카드 전부 작은 그림 + 자리·이름·정/역, 한 줄 답, 풀이 펼쳐보기 */
  var SPN = { 1: "한 장", 3: "세 장", 7: "일곱 장" };
  /* 엔진 글의 **굵게** 표시는 굵은 글씨로. skip: 한 줄 답과 똑같은 첫 문단은 또 안 보여 줌 */
  function paras(t, skip) { var n = 0; return String(t || "").split(/\n{2,}|\n/).map(function (p) { p = p.trim(); if (!p) return ""; if (n++ === 0 && skip && p.replace(/\*\*/g, "") === skip) return ""; return "<p>" + esc(p).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\*\*/g, "") + "</p>"; }).join(""); }
  function clHTML(cl) { return Array.isArray(cl) && cl.length ? '<div class="rv-cl-l"><b>뽑힌 카드 한 줄 역할</b><ol>' + cl.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>" : ""; }
  function firstLine(t) { t = String(t || "").split(/\n/)[0]; var m = t.match(/^[^.!?]*[.!?]+/); return (m ? m[0] : t).trim(); }
  function spreadN(r) { return ST.spreadOf ? ST.spreadOf(r) : (cardsOf(r).length >= 7 ? 7 : cardsOf(r).length >= 3 ? 3 : 1); }
  /* 글: 새 기록은 저장된 text, 낮에 남긴 통합 리딩 HTML(ih)은 글만 뽑음, 옛 1장 기록은 카드 기본 풀이(content.js) */
  function recText(r) {
    if (r.text) return { t: r.text, l: r.lead || firstLine(r.text), cl: r.cardLines };
    if (r.ih && ST.plain) { var t = ST.plain(String(r.ih).replace(/<small>[^<]*<\/small>/, "").replace(/<b>뽑힌 7장 한 줄 역할<\/b>/, "")); return { t: t, l: firstLine(t), cl: null }; }
    var c = card(r.card), d = r.rev ? c.dr : c.d;
    return { t: d || "", l: r.lead || firstLine(d), cl: null };
  }
  function dayRec(r, open) {
    var cs = cardsOf(r), n = spreadN(r), k = kindOf(r), sitT = r.sit && TOP[r.sit] && TOP[r.sit].name, tx = recText(r);
    return '<article class="dr"><header class="dr-h"><em class="dr-b n' + n + '">' + SPN[n] + "</em><b>" + esc(k.n) + (sitT ? " · " + esc(sitT) : "") + "</b><span>" + esc(timeOf(r.ts)) + "</span></header>" +
      '<div class="dr-cs n' + cs.length + '">' + cs.map(function (x, j) {
        var cc = card(x.c);
        return '<button type="button" class="dr-c" data-id="' + esc(r.id) + '" aria-label="' + esc((x.p ? x.p + " " : "") + cc.n + (x.rev ? " 역방향" : " 정방향")) + ' · 리딩 다시 보기"><span class="dr-ci"><img src="' + thumb(r, x.c) + '" width="640" height="960" alt="" loading="lazy" decoding="async"' + (x.rev ? ' class="rev"' : "") + "></span>" +
          (x.p ? "<small>" + esc(x.p) + "</small>" : "") + "<b>" + esc(cc.n) + "</b><i>" + (x.rev ? "역방향" : "정방향") + "</i></button>";
      }).join("") + "</div>" +
      (n > 1 && cs.length < 2 ? '<p class="dr-note">예전 기록이라 이 한 장만 남아 있어</p>' : "") +
      (tx.l ? '<p class="dr-lead">' + esc(String(tx.l).replace(/\*\*/g, "")) + "</p>" : "") +
      (tx.t ? '<details class="dr-more"' + (open ? " open" : "") + '><summary>풀이 펼쳐보기</summary><div class="dr-tx">' + paras(tx.t, String(tx.l || "").replace(/\*\*/g, "")) + clHTML(tx.cl) + "</div></details>" : "") +
      "</article>";
  }
  function showDay(key, scroll) {
    sel = key;
    var list = dayList(key);
    if (!list.length) { day.hidden = true; return; }
    day.innerHTML = "<h2>" + esc(dayName(key)) + '</h2><div class="drs">' + list.map(function (r, i) { return dayRec(r, i === 0); }).join("") + "</div>";
    day.hidden = false;
    grid.querySelectorAll(".cell.on").forEach(function (c) { c.classList.remove("on"); });
    var b = grid.querySelector('[data-d="' + key + '"]'); if (b) b.classList.add("on");
    if (scroll) day.scrollIntoView({ behavior: "smooth", block: "start" });
  }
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
  day.addEventListener("click", function (e) { var t = e.target.closest(".rt,.dr-c"); if (t) openRec(t.getAttribute("data-id"), sel ? dayList(sel).map(function (r) { return r.id; }) : null); });
  document.getElementById("prevM").addEventListener("click", function () { ym = shift(ym, -1); sel = null; day.hidden = true; render(); });
  document.getElementById("nextM").addEventListener("click", function () { ym = shift(ym, 1); sel = null; day.hidden = true; render(); });

  /* ── 보기 바꾸기: 모아보기 / 달력 ── */
  var tabs = document.querySelector(".rtabs");
  function view(v) {
    var cal = v === "cal";
    vAll.hidden = cal; vCal.hidden = !cal; day.hidden = !cal || !sel;
    tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === v)); });
    try { sessionStorage.setItem("mtRecView", v); } catch (_) {}
  }
  tabs.addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (b) view(b.getAttribute("data-v")); });

  /* ── 리딩 다시 보기 ── */
  var R78 = null, R78p = null;
  function r78() { if (!R78p) R78p = fetch("/hanbam-tarot/readings78.json?v=1").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (Array.isArray(d) && d.length === 78) R78 = d; return R78; }).catch(function () { R78p = null; return null; }); return R78p; }
  var dlg = document.getElementById("rd"), sheet = document.getElementById("rdIn"), curId = null, curList = [], opened = false, busy = 0;
  function preImg(urls, cb) {
    var n = urls.length, done = false, t = setTimeout(fin, 1200);
    function fin() { if (done) return; done = true; clearTimeout(t); cb(); }
    if (!n) { fin(); return; }
    urls.forEach(function (u) { var im = new Image(); im.decoding = "async"; im.onload = im.onerror = function () { var p = im.decode ? im.decode().catch(function () {}) : Promise.resolve(); p.then(function () { if (--n <= 0) fin(); }); }; im.src = u; });
  }
  function byId(id) { return ST.all().filter(function (r) { return r && r.id === id; })[0] || null; }
  function openRec(id, list) {
    var r = byId(id); if (!r) return;
    curList = list || ORDER.slice();
    var my = ++busy, urls = cardsOf(r).map(function (x) { return full(r, x.c); });
    /* 깜박임: 큰 그림과 풀이 글을 먼저 받아 둔 뒤 한 번에 펼침 */
    var w = 2, go = function () { if (--w || my !== busy) return; paint(r); };
    preImg(urls, go);
    Promise.race([r78(), new Promise(function (ok) { setTimeout(ok, 1500); })]).then(go, go);
  }
  function navBtn(id, label, d) {
    return '<button type="button" class="rd-nav" data-go="' + esc(id || "") + '"' + (id ? "" : " disabled") + ' aria-label="' + label + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="' + d + '"/></svg></button>';
  }
  function paint(r) {
    curId = r.id;
    var cs = cardsOf(r), k = kindOf(r), many = SPREAD[r.topic], R = R78;
    var mi = typeof r.mi === "number" ? Math.max(0, Math.min(4, r.mi)) : null;
    var mn = r.mn || (mi != null ? PH5[mi] : ""), MLAB = esc(mn) + (/달$|\s/.test(mn) ? "" : "의 달");
    var sitT = r.sit && TOP[r.sit] && TOP[r.sit].up ? TOP[r.sit] : (!KIND[r.topic] && TOP[r.topic] && TOP[r.topic].up ? TOP[r.topic] : null);
    var first = cs[0], MO = (R && R[first.c] && mi != null) ? R[first.c].m[mi] : null;
    var i = curList.indexOf(r.id), prev = i > 0 ? curList[i - 1] : null, next = i >= 0 && i < curList.length - 1 ? curList[i + 1] : null;
    var h = '<div class="rd-top">' + navBtn(prev, "더 최근 기록", "M15 5l-7 7 7 7") +
      '<div class="rd-h"><p class="rd-k">' + esc(k.n) + (sitT && r.sit ? " · " + esc(sitT.name) : "") + '</p><p class="rd-d">' + esc(dayName(r.date)) + " · " + esc(timeOf(r.ts)) + "</p></div>" +
      navBtn(next, "더 지난 기록", "M9 5l7 7-7 7") + '<button type="button" class="rd-x" data-close aria-label="닫기">×</button></div>';
    if (!many) {
      var c = card(first.c), rv = first.rev, RR = R && R[first.c];
      var kw = String(rv ? c.r : c.a).split(/,\s*/).filter(Boolean);
      h += '<div class="rd-one"><span class="rd-big"><img src="' + full(r, first.c) + '" width="640" height="960" alt="' + esc(c.n) + ' 카드"' + (rv ? ' class="rev"' : "") + ' decoding="sync"></span>' +
        "<h2>" + esc(c.n) + '</h2><p class="rd-en">' + esc(c.e) + '</p><span class="rd-badge">' + (rv ? "역방향" : "정방향") + "</span>" +
        '<div class="rd-kws">' + kw.map(function (w) { return "<span>" + esc(w) + "</span>"; }).join("") + "</div></div>";
      h += '<div class="rd-txt">';
      if (sitT) h += '<p class="rd-sit"><i>' + esc(sitT.name) + "</i>" + esc(rv ? sitT.rev : sitT.up) + "</p>";
      if (MO) h += '<p class="rd-mo"><i>' + MLAB + "</i>" + esc(MO[0]) + "</p>";
      h += "<p>" + esc(RR ? RR.b[r.sn ? 1 : 0] : (rv ? c.dr : c.d)) + "</p>";
      h += RR ? '<p class="rd-q"><small>오늘 밤의 물음</small>' + esc(RR.p["한 장 질문"]) + "</p>" : '<p class="rd-q">' + esc(rv ? (S.oneline || {}).rev : (S.oneline || {}).up) + "</p>";
      if (MO) h += '<p class="rd-end">' + esc(MO[1]) + "</p>";
      h += "</div>";
    } else {
      var old = cs.length < 2;
      h += '<div class="rd-spr n' + cs.length + '" role="group" aria-label="펼친 카드">' + cs.map(function (x, j) {
        var cc = card(x.c);
        return '<button type="button" class="rd-c' + (j === 0 ? " on" : "") + '" data-j="' + j + '" aria-pressed="' + (j === 0) + '"><small>' + esc(x.p) + '</small><span class="rd-ci"><img src="' + full(r, x.c) + '" width="640" height="960" alt=""' + (x.rev ? ' class="rev"' : "") + ' decoding="sync"></span><b>' + esc(cc.n) + (x.rev ? " · 역" : "") + "</b></button>";
      }).join("") + "</div>";
      h += '<div class="rd-pos" id="rdPos" aria-live="polite">' + posHTML(cs[0]) + "</div>";
      if (sitT) h += '<p class="rd-sit"><i>' + esc(sitT.name) + "</i>" + esc(sitT.up) + "</p>";
      if (old) h += '<p class="rd-note">예전 기록이라 이 한 장만 남아 있어. 이제부터는 펼친 카드가 모두 남아.</p>';
      if (MO) h += '<p class="rd-mo"><i>' + MLAB + "</i>" + esc(MO[0]) + "</p>";
      if (r.ih) h += '<div class="rd-int">' + String(r.ih).replace(/\sid="[^"]*"/g, "") + "</div>";
      else if (r.text) h += '<div class="rd-int"><div class="rv-int"><small>통합 리딩</small>' + paras(r.text) + clHTML(r.cardLines) + "</div></div>";
      if (MO) h += '<p class="rd-end">' + esc(MO[1]) + "</p>";
    }
    h += '<div class="rd-foot"><button type="button" class="pill line" data-close>닫기</button></div>';
    sheet.innerHTML = h;
    sheet.classList.toggle("w7", cs.length > 5);
    sheet.scrollTop = 0;
    if (!opened) {
      opened = true; dlg.hidden = false; document.documentElement.classList.add("rd-on");
      try { history.pushState({ rd: 1 }, ""); } catch (_) {}
      requestAnimationFrame(function () { dlg.classList.add("on"); });
      var x = sheet.querySelector(".rd-x"); if (x) try { x.focus({ preventScroll: true }); } catch (_) {}
    }
  }
  function posHTML(x) {
    var cc = card(x.c), RR = R78 && R78[x.c], t = RR && RR.p[x.p] ? RR.p[x.p] : (x.rev ? cc.dr : cc.d);
    return '<p class="rd-pk"><i>' + esc(x.p) + "</i><b>" + esc(cc.n) + "</b> " + (x.rev ? "역방향" : "정방향") + '</p><p class="rd-pw">' + esc(String((x.rev ? cc.r : cc.a) || "").split(/,\s*/).slice(0, 3).join(" · ")) + "</p><p>" + esc(t) + "</p>";
  }
  function closeRec(fromPop) {
    if (!opened) return; opened = false; busy++;
    dlg.classList.remove("on"); document.documentElement.classList.remove("rd-on");
    setTimeout(function () { if (!opened) { dlg.hidden = true; sheet.innerHTML = ""; } }, 220);
    if (!fromPop) try { history.back(); } catch (_) {}
    var ts = document.querySelectorAll(".rt"); for (var j = 0; j < ts.length; j++) if (ts[j].getAttribute("data-id") === curId && ts[j].offsetParent) { try { ts[j].focus({ preventScroll: true }); } catch (_) {} break; }
  }
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg || e.target.closest("[data-close]")) { closeRec(false); return; }
    var g = e.target.closest("[data-go]"); if (g) { if (g.getAttribute("data-go")) openRec(g.getAttribute("data-go"), curList); return; }
    var c = e.target.closest(".rd-c"); if (c) {
      var r = byId(curId); if (!r) return; var x = cardsOf(r)[+c.getAttribute("data-j")]; if (!x) return;
      sheet.querySelectorAll(".rd-c").forEach(function (b) { var on = b === c; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
      document.getElementById("rdPos").innerHTML = posHTML(x);
    }
  });
  addEventListener("keydown", function (e) { if (opened && e.key === "Escape") closeRec(false); });
  addEventListener("popstate", function () { if (opened) closeRec(true); });

  render();
  renderAll();
  var v0 = "all"; try { v0 = sessionStorage.getItem("mtRecView") || "all"; } catch (_) {}
  view(v0 === "cal" ? "cal" : "all");
  r78(); /* 풀이 글은 미리 받아 둠 → 카드를 누르면 바로 열림 */
  addEventListener("pageshow", function (e) { if (e.persisted) { render(); renderAll(); } });
})();
