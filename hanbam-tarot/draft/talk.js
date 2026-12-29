/* talk.js (live 2026-12-28 님 "적용해", 시안 3-6) — 한밤타로 3장·7장 "질문자 이야기" 리딩 (시안, 2026-12-28 님 피드백: 카드 설명 0, 틀 문장 없이 의미 있게 이어지게)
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
    eun: function (w) { return w + (bat(w) ? "은" : "는"); }, ira: function (w) { return w + (bat(w) ? "이라는" : "라는"); } };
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
  function get(D, c, lens) { var x = D[c.i] && D[c.i][c.reversed ? "r" : "u"] && D[c.i][c.reversed ? "r" : "u"][lens]; if (!x) return null; return { v: x[0], e: x[1], s: x[2], a: x[3], k: x[4] || x[1].trim().split(/\s+/).pop(), k2: x[7] || "", i: c.i, rev: !!c.reversed, n: x[5] || "", z: x[6] || "", maj: c.i < 22 }; }

  /* 2026-12-28 님 "끼워넣기 전부 풀어서쓰기로 … 스토리 흐름을 타고가도록 / 억지로 짜맞추지 말고 중간중간 한단어씩":
     카드 말(e)을 틀에 끼워 넣지 않는다. 이어 주는 말은 앞뒤 분위기만 잇고, 내용은 카드마다 풀어 쓴 상황 문장(s)·지금 모습(n)·끝 모습(z)이 말한다.
     말풍선 단어(k)는 그 카드 첫 문장 안에 원래 있는 말이라, 이야기가 그 단어에 닿는 순간 카드가 빛난다.
     12-29 님 "한 카드당 여러 개 키워드 꺼내서 써도 돼": 카드마다 두 번째 키워드(k2, 그 카드 문장 안에 원래 있는 말)를 더 둬서, 이야기가 거기 닿을 때 카드 색으로 한 번 더 짚는다. 끼워 넣지 않고 원래 문장 그대로. 말풍선은 한 단어(k) 그대로. */
  function pastPara(r, x) {
    var o = x.v === "g" ? pick(r, ["돌아보면, 그동안 당신 곁엔 좋은 흐름이 있었어요. ", "그동안 당신, 꽤 잘해 왔어요. "])
      : x.v === "h" ? pick(r, ["그동안 많이 버거웠죠. ", "솔직히 그동안 쉽지 않았잖아요. "])
      : pick(r, ["그동안 당신은 큰 고비 하나를 지나왔어요. ", "그동안 판이 한 번 크게 흔들렸죠. "]);
    return o + sents(x.s).map(past).join(" ");
  }
  function nowOpen(r, p, n) {
    var K = p.v + n.v;
    if (K === "hg") return pick(r, ["그 무거운 시간을 버텨 냈기 때문에, 지금은 달라졌어요.", "버틴 시간이 헛되지 않았어요. 지금은 이래요."]);
    if (K === "gh") return pick(r, ["그런데 지금, 제 눈엔 걸리는 게 하나 보여요.", "잘 오다가, 지금 한 군데서 딱 걸려 있죠."]);
    if (K === "hh") return pick(r, ["숨 돌릴 틈도 없이, 지금도 쉽지 않죠.", "아직 다 풀리지도 않았는데, 지금 또 하나가 얹혀 있어요."]);
    if (K === "gg") return pick(r, ["그 기세 그대로예요.", "흐름이 안 꺾였어요. 지금도 당신 편이에요."]);
    if (n.v === "t") return pick(r, ["그리고 지금, 판이 통째로 바뀌는 한가운데에 있어요.", "그리고 지금, 당신은 막 문턱을 넘고 있어요."]);
    return pick(r, ["크게 한 번 뒤집힌 그 자리에서, 지금 새 흐름이 시작되고 있어요.", "판이 바뀐 그 자리에서, 지금 당신은 성큼 움직이고 있어요."]);
  }
  function futOpen(r, n, f) {
    var K = n.v + f.v;
    if (K === "gg") return pick(r, ["이 기세면, 곧 이런 일이 와요.", "이대로 가면, 앞으로는 이래요."]);
    if (K === "hg") return pick(r, ["이 고비 하나만 넘기면 돼요. 그 끝엔 이런 장면이 기다려요.", "조금만 더 가 보세요. 곧 이렇게 바뀌어요."]);
    if (K === "gh") return "그런데 여기서 마음 놓으면 안 돼요. 방심하면 이렇게 꺾일 수 있어요.";
    if (K === "hh") return "이 흐름을 지금 끊지 않으면, 한동안 이렇게 이어져요.";
    if (f.v === "t") return "그리고 머지않아, 판이 바뀌어요.";
    return "흐름이 한 번 뒤집히고 나면, 이렇게 펼쳐져요.";
  }
  /* 맨 위 굵은 한 줄: 결말을 미리 말하지 않고 끝까지 듣게 만드는 한마디 */
  function lead(r, f) {
    if (f.v === "g") return pick(r, ["이번 판, 끝이 좋아요. 처음부터 천천히 들어 보세요.", "결말이 마음에 들 거예요. 이야기부터 시작할게요."]);
    if (f.v === "h") return pick(r, ["이대로 두면 안 되는 흐름이에요. 그런데 뒤집을 방법이 있어요.", "조심해야 할 판이에요. 대신 길도 같이 보여요."]);
    return pick(r, ["판이 통째로 바뀌는 순간이 오고 있어요.", "이번 판은 끝에서 크게 뒤집혀요."]);
  }
  /* n(…있어요.)를 이어 말하기: 있었죠 / 있죠 */
  function recap(x, was) { var t = String(x.n || "").trim(); if (!/있어요\.$/.test(t)) return ""; return (was ? "그동안 " : "지금은 ") + t.replace(/있어요\.$/, was ? "있었죠." : "있죠."); }
  /* 마지막 한 방: 처음 장의 모습을 한 번 짚고, 굵은 결론(끝 장의 z)이 맨 끝에서 터진다 */
  function finale(r, s, f, key, X, big, w) {
    var was = w === "past", rc = recap(s, was), t, p, z = String(f.z || "").trim();
    if (f.v === "g" && s.v !== "g") { p = "지금 버티고 있는 그 자리, 거기가 바로 판이 뒤집히기 직전이에요."; t = pick(r, ["그런데 결국, ", "그 시간을 지나고 나면, 결국 "]) + z; }
    else if (f.v === "g") { p = "망설이지 마세요. 밀고 갈수록, 결과는 생각보다 훨씬 크게 돌아와요."; t = pick(r, ["그 흐름 그대로 가면, 결국 ", "그래서 결국, "]) + z; }
    else if (f.v === "h") { p = "솔직히 말할게요. 이대로면 " + z + " " + (key ? "그런데 열쇠는 이미 당신 손에 있어요." : "그런데 아직 늦지 않았어요."); t = pick(r, ["판을 뒤집을 힘은, 지금 이 순간 당신 손에 있어요.", "오늘 당신이 먼저 움직이면, 이 흐름은 반드시 바뀌어요."]); }
    else { p = "끝처럼 보이죠? 그게 진짜 시작이에요."; t = "그리고 머지않아, " + z; }
    var m = X.filter(function (x) { return x.maj; }).length;
    if (m >= big) p += " 이건 그냥 스쳐 가는 일이 아니에요. 삶의 큰 줄기가 움직이고 있어요.";
    if (!z && f.v !== "h") t = "이 흐름, 끝까지 당신 편이에요.";
    return { text: (rc ? rc + " " : "") + p + " " + t, bold: t };
  }

  /* 12-29 님 "앞에 나온 카드에 따라서 마지막 카드가 영향을 받는 시스템" (시안):
     마지막 카드 앞에 나온 카드들의 결(좋음 g +1 / 버거움 h -1 / 전환 t 0), 메이저 수, 같은 슈트, 역방향을 세서
     마지막 카드를 어떤 무게로 읽을지 정한다. 카드 말은 끼워 넣지 않고, 이어 주는 말과 결론의 세기만 바뀐다.
     kind: seal(좋은 흐름이 좋은 끝을 굳힘) · earn(버거운 길 끝에 얻는 좋은 끝) · lift(좋은 흐름이 버거운 끝을 받쳐 줌)
           warn(버거움이 쌓여 끝까지 밀려옴) · turn(전환 카드) · even(앞이 섞임) */
  var POS3 = ["지나온 밤", "지금의 달", "다가올 새벽"], POS7 = ["지나온 밤", "지금의 달", "다가올 새벽", "조언", "숨은 변수", "걸림돌", "최종 흐름"];
  function suitOf(i) { if (i < 22) return "M"; if (i < 62) return "WCSP".charAt(Math.floor((i - 22) / 10)); return "WCSP".charAt(Math.floor((i - 62) / 4)); }
  function fate(r, X, P) {
    var F = X[X.length - 1], prev = X.slice(0, -1), sc = 0, maj = 0, rev = 0;
    prev.forEach(function (x) { sc += x.v === "g" ? 1 : x.v === "h" ? -1 : 0; if (x.maj) maj++; if (x.rev) rev++; });
    var n = prev.length, big = n >= 6 ? 2 : 1, kind;
    if (F.v === "t") kind = "turn";
    else if (F.v === "g") kind = sc >= big ? "seal" : sc <= -big ? "earn" : "even";
    else kind = sc >= big ? "lift" : sc <= -big ? "warn" : "even";
    /* 같은 결(슈트)이 앞에 나왔으면 그 자리 이름으로 이어 줌 — 자리 이름은 이야기의 일부라 끼워 넣기가 아님 */
    var fs = suitOf(F.i), echo = -1;
    if (fs !== "M") for (var k = 0; k < prev.length; k++) if (suitOf(prev[k].i) === fs) { echo = k; break; }
    var SW = { W: "그 불씨가", C: "그 마음이", S: "그 날 선 생각이", P: "그 현실 문제가" };
    var heavy = maj >= Math.ceil(n / 2), shaky = F.rev && rev <= n / 3;
    var lead = {
      seal: ["앞에서 쌓아 온 좋은 흐름이 그대로 끝까지 밀어줘요.", "여기까지 온 기운이 하나도 새지 않고 마지막에 모여요."],
      earn: ["쉽지 않은 길이었죠. 그래서 마지막 장이 더 값져요.", "그 버거운 시간을 다 지나온 사람한테만 이런 끝이 와요."],
      lift: ["마지막 장은 조금 무거워요. 그런데 앞에서 쌓은 게 있어서, 생각보다 훨씬 가볍게 지나가요.", "끝에 고비가 하나 보여요. 다행히 앞의 흐름이 든든하게 받쳐 주고 있어요."],
      warn: ["솔직히 앞에서부터 무게가 계속 쌓여 왔어요. 이대로면 그 무게가 끝까지 밀려와요.", "여기까지 버거운 장면이 이어졌죠. 그 흐름이 마지막 장까지 닿아 있어요."],
      turn: ["그리고 이 모든 이야기가 마지막에 한 번 크게 뒤집혀요.", "마지막 장은 판을 바꾸는 카드예요. 앞의 흐름이 여기서 새로 짜여요."],
      even: ["좋은 장면과 버거운 장면이 섞여 왔죠. 그래서 마지막은 당신 손에 달려 있어요.", "앞의 흐름이 한쪽으로 기울지 않았어요. 마지막 장이 어느 쪽으로 갈지는 지금 고를 수 있어요."]
    }[kind];
    var pre = pick(r, lead);
    if (echo >= 0 && kind !== "turn") pre += " " + P[echo] + "에서 보였던 " + SW[fs].slice(2) + " 마지막에 다시 돌아와요.";
    if (shaky) pre += " 마지막 장이 살짝 기울어 있지만, 앞이 단단해서 금방 바로 서요.";
    return { kind: kind, score: sc, echo: echo, heavy: heavy, pre: pre };
  }
  function fateBold(r, f, F) {
    var z = String(F.z || "").trim();
    if (f.kind === "seal") return pick(r, ["그래서 결국, ", "그 흐름 그대로, 결국 "]) + z;
    if (f.kind === "earn") return pick(r, ["그 시간을 지나고 나면, 결국 ", "돌고 돌아서, 결국 "]) + z;
    if (f.kind === "lift") return pick(r, ["그래도 걱정 마세요. 이 고비는 당신이 쌓아 온 걸로 충분히 넘어요.", "끝의 고비는 짧아요. 당신이 쌓아 온 게 그보다 훨씬 커요."]);
    if (f.kind === "warn") return pick(r, ["판을 뒤집을 힘은, 지금 이 순간 당신 손에 있어요.", "오늘 당신이 먼저 움직이면, 이 흐름은 반드시 바뀌어요."]);
    if (f.kind === "turn") return "그리고 머지않아, " + z;
    return F.v === "g" ? "한 걸음만 더 가면, 결국 " + z : "어느 쪽으로 갈지, 오늘 당신이 고를 수 있어요.";
  }

  /* 맨 위 한 줄과 마지막 문단도 앞 카드의 흐름(fate)을 따름: 앞이 든든하면 버거운 끝도 '짧은 고비'로, 앞이 무거우면 좋은 끝도 '어렵게 얻은 끝'으로 */
  function leadF(r, f) {
    return pick(r, {
      seal: ["이번 판, 끝이 좋아요. 처음부터 천천히 들어 보세요.", "결말이 마음에 들 거예요. 이야기부터 시작할게요."],
      earn: ["쉽지 않은 길인데, 끝은 따뜻해요. 끝까지 들어 보세요.", "돌아가는 길이지만, 그 끝에 좋은 게 기다려요."],
      lift: ["끝에 작은 고비가 하나 있어요. 그런데 걱정할 만큼은 아니에요.", "흐름은 당신 편이에요. 마지막에 한 번만 조심하면 돼요."],
      warn: ["이대로 두면 안 되는 흐름이에요. 그런데 뒤집을 방법이 있어요.", "조심해야 할 판이에요. 대신 길도 같이 보여요."],
      turn: ["판이 통째로 바뀌는 순간이 오고 있어요.", "이번 판은 끝에서 크게 뒤집혀요."],
      even: ["좋은 장면도 버거운 장면도 있어요. 끝은 당신이 고를 수 있어요.", "아직 어느 쪽으로도 정해지지 않은 판이에요. 그래서 더 잘 들어 보세요."]
    }[f.kind]);
  }
  function finaleF(r, s, F, X, big, w, f) {
    var rc = recap(s, w === "past"), z = String(F.z || "").trim(), p;
    p = { seal: "망설이지 마세요. 밀고 갈수록, 결과는 생각보다 훨씬 크게 돌아와요.",
          earn: "지금 버티고 있는 그 자리, 거기가 바로 판이 뒤집히기 직전이에요.",
          lift: "이 관계는 한 번 흔들린다고 무너질 사이가 아니에요.",
          warn: "솔직히 말할게요. 이대로면 " + z + " 그런데 아직 늦지 않았어요.",
          turn: "끝처럼 보이죠? 그게 진짜 시작이에요.",
          even: F.v === "g" ? "흐름은 반반이었지만, 끝은 당신 쪽으로 기울고 있어요." : "이대로면 " + z + " 그런데 그 방향은 아직 정해지지 않았어요." }[f.kind];
    if (X.filter(function (x) { return x.maj; }).length >= big) p += " 이건 그냥 스쳐 가는 일이 아니에요. 삶의 큰 줄기가 움직이고 있어요.";
    var t = fateBold(r, f, F);
    return { text: (rc ? rc + " " : "") + p + " " + t, bold: t };
  }
  function three(D, cs, o) {
    var r = rng(o.seed || 7), L = LENS[o.topic] || "D", X = cs.map(function (c) { return get(D, c, L); });
    if (X.some(function (x) { return !x; })) return null;
    var P = X[0], N = X[1], F = X[2];
    var ft = fate(r, X, POS3);
    var paras = [pastPara(r, P), nowOpen(r, P, N) + " " + N.s, ft.pre + " " + (ft.kind === "lift" ? sents(F.s)[0] : F.s)];
    var fin = finaleF(r, P, F, X, 2, "past", ft); paras.push(fin.text);
    var out = pack(leadF(r, ft), paras, X, fin.bold, [[1, 2], [0], [1], [2], [0, 2]]); out.fate = ft; return out;
  }
  function seven(D, cs, o) {
    var r = rng(o.seed || 7), L = LENS[o.topic] || "D", X = cs.map(function (c) { return get(D, c, L); });
    if (X.some(function (x) { return !x; })) return null;
    var P = X[0], N = X[1], F = X[2], A = X[3], H = X[4], O = X[5], Z = X[6];
    var why = "이건 겉으로 잘 안 보이는 얘긴데요, 이 모든 흐름 밑에 깔린 게 하나 있어요. " + H.s + " " +
      (O.v === "g" ? "또 하나. " + sents(O.s)[0] + " 그런데 여기에 너무 기대진 마세요. 오히려 걸음이 무거워져요." : "그리고 당신 발을 자꾸 거는 게 하나 있어요. " + O.s);
    var how = (A.v === "h" ? "그래서 지금 가장 조심해야 할 게 있어요. " + sents(A.s)[0] : "그래서 지금 당신이 꼭 붙잡아야 할 게 있어요. " + A.s) + " " +
      (A.v === "h" ? "그것만 조심하면 돼요." : "그렇게만 가면 돼요.");
    var ft = fate(r, X, POS7);
    var last = ft.pre + " " + (ft.kind === "lift" || ft.kind === "warn" ? sents(Z.s)[0] : Z.s);
    var paras = [pastPara(r, P) + " " + nowOpen(r, P, N) + " " + N.s, why, futOpen(r, N, F) + " " + F.s, how, last];
    var fin = finaleF(r, N, Z, X, 3, "now", ft); paras.push(fin.text);
    var out = pack(leadF(r, ft), paras, X, fin.bold, [[1, 6], [0, 1], [4, 5], [2], [3], [6], [1, 6]]); out.fate = ft; return out;
  }
  function bubbles(x) { return [x.k]; }
  function pack(ld, paras, X, endBold, M) {
    var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    return { kind: "talk3", leadLine: ld, text: [ld].concat(paras).join("\n"), html: '<p class="tk-lead"><strong>' + esc(ld) + "</strong></p>" + paras.map(function (p, i) { if (i === paras.length - 1 && endBold) { var q = String(p), at = q.lastIndexOf(endBold); if (at >= 0) return '<p class="tk-end">' + esc(q.slice(0, at)) + "<strong>" + esc(endBold) + "</strong></p>"; } return "<p>" + esc(p) + "</p>"; }).join(""), parts: X, endBold: endBold, segs: [ld].concat(paras).map(function (p, i) { return { text: p, cards: (M || [])[i] || [] }; }), bubbles: X.map(bubbles) };
  }

  /* 카드판: 지금 읽는 문단의 카드가 위로 뜨며 커지고 그 카드 색으로 빛남, 카드 그림 바로 위에 한 단어 말풍선(최대 2개).
     root 안: .tk-row > figure[data-k][data-kw][style=--c] > .tk-cw > img + figcaption, .tk-bz(말풍선 층), .tk-seg[data-i][data-c] */
  function board(A) {
    if (!A || A.__tk) return; A.__tk = 1;
    var row = A.querySelector(".tk-row"), bi = A.querySelector(".tk-bz"), figs = [].slice.call(A.querySelectorAll(".tk-row figure")), segs = [].slice.call(A.querySelectorAll(".tk-seg")), n = figs.length, cur = -1, sw = 0, hold = 0;
    if (!row || !bi || !n || !segs.length) return;
    var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    function isPC() { return matchMedia("(min-width:1100px)").matches && A.offsetWidth >= 820; }
    function cardsOf(i) { var c = segs[i].getAttribute("data-c"); return c ? c.split(",").map(Number) : []; }
    function lay(cs) {
      var pc = isPC(), S = n === 7 ? (pc ? 1.3 : 1.6) : (pc ? 1.22 : 1.28), w = figs[0].offsetWidth, d = w * (S - 1) / 2 + 3, cols = n === 7 && pc ? 4 : n;
      figs.forEach(function (f, j) {
        var on = cs.indexOf(j) >= 0, dx = 0;
        cs.forEach(function (i) { if (i === j) return; if (Math.floor(j / cols) !== Math.floor(i / cols)) return; var g = Math.abs(j - i); if (g === 1) dx += (j > i ? 1 : -1) * d * (on ? 1 : 1.05); else if (g === 2 && !on) dx += (j > i ? 1 : -1) * d * .45; });
        if (on && cs.length === 1) dx = 0;
        var col = j % cols; if (on && n === 7) { var g2 = w * (S - 1) / 2; if (col === 0) dx = Math.max(dx, g2); if (col === cols - 1 || j === n - 1) dx = Math.min(dx, -g2); }
        var cw = f.firstElementChild; cw.style.setProperty("--dx", dx.toFixed(1) + "px"); cw.style.setProperty("--dy", on ? (-w * .12).toFixed(1) + "px" : "0px"); cw.style.setProperty("--s", on ? S : 1); f.classList.toggle("on", on);
      });
    }
    function place(cs) {
      var html = "", list = cs.slice(0, 2).sort(function (a, b) { return a - b; });
      list.forEach(function (k) { var f = figs[k]; html += '<span class="tk-bb" data-k="' + k + '" style="--c:' + f.style.getPropertyValue("--c") + '">' + esc(f.getAttribute("data-kw") || "") + "</span>"; });
      bi.innerHTML = html;
      var o = bi.getBoundingClientRect(), W = o.width, bl = [].slice.call(bi.children), need = 0;
      bl.forEach(function (b) { var k = +b.getAttribute("data-k"), ir = figs[k].querySelector("img").getBoundingClientRect(), cx = ir.left - o.left + ir.width / 2, bw = b.offsetWidth, bh = b.offsetHeight; b._cx = cx; b._w = bw; b._x = Math.max(0, Math.min(cx - bw / 2, W - bw)); b._top = ir.top - o.top - bh - 12; need = Math.min(need, b._top); });
      if (bl.length === 2) { var a = bl[0], c = bl[1], ov = a._x + a._w + 6 - c._x; if (ov > 0) { a._x = Math.max(0, a._x - ov / 2); c._x = Math.min(W - c._w, a._x + a._w + 6); } }
      bl.forEach(function (b) { b.style.left = b._x + "px"; b.style.top = b._top + "px"; b.style.setProperty("--tx", Math.max(14, Math.min(b._w - 14, b._cx - b._x)) + "px"); });
      if (need < 0) { row.style.paddingTop = (parseFloat(getComputedStyle(row).paddingTop) - need + 4) + "px"; setTimeout(function () { place(cs); }, 320); }
    }
    function show(i, force) { if (i === cur && !force) return; cur = i; var cs = cardsOf(i); segs.forEach(function (s, j) { s.classList.toggle("on", j === i); }); lay(cs); clearTimeout(sw); bi.style.opacity = "0"; sw = setTimeout(function () { place(cs); bi.style.opacity = "1"; }, 460); }
    show(0, true);
    addEventListener("resize", function () { var c = cur; cur = -1; show(c, true); });
    var lock = false;
    segs.forEach(function (s, i) { s.addEventListener("click", function () { if (lock) return; hold = Date.now(); show(i); }); });
    A.__tkCtl = { show: function (i) { show(i); }, lock: function (v) { lock = !!v; hold = Date.now(); }, segs: segs, board: A.querySelector(".tk-board") };
    if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { if (lock || Date.now() - hold < 900) return; es.forEach(function (e) { if (e.isIntersecting) show(+e.target.getAttribute("data-i")); }); }, { rootMargin: "-55% 0px -40% 0px" }); segs.forEach(function (s) { io.observe(s); }); }
  }
  function assemble(D, cs, opt) { opt = opt || {}; if (!D || !cs) return null; if (cs.length === 3) return three(D, cs, opt); if (cs.length === 7) return seven(D, cs, opt); return null; }
  return { assemble: assemble, board: board, past: past, version: "talk-6-fate" };
});
