/* pay.js — 결제 층 (토스페이먼츠 결제위젯 v2, 주문서형).
   흐름: 상점에서 상품 고름 → checkout.html 에서 주문번호 만들고 위젯 그림 → 토스 결제창
        → success.html?paymentKey&orderId&amount → 금액 대조 → 승인(confirm) → 이용권 붙음.
   ⚠ 승인(confirm)은 비밀 키가 필요해서 꼭 서버에서 해야 해. confirmUrl 이 비어 있으면
     '시험용 흉내'로만 처리하고 이 기기에 시험 이용권만 붙여. 실제 돈은 안 나가. */
(function () {
  "use strict";
  var CFG = window.MT_CONFIG || {};
  var SDK = "https://js.tosspayments.com/v2/standard";
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function loadSDK() {
    if (window.TossPayments) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = SDK; s.onload = ok; s.onerror = function () { no(new Error("결제 모듈을 못 불러왔어.")); }; document.head.appendChild(s); });
  }
  function newOrderId() { return "MT" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 10).toUpperCase(); }
  function base() { return location.origin + location.pathname.replace(/[^/]*$/, ""); }
  function won(n) { return Number(n).toLocaleString("ko-KR") + "원"; }

  var widgets = null, current = null;

  var P = window.MTPay = {
    won: won,
    isTest: function () { return (CFG.toss || {}).mode !== "live"; },
    hasServer: function () { return !!CFG.confirmUrl; },

    /* 주문 만들기 — 실서비스에서는 서버가 주문을 만들고 금액을 고정하는 게 맞아(지금은 기기에 임시 저장, 승인 서버가 다시 대조) */
    createOrder: function (itemId) {
      var item = MT_CATALOG.get(itemId), u = MTAuth.user();
      if (!item) throw new Error("없는 상품이야.");
      if (!u) throw new Error("로그인이 먼저야.");
      var o = { orderId: newOrderId(), itemId: item.id, amount: item.price, uid: u.uid, at: Date.now(), status: "ready" };
      lsSet("mt.order." + o.orderId, o);
      return o;
    },
    order: function (orderId) { return lsGet("mt.order." + orderId, null); },
    orders: function () {
      var out = [];
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf("mt.order.") === 0) out.push(lsGet(k, null)); } } catch (e) {}
      return out.filter(Boolean).sort(function (a, b) { return b.at - a.at; });
    },

    /* 결제위젯 그리기 */
    mount: function (order, sel) {
      var item = MT_CATALOG.get(order.itemId), u = MTAuth.user();
      return loadSDK().then(function () {
        var tp = TossPayments((CFG.toss || {}).clientKey);
        var ck = ("mt_" + u.uid).replace(/[^A-Za-z0-9\-_=.@]/g, "_").slice(0, 50);
        widgets = tp.widgets({ customerKey: ck });
        current = order;
        return widgets.setAmount({ currency: "KRW", value: item.price });
      }).then(function () {
        return Promise.all([
          widgets.renderPaymentMethods({ selector: sel.methods, variantKey: "DEFAULT" }),
          widgets.renderAgreement({ selector: sel.agreement, variantKey: "AGREEMENT" })
        ]);
      });
    },

    /* 결제 요청 → 토스 창 → success.html / fail.html 로 돌아옴 */
    request: function () {
      var item = MT_CATALOG.get(current.itemId), u = MTAuth.user();
      var req = { orderId: current.orderId, orderName: "모두의 타로 · " + item.name, successUrl: base() + "success.html", failUrl: base() + "fail.html", customerName: u.name || undefined };
      if (u.email) req.customerEmail = u.email;
      return widgets.requestPayment(req);
    },

    /* success.html 에서 호출: 금액 대조 → 승인 */
    confirm: function (q) {
      var o = P.order(q.orderId);
      if (!o) return Promise.reject(new Error("이 기기에서 만든 주문이 아니야."));
      var item = MT_CATALOG.get(o.itemId);
      if (!item || Number(q.amount) !== item.price || Number(q.amount) !== o.amount) {
        o.status = "amount_mismatch"; lsSet("mt.order." + o.orderId, o);
        return Promise.reject(new Error("금액이 주문과 달라서 승인하지 않았어."));
      }
      if (o.status === "done") return Promise.resolve({ order: o, item: item, again: true });

      if (CFG.confirmUrl) {
        /* 실서비스: 서버가 토스 승인 API 호출 + Firestore 에 이용권 기록 */
        return MTAuth.idToken().then(function (t) {
          return fetch(CFG.confirmUrl, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + (t || "") },
            body: JSON.stringify({ paymentKey: q.paymentKey, orderId: q.orderId, amount: Number(q.amount), itemId: o.itemId }) });
        }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || "승인 실패"); return j; }); })
          .then(function (j) { o.status = "done"; o.paymentKey = q.paymentKey; lsSet("mt.order." + o.orderId, o); return { order: o, item: item, server: j }; });
      }
      /* 승인 서버 없음 → 시험용 흉내 (토스 쪽 결제는 승인 안 된 채로 끝나서 돈이 안 나가) */
      return MTAuth.grantTest(item, o.orderId).then(function (ent) {
        o.status = "done"; o.stub = true; o.paymentKey = q.paymentKey; lsSet("mt.order." + o.orderId, o);
        return { order: o, item: item, stub: true, ent: ent };
      });
    },
    markFail: function (orderId, code, msg) {
      var o = P.order(orderId); if (!o) return;
      o.status = "fail"; o.fail = { code: code, message: msg }; lsSet("mt.order." + orderId, o);
    }
  };
})();
