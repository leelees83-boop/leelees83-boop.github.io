/* talk.js v2 — 한밤타로 3장·7장 "질문자 이야기" 리딩 (시안, 2026-12-28 님 피드백: 카드 설명 1 : 풀이 9)
   카드 뜻은 자리마다 한 마디(핵심 낱말)만. 나머지는 질문자의 하루로 옮긴 생활 비유 + 앞 카드와 이어지는 말 + 결론.
   흐름: 결론부터 → 지나온 밤·지금 → (7장: 숨은 사정·걸림돌) → 다가올 새벽 → (7장: 어떻게·마지막) → 결론과 오늘 할 일.
   데이터는 읽기만: tarot-v2-engine-78.json(생활 비유 life up/rev·키워드·결·실천 씨앗) + readings78.json(조언 한 줄). */
(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(); else root.HBTalk = f(); })(this, function () {
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  function last(w) { return String(w || "").trim().slice(-1).charCodeAt(0); }
  function bat(w) { var c = last(w); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; }
  function rieul(w) { var c = last(w); return c >= 0xac00 && (c - 0xac00) % 28 === 8; }
  var J = {
    ieyo: function (w) { return w + (bat(w) ? "이에요" : "예요"); },
    ro: function (w) { return w + (bat(w) && !rieul(w) ? "으로" : "로"); },
    ga: function (w) { return w + (bat(w) ? "이" : "가"); },
    eun: function (w) { return w + (bat(w) ? "은" : "는"); },
    ul: function (w) { return w + (bat(w) ? "을" : "를"); },
    wa: function (w) { return w + (bat(w) ? "과" : "와"); }
  };
  function first(t) { var m = String(t || "").match(/^[^.!?]*[.!?]/); return m ? m[0].trim() : String(t || "").trim(); }
  function rd(R, n) { var m = String(n).replace(/^완드 /, "완즈 "); for (var i = 0; i < R.length; i++) if (R[i].n === n || R[i].n === m) return R[i]; return null; }
  var GOOD = { "확장": 1, "조율": 1 }, HARD = { "방어": 1, "과잉": 1, "지연": 1 };
  function info(E, R, c) {
    var C = E.cards[c.name] || {}, ss = E.assembly.seven_story, k = ss.keywords[c.name] || { up: "", rev: "" }, l = ss.life[c.name] || { up: "", rev: "" };
    var pol = c.reversed ? C.polarity_reversed : C.polarity_upright, v = GOOD[pol] ? "good" : HARD[pol] ? "hard" : "turn";
    var ks = String(c.reversed ? k.rev : k.up).split(/\s*,\s*/);
    var d = rd(R, c.name);
    return { name: c.name, major: C.arcana === "major", rev: !!c.reversed, v: v, k: ks[0] || "", k2: ks[1] || ks[0] || "", life: c.reversed ? l.rev : l.up,
      idea: (C.idea_seeds && C.idea_seeds[0]) ? C.idea_seeds[0].replace(/\s+$/, "") + "세요." : "", adv: d && d.p["조언"] ? first(d.p["조언"]) : "" };
  }
  /* 카드 설명은 이 한 마디뿐 (비율 계산용으로 따로 표시) */
  function core(r, x, pos) {
    var s = x.major ? x.name + " 카드" + (x.rev ? "가 거꾸로, " : ", ") + J.ieyo(x.k) + "."
                    : (x.rev ? "거꾸로 나온 " : "") + x.k + "의 카드예요.";
    return { t: "card", s: s };
  }
  function pos(r, p) {
    var M = { "지나온 밤": ["먼저 지나온 밤.", "지나온 밤부터 볼게요."], "지금의 달": ["지금의 달.", "그리고 지금의 달."], "다가올 새벽": ["다가올 새벽.", "앞으로 다가올 새벽."],
      "숨은 변수": ["숨은 변수.", "안 보이던 숨은 변수."], "걸림돌": ["걸림돌.", "가는 길의 걸림돌."], "조언": ["조언 자리.", "조언."], "최종 흐름": ["최종 흐름.", "마지막, 최종 흐름."] };
    return say(pick(r, M[p] || [p + "."]));
  }
  function say(s) { return { t: "read", s: s }; }
  var TOP = {
    love: { who: "그 사람과의 이야기", mirror: "그 사람 앞에서도 이 모습이 그대로 비쳐요.", end: "두 사람 사이" },
    money: { who: "돈 이야기", mirror: "돈을 쓰고 모으는 습관에도 이 모습이 그대로 비쳐요.", end: "통장과 살림" },
    work: { who: "일 이야기", mirror: "일할 때도 이 모습이 그대로 나와요.", end: "일의 흐름" },
    relation: { who: "사람 사이 이야기", mirror: "사람들을 대할 때도 이 모습이 그대로 보여요.", end: "관계의 흐름" },
    today: { who: "요즘 하루 이야기", mirror: "그래서 요즘 하루의 기분도 여기서 정해져요.", end: "하루의 흐름" }
  };
  function past(r, x) {
    var L = x.life;
    if (x.v === "good") return pick(r, ["당신 이야기로 옮기면, 그동안 당신은 " + J.ieyo(L) + ". 그 시간 덕분에 지금 버틸 힘이 남아 있어요.", "돌아보면 그동안의 당신은 " + J.ieyo(L) + ". 그때 쌓아 둔 것이 지금 당신을 받쳐 주고 있어요."]);
    if (x.v === "hard") return pick(r, ["당신 이야기로 옮기면, 그동안 당신은 " + J.ieyo(L) + ". 겉으로는 괜찮은 척했어도 속은 꽤 지쳤을 거예요.", "돌아보면 그동안의 당신은 " + J.ieyo(L) + ". 그 무게를 혼자 들고 여기까지 온 거예요."]);
    return pick(r, ["돌아보면 그동안 당신은 " + J.ieyo(L) + ". 익숙하던 판이 한 번 크게 흔들렸던 시간이에요.", "당신 이야기로 옮기면, 지난 시간은 " + J.ieyo(L) + ". 그때부터 방향이 조금씩 바뀌기 시작했어요."]);
  }
  function link(r, a, b) {
    var K = a.v + ">" + b.v;
    var M = { "hard>good": ["그 시간을 지나, 지금은 숨이 좀 트였어요.", "다행히 그 무게가 지금은 많이 가벼워졌어요."], "good>hard": ["그런데 잘 오던 흐름이 지금 한 번 걸렸어요.", "그렇게 좋던 흐름이 요즘 들어 조금 막혔어요."],
      "hard>hard": ["그 무게가 아직 지금까지 이어지고 있어요.", "아쉽게도 그 마음이 지금도 다 풀리진 않았어요."], "good>good": ["그 좋은 기운이 지금까지 그대로 이어져요.", "그 흐름이 끊기지 않고 지금으로 이어졌어요."] };
    if (M[K]) return pick(r, M[K]);
    if (b.v === "turn") return pick(r, ["그리고 지금, 판이 바뀌는 문턱에 서 있어요.", "그 끝에서 지금은 새 방향이 열리려 하고 있어요."]);
    return pick(r, ["흔들렸던 판이 지금은 이렇게 자리를 잡아 가요.", "바뀐 흐름이 지금 이런 모습으로 내려앉았어요."]);
  }
  function now(r, x, T) {
    var a = pick(r, ["요즘 당신은 " + J.ieyo(x.life) + ".", "지금 당신을 한 장면으로 그리면 " + J.ieyo(x.life) + "."]) + " " + T.mirror;
    if (x.v === "hard") a += " " + pick(r, ["이건 당신이 약해서가 아니라, 그만큼 오래 애써 왔다는 뜻이에요.", "누구라도 이 자리에 서면 이렇게 돼요. 스스로를 탓할 일은 아니에요."]);
    else if (x.v === "good") a += " " + pick(r, ["이 기운은 아끼지 말고 써도 돼요.", "지금은 당신 쪽으로 바람이 불고 있어요."]);
    else a += " " + pick(r, ["불안해 보여도, 이런 때가 방향을 새로 잡기 가장 좋은 때예요.", "흔들리는 건 나쁜 신호가 아니라, 바뀔 준비가 됐다는 신호예요."]);
    return a;
  }
  function future(r, x) {
    if (x.v === "good") return pick(r, ["이 흐름대로 가면 머지않아 당신은 " + x.life + "에 닿게 돼요. 지금의 수고가 거기서 보답받아요.", "곧 당신에게 " + x.life + " 같은 날이 와요. 지금 애쓰는 게 헛되지 않아요."]);
    if (x.v === "hard") return pick(r, ["다만 이대로 두면 " + x.life + " 쪽으로 기울 수 있어요. 미리 알았으니 충분히 피할 수 있는 길이에요.", "그냥 흘러가게 두면 " + x.life + " 같은 날이 올 수 있어요. 그래서 지금 이 이야기를 하는 거예요."]);
    return pick(r, ["곧 " + x.life + " 같은 변화가 찾아와요. 낯설어도 그 문을 열어 두면 길이 넓어져요.", "머지않아 " + x.life + " 같은 일이 생겨요. 겁내기보다 올라타는 쪽이 당신에게 맞아요."]);
  }
  function verdict(f) { return f.v === "good" ? "결국 이 이야기는 좋은 쪽으로 닫혀요." : f.v === "hard" ? "결론은, 지금 손을 쓰면 끝이 달라진다는 거예요." : "결론은, 바뀌는 흐름을 겁내지 말고 올라타라는 거예요."; }
  function leadLine(n, f, T) {
    var h = n.v === "good" ? "지금의 " + J.ul(n.k) + " 잘 살리면" : n.v === "hard" ? "지금의 " + J.ul(n.k) + " 잘 넘기면" : "지금 " + n.k + "의 흐름을 잘 타면";
    if (f.v === "good") return "결론부터 말하면, " + h + " " + J.ro(f.k) + " 이어지는 흐름이에요.";
    if (f.v === "hard") return "결론부터 말하면, 지금의 " + J.ul(n.k) + " 그대로 두면 " + J.ro(f.k) + " 기울지만, 오늘 손쓰면 바뀌어요.";
    return "결론부터 말하면, " + T.end + "에 " + J.ro(f.k) + " 바뀌는 큰 전환이 와요.";
  }
  function action(r, x, topic) { var a = (topic === "today" || topic === "work") && x.idea ? x.idea : (x.adv || x.idea); return pick(r, ["그래서 오늘 해 볼 한 가지는 이거예요. ", "그러니 오늘은 이것 하나만 해 보세요. "]) + a; }

  function three(E, R, cs, o) {
    var r = rng(o.seed || 7), T = TOP[o.topic] || TOP.today, X = cs.map(function (c) { return info(E, R, c); }), P = ["지나온 밤", "지금의 달", "다가올 새벽"];
    var lead = leadLine(X[1], X[2], T);
    var paras = [
      [pos(r, P[0]), core(r, X[0], P[0]), say(past(r, X[0]))],
      [pos(r, P[1]), core(r, X[1], P[1]), say(link(r, X[0], X[1])), say(now(r, X[1], T))],
      [pos(r, P[2]), core(r, X[2], P[2]), say(future(r, X[2]))],
      [say("세 장을 이어 보면, " + J.ul(X[0].k) + " 지나 " + J.ul(X[1].k) + " 거쳐 " + J.ro(X[2].k) + " 가는 이야기예요. " + verdict(X[2])), say(action(r, X[1], o.topic))]
    ];
    return pack(lead, paras, X, P);
  }
  function seven(E, R, cs, o) {
    var r = rng(o.seed || 7), T = TOP[o.topic] || TOP.today, X = cs.map(function (c) { return info(E, R, c); });
    var P = ["지나온 밤", "지금의 달", "다가올 새벽", "조언", "숨은 변수", "걸림돌", "최종 흐름"];
    var lead = leadLine(X[1], X[6], T);
    var hid = X[4], ob = X[5], ad = X[3], fin = X[6];
    var hidS = pick(r, ["사실 지금 상황 뒤에는 " + hid.life + " 같은 사정이 숨어 있어요.", "당신 눈에 잘 안 보이지만, 그 밑에는 " + hid.life + " 같은 마음이 깔려 있어요."]) + " " +
      (hid.v === "good" ? "이건 당신 편이에요. 알고 나면 한결 든든해질 거예요." : hid.v === "hard" ? "이걸 알고 나면, 왜 그렇게 마음이 무거웠는지 이해될 거예요." : "이 숨은 흐름이 곧 겉으로 드러나면서 판을 바꿔요.");
    var obS = ob.v === "good" ? "좋은 기운도 지나치면 발목을 잡아요. " + J.eun(ob.life) + " 반가운 일 같지만, 거기에 너무 기대면 오히려 일이 늦어져요."
      : pick(r, ["당신이 " + ob.life + " 같은 순간, 일이 꼬이기 시작해요.", "가장 조심할 순간은 " + J.ieyo(ob.life) + ". 그때마다 흐름이 한 발씩 늦어져요."]) + " " + pick(r, ["이것만 알아차려도 절반은 넘은 거예요.", "알아차리는 순간부터 덜 걸려 넘어져요."]);
    var adS = ad.v === "hard" ? "반대로 " + ad.life + " 같은 모습만 피하면 돼요. 그 하나만 조심해도 길이 훨씬 수월해져요."
      : "당신이 " + ad.life + "처럼 움직이면 돼요. 거창한 각오보다 이런 작은 태도가 판을 바꿔요.";
    var finS = fin.v === "good" ? "그렇게 가면 마지막에는 " + fin.life + "에 닿아요. " + T.end + "가 지금보다 한결 환해져요."
      : fin.v === "hard" ? "손쓰지 않고 두면 마지막엔 " + fin.life + " 쪽으로 기울어요. 하지만 지금까지 본 걸 알고 움직이면 충분히 바꿀 수 있어요."
      : "그러면 마지막에는 " + fin.life + " 같은 새 장면이 열려요. 익숙한 것과 작별하는 만큼 새로운 자리가 생겨요.";
    var paras = [
      [say(J.ro(T.who) + " 일곱 장을 읽어 볼게요."), pos(r, P[0]), core(r, X[0], P[0]), say(past(r, X[0])), pos(r, P[1]), core(r, X[1], P[1]), say(link(r, X[0], X[1])), say(now(r, X[1], T))],
      [say("그런데 왜 이렇게 됐을까요."), pos(r, P[4]), core(r, hid, P[4]), say(hidS), pos(r, P[5]), core(r, ob, P[5]), say(obS)],
      [pos(r, P[2]), core(r, X[2], P[2]), say(future(r, X[2]))],
      [say("그럼 어떻게 하면 될까요."), pos(r, P[3]), core(r, ad, P[3]), say(adS), pos(r, P[6]), core(r, fin, P[6]), say(finS)],
      [say("일곱 장을 이으면, " + J.ul(X[1].k) + " 지나 " + J.ul(ob.k) + " 넘고 " + J.ro(fin.k) + " 닫히는 이야기예요. " + verdict(fin)), say(action(r, ad, o.topic))]
    ];
    return pack(lead, paras, X, P);
  }
  function pack(lead, paras, X, P) {
    var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    var cardChars = 0, readChars = lead.length;
    paras.forEach(function (p) { p.forEach(function (q) { if (q.t === "card") cardChars += q.s.length; else readChars += q.s.length; }); });
    var text = [lead].concat(paras.map(function (p) { return p.map(function (q) { return q.s; }).join(" "); })).join("\n");
    var html = "<p><strong>" + esc(lead) + "</strong></p>" + paras.map(function (p) { return "<p>" + p.map(function (q) { return q.t === "card" ? '<span class="tk-c">' + esc(q.s) + "</span>" : esc(q.s); }).join(" ") + "</p>"; }).join("");
    var cardLines = X.map(function (x, i) { return P[i] + " · " + x.k + " — " + x.life; });
    return { kind: "talk", leadLine: lead, text: text, html: html, cardLines: cardLines, ratio: { card: cardChars, read: readChars } };
  }
  function assemble(E, R, cs, opt) { opt = opt || {}; if (!E || !R || !cs) return null; if (cs.length === 3) return three(E, R, cs, opt); if (cs.length === 7) return seven(E, R, cs, opt); return null; }
  return { assemble: assemble, version: "talk-draft-2" };
});
