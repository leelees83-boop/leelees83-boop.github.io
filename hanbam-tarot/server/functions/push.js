/* push.js — 한밤타로 매일 아침 7시 웹 푸시 서버 (2026-12-30 님 지시서). 아직 배포 안 함.
   함수 4개 (서울 asia-northeast3)
   1) pushApi        구독 저장·해제: POST {action:"subscribe"|"unsubscribe", ...}. 휴대폰(Android·iPhone)이 아니면 저장 거절
   2) dailyPush      매일 07:00 (Asia/Seoul) 「오늘의 한 장」: pushSubs.today == true 인 구독에 발송, tag hanbam-today
   3) dailySajuPush  매일 07:00 「한밤사주」: 같은 구조, tag hanbam-saju. 문구가 아직 없어서 SAJU_READY=false 면 아무것도 안 보냄 (TODO)
   4) pushTest       본인에게만 시험 발송: 로그인했으면 내 uid 의 구독, 아니면 그 기기가 가진 endpoint 하나. 1분에 1번

   Firestore: pushSubs/{sha1(endpoint)} = { endpoint, keys:{p256dh,auth}, uid, tzOffset, rev, today, saju, active, updatedAt, lastToday, lastSaju, lastTest }
              규칙은 read/write 모두 false (서버만)
   비밀 키: `firebase functions:secrets:set VAPID_PRIVATE_KEY` 로만. 코드·config.js·채팅에 쓰지 않음.
   공개 키: 화면 config.js 의 push.vapidPublicKey 하나만 채우면 됨 (sync.js 가 config.js 를 여기로 복사해서 읽음). */
const { onRequest } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const webpush = require("web-push");

const VAPID_PRIVATE_KEY = defineSecret("VAPID_PRIVATE_KEY");
/* ⚠ 배포 전에 님 연락용 메일로 바꿔 줘 (푸시 서비스가 문제 있을 때 연락하는 주소. 화면엔 안 나옴) */
const VAPID_SUBJECT = "mailto:CHANGE_ME@example.com";
const REGION = "asia-northeast3";
const ALLOW_ORIGIN = "https://leelees83-boop.github.io";
const SITE = "https://leelees83-boop.github.io/hanbam-tarot/";
const SAJU_READY = false;   /* TODO: 한밤사주 아침 문구가 정해지면 true + sajuPayload() 채우기 */
/* 브라우저 푸시 서비스 주소만 받음 (아무 주소로나 서버가 요청 보내지 않게) */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.samsunginternet\.com$/];

function loadWindowFile(f) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, f), "utf8"), ctx, { filename: f });
  return ctx.window;
}
let _site = null;
function site() {
  if (_site) return _site;
  const cfg = loadWindowFile("config.js").MT_CONFIG || {};
  const content = loadWindowFile("content.js").SITE || {};
  _site = { vapidPublic: (cfg.push && cfg.push.vapidPublicKey) || "", cards: content.cards || [] };
  return _site;
}
function vapidReady() {
  const pub = site().vapidPublic, priv = VAPID_PRIVATE_KEY.value();
  if (!pub || !priv) return false;
  webpush.setVapidDetails(VAPID_SUBJECT, pub, priv);
  return true;
}

const db = () => admin.firestore();
const subs = () => db().collection("pushSubs");
const idOf = (endpoint) => crypto.createHash("sha1").update(endpoint).digest("hex");
function kstDate(ms) { return new Date((ms || Date.now()) + 9 * 3600e3).toISOString().slice(0, 10); }

