/* index.js — 한밤타로 서버 (Cloud Functions 2세대, 서울 asia-northeast3). 아직 배포 안 함.
   배포 순서: server/README.md. 비밀 키는 코드에 쓰지 말고 `firebase functions:secrets:set TOSS_SECRET_KEY`.
   계산 규칙은 dalcore.js (화면과 같은 파일, 배포 때 sync.js 가 복사), 상품표는 catalog.js.

   함수 3개
   1) confirmPayment  결제 승인: 로그인 확인 → 상품표 가격 대조 → 토스 승인 → 달파편이면 wallets/{uid}.paid 에 더함 (같은 주문 한 번)
   2) dalApi          달파편 지갑: state / spend / record / friend / invite_join  (잔액·칸·보상은 여기서만 바뀜)
   3) tossWebhook     토스 결제 취소 알림 → 토스에 다시 물어 확인 → 취소된 만큼 잔액·달 칸 차감

   Firestore 모양
   wallets/{uid}            { paid, freeB, freeLast, cells, cycle, friend, stars, inviteCode, devices[], createdAt, updatedAt }  본인 읽기만
   wallets/{uid}/log/{id}   차감·충전·보상·환불 기록                                                                              본인 읽기만
   orders/{orderId}         { uid, itemId, amount, status, dal, refundedDal }                                                       본인 읽기만
   invites/{초대받은uid}     { inviterUid, code, device, joinedAt, firstDrawAt, inviteeRewarded, inviterRewarded }                   두 사람 읽기만
   inviteCodes/{code}       { uid }                                                                                                 서버만
   devices/{deviceId}       { uids[], inviteUsedBy }                                                                                서버만  */
