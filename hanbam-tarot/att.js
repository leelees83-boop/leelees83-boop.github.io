/* att.js — 출석 도장 (2026-12-30 님 벤치마크 지시서 4번).
   이 기기에서 한밤타로를 연 날(한국 시간)을 날짜만 적어 두고, 최근 7일 도장과 연속 일수를 보여 줌.
   무료 달파편 지급은 기존 규칙 그대로(매일 0시 1개 · 최대 5개, dalcore.js). 여기서는 새 보상을 주지 않아.
   2026-12-30 님 "1개 주자": 7일 연속 출석마다 보너스 달파편 1개 (지급은 dal.js → dalcore.js attend, 서버 모드면 서버가 셈).
   보너스 달파편 = 약관의 '회사가 무상으로 준 보너스 달파편' — 리딩 전용, 환불 대상 아님. */
(function (root) {
  "use strict";
  var KEY = "mt.att", KEEP = 60;
  var STREAK = { DAYS: 7, BONUS: 3 }; /* 12-31 님 "세 개로 바꾸고" */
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
  function toastLite(t) {   /* 상단 메뉴(shell.js)가 없는 화면용 짧은 알림 */
    var d = document.createElement("div"); d.setAttribute("role", "status"); d.textContent = t;
    d.style.cssText = "position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:9999;max-width:88vw;padding:12px 18px;border-radius:14px;background:rgba(20,10,40,.94);color:#f3dc9a;font-size:15px;box-shadow:0 6px 24px rgba(0,0,0,.35)";
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2800);
  }
  addEventListener("load", function () {
    setTimeout(function () {
      if (!root.DalStore || !DalStore.attend) return;
      DalStore.attend().then(function (r) {
        if (!r || !r.got) return;
        try { dispatchEvent(new CustomEvent("mt:att-bonus", { detail: r })); } catch (_) {}
        if (!root.__hbAttToast) toastLite(STREAK.DAYS + "일 연속 출석 선물로 보너스 달파편 " + r.got + "개가 들어왔어");
      });
    }, 1200);   /* 로그인 확인이 먼저 끝나게 */
  });
})(this);
