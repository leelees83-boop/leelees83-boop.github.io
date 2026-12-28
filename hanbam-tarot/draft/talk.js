/* talk.js v3 — 한밤타로 3장·7장 "질문자 이야기" 리딩 (시안, 2026-12-28 님 피드백: 카드 설명 0, 틀 문장 없이 의미 있게 이어지게)
   카드 뜻은 말하지 않음. 78장 × 정/역 × 주제 렌즈(마음 L·일과 돈 W·오늘 D)마다 새로 쓴 상황 문장(talk-data.json)으로
   질문자의 지난 시간·지금·앞으로를 이야기하고, 앞 장의 상황을 다음 장 첫 문장에 이어 붙여 결론까지 간다.
   talk-data.json: {카드번호:{u|r:{L|W|D:[결(g/h/t), 상황 한 마디, 상황 두 문장, 오늘 할 일]}}} */
(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(); else root.HBTalk = f(); })(this, function () {
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  function code(w) { return String(w || "").trim().slice(-1).charCodeAt(0); }
  function bat(w) { var c = code(w); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; }
  function rieul(w) { var c = code(w); return c >= 0xac00 && (c - 0xac00) % 28 === 8; }
  var J = { ga: function (w) { return w + (bat(w) ? "이" : "가"); }, ul: function (w) { return w + (bat(w) ? "을" : "를"); },
    ro: function (w) { return w + (bat(w) && !rieul(w) ? "으로" : "로"); }, ieyo: function (w) { return w + (bat(w) ? "이에요" : "예요"); },
    eun: function (w) { return w + (bat(w) ? "은" : "는"); } };
  function sents(t) { return String(t || "").match(/[^.!?]+[.!?]/g) || []; }
  /* 해요체 끝말을 지난 일로: 걸어요→걸었어요, 가요→갔어요, 이에요→이었어요 */
  function past(sen) {
    sen = sen.trim();
    if (/이에요\.$/.test(sen)) return sen.replace(/이에요\.$/, "이었어요.");
    if (/예요\.$/.test(sen)) return sen.replace(/예요\.$/, "였어요.");
    if (/에요\.$/.test(sen)) return sen.replace(/에요\.$/, "었어요.");
    var q = sen.match(/([가-힣])어요\.$/); if (q && (q[1].charCodeAt(0) - 0xac00) % 28 === 20) return sen; /* 이미 지난 일(-었/았/였어요) */
    var m = sen.match(/([가-힣])요\.$/); if (!m) return sen;
    var c = m[1].charCodeAt(0) - 0xac00; if ((c % 28) !== 0) return sen; /* 받침 있으면 그대로 */
    return sen.slice(0, -3) + String.fromCharCode(0xac00 + c + 20) + "어요.";
  }
  var LENS = { love: "L", relation: "L", money: "W", work: "W", today: "D" };
  function get(D, c, lens) { var x = D[c.i] && D[c.i][c.reversed ? "r" : "u"] && D[c.i][c.reversed ? "r" : "u"][lens]; if (!x) return null; return { v: x[0], e: x[1], s: x[2], a: x[3], k: x[4] || x[1].trim().split(/\s+/).pop(), maj: c.i < 22 }; }

  function pastPara(r, x) {
    var o = x.v === "g" ? pick(r, ["그동안 당신 곁에는 " + J.ga(x.e) + " 있었죠. ", "돌아보면, 당신을 여기까지 데려온 건 " + J.ieyo(x.e) + ". "])
      : x.v === "h" ? pick(r, ["그동안 많이 버거웠죠. 당신을 붙잡고 있던 건 " + J.ieyo(x.e) + ". ", "솔직히 그동안 " + x.e + " 속을 버티면서 왔잖아요. "])
      : pick(r, ["당신은 이미 " + J.ul(x.e) + " 한 번 지나왔어요. ", "모든 건 " + x.e + "에서 시작됐어요. "]);
    return o + sents(x.s).map(past).join(" ");
  }
  function nowOpen(r, p, n) {
    var K = p.v + n.v;
    if (K === "hg") return pick(r, ["그 무거운 밤을 버텨 냈기 때문에, 지금 당신 앞에 " + J.ga(n.e) + " 와 있는 거예요.", "버틴 시간이 헛되지 않았어요. 지금 당신 손에 " + J.ga(n.e) + " 쥐어져 있잖아요."]);
    if (K === "gh") return pick(r, ["그런데 지금, 제 눈엔 " + J.ga(n.e) + " 당신 발목을 붙잡고 있는 게 보여요.", "잘 오다가, 지금 " + n.e + "에 딱 걸려 있죠."]);
    if (K === "hh") return pick(r, ["숨 돌릴 틈도 없이, 지금은 " + n.e + "까지 겹쳐 있죠.", "아직 다 풀리지도 않았는데, 지금 " + n.e + " 한가운데 서 있어요."]);
    if (K === "gg") return pick(r, ["그 기세 그대로예요. 지금 " + J.ga(n.e) + " 완전히 당신 편이에요.", "흐름이 안 꺾였어요. 지금 당신은 " + n.e + " 속에 단단히 서 있어요."]);
    if (n.v === "t") return pick(r, ["그리고 지금, 당신은 판이 통째로 바뀌는 " + n.e + "의 한가운데 있어요.", "그리고 지금, 당신은 " + n.e + "의 문턱을 막 넘고 있어요."]);
    return pick(r, ["크게 한 번 뒤집힌 그 자리에서, 지금 " + J.ga(n.e) + " 시작되고 있어요.", "판이 바뀐 그 자리에서, 지금 당신은 " + n.e + " 쪽으로 성큼 움직이고 있어요."]);
  }
  function futOpen(r, n, f) {
    var K = n.v + f.v;
    if (K === "gg") return "이 기세면, " + J.ga(f.e) + " 곧 당신한테 와요.";
    if (K === "hg") return "이 고비 하나만 넘기면 돼요. 그 끝에 " + J.ga(f.e) + " 기다리고 있어요.";
    if (K === "gh") return "그런데 여기서 마음 놓으면 안 돼요. 방심하는 순간 " + f.e + " 쪽으로 꺾일 수 있어요.";
    if (K === "hh") return "이 흐름을 지금 끊지 않으면, " + J.ga(f.e) + " 한동안 이어질 거예요.";
    if (f.v === "t") return "머지않아 " + J.ga(f.e) + " 모든 걸 바꿔 놓을 거예요.";
    return "흐름이 한 번 뒤집히고 나면, " + J.ga(f.e) + " 펼쳐질 거예요.";
  }
  function lead(n, f) {
    if (f.v === "g") return n.v === "g" ? "당신은 지금 " + n.e + "의 기세를 타고, 결국 " + f.e + "에 닿게 돼요." : "당신은 지금 " + J.ul(n.e) + " 뚫고, 결국 " + f.e + "에 닿게 돼요.";
    if (f.v === "h") return "지금처럼 두면 " + f.e + " 쪽으로 기울어요. 그런데 오늘 손쓰면, 판이 뒤집혀요.";
    return "당신 앞에는 " + n.e + " 끝에, 판을 통째로 바꿀 " + J.ga(f.e) + " 기다리고 있어요.";
  }
  /* 마지막 한 방: 처음 카드와 끝 카드의 한 단어로 극적인 결론. 큰 줄기 카드가 많으면 한 줄 더 */
  /* 마지막 한 방: 앞 한두 마디로 숨을 고르고, 굵은 결론이 맨 끝에서 터진다 */
  function finale(r, s, f, key, X, big) {
    var ks = s.k, kf = f.k, kk = key && key.k, t, p;
    if (f.v === "g" && s.v !== "g") { p = "지금 버티고 있는 그 자리, 거기가 바로 판이 뒤집히기 직전이에요."; t = pick(r, ["기억하세요. " + J.ro(ks) + " 시작된 이 긴 밤은, 끝내 " + J.ro(kf) + " 완전히 뒤집혀요.", ks + "의 밤은 여기서 끝나요. 마지막에 당신이 웃으며 쥐게 될 건, 바로 " + J.ieyo(kf) + "."]); }
    else if (f.v === "g") { p = "망설이지 마세요. 밀고 갈수록, 결과는 생각보다 훨씬 크게 돌아와요."; t = pick(r, [ks + "에서 " + kf + "까지, 이번 판은 처음부터 끝까지 완벽하게 당신 거예요.", J.eun(ks) + " 시작에 불과해요. 이 이야기의 끝은, 눈부신 " + J.ieyo(kf) + "."]); }
    else if (f.v === "h") { p = "이대로 두면 " + J.ro(kf) + " 기울 수 있어요. " + (key ? "그런데 열쇠가 있어요. 바로 " + J.ieyo(kk) + "." : "그런데 아직 늦지 않았어요."); t = "판을 뒤집을 힘은, 지금 이 순간 당신 손에 있어요."; }
    else { p = "끝처럼 보이죠? 그게 진짜 시작이에요."; t = pick(r, [ks + "의 막이 내리는 순간, 당신 인생에 " + kf + "라는 새 막이 올라요.", ks + "의 끝에서, 아무도 예상 못 한 " + J.ga(kf) + " 당신 앞에 열려요."]); }
    var m = X.filter(function (x) { return x.maj; }).length;
    if (m >= big) p += " 이건 그냥 스쳐 가는 일이 아니에요. 삶의 큰 줄기가 움직이고 있어요.";
    return { text: p + " " + t, bold: t };
  }
  function three(D, cs, o) {
    var r = rng(o.seed || 7), L = LENS[o.topic] || "D", X = cs.map(function (c) { return get(D, c, L); });
    if (X.some(function (x) { return !x; })) return null;
    var P = X[0], N = X[1], F = X[2];
    var paras = [pastPara(r, P), nowOpen(r, P, N) + " " + N.s, futOpen(r, N, F) + " " + F.s,
      ];
    var fin = finale(r, P, F, [N, P].filter(function (x) { return x.v === "g"; })[0], X, 2); paras.push(fin.text);
    return pack(lead(N, F), paras, X, fin.bold, [[1, 2], [0], [1], [2], [0, 2]]);
  }
  function seven(D, cs, o) {
    var r = rng(o.seed || 7), L = LENS[o.topic] || "D", X = cs.map(function (c) { return get(D, c, L); });
    if (X.some(function (x) { return !x; })) return null;
    var P = X[0], N = X[1], F = X[2], A = X[3], H = X[4], O = X[5], Z = X[6];
    var why = "이건 겉으로 잘 안 보이는 얘긴데요, 이 모든 흐름 밑에는 " + J.ga(H.e) + " 숨어 있어요. " + H.s + " " +
      (O.v === "g" ? "다만 " + O.e + "에 너무 기대진 마세요. 오히려 걸음이 무거워져요." : "또 하나, " + J.ga(O.e) + " 자꾸 당신 발을 걸고 있어요. " + O.s);
    var how = (A.v === "h" ? "그래서 지금 가장 조심해야 할 건 " + J.ieyo(A.e) + ". " + sents(A.s)[0] : "그래서 지금 당신한테 필요한 무기는 " + J.ieyo(A.e) + ". " + A.s) + " " +
      (Z.v === "g" ? "그렇게만 가면, 마지막엔 " + Z.e + "에 닿아요. " + Z.s : Z.v === "h" ? "손 놓고 있으면, 마지막엔 " + Z.e + " 쪽으로 기울어요. " + sents(Z.s)[0] : "그 끝에는 " + J.ga(Z.e) + " 기다리고 있어요. " + Z.s);
    var paras = [pastPara(r, P) + " " + nowOpen(r, P, N) + " " + N.s, why, futOpen(r, N, F) + " " + F.s, how,
      ];
    var fin = finale(r, N, Z, [A, H, N].filter(function (x) { return x.v === "g"; })[0], X, 3); paras.push(fin.text);
    return pack(lead(N, Z), paras, X, fin.bold, [[1, 6], [0, 1], [4, 5], [2], [3, 6], [1, 6]]);
  }
  function bubbles(x) { return [x.k]; }
  function pack(ld, paras, X, endBold, M) {
    var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    return { kind: "talk3", leadLine: ld, text: [ld].concat(paras).join("\n"), html: '<p class="tk-lead"><strong>' + esc(ld) + "</strong></p>" + paras.map(function (p, i) { if (i === paras.length - 1 && endBold) { var q = String(p), at = q.lastIndexOf(endBold); if (at >= 0) return '<p class="tk-end">' + esc(q.slice(0, at)) + "<strong>" + esc(endBold) + "</strong></p>"; } return "<p>" + esc(p) + "</p>"; }).join(""), parts: X, endBold: endBold, segs: [ld].concat(paras).map(function (p, i) { return { text: p, cards: (M || [])[i] || [] }; }), bubbles: X.map(bubbles) };
  }
  function assemble(D, cs, opt) { opt = opt || {}; if (!D || !cs) return null; if (cs.length === 3) return three(D, cs, opt); if (cs.length === 7) return seven(D, cs, opt); return null; }
  return { assemble: assemble, past: past, version: "talk-draft-3f" };
});
