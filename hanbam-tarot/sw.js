/* sw.js — 홈 화면 앱용 기본 캐시. 등록 범위는 /hanbam-tarot/ 뿐이라
   bid-terminal 등 같은 주소의 다른 사이트에는 손대지 않아.
   - 화면(HTML)은 늘 인터넷 먼저 → 새로 올린 게 바로 보임. 끊겼을 때만 저장본.
   - 같은 폴더의 js·css·아이콘만 저장. 결제(토스)·로그인(Firebase) 같은 바깥 주소는 절대 저장 안 함.
   고친 걸 올릴 때 VER 숫자만 올리면 옛 저장본이 지워져. */
var VER = "mt-v45";
var CORE = ["m.css?v=5", "config.js?v=5", "catalog.js?v=18", "auth.js?v=8", "pay.js?v=5", "shell.js?v=30", "tabs.js?v=4", "icon-192.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VER).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("mt-") === 0 && k !== VER; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.indexOf("/hanbam-tarot/") !== 0) return;
  if (/success\.html|fail\.html|checkout\.html/.test(u.pathname)) return; /* 결제 화면은 저장 안 함 */
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).catch(function () { return caches.match(e.request); }));
    return;
  }
  if (!/\/hanbam-tarot\/(m\.css|config\.js|catalog\.js|auth\.js|pay\.js|shell\.js|tabs\.js|icon-192\.png)$/.test(u.pathname)) return; /* 앱 파일만 저장, 메인 페이지 파일은 손대지 않음 */
  e.respondWith(caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r.ok) { var cp = r.clone(); caches.open(VER).then(function (c) { c.put(e.request, cp); }); } return r; });
    return hit || net;
  }));
});
