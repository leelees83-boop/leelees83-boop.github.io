/* talk.js — 한밤타로 3장·7장 "말로 풀어 주는" 리딩 (시안, 2026-12-28 님 통화 요청)
   사람이 마주 앉아 이야기하듯: 한 줄 결론 → 지금 → 흐름 → 결론·조언.
   데이터: readings78.json(자리별 해요체 풀이) + tarot-v2-engine-78.json(생활 비유·키워드·실천 씨앗). 엔진 파일은 읽기만. */
(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(); else root.HBTalk = f(); })(this, function () {
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  function bat(w) { var c = String(w || "").trim().slice(-1).charCodeAt(0); if (c < 0xac00 || c > 0xd7a3) return false; return (c - 0xac00) % 28 !== 0; }
  function rieul(w) { var c = String(w || "").trim().slice(-1).charCodeAt(0); return c >= 0xac00 && (c - 0xac00) % 28 === 8; }
  function ro(w) { return w + (bat(w) && !rieul(w) ? "으로" : "로"); }
  function ga(w) { return w + (bat(w) ? "이" : "가"); }
  function wa(w) { return w + (bat(w) ? "과" : "와"); }
  function first(t) { var m = String(t || "").match(/^[^.!?]*[.!?]/); return m ? m[0].trim() : String(t || "").trim(); }
  function rest(t) { var f = first(t); return String(t || "").slice(String(t || "").indexOf(f) + f.length).trim(); }
  function kw(E, n, rev) { var k = E.assembly.seven_story.keywords[n]; if (!k) return ""; return String(rev ? k.rev : k.up).split(/\s*,\s*/)[0]; }
  function life(E, n, rev) { var l = E.assembly.seven_story.life[n]; return l ? (rev ? l.rev : l.up) : ""; }
  function seedIdea(E, n) { var c = E.cards[n]; if (!c || !c.idea_seeds || !c.idea_seeds.length) return ""; return c.idea_seeds[0].replace(/\s+$/, "") + "세요."; }
  function isMajor(E, n) { var c = E.cards[n]; return c && c.arcana === "major"; }
  function rd(R, n) { var m = String(n).replace(/^완드 /, "완즈 "); for (var i = 0; i < R.length; i++) if (R[i].n === n || R[i].n === m) return R[i]; return null; }
  var TOPIC = { love: "두 사람 사이의 이야기로", money: "돈과 살림의 흐름으로", work: "일과 진로의 흐름으로", relation: "사람과의 관계로", today: "오늘 당신의 하루로" };

  /* 카드 한 장 이야기: 자리 풀이 + 생활 비유 + (거꾸로면) 달라지는 점 */
  function cardTalk(r, E, R, c, posKey, opener, skipFirst) {
    var d = rd(R, c.name), body = d && d.p[posKey] ? d.p[posKey] : "", out = [];
    if (skipFirst) body = rest(body);
    var intro = opener + (isMajor(E, c.name) ? " " + c.name + " 카드가 나왔어요." : "");
    out.push(intro);
    if (c.reversed) {
      if (body) out.push(first(body));
      var lr = life(E, c.name, true);
      if (lr) out.push(pick(r, ["다만 카드가 거꾸로 놓여서, 지금은 " + lr + "에 더 가까워요.", "그런데 이 카드는 뒤집혀 나왔어요. 그래서 실제로는 " + lr + "일 때가 많아요."]));
    } else {
      out.push(body);
      var lu = life(E, c.name, false);
      if (lu && r() < .55) out.push(pick(r, ["쉽게 말하면 " + lu + "예요.", "비유하자면 " + lu + "와 비슷해요."]).replace(/(상태|처지|자리|입장)예요\./, "$1예요.").replace(/와 비슷해요/, function () { return (bat(lu) ? "과" : "와") + " 비슷해요"; }));
    }
    return out.join(" ").replace(/\s+/g, " ").trim();
  }

  function three(E, R, cs, opt) {
    var r = rng(opt.seed || 7), P = ["지나온 밤", "지금의 달", "다가올 새벽"], fin = cs[2], fd = rd(R, fin.name);
    var lead = "결론부터 말하면, " + first(fd && fd.p["최종 흐름"]) + (fin.reversed ? " 다만 곧장 가기보다는 한 번 돌아서 가는 길이에요." : "");
    var p1 = cardTalk(r, E, R, cs[0], P[0], pick(r, ["먼저 지나온 밤 자리부터 볼게요.", "지나온 밤 자리부터 천천히 볼게요."]));
    var p2 = cardTalk(r, E, R, cs[1], P[1], pick(r, ["그 시간을 지나 지금의 달 자리에는", "그리고 지금 당신이 서 있는 자리,"]).replace(/에는$/, "에는").trim() + (isMajor(E, cs[1].name) ? "" : " 지금의 달을 볼게요."));
    p2 = p2.replace("자리에는 지금의 달을 볼게요.", "자리를 볼게요.").replace("자리, 지금의 달을 볼게요.", "지금의 달 자리를 볼게요.");
    var p3 = cardTalk(r, E, R, cs[2], P[2], pick(r, ["앞으로 다가올 새벽 자리예요.", "이제 다가올 새벽을 볼게요."]));
    var k = cs.map(function (c) { return kw(E, c.name, c.reversed); });
    var adv = fd && fd.p["조언"] ? fd.p["조언"] : "", idea = (!opt.topic || opt.topic === "today" || opt.topic === "work") ? seedIdea(E, fin.name) : "";
    var p4 = "세 장을 이어 보면, " + k[0] + "의 시간을 지나 " + ga(k[1]).replace(/이$|가$/, function (m) { return m; }) + " 지금을 만들고, 결국 " + ro(k[2]) + " 이어지는 흐름이에요. " +
      pick(r, ["그래서 오늘 해 볼 한 가지는 이거예요.", "그러니 오늘은 이것 하나만 해 보세요."]) + " " + (idea || adv);
    p4 = p4.replace(ga(k[1]) + " 지금을 만들고", (bat(k[1]) ? k[1] + "이" : k[1] + "가") + " 지금을 만들고");
    return pack(lead, [p1, p2, p3, p4], cs, P, E);
  }

  function seven(E, R, cs, opt) {
    var r = rng(opt.seed || 7), P = ["지나온 밤", "지금의 달", "다가올 새벽", "조언", "숨은 변수", "걸림돌", "최종 흐름"];
    var fin = cs[6], fd = rd(R, fin.name), tp = TOPIC[opt.topic] || TOPIC.today;
    var lead = "결론부터 말하면, " + first(fd && fd.p["최종 흐름"]) + (fin.reversed ? " 다만 한 번에 닿기보다 조금 돌아서 가는 길이에요." : "");
    var p1 = tp + " 일곱 장을 읽어 볼게요. " + cardTalk(r, E, R, cs[0], P[0], "먼저 지나온 밤 자리예요.") + " " + cardTalk(r, E, R, cs[1], P[1], "그리고 지금의 달 자리를 보면요.");
    var p2 = cardTalk(r, E, R, cs[4], P[4], pick(r, ["눈에 잘 안 보이는 숨은 변수도 하나 있어요.", "겉으로 드러나지 않은 숨은 변수도 짚어 볼게요."])) + " " +
      cardTalk(r, E, R, cs[5], P[5], pick(r, ["그리고 조심할 걸림돌은 이거예요.", "가는 길에 걸리는 돌도 하나 있어요."]));
    var p3 = cardTalk(r, E, R, cs[2], P[2], pick(r, ["그 고비를 넘기면 다가올 새벽이 와요.", "이제 앞으로 다가올 새벽을 볼게요."]));
    var ad = rd(R, cs[3].name), idea = seedIdea(E, cs[3].name);
    var k0 = kw(E, cs[1].name, cs[1].reversed), k6 = kw(E, fin.name, fin.reversed);
    var p4 = "일곱 장을 한 줄로 이으면, 지금의 " + ro(k0).replace(/으로$|로$/, "") + "에서 출발해 마지막엔 " + ro(k6) + " 닿는 흐름이에요. " +
      cardTalk(r, E, R, fin, P[6], "마지막 최종 흐름 자리를 보면요.", true) + " " +
      pick(r, ["그래서 지금 할 일은 하나예요.", "그러니 딱 하나만 기억해 주세요."]) + " " + (ad && ad.p["조언"] ? ad.p["조언"] : "");
    return pack(lead, [p1, p2, p3, p4], cs, P, E);
  }

  function pack(lead, paras, cs, P, E) {
    var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    var text = [lead].concat(paras).join("\n");
    var html = "<p><strong>" + esc(lead) + "</strong></p>" + paras.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    var cardLines = cs.map(function (c, i) { return P[i] + " · " + kw(E, c.name, c.reversed) + " — " + life(E, c.name, c.reversed); });
    return { kind: "talk", leadLine: lead, text: text, html: html, cardLines: cardLines, cards: cs };
  }

  function assemble(E, R, cs, opt) { opt = opt || {}; if (!E || !R || !cs) return null; if (cs.length === 3) return three(E, R, cs, opt); if (cs.length === 7) return seven(E, R, cs, opt); return null; }
  return { assemble: assemble, version: "talk-draft-1" };
});
