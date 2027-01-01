/* 한밤타로 덱 목록 (2026-12-27 님: "신규덱이 앞에와서 자동 디폴트")
   새 덱을 넣을 땐 여기에 한 줄만 추가하고 added(올린 날)만 적으면 됨.
   - 목록은 added가 최근인 덱이 맨 앞
   - 기본 덱 = 맨 앞(가장 새 덱)
   - 사용자가 직접 고른 덱은 계속 존중. 단, 고른 뒤 더 새 덱이 나오면 그 새 덱으로 한 번 바뀜
   12-28 님 "황금달밤 기본 디폴트 덱으로": 기본 덱 = 황금 달밤(base) 고정. 직접 고른 적 없으면 늘 황금 달밤, 새 덱이 나와도 자동으로 안 바뀜(NEW 표시만). */
(function () {
  var L = [
    { id: "dalbit", name: "황금 달밤", added: "2026-12-24", desc: "달빛 아래 하루 풍경", art: [19, 76], base: true },
    { id: "hanbam", name: "보랏빛 연서", added: "2026-12-25a", desc: "보랏빛 한밤의 인물들", art: [6, 19] },
    { id: "mimiel", name: "백합 궁정", added: "2026-12-25b", desc: "아르누보 금테 그림", art: [0, 6] },
    { id: "fantasy", name: "별빛 동화", added: "2026-12-26a", desc: "동화풍 캐릭터 그림", art: [6, 19] },
    { id: "purple", name: "자정의 은선", added: "2026-12-26b", desc: "보랏빛 바탕에 은빛 선화", art: [6, 19] },
    { id: "dark", name: "그믐 왕국", added: "2026-12-27", desc: "은빛 테두리의 어두운 왕국 그림", art: [6, 19] },
    /* 12-29 님 "2덱 드라이브 올라감 라이브 적용해": 드라이브 '백야'·'소금별' 폴더 78장+뒷면, 사이트 카드 순서로 번호 맞춤 */
    { id: "sogeum", name: "소금별", added: "2026-12-29a", desc: "소금 결정 행성의 수채 그림", art: [6, 19] },
    { id: "baekya", name: "백야", added: "2026-12-29b", desc: "한지 종이극장 입체 그림", art: [6, 19] },
    /* 01-01 님 "신규덱 2개 올려" + "둘다 9800원": 드라이브 '로맨틱 감성 타로 WebP' 78장+뒷면 그대로, 사이트 카드 순서로 번호 맞춤 */
    { id: "romance", name: "로맨틱 감성", added: "2027-01-01a", desc: "장미빛 수채화 속 연인들", art: [6, 25] }
  ];
  L.sort(function (a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : 0; });
  var by = {}; L.forEach(function (d, i) { d.dir = "/hanbam-tarot/assets/packs/" + d.id + "/"; d.isNew = i === 0; by[d.id] = d; });
  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var NEW = L[0].id, DEF = (L.filter(function (d) { return d.base; })[0] || L[0]).id, ids = L.map(function (d) { return d.id; });
  /* 12-27 님 "카드장착은 내메뉴에서 선택한거 랜덤 /로테이션": 장착 방식 3가지
     pick = 고른 덱 하나 / random = 뽑을 때마다 무작위(바로 전과 다른 덱) / rotate = 뽑을 때마다 목록 순서대로 다음 덱
     random·rotate 는 다음에 쓸 덱을 mtDeckNow 에 미리 정해 둬서, 위쪽 장착 카드와 실제 뽑기가 항상 같음 */
  function mode() { var m = g("mtDeckMode"); return m === "random" || m === "rotate" ? m : "pick"; }
  /* 12-27 님 "랜덤이나 로테이션 선택하면 복수 선택 가능": 고른 덱 묶음(pool, 2개 이상) 안에서만 랜덤·로테이션 */
  function pool() { var p = (g("mtDeckPool") || "").split(",").filter(function (x) { return by[x]; }); p = ids.filter(function (x) { return p.indexOf(x) >= 0; }); return p.length >= 2 ? p : ids.slice(); }
  function rnd(not) { var p = pool(); if (p.length < 2) return p[0]; var x; do { x = p[Math.floor(Math.random() * p.length)]; } while (x === not); return x; }
  function nextOf(id) { var p = pool(), i = p.indexOf(id); if (i < 0) { var j = ids.indexOf(id); for (var k = 1; k <= ids.length; k++) { var c = ids[(j + k) % ids.length]; if (p.indexOf(c) >= 0) return c; } return p[0]; } return p[(i + 1) % p.length]; }
  function ping() { try { dispatchEvent(new Event("hb:deck")); } catch (e) {} }
  window.HB_DECKS = {
    list: L, by: by, newest: NEW, base: DEF, mode: mode, pool: pool,
    /* 지금 쓸 덱. 직접 고른 덱(mtDeckPick) 없으면 기본 덱(황금 달밤) */
    current: function () {
      if (mode() === "pick") { var k = g("mtDeck"); return g("mtDeckPick") === "1" && by[k] ? k : DEF; }
      var n = g("mtDeckNow"), p = pool(); return p.indexOf(n) >= 0 ? n : p[0];
    },
    choose: function (id) { if (!by[id]) return; s("mtDeck", id); s("mtDeckPick", "1"); s("mtDeckMode", "pick"); s("mtDeckSeen", NEW); ping(); },
    /* 같은 방식을 다시 누르면 끄고(지금 덱 하나로), 다른 방식을 누르면 그 방식으로 */
    setMode: function (m) {
      if (m !== "random" && m !== "rotate") return;
      var cur = this.current();
      if (mode() === m) { this.choose(cur); return; }
      s("mtDeckMode", m); s("mtDeckSeen", NEW); if (!g("mtDeckPool")) s("mtDeckPool", ids.join(","));
      var p = pool(); s("mtDeckNow", m === "random" ? rnd(cur) : (p.indexOf(cur) >= 0 ? cur : p[0])); ping();
    },
    /* 묶음에 넣기/빼기. 2개보다 적어지면 안 뺌(false) */
    togglePool: function (id) {
      if (!by[id]) return false; var p = pool(), i = p.indexOf(id);
      if (i >= 0) { if (p.length <= 2) return false; p.splice(i, 1); } else p.push(id);
      s("mtDeckPool", ids.filter(function (x) { return p.indexOf(x) >= 0; }).join(","));
      var n = g("mtDeckNow"); if (pool().indexOf(n) < 0) s("mtDeckNow", mode() === "random" ? rnd(null) : nextOf(n));
      ping(); return true;
    },
    /* 뽑기를 시작할 때 부름: 이번 덱을 썼다고 적고, 랜덤·로테이션이면 다음 덱을 미리 정함 */
    used: function (id) {
      var m = mode(), fresh = g("mtDeckSeen") !== NEW; if (m === "pick" && !fresh) return;
      s("mtDeckSeen", NEW);
      if (m === "pick") { ping(); return; }
      if (fresh) { var p = pool(); if (p.indexOf(NEW) < 0) { p.push(NEW); s("mtDeckPool", ids.filter(function (x) { return p.indexOf(x) >= 0; }).join(",")); } }
      s("mtDeckNow", m === "rotate" ? nextOf(id) : rnd(id)); ping();
    }
  };
})();
