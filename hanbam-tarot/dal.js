/* dal.js — 달파편 지갑 · 달 성장 · 밤하늘 별 기록 (2026-12-25 작업지시서 v2)
   지금은 이 기기(localStorage)에 저장. 모양은 Firestore 문서(users/{uid}/dal)와 같게 둬서 나중에 옮기기 쉽게.
   실제 판매 때는 차감·적립을 서버(Cloud Functions)가 해야 함: 브라우저 값은 사용자가 바꿀 수 있어.
   state = { v, is_test, paid, free, freeDay, cells, cycle, seen:{stage,cycle}, stars:{회차:{카드번호:{n,first,last,deep}}},
             orders:{주문번호:{dal, spentFrom}}, log:[{t,type,paid,free,cells,order?}], last:{card,type,ts,played} } */
(function () {
  "use strict";
  var KEY = "mt.dal.v1";
  /* ── 숫자는 여기서만 바꿔 ─────────────────────────── */
  var FREE_PER_DAY = 2;      /* 무료 달파편 매일 지급 */
  var FREE_CAP = 2;          /* 무료 달파편 최대 보유. 지시서대로 누적 불가 = 2.
                                ⚠ 심화 리딩은 7개라서 무료만으로는 못 펼침. 누적을 허용하려면 이 값을 7 이상으로. */
  var COST = { today: 0, light: 4, basic: 5, deep: 7, friend: 0 };
  var NAME = { today: "오늘의 한 장", light: "가벼운 질문", basic: "기본 리딩", deep: "심화 리딩", friend: "친구 뽑아 주기" };
  var STEPS = [["그믐", 1], ["초승달", 10], ["상현달", 40], ["차오름", 90], ["보름달", 180]];
  var FULL = 180;
  var COLORS = [["은빛 달", "#e9e6f5"], ["푸른 달", "#9cc7ff"], ["금빛 달", "#f3d27a"]];

  function kstDay(ts) { var d = new Date((ts == null ? Date.now() : ts) + 9 * 3600 * 1000); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); }
  function isTest() { var c = window.MT_CONFIG || {}; return !c.confirmUrl || (c.toss || {}).mode !== "live"; }
  function blank() { return { v: 1, is_test: isTest(), paid: 0, free: FREE_PER_DAY, freeDay: kstDay(), cells: 0, cycle: 0, seen: { stage: -1, cycle: 0 }, stars: {}, orders: {}, log: [], last: null }; }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.v === 1) return s; } catch (e) {} return blank(); }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s; }
  /* 0시(한국 시간) 리셋: 남은 무료분은 버리고 다시 지급 (누적 불가) */
  function tick(s) { var d = kstDay(); if (s.freeDay !== d) { s.free = Math.min(FREE_CAP, FREE_PER_DAY); s.freeDay = d; } return s; }
  function get() { return save(tick(load())); }

  /* 칸 → 단계·모양 */
  function stage(cells) {
    var c = Math.max(0, Math.min(FULL, cells)), i = -1;
    for (var k = 0; k < STEPS.length; k++) if (c >= STEPS[k][1]) i = k;
    var lo = i >= 0 ? STEPS[i][1] : 0, hi = STEPS[i + 1] ? STEPS[i + 1][1] : FULL;
    return { idx: i, name: i >= 0 ? STEPS[i][0] : "아직 달이 뜨지 않았어", next: STEPS[i + 1] ? hi - c : 0, nextName: STEPS[i + 1] ? STEPS[i + 1][0] : "", inStep: hi > lo ? (c - lo) / (hi - lo) : 1, progress: c / FULL };
  }
  /* 달 모양(0~1): 다섯 조각 사이를 칸 비율로 이어서 차오름 */
  var FR = [0.10, 0.28, 0.50, 0.76, 1];
  function phase(cells) { var st = stage(cells); if (st.idx < 0) return 0.03 + 0.07 * Math.min(1, cells); if (st.idx >= 4) return 1; return FR[st.idx] + (FR[st.idx + 1] - FR[st.idx]) * st.inStep; }

  function starIn(s, card, type, now) {
    if (!s.stars || Array.isArray(s.stars)) s.stars = {};
    var m = s.stars[s.cycle] || (s.stars[s.cycle] = {}), st = m[card] || { n: 0, first: now, last: now, deep: 0 };
    st.n++; st.last = now; if (type === "deep") st.deep++; m[card] = st;
  }

  var D = window.DalStore = {
    COST: COST, NAME: NAME, STEPS: STEPS, FULL: FULL, COLORS: COLORS, FREE_PER_DAY: FREE_PER_DAY, FREE_CAP: FREE_CAP,
    kstDay: kstDay, stage: stage, phase: phase,
    state: get,
    paid: function () { return get().paid; },
    free: function () { return get().free; },
    /* 쓸 수 있는지: 무료는 심화 리딩에만 */
    canPay: function (type) { var s = get(), c = COST[type] || 0; if (!c) return true; return (type === "deep" ? s.paid + s.free : s.paid) >= c; },
    /* 차감: 무료 먼저(심화만) → 부족분 유료. 성공하면 {paid, free} 사용량 */
    spend: function (type) {
      var s = get(), c = COST[type] || 0; if (!c) return { ok: true, paid: 0, free: 0 };
      var f = type === "deep" ? Math.min(s.free, c) : 0, p = c - f;
      if (p > s.paid) return { ok: false, need: p - s.paid };
      s.free -= f; s.paid -= p;
      var r = { ok: true, type: type, paid: p, free: f, ts: Date.now() };
      s.log.push({ t: r.ts, type: type, paid: p, free: f, cells: 0 }); if (s.log.length > 300) s.log = s.log.slice(-300);
      save(s); return r;
    },
    /* 유료 충전(시험 결제 승인 뒤 호출). 같은 주문은 한 번만 */
    addPaid: function (n, orderId) {
      var s = get(); if (orderId && s.orders[orderId]) return s;
      s.paid += n; if (orderId) s.orders[orderId] = { dal: n, at: Date.now() };
      s.log.push({ t: Date.now(), type: "charge", paid: -n, free: 0, cells: 0, order: orderId || "" });
      return save(s);
    },
    /* 결제 취소·환불: 미사용분은 잔액에서, 이미 쓴 유료분이 심화에 들어갔으면 그만큼 칸 차감 (지시서 8번) */
    refund: function (orderId, usedPaidDeepCells) {
      var s = get(), o = s.orders[orderId]; if (!o || o.refunded) return s;
      var back = Math.min(s.paid, o.dal); s.paid -= back; o.refunded = Date.now();
      var cut = Math.max(0, usedPaidDeepCells || 0); s.cells = Math.max(0, s.cells - cut);
      s.log.push({ t: Date.now(), type: "refund", paid: back, free: 0, cells: -cut, order: orderId });
      return save(s);
    },
    /* 카드를 뽑은 뒤: 별 켜기 + (심화면) 칸 적립. 친구 뽑아 주기는 부르지 않음 */
    record: function (card, type, pay) {
      var s = get(), now = Date.now(), before = stage(s.cells), add = 0, rolled = false;
      if (type === "deep") {
        add = pay && pay.paid === 0 && pay.free > 0 ? 2 : 1;   /* 무료 달파편만으로 펼친 심화 = 2칸, 유료가 섞이면 1칸 */
        if (before.idx >= 4) { s.cycle++; s.cells = add; rolled = true; before = stage(0); }   /* 이미 보름달이면 색이 바뀐 다음 달이 그믐부터 */
        else s.cells = Math.min(FULL, s.cells + add);
        if (s.log.length) s.log[s.log.length - 1].cells = add;
      }
      starIn(s, card, type, now);
      var after = stage(s.cells), up = after.idx > before.idx, full = after.idx === 4 && before.idx < 4;
      s.last = { card: card, type: type, ts: now, played: false, up: up, full: full, rolled: rolled, stage: after.idx, cycle: s.cycle };
      save(s);
      return { cells: add, up: up, full: full, rolled: rolled, cycle: s.cycle, stage: after, before: before };
    },
    /* 보름달 이후 '다음 달'로 넘기기: 색이 바뀌고 그믐부터 다시. 고민 노트 저장은 유지 */
    color: function (cycle) { return COLORS[Math.min(cycle, COLORS.length - 1)]; },
    noteUnlocked: function () { var s = get(); return s.cycle > 0 || s.cells >= FULL; },
    /* 스프레드의 나머지 카드: 별만 켬 (칸 없음) */
    star: function (card, type) { var s = get(); starIn(s, card, type, Date.now()); save(s); },
    /* 맵(회차)별 밤하늘: 다음 달로 넘어가면 별도 새로 켜짐 */
    stars: function (cycle) { var s = get(); return s.stars[cycle == null ? s.cycle : cycle] || {}; },
    litCount: function (cycle) { return Object.keys(D.stars(cycle)).length; },
    markPlayed: function () { var s = get(); if (s.last) s.last.played = true; return save(s); },
    markSeen: function () { var s = get(); s.seen = { stage: stage(s.cells).idx, cycle: s.cycle }; return save(s); },
    copy: {
      spend: function (n) { return "달파편 " + n + "개가 밤하늘에 스며들었어요."; },
      up: function (name) { return "달이 한 뼘 더 자라 " + name + "이 되었어요."; },
      full: "마침내 보름달이 떴어요. 이제 고민 노트를 간직할 수 있어요."
    },
    /* 시험용: 이 기기 기록 지우기 (is_test일 때만) */
    resetTest: function () { if (!isTest()) return false; save(blank()); return true; }
  };
})();
