/* index.js — 결제 승인 서버 (초안, 배포 안 함).
   배포 순서: server/README.md. 비밀 키는 코드에 쓰지 말고 `firebase functions:secrets:set TOSS_SECRET_KEY`.
   하는 일:
   1) 로그인 토큰 확인 → 누가 샀는지
   2) 상품표(catalog.js, 서버 사본)에서 가격을 다시 찾아 화면이 보낸 금액과 대조
   3) 토스 승인 API(POST /v1/payments/confirm) 호출 — 여기서 실제 결제가 확정됨
   4) orders/{orderId} 기록 + entitlements/{uid} 에 이용권 추가 (같은 주문 두 번 처리 안 함)
   5) useCredit: 추가 뽑기 1회 차감 (화면이 아니라 서버가 셈) */
const { onRequest, onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const CATALOG = require("./catalog.js"); // ../../m/catalog.js 를 배포 전에 복사
admin.initializeApp();
const db = admin.firestore();
const TOSS_SECRET_KEY = defineSecret("TOSS_SECRET_KEY");
const ALLOW_ORIGIN = "https://leelees83-boop.github.io";

exports.confirmPayment = onRequest({ region: "asia-northeast3", secrets: [TOSS_SECRET_KEY] }, async (req, res) => {
  res.set("Access-Control-Allow-Origin", ALLOW_ORIGIN);
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") return res.status(405).json({ message: "POST only" });
  try {
    const token = (req.get("Authorization") || "").replace(/^Bearer /, "");
    const user = await admin.auth().verifyIdToken(token);
    const { paymentKey, orderId, amount, itemId } = req.body || {};
    const item = CATALOG.get(itemId);
    if (!item || !paymentKey || !/^[A-Za-z0-9\-_=]{6,64}$/.test(orderId || "")) return res.status(400).json({ message: "잘못된 요청" });
    if (Number(amount) !== item.price) return res.status(400).json({ message: "금액 불일치" });

    const orderRef = db.collection("orders").doc(orderId);
    const prev = await orderRef.get();
    if (prev.exists && prev.data().status === "DONE") return res.json({ ok: true, again: true });

    const r = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(TOSS_SECRET_KEY.value() + ":").toString("base64"),
        "Content-Type": "application/json",
        "Idempotency-Key": orderId
      },
      body: JSON.stringify({ paymentKey, orderId, amount: item.price })
    });
    const pay = await r.json();
    if (!r.ok || pay.status !== "DONE") {
      await orderRef.set({ uid: user.uid, itemId, amount: item.price, status: "FAILED", toss: { code: pay.code || null, message: pay.message || null }, at: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      return res.status(400).json({ message: pay.message || "승인 실패", code: pay.code });
    }

    const entRef = db.collection("entitlements").doc(user.uid);
    await db.runTransaction(async (t) => {
      const o = await t.get(orderRef);
      if (o.exists && o.data().status === "DONE") return;
      const g = item.grant || {};
      const up = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
      if (g.credits) up.credits = admin.firestore.FieldValue.increment(g.credits);
      ["decks", "frames", "backs"].forEach((f) => { if (g[f] && g[f].length) up[f] = admin.firestore.FieldValue.arrayUnion(...g[f]); });
      t.set(entRef, up, { merge: true });
      t.set(orderRef, { uid: user.uid, itemId, amount: item.price, status: "DONE", paymentKey, method: pay.method || null, approvedAt: pay.approvedAt || null, at: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    });
    return res.json({ ok: true });
  } catch (e) {
    return res.status(401).json({ message: "로그인 확인 실패 또는 서버 오류" });
  }
});

/* 추가 뽑기 1회 쓰기 — 무료 2번을 다 쓴 뒤 화면이 호출 */
exports.useCredit = onCall({ region: "asia-northeast3" }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "로그인 필요");
  const ref = db.collection("entitlements").doc(req.auth.uid);
  return db.runTransaction(async (t) => {
    const s = await t.get(ref);
    const n = (s.exists && s.data().credits) || 0;
    if (n < 1) throw new HttpsError("failed-precondition", "추가 뽑기 없음");
    t.update(ref, { credits: n - 1, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    return { credits: n - 1 };
  });
});
