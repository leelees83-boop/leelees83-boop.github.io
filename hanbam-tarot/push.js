/* push.js — 매일 아침 7시 웹 푸시 (2026-12-30 님 지시서). 휴대폰 전용, 두 갈래가 서로 따로:
     today = 「매일 아침 7시 · 오늘의 한 장」  → 서버 dailyPush,      tag hanbam-today
     saju  = 「한밤사주 아침 알림」            → 서버 dailySajuPush,  tag hanbam-saju (이번엔 자리만, SAJU_READY 로 잠금)
   config.js 의 push.vapidPublicKey · push.pushApi 가 둘 다 있어야 켜져. 하나라도 비면 「준비 중」.
   비밀 키(VAPID_PRIVATE_KEY)는 여기 없음 — 서버 Firebase 시크릿에만. 외부 요청은 config 의 pushApi 하나뿐(값이 빌 땐 0건). */
(function () {
  var CFG = (window.MT_CONFIG && window.MT_CONFIG.push) || {};
  var SAJU_READY = false;              /* 한밤사주 알림 문구·서버가 준비되면 true */
  var KINDS = [
    { k: "today", label: "매일 아침 7시 · 오늘의 한 장", ready: true },
    { k: "saju", label: "한밤사주 아침 알림", ready: SAJU_READY }
  ];
  var busy = {};
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mobile() { return /Android|iPhone/i.test(navigator.userAgent || ""); }
  function supported() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function configured() { return !!(CFG.vapidPublicKey && CFG.pushApi); }
  function isOn(k) { return lsGet("mtPush." + k, "off") === "on"; }
  function testUrl() { return CFG.testApi || String(CFG.pushApi || "").replace(/pushApi\/?$/, "pushTest"); }
  function key(b64) {
    var p = "=".repeat((4 - b64.length % 4) % 4), s = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  function token() { return window.MTAuth && MTAuth.idToken ? MTAuth.idToken().catch(function () { return null; }) : Promise.resolve(null); }
  function post(url, body) {
    return token().then(function (t) {
      var h = { "Content-Type": "application/json" }; if (t) h.Authorization = "Bearer " + t;
      return fetch(url, { method: "POST", headers: h, body: JSON.stringify(body) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.message || "서버 오류"); return j; }); });
  }
  function reg() { return navigator.serviceWorker.ready; }

  function turnOn(k) {
    var created = false;
    return Notification.requestPermission().then(function (p) {
      if (p !== "granted") throw Object.assign(new Error(p === "denied" ? "알림이 막혀 있어. 휴대폰 설정에서 이 사이트 알림을 허락해 줘" : "알림을 허락해야 받을 수 있어"), { soft: true });
      return reg();
    }).then(function (r) {
      return r.pushManager.getSubscription().then(function (s) {
        if (s) return s;
        created = true;
        return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(CFG.vapidPublicKey) });
      });
    }).then(function (s) {
      return post(CFG.pushApi, { action: "subscribe", subscription: s.toJSON(), kind: k, tzOffset: new Date().getTimezoneOffset(), rev: lsGet("mtRev", "0") === "1" })
        .catch(function (e) { if (created) return s.unsubscribe().then(function () { throw e; }, function () { throw e; }); throw e; });
    }).then(function () { lsSet("mtPush." + k, "on"); });
  }
  function turnOff(k) {
    return reg().then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) {
      lsSet("mtPush." + k, "off");
      if (!s) return;
      var other = KINDS.some(function (x) { return x.k !== k && isOn(x.k); });
      return post(CFG.pushApi, { action: "unsubscribe", endpoint: s.endpoint, kind: k }).catch(function () {}).then(function () {
        if (!other) return s.unsubscribe();   /* 다른 갈래가 켜져 있으면 기기 구독은 남겨 둠 */
      });
    });
  }

  window.HBPush = {
    card: function () {
      var head = '<div class="card push"><div class="row"><span>매일 아침 알림</span><small>' + (configured() && mobile() && supported() ? "아침 7시 (한국 시간)" : "") + '</small></div>';
      var note = '<p class="note" style="margin:6px 0 0">휴대폰에서만 받을 수 있어. 아이폰은 홈 화면에 추가한 뒤에만 받을 수 있어.</p>';
      if (!mobile()) return head + '<div class="row"><span>알림 받기</span><small>휴대폰에서만 받을 수 있어</small></div></div>';
      if (!supported()) return head + '<div class="row"><span>알림 받기</span><small>이 브라우저는 알림을 못 받아</small></div>' + note + '</div>';
      var perm = Notification.permission;
      return head + KINDS.map(function (x) {
        var lock = !configured() || !x.ready, on = !lock && isOn(x.k);
        return '<div class="switch"><span>' + esc(x.label) + '</span>' + (lock ? '<small class="soon-t">준비 중</small>' :
          '<div class="seg" data-push="' + x.k + '"><button data-v="on" class="' + (on ? "on" : "") + '"' + (busy[x.k] ? " disabled" : "") + '>켜기</button><button data-v="off" class="' + (on ? "" : "on") + '"' + (busy[x.k] ? " disabled" : "") + '>끄기</button></div>') + '</div>';
      }).join("") +
        (perm === "denied" ? '<p class="note" style="margin:6px 0 0">알림이 막혀 있어. 휴대폰 설정 &gt; 사이트 알림에서 허락해야 받을 수 있어.</p>' : "") +
        (configured() && isOn("today") ? '<div class="row" style="justify-content:flex-end"><button class="pill" type="button" data-act="pushtest">시험 알림 보내기</button></div>' : "") +
        note + '</div>';
    },
    /* shell.js 클릭에서 먼저 불림. 처리했으면 true */
    handle: function (t, toast, render) {
      var seg = t.closest && t.closest(".seg[data-push]");
      if (seg && t.dataset.v) {
        var k = seg.dataset.push, want = t.dataset.v === "on";
        if (busy[k] || want === isOn(k)) return true;
        busy[k] = true; render();
        (want ? turnOn(k) : turnOff(k)).then(function () { toast(want ? "아침 7시에 알림이 올 거야" : "알림을 껐어"); }, function (e) { toast(e.soft ? e.message : "지금은 알림을 켤 수 없어. 잠시 뒤에 다시 해 줘"); })
          .then(function () { busy[k] = false; render(); });
        return true;
      }
      if (t.dataset.act === "pushtest") {
        t.disabled = true;
        reg().then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) {
          if (!s) throw new Error("no sub");
          return post(testUrl(), { endpoint: s.endpoint });
        }).then(function () { toast("시험 알림을 보냈어. 잠금화면을 봐 줘"); }, function () { toast("시험 알림을 못 보냈어"); }).then(function () { t.disabled = false; });
        return true;
      }
      return false;
    }
  };
})();
