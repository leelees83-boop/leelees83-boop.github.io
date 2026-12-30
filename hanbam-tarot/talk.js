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
  function get(D, c, lens) { var x = D[c.i] && D[c.i][c.reversed ? "r" : "u"] && D[c.i][c.reversed ? "r" : "u"][lens]; if (!x) return null; return { v: x[0], e: x[1], s: x[2], a: x[3], k: x[4] || x[1].trim().split(/\s+/).pop(), k2: x[7] || "", k3: x[8] || "", i: c.i, rev: !!c.reversed, n: x[5] || "", z: x[6] || "", maj: c.i < 22 }; }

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
    if (false) pre += " " + P[echo] + "에서 보였던 " + SW[fs].slice(2) + " 마지막에 다시 돌아와요.";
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

  /* 12-29 님 "단서가 누적되면서 카드 상성에 의한 희노애락이 더해져서 후반으로 갈수록 이야기가 풍성해졌으면": (시안)
     카드마다 감정 하나(희·노·애·락)를 단서로 남기고, 카드끼리 상성(원소: 불 완드·물 컵·바람 소드·흙 펜타클.
     같은 원소·불↔바람·물↔흙 = 서로 북돋움 / 불↔물·바람↔흙 = 부딪침 / 메이저는 그대로 얹힘)으로 이어 준다.
     문단이 지날수록 쌓인 감정을 한 줄씩 더 짚어서, 뒤로 갈수록 이야기가 두꺼워진다. 카드 말은 끼워 넣지 않음(감정 이름은 이어 주는 말). */
  /* 12-29 님 수정: 희노애락 감정 단서 삭제. 쌓이는 마음은 카드 자체의 결(밝음 g · 무거움 h · 흔들림 t)과 상성에서만 나온다. */
  var TONE = { g: "환한 마음", h: "무거운 마음", t: "흔들리는 마음" };
  function emo(x) { var v = x.v === "g" || x.v === "h" ? x.v : "t"; return { k: v, w: TONE[v] }; }
  function aff(a, b) { var A = suitOf(a.i), B = suitOf(b.i); if (A === "M" || B === "M") return 0; if (A === B) return 1; var f = { WS: 1, SW: 1, CP: 1, PC: 1, WC: -1, CW: -1, SP: -1, PS: -1 }; return f[A + B] || 0; }
  function eul(w) { var c = w.charCodeAt(w.length - 1) - 44032; return c >= 0 && c < 11172 && c % 28 ? "이" : "가"; }
  function ul(w) { var c = w.charCodeAt(w.length - 1) - 44032; return c >= 0 && c < 11172 && c % 28 ? "을" : "를"; }
  function wa(w) { var c = w.charCodeAt(w.length - 1) - 44032; return c >= 0 && c < 11172 && c % 28 ? "과" : "와"; }
  function pairLine(r, a, b, pa, pb) {
    var ea = emo(a).w, eb = emo(b).w, f = aff(a, b);
    if (f > 0) return pick(r, [pa + "의 흐름과 " + pb + "이 같은 결이라, 서로 힘을 실어 줘요.", pa + "의 흐름이 " + pb + "을 뒤에서 밀어 주고 있어요."]);
    if (f < 0) return pick(r, [pa + "의 흐름과 " + pb + "이 결이 달라서, 마음이 자꾸 엇갈려요.", pa + "의 흐름과 " + pb + "이 서로 부딪치고 있죠."]);
    if (ea === eb) return pa + "의 " + ea + eul(ea) + " " + pb + "까지 그대로 이어져요.";
    return pa + "의 " + ea + " 위에 " + pb + "의 " + eb + eul(eb) + " 조용히 얹혀 있어요.";
  }

  function listW(L) { var u = []; L.forEach(function (w) { if (u.indexOf(w) < 0) u.push(w); }); return u; }
  function domK(xs) { var c = { g: 0, h: 0, t: 0 }; xs.forEach(function (x) { c[emo(x).k]++; }); var best = "g"; for (var k in c) if (c[k] > c[best]) best = k; return { k: best, n: c[best], c: c }; }
  var KW = { g: "환한 쪽", h: "무거운 쪽", t: "흔들리는 쪽" };
  function mixLine(r, xs) { var up = 0, dn = 0; xs.forEach(function (x) { if (emo(x).k === "g") up++; else dn++; });
    if (up && dn) return pick(r, ["웃고 싶은 마음과 아픈 마음이 한 가슴 안에 같이 살고 있어요.", "좋은 마음과 버거운 마음이 한 자리에서 서로 손을 잡고 있어요."]);
    if (up) return pick(r, ["마음 곳곳이 환하게 데워져 있어요.", "어디를 봐도 따뜻한 마음이 깔려 있어요."]);
    return pick(r, ["마음 한쪽이 오래 젖어 있었죠.", "말은 안 했지만, 꽤 오래 버텨 온 마음이에요."]); }
  function arcLine(xs) {
    var ro = function (x) { var c = x.charCodeAt(x.length - 1) - 44032; return c >= 0 && c < 11172 && c % 28 ? "으로" : "로"; };
    var first = emo(xs[0]).w, last = emo(xs[xs.length - 1]).w, mid = listW(xs.slice(1, -1).map(function (x) { return emo(x).w; })).filter(function (x) { return x !== first && x !== last; });
    var midS = mid.length ? mid.map(function (x, k) { return k < mid.length - 1 ? x + wa(x) : x; }).join(" ") : "";
    if (first === last) return mid.length ? "처음엔 " + first + ro(first) + " 시작해서, " + midS + ul(mid[mid.length - 1]) + " 지나, 다시 " + last + ro(last) + " 돌아와요." : "처음부터 끝까지 " + last + " 하나로 이어진 이야기예요.";
    return "처음엔 " + first + ro(first) + " 시작해서, " + (midS ? midS + ul(mid[mid.length - 1]) + " 지나, " : "") + "마지막엔 " + last + "에 닿아요.";
  }
  function finAff(r, prev, F) { var s = 0; prev.forEach(function (x) { s += aff(x, F); }); if (s >= 2) return "앞의 마음들이 마지막 장과 같은 결이라, 끝이 더 진하게 와요."; if (s <= -2) return "앞의 마음들과 마지막 장이 부딪쳐서, 끝에서 마음이 한 번 크게 출렁여요."; return ""; }
  /* 12-29 님 "키워드 1~3개 가변": 무게 있는 카드(메이저·지금·최종)는 최대 3개, 흔들리는 카드는 1개, 나머지 2개. 키워드는 모두 그 카드 문장 안에 있는 말. */
  function kws(x, heavy) { var a = [x.k]; if (x.v !== "t" && x.k2) a.push(x.k2); if (heavy && x.k3 && x.v !== "t") a.push(x.k3); return a.filter(function (w, i) { return w && a.indexOf(w) === i; }); }
  function three(D, cs, o) {
    var r = rng(o.seed || 7), L = LENS[o.topic] || "D", X = cs.map(function (c) { return get(D, c, L); });
    if (X.some(function (x) { return !x; })) return null;
    var P = X[0], N = X[1], F = X[2];
    var ft = fate(r, X, POS3);
    var fa = finAff(r, [P, N], F);
    var paras = [pastPara(r, P), nowOpen(r, P, N) + " " + N.s + " " + pairLine(r, P, N, "그동안", "지금"), ft.pre + " " + (ft.kind === "lift" ? sents(F.s)[0] : F.s) + " " + arcLine(X) + (fa ? " " + fa : "")];
    var fin = finaleF(r, P, F, X, 2, "past", ft); paras.push(fin.text);
    var out = pack(leadF(r, ft), paras, X, fin.bold, [[1, 2], [0], [1], [2], [0, 2]]); out.fate = ft; out.kw = X.map(function (x, i) { return kws(x, x.maj || i === 1 || i === 2); }); return out;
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
    /* 감정 단서가 쌓이는 순서 = 읽는 순서: 지나온 밤 → 지금의 달 → 숨은 변수·걸림돌 → 다가올 새벽 → 조언 → 최종 흐름 */
    var c1 = pairLine(r, P, N, "그동안", "지금");
    var w4 = listW([P, N, H, O].map(function (x) { return emo(x).w; })), nw = [emo(H).w, emo(O).w].filter(function (x, k, a) { return a.indexOf(x) === k && [emo(P).w, emo(N).w].indexOf(x) < 0; }),
      c2 = (nw.length ? "여기에 " + nw.map(function (x, k) { return k < nw.length - 1 ? x + wa(x) : x; }).join(" ") + "까지 더해졌어요. " : "보이지 않는 곳에서도 같은 마음이 흐르고 있어요. ") + mixLine(r, [P, N, H, O]);
    var d5 = domK([P, N, H, O, F]), c3 = pick(r, ["이렇게 쌓인 마음이, 지금 당신을 " + KW[d5.k] + "으로 데려가고 있어요.", "한 장 한 장 쌓인 마음이 모여서, 결국 " + KW[d5.k] + "으로 기울어요."]);
    var c4 = aff(A, F) < 0 ? "다만 이 조언은 다가올 흐름과 결이 달라서, 마음먹고 지켜야 해요." : aff(A, F) > 0 ? "이 조언은 다가올 흐름과 같은 결이라, 따르기만 해도 힘이 붙어요." : "";
    last += " " + arcLine([P, N, H, O, F, A, Z]) + (finAff(r, [P, N, H, O, F, A], Z) ? " " + finAff(r, [P, N, H, O, F, A], Z) : "");
    var paras = [pastPara(r, P) + " " + nowOpen(r, P, N) + " " + N.s + " " + c1, why + " " + c2, futOpen(r, N, F) + " " + F.s + " " + c3, how + (c4 ? " " + c4 : ""), last];
    var fin = finaleF(r, N, Z, X, 3, "now", ft); paras.push(fin.text);
    var out = pack(leadF(r, ft), paras, X, fin.bold, [[1, 6], [0, 1], [4, 5], [2], [3], [6], [1, 6]]); out.fate = ft; out.kw = X.map(function (x, i) { return kws(x, x.maj || i === 1 || i === 6); }); return out;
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
    /* 12-30 님: 읽어주기 버튼을 양끝으로 빼고, 읽는 카드를 지금의 약 두 배로. 빛나는 카드끼리는 겹치지 않게 줄 안에 나란히, 나머지는 조금만 비켜남 */
    function lay(cs) {
      var pc = isPC(), S1 = n === 7 ? (pc ? 1.6 : 2.8) : (pc ? 1.6 : 2.0), w = figs[0].offsetWidth, cols = n === 7 && pc ? 4 : n, gap = 6;
      var rs = getComputedStyle(row), L0 = parseFloat(rs.paddingLeft) || 0, R0 = row.clientWidth - (parseFloat(rs.paddingRight) || 0), RW = R0 - L0;
      var cx = figs.map(function (f) { return f.offsetLeft + w / 2; }), dxs = figs.map(function () { return 0; }), byRow = {}, maxK = 1;
      cs.forEach(function (i) { var r = Math.floor(i / cols); (byRow[r] = byRow[r] || []).push(i); maxK = Math.max(maxK, byRow[r].length); });
      var S = maxK > 1 ? Math.max(1.15, Math.min(S1, (RW - (maxK - 1) * gap) / (maxK * w))) : S1, ws = w * S, lit = {};
      Object.keys(byRow).forEach(function (r) {
        var l = byRow[r].sort(function (a, b) { return a - b; }), k = l.length, T = k * ws + (k - 1) * gap, mid = 0;
        l.forEach(function (i) { mid += cx[i]; }); mid /= k;
        var st = T > RW ? L0 + (RW - T) / 2 : Math.max(L0, Math.min(mid - T / 2, R0 - T));
        l.forEach(function (i, m) { var t = st + ws / 2 + m * (ws + gap); dxs[i] = t - cx[i]; lit[i] = [t - ws / 2, t + ws / 2]; });
      });
      /* 12-30 님 "세련되게": 7장은 켜진 카드 둘레의 남은 자리에 나머지 카드를 작게 줄여 나란히 — 큰 카드가 이웃을 덮지 않게 */
      var ss = figs.map(function () { return 1; });
      if (n === 7) Object.keys(byRow).forEach(function (r) {
        var l = byRow[r], a = Infinity, b = -Infinity, r0 = +r * cols, r1 = Math.min(n, r0 + cols) - 1, left = [], right = [];
        l.forEach(function (i) { a = Math.min(a, lit[i][0]); b = Math.max(b, lit[i][1]); });
        for (var j = r0; j <= r1; j++) { if (lit[j]) continue; if (j < l[0]) left.push(j); else right.push(j); }
        [[left, L0, a - gap], [right, b + gap, R0]].forEach(function (g) {
          var k = g[0].length; if (!k) return; var sp = g[2] - g[1], slot = sp / k, sc = Math.max(.35, Math.min(1, (slot - 3) / w));
          g[0].forEach(function (j, m) { var t = g[1] + slot * (m + .5); dxs[j] = t - cx[j]; ss[j] = sc; lit[j] = null; });
        });
      });
      figs.forEach(function (f, j) {
        if (lit[j] || ss[j] !== 1) return; var r = Math.floor(j / cols), push = 0;
        (byRow[r] || []).forEach(function (i) { var g = Math.abs(j - i); if (g === 1) push += (j > i ? 1 : -1) * w * .3; else if (g === 2) push += (j > i ? 1 : -1) * w * .12; });
        dxs[j] = Math.max(L0 - (cx[j] - w / 2), Math.min(push, R0 - (cx[j] + w / 2)));
      });
      var need = Math.round(w * 1.5 * (S1 - 1) + w * .12 + 64);
      if (need > (parseFloat(rs.paddingTop) || 0)) row.style.paddingTop = need + "px";
      figs.forEach(function (f, j) {
        var on = !!lit[j], cw = f.firstElementChild;
        cw.style.setProperty("--dx", dxs[j].toFixed(1) + "px"); cw.style.setProperty("--dy", on ? (-w * .12).toFixed(1) + "px" : "0px"); cw.style.setProperty("--s", on ? S.toFixed(3) : ss[j].toFixed(3)); f.classList.toggle("on", on);
      });
    }
    function place(cs) {
      var html = "", list = cs.slice(0, 2).sort(function (a, b) { return a - b; });
      list.forEach(function (k) { var f = figs[k]; html += '<span class="tk-bb" data-k="' + k + '" style="--c:' + f.style.getPropertyValue("--c") + '">' + esc(f.getAttribute("data-kw") || "") + "</span>"; });
      bi.innerHTML = html;
      var o = bi.getBoundingClientRect(), W = o.width, bl = [].slice.call(bi.children), need = 0;
      bl.forEach(function (b) { var k = +b.getAttribute("data-k"), ir = figs[k].querySelector("img").getBoundingClientRect(), cx = ir.left - o.left + ir.width / 2, bw = b.offsetWidth, bh = b.offsetHeight; b._cx = cx; b._w = bw; b._x = Math.max(0, Math.min(cx - bw / 2, W - bw)); b._top = ir.top - o.top - bh - 12; need = Math.min(need, b._top); var bx = b._x; [].forEach.call(A.querySelectorAll(".tk-board .tts-bar button"), function (bt) { if (bt.hidden || !bt.offsetWidth) return; var r = bt.getBoundingClientRect(), l = r.left - o.left - 6, rr = r.right - o.left + 6, bot = r.bottom - o.top + 6; if (bx < rr && bx + bw > l && b._top < bot) need = Math.min(need, b._top - bot); }); });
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
  return { assemble: assemble, board: board, past: past, version: "talk-9-big" };
});