const { onRequest, onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const CATALOG = require("./catalog.js");
const K = require("./dalcore.js");
admin.initializeApp();
const db = admin.firestore();
const FV = admin.firestore.FieldValue;
const TOSS_SECRET_KEY = defineSecret("TOSS_SECRET_KEY");
const REGION = "asia-northeast3";
const ALLOW_ORIGIN = "https://leelees83-boop.github.io";
const NEW_ACCOUNT_MS = 30 * 60 * 1000;   /* 가입 후 30분 안에만 '새로 가입'으로 인정 */

function cors(req, res) {
  res.set("Access-Control-Allow-Origin", ALLOW_ORIGIN);
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") { res.status(204).send(""); return true; }
  if (req.method !== "POST") { res.status(405).json({ message: "POST only" }); return true; }
  return false;
}
async function who(req) {
  const token = (req.get("Authorization") || "").replace(/^Bearer /, "");
  if (!token) throw Object.assign(new Error("로그인 필요"), { status: 401 });
  return admin.auth().verifyIdToken(token);
}
function fail(status, message, extra) { return Object.assign(new Error(message), { status, extra: extra || {} }); }
/* 지갑 읽기(거래 안에서). 없으면 새로: 오늘 무료 2개부터 */
async function wallet(t, uid) {
  const ref = db.collection("wallets").doc(uid), snap = await t.get(ref), now = Date.now();
  const w = snap.exists ? snap.data() : Object.assign(K.blank(now), { createdAt: now, isNewDoc: true });
  K.tick(w, now);
  return { ref, w };
}
function pub(w) {   /* 화면에 돌려줄 값 */
  return { paid: w.paid, bonus: w.bonus || 0, freeB: w.freeB, freeLast: w.freeLast, cells: w.cells, cycle: w.cycle, friend: w.friend, stars: w.stars || {}, inviteCode: w.inviteCode || "" };
}
function clean(w) { const o = Object.assign({}, w); delete o.isNewDoc; o.updatedAt = Date.now(); return o; }
function log(t, uid, row) { t.set(db.collection("wallets").doc(uid).collection("log").doc(), Object.assign({ at: FV.serverTimestamp() }, row)); }
function newCode() { const a = "abcdefghijkmnpqrstuvwxyz23456789"; let s = "m"; for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }

/* ── 1) 결제 승인 ── */
exports.confirmPayment = onRequest({ region: REGION, secrets: [TOSS_SECRET_KEY] }, async (req, res) => {
  if (cors(req, res)) return;
  try {
    const user = await who(req);
    const { paymentKey, orderId, amount, itemId } = req.body || {};
    const item = CATALOG.get(itemId);
    if (!item || !paymentKey || !/^[A-Za-z0-9\-_=]{6,64}$/.test(orderId || "")) return res.status(400).json({ message: "잘못된 요청" });
    if (Number(amount) !== item.price) return res.status(400).json({ message: "금액 불일치" });

    const orderRef = db.collection("orders").doc(orderId);
    const prev = await orderRef.get();
    if (prev.exists && prev.data().status === "DONE") return res.json({ ok: true, again: true });
    if (prev.exists && prev.data().uid && prev.data().uid !== user.uid) return res.status(403).json({ message: "다른 계정의 주문" });

    const r = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(TOSS_SECRET_KEY.value() + ":").toString("base64"), "Content-Type": "application/json", "Idempotency-Key": orderId },
      body: JSON.stringify({ paymentKey, orderId, amount: item.price })
    });
    const pay = await r.json();
    if (!r.ok || pay.status !== "DONE") {
      await orderRef.set({ uid: user.uid, itemId, amount: item.price, status: "FAILED", toss: { code: pay.code || null, message: pay.message || null }, at: FV.serverTimestamp() }, { merge: true });
      return res.status(400).json({ message: pay.message || "승인 실패", code: pay.code });
    }
    const g = item.grant || {};
    let state = null;
    await db.runTransaction(async (t) => {
      const o = await t.get(orderRef);
      if (o.exists && o.data().status === "DONE") return;
      const { ref, w } = await wallet(t, user.uid);
      if (g.dal) { w.paid += g.dal; t.set(ref, clean(w)); log(t, user.uid, { type: "charge", paid: g.dal, order: orderId }); state = pub(w); }
      const ent = {};
      ["decks", "frames", "backs"].forEach((f) => { if (g[f] && g[f].length) ent[f] = FV.arrayUnion(...g[f]); });
      if (Object.keys(ent).length) t.set(db.collection("entitlements").doc(user.uid), Object.assign(ent, { updatedAt: FV.serverTimestamp() }), { merge: true });
      t.set(orderRef, { uid: user.uid, itemId, amount: item.price, dal: g.dal || 0, refundedDal: 0, status: "DONE", paymentKey, method: pay.method || null, approvedAt: pay.approvedAt || null, at: FV.serverTimestamp() }, { merge: true });
    });
    return res.json({ ok: true, state });
  } catch (e) {
    return res.status(e.status || 500).json({ message: e.status ? e.message : "서버 오류" });
  }
});

