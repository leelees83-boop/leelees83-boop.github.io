/* store.js — 뽑은 기록을 기기에 저장. 나중에 계정(Firestore readings)으로 옮기기 쉽게 같은 모양으로 둡니다.
   reading = { id, date:"YYYY-MM-DD"(한국 시간), topic:"today|light|basic|deep|love|money|work|relation", card:0~77, rev:true/false, ts }
   12-28 기록 다시 보기용(patch로 덧붙임): sp:[[카드,역0/1],…](3장·7장 자리 순서) · sit(주제) · dk(덱) · mi/mn(그때 달 단계) · sn(다시 만난 카드) · ih(통합 리딩 글) */
(function () {
  "use strict";
  var KEY = "motd.tarot.readings.v1";
  var OLD = "motd.tarot.v1";
  var FREE_PER_DAY = 1; /* 2026-12-25 v2: 오늘의 한 장 하루 1회 무료 */

  function kstDay(ts) {
    var d = new Date((ts == null ? Date.now() : ts) + 9 * 3600 * 1000);
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
  }
  function load() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  /* 12-28 님 지시서: 저장이 꽉 차면(QuotaExceededError) 오래된 기록의 긴 글부터 비우고 다시 시도. 카드 기록 자체는 끝까지 지킴 */
  function put(a) { localStorage.setItem(KEY, JSON.stringify(a)); }
  function save(a) {
    try { put(a); return true; } catch (e) {}
    var old = a.slice().sort(function (x, y) { return (x && x.ts || 0) - (y && y.ts || 0); });
    var keys = ["ih", "text", "cardLines", "lead"];
    for (var k = 0; k < keys.length; k++) {
      for (var i = 0; i < old.length; i++) {
        var r = old[i]; if (!r || r[keys[k]] == null) continue;
        delete r[keys[k]]; r.trim = 1;
        try { put(a); return true; } catch (e) {}
      }
    }
    try { put(a); return true; } catch (e) { return false; }
  }
  /* 새 칸 다듬기: 그림은 저장 안 함(카드 번호만), 글은 태그 빼고 길이 제한 */
  function plain(t) { return String(t == null ? "" : t).replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|div|h\d)>/gi, "\n\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim(); }
  function clip(t, n) { t = plain(t); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }
  function fit(o) {
    var x = {};
    Object.keys(o || {}).forEach(function (k) { if (o[k] != null) x[k] = o[k]; });
    if (x.spread != null) { var n = +x.spread; x.spread = n === 3 || n === 7 ? n : 1; }
    if (x.cards != null) {
      x.cards = (Array.isArray(x.cards) ? x.cards : []).slice(0, 7).filter(function (q) { return q && q.c >= 0 && q.c < 78; }).map(function (q) {
        var y = { c: q.c | 0, rev: !!q.rev }; if (q.pos) y.pos = String(q.pos).slice(0, 12); return y;
      });
      if (!x.cards.length) delete x.cards;
    }
    if (x.lead != null) { x.lead = clip(x.lead, 160); if (!x.lead) delete x.lead; }
    if (x.text != null) { x.text = clip(x.text, 2500); if (!x.text) delete x.text; }
    if (x.cardLines != null) {
      x.cardLines = (Array.isArray(x.cardLines) ? x.cardLines : []).slice(0, 7).map(function (l) { return clip(l, 200); }).filter(Boolean);
      if (!x.cardLines.length) delete x.cardLines;
    }
    return x;
  }

  /* 예전 저장(오늘 카드 한 장)을 기록으로 옮기기 */
  (function migrate() {
    try {
      var o = JSON.parse(localStorage.getItem(OLD) || "null");
      if (!o || typeof o.c !== "number" || !o.d) return;
      var a = load();
      if (!a.some(function (r) { return r.date === o.d && r.topic === "today"; })) {
        a.push({ id: "m" + o.d, date: o.d, topic: "today", card: o.c, rev: !!o.rev, ts: Date.now() });
        save(a);
      }
      localStorage.removeItem(OLD);
    } catch (e) {}
  })();

  var T = window.TarotStore = {
    FREE_PER_DAY: FREE_PER_DAY,
    kstDay: kstDay,
    all: load,
    byDate: function (date) { return load().filter(function (r) { return r.date === date; }); },
    today: function () {
      var d = kstDay();
      return load().filter(function (r) { return r.date === d && r.topic === "today"; })[0] || null;
    },
    usedToday: function () { return T.byDate(kstDay()).filter(function (r) { return !r.paid; }).length; },
    freeLeft: function () { return Math.max(0, FREE_PER_DAY - T.usedToday()); },
    /* add(topic, card, rev, paid[, extra]) — 예전 4개짜리 부르기 그대로 됨. extra: { spread:1|3|7, cards:[{c,rev,pos}], lead, text, cardLines } */
    add: function (topic, card, rev, paid, extra) {
      var a = load(), ts = Date.now();
      var r = { id: ts.toString(36) + Math.random().toString(36).slice(2, 6), date: kstDay(ts), topic: topic, card: card, rev: !!rev, ts: ts };
      if (paid) r.paid = true;
      if (extra) { var ex = fit(extra); Object.keys(ex).forEach(function (k) { if (!(k in r)) r[k] = ex[k]; }); }
      a.push(r); save(a);
      return r;
    },
    /* 저장된 기록 하나에 값 덧붙이기 (리딩을 나중에 다시 보여 주려고) */
    patch: function (id, o) {
      if (!id || !o) return false;
      var a = load(), r = a.filter(function (x) { return x && x.id === id; })[0];
      if (!r) return false;
      var ex = fit(o);
      Object.keys(ex).forEach(function (k) { if (k !== "id" && k !== "ts" && k !== "date") r[k] = ex[k]; });
      return save(a);
    },
    /* 기록의 카드 전부: [{c,rev,pos}] — 새 기록 cards, 12-28 낮 기록 sp, 그 전 기록은 대표 한 장 */
    cards: function (r) {
      if (!r) return [];
      if (Array.isArray(r.cards) && r.cards.length) return r.cards.map(function (q) { return { c: q.c, rev: !!q.rev, pos: q.pos || "" }; });
      var P = POS[r.topic];
      if (Array.isArray(r.sp) && r.sp.length) return r.sp.map(function (q, k) { return { c: q[0], rev: !!q[1], pos: (P && P[k]) || "" }; });
      return [{ c: r.card, rev: !!r.rev, pos: "" }];
    },
    spreadOf: function (r) { if (!r) return 1; if (r.spread === 1 || r.spread === 3 || r.spread === 7) return r.spread; if (r.topic === "deep") return 7; if (r.topic === "basic") return 3; var n = T.cards(r).length; return n >= 7 ? 7 : n >= 3 ? 3 : 1; },
    plain: plain
  };
  var POS = { basic: ["지나온 밤", "지금의 달", "다가올 새벽"], deep: ["지나온 밤", "지금의 달", "다가올 새벽", "조언", "숨은 변수", "걸림돌", "최종 흐름"] };
  T.POS = POS;
})();
