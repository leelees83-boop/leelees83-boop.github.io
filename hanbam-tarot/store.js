/* store.js — 뽑은 기록을 기기에 저장. 나중에 계정(Firestore readings)으로 옮기기 쉽게 같은 모양으로 둡니다.
   reading = { id, date:"YYYY-MM-DD"(한국 시간), topic:"today|love|money|work|relation", card:0~77, rev:true/false, ts } */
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
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }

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
    add: function (topic, card, rev, paid) {
      var a = load(), ts = Date.now();
      var r = { id: ts.toString(36) + Math.random().toString(36).slice(2, 6), date: kstDay(ts), topic: topic, card: card, rev: !!rev, ts: ts };
      if (paid) r.paid = true;
      a.push(r); save(a);
      return r;
    }
  };
})();
