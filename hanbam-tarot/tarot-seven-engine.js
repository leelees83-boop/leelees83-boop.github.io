/* tarot-seven-engine.js — 한밤타로 7장 「질문자 상황 비유 · 판 유형별 전환·결론」 4단 리딩 엔진 (v7)
   데이터: tarot-v2-engine-78.json → assembly.seven_story(life·keywords·shared·patterns·topic_variants)
   v7: (1) 길이 제한을 완전히 없앴다 — length_governor.seven_story_window/seven_story_hard 를 읽지 않고
           windowHit·hardOk·lengthRange 같은 길이 판정 필드도 내보내지 않는다. plainLength 는 통계용 측정값일 뿐,
           문장을 더하거나 잘라 길이를 맞추는 장치가 없다(자연 분량).
       (2) 문어체(합니다체) → 고어체 변환기 toArchaic(text) 하나를 최종 조립 단계에서 한 번 적용한다.
           대상은 한 줄 답(leadLine) + 본문 text(그래서 html 도 변환된 본문으로 만든다).
           cardLines·cardKeywords·트렌드 측정값·키워드 목록은 변환하지 않는다. HBSeven.toArchaic 로도 노출한다.
   구조 (머리말 '한 줄 답' 1줄 + 4문단 · 장 번호 없음 · 본문에 카드명/타로 용어/장수 세기 0건 · 사물 배치 묘사 0):
     0. 한 줄 답 — 주제 머리말(tv.lead) + 판 유형·열림/막힘별 꼬리(P.lead[open|blocked]) · 볼드 없음
     ① 1단 공감 — 주제 질문(tv.open) + 지금 상황 비유(W) + 주제 장면 비유(tv.scene) + 판 유형 empathy + 주제 stake
     ② 2단 속사정 — p2Lead + 겉(X) vs 속(Y) + 판 유형 p2 + between (순서는 seed 로 뒤바뀐다)
     ③ 3단 전환 — 판 유형별 turnLead → [stay] → K1 → [turnMid] → K2 → turnEnd + 주제 bridge
                  (판마다 midAfter('k1'|'k2')·useStay 가 달라 전개 순서가 다르다 · '두 갈래 길' 고정 도입 없음)
     ④ 4단 결론 — 판 유형 × 열림/막힘 결론(볼드 1문장 · 문형·확신 level) + D + C(순서 seed 로 바뀜) + 오늘의 한 걸음(hint) + 여운(closing)
   슬롯 7개(W·X·Y·K1·K2·C·D)는 assignSeven 이 배정한 서로 다른 7장을 1대1로 쓴다 → 슬롯 중복 0.
     W=blockers[0] · X,Y=blockers[1..2](정방향=겉, 역방향=속) · K1,K2=catalysts[0..1] · C=healer · D=closer
   열림/막힘(openState): 7장 중 열린 기운(확장·전환·조율)이 4장 이상이고, 흐름 카드(촉매 K1·K2·힐러 C·클로저 D) 중
    열린 기운이 3장 이상이면 open, 아니면 blocked. 열린 판은 단정·권고 쪽, 막힌 판은 유보·조건·관망 쪽 결론과 한 줄 답을 고른다.
   판 유형 8종(결정론적, 난수 없음 — v4 와 같은 분류·7! 역할 배정):
     element_surge(불/물/바람/흙) · heavy_turn · veiled_many · clash_rupture ·
     alliance_excess · catalyst_shift · thaw_harmony · reversal_irony
   카드명·자리 역할·키워드는 cardLines(접기)와 cardKeywords 에만 둔다. 본문은 78장 정/역의 '질문자 상황 비유'(life)를 문장 틀에 조사와 함께 끼워 만든다.
   seed 는 문장 표현·선택 조각만 바꾸고 pattern 은 바꾸지 않는다. 같은 카드·같은 seed → 완전 동일 출력.
   브라우저: window.HBSeven / Node: module.exports */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HBSeven = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* ---------- 글자 수 (마크다운 제외 · 공백·줄바꿈 포함) ---------- */
  function plainLength(t) {
    return String(t).replace(/\*\*/g, "").replace(/`/g, "").replace(/^#+\s*/gm, "").trim().length;
  }

  /* ---------- 씨앗 난수 ---------- */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = (typeof seed === "number" ? seed : hashStr(String(seed))) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(arr, r) { if (!arr || !arr.length) return ""; return arr[Math.floor(r() * arr.length) % arr.length]; }
  function shuffle(arr, r) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* 나열 접속어 — 원문 데이터(카드 장면 등)에 섞여 들어오는 것은 엔진에서 걸러 쓴다 */
  var BANNED_CONN = ["곁에", "여기에", "그 뒤를 이어", "먼저", "마지막으로"];
  function hasBanned(s) {
    s = String(s == null ? "" : s);
    for (var i = 0; i < BANNED_CONN.length; i++) if (s.indexOf(BANNED_CONN[i]) >= 0) return true;
    return false;
  }

  /* ---------- 받침(josa) ---------- */
  var H0 = 0xAC00, H1 = 0xD7A3;
  function isHangulChar(ch) { if (!ch) return false; var c = ch.charCodeAt(0); return c >= H0 && c <= H1; }
  function cleanName(w) { return String(w).replace(/\*\*/g, "").replace(/`/g, "").replace(/[\s.,!?"'\u201c\u201d\u2018\u2019\u00b7\u2026\u2014\-()[\]{}~]/g, ""); }
  function lastCode(w) { var t = cleanName(w); return t ? t.charCodeAt(t.length - 1) : 0; }
  function hasBatchim(w) { var c = lastCode(w); if (c >= H0 && c <= H1) return ((c - H0) % 28) !== 0; return false; }
  function isRieul(w) { var c = lastCode(w); return c >= H0 && c <= H1 && ((c - H0) % 28) === 8; }
  var JOSA = {
    "은는": ["은", "는"], "이가": ["이", "가"], "을를": ["을", "를"], "과와": ["과", "와"],
    "아야": ["아", "야"], "이에요예요": ["이에요", "예요"], "이었였": ["이었", "였"]
  };
  function josaFor(name, pair) {
    if (pair === "으로로" || pair === "으로/로") return (hasBatchim(name) && !isRieul(name)) ? "으로" : "로";
    if (pair === "이라는") return hasBatchim(name) ? "이라는" : "라는";
    var j = JOSA[pair];
    if (!j) return "";
    return hasBatchim(name) ? j[0] : j[1];
  }

  /* ---------- 서술형(~한다) → 존댓말(~합니다) ---------- */
  var T_BIEUP = 17, T_NIEUN = 4, T_RIEUL = 8;
  function compose(l, v, t) { return String.fromCharCode(H0 + (l - 0x1100) * 588 + (v - 0x1161) * 28 + t); }
  function splitH(ch) { var c = ch.charCodeAt(0) - H0; return [0x1100 + Math.floor(c / 588), 0x1161 + Math.floor((c % 588) / 28), c % 28]; }
  function politeWord(w) {
    if (!w) return w;
    if (/(니다|세요|예요|이에요)\.?$/.test(w)) return w;
    var m = /^(.*)다(\.?)$/.exec(w);
    if (!m) return w;
    var body = m[1], dot = m[2];
    if (/아니다$/.test(w)) return w.slice(0, -3) + "아닙니다" + dot;
    if (/이다$/.test(w)) return w.slice(0, -2) + "입니다" + dot;
    if (/는다\.?$/.test(w)) return w.slice(0, -2) + "습니다" + dot;
    var k = body.charAt(body.length - 1);
    if (!isHangulChar(k)) return w;
    var s = splitH(k);
    if (s[2] === T_NIEUN || s[2] === T_RIEUL) return body.slice(0, -1) + compose(s[0], s[1], T_BIEUP) + "니다" + dot;
    if (s[2] !== 0) return body + "습니다" + dot;
    return body.slice(0, -1) + compose(s[0], s[1], T_BIEUP) + "니다" + dot;
  }
  function toPolite(text) {
    if (!text) return text;
    return String(text).replace(/([^.?!\n]+)([.?!]+|\n|$)/g, function (whole, seg, punc) {
      var lead = /^\s*/.exec(seg)[0], tail = /\s*$/.exec(seg)[0];
      var core = seg.slice(lead.length, seg.length - tail.length);
      if (core && /다$/.test(core)) {
        var words = core.split(" ");
        words[words.length - 1] = politeWord(words[words.length - 1]);
        core = words.join(" ");
      }
      return lead + core + tail + (punc || "");
    });
  }

  /* ---------- 문어체(합니다체) → 고어체 변환기 ----------
     문장 종결 어미만 바꾼다(시제·조사·어간 유지, 문장 중간은 건드리지 않음 · **굵게**와 빈 줄 보존).
       ~입니다 → ~이로다 (상태입니다 → 상태이로다) · ~아닙니다 → ~아니로다
       ~습니다 → ~느니라 (왔습니다 → 왔느니라 · 있습니다 → 있느니라 · 하겠습니다 → 하겠느니라)
       ~ㅂ니다(받침 ㅂ) → 받침 ㅂ을 떼고 ~느니라 (됩니다 → 되느니라 · 보입니다 → 보이느니라)
                          단 어간이 '하'로 끝나면 ~하노라 (합니다 → 하노라 · 원합니다 → 원하노라)
       ~하십시오 / ~십시오 → ~하라 / ~라 (보십시오 → 보라 · 해 보십시오 → 해 보라 · 챙기십시오 → 챙기라)
       ~하세요 / ~세요     → ~하라 / ~라 (보세요 → 보라 · 해 보세요 → 해 보라 · 지켜보세요 → 지켜보라)
                          (십시오 계열과 같은 '~라' 계열로 일관 — '~거라' 계열은 쓰지 않는다)
       의문형 ~나요? → ~느냐? (있지 않나요? → 있지 않느냐?) · ~인가요? → ~인가? · ~까요?/~가요? → ~까?/~가?
       그 밖의 ~요 종결·~니다 종결은 아래 예비 규칙으로 보완한다. */
  /* '~입니다' 로 끝나지만 서술어(이다 동사)인 것 — 받침 ㅂ을 떼고 '~이느니라'
     (보이다→보이느니라 · 녹이다→녹이느니라 · 트이다→트이느니라 · 쌓이다→쌓이느니라 ·
      움직이다→움직이느니라 · 내려놓이다→내려놓이느니라). 나머지 '~입니다' 는 계사라 '~이로다'. */
  var ARCHAIC_IDA_VERBS = ["보입니다", "녹입니다", "트입니다", "쌓입니다", "움직입니다", "내려놓입니다"];
  function archaicWord(w) {
    if (!w) return w;
    if (/아닙니다$/.test(w)) return w.slice(0, -4) + "아니로다";
    for (var vi = 0; vi < ARCHAIC_IDA_VERBS.length; vi++) {
      var vw = ARCHAIC_IDA_VERBS[vi];
      if (w.length >= vw.length && w.slice(w.length - vw.length) === vw) return w.slice(0, -3) + "이느니라";
    }
    if (/입니다$/.test(w) && w.length > 3) return w.slice(0, -3) + "이로다";
    if (/습니다$/.test(w) && w.length > 3) return w.slice(0, -3) + "느니라";
    if (/니다$/.test(w) && w.length > 2) {
      var base = w.slice(0, -2);
      var k = base.charAt(base.length - 1);
      if (isHangulChar(k) && ((k.charCodeAt(0) - H0) % 28) === T_BIEUP) {
        var stem = base.slice(0, -1) + String.fromCharCode(k.charCodeAt(0) - T_BIEUP);
        if (stem.charAt(stem.length - 1) === "하") return stem.slice(0, -1) + "하노라";
        return stem + "느니라";
      }
      return w;
    }
    if (/습니까$/.test(w)) return w.slice(0, -3) + "느냐";
    if (/니까$/.test(w) && w.length > 2) {
      var bk = w.slice(0, -2), kk = bk.charAt(bk.length - 1);
      if (isHangulChar(kk) && ((kk.charCodeAt(0) - H0) % 28) === T_BIEUP) {
        return bk.slice(0, -1) + String.fromCharCode(kk.charCodeAt(0) - T_BIEUP) + "느냐";
      }
      return w;
    }
    if (/십시오$/.test(w) && w.length > 3) {
      var s1 = w.slice(0, -3);
      return s1.slice(-1) === "하" ? s1.slice(0, -1) + "하라" : s1 + "라";
    }
    if (/세요$/.test(w) && w.length > 2) {
      var s2 = w.slice(0, -2);
      return s2.slice(-1) === "하" ? s2.slice(0, -1) + "하라" : s2 + "라";
    }
    if (/나요$/.test(w) && w.length > 2) return w.slice(0, -2) + "느냐";
    if (/인가요$/.test(w) && w.length > 3) return w.slice(0, -2) + "가";
    if (/까요$/.test(w) && w.length > 2) return w.slice(0, -1);
    if (/가요$/.test(w) && w.length > 2) return w.slice(0, -1);
    if (/해요$/.test(w) && w.length > 2) return w.slice(0, -2) + "하노라";
    if (/이에요$/.test(w) && w.length > 3) return w.slice(0, -3) + "이로다";
    if (/예요$/.test(w) && w.length > 2) return w.slice(0, -2) + "이라네";
    if (/는군요$/.test(w)) return w.slice(0, -3) + "는구나";
    if (/군요$/.test(w)) return w.slice(0, -2) + "구나";
    if (/지요$/.test(w) && w.length > 2) return w.slice(0, -1);
    if (/네요$/.test(w) && w.length > 2) return w.slice(0, -2) + "도다";
    if (/아요$/.test(w) && w.length > 2) return w.slice(0, -2) + "도다";
    if (/어요$/.test(w) && w.length > 2) return w.slice(0, -2) + "도다";
    if (/요$/.test(w) && w.length > 1) return w.slice(0, -1) + "라";
    if (/읍시다$/.test(w) && w.length > 3) return w.slice(0, -3) + "자";
    if (/십시다$/.test(w) && w.length > 3) return w.slice(0, -2) + "라";
    return w;
  }
  function toArchaic(text) {
    if (!text) return text;
    return String(text).replace(/([^.?!\n]+)([.?!]+|\n|$)/g, function (whole, seg, punc) {
      var lead = /^\s*/.exec(seg)[0], tail = /\s*$/.exec(seg)[0];
      var core = seg.slice(lead.length, seg.length - tail.length);
      if (core) {
        var words = core.split(" ");
        var lastW = words[words.length - 1];
        var conv = archaicWord(lastW);
        if (conv !== lastW) { words[words.length - 1] = conv; core = words.join(" "); }
      }
      return lead + core + tail + (punc || "");
    });
  }

  /* ---------- 마크다운 → HTML ---------- */
  function escHtml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function inlineMd(s) {
    s = escHtml(s);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*\*/g, "");
    return s;
  }
  function toHtml(md) {
    var blocks = String(md).split(/\n{2,}/);
    var out = [];
    blocks.forEach(function (b) {
      var lines = b.split("\n");
      var buf = "";
      lines.forEach(function (ln) {
        if (!ln.trim()) return;
        var hm = /^\*\*(\[[^\]]+\])\*\*$/.exec(ln.trim());
        if (hm) { if (buf) { out.push(buf); buf = ""; } out.push('<h4 class="rv-h">' + escHtml(hm[1]) + "</h4>"); }
        else buf += "<p>" + inlineMd(ln) + "</p>";
      });
      if (buf) out.push(buf);
    });
    return out.join("");
  }

  /* ---------- 카드 속성 ---------- */
  var ELEMS = ["불", "물", "바람", "흙"];
  var RELS = ["clash_rupture", "alliance_excess", "catalyst_shift", "thaw_harmony", "reversal_irony"];
  var RANK_NUM = { "에이스": 1, "둘": 2, "셋": 3, "넷": 4, "다섯": 5, "여섯": 6, "일곱": 7, "여덟": 8, "아홉": 9, "열": 10 };
  var COURT_RANKS = { "에이스": 1, "시종": 1, "기사": 1, "여왕": 1, "왕": 1 };
  var POS_LABEL = ["지금·원인", "원인", "원인", "전환점", "흐름", "결과·방향", "결과·방향"];

  var POL_BONUS = {
    "확장": { opener: 1, catalyst: 1 },
    "방어": { blocker: 1 },
    "조율": { healer: 1, closer: 1 },
    "전환": { catalyst: 1, closer: 1 },
    "과잉": { blocker: 1, catalyst: 1 },
    "지연": { blocker: 1 }
  };
  function activePol(x) { return x.rev ? x.d.polarity_reversed : x.d.polarity_upright; }
  function roleScore(x, role) {
    var w = (x.d.role_weights && x.d.role_weights[role]) || 0;
    var b = POL_BONUS[activePol(x)] || {};
    return w + (b[role] || 0);
  }
  function weightOf(x) {
    return Math.max(roleScore(x, "blocker"), roleScore(x, "catalyst"), roleScore(x, "healer"), roleScore(x, "closer"));
  }
  function isMajor(x) { return x.d.arcana === "major"; }
  function rankOf(x) { return x.d.rank || ""; }
  function isCourtOrAce(x) { return !!COURT_RANKS[rankOf(x)]; }
  function elemClash(a, b) {
    return (a === "불" && b === "물") || (a === "물" && b === "불") ||
      (a === "바람" && b === "흙") || (a === "흙" && b === "바람");
  }
  function polClash(a, b) {
    var pa = activePol(a), pb = activePol(b);
    var up = function (p) { return p === "확장" || p === "전환"; };
    var down = function (p) { return p === "방어" || p === "지연" || p === "과잉"; };
    return (up(pa) && down(pb)) || (down(pa) && up(pb));
  }
  function isFixedPol(x) { var p = activePol(x); return p === "방어" || p === "지연" || p === "과잉"; }
  function isSharp(x) { return x.d.suit === "소드" || activePol(x) === "방어"; }
  function isSoften(x) {
    var n = x.name;
    return rankOf(x) === "여왕" || n === "절제" || n === "별" || x.d.suit === "컵" || activePol(x) === "조율";
  }
  function isExtreme(x) {
    var n = x.name, p = activePol(x);
    return p === "방어" || p === "지연" || p === "과잉" || n === "탑" || n === "악마" || n === "소드 아홉" || n === "소드 열";
  }
  function isLucky(x) { var n = x.name; return n === "해" || n === "바보" || n === "세계" || n === "별" || rankOf(x) === "에이스"; }

  /* ---------- 1) 지표 (원소·역방향·메이저·수/코트·수 흐름) ---------- */
  function joinKo(arr) {
    if (!arr || !arr.length) return "";
    if (arr.length === 1) return arr[0];
    if (arr.length === 2) return arr[0] + josaFor(arr[0], "과와") + " " + arr[1];
    return arr.slice(0, -1).join(", ") + ", " + arr[arr.length - 1];
  }
  function metricsOf(items) {
    var el = { "불": 0, "물": 0, "바람": 0, "흙": 0 };
    var revCount = 0, majorCount = 0, courtAce = 0, numeric = [];
    for (var i = 0; i < items.length; i++) {
      var x = items[i];
      if (el[x.d.element] != null) el[x.d.element]++;
      if (x.rev) revCount++;
      if (isMajor(x)) majorCount++;
      if (isCourtOrAce(x)) courtAce++;
      if (RANK_NUM[rankOf(x)] != null) numeric.push(RANK_NUM[rankOf(x)]);
    }
    var elMax = 0, elTop = ELEMS[0];
    for (var e = 0; e < ELEMS.length; e++) { if (el[ELEMS[e]] > elMax) { elMax = el[ELEMS[e]]; elTop = ELEMS[e]; } }
    var missing = [];
    var allHave = true;
    for (var m = 0; m < ELEMS.length; m++) { if (el[ELEMS[m]] === 0) { missing.push(ELEMS[m]); allHave = false; } }
    numeric.sort(function (a, b) { return a - b; });
    var numericCount = numeric.length;
    var numericMedian = numericCount ? numeric[Math.floor((numericCount - 1) / 2)] : 0;
    return {
      el: el, elMax: elMax, elTop: elTop, missing: missing,
      balanced: allHave && elMax <= 2,
      distStr: ELEMS.map(function (k) { return el[k]; }).join("·"),
      revCount: revCount, majorCount: majorCount, courtAce: courtAce, isCourtOrAce: isCourtOrAce,
      numericCount: numericCount, numericMedian: numericMedian
    };
  }

  /* ---------- 2) 역할 배정 (7! 전수 탐색 · 동점이면 앞 순열 고정 = 결정론적) ---------- */
  function permute7() {
    var out = [], a = [0, 1, 2, 3, 4, 5, 6];
    (function rec(k) {
      if (k === 7) { out.push(a.slice()); return; }
      for (var i = k; i < 7; i++) { var t = a[k]; a[k] = a[i]; a[i] = t; rec(k + 1); t = a[k]; a[k] = a[i]; a[i] = t; }
    })(0);
    return out;
  }
  var PERM7 = null;
  function byWeightThenIdx(a, b, role) {
    var d = roleScore(b, role) - roleScore(a, role);
    if (Math.abs(d) > 1e-9) return d;
    return a.i - b.i;
  }
  function assignSeven(items) {
    if (!PERM7) PERM7 = permute7();
    var best = -Infinity, bestP = null;
    for (var i = 0; i < PERM7.length; i++) {
      var p = PERM7[i];
      var s = 0;
      for (var k = 0; k < 3; k++) s += roleScore(items[p[k]], "blocker");
      s += roleScore(items[p[3]], "catalyst") + roleScore(items[p[4]], "catalyst");
      s += roleScore(items[p[5]], "healer") + roleScore(items[p[6]], "closer");
      if (s > best + 1e-9) { best = s; bestP = p; }
    }
    var blockers = [items[bestP[0]], items[bestP[1]], items[bestP[2]]].sort(function (a, b) { return byWeightThenIdx(a, b, "blocker"); });
    var catalysts = [items[bestP[3]], items[bestP[4]]].sort(function (a, b) { return byWeightThenIdx(a, b, "catalyst"); });
    return { blockers: blockers, catalysts: catalysts, healer: items[bestP[5]], closer: items[bestP[6]], perm: bestP };
  }

  /* ---------- 3) 관계 점수 5종 (난수 없음 · 동점이면 RELS 순서 우선) ---------- */
  function scoreRelations(g, met) {
    var s = { clash_rupture: 0, alliance_excess: 0, catalyst_shift: 0, thaw_harmony: 0, reversal_irony: 0 };
    var B = g.blockers, CAT = g.catalysts, C = g.healer, D = g.closer;
    var all = B.concat(CAT, [C, D]);
    var revCount = 0, i;
    for (i = 0; i < all.length; i++) if (all[i].rev) revCount++;
    var B1 = CAT[0];
    var blFixed = 0, blCol = { "확장": 0, "방어": 0, "전환": 0, "조율": 0, "과잉": 0, "지연": 0 };
    for (i = 0; i < B.length; i++) { if (isFixedPol(B[i])) blFixed++; blCol[activePol(B[i])] = (blCol[activePol(B[i])] || 0) + 1; }
    var blTop = 0; for (var k in blCol) if (blCol[k] > blTop) blTop = blCol[k];

    /* 충돌·파열 */
    if ((activePol(B[0]) === "확장" && activePol(B1) === "방어") || (activePol(B[0]) === "방어" && activePol(B1) === "확장")) s.clash_rupture += 3;
    if (elemClash(B[0].d.element, B1.d.element)) s.clash_rupture += 3;
    if (elemClash(C.d.element, D.d.element)) s.clash_rupture += 2;
    /* 동맹·과잉 */
    if (blTop >= 2) s.alliance_excess += 2.5;
    var el = {}; for (i = 0; i < B.length; i++) el[B[i].d.element] = (el[B[i].d.element] || 0) + 1;
    var elTop = 0; for (var e in el) if (el[e] > elTop) elTop = el[e];
    if (elTop >= 2) s.alliance_excess += 2;
    if (CAT[0].d.element === CAT[1].d.element || activePol(CAT[0]) === activePol(CAT[1])) s.alliance_excess += 1;
    /* 촉매·전환 */
    if (blFixed >= 2 && (isMajor(B1) || rankOf(B1) === "에이스" || rankOf(B1) === "시종" || rankOf(B1) === "기사" || activePol(B1) === "확장" || B1.d.polarity_upright === "전환")) s.catalyst_shift += 3.2;
    if (activePol(B1) === "확장" || activePol(B1) === "전환") s.catalyst_shift += 0.8;
    if (activePol(CAT[0]) === "확장" || activePol(CAT[0]) === "전환" || activePol(CAT[1]) === "확장" || activePol(CAT[1]) === "전환") s.catalyst_shift += 0.8;
    /* 해빙·조율 */
    var sharpB = 0; for (i = 0; i < B.length; i++) if (isSharp(B[i])) sharpB++;
    if (isSoften(C) && (sharpB >= 1 || D.d.suit === "컵" || activePol(C) === "조율")) s.thaw_harmony += 3;
    if (isSoften(D)) s.thaw_harmony += 1;
    if (C.d.suit === "컵" || rankOf(C) === "여왕") s.thaw_harmony += 1;
    /* 역전·반어 */
    if (revCount >= 2) s.reversal_irony += 3.2;
    if (revCount >= 3) s.reversal_irony += 1.5;
    if (isExtreme(B[0]) && (isLucky(C) || isLucky(D))) s.reversal_irony += 2;
    if (isLucky(D) || isLucky(C)) s.reversal_irony += 0.6;
    /* 수·코트 지표 (에이스·코트 많음 → 새 시작/사람, 숫자 카드 위주 → 반복·축적) */
    if (met && met.courtAce >= 4) s.catalyst_shift += 1.2;
    if (met && met.numericCount >= 5) s.alliance_excess += 0.8;
    return s;
  }
  function pickRelation(scores) {
    var best = RELS[0], bv = -Infinity;
    for (var i = 0; i < RELS.length; i++) {
      var v = scores[RELS[i]];
      if (v > bv + 1e-9) { bv = v; best = RELS[i]; }
    }
    return best;
  }

  /* ---------- 4) 판 유형 분류 (결정론적 우선순위) ---------- */
  function classify(items) {
    var met = metricsOf(items);
    var g = assignSeven(items);
    var scores = scoreRelations(g, met);
    var rel = pickRelation(scores);
    var pattern, surge = null;
    if (met.elMax >= 4) { pattern = "element_surge"; surge = met.elTop; }
    else if (met.majorCount >= 3) { pattern = "heavy_turn"; }
    else if (met.revCount >= 4) { pattern = "veiled_many"; }
    else { pattern = rel; }
    return { met: met, g: g, scores: scores, relation: rel, pattern: pattern, surge: surge };
  }



  /* ---------- 질문자 상황 비유(life) 토큰 치환 ----------
     {lifeW} = 질문자 상황 비유 명사구 · {lifeW_이가} = 명사구+조사 · {lifeK1_이가} · {lifeK2_으로로} ---------- */
  function josaSuffix(name, suf) {
    if (!suf) return "";
    if (JOSA[suf]) return josaFor(name, suf);
    if (suf === "으로로" || suf === "으로/로") return josaFor(name, "으로로");
    if (suf === "이라는") return josaFor(name, "이라는");
    return suf; /* 에서·까지·처럼 처럼 받침과 무관한 조사 */
  }
  function lifeFor(item, LIFE) {
    var s = LIFE && LIFE[item.name];
    if (!s) return (item.d && item.d.signature_object) || "";
    return (item.rev ? s.rev : s.up) || s.up || "";
  }
  function fillTpl(tpl, env) {
    return String(tpl == null ? "" : tpl).replace(/\{([A-Za-z0-9_\uac00-\ud7a3]+)\}/g, function (_, key) {
      var m = /^life([A-Z][0-9]?)(?:_([가-힣]+))?$/.exec(key);
      if (!m) return "";
      var sl = (env && env.slots) ? env.slots[m[1]] : null;
      if (!sl) return "";
      var phrase = sl.sym || "";
      if (!phrase) return "";
      return phrase + josaSuffix(phrase, m[2] || "");
    });
  }
  /* 카드의 지금 기운이 확장·전환·조율이면 '열리는 상태', 방어·지연·과잉이면 '막힌 상태'로 읽는다 */
  function isPosCard(x) { var p = activePol(x); return p === "확장" || p === "전환" || p === "조율"; }

  /* ---------- 카드 키워드 (문자열 "a, b, c" → 배열) ---------- */
  function keywordFor(KW, name, rev) {
    var k = KW ? KW[name] : null;
    if (!k) return [];
    var s = (rev ? k.rev : k.up) || k.up || "";
    var ps = String(s).split(/\s*,\s*/), out = [];
    for (var i = 0; i < ps.length; i++) if (ps[i]) out.push(ps[i]);
    return out;
  }

  /* ---------- 판 유형 데이터 (element_surge 는 원소 변형을 합쳐 씀) ---------- */
  function patternData(patterns, pattern, surge) {
    var base = patterns[pattern] || {};
    if (pattern === "element_surge" && base.variants && surge && base.variants[surge]) {
      var vo = base.variants[surge], out = {}, k;
      for (k in base) { if (k !== "variants") out[k] = base[k]; }
      for (k in vo) {
        var v = vo[k];
        if (v && typeof v === "object" && !(v instanceof Array)) {
          var merged = {}, bk = (out[k] && typeof out[k] === "object" && !(out[k] instanceof Array)) ? out[k] : {};
          for (var a in bk) merged[a] = bk[a];
          for (var b in v) merged[b] = v[b];
          out[k] = merged;
        } else if (v != null) {
          out[k] = v;
        }
      }
      return out;
    }
    return base;
  }

  /* ---------- 시그니처 페어 ---------- */
  function pairOf(data, x, y) {
    if (!x || !y) return null;
    var idx = data.signature_pair_index || {};
    if (idx[x + "|" + y] != null) return data.signature_pairs[idx[x + "|" + y]];
    if (idx[y + "|" + x] != null) return data.signature_pairs[idx[y + "|" + x]];
    for (var i = 0; i < (data.signature_pairs || []).length; i++) {
      var p = data.signature_pairs[i];
      if ((p.pair[0] === x && p.pair[1] === y) || (p.pair[0] === y && p.pair[1] === x)) return p;
    }
    return null;
  }

  /* ---------- 주제 결정 ---------- */
  function resolveTopic(ST, t) {
    var def = ST.default_topic || "today";
    if (!t) return def;
    if (ST.topic_variants && Object.prototype.hasOwnProperty.call(ST.topic_variants, t)) return t;
    return def;
  }


  /* ---------- 8) 7장 4단 서사 조립 (v5 · 판 유형별 전환·결론 · 한 줄 답) ---------- */
  function assembleSeven(data, cards, opts) {
    opts = opts || {};
    if (!data || !data.assembly) return null;
    var ST = data.assembly.seven_story;
    if (!ST || !ST.life || !ST.shared || !ST.patterns || !ST.topic_variants) return null;
    if (!cards || cards.length !== 7) return null;

    var topic = resolveTopic(ST, opts.topic);
    var baseSeed = (opts.seed != null ? opts.seed : Math.floor(Math.random() * 1e9));
    var rand = rng(String(baseSeed) + "|" + topic);
    var tv = ST.topic_variants[topic] || ST.topic_variants[ST.default_topic];
    var shared = ST.shared;
    var LIFE = ST.life;
    var KW = ST.keywords || {};

    var items = [], i;
    for (i = 0; i < cards.length; i++) {
      var cd = data.cards && data.cards[cards[i].name];
      if (!cd) return null;
      if (!LIFE[cards[i].name]) return null;
      items.push({ name: cards[i].name, rev: !!cards[i].reversed, d: cd, i: i });
    }
    var cl = classify(items);
    var met = cl.met, g = cl.g, rel = cl.relation, pattern = cl.pattern;
    var P = patternData(ST.patterns, pattern, cl.surge);

    /* 슬롯 7개 = 서로 다른 7장 (assignSeven 이 준 7! 배정을 그대로 1대1로 쓴다 → 슬롯 중복 0) */
    var W = g.blockers[0];
    var b1 = g.blockers[1], b2 = g.blockers[2];
    var X, Y;
    if (b1.rev !== b2.rev) { X = b1.rev ? b2 : b1; Y = b1.rev ? b1 : b2; } /* 정방향=겉, 역방향=속 */
    else { X = b1; Y = b2; }
    var K1 = g.catalysts[0], K2 = g.catalysts[1];
    var C = g.healer, D = g.closer;

    var slots = {
      W: { sym: lifeFor(W, LIFE) }, X: { sym: lifeFor(X, LIFE) }, Y: { sym: lifeFor(Y, LIFE) },
      K1: { sym: lifeFor(K1, LIFE) }, K2: { sym: lifeFor(K2, LIFE) },
      C: { sym: lifeFor(C, LIFE) }, D: { sym: lifeFor(D, LIFE) }
    };
    var env = { slots: slots };
    /* 기운(확장·전환·조율=열림 / 방어·지연·과잉=막힘)에 맞는 문장 틀을 고른다 */
    var fK1 = isPosCard(K1) ? shared.p3Turn_pos : shared.p3Turn_neg;
    var fK2 = isPosCard(K2) ? shared.p3K2_pos : shared.p3K2_neg;
    var fD = isPosCard(D) ? shared.p4D_pos : shared.p4D_neg;
    var fC = isPosCard(C) ? shared.p4C_pos : shared.p4C_neg;

    /* 판의 열림/막힘 — 7장 전체의 열린 기운(확장·전환·조율) 수 openCount 와
       흐름 카드 촉매(K1·K2)·힐러(C)·클로저(D)의 열림 수 posN 을 함께 본다.
       openCount >= 4 이고 posN >= 3 이면 열린 판 → 단정·추진 쪽 결론·한 줄 답,
       아니면 막힌 판 → 유보·조건·관망 쪽 결론·한 줄 답 */
    var posN = (isPosCard(K1) ? 1 : 0) + (isPosCard(K2) ? 1 : 0) + (isPosCard(C) ? 1 : 0) + (isPosCard(D) ? 1 : 0);
    var openCount = 0;
    for (i = 0; i < items.length; i++) if (isPosCard(items[i])) openCount++;
    var openState = (openCount >= 4 && posN >= 3) ? "open" : "blocked";
    function statePool(obj) {
      if (!obj) return [];
      if (obj.open || obj.blocked) return (obj[openState] && obj[openState].length) ? obj[openState] : (obj.open || obj.blocked || []);
      return obj;
    }
    function pickI(arr) { if (!arr || !arr.length) return -1; return Math.floor(rand() * arr.length) % arr.length; }
    function pickAt(arr) { var k = pickI(arr); return k >= 0 ? arr[k] : ""; }

    var CONCPOOL = statePool(P.conclusion);
    var conI = pickI(CONCPOOL);
    var concl = conI >= 0 ? CONCPOOL[conI] : { t: "", form: "", level: 0 };
    var conclText = (typeof concl === "string") ? concl : (concl.t || "");
    var LEADPOOL = statePool(P.lead);
    var leadI = pickI(LEADPOOL);
    var leadTail = leadI >= 0 ? LEADPOOL[leadI] : "";
    var leadLine = (tv.lead ? tv.lead + " " : "") + leadTail;

    var style = {
      openState: openState, posN: posN, openCount: openCount,
      lead: leadI, conclusion: conI,
      conclusionForm: concl.form || "", conclusionLevel: concl.level || 0
    };

    function pool(name) { return (P[name] && P[name].length) ? P[name] : []; }

    /* ---------- ① 1단: 공감 · 지금 상황 비유 (W) ---------- */
    var p1 = [];
    var oi = pickI(tv.open); style.open = oi;
    if (oi >= 0) p1.push(tv.open[oi]);
    var wi = pickI(shared.p1W); style.p1W = wi;
    var p1WText = fillTpl(shared.p1W[wi] || "", env);
    var sceneArr = tv.scene || [];
    var sci = pickI(sceneArr); style.scene = sci;
    var p1Scene = sci >= 0 ? sceneArr[sci] : "";
    if (rand() < 0.5) { if (p1Scene) p1.push(p1Scene); p1.push(p1WText); }
    else { p1.push(p1WText); if (p1Scene) p1.push(p1Scene); }
    var empArr = pool("empathy");
    var emi = pickI(empArr); style.empathy = emi;
    if (emi >= 0) p1.push(empArr[emi]);
    var stkArr = tv.stake || []; var ski = pickI(stkArr); style.stake = ski;
    if (ski >= 0) p1.push(stkArr[ski]);

    /* ---------- ② 2단: 속사정 — 겉(X) vs 속(Y) ---------- */
    var p2 = [];
    var p2li = pickI(shared.p2Lead); style.p2Lead = p2li;
    if (p2li >= 0) p2.push(shared.p2Lead[p2li]);
    var p2xi = pickI(shared.p2X); style.p2X = p2xi;
    p2.push(fillTpl(shared.p2X[p2xi] || "", env));
    var p2yi = pickI(shared.p2Y); style.p2Y = p2yi;
    p2.push(fillTpl(shared.p2Y[p2yi] || "", env));
    var p2Arr = pool("p2"); var p2ci = pickI(p2Arr); style.p2 = p2ci;
    var p2Core = p2ci >= 0 ? p2Arr[p2ci] : "";
    var betArr = shared.between; var beti = pickI(betArr); style.between = beti;
    var p2Bet = beti >= 0 ? betArr[beti] : "";
    if (rand() < 0.5) { if (p2Bet) p2.push(p2Bet); if (p2Core) p2.push(p2Core); }
    else { if (p2Core) p2.push(p2Core); if (p2Bet) p2.push(p2Bet); }

    /* ---------- ③ 3단: 판 유형별 전환 (turnLead → [stay] → K1 → [turnMid] → K2 → turnEnd + bridge) ---------- */
    var p3 = [];
    var tlArr = P.turnLead || []; var tli = pickI(tlArr); style.turnLead = tli;
    if (tli >= 0) p3.push(tlArr[tli]);
    if (P.stay && P.stay.length) { var sti = pickI(P.stay); style.stay = sti; if (sti >= 0) p3.push(P.stay[sti]); }
    var k1i = pickI(fK1); style.p3Turn = k1i;
    p3.push(fillTpl(fK1[k1i] || "", env));
    var tmArr = P.turnMid || []; var tmi = pickI(tmArr); style.turnMid = tmi;
    var tmText = tmi >= 0 ? tmArr[tmi] : "";
    if (P.midAfter === "k1" && tmText) p3.push(tmText);
    var k2i = pickI(fK2); style.p3K2 = k2i;
    p3.push(fillTpl(fK2[k2i] || "", env));
    if (P.midAfter !== "k1" && tmText) p3.push(tmText);
    var teArr = P.turnEnd || []; var tei = pickI(teArr); style.turnEnd = tei;
    if (tei >= 0) p3.push(teArr[tei]);
    var brArr = tv.bridge || []; var bri = pickI(brArr); style.bridge = bri;
    if (bri >= 0) p3.push(brArr[bri]);

    /* ---------- ④ 4단: 결론(판 유형 × 열림/막힘) + D·C + 오늘의 한 걸음 + 여운 ---------- */
    var p4 = [];
    if (conclText) p4.push(conclText);
    var di = pickI(fD); style.p4D = di; var dT = fillTpl(fD[di] || "", env);
    var ci = pickI(fC); style.p4C = ci; var cT = fillTpl(fC[ci] || "", env);
    if (rand() < 0.5) { if (dT) p4.push(dT); if (cT) p4.push(cT); }
    else { if (cT) p4.push(cT); if (dT) p4.push(dT); }
    var hints = shuffle((tv.hints || []).slice(), rand);
    var hli = pickI(tv.hintLead); style.hintLead = hli;
    p4.push((tv.hintLead[hli] || "") + " " + (hints[0] || ""));
    var cli = pickI(tv.closing); style.closing = cli;
    if (cli >= 0) p4.push(tv.closing[cli] || "");

    var seqs = [p1, p2, p3, p4];
    function emit(seq) {
      var out = [];
      for (var x = 0; x < seq.length; x++) if (seq[x]) out.push(seq[x]);
      return out.join(" ");
    }
    var blocks = [leadLine];
    for (var q = 0; q < seqs.length; q++) {
      var t = emit(seqs[q]);
      if (t) blocks.push(t);
    }
    /* v7: 최종 조립 단계에서 문어체 → 고어체 변환기를 한 번 적용 (한 줄 답 + 본문 4문단 전체) */
    var leadLineArchaic = toArchaic(leadLine);
    blocks[0] = leadLineArchaic;
    for (var q2 = 1; q2 < blocks.length; q2++) blocks[q2] = toArchaic(blocks[q2]);
    var text = blocks.join("\n\n");
    var html = toHtml(text);
    var plen = plainLength(text);
    var coreParaLengths = blocks.map(function (x) { return plainLength(x); });

    /* ---------- 카드별 키워드 (카드 표시·접기 전용 · 본문 비노출) ---------- */
    var cardKeywords = [];
    for (i = 0; i < items.length; i++) cardKeywords.push(keywordFor(KW, items[i].name, items[i].rev));
    var hk = [], hc = [K1, D, K2, C, W];
    for (i = 0; i < hc.length && hk.length < 2; i++) {
      var kws = keywordFor(KW, hc[i].name, hc[i].rev);
      if (!kws.length) continue;
      var pickW = kws[pickI(kws)];
      if (hk.indexOf(pickW) < 0) hk.push(pickW);
    }

    /* ---------- 카드별 한 줄 역할 (본문에 안 씀 · 접기 카드용) ---------- */
    var roleLabel = {};
    for (i = 0; i < g.blockers.length; i++) roleLabel[g.blockers[i].i] = "블로커";
    for (i = 0; i < g.catalysts.length; i++) roleLabel[g.catalysts[i].i] = "촉매";
    roleLabel[C.i] = "힐러"; roleLabel[D.i] = "클로저";
    var cardLines = [];
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      cardLines.push((i + 1) + "번 자리(" + POS_LABEL[i] + ") · " + it.name + (it.rev ? " (역방향)" : "") +
        " · " + (roleLabel[i] || "카드") + " — " + lifeFor(it, LIFE) +
        " / 키워드: " + (cardKeywords[i] || []).join(", "));
    }

    var paras = text.split("\n\n").map(function (x) { return plainLength(x); });
    var sig = pairOf(data, X.name, Y.name);

    return {
      kind: "seven_story_v7",
      topic: topic,
      relation: rel,
      pattern: pattern,
      surgeElement: cl.surge || null,
      signaturePair: sig ? sig.id : null,
      signaturePairNames: sig ? sig.pair.slice() : null,
      leadLine: leadLineArchaic,
      leadState: openState,
      conclusionForm: concl.form || "",
      conclusionLevel: concl.level || 0,
      text: text,
      html: html,
      plainLength: plen,
      coreLength: plen,
      coreParaLengths: coreParaLengths,
      cardLines: cardLines,
      cardKeywords: cardKeywords,
      highlightKeywords: hk,
      paraLengths: paras,
      style: style,
      metrics: {
        element: met.el, elMax: met.elMax, elTop: met.elTop, balanced: met.balanced,
        revCount: met.revCount, majorCount: met.majorCount, courtAce: met.courtAce,
        numericCount: met.numericCount, numericMedian: met.numericMedian,
        relationScores: cl.scores
      },
      roles: {
        blockers: g.blockers.map(function (x) { return x.name; }),
        catalysts: g.catalysts.map(function (x) { return x.name; }),
        healer: C.name,
        closer: D.name,
        anchorW: W.name,
        pair: [X.name, Y.name],
        slots: { W: W.name, X: X.name, Y: Y.name, K1: K1.name, K2: K2.name, C: C.name, D: D.name }
      },
      lifeSituations: {
        W: slots.W.sym, X: slots.X.sym, Y: slots.Y.sym, K1: slots.K1.sym,
        K2: slots.K2.sym, C: slots.C.sym, D: slots.D.sym
      },
      cards: items.map(function (x) { return { name: x.name, reversed: x.rev }; })
    };
  }


  /* ---------- 공개 API ---------- */
  function assemble(data, cards, opts) {
    if (!data || !cards) return null;
    if (cards.length === 7) return assembleSeven(data, cards, opts);
    return null;
  }

  return {
    assemble: assemble,
    assembleSeven: assembleSeven,
    classify: function (data, cards) {
      var items = [];
      for (var i = 0; i < cards.length; i++) {
        var cd = data.cards && data.cards[cards[i].name];
        if (!cd) return null;
        items.push({ name: cards[i].name, rev: !!cards[i].reversed, d: cd, i: i });
      }
      var c = classify(items);
      return { pattern: c.pattern, relation: c.relation, surge: c.surge, metrics: c.met, scores: c.scores };
    },
    toHtml: toHtml,
    plainLength: plainLength,
    toPolite: toPolite,
    toArchaic: toArchaic,
    keywordFor: keywordFor,
    _tokens: { fillTpl: fillTpl, josaFor: josaFor, lifeFor: lifeFor, keywordFor: keywordFor },
    topics: function (data) {
      var ST = data && data.assembly && data.assembly.seven_story;
      if (!ST) return [];
      var out = [ST.default_topic || "today"];
      for (var k in (ST.topic_variants || {})) if (k !== out[0]) out.push(k);
      return out;
    },
    patterns: function (data) {
      var ST = data && data.assembly && data.assembly.seven_story;
      return ST && ST.patterns ? Object.keys(ST.patterns) : [];
    }
  };
});