/* ── 2) 달파편 지갑 ── */
exports.dalApi = onRequest({ region: REGION }, async (req, res) => {
  if (cors(req, res)) return;
  try {
    const user = await who(req), uid = user.uid, b = req.body || {}, act = b.action;
    const device = /^d[a-z0-9]{6,24}$/.test(b.device || "") ? b.device : "";
    let result = null, state = null;

    if (act === "state") {
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid);
        let code = w.inviteCode;
        if (!code) { for (let i = 0; i < 5 && !code; i++) { const c = newCode(), s = await t.get(db.collection("inviteCodes").doc(c)); if (!s.exists) code = c; } if (code) { w.inviteCode = code; t.set(db.collection("inviteCodes").doc(code), { uid }); } }
        if (device) {
          w.devices = Array.from(new Set([].concat(w.devices || [], [device]))).slice(-10);
          t.set(db.collection("devices").doc(device), { uids: FV.arrayUnion(uid) }, { merge: true });
        }
        t.set(ref, clean(w)); state = pub(w);
      });
    } else if (act === "spend") {
      const type = String(b.type || "");
      if (!(type in K.C.COST) || !K.C.COST[type]) throw fail(400, "잘못된 리딩");
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid);
        const r = K.spend(w, type, Date.now());
        state = pub(w);
        if (!r.ok) throw fail(402, "달빛이 모자라요", { need: r.need, state });
        t.set(ref, clean(w)); log(t, uid, { type: "spend", reading: type, paid: r.paid, free: r.free, cells: r.cells });
        result = r; state = pub(w);
      });
    } else if (act === "spend_item") {   /* 출시 보완(시안): 덱·꾸미기를 유료 달파편으로 — 가격은 상품표(CATALOG)만 믿고, 이미 가진 건 안 깎음, 이용권은 서버가 붙임 */
      const item = CATALOG.get(String(b.item || ""));
      if (!item || item.dalPrice == null || item.soon || item.base) throw fail(400, "살 수 없는 상품");
      const g = item.grant || {}, kind = Object.keys(g)[0], ids = (kind && g[kind]) || [];
      if (!kind || !ids.length) throw fail(400, "살 수 없는 상품");
      await db.runTransaction(async (t) => {
        const eRef = db.collection("entitlements").doc(uid), es = await t.get(eRef), ed = es.exists ? es.data() : {};
        const { ref, w } = await wallet(t, uid);
        state = pub(w);
        if (ids.every((x) => (ed[kind] || []).includes(x))) throw fail(409, "이미 가지고 있어", { state });
        const r = K.spendItem(w, item.dalPrice, Date.now());
        if (!r.ok) throw fail(402, "유료 달파편이 모자라요", { need: r.need, state });
        t.set(ref, clean(w));
        t.set(eRef, { [kind]: FV.arrayUnion(...ids), updatedAt: FV.serverTimestamp() }, { merge: true });
        log(t, uid, { type: "spend_item", item: item.id, paid: r.paid });
        result = Object.assign(r, { item: item.id }); state = pub(w);
      });
    } else if (act === "record") {
      const ok = (n) => Number.isInteger(n) && n >= 0 && n <= 77;
      const card = Number(b.card), type = String(b.type || "today"), extra = Array.isArray(b.extra) ? b.extra.map(Number).filter(ok).slice(0, 10) : [];
      if (!(type in K.C.COST)) throw fail(400, "잘못된 리딩");
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid), now = Date.now();
        const invRef = db.collection("invites").doc(uid), inv = await t.get(invRef);
        let inviter = null;
        if (inv.exists && !inv.data().firstDrawAt && ok(card)) inviter = await wallet(t, inv.data().inviterUid);   /* 읽기를 쓰기보다 먼저 */
        if (ok(card)) K.starIn(w, card, type, now);
        extra.forEach((c) => { if (c !== card) K.starIn(w, c, type, now); });
        t.set(ref, clean(w));
        if (inviter && inviter.w && inv.data().inviterUid !== uid) {   /* 초대받은 친구의 첫 카드 → 초대한 사람 +5 */
          inviter.w.bonus = K.r1((inviter.w.bonus || 0) + K.C.INVITE_INVITER); t.set(inviter.ref, clean(inviter.w));
          t.update(invRef, { firstDrawAt: now, inviterRewarded: true });
          log(t, inv.data().inviterUid, { type: "invite_inviter", bonus: K.C.INVITE_INVITER, invitee: uid });
          result = { inviterRewarded: true };
        }
        state = pub(w);
      });
    } else if (act === "friend") {
      await db.runTransaction(async (t) => {
        const { ref, w } = await wallet(t, uid);
        if (!K.friendUse(w, Date.now())) { state = pub(w); throw fail(429, "친구 뽑아 주기는 하루 5번까지야", { state }); }
        t.set(ref, clean(w)); result = { left: K.friendLeft(w) }; state = pub(w);
      });
    } else if (act === "invite_join") {
      const code = String(b.code || "").toLowerCase();
      if (!/^m[a-z0-9]{3,16}$/.test(code)) throw fail(400, "초대 코드가 이상해");
      const u = await admin.auth().getUser(uid), made = Date.parse(u.metadata.creationTime || "");
      if (!(Date.now() - made < NEW_ACCOUNT_MS)) throw fail(409, "새로 가입한 계정만 받을 수 있어");
      await db.runTransaction(async (t) => {
        const cs = await t.get(db.collection("inviteCodes").doc(code));
        if (!cs.exists) throw fail(404, "없는 초대 코드야");
        const inviterUid = cs.data().uid;
        if (inviterUid === uid) throw fail(409, "내 링크로는 못 받아");
        const invRef = db.collection("invites").doc(uid), inv = await t.get(invRef);
        if (inv.exists) throw fail(409, "이미 받았어");
        let devRef = null;
        if (device) {
          devRef = db.collection("devices").doc(device);
          const d = await t.get(devRef), dd = d.exists ? d.data() : {};
          if (dd.inviteUsedBy) throw fail(409, "이 기기에서는 이미 초대 선물을 받았어");
          if ((dd.uids || []).includes(inviterUid)) throw fail(409, "초대한 사람과 같은 기기라서 안 돼");   /* 본인 계정끼리 막기 */
        }
        const { ref, w } = await wallet(t, uid);
        if ((w.devices || []).length && !w.isNewDoc && w.paid > 0) throw fail(409, "새로 가입한 계정만 받을 수 있어");
        w.bonus = K.r1((w.bonus || 0) + K.C.INVITE_JOIN); t.set(ref, clean(w));
        t.set(invRef, { inviterUid, code, device: device || null, joinedAt: Date.now(), firstDrawAt: null, inviteeRewarded: true, inviterRewarded: false });
        if (devRef) t.set(devRef, { inviteUsedBy: uid, uids: FV.arrayUnion(uid) }, { merge: true });
        log(t, uid, { type: "invite_join", bonus: K.C.INVITE_JOIN, inviter: inviterUid });
        result = { got: K.C.INVITE_JOIN }; state = pub(w);
      });
    } else {
      throw fail(400, "모르는 요청");
    }
    return res.json({ ok: true, result, state });
  } catch (e) {
    return res.status(e.status || 500).json(Object.assign({ message: e.status ? e.message : "서버 오류" }, e.extra || {}));
  }
});

