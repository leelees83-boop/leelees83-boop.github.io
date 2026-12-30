/* dal.js — 달파편 지갑 · 달 성장 · 밤하늘 별 · 친구 초대 (화면 쪽)
   계산 규칙은 dalcore.js (서버와 같은 파일). 이 파일은 어디에 저장하느냐만 다룸.
   - 서버 모드: config.js 의 dalApi 주소가 있고 구글로 로그인했을 때. 잔액·칸·보상은 서버(Firestore wallets/{uid})가 정하고
     여기서는 보여 주기용 사본만 들고 있음. 차감·보상은 서버가 확인한 뒤에만 반영.
   - 이 기기 모드: dalApi 가 비었거나 로그인 전. localStorage 에 저장 (시험용. 사용자가 값을 바꿀 수 있음).
   화면 전용 값(seen: 마지막으로 본 단계, last: 카드 반응용)은 두 모드 모두 이 기기에만. */
(function () {
  "use strict";
  var K = window.DalCore, C = K.C;
  var KEY = "mt.dal.v1", RKEY = "mt.dal.r.";
  function cfg() { return window.MT_CONFIG || {}; }
  function isTest() { var c = cfg(); return !c.confirmUrl || (c.toss || {}).mode !== "live"; }
  function liveUser() { var u = window.MTAuth && MTAuth.user && MTAuth.user(); return u && !u.test ? u : null; }
  function remote() { return !!(cfg().dalApi && liveUser()); }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return v; }
  function deviceId() { var d = lsGet("mt.dev", ""); if (!d) d = lsSet("mt.dev", "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10)); return d; }

  /* ── 이 기기 모드 저장 ── */
  function loadLocal() {
    var s = lsGet(KEY, null), now = Date.now();
    if (!s || (s.v !== 1 && s.v !== 2)) s = K.blank(now);
    if (s.v === 1) { var b = K.blank(now); ["paid", "cells", "cycle", "seen", "stars", "orders", "last"].forEach(function (k) { if (s[k] != null) b[k] = s[k]; }); s = b; }  /* 옛 저장본: 무료는 오늘 2개부터 */
    s.v = 2; s.is_test = isTest(); s.orders = s.orders || {}; s.invite = s.invite || { out: [] }; s.log = s.log || [];
    return K.tick(s, now);
  }
  /* ── 서버 모드 사본 ── */
  function loadRemote() {
    var u = liveUser(), s = lsGet(RKEY + u.uid, null);
    if (!s) s = { paid: 0, freeB: [], freeLast: null, cells: 0, cycle: 0, stars: {}, synced: 0 };
    return K.tick(s, Date.now());          /* 표시용으로만 날짜 넘김. 진짜 지급은 서버 */
  }
  function get() { return remote() ? loadRemote() : loadLocal(); }
  function save(s) { if (remote()) lsSet(RKEY + liveUser().uid, s); else lsSet(KEY, s); return s; }
  function putServer(st) {                 /* 서버가 준 지갑으로 사본 교체. 화면 전용 값은 유지 */
    var u = liveUser(); if (!u || !st) return;
    var old = lsGet(RKEY + u.uid, {}) || {};
    st.seen = old.seen || { stage: K.stage(st.cells || 0).idx, cycle: st.cycle || 0 }; st.last = old.last || null; st.synced = Date.now();
    lsSet(RKEY + u.uid, st);
    try { window.dispatchEvent(new CustomEvent("mt:dal-sync")); } catch (e) {}
  }
  /* 서버 호출: POST dalApi {action, ...} + 로그인 토큰 */
  function call(action, body) {
    if (!remote()) return Promise.reject(new Error("서버 모드 아님"));
    return MTAuth.idToken().then(function (t) {
      return fetch(cfg().dalApi, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + (t || "") }, body: JSON.stringify(Object.assign({ action: action, device: deviceId() }, body || {})) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (j && j.state) putServer(j.state); if (!r.ok) { var e = new Error(j.message || "서버 오류"); e.code = j.code; e.data = j; throw e; } return j; }); });
  }

  var D = window.DalStore = {
    COST: C.COST, NAME: C.NAME, STEPS: C.STEPS, TIER: C.TIER, FULL: C.FULL, COLORS: C.COLORS, FREE_PER_DAY: C.FREE_PER_DAY, FREE_DAYS: C.FREE_DAYS,
    FRIEND_PER_DAY: C.FRIEND_PER_DAY, INVITE_JOIN: C.INVITE_JOIN, INVITE_INVITER: C.INVITE_INVITER,
    kstDay: K.kstDay, stage: K.stage, phase: K.phase, fmtCells: K.fmtCells, copy: K.copy, num: K.num,
    remote: remote,
    state: function () { var s = get(); save(s); return s; },
    paid: function () { return get().paid; },
    free: function () { return K.freeSum(get()); },
    bonus: function () { return K.r1(get().bonus || 0); },   /* 초대 보너스(리딩 전용·환불 불가) */
    freeExpiring: function () { return K.freeExpiring(get()); },
    canPay: function (type) { return K.canPay(get(), type); },
    /* 12-30 출석 도장 7일 보너스(님 "1개 주자"): 하루 한 번. 서버 모드면 서버가 날짜를 세고 지급 */
    attend: function () {
      if (remote()) return call("attend").then(function (j) { return j.result || { got: 0 }; }, function () { return { got: 0 }; });
      var s = loadLocal(), now = Date.now();
      if (!s.att && window.HBAtt) { var st = HBAtt.streak(); if (st > 1) s.att = { last: K.dayNo(now) - 1, run: st - 1 }; }   /* 보너스 켜기 전 찍힌 도장도 연속으로 이어서 셈 */
      var r = K.attend(s, now);
      if (r.got) { s.log = s.log || []; s.log.push({ t: Date.now(), type: "att_bonus", bonus: r.got, paid: 0, free: 0, cells: 0 }); }
      if (!r.already) { save(s); if (r.got) fire(); }
      return Promise.resolve(r);
    },
    /* 서버에서 지갑 다시 받기 (서버 모드일 때만) */
    sync: function () { return remote() ? call("state").then(function () { return get(); }) : Promise.resolve(get()); },
    /* 차감 → Promise({ok, paid, free, n, cells, up, full, rolled}) . 서버 모드면 서버가 확인한 결과 */
    spendAsync: function (type) {
      if (!remote()) return Promise.resolve(D.spend(type));
      return call("spend", { type: type }).then(function (j) { return j.result; }, function (e) { return { ok: false, need: (e.data && e.data.need) || 0, error: e.message }; });
    },
    /* 이 기기 모드 전용 동기 차감 */
    spend: function (type) {
      if (remote()) return { ok: false, error: "use spendAsync" };
      var s = loadLocal(), r = K.spend(s, type, Date.now());
      if (r.ok && r.n) { s.log.push({ t: r.ts, type: type, paid: r.paid, free: r.free, cells: r.cells }); if (s.log.length > 300) s.log = s.log.slice(-300); }
      save(s); return r;
    },
    /* 꾸미기 아이템(테두리·카드 뒷면) 달파편 구매: 리딩용 달 성장(cells/cycle)은 안 올라감.
       서버 모드면 서버가 확인한 결과를, 이 기기 모드면 바로 차감한 결과를 돌려줌 (spend/spendAsync 와 같은 모양) */
    spendItemAsync: function (dalCost, itemId) {
      if (!remote()) return Promise.resolve(D.spendItem(dalCost, itemId));
      return call("spend_item", { n: dalCost, item: itemId || "" }).then(function (j) { return j.result; }, function (e) { return { ok: false, need: (e.data && e.data.need) || 0, error: e.message }; });
    },
    /* 이 기기 모드 전용 동기 차감 */
    spendItem: function (dalCost, itemId) {
      if (remote()) return { ok: false, error: "use spendItemAsync" };
      var s = loadLocal(), r = K.spendItem(s, dalCost, Date.now());
      if (r.ok) {
        s.log.push({ t: r.ts, type: "item", n: r.n, paid: r.paid, free: r.free, cells: 0, item: itemId || "" });
        if (s.log.length > 300) s.log = s.log.slice(-300);
        save(s); fire();
      }
      return r;
    },
    /* 충전: 이 기기 모드(시험 결제)만. 서버 모드에서는 결제 승인 서버가 직접 넣음 → sync() */
    addPaid: function (n, orderId) {
      if (remote()) return D.sync();
      var s = loadLocal(); if (orderId && s.orders[orderId]) return s;
      s.paid += n; if (orderId) s.orders[orderId] = { dal: n, at: Date.now() };
      s.log.push({ t: Date.now(), type: "charge", paid: -n, free: 0, cells: 0, order: orderId || "" });
      return save(s);
    },
    refund: function (orderId) {   /* 이 기기 모드 시험용. 서버 모드는 토스 취소 알림(tossWebhook)이 처리 */
      if (remote()) return D.sync();
      var s = loadLocal(), o = s.orders[orderId]; if (!o || o.refunded) return s;
      var r = K.refund(s, o.dal); o.refunded = Date.now();
      s.log.push({ t: Date.now(), type: "refund", paid: r.back, free: 0, cells: -r.cut, order: orderId });
      return save(s);
    },
    /* 카드를 뽑은 뒤: 별 켜기(뽑은 카드 + 스프레드 나머지) + 카드 반응 기록. 친구 뽑아 주기는 부르지 않음 */
    record: function (card, type, pay, extra) {
      var s = get(), now = Date.now();
      K.starIn(s, card, type, now); (extra || []).forEach(function (c) { if (c !== card) K.starIn(s, c, type, now); });
      var after = K.stage(s.cells), up = !!(pay && pay.up), full = !!(pay && pay.full), rolled = !!(pay && pay.rolled);
      s.last = { card: card, type: type, ts: now, played: false, up: up, full: full, rolled: rolled, stage: after.idx, cycle: s.cycle };
      if (!remote() && s.invite && s.invite.joined && !s.invite.firstDraw) { s.invite.firstDraw = now; s.invite.out.push({ kind: "invitee_first_draw", inviter: s.invite.joined.from, invitee: s.invite.joined.uid, at: now, reward: C.INVITE_INVITER }); }
      save(s);
      if (remote()) call("record", { card: card, type: type, extra: extra || [] }).catch(function () {});   /* 별 저장 + 초대한 사람 +5는 서버가 */
      return { cells: pay ? pay.cells || 0 : 0, up: up, full: full, rolled: rolled, cycle: s.cycle, stage: after };
    },
    star: function (card, type) { var s = get(); K.starIn(s, card, type, Date.now()); save(s); if (remote()) call("record", { card: -1, type: type, extra: [card] }).catch(function () {}); },
    color: function (cycle) { return C.COLORS[Math.min(cycle, C.COLORS.length - 1)]; },
    noteUnlocked: function () { var s = get(); return s.cycle > 0 || s.cells >= C.FULL; },
    stars: function (cycle) { var s = get(); return (s.stars || {})[cycle == null ? s.cycle : cycle] || {}; },
    litCount: function (cycle) { return Object.keys(D.stars(cycle)).length; },
    markPlayed: function () { var s = get(); if (s.last) s.last.played = true; return save(s); },
    markSeen: function () { var s = get(); s.seen = { stage: K.stage(s.cells).idx, cycle: s.cycle }; return save(s); },
    /* 친구 뽑아 주기: 하루 5번 무료, 달 성장 없음. 서버 모드면 서버도 셈 */
    friendLeft: function () { return K.friendLeft(get()); },
    friendUse: function () { var s = get(); if (!K.friendUse(s, Date.now())) return false; save(s); if (remote()) call("friend").catch(function () {}); return true; },
    /* ── 친구 초대 ── 링크: /hanbam-tarot/?inv=코드 */
    invite: {
      code: function (uid) {
        var s = remote() ? loadRemote() : null; if (s && s.inviteCode) return s.inviteCode;
        if (!uid) return ""; var h = 0; for (var i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0; return "m" + h.toString(36);
      },
      link: function (uid) { var c = D.invite.code(uid); return c ? location.origin + "/hanbam-tarot/?inv=" + c : ""; },
      capture: function () { try { var m = /[?&]inv=([a-z0-9]{3,16})/i.exec(location.search); if (m && !localStorage.getItem("mt.inv.from")) localStorage.setItem("mt.inv.from", m[1].toLowerCase()); } catch (e) {} },
      /* 가입 직후: 초대 링크로 온 새 계정에 +10. 서버 모드면 서버가 새 계정·본인·중복·기기를 확인 */
      onSignup: function (user) {
        if (!user || !user.uid) return Promise.resolve(null);
        var from = lsGet("mt.inv.from", "") || (function () { try { return localStorage.getItem("mt.inv.from") || ""; } catch (e) { return ""; } })();
        if (!from) return Promise.resolve(null);
        function clear() { try { localStorage.removeItem("mt.inv.from"); } catch (e) {} }
        if (remote()) return call("invite_join", { code: from }).then(function (j) { clear(); return j.result && j.result.got ? j.result : null; }, function (e) { if (e.code !== "retry") clear(); return null; });
        var s = loadLocal();
        if (s.invite.joined || from === D.invite.code(user.uid) || lsGet("mt.inv.used", "") || !user.isNew) { if (user.isNew || s.invite.joined) clear(); return Promise.resolve(null); }
        s.invite.joined = { from: from, uid: user.uid, at: Date.now() };
        s.invite.out.push({ kind: "invitee_joined", inviter: from, invitee: user.uid, at: Date.now(), reward: C.INVITE_JOIN });
        s.bonus = K.r1((s.bonus || 0) + C.INVITE_JOIN); s.log = s.log || []; s.log.push({ t: Date.now(), type: "invite_join", bonus: C.INVITE_JOIN, paid: 0, free: 0, cells: 0 }); save(s); fire(); lsSet("mt.inv.used", user.uid); clear();
        return Promise.resolve({ got: C.INVITE_JOIN });
      },
      pending: function () { return ((loadLocal().invite || {}).out || []).slice(); }
    },
    resetTest: function () { if (!isTest() || remote()) return false; lsSet(KEY, K.blank(Date.now())); return true; }
  };
  function fire() { try { window.dispatchEvent(new CustomEvent("mt:dal-sync")); } catch (e) {} }
  /* ── 관리자(님) 모드 ── 12-30 님 "관리자 테스트 하게해줘" → 님 구글 계정으로 로그인했을 때만 켜짐 (예전 ?free=1 은 12-29에 지움, 주소로는 못 켬)
     · 확인: Firebase 구글 로그인 + 이메일 확인됨 + 이메일 SHA-256 이 아래 값과 같을 때. 코드엔 이메일 대신 이 값만 둠
     · 로그인 화면이 없는 페이지(moon.html 등)는 로그인 페이지에서 확인해 둔 표시(mt.adm.v1)를 씀
     · 이 기기 시험 지갑만 바꿈. 서버 지갑(dalApi)이 붙으면 자동으로 꺼짐. 로그아웃하거나 다른 계정이면 꺼지고 시험 달파편은 0으로 */
  var ADMIN_DAL = 10000, AKEY = "mt.adm.v1", ADMIN_H = "9d9c2e6d01f963ad44475e24481c91ba55892cae15444a25c374d7a19451a64a";
  try { localStorage.removeItem("mt.nolimit"); } catch (e) {}
  function adminOn() { var a = lsGet(AKEY, null); return !!(a && a.ok && a.h === ADMIN_H) && !cfg().dalApi; }
  function admReset() { var s = lsGet(KEY, null); if (s && s.adminInit) { s.paid = 0; delete s.adminInit; lsSet(KEY, s); } }
  function admSet(on, uid) {
    var was = adminOn();
    if (on) { lsSet(AKEY, { ok: 1, h: ADMIN_H, uid: uid, at: Date.now() }); try { var s0 = loadLocal(); if (!s0.adminInit) { s0.paid = Math.max(s0.paid, ADMIN_DAL); s0.adminInit = Date.now(); save(s0); } } catch (e) {} }
    else { try { localStorage.removeItem(AKEY); } catch (e) {} admReset(); }
    if (was !== adminOn()) { fire(); try { window.dispatchEvent(new CustomEvent("mt:admin", { detail: adminOn() })); } catch (e) {} }
  }
  function sha256(t) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve("");
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); });
  }
  function admCheck(u) {
    var cu = null; try { cu = window.firebase && firebase.auth && firebase.auth().currentUser; } catch (e) {}
    if (!u || u.test || !cu || !cu.emailVerified || !cu.email || cu.uid !== u.uid) { admSet(false); return; }
    sha256(String(cu.email).trim().toLowerCase()).then(function (h) { admSet(h === ADMIN_H, cu.uid); }, function () { admSet(false); });
  }
  if (!adminOn()) admReset(); else try { var sA = loadLocal(); if (!sA.adminInit) { sA.paid = Math.max(sA.paid, ADMIN_DAL); sA.adminInit = Date.now(); save(sA); } } catch (e) {}
  D.admin = {
    on: adminOn,
    ok: function () { return adminOn() && !remote(); },
    fill: function (n) { if (!D.admin.ok()) return false; var s = loadLocal(); s.paid = n == null ? ADMIN_DAL : Math.max(0, Math.floor(n)); s.adminInit = s.adminInit || Date.now(); save(s); fire(); return true; },
    setCells: function (c) { if (!D.admin.ok()) return false; var s = loadLocal(); s.cells = Math.max(0, Math.min(C.FULL, +c || 0)); save(s); fire(); return true; },
    setCycle: function (c) { if (!D.admin.ok()) return false; var s = loadLocal(); s.cycle = Math.max(0, Math.min(C.COLORS.length - 1, +c || 0)); save(s); fire(); return true; },
    seenNow: function () { if (!D.admin.ok()) return false; D.markSeen(); fire(); return true; },
    /* 내 달 별 손으로 켜기: kind = basic(3장) | deep(일곱 장 리딩) | off(끄기). 지금 회차, 이 기기 시험 지갑만 */
    setStar: function (card, kind) {
      if (!D.admin.ok()) return false; card = +card; if (!(card >= 0 && card <= 77)) return false;
      var s = loadLocal(), now = Date.now(), m = s.stars[s.cycle] || (s.stars[s.cycle] = {});
      if (kind === "off") delete m[card];
      else { var st = m[card] || { n: 0, first: now, last: now, deep: 0 }; st.n++; st.last = now; if (kind === "deep") st.deep = (st.deep || 0) + 1; else st.basic = (st.basic || 0) + 1; m[card] = st; }
      save(s); fire(); return true;
    },
    clearStars: function () { if (!D.admin.ok()) return false; var s = loadLocal(); s.stars[s.cycle] = {}; save(s); fire(); return true; }
  };
  /* 로그인 화면이 있는 페이지: 로그인 상태가 정해질 때마다 다시 확인 */
  (function () { function h() { if (!(window.MTAuth && MTAuth.onChange)) return false; MTAuth.onChange(admCheck); if (MTAuth.ready && MTAuth.ready.then) MTAuth.ready.then(function () { if (MTAuth.isLive && MTAuth.isLive() && !MTAuth.user()) admSet(false); }); return true; } if (!h()) document.addEventListener("DOMContentLoaded", h); })();
  D.invite.capture();
  /* 로그인 상태가 바뀌면: 서버 모드면 지갑 받아 오고, 초대 가입 보상 확인 */
  function hook() {
    if (!(window.MTAuth && MTAuth.onChange)) return false;
    MTAuth.onChange(function (u) {
      if (!u) return;
      var go = remote() ? D.sync().catch(function () {}) : Promise.resolve();
      go.then(function () { return D.invite.onSignup(u); }).then(function (r) { if (r) try { window.dispatchEvent(new CustomEvent("mt:invite-bonus", { detail: r })); } catch (e) {} });
    });
    return true;
  }
  if (!hook()) document.addEventListener("DOMContentLoaded", hook);
})();
