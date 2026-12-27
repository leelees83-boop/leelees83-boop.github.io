/* 한밤타로 덱 목록 (2026-12-27 님: "신규덱이 앞에와서 자동 디폴트")
   새 덱을 넣을 땐 여기에 한 줄만 추가하고 added(올린 날)만 적으면 됨.
   - 목록은 added가 최근인 덱이 맨 앞
   - 기본 덱 = 맨 앞(가장 새 덱)
   - 사용자가 직접 고른 덱은 계속 존중. 단, 고른 뒤 더 새 덱이 나오면 그 새 덱으로 한 번 바뀜 */
(function () {
  var L = [
    { id: "dalbit", name: "황금 달밤", added: "2026-12-24", desc: "달빛 아래 하루 풍경", art: [19, 76] },
    { id: "hanbam", name: "보랏빛 연서", added: "2026-12-25a", desc: "보랏빛 한밤의 인물들", art: [6, 19] },
    { id: "mimiel", name: "백합 궁정", added: "2026-12-25b", desc: "아르누보 금테 그림", art: [0, 6] },
    { id: "fantasy", name: "별빛 동화", added: "2026-12-26a", desc: "동화풍 캐릭터 그림", art: [6, 19] },
    { id: "purple", name: "자정의 은선", added: "2026-12-26b", desc: "보랏빛 바탕에 은빛 선화", art: [6, 19] },
    { id: "dark", name: "그믐 왕국", added: "2026-12-27", desc: "은빛 테두리의 어두운 왕국 그림", art: [6, 19] }
  ];
  L.sort(function (a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : 0; });
  var by = {}; L.forEach(function (d, i) { d.dir = "/hanbam-tarot/assets/packs/" + d.id + "/"; d.isNew = i === 0; by[d.id] = d; });
  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var NEW = L[0].id;
  window.HB_DECKS = {
    list: L, by: by, newest: NEW,
    /* 지금 쓸 덱: 고른 덱이 있고 그 뒤로 새 덱이 안 나왔으면 고른 덱, 아니면 가장 새 덱 */
    current: function () { var m = g("mtDeck"), seen = g("mtDeckSeen"); if (m && by[m] && seen === NEW) return m; return NEW; },
    choose: function (id) { if (!by[id]) return; s("mtDeck", id); s("mtDeckSeen", NEW); }
  };
})();