/* ── 3) 토스 결제 취소 알림 ── 개발자센터 > 웹훅에 이 주소 등록 (PAYMENT_STATUS_CHANGED)
   알림 내용은 믿지 않고 토스에 paymentKey 로 다시 물어서 확인 */
exports.tossWebhook = onRequest({ region: REGION, secrets: [TOSS_SECRET_KEY] }, async (req, res) => {
  try {
    const d = (req.body && req.body.data) || {}, paymentKey = d.paymentKey;
    if (!paymentKey || !/^[A-Za-z0-9\-_=]{6,200}$/.test(paymentKey)) return res.status(200).send("ignored");
    const r = await fetch("https://api.tosspayments.com/v1/payments/" + encodeURIComponent(paymentKey), { headers: { Authorization: "Basic " + Buffer.from(TOSS_SECRET_KEY.value() + ":").toString("base64") } });
    const pay = await r.json();
    if (!r.ok || !/CANCELED/.test(pay.status || "")) return res.status(200).send("ok");
    const orderRef = db.collection("orders").doc(pay.orderId);
    await db.runTransaction(async (t) => {
      const o = await t.get(orderRef); if (!o.exists) return;
      const od = o.data(); if (!od.dal || !od.uid) { t.update(orderRef, { status: pay.status }); return; }
      const canceled = (pay.cancels || []).reduce((a, c) => a + (c.cancelAmount || 0), 0);
      const target = Math.min(od.dal, Math.round(od.dal * canceled / od.amount)), delta = target - (od.refundedDal || 0);
      if (delta <= 0) return;
      const { ref, w } = await wallet(t, od.uid);
      const rf = K.refund(w, delta);
      t.set(ref, clean(w));
      t.update(orderRef, { status: pay.status, refundedDal: target });
      log(t, od.uid, { type: "refund", paid: -rf.back, cells: -rf.cut, order: pay.orderId });
    });
    return res.status(200).send("ok");
  } catch (e) {
    return res.status(500).send("error");
  }
});

/* 옛 추가 뽑기(이전 상품) 차감 — 남겨 둠 */
exports.useCredit = onCall({ region: REGION }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "로그인 필요");
  const ref = db.collection("entitlements").doc(req.auth.uid);
  return db.runTransaction(async (t) => {
    const s = await t.get(ref), n = (s.exists && s.data().credits) || 0;
    if (n < 1) throw new HttpsError("failed-precondition", "추가 뽑기 없음");
    t.update(ref, { credits: n - 1, updatedAt: FV.serverTimestamp() });
    return { credits: n - 1 };
  });
});
