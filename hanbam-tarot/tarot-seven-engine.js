/* tarot-seven-engine.js — 한밤타로 7장 「질문자 상황 비유 · 판 유형별 전환·결론」 4단 리딩 엔진 (v10)
   데이터: tarot-v2-engine-78.json → assembly.seven_story(life·keywords·shared·patterns·topic_variants)
   v8: (1) v7 의 길이 제한 제거는 그대로 둔다 — length_governor.seven_story_window/seven_story_hard 를 읽지 않고
           windowHit·hardOk·lengthRange 같은 길이 판정 필드도 내보내지 않는다. plainLength 는 통계용 측정값일 뿐,
           문장을 더하거나 잘라 길이를 맞추는 장치가 없다(자연 분량).
       (2) v7 의 문어체(합니다체) → 고어체 변환(toArchaic)은 원래대로 되돌렸다 — 본문은 데이터의 합니다체 그대로다.
       (3) 대신 최종 조립 단계에서 '어려운 말 검토기' toPlain(text) 을 한 번 적용한다.
           대상은 한 줄 답(leadLine) + 본문 text(그래서 html 도 바뀐 본문으로 만든다).
           EASY_MAP 의 어려운 말(한자어·딱딱한 추상어)을 초등학생도 아는 쉬운 일상어로 바꾸고,
           조사(이/가·을/를·은/는·과/와·으로/로·이라는/라는 등)는 바꾼 말의 받침에 맞춰 다시 고른다.
           cardLines·cardKeywords·keywords·트렌드 측정값은 바꾸지 않는다. HBSeven.toPlain·HBSeven.reviewEasy 로도 노출한다.
           reviewEasy(text) 는 바꾸고 난 뒤 남은 어려운 말 개수를 센다(0 이어야 한다).
   v9: v8 위에 '재미·공감' 리딩 1원칙 + '내 이야기' 5요소를 얹었다.
       (1) 구체적인 생활 장면 1개(tv.scene) · (2) 겉과 속의 모순 짚기(p2Lead·p2X·p2Y·between·p2)
       (3) 내 말투·내 단어(위 toPlain 검토기 그대로) · (4) 시간·조건이 박힌 결론(patterns conclusion·lead)
       (5) 사용자가 자기 사연을 채워 넣는 빈칸 질문 1개 — tv.blank 에서 1개 골라 ④ 결론 문단 끝(여운 다음)에 붙인다.
       style.blank 에 그 자리를 남긴다(같은 카드·같은 seed → 같은 질문). 길이 제한·고어체 변환 없음은 v8 그대로.
   v10: 문구·소재만 다듬었다(엔진 구조·조립 순서·출력 필드는 v9 와 같다).
       (1) 중복 소재 16건 교체(life 9 · tv 4 · patterns 3) — 장바구니·결제·단톡방·휴대폰·냉장고·메모·회의 등
       (2) tv.blank 15개 — '___'·'마지막 빈칸 하나' 를 빼고 자연스러운 질문으로 교체
       (3) tv.bridge 20개 — '지금 고른 쪽을 조용히 따라갑니다.' 등 반복 문형 제거
       kind 는 seven_story_v10. v11 이상으로 올리지 않는다.
   v10.4 (2장 조합 시너지 1줄): 뽑힌 7장의 조합이 걸릴 때만 ② 문단 끝에 통찰 1문장을 더한다.
       · shared.synergy — 조합 조건 14종(겉·속 반전 쌍·대립 쌍, 전환 반전·대립 쌍, 바탕·결말 대립 쌍, 같은 숫자 쌍,
         큰 흐름 4+·사람/새 출발 4+·반복/쌓임 5+·거꾸로 3+, 흐름 넷 열림/막힘/반반, 같은 기운 세 겹) × 문장 5~6개.
       · 걸린 유형 중 weight 로 1개를 고르고(별도 srand), 앞 문장과 낱말이 겹치지 않는 문장을 고른다.
         {kwXq_을를} 처럼 자리 카드의 정/역 키워드를 채운다. 조합이 안 걸리면 문장 없음.
         난수 소비는 v10.3 과 완전히 같다(별도 srand) — 바뀌는 곳은 ② 문단 끝 1문장뿐.
   v10.5 (문장 길이·호흡 리듬 변주 & 문두 반복 제거):
       · 문두 충돌 회피 — 문장 고르기(공유 틀·주제 틀·판 유형 글)에 rhythmCtx 를 넘겨, 바로 앞 문장과 첫 낱말이 같거나
         이미 쓴 낱말·같은 길이 칸이면 벌점. 벌점이 가장 낮은 후보 중에서 뽑는다(rand() 소비는 후보당 1회 그대로).
       · 호흡 한 방 — ①·②·③ 문단 끝에 10~18자 짧은 문장 1개씩(shared.rhythm.punch 3구간 × 10개)을 끼워 긴 문장 벽을 끊는다.
         별도 rrand = seed|topic|rhythm. kind·version 은 v10 그대로(v11 없음).
   v10.6 (충돌 2단계 & 시너지 기준 확장 & punch 확대):
       · 시너지 문장 고르기에서 낱말 겹침을 '바로 앞 문장'만이 아니라 '② 문단 전체'와 비교한다(clashStems).
       · 비-슬롯 문장(tv.open·scene·empathy·stake·p2Lead·between·p2·turnLead·stay·turnMid·turnEnd·bridge·hintLead+hint·closing)을
         고를 때도 같은 문단의 life 문구와 낱말이 겹치면(clashStems) 겹침 0인 후보를 먼저 남긴 뒤 리듬 벌점으로 고른다.
         후보 선택 난수는 예전과 똑같이 1회(한 후보만 남아도 rand() 1회 소비) — 뒤의 난수 순서 불변.
       · shared.rhythm.punch 를 구간마다 10 → 30문장(3구간 총 90)으로 넓혔다. kind·version 은 v10 그대로(v11 없음).
   v10.7 (풀 확장 & 질문 키워드 겹침 회피):
       · 'other' 풀 확장 — tv.open·scene·stake·bridge·closing 주제별 4→8, p2Lead·between 3→6, 판 유형별 turnLead·turnEnd 2→4.
       · shared.synergy 14유형 전부 7~8문장(총 99문장) · life 슬롯 틀 11풀 각 +2(22개).
       · 질문 키워드를 고를 때 ④ 문단 문장(앞 문장)과 낱말이 겹치지 않는 키워드를 먼저 고른다(clashStems).
         qrand 소비는 1회 그대로 — 뒤 난수 순서 불변. kind·version 은 v10 그대로(v11 없음).
   v10.3 (5요소 ⑤ 고도화): 고정 tv.blank 대신, 실제로 뽑힌 핵심 카드(W·K1·D)의 키워드·기운에 맞춘 마무리 질문 1개.
       · shared.question_bank — 카드 자리(W·K1·D) × 판(열림/막힘) × 키워드 결(neg/pos) 별 질문 틀 40개. {kw} 자리에 그 카드의 현재 키워드가 들어간다.
       · 판이 열려 있으면 전환(K1)·결말(D) 카드, 막혀 있으면 막힘(W)·전환(K1) 카드에서 seed 로 고르고(questionForSeven),
         질문 틀은 pickVariant 로 키워드·앞 문장(여운)과 낱말이 겹치지 않게 고른다. 난수는 따로 만든 qrand 로 뽑는다.
       · 질문 뱅크가 없을 때만 옛 tv.blank 로 돌아간다. kind·version 은 v10 그대로. 난수 소비는 예전과 똑같이 rand() 1회.
   구조 (머리말 '한 줄 답' 1줄 + 4문단 · 장 번호 없음 · 본문에 카드명/타로 용어/장수 세기 0건 · 사물 배치 묘사 0):
     0. 한 줄 답 — 주제 머리말(tv.lead) + 판 유형·열림/막힘별 꼬리(P.lead[open|blocked]) · 볼드 없음
     ① 1단 공감 — 주제 질문(tv.open) + 지금 상황 비유(W) + 주제 장면 비유(tv.scene) + 판 유형 empathy + 주제 stake
     ② 2단 속사정 — p2Lead + 겉(X) vs 속(Y) + 판 유형 p2 + between (순서는 seed 로 뒤바뀐다)
     ③ 3단 전환 — 판 유형별 turnLead → [stay] → K1 → [turnMid] → K2 → turnEnd + 주제 bridge
                  (판마다 midAfter('k1'|'k2')·useStay 가 달라 전개 순서가 다르다 · '두 갈래 길' 고정 도입 없음)
     ④ 4단 결론 — 판 유형 × 열림/막힘 결론(볼드 1문장 · 문형·확신 level) + D + C(순서 seed 로 바뀜) + 오늘의 한 걸음(hint) + 여운(closing) + 빈칸 질문(tv.blank)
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

  /* ---------- 어려운 말 → 쉬운 말 검토기 (v8) ----------
     v7 의 문어체(합니다체) → 고어체 변환은 없앴다. 문장은 데이터의 합니다체 그대로 나간다.
     대신 최종 조립된 한 줄 답(leadLine)과 본문 4문단(text·html)에 toPlain(text) 하나를 한 번 적용한다.
       · EASY_MAP 의 어려운 말(한자어·전문어·딱딱한 추상어)을 초등학생도 아는 쉬운 일상어로 바꾼다.
       · 조사가 붙은 형태는 바꾼 말의 받침에 맞춰 조사를 다시 고른다.
           예) 호의를 → 친절을 · 호의가 → 친절이 · 지출을 → 씀씀이를 · 지출이 → 씀씀이가 ·
               구호가 → 말이 · 잔고는 → 남은 돈은 · 물꼬는 → 물길은 · 우선순위입니다 → 할 일 순서입니다
       · 앞 글자가 한글이면 단어 안으로 보고 건드리지 않는다(예: 지레짐작은 그대로 둔다).
       · 동사·형용사 활용형과 여러 어절에 걸친 표현은 활용형째 EASY_MAP 에 적는다.
       · **굵게**·빈 줄·토큰 표기는 그대로 둔다. cardLines·cardKeywords·keywords·측정값은 대상이 아니다.
       · reviewEasy(text) 는 바꾸고 난 뒤 남은 어려운 말 개수를 센다(0 이어야 한다).
     같은 카드·같은 seed → 완전 동일 출력. */
  var EASY_MAP = [
    ["국면", "장면"],
    ["간극", "틈"],
    ["결단", "결심"],
    ["구호", "말"],
    ["우선순위", "할 일 순서"],
    ["호의", "친절"],
    ["짐작", "넘겨짚기"],
    ["짐작하지", "넘겨짚지"],
    ["짐작으로 판단하지 말고", "넘겨짚지 말고"],
    ["추측", "넘겨짚기"],
    ["추측하기", "넘겨짚기"],
    ["추측하는", "넘겨짚는"],
    ["확신", "믿음"],
    ["잔고", "남은 돈"],
    ["통장 잔고", "통장에 남은 돈"],
    ["장부", "가계부"],
    ["지출", "씀씀이"],
    ["결실", "열매"],
    ["시점", "때"],
    ["기울기", "치우침"],
    ["잣대", "기준"],
    ["빗장", "문"],
    ["물꼬", "물길"],
    ["단서", "힌트"],
    ["행간", "숨은 뜻"],
    ["앙금", "서운한 마음"],
    ["환대", "맞이"],
    ["기력", "힘"],
    ["실체", "알맹이"],
    ["겨를", "틈"],
    ["품위", "겉치레"],
    ["잔기술", "잔재주"],
    ["논의", "이야기"],
    ["윤곽", "모습"],
    ["요행", "운"],
    ["형체", "모양"],
    ["쐐기", "말뚝"],
    ["거창한", "큰"],
    ["일희일비하지", "울고 웃지"],
    ["치부해", "여겨"],
    ["납득할", "받아들일"],
    ["재단하고", "살피고"],
    ["객관적인", "공평한"],
    ["시행착오", "실수"],
    ["만끽한", "마음껏 누린"],
    ["정산할", "정리할"],
    ["자처하는", "맡아 하는"],
    ["문전박대한", "쫓아낸"],
    ["냉철하게", "차분하게"],
    ["담담하게", "차분하게"],
    ["주저하는", "망설이는"],
    ["머뭇거릴", "망설일"],
    ["소홀히 하는", "대충 넘기는"],
    ["허탈한", "허전한"],
    ["기우였다는", "헛걱정이었다는"],
    ["일궈", "만들어"],
    ["연연하지", "매달리지"],
    ["도모할", "꾸릴"],
    ["삭막했던", "쓸쓸했던"],
    ["메마른", "말라 버린"],
    ["메말랐던", "말라 버렸던"],
    ["다독이는", "달래는"],
    ["조급함", "조바심"],
    ["투박하던", "거칠던"],
    ["버겁던", "힘들던"],
    ["어렴풋이", "흐릿하게"],
    ["옥죄기", "조이기"],
    ["때가 무르익었다는 것은", "때가 왔다는 것은"],
    ["환기해", "맑게 해"],
    ["회신해", "답해"],
    ["잦아들면", "가라앉으면"],
    ["잦아들 때까지", "가라앉을 때까지"],
    ["비축하는", "아껴 두는"],
    ["불거진", "터져 나온"],
    ["고삐를", "속도를"],
    ["주판을 다시 두드리는", "셈을 다시 해 보는"],
    ["헤아릴", "생각할"],
    ["헤아려 볼", "생각해 볼"],
    ["헤아려야", "세어 봐야"],
    ["헤아리면", "세어 보면"],
    ["지펴", "피워"],
    ["휘둘리지", "흔들리지"],
    ["과열된", "뜨거워진"]
  ];
  EASY_MAP.sort(function (a, b) { return b[0].length - a[0].length; });
  /* 조사 → [받침 있을 때, 받침 없을 때] */
  var EASY_JOSA_FIX = {
    "은": ["은", "는"], "는": ["은", "는"], "이": ["이", "가"], "가": ["이", "가"],
    "을": ["을", "를"], "를": ["을", "를"], "과": ["과", "와"], "와": ["과", "와"],
    "아": ["아", "야"], "야": ["아", "야"],
    "이라는": ["이라는", "라는"], "라는": ["이라는", "라는"],
    "이라고": ["이라고", "라고"], "라고": ["이라고", "라고"],
    "이며": ["이며", "며"], "며": ["이며", "며"],
    "이고": ["이고", "고"], "고": ["이고", "고"],
    "이지만": ["이지만", "지만"], "지만": ["이지만", "지만"],
    "이란": ["이란", "란"], "란": ["이란", "란"],
    "이에요": ["이에요", "예요"], "예요": ["이에요", "예요"],
    "이었": ["이었", "였"], "였": ["이었", "였"],
    "이다": ["이다", "다"], "다": ["이다", "다"],
    "이든": ["이든", "든"], "든": ["이든", "든"],
    "이면": ["이면", "면"], "면": ["이면", "면"],
    "이나": ["이나", "나"], "나": ["이나", "나"]
  };
  /* 받침과 상관없이 그대로 붙는 조사 */
  var EASY_JOSA_SAME = ["에서도", "에서는", "에서만", "에서의", "에게도", "에게는", "에게만",
    "으로도", "으로는", "으로만", "으로의", "으로부터", "까지도", "까지는", "부터는", "보다는",
    "에서", "에게", "에는", "에도", "입니다", "에", "도", "만", "까지", "부터", "처럼", "보다",
    "마다", "조차", "마저", "뿐", "하고", "해도", "의"];
  var EASY_PARTICLES = null;
  function easyParticles() {
    if (EASY_PARTICLES) return EASY_PARTICLES;
    var arr = ["으로", "로"];
    for (var k in EASY_JOSA_FIX) arr.push(k);
    for (var i = 0; i < EASY_JOSA_SAME.length; i++) arr.push(EASY_JOSA_SAME[i]);
    arr.sort(function (a, b) { return b.length - a.length; });
    EASY_PARTICLES = arr;
    return arr;
  }
  function easyJosa(to, p) {
    if (p === "으로" || p === "로") return (hasBatchim(to) && !isRieul(to)) ? "으로" : "로";
    var pair = EASY_JOSA_FIX[p];
    if (pair) return hasBatchim(to) ? pair[0] : pair[1];
    return p; /* 받침과 상관없는 조사(입니다·에서·의 …)는 그대로 */
  }
  function matchEasyParticle(s, pos) {
    var ps = easyParticles();
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (s.length >= pos + p.length && s.slice(pos, pos + p.length) === p) {
        var nx = s.charAt(pos + p.length);
        if (!nx || !isHangulChar(nx)) return p;
      }
    }
    return null;
  }
  function replaceEasyWord(s, from, to) {
    var out = "", i = 0, L = from.length;
    while (true) {
      var j = s.indexOf(from, i);
      if (j < 0) { out += s.slice(i); break; }
      if (j > 0 && isHangulChar(s.charAt(j - 1))) { out += s.slice(i, j + 1); i = j + 1; continue; }
      var after = j + L;
      var nx = s.charAt(after);
      if (nx && isHangulChar(nx)) {
        var p = matchEasyParticle(s, after);
        if (!p) { out += s.slice(i, j + 1); i = j + 1; continue; } /* 큰 단어의 일부(지레짐작 등) */
        out += s.slice(i, j) + to + easyJosa(to, p);
        i = after + p.length;
      } else {
        out += s.slice(i, j) + to;
        i = after;
      }
    }
    return out;
  }
  function toPlain(text) {
    if (!text) return text;
    var s = String(text);
    for (var i = 0; i < EASY_MAP.length; i++) s = replaceEasyWord(s, EASY_MAP[i][0], EASY_MAP[i][1]);
    return s;
  }
  function reviewEasy(text) {
    if (!text) return 0;
    var s = String(text), n = 0;
    for (var i = 0; i < EASY_MAP.length; i++) {
      var from = EASY_MAP[i][0], k = 0;
      while (true) {
        var j = s.indexOf(from, k);
        if (j < 0) break;
        k = j + 1;
        if (j > 0 && isHangulChar(s.charAt(j - 1))) continue;
        var after = j + from.length, nx = s.charAt(after);
        if (nx && isHangulChar(nx) && !matchEasyParticle(s, after)) continue;
        n++;
      }
    }
    return n;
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
  /* ---------- v10.2 슬롯 어휘 충돌 방지기 ----------
     템플릿 고정부와 life 문구가 같은 낱말을 겹쳐 "주변 사람들은 당신을 …주변에서…"처럼
     어색해지는 변형을 조립 시점에서 피한다. 후보 중 겹침 0인 것만 남겨 그 안에서 고르고,
     전부 겹치면 겹침이 가장 적은 것 중에서 고른다. 난수는 늘 한 번만 쓴다. */
  var CLASH_JOSA = ["이라는", "이란", "에서", "으로", "처럼", "보다", "까지", "부터", "에게", "한테", "마다", "은", "는", "이", "가", "을", "를", "와", "과", "도", "만", "의", "에", "로", "께"];
  var CLASH_STOP = { "있는": 1, "있을": 1, "있습니다": 1, "있던": 1, "없는": 1, "없을": 1, "없던": 1, "합니다": 1, "됩니다": 1, "입니다": 1, "보고": 1, "않고": 1, "하고": 1, "해도": 1, "해서": 1, "같은": 1, "지금": 1, "오늘": 1, "당신": 1, "사람": 1, "상태": 1, "처지": 1, "자리": 1, "느낌": 1, "기분": 1, "순간": 1, "생각": 1, "마음": 1, "하나": 1, "아무": 1, "정말": 1, "진짜": 1, "너무": 1, "조금": 1, "살짝": 1 };
  function clashStems(text) {
    var parts = String(text || "").replace(/\{[^}]+\}/g, " ").match(/[가-힣]{2,}/g) || [];
    var out = [], seen = {}, i, j, w, s;
    for (i = 0; i < parts.length; i++) {
      w = parts[i];
      for (j = 0; j < CLASH_JOSA.length; j++) {
        s = CLASH_JOSA[j];
        if (w.length - s.length >= 2 && w.slice(w.length - s.length) === s) { w = w.slice(0, w.length - s.length); break; }
      }
      if (w.length < 2 || CLASH_STOP[w] || seen[w]) continue;
      seen[w] = 1; out.push(w);
    }
    return out;
  }
  function clashCount(tpl, sym) {
    if (!sym) return 0;
    var a = clashStems(tpl), b = clashStems(sym), n = 0, i, j;
    for (i = 0; i < a.length; i++) for (j = 0; j < b.length; j++) if (a[i] === b[j]) { n++; break; }
    return n;
  }
  /* v10.8: 한 시너지 문장(두 문장으로 이어진 틀) 안에서 같은 낱말이 되풀이되는지 — 예 "…반대로 당깁니다. …반대 방향의…" */
  function selfClash(text) {
    var ss = String(text || "").match(/[^.!?]+[.!?]+/g) || [];
    if (ss.length < 2) return 0;
    var a = clashStems(ss[0]), n = 0, seen = {}, i, j, k, b;
    for (i = 1; i < ss.length; i++) {
      b = clashStems(ss[i]);
      for (j = 0; j < a.length; j++) {
        if (seen[a[j]]) continue;
        for (k = 0; k < b.length; k++) if (a[j] === b[k]) { seen[a[j]] = 1; n++; break; }
      }
    }
    return n;
  }
  function pickVariant(pool, sym, rand, rc, env) {
    if (!pool || !pool.length) return -1;
    if (!sym && !rc) return Math.floor(rand() * pool.length) % pool.length;
    var best = null, bestN = 1e9, i, c;
    for (i = 0; i < pool.length; i++) {
      c = sym ? clashCount(pool[i], sym) : 0;
      if (c < bestN) { bestN = c; best = [i]; }
      else if (c === bestN) best.push(i);
    }
    if (rc) return rhythmFilter(pool, best, rc, env, rand);
    return best[Math.floor(rand() * best.length) % best.length];
  }
  /* ---------- v10.5 문장 길이·호흡 리듬 변주기 ----------
     · 문두 반복 제거: 문장을 고를 때 '바로 앞 문장과 같은 첫 낱말'(+4) · '이번 편에서 이미 쓴 첫 낱말'(+2×횟수,
       두 글자 줄기까지 +1) · '바로 앞과 같은 길이 칸'(+1)을 벌점으로 매겨, 벌점이 가장 낮은 후보들 중에서 뽑는다.
       난수는 v10.4 와 똑같이 후보 선택에 1회만 쓴다 → 문단마다 rand() 소비 횟수가 같다.
     · 호흡 한 방: ①·②·③ 문단 끝에 10~18자 짧은 문장(shared.rhythm.punch) 하나를 끼워 긴 문장이 이어지는 벽을 끊는다.
       앞 문장·뒤 문장과 문두·낱말이 겹치지 않는 것부터 고른다(별도 rrand = seed|topic|rhythm).
     · kind·version 은 v10 그대로(seven_story_v10 · 10). */
  function firstWordOf(s) {
    var t = String(s == null ? "" : s).replace(/\*\*/g, "").trim();
    if (!t) return "";
    var sp = t.indexOf(" ");
    var w = sp > 0 ? t.slice(0, sp) : t;
    w = w.replace(/^[\s"'“”‘’(\[「『]+/, "");
    w = w.replace(/[\s.,!?…:;'")\]」』]+$/, "");
    return w;
  }
  function lenBandOf(s) {
    var n = plainLength(s);
    return n <= 20 ? 0 : n <= 28 ? 1 : n <= 36 ? 2 : n <= 46 ? 3 : 4;
  }
  function rhythmCtx() { return { prev: "", prevWord: "", prevBand: -1, used: {}, stem: {} }; }
  function rhythmNote(rc, text) {
    if (!rc || !text) return;
    var w = firstWordOf(text);
    rc.prev = text; rc.prevWord = w; rc.prevBand = lenBandOf(text);
    if (w) {
      rc.used[w] = (rc.used[w] || 0) + 1;
      if (w.length >= 2) { var st = w.slice(0, 2); rc.stem[st] = (rc.stem[st] || 0) + 1; }
    }
  }
  function rhythmCost(text, rc) {
    if (!rc) return 0;
    var w = firstWordOf(text), c = 0;
    if (w && rc.prevWord && w === rc.prevWord) c += 4;
    if (w && rc.used[w]) c += (w === "그" || w === "이" ? 1 : 2) * rc.used[w];
    else if (w && w.length >= 2 && rc.stem[w.slice(0, 2)]) c += 1;
    if (rc.prevBand >= 0 && lenBandOf(text) === rc.prevBand) c += 1;
    return c;
  }
  /* v10.6 clashStems 2단계 — 비-슬롯 문장(tv.open·scene·empathy·stake·p2Lead·between·p2·turnLead·stay·
     turnMid·turnEnd·bridge·hint·closing)을 고를 때, 같은 문단의 life 문구(clashSym)와 낱말이 겹치면
     겹침 0인 후보만 먼저 남기고(모두 겹치면 가장 적게 겹치는 후보들), 그 안에서 리듬 벌점으로 고른다.
     난수는 예전과 똑같이 후보 선택에 1회만 쓴다(후보가 하나만 남아도 rand() 1회 소비 → 뒤 난수 순서 불변). */
  function rhythmFilter(pool, idxs, rc, env, rand, clashSym) {
    if (!idxs || !idxs.length) return -1;
    if (!rc || idxs.length < 2) return idxs[Math.floor(rand() * idxs.length) % idxs.length];
    var i, txt, c, w, tot = 0, ws = [], cand = idxs, bestC = 1e9, list = [];
    if (clashSym) {
      for (i = 0; i < idxs.length; i++) {
        txt = env ? fillTpl(pool[idxs[i]], env) : pool[idxs[i]];
        c = clashCount(txt, clashSym);
        if (c < bestC) { bestC = c; list = [idxs[i]]; }
        else if (c === bestC) list.push(idxs[i]);
      }
      if (list.length) cand = list;
      if (cand.length < 2) { rand(); return cand[0]; }
    }
    for (i = 0; i < cand.length; i++) {
      txt = env ? fillTpl(pool[cand[i]], env) : pool[cand[i]];
      c = rhythmCost(txt, rc);
      w = 1 / (1 + c);
      ws.push(w); tot += w;
    }
    var r = rand() * tot, acc = 0;
    for (i = 0; i < cand.length; i++) { acc += ws[i]; if (r < acc) return cand[i]; }
    return cand[cand.length - 1];
  }
  function pickRhythm(pool, rand, rc, clashSym) {
    if (!pool || !pool.length) return -1;
    var all = [], i;
    for (i = 0; i < pool.length; i++) all.push(i);
    return rhythmFilter(pool, all, rc, null, rand, clashSym);
  }
  function pickPunch(pool, prevText, nextText, rc, rrand) {
    if (!pool || !pool.length) return -1;
    var i, s, w, c, wt, tot = 0, ws = [];
    var pw = prevText ? firstWordOf(prevText) : "", nw = nextText ? firstWordOf(nextText) : "";
    for (i = 0; i < pool.length; i++) {
      s = pool[i]; w = firstWordOf(s); c = 0;
      if (pw && w === pw) c += 4;
      if (nw && w === nw) c += 4;
      if (prevText) c += clashCount(s, prevText) * 1.5;
      if (nextText) c += clashCount(s, nextText) * 1.5;
      if (rc && rc.used[w]) c += 2 * rc.used[w];
      else if (rc && w.length >= 2 && rc.stem[w.slice(0, 2)]) c += 1;
      if (prevText && lenBandOf(s) === lenBandOf(prevText)) c += 1;
      wt = 1 / (1 + c); ws.push(wt); tot += wt;
    }
    var r = rrand() * tot, acc = 0;
    for (i = 0; i < pool.length; i++) { acc += ws[i]; if (r < acc) return i; }
    return pool.length - 1;
  }
  /* '그 ' 로 시작하는 공유 틀 문장은 이번 편에서 '그' 가 '이' 보다 많이 쓰였으면 '이 ' 로 바꾼다(너머·뒤에는 제외). */
  function varyStart(text, rc) {
    if (!text || text.indexOf("그 ") !== 0) return text;
    if (text.indexOf("그 너머") === 0 || text.indexOf("그 뒤에는") === 0) return text;
    var g = (rc && rc.used["그"]) || 0, i2 = (rc && rc.used["이"]) || 0;
    return g > i2 ? ("이 " + text.slice(2)) : text;
  }
  /* ---------- v10.3 카드 연동 마무리 질문 ----------
     실제로 뽑힌 핵심 카드(W·K1·D)의 키워드를 질문 틀 {kw} 자리에 끼워 ④ 문단 끝 질문을 만든다.
     {kwq} = '키워드'(따옴표) · {kw_은는}·{kwq_이가} 처럼 _조사 를 붙이면 받침에 맞춰 고른다.
     쉬운 말 치환(EASY_MAP)이 낱말을 바꾸는 키워드(결단→결심·결실→열매)는 치환 뒤 조사가 어긋나므로 질문에 쓰지 않는다. */
  var KW_UNSTABLE = { "결단": 1, "결실": 1 };
  function fillKw(tpl, kw) {
    if (!kw) return "";
    return String(tpl == null ? "" : tpl).replace(/\{(kwq?)(?:_([가-힣]+))?\}/g, function (_, q, suf) {
      var body = q === "kwq" ? ("'" + kw + "'") : kw;
      return suf ? body + (josaFor(kw, suf) || suf) : body;
    });
  }
  function questionForSeven(shared, KW, openState, cards, qseed, before) {
    var QB = shared && shared.question_bank;
    if (!QB || !QB.roles) return null;
    var roles = openState === "open" ? ["K1", "D"] : ["W", "K1"];
    var qrand = rng(String(qseed) + "|question|" + openState);
    var role = roles[Math.floor(qrand() * roles.length) % roles.length];
    var card = cards[role];
    if (!card) return null;
    var bank = QB.roles[role] && QB.roles[role][openState];
    if (!bank) return null;
    var kws = keywordFor(KW, card.name, card.rev), use = [], i;
    for (i = 0; i < kws.length; i++) if (!KW_UNSTABLE[kws[i]]) use.push(kws[i]);
    if (use.length) kws = use;
    if (!kws.length) return null;
    /* v10.7: ④ 문단 문장(앞 문장)과 낱말이 겹치지 않는 키워드를 먼저 고른다 — qrand 소비는 예전과 같은 1회 */
    var kwPick = qrand();
    if (before) {
      var kfree = [];
      for (i = 0; i < kws.length; i++) if (clashCount(kws[i], before) === 0) kfree.push(kws[i]);
      if (kfree.length) kws = kfree;
    }
    var kw = kws[Math.floor(kwPick * kws.length) % kws.length];
    var tone = (QB.negKeywords && QB.negKeywords[kw]) ? "neg" : "pos";
    var pool = bank[tone] || bank.pos || bank.neg || [];
    if (!pool.length) return null;
    var qi = pickVariant(pool, kw + " " + (before || ""), qrand);
    if (qi < 0) return null;
    return { text: fillKw(pool[qi], kw), role: role, card: card.name, reversed: !!card.rev, keyword: kw, template: qi, tone: tone };
  }
  /* ---------- v10.4 2장 조합 시너지 1줄 ----------
     뽑힌 7장의 조합(겉·속 반전 쌍·대립 쌍, 전환 반전·대립 쌍, 바탕·결말 대립 쌍, 같은 숫자 쌍,
     큰 흐름 4+·사람/새 출발 4+·반복/쌓임 5+·거꾸로 3+, 흐름 넷 모두 열림/막힘/반반, 같은 기운 세 겹)이
     걸릴 때만 ② 문단 끝에 통찰 1문장을 더한다.
     · 걸린 유형 중 shared.synergy.types[id].weight 로 1개 선택 (별도 srand = baseSeed|topic|synergy).
     · 유형별 lines 에서 바로 앞 문장과 낱말이 겹치지 않는 문장을 고른다(채운 문장으로 clashCount).
     · {kwXq_을를} 처럼 자리(X·Y·K1·K2·C·D·P1·P2) + q(따옴표) + _조사 토큰을 그 자리 카드의 정/역 키워드로 채운다.
       쉬운 말 치환이 바꾸는 키워드(결단·결실)는 조사가 어긋나므로 뺀다(question_bank 와 같은 KW_UNSTABLE).
     · 조합이 하나도 안 걸리면 null → 문장을 더하지 않는다. */
  function fillSyn(tpl, kws) {
    return String(tpl == null ? "" : tpl).replace(/\{(?:kw(X|Y|K1|K2|C|D|P1|P2))(q?)(?:_([가-힣]+))?\}/g, function (_, slot, q, suf) {
      var kw = kws ? (kws[slot] || "") : "";
      if (!kw) return "";
      var body = q ? ("'" + kw + "'") : kw;
      return suf ? body + (josaFor(kw, suf) || suf) : body;
    });
  }
  function synKw(KW, card, r, before) {
    if (!card) return "";
    var kws = keywordFor(KW, card.name, card.rev), use = [], i;
    for (i = 0; i < kws.length; i++) if (!KW_UNSTABLE[kws[i]]) use.push(kws[i]);
    if (!use.length) use = kws;
    if (!use.length) return "";
    var draw = r();
    /* v10.8: ② 문단(앞 문맥)의 life 문구와 낱말이 겹치지 않는 키워드를 먼저 고른다 — 난수 1회는 그대로 */
    if (before) {
      var free = [];
      for (i = 0; i < use.length; i++) if (clashCount(use[i], before) === 0) free.push(use[i]);
      if (free.length) use = free;
    }
    return use[Math.floor(draw * use.length) % use.length];
  }
  function synergyForSeven(shared, KW, cards, met, posN, sseed, before) {
    var SY = shared && shared.synergy;
    if (!SY || !SY.types || !cards) return null;
    var T = SY.types, fired = [], i, j;
    function add(id) {
      var t = T[id];
      if (t && t.lines && t.lines.length) fired.push({ id: id, w: (t.weight > 0 ? t.weight : 1) });
    }
    var W = cards.W, X = cards.X, Y = cards.Y, K1 = cards.K1, K2 = cards.K2, C = cards.C, D = cards.D;
    if (X && Y) {
      if (X.d.element === Y.d.element && X.rev !== Y.rev) add("xy_flip");
      if (elemClash(X.d.element, Y.d.element)) add("xy_clash");
    }
    if (K1 && K2) {
      if (K1.d.element === K2.d.element && K1.rev !== K2.rev) add("k_flip");
      if (elemClash(K1.d.element, K2.d.element)) add("k_clash");
    }
    if (C && D && elemClash(C.d.element, D.d.element)) add("cd_clash");
    /* 같은 숫자(둘~열) 두 장 — 여러 쌍이면 그중 1쌍을 골라 키워드를 싣는다 */
    var seq = [W, X, Y, K1, K2, C, D], samePairs = [];
    for (i = 0; i < seq.length; i++) {
      var ra = seq[i] ? rankOf(seq[i]) : "";
      if (!ra || ra === "에이스" || RANK_NUM[ra] == null) continue;
      for (j = i + 1; j < seq.length; j++) {
        if (seq[j] && rankOf(seq[j]) === ra) samePairs.push([seq[i], seq[j]]);
      }
    }
    if (samePairs.length) add("same_rank");
    if (met) {
      if (met.majorCount >= 4) add("major4");
      if (met.courtAce >= 4) add("court4");
      if (met.numericCount >= 5) add("num5");
      if (met.revCount >= 3) add("rev3");
      if (met.elMax === 3) add("triple3");
    }
    if (posN === 4) add("pos4");
    if (posN === 0) add("pos0");
    if (posN === 2) add("half");
    if (!fired.length) return null;

    var srand = rng(String(sseed) + "|synergy");
    var tot = 0;
    for (i = 0; i < fired.length; i++) tot += fired[i].w;
    var r = srand() * tot, chosen = fired[0];
    for (i = 0; i < fired.length; i++) { r -= fired[i].w; if (r <= 0) { chosen = fired[i]; break; } }
    var def = T[chosen.id], kws = {};

    if (chosen.id === "xy_flip" || chosen.id === "xy_clash") {
      kws.X = synKw(KW, X, srand, before); kws.Y = synKw(KW, Y, srand, before);
      if (!kws.X || !kws.Y) return null;
    } else if (chosen.id === "k_flip" || chosen.id === "k_clash") {
      kws.K1 = synKw(KW, K1, srand, before); kws.K2 = synKw(KW, K2, srand, before);
      if (!kws.K1 || !kws.K2) return null;
    } else if (chosen.id === "cd_clash") {
      kws.C = synKw(KW, C, srand, before); kws.D = synKw(KW, D, srand, before);
      if (!kws.C || !kws.D) return null;
    } else if (chosen.id === "same_rank") {
      var sp = samePairs[Math.floor(srand() * samePairs.length) % samePairs.length];
      kws.P1 = synKw(KW, sp[0], srand, before); kws.P2 = synKw(KW, sp[1], srand, before);
      if (!kws.P1 || !kws.P2) return null;
    }
    /* lines 에서 앞 문단·제 두 문장끼리 낱말이 겹치지 않는 문장을 고른다(채운 문장 기준 · v10.8 selfClash) */
    var lines = def.lines, best = [], bestN = 1e9, c;
    for (i = 0; i < lines.length; i++) {
      var fsn = fillSyn(lines[i], kws);
      c = (before ? clashCount(fsn, before) : 0) + selfClash(fsn);
      if (c < bestN) { bestN = c; best = [i]; }
      else if (c === bestN) best.push(i);
    }
    var pi = best[Math.floor(srand() * best.length) % best.length];
    var text = fillSyn(lines[pi], kws);
    if (!text) return null;
    return { text: text, type: chosen.id, label: def.label || chosen.id, template: pi, keywords: kws };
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
    /* v10.6 clashStems 2단계용 — 문단별 life 문구 묶음 */
    var clW = slots.W.sym || "";
    var clXY = (slots.X.sym || "") + " " + (slots.Y.sym || "");
    var clK = (slots.K1.sym || "") + " " + (slots.K2.sym || "");
    var clCD = (slots.C.sym || "") + " " + (slots.D.sym || "");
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
    /* v10.6: 결론 문장도 같은 문단 life 문구(clCD)와 낱말이 겹치지 않는 것부터 고른다 — pickI 와 똑같이 rand() 1회 */
    function pickClashI(arr, sym) {
      if (!arr || !arr.length) return -1;
      var k, tx, c, best = 1e9, list = [];
      for (k = 0; k < arr.length; k++) {
        tx = typeof arr[k] === "string" ? arr[k] : (arr[k] && arr[k].t) || "";
        c = sym ? clashCount(tx, sym) : 0;
        if (c < best) { best = c; list = [k]; } else if (c === best) list.push(k);
      }
      return list[Math.floor(rand() * list.length) % list.length];
    }

    var CONCPOOL = statePool(P.conclusion);
    var conI = pickClashI(CONCPOOL, clCD);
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
    var rc = rhythmCtx();
    var oi = pickRhythm(tv.open, rand, rc, clW); style.open = oi;
    if (oi >= 0) { p1.push(tv.open[oi]); rhythmNote(rc, tv.open[oi]); }
    var sceneArr = tv.scene || [];
    var sceneFirst = rand() < 0.5;
    var sci = -1, p1Scene = "", wi = -1, p1WText = "";
    if (sceneFirst) {
      sci = pickRhythm(sceneArr, rand, rc, clW); style.scene = sci;
      p1Scene = sci >= 0 ? sceneArr[sci] : "";
      if (p1Scene) { p1.push(p1Scene); rhythmNote(rc, p1Scene); }
      wi = pickVariant(shared.p1W, slots.W.sym, rand, rc, env); style.p1W = wi;
      p1WText = fillTpl(shared.p1W[wi] || "", env);
      p1.push(p1WText); rhythmNote(rc, p1WText);
    } else {
      wi = pickVariant(shared.p1W, slots.W.sym, rand, rc, env); style.p1W = wi;
      p1WText = fillTpl(shared.p1W[wi] || "", env);
      p1.push(p1WText); rhythmNote(rc, p1WText);
      sci = pickRhythm(sceneArr, rand, rc, clW); style.scene = sci;
      p1Scene = sci >= 0 ? sceneArr[sci] : "";
      if (p1Scene) { p1.push(p1Scene); rhythmNote(rc, p1Scene); }
    }
    var empArr = pool("empathy");
    var emi = pickRhythm(empArr, rand, rc, clW); style.empathy = emi;
    if (emi >= 0) { p1.push(empArr[emi]); rhythmNote(rc, empArr[emi]); }
    var stkArr = tv.stake || []; var ski = pickRhythm(stkArr, rand, rc, clW); style.stake = ski;
    if (ski >= 0) { p1.push(stkArr[ski]); rhythmNote(rc, stkArr[ski]); }

    /* ---------- ② 2단: 속사정 — 겉(X) vs 속(Y) ---------- */
    var p2 = [];
    var p2li = pickRhythm(shared.p2Lead, rand, rc, clXY); style.p2Lead = p2li;
    if (p2li >= 0) { p2.push(shared.p2Lead[p2li]); rhythmNote(rc, shared.p2Lead[p2li]); }
    var p2xi = pickVariant(shared.p2X, slots.X.sym, rand, rc, env); style.p2X = p2xi;
    var p2XText = fillTpl(shared.p2X[p2xi] || "", env); p2.push(p2XText); rhythmNote(rc, p2XText);
    var p2yi = pickVariant(shared.p2Y, slots.Y.sym, rand, rc, env); style.p2Y = p2yi;
    var p2YText = fillTpl(shared.p2Y[p2yi] || "", env); p2.push(p2YText); rhythmNote(rc, p2YText);
    var p2Arr = pool("p2"), betArr = shared.between;
    var betFirst = rand() < 0.5;
    var p2ci = -1, p2Core = "", beti = -1, p2Bet = "";
    if (betFirst) {
      beti = pickRhythm(betArr, rand, rc, clXY); style.between = beti;
      p2Bet = beti >= 0 ? betArr[beti] : "";
      if (p2Bet) { p2.push(p2Bet); rhythmNote(rc, p2Bet); }
      p2ci = pickRhythm(p2Arr, rand, rc, clXY); style.p2 = p2ci;
      p2Core = p2ci >= 0 ? p2Arr[p2ci] : "";
      if (p2Core) { p2.push(p2Core); rhythmNote(rc, p2Core); }
    } else {
      p2ci = pickRhythm(p2Arr, rand, rc, clXY); style.p2 = p2ci;
      p2Core = p2ci >= 0 ? p2Arr[p2ci] : "";
      if (p2Core) { p2.push(p2Core); rhythmNote(rc, p2Core); }
      beti = pickRhythm(betArr, rand, rc, clXY); style.between = beti;
      p2Bet = beti >= 0 ? betArr[beti] : "";
      if (p2Bet) { p2.push(p2Bet); rhythmNote(rc, p2Bet); }
    }
    /* v10.4 2장 조합 시너지 1줄 — 뽑힌 7장의 조합이 걸릴 때만 ② 문단 끝에 통찰 1문장을 덧붙인다.
       별도 srand 를 써서 기존 rand() 소비 순서는 건드리지 않는다(앞뒤 문장 전부 v10.3 과 동일). */
    /* v10.6: 시너지 문장 고르기 기준을 '바로 앞 문장'에서 '② 문단 전체'로 넓힌다 */
    var synBefore = "";
    for (i = 0; i < p2.length; i++) if (p2[i]) synBefore += (synBefore ? " " : "") + p2[i];
    var synPick = synergyForSeven(shared, KW, { W: W, X: X, Y: Y, K1: K1, K2: K2, C: C, D: D }, met, posN,
      String(baseSeed) + "|" + topic, synBefore);
    if (synPick) {
      style.synergy = { type: synPick.type, label: synPick.label, template: synPick.template, keywords: synPick.keywords };
      p2.push(synPick.text);
      rhythmNote(rc, synPick.text);
    }

    /* ---------- ③ 3단: 판 유형별 전환 (turnLead → [stay] → K1 → [turnMid] → K2 → turnEnd + bridge) ---------- */
    var p3 = [];
    var tlArr = P.turnLead || []; var tli = pickRhythm(tlArr, rand, rc, clK); style.turnLead = tli;
    if (tli >= 0) { p3.push(tlArr[tli]); rhythmNote(rc, tlArr[tli]); }
    if (P.stay && P.stay.length) {
      var sti = pickRhythm(P.stay, rand, rc, clK); style.stay = sti;
      if (sti >= 0) { p3.push(P.stay[sti]); rhythmNote(rc, P.stay[sti]); }
    }
    var k1i = pickVariant(fK1, slots.K1.sym, rand, rc, env); style.p3Turn = k1i;
    var k1T = varyStart(fillTpl(fK1[k1i] || "", env), rc); p3.push(k1T); rhythmNote(rc, k1T);
    var tmArr = P.turnMid || []; var tmi = -1, tmText = "";
    if (P.midAfter === "k1") {
      tmi = pickRhythm(tmArr, rand, rc, clK); style.turnMid = tmi;
      tmText = tmi >= 0 ? tmArr[tmi] : "";
      if (tmText) { p3.push(tmText); rhythmNote(rc, tmText); }
    }
    var k2i = pickVariant(fK2, slots.K2.sym, rand, rc, env); style.p3K2 = k2i;
    var k2T = varyStart(fillTpl(fK2[k2i] || "", env), rc); p3.push(k2T); rhythmNote(rc, k2T);
    if (P.midAfter !== "k1") {
      tmi = pickRhythm(tmArr, rand, rc, clK); style.turnMid = tmi;
      tmText = tmi >= 0 ? tmArr[tmi] : "";
      if (tmText) { p3.push(tmText); rhythmNote(rc, tmText); }
    }
    var teArr = P.turnEnd || []; var tei = pickRhythm(teArr, rand, rc, clK); style.turnEnd = tei;
    if (tei >= 0) { p3.push(teArr[tei]); rhythmNote(rc, teArr[tei]); }
    var brArr = tv.bridge || []; var bri = pickRhythm(brArr, rand, rc, clK); style.bridge = bri;
    if (bri >= 0) { p3.push(brArr[bri]); rhythmNote(rc, brArr[bri]); }

    /* ---------- ④ 4단: 결론(판 유형 × 열림/막힘) + D·C + 오늘의 한 걸음 + 여운 ---------- */
    var p4 = [];
    if (conclText) { p4.push(conclText); rhythmNote(rc, conclText); }
    var dcFirstD = rand() < 0.5;
    var di = -1, ci = -1, dT = "", cT = "";
    if (dcFirstD) {
      di = pickVariant(fD, slots.D.sym, rand, rc, env); style.p4D = di; dT = varyStart(fillTpl(fD[di] || "", env), rc);
      if (dT) { p4.push(dT); rhythmNote(rc, dT); }
      ci = pickVariant(fC, slots.C.sym, rand, rc, env); style.p4C = ci; cT = varyStart(fillTpl(fC[ci] || "", env), rc);
      if (cT) { p4.push(cT); rhythmNote(rc, cT); }
    } else {
      ci = pickVariant(fC, slots.C.sym, rand, rc, env); style.p4C = ci; cT = varyStart(fillTpl(fC[ci] || "", env), rc);
      if (cT) { p4.push(cT); rhythmNote(rc, cT); }
      di = pickVariant(fD, slots.D.sym, rand, rc, env); style.p4D = di; dT = varyStart(fillTpl(fD[di] || "", env), rc);
      if (dT) { p4.push(dT); rhythmNote(rc, dT); }
    }
    var hints = shuffle((tv.hints || []).slice(), rand);
    /* v10.6: 첫 힌트가 life 문구와 낱말이 겹치면, 겹침 0인 힌트를 앞으로 당긴다(섞인 순서는 그대로) */
    if (clCD) {
      var hbest = -1, hj;
      for (hj = 0; hj < hints.length; hj++) if (clashCount(hints[hj], clCD) === 0) { hbest = hj; break; }
      if (hbest > 0) { var htmp = hints[0]; hints[0] = hints[hbest]; hints[hbest] = htmp; }
    }
    var hlArr = tv.hintLead || [], hCands = [], hci;
    for (hci = 0; hci < hlArr.length; hci++) hCands.push((hlArr[hci] || "") + " " + (hints[0] || ""));
    var hli = pickRhythm(hCands, rand, rc, clCD); style.hintLead = hli;
    var hintText = (hlArr[hli] || "") + " " + (hints[0] || "");
    if (hli >= 0) { p4.push(hintText); rhythmNote(rc, hintText); }
    var cli = pickRhythm(tv.closing, rand, rc, clCD); style.closing = cli;
    if (cli >= 0) { p4.push(tv.closing[cli] || ""); rhythmNote(rc, tv.closing[cli] || ""); }
    /* v9 (5요소 ⑤) → v10.3: 사용자가 자기 사연을 채워 넣는 마무리 질문 1개 — ④ 문단 끝에 붙인다.
       실제로 뽑힌 핵심 카드(W·K1·D)의 키워드·기운에 맞춘 질문을 먼저 만들고, 질문 뱅크가 없을 때만 옛 tv.blank 를 쓴다.
       난수는 예전 빈칸 질문과 똑같이 rand() 1회(pickI(blArr))만 소비한다 — 뒤의 highlightKeywords 난수 순서 보존 */
    var blArr = tv.blank || []; var bli = pickI(blArr); style.blank = bli;
    /* v10.6: 질문 틀도 '여운(closing)' 만이 아니라 ④ 문단 전체(결론·D·C·한 걸음·여운)와 낱말이 겹치지 않게 고른다 */
    var qBefore = "";
    for (i = 0; i < p4.length; i++) if (p4[i]) qBefore += (qBefore ? " " : "") + p4[i];
    var qPick = questionForSeven(shared, KW, openState, { W: W, K1: K1, D: D },
      String(baseSeed) + "|" + topic, qBefore);
    if (qPick) {
      style.question = { role: qPick.role, card: qPick.card, reversed: qPick.reversed, keyword: qPick.keyword, template: qPick.template, tone: qPick.tone };
      p4.push(qPick.text);
    } else if (bli >= 0) p4.push(blArr[bli]);

    /* v10.5 호흡 한 방 — ①·②·③ 문단 끝에 10~18자 짧은 문장 1개씩(shared.rhythm.punch).
       앞 문장(그 문단 끝)·뒤 문장(다음 문단 첫 문장)과 문두·낱말이 겹치지 않는 것부터 고른다.
       별도 rrand = seed|topic|rhythm — 기존 rand() 소비 순서는 그대로. */
    var RHY = shared.rhythm;
    if (RHY && RHY.punch) {
      var rrand = rng(String(baseSeed) + "|" + topic + "|rhythm");
      var punchDone = {};
      var punchAt = function (arr, key, nextText) {
        var pool2 = RHY.punch[key] || [];
        if (!pool2.length || !arr.length) return;
        var pi = pickPunch(pool2, arr[arr.length - 1], nextText, rc, rrand);
        if (pi < 0) return;
        arr.push(pool2[pi]);
        rhythmNote(rc, pool2[pi]);
        punchDone[key] = pi;
      };
      punchAt(p1, "after_p1", p2[0] || "");
      punchAt(p2, "after_p2", p3[0] || "");
      punchAt(p3, "after_p3", p4[0] || "");
      style.rhythm = { punch: punchDone };
    }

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
    /* v8~v9: 최종 조립 단계에서 어려운 말 → 쉬운 말 검토기를 한 번 적용 (한 줄 답 + 본문 4문단 전체 — 빈칸 질문 포함) */
    var leadLinePlain = toPlain(leadLine);
    blocks[0] = leadLinePlain;
    for (var q2 = 1; q2 < blocks.length; q2++) blocks[q2] = toPlain(blocks[q2]);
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
      kind: "seven_story_v10",
      topic: topic,
      relation: rel,
      pattern: pattern,
      surgeElement: cl.surge || null,
      signaturePair: sig ? sig.id : null,
      signaturePairNames: sig ? sig.pair.slice() : null,
      leadLine: leadLinePlain,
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
    toPlain: toPlain,
    reviewEasy: reviewEasy,
    easyMap: EASY_MAP,
    keywordFor: keywordFor,
    _tokens: { fillTpl: fillTpl, josaFor: josaFor, lifeFor: lifeFor, keywordFor: keywordFor, clashCount: clashCount, pickVariant: pickVariant, fillKw: fillKw, questionForSeven: questionForSeven, fillSyn: fillSyn, synergyForSeven: synergyForSeven, firstWordOf: firstWordOf, lenBandOf: lenBandOf, rhythmCtx: rhythmCtx, rhythmNote: rhythmNote, rhythmCost: rhythmCost, pickRhythm: pickRhythm, pickPunch: pickPunch, varyStart: varyStart, selfClash: selfClash },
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
