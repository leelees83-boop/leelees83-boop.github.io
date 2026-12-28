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
  function get(D, c, lens) { var x = D[c.i] && D[c.i][c.reversed ? "r" : "u"] && D[c.i][c.reversed ? "r" : "u"][lens]; if (!x) return null; return { v: x[0], e: x[1], s: x[2], a: x[3] }; }

  function pastPara(r, x) { return pick(r, ["그동안은 " + J.ga(x.e) + " 이어졌어요. ", "지나온 시간에는 " + J.ga(x.e) + " 있었어요. "]) + sents(x.s).map(past).join(" "); }
  function nowOpen(r, p, n) {
    var K = p.v + n.v;
    if (K === "hg") return pick(r, ["다행히 그 시간을 지나, 지금 당신 곁에는 " + J.ga(n.e) + " 와 있어요.", "그 무게를 지나온 덕분에, 지금은 " + J.ga(n.e) + " 찾아왔어요."]);
    if (K === "gh") return pick(r, ["그런데 지금은 " + J.ga(n.e) + " 발목을 잡고 있어요.", "잘 오던 흐름이 지금은 " + n.e + "에 걸려 있어요."]);
    if (K === "hh") return pick(r, ["그 무게가 이어져, 지금은 " + n.e + "까지 겹쳐 있어요.", "그때의 마음이 다 풀리지 않은 채, 지금은 " + n.e + " 속에 있어요."]);
    if (K === "gg") return pick(r, ["그 흐름이 이어져, 지금은 " + J.ga(n.e) + " 당신 편이에요.", "그 기운을 이어받아, 지금은 " + n.e + " 속에 있어요."]);
    if (n.v === "t") return pick(r, ["그 끝에서, 지금은 " + n.e + "의 한가운데예요.", "그리고 지금, " + n.e + "의 문턱에 서 있어요."]);
    return pick(r, ["한 번 크게 흔들린 뒤, 지금은 " + n.e + " 속에 있어요.", "판이 바뀐 자리에서, 지금은 " + n.e + " 쪽으로 흘러가고 있어요."]);
  }
  function futOpen(r, n, f) {
    var K = n.v + f.v;
    var c = K === "gg" ? "이대로라면" : K === "hg" ? "이 고비만 넘기면" : K === "gh" ? "다만 방심하면" : K === "hh" ? "지금 바꾸지 않으면" : f.v === "t" ? "머지않아" : "흐름이 바뀐 뒤에는";
    return c + " 앞으로는 " + J.ro(f.e) + " 이어질 거예요.";
  }
  function verdict(f) { return f.v === "g" ? "그러니 지금의 흐름을 믿고 가도 좋아요." : f.v === "h" ? "그래서 지금 무엇을 하느냐가 끝을 바꿔요." : "그러니 바뀌는 흐름을 두려워하지 마세요."; }
  function lead(n, f) {
    if (f.v === "g") return "" + J.ul(n.e) + " 지나 " + J.ro(f.e) + " 가는 흐름이에요.";
    if (f.v === "h") return "지금처럼 두면 " + J.ro(f.e) + " 기울지만 오늘 손쓰면 바뀌어요.";
    return "" + n.e + " 끝에 " + f.e + "의 전환이 기다리고 있어요.";
  }
  function three(D, cs, o) {
    var r = rng(o.seed || 7), L = LENS[o.topic] || "D", X = cs.map(function (c) { return get(D, c, L); });
    if (X.some(function (x) { return !x; })) return null;
    var P = X[0], N = X[1], F = X[2];
    var paras = [pastPara(r, P), nowOpen(r, P, N) + " " + N.s, futOpen(r, N, F) + " " + F.s,
      "" + P.e + "에서 시작해 " + J.ul(N.e) + " 지나 " + J.ro(F.e) + " 가는 이야기예요. " + N.a];
    return pack(lead(N, F), paras, X, [[1, 2], [0], [1], [2], [0, 1, 2]]);
  }
  function seven(D, cs, o) {
    var r = rng(o.seed || 7), L = LENS[o.topic] || "D", X = cs.map(function (c) { return get(D, c, L); });
    if (X.some(function (x) { return !x; })) return null;
    var P = X[0], N = X[1], F = X[2], A = X[3], H = X[4], O = X[5], Z = X[6];
    var why = "겉으로는 잘 안 보이지만, 그 밑에는 " + J.ga(H.e) + " 깔려 있어요. " + H.s + " " +
      (O.v === "g" ? "다만 " + O.e + "에 너무 기대면 오히려 일이 늦어질 수 있어요." : "그리고 " + J.ga(O.e) + " 자꾸 발목을 잡아요. " + O.s);
    var how = (A.v === "h" ? "그래서 가장 조심할 건 " + J.ieyo(A.e) + ". " + sents(A.s)[0] : "그래서 지금 필요한 건 " + J.ieyo(A.e) + ". " + A.s) + " " +
      (Z.v === "g" ? "그렇게 가면 마지막에는 " + Z.e + "에 닿아요. " + Z.s : Z.v === "h" ? "손쓰지 않고 두면 마지막엔 " + Z.e + " 쪽으로 기울어요. " + sents(Z.s)[0] : "그 끝에는 " + J.ga(Z.e) + " 기다리고 있어요. " + Z.s);
    var paras = [pastPara(r, P) + " " + nowOpen(r, P, N) + " " + N.s, why, futOpen(r, N, F) + " " + F.s, how,
      "" + N.e + "에서 출발해 " + J.ul(O.e) + " 넘어 " + J.ro(Z.e) + " 닫히는 이야기예요. " + A.a];
    return pack(lead(N, Z), paras, X, [[1, 6], [0, 1], [4, 5], [2], [3, 6], [1, 5, 6]]);
  }
  function bubbles(x) {
    var ss = sents(x.s).slice().sort(function (a, b) { return a.length - b.length; }), b = [x.e];
    if (ss[0]) b.push(ss[0].trim().replace(/[.!?]$/, ""));
    var a = String(x.a).replace(/^오늘은\s*/, "").replace(/[.!?]$/, "");
    if (a.length <= 24) b.push(a);
    return b;
  }
  function pack(ld, paras, X, M) {
    var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    return { kind: "talk3", leadLine: ld, text: [ld].concat(paras).join("\n"), html: '<p class="tk-lead"><strong>' + esc(ld) + "</strong></p>" + paras.map(function (p, i) { if (i === paras.length - 1) { var m = String(p).match(/^[^.!?]*[.!?]/); if (m) return '<p class="tk-end"><strong>' + esc(m[0]) + "</strong>" + esc(String(p).slice(m[0].length)) + "</p>"; } return "<p>" + esc(p) + "</p>"; }).join(""), parts: X, segs: [ld].concat(paras).map(function (p, i) { return { text: p, cards: (M || [])[i] || [] }; }), bubbles: X.map(bubbles) };
  }
  function assemble(D, cs, opt) { opt = opt || {}; if (!D || !cs) return null; if (cs.length === 3) return three(D, cs, opt); if (cs.length === 7) return seven(D, cs, opt); return null; }
  return { assemble: assemble, past: past, version: "talk-draft-3b" };
});
