/* dalcore.js — 달파편 계산 규칙 한 벌. 화면(dal.js)과 서버(server/functions)가 같은 파일을 씀.
   숫자를 바꾸면 화면·서버 둘 다 바뀜 (서버는 배포 때 이 파일을 복사해 감: server/README.md).
   상태 모양(지갑): { paid, freeB:[{dn,n}], freeLast, cells, cycle, friend:{dn,n}, stars:{회차:{카드:{n,first,last,deep}}} }
   2026-12-25 작업지시서 v2 + 추가 지시서(01:35) 기준.
   2026-12-28 대표님 결정: 상점(덱·꾸미기 아이템)은 유료 달파편(s.paid)만 사용 — 무료 달파편(freeB)은 리딩 전용. */
(function (root, factory) {
  var m = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = m; else root.DalCore = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var C = {
    FREE_PER_DAY: 1,            /* 무료 달파편: 매일 0시(한국 시간) 1개 (2026-12-26 대표님 결정) */
    FREE_DAYS: 5,               /* 최대 5일분(5개)까지 쌓이고, 그보다 오래된 건 오래된 것부터 사라짐 (2026-12-26 대표님 결정) */
    COST: { today: 0, light: 0.3, basic: 1, deep: 5, friend: 0 },   /* 2026-12-26 대표님 결정: 한 장 타로 0.3 · 세 장 리딩 1 · 일곱 장 리딩 5 (0.3개 = 30원) */
    FREE_OK: { light: true, basic: true, deep: true },   /* 무료 달파편을 모든 리딩에 쓸 수 있음 (2026-12-26) */
    GROW_PAID: 2 / 7,           /* 유료 1개 = 2/7칸 (2026-12-26 대표님 결정: 무료보다 유료가 더 자라게) */
    GROW_FREE: 1 / 7,           /* 무료 1개 = 1/7칸 */
    FRIEND_PER_DAY: 5,
    INVITE_JOIN: 10,            /* 초대 링크로 새로 가입한 친구 */
    INVITE_INVITER: 5,          /* 그 친구가 처음 카드를 뽑으면 초대한 사람 */
    ATT_DAYS: 7,                /* 출석 도장 7일 연속 (2026-12-30 님 "1개 주자") */
    ATT_BONUS: 3,               /* 12-31 님 "다 찍으면 세 개로": 7일을 채울 때마다 보너스 달파편 3개 (리딩 전용 · 환불 불가, 초대 보상과 같은 s.bonus) */
    FULL: 180,
    /* 달 성장 10단계 (2026-12-25 대표님 결정): 1~180칸을 20칸 안팎으로 고르게 나눔. 마지막 보름달은 180칸 */
    STEPS: [["그믐", 1], ["초승달", 21], ["눈썹달", 41], ["상현달", 61], ["부푼달", 81], ["차오름", 101], ["너른달", 121], ["환한달", 141], ["가득달", 161], ["보름달", 180]],
    /* 10단계를 달 그림 5벌(s0~s4)·78장 달 리딩 5묶음에 잇는 표 */
    TIER: [0, 1, 1, 2, 2, 3, 3, 3, 4, 4],
    COLORS: [["은빛 달", "#e9e6f5"], ["푸른 달", "#9cc7ff"], ["금빛 달", "#f3d27a"]],
    NAME: { today: "오늘의 한 장", light: "한 장 타로", basic: "세 장 리딩", deep: "일곱 장 리딩", friend: "친구 뽑아 주기" }
  };
  var DAY = 86400000, KST = 9 * 3600 * 1000;
  function dayNo(ts) { return Math.floor(((ts == null ? Date.now() : ts) + KST) / DAY); }
  function kstDay(ts) { var d = new Date((ts == null ? Date.now() : ts) + KST); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); }
  function dayStr(dn) { return kstDay(dn * DAY - KST + 3600 * 1000); }
  /* 달파편은 0.3처럼 소수도 씀. 계산·저장은 0.1 단위로 다듬어 꼬리(0.30000000000000004)가 안 남게 함 */
  function r1(x) { return Math.round((+x || 0) * 10) / 10; }
  function t10(x) { return Math.round((+x || 0) * 10); }   /* 0.1 단위 정수로 크기 비교 */
  function num(x) { var r = r1(x); return r % 1 ? String(r) : String(Math.round(r)); }   /* 화면 표시: 1.0 → "1", 0.3 → "0.3" */
  function snap(x) { var n = Math.round(x); return Math.abs(x - n) < 1e-6 ? n : Math.round(x * 1e9) / 1e9; }   /* 달 칸: 1/7 꼬리는 9자리까지만, 1칸·20칸 문턱은 딱 맞게 */

  function blank(now) { var t = dayNo(now); return { paid: 0, bonus: 0, freeB: [{ dn: t, n: C.FREE_PER_DAY }], freeLast: t, cells: 0, cycle: 0, friend: { dn: t, n: 0 }, stars: {} }; }
  /* 0시 지급 + 5일 지난 것 소멸. 안 들어온 날도 하루 1개씩 (최대 5일분 = 5개) */
  function tick(s, now) {
    var t = dayNo(now), from = Math.max((s.freeLast == null ? t - 1 : s.freeLast) + 1, t - C.FREE_DAYS + 1);
    if (!Array.isArray(s.freeB)) s.freeB = [];
    for (var d = from; d <= t; d++) s.freeB.push({ dn: d, n: C.FREE_PER_DAY });
    s.freeLast = Math.max(s.freeLast == null ? t : s.freeLast, t);
    s.freeB = s.freeB.filter(function (x) { return x.n > 0 && x.dn > t - C.FREE_DAYS; });
    if (!s.friend || s.friend.dn !== t) s.friend = { dn: t, n: 0 };
    if (s.paid == null) s.paid = 0; if (s.bonus == null) s.bonus = 0; if (s.cells == null) s.cells = 0; if (s.cycle == null) s.cycle = 0; if (!s.stars || Array.isArray(s.stars)) s.stars = {};
    return s;
  }
  function freeSum(s) { return r1((s.freeB || []).reduce(function (a, x) { return a + x.n; }, 0)); }
  function takeFree(s, k) { s.freeB.sort(function (a, b) { return a.dn - b.dn; }); for (var i = 0; i < s.freeB.length && k > 0; i++) { var u = r1(Math.min(k, s.freeB[i].n)); s.freeB[i].n = r1(s.freeB[i].n - u); k = r1(k - u); } s.freeB = s.freeB.filter(function (x) { return x.n > 0; }); }
  function freeExpiring(s) { if (!s.freeB || !s.freeB.length) return null; var o = s.freeB.slice().sort(function (a, b) { return a.dn - b.dn; })[0]; return { n: o.n, lastDay: dayStr(o.dn + C.FREE_DAYS - 1) }; }

  function stage(cells) {
    var c = Math.max(0, Math.min(C.FULL, cells || 0)), i = -1, S = C.STEPS;
    for (var k = 0; k < S.length; k++) if (c >= S[k][1]) i = k;
    var lo = i >= 0 ? S[i][1] : 0, hi = S[i + 1] ? S[i + 1][1] : C.FULL;
    return { idx: i, name: i >= 0 ? S[i][0] : "아직 달이 뜨지 않았어", next: S[i + 1] ? hi - c : 0, nextName: S[i + 1] ? S[i + 1][0] : "", inStep: hi > lo ? (c - lo) / (hi - lo) : 1, progress: c / C.FULL };
  }
  var FR = [0.06, 0.16, 0.28, 0.50, 0.62, 0.72, 0.81, 0.89, 0.95, 1];
  function phase(cells) { var st = stage(cells); if (st.idx < 0) return 0.03 + 0.07 * Math.min(1, cells || 0); var last = C.STEPS.length - 1; if (st.idx >= last) return 1; return FR[st.idx] + (FR[st.idx + 1] - FR[st.idx]) * st.inStep; }
  function fmtCells(c) { var r = Math.round((c || 0) * 10) / 10; return r % 1 ? r.toFixed(1) : String(r); }
  /* 이미 보름달이면 색이 바뀐 다음 달이 그믐부터 (넘친 칸은 이어서) */
  function grow(s, add) { var rolled = false; if (s.cells >= C.FULL) { s.cycle++; s.cells = snap(Math.max(0, s.cells - C.FULL) + add); rolled = true; } else s.cells = snap(s.cells + add); return rolled; }

  function canPay(s, type) { var c = C.COST[type] || 0; if (!c) return true; return t10(C.FREE_OK[type] ? r1(s.paid + (s.bonus || 0) + freeSum(s)) : s.paid) >= t10(c); }
  /* 차감: 무료 먼저(모든 리딩) → 초대 보너스 → 부족분 유료. 쓴 만큼 달이 자람 (s 를 바꿈)
     12-29 님 "보너스로 바꿔": 초대 보상은 유료와 섞지 않고 s.bonus (리딩 전용 · 상점·환불 불가) */
  function spend(s, type, now) {
    var c = C.COST[type]; if (c == null) return { ok: false, error: "bad_type" };
    if (!c) return { ok: true, type: type, paid: 0, free: 0, n: 0, cells: 0 };
    var have = C.FREE_OK[type] ? freeSum(s) : 0, bh = C.FREE_OK[type] ? r1(s.bonus || 0) : 0;
    var f = r1(Math.min(have, c)), b = r1(Math.min(bh, r1(c - f))), p = r1(c - f - b);
    if (t10(p) > t10(s.paid)) return { ok: false, need: r1((t10(p) - t10(s.paid)) / 10) };
    takeFree(s, f); s.bonus = r1((s.bonus || 0) - b); s.paid = r1(s.paid - p);
    var before = stage(s.cells >= C.FULL ? 0 : s.cells), add = p * C.GROW_PAID + (f + b) * C.GROW_FREE, rolled = grow(s, add);
    if (rolled) before = stage(0);
    var after = stage(s.cells), last = C.STEPS.length - 1;
    return { ok: true, type: type, paid: p, free: f, bonus: b, n: c, cells: add, ts: now || Date.now(), up: after.idx > before.idx, full: after.idx === last && before.idx < last, rolled: rolled, cycle: s.cycle };
  }
  /* 상점 아이템(덱·테두리·카드 뒷면)을 달파편으로 살 때 차감 (2026-12-28 대표님 결정: 유료 달파편 전용).
     무료 달파편(freeB)은 리딩 전용이라 건드리지 않고 s.paid 에서만 차감. 달 성장(s.cells / s.cycle)도 건드리지 않음.
     반환: { ok:true, paid, free:0, n, ts } 또는 { ok:false, need } (need = 유료 달파편 부족분) (또는 bad_cost) */
  function spendItem(s, dalCost, now) {
    var c = r1(dalCost); if (!(c > 0)) return { ok: false, error: "bad_cost" };
    if (t10(c) > t10(s.paid)) return { ok: false, need: r1((t10(c) - t10(s.paid)) / 10) };
    s.paid = r1(s.paid - c);
    return { ok: true, paid: c, free: 0, n: c, ts: now || Date.now() };
  }
  /* 환불: 남은 건 잔액에서, 이미 쓴 만큼(유료 1개=2/7칸) 달에서 뺌 */
  function refund(s, credited) { var back = r1(Math.min(s.paid, credited)), used = r1(credited - back), cut = used * C.GROW_PAID; s.paid = r1(s.paid - back); s.cells = Math.max(0, snap(s.cells - cut)); return { back: back, used: used, cut: cut }; }
  function starIn(s, card, type, now) {
    if (!(card >= 0 && card <= 77)) return;
    var m = s.stars[s.cycle] || (s.stars[s.cycle] = {}), st = m[card] || { n: 0, first: now, last: now, deep: 0 };
    st.n++; st.last = now; if (type === "deep") st.deep++; m[card] = st;
  }
  function friendLeft(s) { return Math.max(0, C.FRIEND_PER_DAY - ((s.friend && s.friend.n) || 0)); }
  function friendUse(s, now) { tick(s, now); if (s.friend.n >= C.FRIEND_PER_DAY) return false; s.friend.n++; return true; }

  var KO_N = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
  var copy = {
    spend: function (n) { n = r1(n); return ((n % 1 === 0 && KO_N[n]) || num(n)) + " 조각이 밤하늘에 스며들었어요."; },
    up: function (name) { return "달이 한 뼘 더 자라 " + name + "이 되었어요."; },
    full: "마침내 보름달이 떴어요. 이제 고민 노트를 간직할 수 있어요."
  };
  /* 출석: 하루 한 번(한국 시간). 어제도 왔으면 연속 +1, 아니면 1부터. 연속이 ATT_DAYS 의 배수가 되는 날 보너스 */
  function attend(s, now) {
    var dn = dayNo(now), a = s.att || { last: null, run: 0 };
    if (a.last === dn) return { got: 0, run: a.run, already: true };
    a.run = a.last === dn - 1 ? (a.run || 0) + 1 : 1; a.last = dn; s.att = a;
    if (a.run % C.ATT_DAYS === 0) { s.bonus = r1((s.bonus || 0) + C.ATT_BONUS); return { got: C.ATT_BONUS, run: a.run }; }
    return { got: 0, run: a.run };
  }

  return { attend: attend, C: C, dayNo: dayNo, kstDay: kstDay, blank: blank, tick: tick, freeSum: freeSum, freeExpiring: freeExpiring, stage: stage, phase: phase, fmtCells: fmtCells, grow: grow, canPay: canPay, spend: spend, spendItem: spendItem, refund: refund, starIn: starIn, friendLeft: friendLeft, friendUse: friendUse, copy: copy, r1: r1, t10: t10, num: num };
});
