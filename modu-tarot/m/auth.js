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

  function hasFirebase() { var f = CFG.firebase || {}; return !!(f.apiKey && f.projectId && f.appId); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function emit() { listeners.forEach(function (cb) { try { cb(state.user); } catch (e) {} }); }
  function loadScript(src) {
    return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }

  var ready = (function () {
    if (!hasFirebase()) {
      state.user = lsGet(K_TEST_USER, null);
      return Promise.resolve();
    }
    state.live = true;
    var base = "https://www.gstatic.com/firebasejs/" + FB_VER + "/";
    return loadScript(base + "firebase-app-compat.js")
      .then(function () { return Promise.all([loadScript(base + "firebase-auth-compat.js"), loadScript(base + "firebase-firestore-compat.js")]); })
      .then(function () {
        var app = firebase.initializeApp(CFG.firebase);
        state.fb = { auth: firebase.auth(), db: firebase.firestore() };
        return new Promise(function (done) {
          var first = true;
          state.fb.auth.onAuthStateChanged(function (u) {
            state.user = u ? { uid: u.uid, name: u.displayName || "", email: u.email || "", provider: "google", test: false } : null;
            if (u) migrate(state.user);
            if (first) { first = false; done(); }
            emit();
          });
        });
      });
  })();

  /* 기기 기록 → 계정으로 옮기기 (한 계정당 한 번, 같은 id 는 덮어쓰기라 여러 번 돌아도 안전) */
  function migrate(user) {
    var flag = "mt.migrated." + user.uid;
    if (lsGet(flag, null)) return Promise.resolve(lsGet(flag, null));
    var rs = (window.TarotStore && TarotStore.all()) || [];
    if (!state.live) {
      var r = { at: Date.now(), count: rs.length, test: true };
      lsSet(flag, r); return Promise.resolve(r);
    }
    var db = state.fb.db, chunks = [];
    for (var i = 0; i < rs.length; i += 400) chunks.push(rs.slice(i, i + 400));
    return chunks.reduce(function (p, part) {
      return p.then(function () {
        var b = db.batch();
        part.forEach(function (x) {
          b.set(db.collection("users").doc(user.uid).collection("readings").doc(String(x.id)),
            { date: x.date, topic: x.topic, card: x.card, rev: !!x.rev, ts: x.ts, from: "device" }, { merge: true });
        });
        return b.commit();
      });
    }, Promise.resolve()).then(function () {
      var r = { at: Date.now(), count: rs.length };
      lsSet(flag, r); return r;
    });
  }

  var A = window.MTAuth = {
    ready: ready,
    isLive: function () { return state.live; },
    user: function () { return state.user; },
    onChange: function (cb) { listeners.push(cb); },
    providers: function () { return CFG.providers || { google: true }; },
    signInGoogle: function () {
      if (!state.live) return Promise.reject(new Error("Firebase 설정 전이라 구글 로그인은 아직 안 돼. 시험 로그인을 써 봐."));
      return state.fb.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    },
    signInTest: function (name) {
      if (state.live) return Promise.reject(new Error("실제 로그인이 켜져 있어서 시험 로그인은 꺼져 있어."));
      var u = { uid: "test-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: name || "시험 사용자", email: "", provider: "test", test: true };
      lsSet(K_TEST_USER, u); state.user = u; migrate(u); emit(); return Promise.resolve(u);
    },
    signOut: function () {
      if (state.live) return state.fb.auth.signOut();
      try { localStorage.removeItem(K_TEST_USER); } catch (e) {}
      state.user = null; emit(); return Promise.resolve();
    },
    idToken: function () { return state.live && state.fb.auth.currentUser ? state.fb.auth.currentUser.getIdToken() : Promise.resolve(null); },
    migration: function () { return state.user ? lsGet("mt.migrated." + state.user.uid, null) : null; },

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
      if (!state.live) return Promise.resolve(lsGet("mt.ent.test." + state.user.uid, empty));
      return state.fb.db.collection("entitlements").doc(state.user.uid).get()
        .then(function (d) { var v = d.exists ? d.data() : {}; return { credits: v.credits || 0, decks: v.decks || [], frames: v.frames || [], backs: v.backs || [] }; });
    },
    /* 시험 모드 전용: 승인 서버 없이 이 기기에만 이용권을 붙임 (실서비스에서는 호출 안 됨) */
    grantTest: function (item, orderId) {
      if (state.live || !state.user) return Promise.reject(new Error("시험 모드에서만 돼."));
      var k = "mt.ent.test." + state.user.uid, e = lsGet(k, { credits: 0, decks: [], frames: [], backs: [], orders: [] });
      e.orders = e.orders || [];
      if (e.orders.indexOf(orderId) >= 0) return Promise.resolve(e);
      var g = item.grant || {};
      e.credits = (e.credits || 0) + (g.credits || 0);
      ["decks", "frames", "backs"].forEach(function (f) { (g[f] || []).forEach(function (x) { e[f] = e[f] || []; if (e[f].indexOf(x) < 0) e[f].push(x); }); });
      e.orders.push(orderId); lsSet(k, e); return Promise.resolve(e);
    }
  };
})();
