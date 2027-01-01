/* auth.js — 로그인 층 + 이용권(엔타이틀먼트) 읽기.
   - Firebase 설정이 있으면: 구글 로그인(Firebase Auth), 기록은 Firestore users/{uid}/readings 로 이전,
     이용권은 entitlements/{uid} 를 읽기만 함(쓰기는 서버만 — firestore.rules).
   - 설정이 비어 있으면: '시험 로그인' — 이 기기 localStorage 에만 가짜 계정을 만들어 흐름을 시험.
   기록 원본은 store.js(motd.tarot.readings.v1). 로그인해도 기기 기록은 지우지 않아(되돌리기 쉽게). */
(function () {
  "use strict";
  var CFG = window.MT_CONFIG || {};
  var FB_VER = "10.12.2";
  var K_TEST_USER = "mt.test.user.v1";
  var listeners = [];
  var state = { user: null, live: false, fb: null };

  function authMsg(e) {
    var c = (e && e.code) || "";
    if (/operation-not-allowed/.test(c)) return "이 로그인 방법이 Firebase에서 아직 안 켜졌어.";
    if (/unauthorized-domain/.test(c)) return "이 주소가 Firebase 승인된 도메인에 아직 없어.";
    if (/popup-closed/.test(c)) return "로그인 창을 닫았어.";
    if (/network/.test(c)) return "인터넷 연결을 확인해 줘.";
    return "로그인 실패" + (c ? " (" + c + ")" : "");
  }
  function hasFirebase() { var f = CFG.firebase || {}; return !!(f.apiKey && f.projectId && f.appId); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function emit() { listeners.forEach(function (cb) { try { cb(state.user); } catch (e) {} }); }
  function loadScript(src) {
    return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }

  var FB_BASE = "https://www.gstatic.com/firebasejs/" + FB_VER + "/";
  /* 저장소(Firestore)는 쓸 때만 받음 */
  function dbReady() {
    if (state.fb && state.fb.db) return Promise.resolve(state.fb.db);
    if (!state.dbP) state.dbP = loadScript(FB_BASE + "firebase-firestore-compat.js").then(function () { state.fb.db = firebase.firestore(); return state.fb.db; });
    return state.dbP;
  }
  var ready = (function () {
    if (!hasFirebase()) {
      state.user = lsGet(K_TEST_USER, null);
      return Promise.resolve();
    }
    state.live = true;
    /* 2026-12-27 버벅임 원인: 페이지마다 구글 로그인 프로그램 약 512KB(앱 31KB + 로그인 140KB + 저장소 341KB)를
       화면을 그리는 동시에 받아 실행해서, 폰에서 메뉴를 넘길 때 화면이 멈칫했음.
       → 화면을 다 그린 뒤 한가할 때 받기(결제 화면은 바로), 저장소(341KB)는 로그인한 사람일 때만 받기. */
    var pay = /checkout|success|fail/.test(location.pathname);
    var idle = pay ? Promise.resolve() : new Promise(function (ok) {
      var go = function () { if (window.requestIdleCallback) requestIdleCallback(function () { ok(); }, { timeout: 1200 }); else setTimeout(ok, 300); };
      if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
    });
    return idle.then(function () { return loadScript(FB_BASE + "firebase-app-compat.js"); })
      .then(function () { return loadScript(FB_BASE + "firebase-auth-compat.js"); })
      .then(function () {
        var app = firebase.initializeApp(CFG.firebase);
        state.fb = { auth: firebase.auth(), db: null };
        state.fb.auth.getRedirectResult().catch(function (e) { state.authError = authMsg(e); });
        /* 01-01 네이버: 서버(naverCallback)가 #fbct=맞춤토큰 을 붙여 돌려보내면 그걸로 로그인하고 주소에서 바로 지움 */
        var mt = location.hash.match(/[#&]fbct=([A-Za-z0-9._-]+)/);
        if (mt) { try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {} state.fb.auth.signInWithCustomToken(mt[1]).catch(function (e) { state.authError = authMsg(e); }); }
        return new Promise(function (done) {
          var first = true;
          state.fb.auth.onAuthStateChanged(function (u) {
            var md = u && u.metadata, isNew = !!(md && md.creationTime && md.lastSignInTime && Math.abs(Date.parse(md.lastSignInTime) - Date.parse(md.creationTime)) < 60000); /* 방금 만든 계정 = 새로 가입 (초대 보상용) */
            var pv = u ? (/^naver:/.test(u.uid) ? "naver" : /kakao/.test(((u.providerData || [])[0] || {}).providerId || "") ? "kakao" : "google") : "";
            state.user = u ? { uid: u.uid, name: u.displayName || "", email: u.email || "", provider: pv, test: false, isNew: isNew } : null;
            if (u) migrate(state.user);
            if (first) { first = false; done(); }
            emit();
          });
        });
      });
  })();

  /* 기기 기록 → 계정으로 올리기. 로그인할 때·앱 열 때마다 아직 안 올린 것만 올림 (같은 id 라 여러 번 돌아도 안전) */
  function migrate(user) {
    var flag = "mt.migrated." + user.uid, doneK = "mt.synced." + user.uid;
    var rs = (window.TarotStore && TarotStore.all()) || [];
    if (!state.live) {
      var r0 = { at: Date.now(), count: rs.length, test: true };
      lsSet(flag, r0); return Promise.resolve(r0);
    }
    var done = lsGet(doneK, []), set = {};
    done.forEach(function (id) { set[id] = 1; });
    var todo = rs.filter(function (x) { return !set[String(x.id)]; });
    return dbReady().then(function (db) { return migrateDb(user, db, flag, doneK, todo, done); }).catch(function () { return null; });
  }
  function migrateDb(user, db, flag, doneK, todo, done) {
    var uref = db.collection("users").doc(user.uid);
    var first = lsGet(flag, null) ? Promise.resolve() :
      uref.set({ name: user.name || "", createdAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).catch(function () {});
    var chunks = [];
    for (var i = 0; i < todo.length; i += 400) chunks.push(todo.slice(i, i + 400));
    return chunks.reduce(function (p, part) {
      return p.then(function () {
        var b = db.batch();
        part.forEach(function (x) {
          b.set(uref.collection("readings").doc(String(x.id)),
            { date: x.date, topic: x.topic, card: x.card | 0, rev: !!x.rev, ts: x.ts, from: "device" });
        });
        return b.commit().then(function () { part.forEach(function (x) { done.push(String(x.id)); }); lsSet(doneK, done); });
      });
    }, first).then(function () {
      var r = { at: Date.now(), count: done.length };
      lsSet(flag, r); emit(); return r;
    }).catch(function (e) { state.syncError = (e && e.code) || "error"; emit(); return null; });
  }

  /* 계정에 저장된 기록 수 (다른 기기에서 뽑은 것 포함) */
  function cloudCount() {
    if (!state.live || !state.user) return Promise.resolve(null);
    return dbReady().then(function (db) { return db.collection("users").doc(state.user.uid).collection("readings").get(); })
      .then(function (s) { return s.size; }).catch(function () { return null; });
  }

  var A = window.MTAuth = {
    ready: ready,
    isLive: function () { return state.live; },
    user: function () { return state.user; },
    onChange: function (cb) { listeners.push(cb); },
    providers: function () { return CFG.providers || { google: true }; },
    signInGoogle: function () {
      if (!state.live) return Promise.reject(new Error("Firebase 설정 전이라 구글 로그인은 아직 안 돼. 시험 로그인을 써 봐."));
      if (!state.fb) return ready.then(function () { return A.signInGoogle(); });
      var p = new firebase.auth.GoogleAuthProvider();
      p.setCustomParameters({ prompt: "select_account" });
      return state.fb.auth.signInWithPopup(p).catch(function (e) {
        /* 홈 화면 앱·인앱 브라우저처럼 팝업이 막히는 곳은 화면 전환 방식으로 */
        if (e && /popup-blocked|operation-not-supported|cancelled-popup/.test(e.code || "")) return state.fb.auth.signInWithRedirect(p);
        throw new Error(authMsg(e));
      });
    },
    /* 01-01 카카오: Firebase OpenID Connect (콘솔에 oidc.kakao 제공업체를 만들고 config providers.kakao=true 일 때만) */
    signInKakao: function () {
      var p0 = CFG.providers || {};
      if (!state.live || !p0.kakao) return Promise.reject(new Error("카카오 로그인은 아직 준비 중이야."));
      if (!state.fb) return ready.then(function () { return A.signInKakao(); });
      var p = new firebase.auth.OAuthProvider(CFG.kakaoProviderId || "oidc.kakao");
      p.addScope("openid");
      return state.fb.auth.signInWithPopup(p).catch(function (e) {
        if (e && /popup-blocked|operation-not-supported|cancelled-popup/.test(e.code || "")) return state.fb.auth.signInWithRedirect(p);
        throw new Error(authMsg(e));
      });
    },
    /* 01-01 네이버: 서버 naverLogin 으로 보냈다가 #fbct= 로 돌아옴 (config naverLogin 주소 + providers.naver=true 일 때만) */
    signInNaver: function () {
      var p0 = CFG.providers || {};
      if (!state.live || !p0.naver || !CFG.naverLogin) return Promise.reject(new Error("네이버 로그인은 아직 준비 중이야."));
      location.href = CFG.naverLogin + "?back=" + encodeURIComponent(location.origin + location.pathname + location.search);
      return new Promise(function () {});
    },
    canKakao: function () { var p0 = CFG.providers || {}; return !!(state.live && p0.kakao); },
    canNaver: function () { var p0 = CFG.providers || {}; return !!(state.live && p0.naver && CFG.naverLogin); },
    signInTest: function (name) {
      if (state.live) return Promise.reject(new Error("실제 로그인이 켜져 있어서 시험 로그인은 꺼져 있어."));
      var u = { uid: "test-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: name || "시험 사용자", email: "", provider: "test", test: true, isNew: true };
      lsSet(K_TEST_USER, u); state.user = u; migrate(u); emit(); return Promise.resolve(u);
    },
    signOut: function () {
      if (state.live) return ready.then(function () { return state.fb.auth.signOut(); });
      try { localStorage.removeItem(K_TEST_USER); } catch (e) {}
      state.user = null; emit(); return Promise.resolve();
    },
    idToken: function () { return state.live && state.fb && state.fb.auth.currentUser ? state.fb.auth.currentUser.getIdToken() : Promise.resolve(null); },
    migration: function () { return state.user ? lsGet("mt.migrated." + state.user.uid, null) : null; },
    syncError: function () { return state.syncError || null; },
    cloudCount: cloudCount,
    sync: function () { return state.user ? migrate(state.user) : Promise.resolve(null); },

    /* 로그인 전 맛보기: 기기에 기록이 guestTrial 장 이상이면 로그인 필요 (라이브 홈에는 아직 안 붙임) */
    guestTrialLeft: function () {
      if (state.user) return Infinity;
      var n = ((window.TarotStore && TarotStore.all()) || []).length;
      return Math.max(0, (CFG.guestTrial || 1) - n);
    },

    /* 이용권: { credits, decks[], frames[], backs[] } */
    entitlements: function () {
      var empty = { credits: 0, decks: [], frames: [], backs: [] };
      if (!state.user) return Promise.resolve(empty);
      var t = lsGet("mt.ent.test." + state.user.uid, empty);
      if (!state.live) return Promise.resolve(t);
      return dbReady().then(function (db) { return db.collection("entitlements").doc(state.user.uid).get(); })
        .then(function (d) { return d.exists ? d.data() : {}; }, function () { return {}; })
        .then(function (v) {
          /* 승인 서버가 생기기 전 토스 테스트 결제분은 이 기기 '시험' 이용권으로 더해서 보여 줌 */
          var u = function (a, b) { var o = (a || []).slice(); (b || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; };
          return { credits: (v.credits || 0) + (t.credits || 0), dal: (v.dal || 0) + (t.dal || 0), decks: u(v.decks, t.decks), frames: u(v.frames, t.frames), backs: u(v.backs, t.backs) };
        });
    },
    /* 시험 모드 전용: 승인 서버 없이 이 기기에만 이용권을 붙임 (실서비스에서는 호출 안 됨) */
    grantTest: function (item, orderId) {
      var C2 = window.MT_CONFIG || {};
      if (!state.user || C2.confirmUrl || (C2.toss || {}).mode === "live") return Promise.reject(new Error("시험 모드에서만 돼."));
      var k = "mt.ent.test." + state.user.uid, e = lsGet(k, { credits: 0, decks: [], frames: [], backs: [], orders: [] });
      e.orders = e.orders || [];
      if (e.orders.indexOf(orderId) >= 0) return Promise.resolve(e);
      var g = item.grant || {};
      e.credits = (e.credits || 0) + (g.credits || 0);
      e.dal = (e.dal || 0) + (g.dal || 0);
      ["decks", "frames", "backs"].forEach(function (f) { (g[f] || []).forEach(function (x) { e[f] = e[f] || []; if (e[f].indexOf(x) < 0) e[f].push(x); }); });
      e.orders.push(orderId); lsSet(k, e); return Promise.resolve(e);
    },
    /* 달파편으로 얻은 꾸미기(테두리·카드 뒷면): 이 기기 계정 이용권에 붙임.
       달파편 지갑이 아직 기기 저장(시험 단계)이라 서버 승인 없이 바로 붙여. dalApi 서버를 붙이면
       spend_item 이 이용권까지 같이 붙여야 함. orderId 는 같은 지급이 두 번 붙지 않게 하는 열쇠 */
    grantDalItem: function (item, orderId) {
      if (!state.user) return Promise.reject(new Error("로그인이 먼저야."));
      var k = "mt.ent.test." + state.user.uid, e = lsGet(k, { credits: 0, decks: [], frames: [], backs: [], orders: [] });
      e.orders = e.orders || [];
      if (orderId && e.orders.indexOf(orderId) >= 0) return Promise.resolve(e);
      var g = (item && item.grant) || {};
      e.credits = (e.credits || 0) + (g.credits || 0);
      e.dal = (e.dal || 0) + (g.dal || 0);
      ["decks", "frames", "backs"].forEach(function (f) { (g[f] || []).forEach(function (x) { e[f] = e[f] || []; if (e[f].indexOf(x) < 0) e[f].push(x); }); });
      if (orderId) e.orders.push(orderId);
      lsSet(k, e); return Promise.resolve(e);
    }
  };
})();
