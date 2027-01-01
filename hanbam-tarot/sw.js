/* sw.js — 홈 화면 앱용 기본 캐시. 등록 범위는 /hanbam-tarot/ 뿐이라
   bid-terminal 등 같은 주소의 다른 사이트에는 손대지 않아.
   - 화면(HTML)은 늘 인터넷 먼저 → 새로 올린 게 바로 보임. 끊겼을 때만 저장본.
   - 같은 폴더의 js·css·아이콘만 저장. 결제(토스)·로그인(Firebase) 같은 바깥 주소는 절대 저장 안 함.
   고친 걸 올릴 때 VER 숫자만 올리면 옛 저장본이 지워져. */
var VER = "mt-v223";
var CORE = ["m.css?v=40", "config.js?v=8", "catalog.js?v=33", "auth.js?v=10", "pay.js?v=5", "push.js?v=1", "shell.js?v=85", "decks.js?v=6", "tabs.js?v=27", "tts.js?v=1", "icon-192.png", "saju/home-ui.js?v=17", "saju/dial-ui.js?v=1", "saju/flow-ui.js?v=10", "saju/js/saju-engine.js", "saju/js/saju-extra.js", "saju/js/saju-luck.js", "saju/js/saju-menus.js", "saju/js/saju-60gapja.js", "saju/js/saju-flow.js", "saju/js/saju-products.js?v=2", "saju/js/saju-more.js", "saju/js/saju-detail.js?v=3", "saju/js/vendor/manseryeok-2.0.0.esm.js"];
/* 2026-12-27 최적화: 그림·글꼴은 한 번 받으면 기기에 저장(IMG 저장함, 판 올려도 안 지움) → 두 번째부터 바로 뜸.
   저장본을 먼저 보여 주고 뒤에서 새로 받아 바꿔 둠(그림을 같은 이름으로 바꿔 올려도 다음 방문엔 새 그림). 600장 넘으면 오래된 것부터 지움. */
var IMG = "mt-img-4";
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VER).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("mt-") === 0 && k !== VER && k !== IMG; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.indexOf("/hanbam-tarot/") !== 0) return;
  if (/success\.html|fail\.html|checkout\.html/.test(u.pathname)) return; /* 결제 화면은 저장 안 함 */
  if (/\/hanbam-tarot\/(assets|moon-life)\/.*\.(webp|png|jpe?g|svg|woff2)$/.test(u.pathname)) {
    e.respondWith(caches.open(IMG).then(function (c) {
      return c.match(e.request).then(function (hit) {
        /* 2026-12-27 버벅임: 저장본이 있어도 매번 다시 받아 다시 저장해서 폰이 바빴음 → 저장한 지 하루 지난 것만 다시 받음 */
        var age = hit ? Date.now() - Date.parse(hit.headers.get("date") || 0) : Infinity;
        if (hit && age < 864e5) return hit;
        var net = fetch(e.request).then(function (r) {
          if (r.ok && r.type === "basic") { c.put(e.request, r.clone()).then(function () { trim(c); }); }
          return r;
        });
        if (hit) { net.catch(function () {}); return hit; }
        return hit || net;
      });
    }));
    return;
  }
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).catch(function () { return caches.match(e.request); }));
    return;
  }
  if (!/\/hanbam-tarot\/(assets\/fonts\/gowun-batang\.css|m\.css|config\.js|catalog\.js|auth\.js|pay\.js|shell\.js|push\.js|tabs\.js|tts\.js|icon-192\.png|saju\/(home|flow|dial)-ui\.js|saju\/js\/(vendor\/)?[\w.-]+\.js)$/.test(u.pathname)) return; /* 2026-12-30 사주 계산 엔진 파일도 저장 */ /* 앱 파일만 저장, 메인 페이지 파일은 손대지 않음 */
  e.respondWith(caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r.ok) { var cp = r.clone(); caches.open(VER).then(function (c) { c.put(e.request, cp); }); } return r; });
    return hit || net;
  }));
});

var trimT = 0;
function trim(c) {
  var n = Date.now(); if (n - trimT < 5000) return; trimT = n;
  c.keys().then(function (ks) { if (ks.length > 600) ks.slice(0, ks.length - 500).forEach(function (k) { c.delete(k); }); });
}

/* 2026-12-30 매일 아침 7시 웹 푸시. 서버(dailyPush · dailySajuPush · pushTest)가 보낸 걸 띄우고, 누르면 그 화면으로.
   tag 가 갈래마다 달라서(hanbam-today / hanbam-saju) 두 알림이 서로 안 덮고, 같은 갈래는 새 것이 옛 것을 덮음 */
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  var base = self.registration.scope;
  var o = {
    body: d.body || "오늘 밤의 한 장이 기다리고 있어",
    icon: d.icon || base + "icon-192.png",
    badge: d.badge || base + "icon-192.png",
    tag: d.tag || "hanbam-today",
    renotify: false,
    data: { url: d.url || base }
  };
  if (d.image) o.image = d.image;
  e.waitUntil(self.registration.showNotification(d.title || "한밤타로", o));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  try { if (new URL(url).origin !== location.origin) url = self.registration.scope; } catch (_) { url = self.registration.scope; }
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (ws) {
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (w.url.indexOf(self.registration.scope) === 0 && "focus" in w) {
        return (w.navigate ? w.navigate(url).catch(function () { return w; }) : Promise.resolve(w)).then(function (x) { return (x || w).focus(); });
      }
    }
    return clients.openWindow ? clients.openWindow(url) : null;
  }));
});
