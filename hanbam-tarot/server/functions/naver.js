/* naver.js — 네이버 로그인 → Firebase 맞춤 토큰 (01-01 님 "네이버 카톡 로그인도 추가"). 아직 배포 안 함.
   네이버 로그인은 Firebase 기본 제공이 아니고 OIDC 표준 안내도 없어서, 서버가 가운데에서 바꿔 줌.
   1) naverLogin     GET ?back=<돌아갈 한밤타로 주소>  → 네이버 로그인 화면으로 보냄 (state = back 주소 + 서명)
   2) naverCallback  네이버가 ?code=&state= 로 돌려보냄 → 토큰 교환 → 내 정보(id) → uid "naver:<id>" 맞춤 토큰
                     → back 주소#fbct=<토큰> 으로 돌려보냄 (auth.js 가 읽고 바로 주소에서 지움)
   비밀 값: firebase functions:secrets:set NAVER_CLIENT_ID / NAVER_CLIENT_SECRET / NAVER_STATE_KEY(아무 긴 글자)
   ⚠ 네이버 주소·요청 형식은 배포 전에 네이버 개발자센터 '네이버 로그인 API 명세'와 한 번 더 맞춰 볼 것.
   ⚠ 맞춤 토큰을 만들려면 함수 서비스 계정에 'Service Account Token Creator' 권한이 필요 (README-login.md). */
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");

const NAVER_CLIENT_ID = defineSecret("NAVER_CLIENT_ID");
const NAVER_CLIENT_SECRET = defineSecret("NAVER_CLIENT_SECRET");
const NAVER_STATE_KEY = defineSecret("NAVER_STATE_KEY");
const REGION = "asia-northeast3";
const SITE_ORIGINS = ["https://leelees83-boop.github.io"];   /* 도메인 이사하면 https://hanbamtarot.com 추가 */
const CALLBACK = "https://" + REGION + "-modu-tarot.cloudfunctions.net/naverCallback";

function okBack(u) {
  try { const x = new URL(u); return SITE_ORIGINS.includes(x.origin) && x.pathname.startsWith("/hanbam-tarot/"); } catch (_) { return false; }
}
function sign(back, key) {
  const body = Buffer.from(JSON.stringify({ b: back, t: Date.now(), n: crypto.randomBytes(8).toString("hex") })).toString("base64url");
  return body + "." + crypto.createHmac("sha256", key).update(body).digest("base64url");
}
function unsign(state, key) {
  const [body, mac] = String(state || "").split(".");
  if (!body || !mac) return null;
  const want = crypto.createHmac("sha256", key).update(body).digest("base64url");
  if (mac.length !== want.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return null;
  const o = JSON.parse(Buffer.from(body, "base64url").toString());
  if (Date.now() - o.t > 10 * 60 * 1000 || !okBack(o.b)) return null;   /* 10분 지나면 무효 */
  return o.b;
}

exports.naverLogin = onRequest({ region: REGION, secrets: [NAVER_CLIENT_ID, NAVER_STATE_KEY] }, (req, res) => {
  const back = String(req.query.back || "");
  if (!okBack(back)) { res.status(400).send("bad back"); return; }
  const q = new URLSearchParams({ response_type: "code", client_id: NAVER_CLIENT_ID.value(), redirect_uri: CALLBACK, state: sign(back, NAVER_STATE_KEY.value()) });
  res.redirect(302, "https://nid.naver.com/oauth2.0/authorize?" + q);
});

exports.naverCallback = onRequest({ region: REGION, secrets: [NAVER_CLIENT_ID, NAVER_CLIENT_SECRET, NAVER_STATE_KEY] }, async (req, res) => {
  const back = unsign(req.query.state, NAVER_STATE_KEY.value());
  if (!back) { res.status(400).send("로그인 시간이 지났어. 다시 해 줘."); return; }
  if (!req.query.code) { res.redirect(302, back); return; }   /* 사용자가 취소 */
  try {
    const tq = new URLSearchParams({ grant_type: "authorization_code", client_id: NAVER_CLIENT_ID.value(), client_secret: NAVER_CLIENT_SECRET.value(), code: String(req.query.code), state: String(req.query.state) });
    const tk = await (await fetch("https://nid.naver.com/oauth2.0/token?" + tq)).json();
    if (!tk.access_token) throw new Error("token");
    const me = await (await fetch("https://openapi.naver.com/v1/nid/me", { headers: { Authorization: "Bearer " + tk.access_token } })).json();
    const id = me && me.response && me.response.id;
    if (!id) throw new Error("profile");
    const uid = "naver:" + id;
    const name = (me.response.nickname || me.response.name || "").slice(0, 40);
    try { await admin.auth().getUser(uid); } catch (_) { await admin.auth().createUser({ uid, displayName: name || undefined }); }
    const token = await admin.auth().createCustomToken(uid, { provider: "naver" });
    res.redirect(302, back + "#fbct=" + token);
  } catch (e) {
    res.redirect(302, back);
  }
});
