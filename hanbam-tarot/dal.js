/* dal.js — 달파편 지갑 · 달 성장 · 밤하늘 별 · 친구 초대 기록
   2026-12-25 작업지시서 v2 + 추가 지시서(01:35): 무료 2주 누적, 소모 1/3/5, 어느 리딩이든 쓴 만큼 달 성장, 친구 뽑기 하루 5번, 초대 보상.
   지금은 이 기기(localStorage)에 저장. 모양은 Firestore 문서(users/{uid}/dal, invites/{초대받은uid})와 같게 둬서 나중에 옮기기 쉽게.
   ⚠ 실제 판매 전: 차감·적립·초대 보상은 서버(Cloud Functions)가 해야 함. 브라우저 값은 사용자가 바꿀 수 있어.
   state = { v:2, is_test, paid, freeB:[{dn,n}], freeLast, cells(소수), cycle, seen:{stage,cycle},
             stars:{회차:{카드:{n,first,last,deep}}}, orders:{주문:{dal,at,refunded?}}, friend:{dn,n},
             invite:{joined?, firstDraw?, out:[보낼 이벤트]}, log:[], last } */
(function () {
  "use strict";
  var KEY = "mt.dal.v1";
  /* ── 숫자는 여기서만 바꿔 ─────────────────────────── */
  var FREE_PER_DAY = 2;      /* 무료 달파편: 매일 0시(한국 시간) 2개 */
  var FREE_DAYS = 14;        /* 최대 2주분(28개)까지 쌓이고, 2주 지난 건 오래된 것부터 사라짐 */
  var COST = { today: 0, light: 1, basic: 3, deep: 5, friend: 0 };
  var GROW_PAID = 1 / 7, GROW_FREE = 2 / 7;   /* 1개 쓸 때 칸: 유료 7개=1칸, 무료 7개=2칸 */
  var FRIEND_PER_DAY = 5;    /* 친구 뽑아 주기 하루 무료 횟수 */
  var INVITE_JOIN = 10, INVITE_INVITER = 5;   /* 초대 링크로 가입한 친구 +10, 그 친구가 처음 뽑으면 초대한 사람 +5 (유료 달파편) */
  var NAME = { today: "오늘의 한 장", light: "가벼운 질문", basic: "기본 리딩", deep: "심화 리딩", friend: "친구 뽑아 주기" };
  var STEPS = [["그믐", 1], ["초승달", 10], ["상현달", 40], ["차오름", 90], ["보름달", 180]];
  var FULL = 180;
  var COLORS = [["은빛 달", "#e9e6f5"], ["푸른 달", "#9cc7ff"], ["금빛 달", "#f3d27a"]];

  function dayNo(ts) { return Math.floor(((ts == null ? Date.now() : ts) + 9 * 3600 * 1000) / 86400000); }
  function kstDay(ts) { var d = new Date((ts == null ? Date.now() : ts) + 9 * 3600 * 1000); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); }
  function isTest() { var c = window.MT_CONFIG || {}; return !c.confirmUrl || (c.toss || {}).mode !== "live"; }
  function blank() { var t = dayNo(); return { v: 2, is_test: isTest(), paid: 0, freeB: [{ dn: t, n: FREE_PER_DAY }], freeLast: t, cells: 0, cycle: 0, seen: { stage: -1, cycle: 0 }, stars: {}, orders: {}, friend: { dn: t, n: 0 }, invite: { out: [] }, log: [], last: null }; }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s && s.v === 2) return s;
      if (s && s.v === 1) {            /* 이전 버전에서 옮기기: 유료·칸·별·주문 그대로, 무료는 오늘 2개부터 */
        var b = blank(); ["paid", "cells", "cycle", "seen", "stars", "orders", "log", "last", "is_test"].forEach(function (k) { if (s[k] != null) b[k] = s[k]; });
        return b;
      }
    } catch (e) {}
    return blank();
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s; }
  /* 0시 지급 + 2주 지난 것 소멸 (안 들어온 날도 하루 2개씩 쌓임, 최대 14일분) */
  function tick(s) {
    var t = dayNo(), from = Math.max((s.freeLast || t - 1) + 1, t - FREE_DAYS + 1);
    if (!Array.isArray(s.freeB)) s.freeB = [];
    for (var d = from; d <= t; d++) s.freeB.push({ dn: d, n: FREE_PER_DAY });
    s.freeLast = t;
    s.freeB = s.freeB.filter(function (x) { return x.n > 0 && x.dn > t - FREE_DAYS; });
    if (!s.friend || s.friend.dn !== t) s.friend = { dn: t, n: 0 };
    if (!s.invite) s.invite = { out: [] };
    return s;
  }
  function get() { return save(tick(load())); }
  function freeSum(s) { return s.freeB.reduce(function (a, x) { return a + x.n; }, 0); }
  function takeFree(s, k) { s.freeB.sort(function (a, b) { return a.dn - b.dn; }); for (var i = 0; i < s.freeB.length && k > 0; i++) { var u = Math.min(k, s.freeB[i].n); s.freeB[i].n -= u; k -= u; } s.freeB = s.freeB.filter(function (x) { return x.n > 0; }); }

  /* 칸 → 단계·모양 */
  function stage(cells) {
    var c = Math.max(0, Math.min(FULL, cells)), i = -1;
    for (var k = 0; k < STEPS.length; k++) if (c >= STEPS[k][1]) i = k;
    var lo = i >= 0 ? STEPS[i][1] : 0, hi = STEPS[i + 1] ? STEPS[i + 1][1] : FULL;
    return { idx: i, name: i >= 0 ? STEPS[i][0] : "아직 달이 뜨지 않았어", next: STEPS[i + 1] ? hi - c : 0, nextName: STEPS[i + 1] ? STEPS[i + 1][0] : "", inStep: hi > lo ? (c - lo) / (hi - lo) : 1, progress: c / FULL };
  }
  var FR = [0.10, 0.28, 0.50, 0.76, 1];
  function phase(cells) { var st = stage(cells); if (st.idx < 0) return 0.03 + 0.07 * Math.min(1, cells); if (st.idx >= 4) return 1; return FR[st.idx] + (FR[st.idx + 1] - FR[st.idx]) * st.inStep; }
  function fmtCells(c) { var r = Math.round(c * 10) / 10; return (r % 1 ? r.toFixed(1) : String(r)); }

  function starIn(s, card, type, now) {
    if (!s.stars || Array.isArray(s.stars)) s.stars = {};
    var m = s.stars[s.cycle] || (s.stars[s.cycle] = {}), st = m[card] || { n: 0, first: now, last: now, deep: 0 };
    st.n++; st.last = now; if (type === "deep") st.deep++; m[card] = st;
  }
  /* 쓴 만큼 칸 적립. 이미 보름달이면 색이 바뀐 다음 달이 그믐부터 (넘친 칸은 이어서) */
  function grow(s, add) {
    var rolled = false;
    if (s.cells >= FULL) { s.cycle++; s.cells = Math.max(0, s.cells - FULL) + add; rolled = true; }
    else s.cells = s.cells + add;
    return rolled;
  }
  var KO_N = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];

  var D = window.DalStore = {
    COST: COST, NAME: NAME, STEPS: STEPS, FULL: FULL, COLORS: COLORS, FREE_PER_DAY: FREE_PER_DAY, FREE_DAYS: FREE_DAYS, FRIEND_PER_DAY: FRIEND_PER_DAY,
    INVITE_JOIN: INVITE_JOIN, INVITE_INVITER: INVITE_INVITER,
    kstDay: kstDay, stage: stage, phase: phase, fmtCells: fmtCells,
    state: get,
    paid: function () { return get().paid; },
    free: function () { return freeSum(get()); },
    /* 무료분 중 가장 먼저 사라지는 묶음: 개수와 마지막 날 */
    freeExpiring: function () { var s = get(); if (!s.freeB.length) return null; var o = s.freeB.slice().sort(function (a, b) { return a.dn - b.dn; })[0]; return { n: o.n, lastDay: kstDay((o.dn + FREE_DAYS - 1) * 86400000 - 9 * 3600 * 1000 + 3600 * 1000) }; },
    canPay: function (type) { var s = get(), c = COST[type] || 0; if (!c) return true; return (type === "deep" ? s.paid + freeSum(s) : s.paid) >= c; },
    /* 차감: 무료 먼저(심화만) → 부족분 유료. 쓴 만큼 바로 달이 자람 */
    spend: function (type) {
      var s = get(), c = COST[type] || 0; if (!c) return { ok: true, paid: 0, free: 0, cells: 0 };
      var f = type === "deep" ? Math.min(freeSum(s), c) : 0, p = c - f;
      if (p > s.paid) return { ok: false, need: p - s.paid };
      takeFree(s, f); s.paid -= p;
      var before = stage(s.cells >= FULL ? 0 : s.cells), add = p * GROW_PAID + f * GROW_FREE, rolled = grow(s, add);
      if (rolled) before = stage(0);
      var after = stage(s.cells);
      var r = { ok: true, type: type, paid: p, free: f, n: c, cells: add, ts: Date.now(), up: after.idx > before.idx, full: after.idx === 4 && before.idx < 4, rolled: rolled, cycle: s.cycle };
      s.log.push({ t: r.ts, type: type, paid: p, free: f, cells: add }); if (s.log.length > 300) s.log = s.log.slice(-300);
      save(s); return r;
    },
    addPaid: function (n, orderId) {
      var s = get(); if (orderId && s.orders[orderId]) return s;
      s.paid += n; if (orderId) s.orders[orderId] = { dal: n, at: Date.now() };
      s.log.push({ t: Date.now(), type: "charge", paid: -n, free: 0, cells: 0, order: orderId || "" });
      return save(s);
    },
    /* 결제 취소·환불: 남은 건 잔액에서 빼고, 이미 쓴 만큼(1개=1/7칸) 달 누적에서 뺌 */
    refund: function (orderId) {
      var s = get(), o = s.orders[orderId]; if (!o || o.refunded) return s;
      var back = Math.min(s.paid, o.dal), used = o.dal - back, cut = used * GROW_PAID;
      s.paid -= back; o.refunded = Date.now(); s.cells = Math.max(0, s.cells - cut);
      s.log.push({ t: Date.now(), type: "refund", paid: back, free: 0, cells: -cut, order: orderId });
      return save(s);
    },
    /* 카드를 뽑은 뒤: 별 켜기 + 반응용 기록. 칸은 spend에서 이미 적립됨. 친구 뽑아 주기는 부르지 않음 */
    record: function (card, type, pay) {
      var s = get(), now = Date.now();
      starIn(s, card, type, now);
      var after = stage(s.cells), up = !!(pay && pay.up), full = !!(pay && pay.full), rolled = !!(pay && pay.rolled);
      s.last = { card: card, type: type, ts: now, played: false, up: up, full: full, rolled: rolled, stage: after.idx, cycle: s.cycle };
      if (s.invite && s.invite.joined && !s.invite.firstDraw) {   /* 초대받은 친구의 첫 카드 → 초대한 사람 보상 이벤트 */
        s.invite.firstDraw = now;
        s.invite.out.push({ kind: "invitee_first_draw", inviter: s.invite.joined.from, invitee: s.invite.joined.uid, at: now, reward: INVITE_INVITER });
      }
      save(s);
      return { cells: pay ? pay.cells || 0 : 0, up: up, full: full, rolled: rolled, cycle: s.cycle, stage: after };
    },
    color: function (cycle) { return COLORS[Math.min(cycle, COLORS.length - 1)]; },
    noteUnlocked: function () { var s = get(); return s.cycle > 0 || s.cells >= FULL; },
    star: function (card, type) { var s = get(); starIn(s, card, type, Date.now()); save(s); },
    stars: function (cycle) { var s = get(); return s.stars[cycle == null ? s.cycle : cycle] || {}; },
    litCount: function (cycle) { return Object.keys(D.stars(cycle)).length; },
    markPlayed: function () { var s = get(); if (s.last) s.last.played = true; return save(s); },
    markSeen: function () { var s = get(); s.seen = { stage: stage(s.cells).idx, cycle: s.cycle }; return save(s); },
    /* 친구 뽑아 주기: 하루 5번 무료, 달 성장 없음 */
    friendLeft: function () { var s = get(); return Math.max(0, FRIEND_PER_DAY - s.friend.n); },
    friendUse: function () { var s = get(); if (s.friend.n >= FRIEND_PER_DAY) return false; s.friend.n++; save(s); return true; },
    /* ── 친구 초대 ──
       링크: /hanbam-tarot/?inv=코드  (코드는 로그인한 계정에서 만듦)
       ⚠ 이 기기 안에서만으로는 초대한 사람에게 +5를 줄 수 없어(다른 사람 기기라서). 이벤트를 invite.out 에 쌓아 두고,
         Firestore invites/{초대받은uid} 문서 + 서버 확인(같은 친구 한 번, 본인·중복 가입 제외)이 붙으면 거기서 지급. */
    invite: {
      code: function (uid) { if (!uid) return ""; var h = 0; for (var i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0; return "m" + h.toString(36); },
      link: function (uid) { var c = D.invite.code(uid); return c ? location.origin + "/hanbam-tarot/?inv=" + c : ""; },
      capture: function () { try { var m = /[?&]inv=([a-z0-9]{3,16})/i.exec(location.search); if (m && !localStorage.getItem("mt.inv.from")) localStorage.setItem("mt.inv.from", m[1].toLowerCase()); } catch (e) {} },
      /* 가입 직후 한 번: 초대 링크로 온 새 계정에 +10. 본인 코드·이 기기에서 이미 받은 경우는 제외 */
      onSignup: function (user) {
        if (!user || !user.uid) return null;
        var from = ""; try { from = localStorage.getItem("mt.inv.from") || ""; } catch (e) {}
        if (!from) return null;
        var s = get();
        if (s.invite.joined || from === D.invite.code(user.uid)) { try { localStorage.removeItem("mt.inv.from"); } catch (e) {} return null; }
        try { if (localStorage.getItem("mt.inv.used")) { localStorage.removeItem("mt.inv.from"); return null; } } catch (e) {}
        if (!user.isNew) return null;   /* 원래 있던 계정은 '새로 가입'이 아니라서 제외 */
        s.invite.joined = { from: from, uid: user.uid, at: Date.now() };
        s.invite.out.push({ kind: "invitee_joined", inviter: from, invitee: user.uid, at: Date.now(), reward: INVITE_JOIN });
        save(s);
        D.addPaid(INVITE_JOIN, "invite-join-" + user.uid);
        try { localStorage.setItem("mt.inv.used", user.uid); localStorage.removeItem("mt.inv.from"); } catch (e) {}
        return { got: INVITE_JOIN };
      },
      pending: function () { return get().invite.out.slice(); }
    },
    copy: {
      spend: function (n) { return (KO_N[n] || n) + " 조각이 밤하늘에 스며들었어요."; },
      up: function (name) { return "달이 한 뼘 더 자라 " + name + "이 되었어요."; },
      full: "마침내 보름달이 떴어요. 이제 고민 노트를 간직할 수 있어요."
    },
    resetTest: function () { if (!isTest()) return false; save(blank()); return true; }
  };
  D.invite.capture();
  /* 로그인 상태가 바뀔 때 초대 가입 보상 확인 */
  function hook() { if (window.MTAuth && MTAuth.onChange) { MTAuth.onChange(function (u) { var r = D.invite.onSignup(u); if (r && window.dispatchEvent) window.dispatchEvent(new CustomEvent("mt:invite-bonus", { detail: r })); }); return true; } return false; }
  if (!hook()) document.addEventListener("DOMContentLoaded", hook);
})();