function cors(req, res) {
  res.set("Access-Control-Allow-Origin", ALLOW_ORIGIN);
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Vary", "Origin");
  if (req.method === "OPTIONS") { res.status(204).send(""); return true; }
  if (req.method !== "POST") { res.status(405).json({ ok: false, message: "POST only" }); return true; }
  const o = req.get("Origin");
  if (o && o !== ALLOW_ORIGIN) { res.status(403).json({ ok: false, message: "허용되지 않은 곳" }); return true; }
  return false;
}
async function uidOf(req) {   /* 로그인은 선택. 토큰이 있으면 uid, 없거나 틀리면 null */
  const t = (req.get("Authorization") || "").replace(/^Bearer /, "");
  if (!t) return null;
  try { return (await admin.auth().verifyIdToken(t)).uid; } catch (_) { return null; }
}
function isPhone(req) { return /Android|iPhone/i.test(req.get("User-Agent") || ""); }
function goodEndpoint(e) {
  if (typeof e !== "string" || e.length > 1024) return false;
  try { const u = new URL(e); return u.protocol === "https:" && PUSH_HOSTS.some((r) => r.test(u.hostname)); } catch (_) { return false; }
}
const b64u = (s, min, max) => typeof s === "string" && /^[A-Za-z0-9_-]+=*$/.test(s) && s.length >= min && s.length <= max;

/* 같은 날·같은 구독 = 같은 카드. 다음 날이면 다른 시드 */
function pickCard(date, id, allowRev) {
  const h = crypto.createHash("sha256").update(date + "|" + id).digest();
  return { c: h.readUInt32BE(0) % 78, r: !!allowRev && (h[4] % 10) < 3 };
}
function firstSentence(s) { const m = String(s || "").match(/^.*?[.!?。]/); return (m ? m[0] : String(s || "")).trim(); }
function todayPayload(date, id, sub) {
  const p = pickCard(date, id, sub.rev), card = site().cards[p.c] || { n: "카드 " + p.c, d: "", dr: "" };
  const line = String(p.r ? card.dr : card.d).trim().slice(0, 90) || firstSentence("오늘 밤의 한 장이 기다리고 있어.");
  return {
    title: "오늘의 한 장 ✦",
    body: card.n + (p.r ? " (거꾸로)" : "") + " · " + line,
    icon: SITE + "icon-192.png",
    badge: SITE + "icon-192.png",
    image: SITE + "assets/packs/dalbit/" + p.c + ".webp",   /* 기본 덱 「황금 달밤」 */
    tag: "hanbam-today",
    url: SITE + "?today=1&c=" + p.c + "&r=" + (p.r ? 1 : 0)
  };
}
function sajuPayload() {   /* TODO: 한밤사주 풀이 요약 한 줄. 출생 정보는 서버에 저장하지 않으므로, 넣는 방식부터 정해야 함 */
  return { title: "한밤사주 ✦", body: "", icon: SITE + "icon-192.png", badge: SITE + "icon-192.png", tag: "hanbam-saju", url: SITE + "saju/" };
}

async function send(doc, payload, topic) {
  const s = doc.data();
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: 6 * 3600, urgency: "normal", topic });
    return "sent";
  } catch (e) {
    const code = e && e.statusCode;
    if (code === 404 || code === 410) { await doc.ref.set({ active: false, updatedAt: Date.now() }, { merge: true }); return "gone"; }
    console.warn("push fail", code || "", (e && e.body) || (e && e.message) || "");   /* 429·5xx 등은 기록만 */
    return "fail";
  }
}

/* ── 1) 구독 저장·해제 ── */
exports.pushApi = onRequest({ region: REGION }, async (req, res) => {
  if (cors(req, res)) return;
  try {
    const b = req.body || {}, act = b.action, kind = b.kind;
    if (kind !== "today" && kind !== "saju") return res.status(400).json({ ok: false, message: "kind" });
    if (act === "subscribe") {
      if (!isPhone(req)) return res.status(403).json({ ok: false, message: "휴대폰에서만 받을 수 있어" });
      const s = b.subscription || {}, k = s.keys || {};
      if (!goodEndpoint(s.endpoint) || !b64u(k.p256dh, 80, 100) || !b64u(k.auth, 16, 32)) return res.status(400).json({ ok: false, message: "구독 정보가 이상해" });
      const tz = Number.isFinite(+b.tzOffset) && Math.abs(+b.tzOffset) <= 840 ? Math.round(+b.tzOffset) : null;
      const uid = await uidOf(req);
      const row = { endpoint: s.endpoint, keys: { p256dh: k.p256dh, auth: k.auth }, tzOffset: tz, rev: b.rev === true, active: true, updatedAt: Date.now() };
      row[kind] = true;
      if (uid) row.uid = uid;
      await subs().doc(idOf(s.endpoint)).set(row, { merge: true });
      return res.json({ ok: true });
    }
    if (act === "unsubscribe") {
      if (!goodEndpoint(b.endpoint)) return res.status(400).json({ ok: false, message: "endpoint" });
      const ref = subs().doc(idOf(b.endpoint)), snap = await ref.get();
      if (snap.exists) await ref.set({ [kind]: false, updatedAt: Date.now() }, { merge: true });
      return res.json({ ok: true });
    }
    return res.status(400).json({ ok: false, message: "action" });
  } catch (e) {
    console.error("pushApi", e && e.message);
    return res.status(500).json({ ok: false, message: "서버 오류" });
  }
});

