/* att.js — 출석 도장 (2026-12-30 님 벤치마크 지시서 4번).
   이 기기에서 한밤타로를 연 날(한국 시간)을 날짜만 적어 두고, 최근 7일 도장과 연속 일수를 보여 줌.
   무료 달파편 지급은 기존 규칙 그대로(매일 0시 1개 · 최대 5개, dalcore.js). 여기서는 새 보상을 주지 않아.
   연속 출석 보너스는 상수로만 둠: BONUS 0 = 꺼짐. 켜려면 대표님 확인 뒤 BONUS 값만 바꾸고 지급 코드는 따로 붙여야 함.
   제안값(BONUS_PROPOSED)은 화면에 '준비 중'으로만 보여 줌. 서버로 보내는 것 없음. */
(function (root) {
  "use strict";
  var KEY = "mt.att", KEEP = 60;
  var STREAK = { DAYS: 7, BONUS: 0, BONUS_PROPOSED: 1 };
  function kst(ts) { return new Date((ts || Date.now()) + 9 * 3600e3).toISOString().slice(0, 10); }
  function shift(d, n) { var t = Date.parse(d + "T00:00:00Z") + n * 864e5; return new Date(t).toISOString().slice(0, 10); }
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a.filter(function (x) { return /^\d{4}-\d\d-\d\d$/.test(x); }) : []; } catch (_) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-KEEP))); } catch (_) {} }
  function mark() { var a = load(), t = kst(); if (a.indexOf(t) < 0) { a.push(t); a.sort(); save(a); } return a; }
  function has(a, d) { return a.indexOf(d) >= 0; }
  function streak(a) { a = a || load(); var t = kst(), n = 0; while (has(a, shift(t, -n))) n++; return n; }
  function last7(a) { a = a || load(); var t = kst(), out = []; for (var i = 6; i >= 0; i--) { var d = shift(t, -i); out.push({ d: d, on: has(a, d), today: i === 0 }); } return out; }
  root.HBAtt = { STREAK: STREAK, kst: kst, mark: mark, streak: streak, last7: last7, all: load };
  mark();
})(this);
