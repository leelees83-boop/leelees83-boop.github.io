/* catalog.js — 상품표 (결정사항 v3 가격표). 화면과 결제 승인 서버가 같은 표를 씀.
   서버는 이 파일을 복사해서 써(server/README.md). 실제 청구 금액은 '서버에 있는 이 표'가 기준이야.
   grant = 결제 승인되면 붙는 이용권. credits: 추가 뽑기 횟수 / decks·frames·backs: 소장 아이템 id */
(function (root) {
  "use strict";
  var items = [
    /* 유료 달파편: 1개 = 100원(부가세 포함). 2026-12-26 대표님 결정: 한 장 타로 0.3 · 세 장 리딩 1 · 일곱 장 리딩 5 */
    { id: "dal10",  kind: "dal", name: "달파편 10개", desc: "한 장 타로 서른세 번", price: 1000, grant: { dal: 10 } },
    { id: "dal30",  kind: "dal", name: "달파편 30개", desc: "일곱 장 리딩 여섯 번", price: 3000, grant: { dal: 30 }, badge: "추천" },
    { id: "dal50",  kind: "dal", name: "달파편 50개", desc: "일곱 장 리딩 열 번", price: 5000, grant: { dal: 50 } },
    { id: "dal100", kind: "dal", name: "달파편 100개", desc: "일곱 장 리딩 스무 번", price: 10000, grant: { dal: 100 } },
    { id: "dal200", kind: "dal", name: "달파편 200개", desc: "일곱 장 리딩 마흔 번", price: 20000, grant: { dal: 200 } },

    { id: "deck_dalbit", kind: "deck", name: "황금 달밤 덱", desc: "기본 덱 · 78장 + 뒷면, 처음부터 곁에", price: 0, base: true, grant: { decks: ["dalbit"] }, badge: "기본", img: "/hanbam-tarot/assets/packs/dalbit/19.webp", view: "/hanbam-tarot/deck-dalbit.html" },
    /* 추가덱 2026-12-25 (님 드라이브 덱). 가격은 달빛하루 예시가 그대로, 님이 정하면 바꿈 */
    { id: "deck_hanbam", kind: "deck", name: "보랏빛 연서 덱", desc: "78장 + 뒷면, 한 번 사면 계속 소장", price: 2500, dalPrice: 25, grant: { decks: ["hanbam"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/hanbam/6.webp", view: "/hanbam-tarot/deck-hanbam.html" },
    { id: "deck_mimiel", kind: "deck", name: "백합 궁정 덱", desc: "아르누보 78장 + 뒷면, 한 번 사면 계속 소장", price: 2500, dalPrice: 25, grant: { decks: ["mimiel"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/mimiel/0.webp", view: "/hanbam-tarot/deck-mimiel.html" },
    { id: "deck_fantasy", kind: "deck", name: "별빛 동화 덱", desc: "78장 + 뒷면, 한 번 사면 계속 소장", price: 2500, dalPrice: 25, grant: { decks: ["fantasy"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/fantasy/6.webp", view: "/hanbam-tarot/deck-fantasy.html" },
    { id: "deck_dark", kind: "deck", name: "그믐 왕국 덱", desc: "78장 + 뒷면, 한 번 사면 계속 소장", price: 4900, grant: { decks: ["dark"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/dark/6.webp", view: "/hanbam-tarot/deck-dark.html" },
    /* 12-28 님 "백야 신카드 출시 9800원": 그림이 아직 없어 상점 자리만 '곧 출시'(구매 버튼 잠금). 그림 들어오면 soon 빼고 img·view·decks.js 한 줄 추가 */
    /* 12-29 님 "덱2개 추가해 소금은 25별파편" + "백야" + "백야는 9800원": 백야 9,800원(원화, 그믐 왕국처럼 토스), 소금별 25 달파편. → 같은 날 그림 78장+뒷면 들어와 '곧 출시' 풀고 판매·뽑기 반영.
       소금별은 님 드라이브 '소금별' 폴더의 뒷면 1장을 표지로. 앞면 78장 들어오면 soon 빼고 view·decks.js 한 줄 추가 */
    { id: "deck_baekya", kind: "deck", name: "백야 덱", desc: "한지 종이극장 · 78장 + 뒷면, 한 번 사면 계속 소장", price: 9800, grant: { decks: ["baekya"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/baekya/6.webp", view: "/hanbam-tarot/deck-baekya.html" },
    { id: "deck_romance", kind: "deck", name: "로맨틱 감성 덱", desc: "장미빛 수채화 · 78장 + 뒷면, 한 번 사면 계속 소장", price: 9800, grant: { decks: ["romance"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/romance/6.webp", view: "/hanbam-tarot/deck-romance.html" },
    { id: "deck_sogeum", kind: "deck", name: "소금별 덱", desc: "소금 결정 행성 · 78장 + 뒷면, 한 번 사면 계속 소장", price: 2500, dalPrice: 25, grant: { decks: ["sogeum"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/sogeum/6.webp", view: "/hanbam-tarot/deck-sogeum.html" },
    { id: "deck_purple", kind: "deck", name: "자정의 은선 덱", desc: "78장 + 뒷면, 한 번 사면 계속 소장", price: 2500, dalPrice: 25, grant: { decks: ["purple"] }, badge: "NEW", img: "/hanbam-tarot/assets/packs/purple/6.webp", view: "/hanbam-tarot/deck-purple.html" },
    /* 12-30 님 작업지시서 19 + 기획 18 A안: 한밤사주 육십갑자 덱 60장 — 가격·문구 모두 가안(미정), 그림도 아직이라 '곧 출시'(구매 잠금).
       가안: 정가 19,800원 · 얼리버드 14,800원(2주) / 달파편 198개(얼리버드 148개). 판매는 님 확정 + 2중 승인 뒤 soon 빼고 열기.
       결제 칸은 원화 price 하나만(달파편가 병행은 이 표 형식에 없어 안 넣음). grant decks: saju60 (덱 구매자: 도감 60칸·고해상도·확장 해설 60편) */
    { id: "deck_saju60", kind: "deck", name: "한밤사주 육십갑자 덱", desc: "60장 · 가안 19,800원(얼리버드 14,800원) · 가격 미정", price: 19800, soon: true, draft: true, cvk: "육십갑자", cve: "한밤사주 · 60장", grant: { decks: ["saju60"] } },

    /* 테두리·카드 뒷면은 달파편 결제 (2026-12-26 대표님 결정 · 절충안 2).
       price 는 100원=1개 기준 환산 참고값이고, 실제로 받는 값은 dalPrice(달파편). 달파편 충전과 그믐 왕국 덱은 원화 결제 그대로.
       12-28 님 "그믐빼고 덱 전부 가격25달파편으로 변경": 그믐 왕국 말고 덱 5개는 dalPrice 25. */
    /* 유료 꾸미기 2026-12-26 (님 드라이브 "한밤타로 유료 꾸미기 완성본"). 가격은 예시, 님이 정하면 바꿈 */
    /* 12-28 님 "테두리 3개빼고 다삭제 / 최신꺼3개만 남김": 클래식 골드·로즈 핑크·실버 문·네온 퍼플·무지개 삭제(이미 받은 이용권 기록은 계정에 그대로, 아직 장착 기능 없음) */
    { id: "frame_silverstar", kind: "frame", name: "은빛 별실 테두리", desc: "은실과 별, 초승달", price: 2000, dalPrice: 20, badge: "NEW", img: "/hanbam-tarot/assets/frames/silverstar.webp", under: "/hanbam-tarot/assets/packs/dalbit/17.webp", grant: { frames: ["silverstar"] } },
    { id: "frame_rubyrose", kind: "frame", name: "루비 장미 테두리", desc: "로즈골드 넝쿨과 루비 장미", price: 2000, dalPrice: 20, badge: "NEW", img: "/hanbam-tarot/assets/frames/rubyrose.webp", under: "/hanbam-tarot/assets/packs/dalbit/6.webp", grant: { frames: ["rubyrose"] } },
    { id: "frame_aurora", kind: "frame", name: "오로라 수정 테두리", desc: "무지갯빛 실과 수정", price: 2000, dalPrice: 20, badge: "NEW", img: "/hanbam-tarot/assets/frames/aurora.webp", under: "/hanbam-tarot/assets/packs/dalbit/18.webp", grant: { frames: ["aurora"] } },

    /* 12-28 님 "나머지 뒷면 삭제"(스샷 3개만): 초승달·태양 문양·신비의 눈·검은 고양이 뒷면 삭제(받은 이용권 기록은 계정에 그대로, 뒷면 장착 기능은 아직 없음) */
    { id: "back_hanbam", kind: "back", name: "한밤 보랏빛 뒷면", desc: "보라·은빛 달과 별 (한밤타로 공통 뒷면)", price: 2000, dalPrice: 20, badge: "NEW", img: "/hanbam-tarot/assets/backs/hanbam.webp", grant: { backs: ["hanbam"] } },
    { id: "back_galaxymoth", kind: "back", name: "은하 나비 뒷면", desc: "보랏빛 은하와 달 나비", price: 2000, dalPrice: 20, badge: "NEW", img: "/hanbam-tarot/assets/backs/galaxymoth.webp", grant: { backs: ["galaxymoth"] } },
    { id: "back_firstmoon", kind: "back", name: "첫 번째 달의 축제 뒷면", desc: "분홍 리본과 장미, 보름달", price: 2000, dalPrice: 20, badge: "NEW", img: "/hanbam-tarot/assets/backs/firstmoon.webp", grant: { backs: ["firstmoon"] } },
  ];
  var C = {
    items: items,
    kinds: { dal: "달파편", deck: "덱", frame: "테두리", back: "카드 뒷면" },
    readings: [
      { id: "today",  name: "오늘의 한 장", desc: "하루 1회 무료", cost: 0, cards: 1, pos: ["한 장 질문"] },
      { id: "light",  name: "한 장 타로", desc: "질문 하나에 한 장", cost: 0.3, grows: true, cards: 1, pos: ["한 장 질문"] },
      { id: "basic",  name: "세 장 리딩", desc: "흐름을 세 장으로", cost: 1, grows: true, cards: 3, pos: ["지나온 밤", "지금의 달", "다가올 새벽"] },
      { id: "deep",   name: "일곱 장 리딩", desc: "말굽 배열 · 깊은 밤에 어울리는 긴 이야기", cost: 5, grows: true, cards: 7, pos: ["지나온 밤", "지금의 달", "다가올 새벽", "조언", "숨은 변수", "걸림돌", "최종 흐름"] },
      { id: "friend", name: "친구 뽑아 주기", desc: "하루 5번 무료 · 내 달엔 안 들어가", cost: 0, cards: 1 }
    ],
    moon: { steps: [ ["그믐", 1], ["초승달", 21], ["눈썹달", 41], ["상현달", 61], ["부푼달", 81], ["차오름", 101], ["너른달", 121], ["환한달", 141], ["가득달", 161], ["보름달", 180] ], tiers: [0, 1, 1, 2, 2, 3, 3, 3, 4, 4], colors: ["은빛 달", "푸른 달", "금빛 달"] },
    get: function (id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  };
  /* 12-27 님 "신규덱이 앞에": 브라우저에선 decks.js 순서(가장 새 덱 먼저)로 덱 상품을 정렬, NEW 표시는 가장 새 덱만 */
  if (root && root.HB_DECKS) {
    var DL = root.HB_DECKS.list.map(function (d) { return d.id; }), pos = [], dk = [];
    items.forEach(function (x, i) { if (x.kind === "deck") { pos.push(i); dk.push(x); } });
    /* 12-28 님 "황금달밤 기본 디폴트 덱으로 상점에서 기본으로": 기본 덱(base)을 맨 앞, 뱃지 "기본" */
    var rk = function (x) { return x.base ? 0 : x.soon ? 1 : 2; };
    dk.sort(function (a, b) { return rk(a) - rk(b) || DL.indexOf(a.id.slice(5)) - DL.indexOf(b.id.slice(5)); });
    pos.forEach(function (p, k) { items[p] = dk[k]; dk[k].badge = dk[k].base ? "기본" : dk[k].soon ? "곧 출시" : dk[k].id.slice(5) === root.HB_DECKS.newest ? "NEW" : ""; });
  }
  if (typeof module !== "undefined" && module.exports) module.exports = C; else root.MT_CATALOG = C;
})(this);