/* ── 2) 매일 07:00 오늘의 한 장 ── */
exports.dailyPush = onSchedule({ schedule: "0 7 * * *", timeZone: "Asia/Seoul", region: REGION, secrets: [VAPID_PRIVATE_KEY], timeoutSeconds: 540 }, async () => {
  if (!vapidReady()) { console.warn("dailyPush: VAPID 키 없음 — 건너뜀"); return; }
  const date = kstDate(), snap = await subs().where("today", "==", true).where("active", "==", true).get();
  let n = { sent: 0, gone: 0, fail: 0, skip: 0 };
  for (const doc of snap.docs) {
    if (doc.data().lastToday === date) { n.skip++; continue; }   /* 같은 날 두 번 안 보냄 */
    const r = await send(doc, todayPayload(date, doc.id, doc.data()), "hanbam-today");
    n[r]++;
    if (r === "sent") await doc.ref.set({ lastToday: date }, { merge: true });
  }
  console.log("dailyPush", date, JSON.stringify(n));
});

/* ── 3) 매일 07:00 한밤사주 (자리만) ── */
exports.dailySajuPush = onSchedule({ schedule: "0 7 * * *", timeZone: "Asia/Seoul", region: REGION, secrets: [VAPID_PRIVATE_KEY], timeoutSeconds: 540 }, async () => {
  if (!SAJU_READY) { console.log("dailySajuPush: 아직 준비 중 — 보내지 않음"); return; }
  if (!vapidReady()) { console.warn("dailySajuPush: VAPID 키 없음 — 건너뜀"); return; }
  const date = kstDate(), snap = await subs().where("saju", "==", true).where("active", "==", true).get();
  for (const doc of snap.docs) {
    if (doc.data().lastSaju === date) continue;
    const r = await send(doc, sajuPayload(date, doc.id, doc.data()), "hanbam-saju");
    if (r === "sent") await doc.ref.set({ lastSaju: date }, { merge: true });
  }
});

/* ── 4) 본인에게만 시험 발송 ── */
exports.pushTest = onRequest({ region: REGION, secrets: [VAPID_PRIVATE_KEY] }, async (req, res) => {
  if (cors(req, res)) return;
  try {
    if (!vapidReady()) return res.status(503).json({ ok: false, message: "VAPID 키 없음" });
    const uid = await uidOf(req), b = req.body || {};
    let docs = [];
    if (goodEndpoint(b.endpoint)) {
      const d = await subs().doc(idOf(b.endpoint)).get();
      if (d.exists && d.data().active) docs = [d];
    } else if (uid) {
      docs = (await subs().where("uid", "==", uid).where("active", "==", true).limit(5).get()).docs;
    }
    if (!docs.length) return res.status(404).json({ ok: false, message: "구독이 없어" });
    const date = kstDate(), now = Date.now();
    let sent = 0;
    for (const d of docs) {
      if (now - (d.data().lastTest || 0) < 60e3) continue;   /* 1분에 1번 */
      await d.ref.set({ lastTest: now }, { merge: true });
      if ((await send(d, todayPayload(date, d.id, d.data()), "hanbam-today")) === "sent") sent++;
    }
    return res.json({ ok: sent > 0, sent, message: sent ? "" : "잠시 뒤에 다시" });
  } catch (e) {
    console.error("pushTest", e && e.message);
    return res.status(500).json({ ok: false, message: "서버 오류" });
  }
});

exports._test = { pickCard, todayPayload, goodEndpoint, kstDate };
