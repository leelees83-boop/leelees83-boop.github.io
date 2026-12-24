/* catalog.js — 상품표 (결정사항 v3 가격표). 화면과 결제 승인 서버가 같은 표를 씀.
   서버는 이 파일을 복사해서 써(server/README.md). 실제 청구 금액은 '서버에 있는 이 표'가 기준이야.
   grant = 결제 승인되면 붙는 이용권. credits: 추가 뽑기 횟수 / decks·frames·backs: 소장 아이템 id */
(function (root) {
  "use strict";
  var items = [
    { id: "draw1",  kind: "credit", name: "추가 뽑기 1회", desc: "오늘 무료 2번을 다 쓴 뒤 한 번 더", price: 1000, grant: { credits: 1 } },
    { id: "draw5",  kind: "credit", name: "추가 뽑기 5회", desc: "1회씩보다 1,100원 아껴", price: 3900, grant: { credits: 5 }, badge: "추천" },

    { id: "deck_dalbit", kind: "deck", name: "달빛하루 덱", desc: "78장 + 뒷면, 한 번 사면 계속 소장", price: 4900, grant: { decks: ["dalbit"] }, badge: "NEW" },

    { id: "frame_gold",   kind: "frame", name: "클래식 골드 테두리", desc: "기본 금테", price: 1500, grant: { frames: ["gold"] } },
    { id: "frame_rose",   kind: "frame", name: "로즈 핑크 테두리", desc: "부드러운 장밋빛", price: 1500, grant: { frames: ["rose"] } },
    { id: "frame_silver", kind: "frame", name: "실버 문 테두리", desc: "은빛 달", price: 1500, grant: { frames: ["silver"] } },
    { id: "frame_neon",   kind: "frame", name: "네온 퍼플 테두리", desc: "빛나는 보라", price: 2000, grant: { frames: ["neon"] } },
    { id: "frame_rainbow",kind: "frame", name: "무지개 테두리", desc: "일곱 빛깔", price: 2500, grant: { frames: ["rainbow"] } },

    { id: "back_moon", kind: "back", name: "초승달 뒷면", desc: "남색 밤하늘", price: 1500, grant: { backs: ["moon"] } },
    { id: "back_sun",  kind: "back", name: "태양 문양 뒷면", desc: "따뜻한 주황", price: 1500, grant: { backs: ["sun"] } },
    { id: "back_eye",  kind: "back", name: "신비의 눈 뒷면", desc: "보라와 금", price: 2000, grant: { backs: ["eye"] } },
    { id: "back_cat",  kind: "back", name: "검은 고양이 뒷면", desc: "귀여운 고양이", price: 2500, grant: { backs: ["cat"] } }
  ];
  var C = {
    items: items,
    kinds: { credit: "뽑기 이용권", deck: "덱", frame: "테두리", back: "카드 뒷면" },
    get: function (id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = C; else root.MT_CATALOG = C;
})(this);
