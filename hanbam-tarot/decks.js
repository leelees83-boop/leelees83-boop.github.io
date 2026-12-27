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
  var NEW = L[0].id, ids = L.map(function (d) { return d.id; });
  /* 12-27 님 "카드장착은 내메뉴에서 선택한거 랜덤 /로테이션": 장착 방식 3가지
     pick = 고른 덱 하나 / random = 뽑을 때마다 무작위(바로 전과 다른 덱) / rotate = 뽑을 때마다 목록 순서대로 다음 덱
     random·rotate 는 다음에 쓸 덱을 mtDeckNow 에 미리 정해 둬서, 위쪽 장착 카드와 실제 뽑기가 항상 같음 */
  function mode() { var m = g("mtDeckMode"); return m === "random" || m === "rotate" ? m : "pick"; }
  function rnd(not) { if (ids.length < 2) return ids[0]; var x; do { x = ids[Math.floor(Math.random() * ids.length)]; } while (x === not); return x; }
  function ping() { try { dispatchEvent(new Event("hb:deck")); } catch (e) {} }
  window.HB_DECKS = {
    list: L, by: by, newest: NEW, mode: mode,
    /* 지금 쓸 덱. 고른 뒤 더 새 덱이 나왔으면 새 덱 먼저 한 번 */
    current: function () {
      if (g("mtDeckSeen") !== NEW) return NEW;
      var k = mode() === "pick" ? g("mtDeck") : g("mtDeckNow");
      return by[k] ? k : NEW;
    },
    choose: function (id) { if (!by[id]) return; s("mtDeck", id); s("mtDeckMode", "pick"); s("mtDeckSeen", NEW); ping(); },
    setMode: function (m) {
      if (m !== "random" && m !== "rotate") return;
      var cur = this.current(); s("mtDeckMode", m); s("mtDeckSeen", NEW);
      s("mtDeckNow", m === "random" ? rnd(cur) : cur); ping();
    },
    /* 뽑기를 시작할 때 부름: 이번 덱을 썼다고 적고, 랜덤·로테이션이면 다음 덱을 미리 정함 */
    used: function (id) {
      var m = mode(); if (m === "pick" && g("mtDeckSeen") === NEW) return;
      s("mtDeckSeen", NEW);
      if (m === "pick") { s("mtDeck", by[id] ? id : NEW); ping(); return; }
      var i = ids.indexOf(id); s("mtDeckNow", m === "rotate" ? ids[(i + 1) % ids.length] : rnd(id)); ping();
    }
  };
})();
