/* tarot-v2-engine.js — 한밤타로 V2 통합 리딩 엔진 (3장 · 7장)
   데이터: /hanbam-tarot/tarot-v2-engine-78.json (schema: hanbam-tarot-engine-v2)
   - 1) 역할 자동 배정 (블로커·촉매·힐러·클로저 순열 최적화 · 정/역방향 성향 보정)
   - 2) 관계 규칙 5종 판정 (충돌·파열 / 동맹·과잉 / 촉매·전환 / 해빙·조율 / 역전·반어)
   - 3) 시그니처 페어 36쌍 오버라이드 (전용 장면·대사·행동 아이디어)
   - 4) 길이 조절기: 선택 조각(대사·뒤집힘·코멘트·맺음말·필러) 부분집합 탐색으로
        목표 글자 수(3장 688~712 / 7장 988~1012, 마크다운 제외·공백 포함)에 맞춤
   - 마크다운(**)은 HTML(<strong>)로 변환해 내보냄 (원문 ** 누출 없음)
   브라우저: window.HBTarotV2 / Node: module.exports */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HBTarotV2 = factory();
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
    if (/아니다$/.test(body)) return body.slice(0, -3) + "아닙니다" + dot;
    if (/이다$/.test(body)) return body.slice(0, -2) + "입니다" + dot;
    if (/는다\.?$/.test(w)) return w.slice(0, -2) + "습니다" + dot;      /* 먹는다 → 먹습니다, 쌓는다 → 쌓습니다 */
    var k = body.charAt(body.length - 1);
    if (!isHangulChar(k)) return w;
    var s = splitH(k);
    if (s[2] === T_NIEUN || s[2] === T_RIEUL) return body.slice(0, -1) + compose(s[0], s[1], T_BIEUP) + "니다" + dot;  /* 한다→합니다, 만든다→만듭니다, 길다→깁니다 */
    if (s[2] !== 0) return body + "습니다" + dot;                               /* 있다→있습니다 */
    return body.slice(0, -1) + compose(s[0], s[1], T_BIEUP) + "니다" + dot;    /* 가다→갑니다, 보다→봅니다 */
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

  /* ---------- 시그니처 페어 장면 속 카드 이름 굵게 (인용문 안·다른 단어 속 글자 제외) ---------- */
  var PARTICLE_SRC = "(?:은|는|이|가|을|를|의|에|도|만|과|와|로|야|아|여|요|나|랑|쯤|까지|부터|에게|한테|에서|으로|처럼|보다|마다|이랑|이나|이며|이고|이면|이자|이다|이라는|라는|이지만|에서도|으로는|에서는|에게는|에게도|까지만|부터는|들이|들|이여)";
  var AFTER_PARTICLE = new RegExp("^(?:" + PARTICLE_SRC + ")*(?:$|\\s|[.,!?\"'\u201c\u201d\u2018\u2019()\\[\\]{}·…—\\-])");
  function boldNames(text, names) {
    var ns = (names || []).filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    if (!ns.length) return text;
    var parts = String(text).split(/("[^"]*")/);
    for (var p = 0; p < parts.length; p++) {
      if (parts[p].charAt(0) === "\"") continue;
      var s = parts[p], out = "", i = 0;
      while (i < s.length) {
        var hit = null;
        for (var k = 0; k < ns.length; k++) {
          var nm = ns[k];
          if (s.substr(i, nm.length) === nm) {
            var before = i === 0 ? "" : s.charAt(i - 1);
            var after = s.slice(i + nm.length);
            if (!isHangulChar(before) && AFTER_PARTICLE.test(after)) { hit = nm; break; }
          }
        }
        if (hit) { out += "**" + hit + "**"; i += hit.length; }
        else { out += s.charAt(i); i++; }
      }
      parts[p] = out;
    }
    return parts.join("");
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
  function isMajor(x) { return x.d.arcana === "major"; }
  function rankOf(x) { return x.d.rank || ""; }
  function isMinorCourt(x) { var r = rankOf(x); return r === "에이스" || r === "시종" || r === "기사"; }
  function elemClash(a, b) { return (a === "불" && b === "물") || (a === "물" && b === "불"); }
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

  /* ---------- 1) 역할 배정 ---------- */
  var PERM3 = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  function assignThree(items, rand) {
    var best = -Infinity, cands = [];
    for (var i = 0; i < PERM3.length; i++) {
      var p = PERM3[i];
      var s = roleScore(items[p[0]], "blocker") + roleScore(items[p[1]], "catalyst") + 0.5 * roleScore(items[p[2]], "closer") + roleScore(items[p[2]], "healer");
      if (s > best + 1e-9) { best = s; cands = [p]; }
      else if (Math.abs(s - best) < 1e-9) cands.push(p);
    }
    return cands[Math.floor(rand() * cands.length) % cands.length];
  }
  function permute7() {
    var out = [], a = [0, 1, 2, 3, 4, 5, 6];
    (function rec(k) {
      if (k === 7) { out.push(a.slice()); return; }
      for (var i = k; i < 7; i++) { var t = a[k]; a[k] = a[i]; a[i] = t; rec(k + 1); t = a[k]; a[k] = a[i]; a[i] = t; }
    })(0);
    return out;
  }
  var PERM7 = null;
  function assignSeven(items, rand) {
    if (!PERM7) PERM7 = permute7();
    var best = -Infinity, cands = [];
    for (var i = 0; i < PERM7.length; i++) {
      var p = PERM7[i];
      var s = 0;
      for (var k = 0; k < 3; k++) s += roleScore(items[p[k]], "blocker");
      s += roleScore(items[p[3]], "catalyst") + roleScore(items[p[4]], "catalyst");
      s += roleScore(items[p[5]], "healer") + roleScore(items[p[6]], "closer");
      if (s > best + 1e-9) { best = s; cands = [p]; }
      else if (Math.abs(s - best) < 1e-9) cands.push(p);
    }
    var ch = cands[Math.floor(rand() * cands.length) % cands.length];
    var blockers = [items[ch[0]], items[ch[1]], items[ch[2]]].sort(function (a, b) { return roleScore(b, "blocker") - roleScore(a, "blocker") || 0; });
    var cats = [items[ch[3]], items[ch[4]]].sort(function (a, b) { return roleScore(b, "catalyst") - roleScore(a, "catalyst") || 0; });
    return { blockers: blockers, catalysts: cats, healer: items[ch[5]], closer: items[ch[6]] };
  }

  /* ---------- 2) 관계 규칙 5종 판정 ---------- */
  var RELS = ["clash_rupture", "alliance_excess", "catalyst_shift", "thaw_harmony", "reversal_irony"];
  function detectThree(A, B, C, rand) {
    var s = { clash_rupture: 0, alliance_excess: 0, catalyst_shift: 0, thaw_harmony: 0, reversal_irony: 0 };
    var apA = activePol(A), apB = activePol(B), apC = activePol(C);
    var revCount = (A.rev ? 1 : 0) + (B.rev ? 1 : 0) + (C.rev ? 1 : 0);
    /* 충돌·파열: 확장↔방어 / 불↔물 */
    if ((apA === "확장" && apB === "방어") || (apA === "방어" && apB === "확장")) s.clash_rupture += 3;
    if (elemClash(A.d.element, B.d.element)) s.clash_rupture += 3;
    if ((apA === "확장" && apC === "방어") || (apA === "방어" && apC === "확장")) s.clash_rupture += 1;
    if (elemClash(A.d.element, C.d.element)) s.clash_rupture += 1;
    /* 동맹·과잉: 같은 원소·성향 겹침 */
    if (A.d.element === B.d.element) s.alliance_excess += 2.5;
    if (apA === apB) s.alliance_excess += 2.5;
    if (A.d.suit && A.d.suit === B.d.suit) s.alliance_excess += 1.5;
    if (B.d.element === C.d.element || A.d.element === C.d.element) s.alliance_excess += 1.2;
    if (apB === apC || apA === apC) s.alliance_excess += 1.2;
    /* 촉매·전환: 정체·방어 뒤 전환·시종·기사·에이스·메이저 */
    if (isFixedPol(A) && (isMajor(B) || isMinorCourt(B) || B.d.polarity_upright === "전환")) s.catalyst_shift += 3;
    if (B.d.polarity_upright === "전환" || apB === "전환") s.catalyst_shift += 1.5;
    if (isFixedPol(B) && (isMajor(C) || isMinorCourt(C))) s.catalyst_shift += 1.5;
    if (apA === "지연") s.catalyst_shift += 0.6;
    /* 해빙·조율: 날 선 카드 뒤 여왕·절제·별·컵 */
    if (isSharp(A) && isSoften(B)) s.thaw_harmony += 3;
    if (isSharp(B) && isSoften(C)) s.thaw_harmony += 2;
    if (apC === "조율") s.thaw_harmony += 1.2;
    /* 역전·반어: 역방향 다수 / 극단적 위기 뒤 해·바보·에이스 */
    if (revCount >= 2) s.reversal_irony += 3;
    if (isExtreme(A) && isLucky(B)) s.reversal_irony += 2.5;
    if (A.rev && isLucky(B)) s.reversal_irony += 1.2;
    if (isExtreme(B) && isLucky(C)) s.reversal_irony += 1.5;
    var best = RELS[0], bv = -Infinity;
    for (var i = 0; i < RELS.length; i++) {
      var v = s[RELS[i]] + rand() * 0.9;
      if (v > bv) { bv = v; best = RELS[i]; }
    }
    return best;
  }
  function detectSeven(g, rand) {
    var s = { clash_rupture: 0, alliance_excess: 0, catalyst_shift: 0, thaw_harmony: 0, reversal_irony: 0 };
    var all = g.blockers.concat(g.catalysts, [g.healer, g.closer]);
    var revCount = all.filter(function (x) { return x.rev; }).length;
    var B1 = g.catalysts[0], C = g.healer, D = g.closer;
    var blFixed = g.blockers.filter(isFixedPol).length;
    var blCol = { "확장": 0, "방어": 0, "전환": 0, "조율": 0, "과잉": 0, "지연": 0 };
    g.blockers.forEach(function (x) { blCol[activePol(x)] = (blCol[activePol(x)] || 0) + 1; });
    var blTop = 0; for (var k in blCol) if (blCol[k] > blTop) blTop = blCol[k];
    /* 충돌·파열 */
    if ((activePol(g.blockers[0]) === "확장" && activePol(B1) === "방어") || (activePol(g.blockers[0]) === "방어" && activePol(B1) === "확장")) s.clash_rupture += 3;
    if (elemClash(g.blockers[0].d.element, B1.d.element)) s.clash_rupture += 3;
    if (elemClash(C.d.element, D.d.element)) s.clash_rupture += 2;
    /* 동맹·과잉 */
    if (blTop >= 2) s.alliance_excess += 2.5;
    var el = {}; g.blockers.forEach(function (x) { el[x.d.element] = (el[x.d.element] || 0) + 1; });
    var elTop = 0; for (var e in el) if (el[e] > elTop) elTop = el[e];
    if (elTop >= 2) s.alliance_excess += 2;
    if (g.catalysts[0].d.element === g.catalysts[1].d.element || activePol(g.catalysts[0]) === activePol(g.catalysts[1])) s.alliance_excess += 1;
    /* 촉매·전환: 잠긴 방(방어·지연·과잉) 다수 + 촉매가 전환·확장·메이저·시종/기사/에이스 */
    if (blFixed >= 2 && (isMajor(B1) || isMinorCourt(B1) || activePol(B1) === "확장" || B1.d.polarity_upright === "전환")) s.catalyst_shift += 3.2;
    if (activePol(B1) === "확장" || activePol(B1) === "전환") s.catalyst_shift += 0.8;
    if (g.catalysts.filter(function (x) { return activePol(x) === "확장" || activePol(x) === "전환"; }).length >= 1) s.catalyst_shift += 0.8;
    /* 해빙·조율: 날 선 방 안 + 여왕·절제·별·컵 */
    if (isSoften(C) && (g.blockers.filter(isSharp).length >= 1 || D.d.suit === "컵" || activePol(C) === "조율")) s.thaw_harmony += 3;
    if (isSoften(D)) s.thaw_harmony += 1;
    if (C.d.suit === "컵" || rankOf(C) === "여왕") s.thaw_harmony += 1;
    /* 역전·반어: 역방향 다수(2장 이상) / 빈손·위기 카드 뒤 해·바보·에이스 */
    if (revCount >= 2) s.reversal_irony += 2.4;
    if (revCount >= 3) s.reversal_irony += 1.5;
    if (isExtreme(g.blockers[0]) && (isLucky(C) || isLucky(D))) s.reversal_irony += 2;
    if (isLucky(D) || isLucky(C)) s.reversal_irony += 0.6;
    var best = RELS[0], bv = -Infinity;
    for (var i = 0; i < RELS.length; i++) {
      var v = s[RELS[i]] + rand() * 0.9;
      if (v > bv) { bv = v; best = RELS[i]; }
    }
    return best;
  }

  /* ---------- 3) 시그니처 페어 찾기 ---------- */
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
  function findPairThree(data, A, B, C) {
    var p = pairOf(data, A.name, B.name); if (p) return p;   /* R1-R2 > R2-R3 > R1-R3 */
    p = pairOf(data, B.name, C.name); if (p) return p;
    return pairOf(data, A.name, C.name);
  }

  /* ---------- 템플릿 토큰 치환 ---------- */
  function fillTpl(tpl, env) {
    return String(tpl).replace(/\{([A-Za-z0-9_\uac00-\ud7a3]+)\}/g, function (_, k) {
      var v = resolveToken(k, env);
      return v == null ? "" : v;
    });
  }
  function nameToken(name, suf, env) {
    if (!name) return "";
    /* 템플릿은 최종 표시용 카드명을 **{cardA}** 처럼 스스로 굵게 감싼다 → 조사 없는 토큰은 이름만 돌려준다 */
    if (!suf) return name;
    var b = env && env.bold === false ? name : "**" + name + "**";
    if (JOSA[suf] || suf === "으로로" || suf === "으로/로") return b + josaFor(name, suf === "으로/로" ? "으로로" : suf);
    return b + suf;   /* 도·만·까지·에게·에서 같은 고정 조사 */
  }
  function sceneOf(x) { return toPolite(x.rev ? x.d.reversed_scene : x.d.upright_scene); }
  function resolveToken(key, env) {
    var slots = (env && env.slots) || {};
    if (key === "END") return env.END || "";
    if (key === "dialogue") return env.dialogue || "";
    if (key === "twist") return env.twist || "";
    if (key === "metaphor") return env.metaphor || "";
    if (key === "conclusion") return env.conclusion || "";
    if (key === "reversal_line") return env.reversal_line || "";
    var m;
    if (key === "card" || key.indexOf("card_") === 0) {
      var cs = key === "card" ? "" : key.slice(5);
      return nameToken(env.mainCard, cs, env);
    }
    if ((m = /^card([A-Z][0-9]?)(?:_(.+))?$/.exec(key))) {
      var sl = slots[m[1]]; if (!sl) return "";
      return nameToken(sl.name, m[2] || "", env);
    }
    if ((m = /^obj([A-Z][0-9]?)(?:_(.+))?$/.exec(key))) {
      var so = slots[m[1]]; if (!so) return "";
      var ob = so.d.signature_object || "";
      return m[2] ? ob + josaFor(ob, m[2] === "으로로" ? "으로로" : m[2]) : ob;
    }
    if ((m = /^scene([A-Z][0-9]?)$/.exec(key))) { var s1 = slots[m[1]]; return s1 ? sceneOf(s1) : ""; }
    if ((m = /^orient([A-Z][0-9]?)$/.exec(key))) { var s2 = slots[m[1]]; return s2 && s2.rev ? env.orientPrefix : ""; }
    if ((m = /^twist([A-Z][0-9]?)$/.exec(key))) { var s3 = slots[m[1]]; return s3 ? (s3.rev ? s3.d.reversed_twist : "") : ""; }
    if ((m = /^dlg([A-Z][0-9]?)$/.exec(key))) { var s4 = slots[m[1]]; return s4 ? (s4.d.dialogue_line || "") : ""; }
    return "";
  }

  /* ---------- 선택 조각 부분집합 탐색 (3장) ---------- */
  function chooseSubset(items, build, win, rand) {
    var n = items.length, best = null, bestScore = Infinity, bestText = "";
    var lim = 1 << n;
    for (var mask = 0; mask < lim; mask++) {
      var cost = 0;
      for (var i = 0; i < n; i++) if (mask & (1 << i)) cost += items[i].cost;
      if (cost > bestScore) continue;
      var text = build(mask);
      var L = plainLength(text);
      var dist = L < win[0] ? win[0] - L : (L > win[1] ? L - win[1] : 0);
      var score = cost + dist * 1000 + rand() * 0.04;
      if (score < bestScore) { bestScore = score; best = mask; bestText = text; }
    }
    return { mask: best, text: bestText, score: bestScore };
  }

  /* ---------- 엔딩 ---------- */
  function buildEnding(data, rel, slots, rand) {
    var E = data.endings || {};
    var useRel = rand() < 0.5 && E.by_relation && E.by_relation[rel] && E.by_relation[rel].length;
    var pool = useRel ? E.by_relation[rel] : (E.generic || []);
    if (!pool.length) return "";
    var e = pool[Math.floor(rand() * pool.length) % pool.length];
    var env = { slots: slots, bold: false };
    var m = fillTpl(e.metaphor, env).replace(/\*\*/g, "");
    var c = fillTpl(e.conclusion, env).replace(/\*\*/g, "");
    var fmt = data.assembly && data.assembly.three && data.assembly.three.ending_format || '**"{metaphor} {conclusion}"**';
    return fmt.replace("{metaphor}", m).replace("{conclusion}", c);
  }

  /* ---------- END 변주 고르기 ---------- */
  function pickEndVariants(variants, count, rand, fixedLen) {
    var out = [], used = {};
    for (var i = 0; i < count; i++) {
      var idx, tries = 0;
      do { idx = Math.floor(rand() * variants.length) % variants.length; tries++; } while (used[idx] && tries < 30);
      used[idx] = 1; out.push(variants[idx]);
    }
    return out;
  }

  /* ---------- 3장 조립 ---------- */
  function assembleThree(data, cards, opts) {
    opts = opts || {};
    var rand = rng(opts.seed != null ? opts.seed : Math.floor(Math.random() * 1e9));
    if (!cards || cards.length !== 3) return null;
    var items = [];
    for (var i = 0; i < cards.length; i++) {
      var d = data.cards && data.cards[cards[i].name];
      if (!d) return null;
      items.push({ name: cards[i].name, rev: !!cards[i].reversed, d: d });
    }
    var ASM = data.assembly.three;
    var orientPrefix = ASM.orient_reversed_prefix || "뒤집힌 자리에서 ";
    var win = data.assembly.length_governor && data.assembly.length_governor.three_window || [688, 712];

    var perm = assignThree(items, rand);
    var A = items[perm[0]], B = items[perm[1]], C = items[perm[2]];
    var slots = { A: A, B: B, C: C };
    var rel = detectThree(A, B, C, rand);
    var RR = data.relation_rules[rel];
    var pair = findPairThree(data, A, B, C);

    var env = { slots: slots, orientPrefix: orientPrefix, bold: true };
    var opening = (rand() < 0.5 && ASM.openings[rel]) ? ASM.openings[rel] : pick(ASM.openings_generic, rand);

    /* 선택 조각 */
    var opt = [];
    var addOpt = function (id, text, cost) { opt.push({ id: id, text: text, cost: cost, len: plainLength(text) + 1 }); };
    var dlgCard = (rand() < 0.65) ? B : A;
    var dlgBlock = fillTpl(ASM.dialogue_block, { slots: slots, mainCard: dlgCard.name, dialogue: dlgCard.d.dialogue_line, bold: true });
    var dlgCBlock = fillTpl(ASM.dialogue_block_c, { dialogue: C.d.dialogue_line, bold: true });
    var revLines = function (x) {
      var t = ASM.reversal_lines[Math.floor(rand() * ASM.reversal_lines.length) % ASM.reversal_lines.length];
      return fillTpl(t, { twist: x.d.reversed_twist });
    };
    var commentText = pair ? pick(ASM.pair_comments, rand) : pick([RR.comment_3, RR.comment_3_alt], rand);
    var closing = pick(data.assembly.closing_lines || [], rand);
    var fillers = shuffle(data.assembly.fillers || [], rand);

    var idxDlg = -1, idxDlgC = -1, idxPairDlg = -1, idxComment = -1, idxRevA = -1, idxRevB = -1, idxRevC = -1, idxClose = -1, idxF1 = -1, idxF2 = -1;

    if (pair) {
      addOpt("pairDlg", " " + fillTpl(ASM.pair_dialogue_block, { dialogue: pair.dialogue }), 0.1); idxPairDlg = opt.length - 1;
    } else {
      addOpt("dlg", " " + dlgBlock, 0.1); idxDlg = opt.length - 1;
    }
    addOpt("dlgC", " " + dlgCBlock, 0.1); idxDlgC = opt.length - 1;
    if (!pair) { addOpt("comment", " " + commentText, 0.4); idxComment = opt.length - 1; }
    else { addOpt("pairComment", " " + commentText, 0.4); idxComment = opt.length - 1; }
    if (A.rev) { addOpt("revA", " " + revLines(A), 0.2); idxRevA = opt.length - 1; }
    if (B.rev) { addOpt("revB", " " + revLines(B), 0.2); idxRevB = opt.length - 1; }
    if (C.rev) { addOpt("revC", " " + revLines(C), 0.2); idxRevC = opt.length - 1; }
    addOpt("closing", " " + closing, 0.8); idxClose = opt.length - 1;
    if (fillers[0]) { addOpt("f1", " " + fillers[0], 1.0); idxF1 = opt.length - 1; }
    if (fillers[1]) { addOpt("f2", " " + fillers[1], 1.0); idxF2 = opt.length - 1; }

    /* 아이디어 두 가지 (END 변주 포함) */
    function ideasBlock(endA, endB) {
      var lead = ASM.ideas_lead || "현실 아이디어 두 가지.";
      var idea1, why = "";
      if (pair) {
        idea1 = pair.action_tip;
      } else {
        var ri = data.reality_ideas.relation_ideas[rel];
        var it = ri[Math.floor(randFixed(0) * ri.length) % ri.length];
        var txt = fillTpl(it.text, { slots: slots, END: endA, bold: true });
        idea1 = txt; why = it.why || "";
      }
      var bc = data.reality_ideas.by_card[C.name] || [];
      var idea2 = (bc.length ? bc[Math.floor(randFixed(1) * bc.length) % bc.length] : "") + endB;
      return lead + " 첫째, " + idea1 + (why ? " " + why : "") + " 둘째, " + idea2;
    }
    /* randFixed: 같은 리딩 안에서 변주를 섞기 위한 고정 난수 */
    var fixedSeeds = [rand(), rand(), rand(), rand(), rand(), rand()];
    function randFixed(i) { return fixedSeeds[i % fixedSeeds.length]; }

    var sceneA = fillTpl("{cardA_은는} {orientA}{sceneA}", env);
    var sceneB = fillTpl("{cardB_은는} {orientB}{sceneB}", env);
    var leadIdx = Math.floor(rand() * ASM.turn3_leads.length) % ASM.turn3_leads.length;
    var turn3Lead = fillTpl(ASM.turn3_leads[leadIdx], env);
    var sceneC = sceneOf(C);
    var bridge = fillTpl(RR.bridge_3, env);
    var pairScene = pair ? boldNames(toPolite(pair.scene), [pair.pair[0], pair.pair[1]]) : "";

    var endVariants = data.reality_ideas.ending_variants || ["세요."];
    var eA = endVariants[Math.floor(rand() * endVariants.length) % endVariants.length];
    var eB = endVariants[Math.floor(rand() * endVariants.length) % endVariants.length];
    if (eB === eA) eB = endVariants[(endVariants.indexOf(eA) + 1) % endVariants.length];
    var ideas = ideasBlock(eA, eB);
    var ending = buildEnding(data, rel, slots, rand);

    var build = function (mask) {
      var on = function (i) { return i >= 0 && (mask & (1 << i)) !== 0; };
      var p2 = [];
      if (pair) {
        p2.push(pairScene);
        if (on(idxPairDlg)) p2.push(opt[idxPairDlg].text.trim());
        if (on(idxComment)) p2.push(opt[idxComment].text.trim());
      } else {
        p2.push(bridge);
        p2.push(sceneA);
        if (on(idxRevA)) p2.push(opt[idxRevA].text.trim());
        p2.push(sceneB);
        if (on(idxRevB)) p2.push(opt[idxRevB].text.trim());
        if (on(idxDlg)) p2.push(opt[idxDlg].text.trim());
        if (on(idxComment)) p2.push(opt[idxComment].text.trim());
      }
      var p3 = [turn3Lead + " " + (C.rev ? orientPrefix : "") + sceneC];
      if (on(idxRevC)) p3.push(opt[idxRevC].text.trim());
      if (on(idxDlgC)) p3.push(opt[idxDlgC].text.trim());
      var p5 = [ending];
      if (on(idxClose)) p5.push(opt[idxClose].text.trim());
      if (on(idxF1)) p5.push(opt[idxF1].text.trim());
      if (on(idxF2)) p5.push(opt[idxF2].text.trim());
      return [opening, p2.join(" "), p3.join(" "), ideas, p5.join(" ")].join("\n\n");
    };

    var res = chooseSubset(opt, build, win, rand);
    var text = res.text;
    var html = toHtml(text);
    return {
      kind: "three", text: text, html: html, plainLength: plainLength(text),
      relation: rel, signaturePair: pair ? pair.id : null,
      roles: { A: A.name, B: B.name, C: C.name },
      cards: items.map(function (x) { return { name: x.name, reversed: x.rev }; })
    };
  }

  /* ---------- 7장 조립 ---------- */
  function assembleSeven(data, cards, opts) {
    opts = opts || {};
    var rand = rng(opts.seed != null ? opts.seed : Math.floor(Math.random() * 1e9));
    if (!cards || cards.length !== 7) return null;
    var items = [];
    for (var i = 0; i < cards.length; i++) {
      var d = data.cards && data.cards[cards[i].name];
      if (!d) return null;
      items.push({ name: cards[i].name, rev: !!cards[i].reversed, d: d });
    }
    var ASM7 = data.assembly.seven, ASM3 = data.assembly.three;
    var orientPrefix = ASM3.orient_reversed_prefix || "뒤집힌 자리에서 ";
    var win = data.assembly.length_governor && data.assembly.length_governor.seven_window || [988, 1012];

    var g = assignSeven(items, rand);
    var A1 = g.blockers[0], A2 = g.blockers[1], A3 = g.blockers[2], B1 = g.catalysts[0], B2 = g.catalysts[1], C = g.healer, D = g.closer;
    var slots = { A1: A1, A2: A2, A3: A3, B1: B1, B2: B2, C: C, D: D, B: B1, A: A1 };
    var rel = detectSeven(g, rand);
    var RR = data.relation_rules[rel];

    /* 시그니처 페어: 같은 장 안 (1장 동맹 3장 / 2장 난입 2장) */
    var pair = pairOf(data, A1.name, A2.name) || pairOf(data, A1.name, A3.name) || pairOf(data, A2.name, A3.name) || pairOf(data, B1.name, B2.name);
    var pairChapter = null;
    if (pair) {
      if ((pair.pair[0] === B1.name || pair.pair[0] === B2.name) && (pair.pair[1] === B1.name || pair.pair[1] === B2.name)) pairChapter = 2;
      else pairChapter = 1;
    }

    var env = { slots: slots, orientPrefix: orientPrefix, bold: true };
    var opening = (rand() < 0.5 && ASM7.openings[rel]) ? ASM7.openings[rel] : pick(ASM7.openings_generic, rand);
    var headers = ASM7.headers;
    var pairScene = pair ? boldNames(toPolite(pair.scene), [pair.pair[0], pair.pair[1]]) : "";
    var pairDlgBlock = pair ? fillTpl(ASM3.pair_dialogue_block, { dialogue: pair.dialogue }) : "";

    /* 1장 문장 */
    var ch1Open = fillTpl(ASM7.ch1_open, env) + " " + (A1.rev ? orientPrefix : "") + sceneOf(A1);
    var ch1JoinFull = fillTpl(ASM7.ch1_join_full, env);
    var ch1JoinObj = fillTpl(ASM7.ch1_join_obj, env);
    var ch1AddFull = fillTpl(ASM7.ch1_add_full, env);
    var ch1AddObj = fillTpl(ASM7.ch1_add_obj, env);
    var ch2Lead = fillTpl(RR.catalyst_lead_7, env) + " " + (B1.rev ? orientPrefix : "") + sceneOf(B1);
    var ch2JoinFull = fillTpl(ASM7.ch2_join_full, env);
    var ch2JoinObj = fillTpl(ASM7.ch2_join_obj, env);
    var ch3Lead = fillTpl(RR.heal_lead_7, env) + " " + (C.rev ? orientPrefix : "") + sceneOf(C);
    var ch5Lead = fillTpl(ASM7.ch5_lead, env) + " " + (D.rev ? orientPrefix : "") + sceneOf(D);
    var allianceNote = RR.alliance_note_7 || "";

    var revLineText = function (x) {
      var line = ASM7.reversal_lines[Math.floor(rand() * ASM7.reversal_lines.length) % ASM7.reversal_lines.length];
      var rl = fillTpl(line, { twist: x.d.reversed_twist });
      return fillTpl(ASM7.reversal_line_style, { slots: slots, bold: false, reversal_line: rl, mainCard: x.name })
        .replace("{card}", x.name);
    };

    /* 선택 조각 */
    var opt = [];
    var addOpt = function (id, text, cost) { opt.push({ id: id, text: text, cost: cost, len: plainLength(text) + 1 }); };
    var idx = {};
    if (pair) { addOpt("pairDlg", " " + pairDlgBlock, 0.1); idx.pairDlg = opt.length - 1; }
    if (allianceNote) { addOpt("note", " " + allianceNote, 0.4); idx.note = opt.length - 1; }
    var dlgTargets = [["dlgB1", B1], ["dlgC", C], ["dlgD", D]];
    dlgTargets.forEach(function (t) {
      var x = t[1];
      if ((pair && pairChapter === 2 && x === B1)) return;   /* 페어 장면이 대사를 이미 품음 */
      var block = x === C
        ? fillTpl(ASM3.dialogue_block_c, { dialogue: x.d.dialogue_line })
        : fillTpl(ASM3.dialogue_block, { slots: slots, mainCard: x.name, dialogue: x.d.dialogue_line, bold: true });
      addOpt(t[0], " " + block, 0.1); idx[t[0]] = opt.length - 1;
    });
    [["revA1", A1], ["revA2", A2], ["revA3", A3], ["revB1", B1], ["revB2", B2], ["revC", C], ["revD", D]].forEach(function (t) {
      if (!t[1].rev) return;
      addOpt(t[0], " " + revLineText(t[1]), 0.2); idx[t[0]] = opt.length - 1;
    });
    var closing = pick(data.assembly.closing_lines || [], rand);
    addOpt("closing", " " + closing, 0.8); idx.closing = opt.length - 1;
    var fillers = shuffle(data.assembly.fillers || [], rand);
    if (fillers[0]) { addOpt("f1", " " + fillers[0], 1.0); idx.f1 = opt.length - 1; }
    if (fillers[1]) { addOpt("f2", " " + fillers[1], 1.0); idx.f2 = opt.length - 1; }

    /* 아이디어: END 변주 (서로 다른 것 3개) */
    var endVariants = data.reality_ideas.ending_variants || ["세요."];
    var END_SETS = [];
    for (var a = 0; a < endVariants.length; a++) for (var b = 0; b < endVariants.length; b++) for (var c = 0; c < endVariants.length; c++) {
      if (a === b || b === c || a === c) continue;
      END_SETS.push([endVariants[a], endVariants[b], endVariants[c]]);
    }
    if (!END_SETS.length) END_SETS.push([endVariants[0], endVariants[0], endVariants[0]]);

    /* 아이디어 문장 (END 제외 본문은 고정) */
    var riPool = data.reality_ideas.relation_ideas[rel];
    var riIdx = Math.floor(rand() * riPool.length) % riPool.length;
    var ri = riPool[riIdx];
    var idea1Base, why1 = "";
    if (pair) { idea1Base = pair.action_tip; why1 = ""; }
    else { idea1Base = fillTpl(ri.text, { slots: slots, END: "", bold: true }); why1 = ri.why || ""; }
    var bcB = data.reality_ideas.by_card[B2.name] && data.reality_ideas.by_card[B2.name].length ? data.reality_ideas.by_card[B2.name] : (data.reality_ideas.by_card[B1.name] || [""]);
    var bcC = data.reality_ideas.by_card[C.name] || [""];
    var idea2Base = bcB[Math.floor(rand() * bcB.length) % bcB.length];
    var idea3Base = bcC[Math.floor(rand() * bcC.length) % bcC.length];
    var ideasLead = ASM7.ideas_lead || "조합 맞춤 아이디어 세 가지.";

    function ideasText(endTriple) {
      var eA = endTriple[0], eB = endTriple[1], eC = endTriple[2];
      var i1 = pair ? idea1Base : (idea1Base + eA);
      var i2 = idea2Base + eB, i3 = idea3Base + eC;
      return ideasLead + " 첫째, " + i1 + (why1 ? " " + why1 : "") + " 둘째, " + i2 + " 셋째, " + i3;
    }

    var ending = buildEnding(data, rel, slots, rand);

    /* 길이 계산용: 조각별 길이 */
    var piecesLen = {
      opening: plainLength(opening),
      h: headers.map(function (x) { return plainLength(x); })
    };
    var ch1Base = ch1Open + " ";
    var ch1Join = [ch1JoinFull, ch1JoinObj], ch1Add = [ch1AddFull, ch1AddObj], ch2Join = [ch2JoinFull, ch2JoinObj];

    /* 슬롯(모드 + END 세트) 조합과 선택 조각 부분집합을 함께 탐색 */
    var optItems = opt;
    var nOpt = optItems.length;
    /* 부분집합 합·비용 미리 계산 */
    var subLen = new Array(1 << nOpt), subCost = new Array(1 << nOpt), subMask = new Array(1 << nOpt);
    for (var m = 0; m < (1 << nOpt); m++) {
      var ll = 0, cc = 0;
      for (var i2 = 0; i2 < nOpt; i2++) if (m & (1 << i2)) { ll += optItems[i2].len; cc += optItems[i2].cost; }
      subLen[m] = ll; subCost[m] = cc; subMask[m] = m;
    }
    var order = subMask.slice().sort(function (x, y) { return subCost[x] - subCost[y] || x - y; });

    var bestScore = Infinity, bestChoose = null;
    function consider(fixedLen, modeA2, modeA3, modeB2, endSet, modeDlgPair) {
      for (var k = 0; k < order.length; k++) {
        var sm = order[k];
        if (subCost[sm] > bestScore) break;
        var L = fixedLen + subLen[sm];
        var dist = L < win[0] ? win[0] - L : (L > win[1] ? L - win[1] : 0);
        var sc = subCost[sm] + dist * 1000;
        if (sc < bestScore - 1e-9) { bestScore = sc; bestChoose = { a2: modeA2, a3: modeA3, b2: modeB2, ends: endSet, mask: sm }; }
      }
    }
    /* u의 길이는 문단·장 머리·공백은 모두 명시적으로 합산 (build 와 같은 순서로 계산해야 함) */
    function sevenFixedLen(modeA2, modeA3, modeB2, endSet) {
      /* build(mode,mask) 와 똑같은 뼈대로 join 길이를 구한다: partsLen 합 + (parts-1) 개의 공백 + 문단 사이 "\n\n" */
      var t = buildSeven(modeA2, modeA3, modeB2, endSet, 0, true);
      return plainLength(t);
    }
    /* 전체 후보: 모드 8 × END 세트 × (페어 대사 유무 대신 mask 로 처리) */
    for (var ma2 = 0; ma2 < 2; ma2++) for (var ma3 = 0; ma3 < 2; ma3++) for (var mb2 = 0; mb2 < 2; mb2++) {
      for (var es = 0; es < END_SETS.length; es++) {
        consider(sevenFixedLen(ma2, ma3, mb2, END_SETS[es]), ma2, ma3, mb2, END_SETS[es]);
      }
    }

    var chosen = bestChoose || { a2: 0, a3: 0, b2: 0, ends: END_SETS[0], mask: 0 };
    var text = buildSeven(chosen.a2, chosen.a3, chosen.b2, chosen.ends, chosen.mask, false);

    function buildSeven(modeA2, modeA3, modeB2, endSet, mask, lenOnly) {
      var on = function (i) { return i != null && (mask & (1 << i)) !== 0; };
      var ide = ideasText(endSet);
      /* 1장 */
      var c1 = [];
      if (pairChapter === 1 && pair) {
        c1.push(ch1Open);
        c1.push(pairScene);
        if (on(idx.pairDlg)) c1.push(opt[idx.pairDlg].text.trim());
        /* 페어에 없는 한 장은 join/add 문장 중 하나로 */
        var inPair = function (x) { return pair.pair[0] === x.name || pair.pair[1] === x.name; };
        var rest = [A2, A3].filter(function (x) { return !inPair(x); });
        if (rest.length === 1) {
          /* 남은 카드를 A3 자리로 */
          var saved = slots.A3; slots.A3 = rest[0];
          var extraFull = fillTpl(ASM7.ch1_add_full, env), extraObj = fillTpl(ASM7.ch1_add_obj, env);
          slots.A3 = saved;
          c1.push(modeA3 === 0 ? extraFull : extraObj);
        }
      } else {
        c1.push(ch1Open);
        c1.push(modeA2 === 0 ? ch1JoinFull : ch1JoinObj);
        c1.push(modeA3 === 0 ? ch1AddFull : ch1AddObj);
      }
      if (on(idx.note)) c1.push(opt[idx.note].text.trim());
      if (on(idx.revA1)) c1.push(opt[idx.revA1].text.trim());
      if (!(pairChapter === 1 && pair)) {
        if (on(idx.revA2)) c1.push(opt[idx.revA2].text.trim());
        if (on(idx.revA3)) c1.push(opt[idx.revA3].text.trim());
      } else {
        if (on(idx.revA2)) c1.push(opt[idx.revA2].text.trim());
        if (on(idx.revA3)) c1.push(opt[idx.revA3].text.trim());
      }
      /* 2장 */
      var c2 = [];
      if (pairChapter === 2 && pair) {
        c2.push(ch2Lead);
        c2.push(pairScene);
        if (on(idx.pairDlg)) c2.push(opt[idx.pairDlg].text.trim());
        var inP2 = function (x) { return pair.pair[0] === x.name || pair.pair[1] === x.name; };
        var rest2 = [B1, B2].filter(function (x) { return !inP2(x); });
        if (rest2.length === 1) {
          var saved2 = slots.B2; slots.B2 = rest2[0];
          var exFull2 = fillTpl(ASM7.ch2_join_full, env), exObj2 = fillTpl(ASM7.ch2_join_obj, env);
          slots.B2 = saved2;
          c2.push(modeB2 === 0 ? exFull2 : exObj2);
        }
      } else {
        c2.push(ch2Lead);
        c2.push(modeB2 === 0 ? ch2JoinFull : ch2JoinObj);
      }
      if (on(idx.revB1)) c2.push(opt[idx.revB1].text.trim());
      if (!(pairChapter === 2 && pair) && on(idx.revB2)) c2.push(opt[idx.revB2].text.trim());
      if (on(idx.dlgB1)) c2.push(opt[idx.dlgB1].text.trim());
      /* 3장 */
      var c3 = [ch3Lead];
      if (on(idx.revC)) c3.push(opt[idx.revC].text.trim());
      if (on(idx.dlgC)) c3.push(opt[idx.dlgC].text.trim());
      /* 4장 */
      var c4 = [ide];
      /* 5장 */
      var c5 = [ch5Lead];
      if (on(idx.revD)) c5.push(opt[idx.revD].text.trim());
      if (on(idx.dlgD)) c5.push(opt[idx.dlgD].text.trim());
      c5.push(ending);
      if (on(idx.closing)) c5.push(opt[idx.closing].text.trim());
      if (on(idx.f1)) c5.push(opt[idx.f1].text.trim());
      if (on(idx.f2)) c5.push(opt[idx.f2].text.trim());

      var paras = [opening,
        headers[0] + "\n" + c1.join(" "),
        headers[1] + "\n" + c2.join(" "),
        headers[2] + "\n" + c3.join(" "),
        headers[3] + "\n" + c4.join(" "),
        headers[4] + "\n" + c5.join(" ")
      ];
      return paras.join("\n\n");
    }

    var html = toHtml(text);
    return {
      kind: "seven", text: text, html: html, plainLength: plainLength(text),
      relation: rel, signaturePair: pair ? pair.id : null,
      roles: { blockers: g.blockers.map(function (x) { return x.name; }), catalysts: g.catalysts.map(function (x) { return x.name; }), healer: C.name, closer: D.name },
      cards: items.map(function (x) { return { name: x.name, reversed: x.rev }; })
    };
  }

  /* ---------- 공개 API ---------- */
  function assemble(data, cards, opts) {
    if (!data || !cards) return null;
    if (cards.length === 3) return assembleThree(data, cards, opts);
    if (cards.length === 7) return assembleSeven(data, cards, opts);
    return null;
  }

  return {
    assemble: assemble,
    assembleThree: assembleThree,
    assembleSeven: assembleSeven,
    toHtml: toHtml,
    plainLength: plainLength,
    toPolite: toPolite,
    boldNames: boldNames
  };
});
