/* shell.js — 앱 화면 틀. 주소 뒤 #이름 으로 화면 전환.
   2026-12-25 메뉴 배치 최적화: 아래 5탭(홈·카드 뽑기·친구 뽑기·달빛 호수·마이)은 tabs.js, #shop = 달 채우기(+덱·꾸미기), #dal 도 같은 화면 */
(function () {
  "use strict";
  var CFG = window.MT_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var view = $("#view");
  var MENU = [
    ["reading", "카드 뽑기"], ["moon", "달빛 호수"], ["shop", "달 채우기"], ["event", "이벤트"], ["my", "마이"], ["tutorial", "튜토리얼"], ["notice", "공지사항"], ["help", "고객센터"],
    null, ["settings", "설정"], ["terms", "약관"]
  ];
  var ownMap = { deck: "decks", frame: "frames", back: "backs" };
  var ent = { credits: 0, decks: [], frames: [], backs: [] };
  var shopKind = "all", cloud = null, confirmDal = null;   /* confirmDal: 달파편으로 얻을 아이템 id (두 번째 누름 = 확인) */
  var HERO = '<picture class="hero"><source media="(min-width:720px)" srcset="/hanbam-tarot/assets/brand/hero-pc-1280.webp"><img src="/hanbam-tarot/assets/brand/hero-m-720.webp" srcset="/hanbam-tarot/assets/brand/hero-m-720.webp 720w, /hanbam-tarot/assets/brand/hero-m-1200.webp 1200w" sizes="100vw" alt="한밤타로" width="1200" height="800"></picture>';

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function owned(it) { if (it.base) return true; var f = ownMap[it.kind]; if (!f) return false; var g = (it.grant || {})[f] || []; return g.length && g.every(function (x) { return (ent[f] || []).indexOf(x) >= 0; }); }
  /* 달파편·달 성장 (2026-12-25 작업지시서 v2 + 추가 지시서 01:35). 계산은 dal.js(DalStore).
     '달파편'이라는 말은 결제·충전 화면·약관에서만. 리딩·달 화면은 달 아이콘 + 숫자만. */
  /* 달 10단계: FR = 단계별 달 채움 비율, FILL_STOP = 단계별 달 차오름 그림(f00~f11) 장 번호 */
  var MOON = MT_CATALOG.moon, FR = [0.06, 0.16, 0.28, 0.50, 0.62, 0.72, 0.81, 0.89, 0.95, 1], FILL_STOP = [0, 2, 4, 5, 6, 7, 8, 9, 10, 11], MCOL = ["#ece7f6", "#9cc7ff", "#f3d27a"], mk = 0;
  var DS = window.DalStore;
  function paidDal() { return DS ? DS.paid() : 0; }
  function freeDal() { return DS ? DS.free() : 1; }
  function dn(n) { return DS && DS.num ? DS.num(n) : String(Math.round((+n || 0) * 10) / 10); }   /* 0.5 같은 소수도 깔끔하게 */
  function moonSvg(f, col, sz) {
    sz = sz || 40; var r = 17, d = 2 * r * f, id = "mk" + (++mk);
    return '<svg class="moon" width="' + sz + '" height="' + sz + '" viewBox="0 0 40 40" aria-hidden="true"><defs><mask id="' + id + '"><rect width="40" height="40" fill="#fff"/>' + (f < 1 ? '<circle cx="' + (20 - d) + '" cy="20" r="' + r + '" fill="#000"/>' : "") + '</mask></defs><circle cx="20" cy="20" r="' + r + '" fill="#3e2f5a"/><circle cx="20" cy="20" r="' + r + '" fill="' + (col || MCOL[0]) + '" mask="url(#' + id + ')"/></svg>';
  }
  function moonState(cells) {
    var st = MOON.steps, i = -1;
    for (var k = 0; k < st.length; k++) if (cells >= st[k][1]) i = k;
    var next = st[i + 1];
    return { idx: i, name: i >= 0 ? st[i][0] : "아직 달이 뜨지 않았어", next: next ? next[1] - cells : 0, nextName: next ? next[0] : "", pct: next ? Math.round(100 * (cells - (i >= 0 ? st[i][1] : 0)) / (next[1] - (i >= 0 ? st[i][1] : 0))) : 100 };
  }
  function dalChip() { return moonSvg(0.32, MCOL[0], 18) + '<b>' + dn(paidDal()) + '</b><small>· 무료 ' + dn(freeDal()) + '</small>'; }
  function dalToast(t, f) {
    var d = document.createElement("div"); d.className = "dtoast"; d.innerHTML = moonSvg(f == null ? 0.32 : f, MCOL[0], 22) + '<span>' + esc(t) + '</span>';
    document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add("on"); });
    setTimeout(function () { d.classList.remove("on"); setTimeout(function () { d.remove(); }, 400); }, 2600);
  }
  var DAL_NOTE = "달은 리딩에 소모한 달파편 기준으로 영구 누적되며, 무료 지급 달파편은 유료분의 절반으로 계산됩니다. 결제 취소·환불 시 해당 수량만큼 누적치에서 차감됩니다.";
  /* formal=true 는 충전 화면용(정식 명칭), 아니면 달 아이콘 + 숫자만 */
  function balCard(formal) {
    var ex = DS && DS.freeExpiring ? DS.freeExpiring() : null;
    var em = "매일 0시 1개 · 최대 5개까지 쌓임 · 리딩 전용" + (ex && DS && DS.free() > DS.FREE_PER_DAY ? " · " + ex.lastDay.slice(5).replace("-", "/") + "에 " + dn(ex.n) + "개 사라져" : "") + (DS && DS.bonus && DS.bonus() > 0 ? " · 초대 보너스 " + dn(DS.bonus()) + "개(리딩 전용·환불 불가)" : "");
    return '<div class="bal"><div><span>' + (formal ? "유료 달파편" : moonSvg(0.32, MCOL[0], 14) + " 보유") + '</span><b>' + dn(paidDal()) + '<small>개</small></b></div><div><span>' + (formal ? "무료 달파편" : moonSvg(0.32, MCOL[0], 14) + " 무료") + '</span><b>' + dn(freeDal()) + '<small>개</small></b><em>' + em + '</em></div></div>';
  }

  /* 12-28 님 "상점메뉴,뽑기메뉴 글씨를 전부다 카드안으로": 카드 밖 글씨는 이 상자 안에. old = 고서 양피지(메뉴), new = 신식(상점) */
  function xcard(cls, inner, attr) { return '<div class="xcard ' + cls + '"' + (attr || "") + '>' + inner + '</div>'; }
  /* 12-30 님 벤치마크 지시서 1번: 2027 신년 한 장 — 오늘의 무료 한 장으로 바로 (새 재화·새 규칙 없음) */
  function nyCard() {
    var left = window.TarotStore ? TarotStore.freeLeft() : 1;
    return xcard("old ny27", '<a class="ny27-in" href="/hanbam-tarot/?open=ny"><span class="ny27-yr" aria-hidden="true">2027</span><span class="ny27-t"><b>2027 신년 한 장</b><small>' + (left > 0 ? "오늘의 무료 한 장으로 새해 첫 물음을 펼쳐 봐" : "오늘 무료 한 장은 이미 펼쳤어 · 내일 0시에 다시") + '</small></span><span class="ny27-go">' + (left > 0 ? "무료로 펼치기 ✦" : "내일 다시") + '</span></a>' +
      '<p class="ny27-more"><a href="/hanbam-tarot/2027.html">2027 신년 타로·사주 모아 보기</a></p>');
  }
  /* 12-30 님 벤치마크 지시서 4번: 매일 무료 달파편 1개를 7일 출석 도장으로 보여 줌. 지급 규칙은 그대로(dalcore.js), 연속 보너스는 att.js 상수(지금 0 = 꺼짐) */
  function attCard() {
    var A = window.HBAtt; if (!A) return "";
    var days = A.last7(), st = A.streak(), S = A.STREAK, WD = "일월화수목금토";
    return xcard("old att7", '<div class="att-h"><b>출석 도장</b><small>' + (st >= S.DAYS ? S.DAYS + "일 연속 출석했어" : "연속 " + st + "일째") + '</small></div>' +
      '<ol class="att-row">' + days.map(function (x) { var d = new Date(x.d + "T00:00:00Z"); return '<li class="' + (x.on ? "on" : "") + (x.today ? " now" : "") + '"><i aria-hidden="true">' + (x.on ? moonSvg(0.32, MCOL[0], 22) : "") + '</i><small>' + (x.today ? "오늘" : WD[d.getUTCDay()]) + '</small><span class="att-sr">' + x.d + (x.on ? " 출석" : " 빈 날") + '</span></li>'; }).join("") + '</ol>' +
      '<p class="att-n">무료 달파편은 매일 0시 1개씩 쌓여(최대 5개). 도장은 들어온 날에 찍혀. ' + S.DAYS + '일 연속으로 오면 보너스 달파편 ' + S.BONUS + '개를 줘(리딩 전용 · 환불 안 됨). 기프티콘 교환은 열릴 예정이야.</p>');
  }
  /* 12-30 님 벤치마크 지시서 6번: 광고 없음 한 줄 */
  /* 12-30 님 벤치마크 지시서 2번: 운세 랭킹 — 서버 전까지 내 기기 기록만 셈(다른 사람 데이터 없음, 비교 랭킹은 준비 중) */
  function rankCard(rs) {
    var t = window.TarotStore ? TarotStore.kstDay() : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    var dt = new Date(t + "T00:00:00Z"), wk = new Date(dt.getTime() - dt.getUTCDay() * 864e5).toISOString().slice(0, 10), mo = t.slice(0, 7);
    var n = function (f) { return rs.filter(function (r) { return r && r.date && f(r.date); }).length; };
    var cols = [["오늘", n(function (d) { return d === t; })], ["이번 주", n(function (d) { return d >= wk && d <= t; })], ["이번 달", n(function (d) { return d.slice(0, 7) === mo; })], ["지금까지", rs.length]];
    return '<h3 class="bh">운세 랭킹 <small class="soon-t">준비 중</small></h3><div class="card rank4"><div class="rk-g">' + cols.map(function (c) { return '<div><b>' + c[1] + '</b><small>' + c[0] + '</small></div>'; }).join("") + '</div>' +
      '<p class="note" style="margin:8px 0 0">지금은 이 기기에서 펼친 내 카드 수만 세. 다른 사람과 견주는 일간·주간·월간·평생 랭킹은 서버가 생기면 열려.</p></div>';
  }
  /* 12-30 님 벤치마크 지시서 9번: 달파편 30일 패스 — 자동 갱신 없음, 가격 가안(1,000~3,000원대)·미정, 대표님 승인 전까지 잠금.
     catalog.js에 넣지 않아 결제·승인 서버로 가는 길이 아예 없음. 열 때는 상품표에 정식으로 넣고 2중 승인 뒤 */
  var PASS30 = { days: 30, autoRenew: false, priceDraft: "1,000~3,000원대 가안 · 가격 미정", open: false };
  function passCard() {
    return '<div class="pass30"><span class="bd">곧 출시</span><div class="p3-t"><b>달파편 30일 패스</b><small>30일 동안 매일 달파편을 받는 이용권 · 자동 갱신 없음(한 번 사면 30일로 끝)</small><small>' + PASS30.priceDraft + '</small></div><button class="btn sm" type="button" disabled aria-disabled="true">곧 출시</button></div>';
  }
  function adFree() { return '<p class="adz"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 15l1.6-6 1.6 6M7.5 13.2h2.2M13 9v6h1.4a3 3 0 0 0 0-6z"/><path d="M3.5 20.5 20.5 3.5"/></svg><b>광고 0</b><span>결과 전에도 후에도 팝업·배너 광고 없이</span></p>'; }
  function fc(c) { return DS && DS.fmtCells ? DS.fmtCells(c) : String(Math.round(c)); }
  /* 친구 초대: 링크로 가입한 친구 +10, 그 친구가 처음 뽑으면 나 +5 (서버 확인 붙기 전까지는 기록만 쌓임) */
  /* 관리자(님) 모드: 12-30 님 구글 계정으로 로그인했을 때만 보임(dal.js). 이 기기 시험 지갑만 바꿈 */
  function adminCard() {
    if (!DS || !DS.admin || !DS.admin.on()) return "";
    if (!DS.admin.ok()) return '<div class="card adm"><b>관리자 모드</b><p class="sub">지금은 서버 지갑으로 로그인돼 있어서 여기선 안 바꿔. 서버 지갑은 서버에서만 바뀌어.</p></div>';
    var s = DS.state(), cyc = s.cycle, cells = s.cells;
    var steps = MOON.steps.map(function (x) { return '<button class="pill' + (cells >= x[1] && (MOON.steps[MOON.steps.indexOf(x) + 1] || [0, 1e9])[1] > cells ? " on" : "") + '" data-adm="cells" data-v="' + x[1] + '">' + x[0] + ' ' + x[1] + '</button>'; }).join("");
    var nudge = [[-10, "-10칸"], [-1, "-1칸"], [1, "+1칸"], [10, "+10칸"]].map(function (x) { return '<button class="pill" data-adm="cells" data-v="' + Math.max(0, Math.min(180, cells + x[0])) + '">' + x[1] + '</button>'; }).join("");
    var cols = MOON.colors.map(function (c, k) { return '<button class="pill' + (k === Math.min(cyc, 2) ? " on" : "") + '" data-adm="cycle" data-v="' + k + '">' + (k + 1) + '번째 · ' + c + '</button>'; }).join("");
    return '<div class="card adm"><div class="row"><b>관리자 모드 · 이 기기만</b><span class="ok">켜짐</span></div>' +
      '<div class="row"><span>달파편</span><b>' + DS.paid() + '개</b></div><button class="btn sm" data-adm="fill">달파편 10000개로 채우기</button>' +
      '<p class="k2">달 칸 · 지금 ' + fc(cells) + '칸</p><div class="chips">' + steps + '</div><div class="chips">' + nudge + '</div>' +
      '<p class="k2">달 색</p><div class="chips">' + cols + '</div>' +
      '<div class="chips"><button class="pill" data-adm="seen">승급 연출 다시 안 보게</button><a class="pill" href="/hanbam-tarot/moon-lake.html">달빛 호수 보기</a></div>' +
      '<p class="note" style="margin:8px 0 0">끄기: 로그아웃하면 꺼지고, 이 기기 시험 달파편은 0이 돼. 다른 사람에겐 안 보여.</p></div>';
  }
  function inviteCard() {
    var u = window.MTAuth && MTAuth.user(), link = u && DS && DS.invite ? DS.invite.link(u.uid) : "";
    return '<div class="card invite"><b>친구 초대하고 달 받기</b><p class="sub" style="margin:4px 0 10px">내 링크로 친구가 가입하면 친구에게 ' + moonSvg(0.32, MCOL[0], 14) + (DS ? DS.INVITE_JOIN : 10) + '개, 그 친구가 카드를 처음 뽑으면 나에게 ' + moonSvg(0.32, MCOL[0], 14) + (DS ? DS.INVITE_INVITER : 5) + '개. 같은 친구는 한 번만, 내 계정끼리는 안 돼.</p>' +
      (link ? '<div class="invrow"><input readonly value="' + esc(link) + '" aria-label="내 초대 링크"><button class="btn sm" data-act="invcopy" data-link="' + esc(link) + '">링크 보내기</button></div>' : '<button class="btn line" data-act="login">로그인하고 내 링크 받기</button>') + '</div>';
  }

  /* 2026-12-28 본체 통일: 메뉴 카드 색을 채도 낮은 밤하늘+금테 톤으로 정리(주제 구분만 은은하게 유지) */
  var PAL = {
    love: ["#e6a8bd", "#371d47", "#f6dbe4"], money: ["#e8d29a", "#2a2210", "#f8ecc8"], work: ["#a8d6c8", "#14282a", "#dcf1ea"],
    rel: ["#a9bfe6", "#1a2140", "#e2eaf8"], gen: ["#c6b3e9", "#322159", "#efe8fb"], free: ["#e6c39a", "#2a1a10", "#f8e8d6"],
    deep: ["#caace9", "#291448", "#f3dc9a"], friend: ["#e6a89a", "#2a1416", "#f8dfd8"], info: ["#9fcfe6", "#122433", "#e0f2fa"],
    soft: ["#c2c4d8", "#1c1c2c", "#f1f2fa"], moon: ["#ece7f6", "#281750", "#f3dc9a"]
  };
  /* 2026-12-28 대표님 "몇장뽑기인줄 카드보고 바로알게": 뽑기 타일 위 왼쪽 장수 배지(1장·3장·7장) + 미니 그림(1장=카드 1장 · 3장=겹친 카드 3장 · 7장=점 7개) */
  var CNT_SVG = {
    1: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5.6" y="2.4" width="8.8" height="15.2" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 6.2l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="currentColor"/></svg>',
    3: '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2.2" y="4.6" width="6.6" height="11.2" rx="1.5" transform="rotate(-14 5.5 10.2)"/><rect x="11.2" y="4.6" width="6.6" height="11.2" rx="1.5" transform="rotate(14 14.5 10.2)"/><rect x="6.7" y="3" width="6.6" height="13.6" rx="1.5" fill="currentColor" fill-opacity=".28"/></g></svg>',
    7: '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="currentColor"><circle cx="3.4" cy="6.2" r="1.7"/><circle cx="7.8" cy="6.2" r="1.7"/><circle cx="12.2" cy="6.2" r="1.7"/><circle cx="16.6" cy="6.2" r="1.7"/><circle cx="5.6" cy="12.2" r="1.7"/><circle cx="10" cy="12.2" r="1.7"/><circle cx="14.4" cy="12.2" r="1.7"/></g></svg>'
  };
  function cntBadge(n) { return '<span class="cntb c' + n + '" aria-hidden="true">' + (CNT_SVG[n] || "") + '<b>' + n + '장</b></span>'; }
  function C(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function P(d) { return '<path d="' + d + '"/>'; }
  function star(x, y, s) { return '<path class="f" d="M' + x + ' ' + (y - s) + 'Q' + x + ' ' + y + ' ' + (x + s) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + s) + 'Q' + x + ' ' + y + ' ' + (x - s) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - s) + 'z"/>'; }
  var ART = {
    /* 12-29 님(통화) "카드에 써 있는 마크가 … 금전운인지, 사랑운인지 직관적이지 않거든? 퀄리티 높이면서 직관적인 걸로 싹 바꿔봐":
       카드 뽑기 메뉴 마크를 한눈에 읽히는 모양으로 새로 그림(연애=하트, 돈=원 동전, 일=서류 가방, 관계=두 사람, 질문=물음표 말풍선,
       오늘=달 카드, 친구=하트 편지, 흐름=달→해, 7장=일곱 별). 은은한 속 채움(sf) + 금빛 선. 모두 코드 그림이라 불러올 파일 없음(깜박임 0). */
    tonight: function () { return '<rect class="sf" x="38" y="22" width="44" height="66" rx="6"/><rect x="38" y="22" width="44" height="66" rx="6"/><rect x="43" y="27" width="34" height="56" rx="3" style="opacity:.55"/>' + '<g class="f">' + P("M67 38a17 17 0 1 0 0 32a13 13 0 1 1 0-32z") + '</g>' + star(52, 74, 3) + star(26, 36, 4) + star(96, 64, 5) + star(92, 28, 3); },
    q: function () { return '<path class="sf" d="M26 26h68a8 8 0 0 1 8 8v34a8 8 0 0 1-8 8H56l-16 14V76H26a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8z"/>' + P("M26 26h68a8 8 0 0 1 8 8v34a8 8 0 0 1-8 8H56l-16 14V76H26a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8z") + '<g style="stroke-width:3.2">' + P("M50 42q0-10 10-10t10 9c0 8-10 9-10 17") + '</g><g class="f">' + C(60, 66, 3) + '</g>' + star(100, 22, 4); },
    heart: function () { var h = "M60 90C26 68 20 46 34 34c10-8 21-4 26 6c5-10 16-14 26-6c14 12 8 34-26 56z"; return '<path class="sf" d="' + h + '"/>' + P(h) + P("M38 44q3-7 10-7") + star(92, 24, 6) + star(26, 26, 3) + star(98, 50, 3); },
    won: function () { var e = function (y) { return '<ellipse cx="34" cy="' + y + '" rx="15" ry="5"/>'; }; return '<g style="opacity:.8">' + P("M19 84v-6M49 84v-6M19 76v-6M49 76v-6") + e(84) + e(76) + e(68) + '</g>' + '<circle class="sf" cx="70" cy="54" r="26"/>' + C(70, 54, 26) + C(70, 54, 20) + '<g style="stroke-width:2.6">' + P("M58 44l6 20 6-15 6 15 6-20M55 52h30") + '</g>' + star(98, 24, 5) + star(40, 32, 3); },
    case: function () { return '<rect class="sf" x="24" y="40" width="72" height="46" rx="7"/><rect x="24" y="40" width="72" height="46" rx="7"/>' + P("M48 40v-7a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v7M24 60h72") + '<rect x="53" y="55" width="14" height="10" rx="2.5"/>' + star(98, 24, 5); },
    duo: function () { var hh = "M60 32c-7-6-12-1-10 3c1.6 3 6 6 10 9c4-3 8.4-6 10-9c2-4-3-9-10-3z"; return '<g class="sf">' + C(42, 50, 11) + C(78, 50, 11) + '</g>' + C(42, 50, 11) + C(78, 50, 11) + P("M20 90q0-24 22-24q12 0 18 8q6-8 18-8q22 0 22 24") + '<g class="f"><path d="' + hh + '" transform="translate(0 -14)"/></g>' + star(98, 26, 3) + star(22, 28, 3); },
    letter: function () { return '<rect class="sf" x="22" y="42" width="76" height="46" rx="6"/><rect x="22" y="42" width="76" height="46" rx="6"/>' + P("M24 46l36 26 36-26M24 86l26-20M96 86l-26-20") + '<g class="f">' + P("M84 24c-6-5-11-1-9 3c1.4 3 5 5.6 9 8.4c4-2.8 7.6-5.4 9-8.4c2-4-3-8-9-3z") + '</g>' + P("M66 34q6-6 12-4") + star(34, 28, 3); },
    dawn: function () { var s = '<g class="f">' + P("M40 50a17 17 0 1 0 0 30a13 13 0 1 1 0-30z") + '</g>' + C(86, 50, 10); for (var i = 0; i < 8; i++) { var t = i / 8 * 6.283; s += P("M" + (86 + Math.cos(t) * 14).toFixed(1) + " " + (50 + Math.sin(t) * 14).toFixed(1) + "L" + (86 + Math.cos(t) * 19).toFixed(1) + " " + (50 + Math.sin(t) * 19).toFixed(1)); } return s + '<g style="stroke-dasharray:3 4">' + P("M40 44q20-26 40-12") + '</g>' + P("M74 26l7 6-8 4") + P("M22 90h76") + '<g style="opacity:.6">' + P("M30 90q30-16 60 0") + '</g>' + star(58, 74, 3); },
    seven: function () { var s = '<g style="opacity:.45;stroke-dasharray:2 5">' + P("M26 86V56a34 34 0 0 1 68 0V86") + '</g>'; [[26, 86], [26, 62], [34, 38], [60, 22], [86, 38], [94, 62], [94, 86]].forEach(function (p, i) { s += star(p[0], p[1], i === 3 ? 9 : 6); }); return s + star(60, 62, 5); },
    sun: function () { var s = C(60, 52, 14); for (var i = 0; i < 12; i++) { var t = i / 12 * 6.283, a = i % 2 ? 22 : 20, b = i % 2 ? 30 : 36; s += P("M" + (60 + Math.cos(t) * a).toFixed(1) + " " + (52 + Math.sin(t) * a).toFixed(1) + "L" + (60 + Math.cos(t) * b).toFixed(1) + " " + (52 + Math.sin(t) * b).toFixed(1)); } return s; },
    ask: function () { return star(60, 50, 20) + P("M60 50m-30 0a30 30 0 1 1 30 30a22 22 0 1 1 22-22") + C(60, 50, 3); },
    mind: function () { return C(48, 52, 20) + C(72, 52, 20) + P("M60 36q6 16 0 32") + star(60, 52, 5); },
    coin: function () { return C(60, 50, 26) + C(60, 50, 18) + star(60, 50, 9) + star(92, 24, 4) + star(28, 80, 3) + P("M34 88q26 8 52 0"); },
    plane: function () { return P("M24 60L96 30L72 84L60 64Z") + P("M60 64L96 30") + P("M30 84q10-8 20-6") + C(26, 86, 2); },
    flow: function () { return P("M18 40q14-12 28 0t28 0t28 0") + P("M18 56q14-12 28 0t28 0t28 0") + P("M18 72q14-12 28 0t28 0t28 0") + '<g class="f">' + C(32, 40, 3) + C(60, 56, 3) + C(88, 72, 3) + '</g>'; },
    spark: function () { return C(60, 54, 24) + star(60, 54, 10) + star(86, 28, 5) + star(32, 82, 4) + star(90, 76, 3); },
    reunion: function () { return P("M24 70q18-40 34-6") + P("M96 70q-18-40-34-6") + P("M58 64q2 6 4 0") + C(24, 70, 3) + C(96, 70, 3); },
    bars: function () { return P("M28 86V66M44 86V56M60 86V48M76 86V38M92 86V28") + P("M26 60L44 48L60 52L92 22") + P("M84 22h8v8"); },
    move: function () { return '<rect x="22" y="40" width="28" height="36" rx="4"/><rect x="70" y="30" width="28" height="36" rx="4"/>' + P("M50 58q12-18 20-10") + P("M64 44l6 4-6 4"); },
    target: function () { return C(60, 54, 28) + C(60, 54, 18) + C(60, 54, 8) + P("M52 54l6 6 12-14"); },
    knot: function () { return P("M30 76L60 28L90 76Z") + '<g class="f">' + C(60, 28, 5) + C(30, 76, 5) + C(90, 76, 5) + '</g>' + star(60, 60, 7); },
    shoe: function () { var s = P("M28 84V54a32 32 0 0 1 64 0V84"); [[28, 84], [28, 62], [36, 38], [60, 22], [84, 38], [92, 62], [92, 84]].forEach(function (p) { s += '<g class="f">' + C(p[0], p[1], 4) + '</g>'; }); return s; },
    pair: function () { return C(46, 54, 22) + C(74, 54, 22) + star(46, 54, 5) + star(74, 54, 5); },
    rings: function () { return C(48, 58, 18) + C(72, 58, 18) + star(60, 28, 7) + P("M54 36l6-8 6 8"); },
    chart: function () { return '<rect x="22" y="26" width="76" height="60" rx="6"/>' + P("M30 76L46 62L58 68L74 46L90 38") + C(90, 38, 3); },
    fork: function () { return P("M60 92V60") + P("M60 60Q60 40 34 26") + P("M60 60Q60 40 86 26") + C(34, 26, 4) + C(86, 26, 4) + star(60, 60, 4); },
    scale: function () { return P("M60 24V86M40 86h40") + P("M30 40h60") + P("M30 40l-10 22h20zM90 40l-10 22h20z") + C(60, 24, 3); },
    record: function () { var s = '<rect x="22" y="28" width="76" height="58" rx="6"/>' + P("M22 42h76"); for (var r = 0; r < 3; r++) for (var c = 0; c < 5; c++) s += C(32 + c * 14, 54 + r * 12, 2); return s + star(74, 66, 5); },
    fan: function () { return '<rect x="42" y="24" width="36" height="54" rx="4" transform="rotate(-18 60 80)"/><rect x="42" y="24" width="36" height="54" rx="4"/><rect x="42" y="24" width="36" height="54" rx="4" transform="rotate(18 60 80)"/>' + star(60, 50, 6); },
    compass: function () { return C(60, 54, 28) + P("M60 30l8 24-8 24-8-24z") + P("M36 54h6M78 54h6M60 30v-4") + C(60, 54, 3); },
    party: function () { return star(36, 36, 8) + star(84, 44, 10) + star(56, 78, 6) + C(80, 80, 4) + C(30, 70, 3) + P("M44 56q8-14 20-8") + P("M70 26q10 4 6 14"); },
    steps: function () { return P("M24 84q20-6 24-24t30-20t20-14") + '<g class="f">' + C(32, 80, 5) + C(52, 56, 5) + C(78, 38, 5) + '</g>' + star(98, 24, 5); },
    bell: function () { return C(40, 56, 4) + P("M50 44a16 16 0 0 1 0 24M58 36a28 28 0 0 1 0 40M66 28a40 40 0 0 1 0 56"); },
    talk: function () { return P("M26 32h68a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H52l-14 12V76H26a6 6 0 0 1-6-6V38a6 6 0 0 1 6-6z") + '<g class="f">' + C(44, 54, 3) + C(60, 54, 3) + C(76, 54, 3) + '</g>'; },
    gear: function () { var s = C(60, 54, 14) + C(60, 54, 26); for (var i = 0; i < 8; i++) { var t = i / 8 * 6.283; s += P("M" + (60 + Math.cos(t) * 26).toFixed(1) + " " + (54 + Math.sin(t) * 26).toFixed(1) + "L" + (60 + Math.cos(t) * 34).toFixed(1) + " " + (54 + Math.sin(t) * 34).toFixed(1)); } return s; },
    doc: function () { return P("M34 22h40l14 14v52H34z") + P("M74 22v14h14") + P("M44 48h34M44 58h34M44 68h22"); },
    shield: function () { return P("M60 22l28 10v20c0 18-12 30-28 36c-16-6-28-18-28-36V32z") + C(60, 50, 6) + P("M60 56v12"); },
    crescent: function () { return P("M70 24a32 32 0 1 0 0 60a26 26 0 1 1 0-60z") + star(88, 34, 5) + star(92, 66, 3); },
    full: function () { return C(60, 54, 28) + P("M36 64h48M34 54h52M38 44h44") + star(92, 26, 5); },
    me: function () { return C(60, 42, 14) + P("M30 88q2-26 30-26t30 26") + star(88, 28, 4); },
    /* 12-28 이벤트 그림 카드 */
    gift: function () { return '<rect x="30" y="50" width="60" height="38" rx="3"/><rect x="26" y="40" width="68" height="12" rx="3"/>' + P("M60 40v48") + P("M60 40c-6-14-22-16-22-6s16 6 22 6zM60 40c6-14 22-16 22-6s-16 6-22 6z") + star(92, 24, 5) + star(28, 26, 3); },
    nightly: function () { return P("M74 22a30 30 0 1 0 0 56a24 24 0 1 1 0-56z") + '<rect x="58" y="58" width="26" height="36" rx="3" transform="rotate(10 71 76)"/>' + star(71, 76, 5) + star(30, 30, 3) + star(96, 40, 3); },
    invite: function () { return C(42, 46, 10) + C(78, 46, 10) + P("M22 86q2-20 20-20t20 20M58 86q2-20 20-20t20 20") + P("M48 30q12-12 24 0") + star(60, 22, 5); }
  };
  function artSvg(k) {
    return '<svg class="mart" viewBox="0 0 120 150" aria-hidden="true"><g class="fr"><rect x="5" y="5" width="110" height="140" rx="9"/><rect x="9" y="9" width="102" height="132" rx="7"/></g>' +
      star(14, 14, 3) + star(106, 14, 3) + '<g class="ln">' + (ART[k] ? ART[k]() : "") + '</g></svg>';
  }
  var MC = { /* 키: [영문, 한글, 그림, 색] */
    today: ["Tonight", "오늘 밤의 한 장", "tonight", "free"], ask: ["One Question", "마음속 물음 하나", "q", "gen"],
    love: ["Love", "마음이 닿는 밤", "heart", "love"], money: ["Fortune", "달빛이 모이는 곳", "won", "money"],
    work: ["Work", "꿈을 짓는 시간", "case", "work"], relation: ["Bond", "곁에 머무는 사람들", "duo", "rel"],
    friend: ["For a Friend", "너에게 보내는 별", "letter", "friend"], flow: ["Flow", "밤에서 새벽까지", "dawn", "gen"],
    whole: ["Seven Stars", "일곱 별의 긴 이야기", "seven", "deep"], mymoon: ["Moon Lake", "달빛 호수", "crescent", "moon"],
    diary: ["Diary", "지나온 밤의 기록", "record", "info"], cards: ["78 Cards", "별들의 도감", "spark", "deep"],
    guide: ["Guide", "처음 오는 밤에게", "compass", "free"],
    ev_trial: ["First Night", "가입 전 맛보기 1장", "gift", "free"], ev_daily: ["Every Night", "매일 한 장 + 달 1개", "nightly", "moon"], ev_invite: ["Invite", "친구 초대 · 달 받기", "invite", "friend"], event: ["Gifts", "달이 주는 작은 선물", "party", "friend"],
    tutorial: ["How to", "카드와 처음 만나기", "steps", "work"], notice: ["News", "달에서 온 소식", "bell", "info"],
    help: ["Help", "무엇이든 물어봐", "talk", "rel"], settings: ["Settings", "나만의 밤 맞추기", "gear", "soft"],
    terms: ["Terms", "약관", "doc", "soft"], tos: ["Terms of Use", "이용약관", "doc", "soft"], privacy: ["Privacy", "개인정보처리방침", "shield", "soft"],
    draw: ["Draw", "오늘 밤 카드 뽑기", "fan", "deep"], fill: ["Moonlight", "달빛 채우기", "full", "money"], me: ["Me", "나의 밤", "me", "gen"],
    d_dalbit: ["Golden Night", "황금 달밤", "", "moon", "dalbit"], d_hanbam: ["Violet Letter", "보랏빛 연서", "", "gen", "hanbam"],
    d_mimiel: ["Lily Court", "백합 궁정", "", "money", "mimiel"], d_fantasy: ["Starlit Tale", "별빛 동화", "", "love", "fantasy"], d_purple: ["Silver Midnight", "자정의 은선", "", "deep", "purple"], d_dark: ["Dusk Kingdom", "그믐 왕국", "", "soft", "dark"], d_baekya: ["White Night", "백야", "", "soft", "baekya"], d_romance: ["Romantic Rose", "로맨틱 감성", "", "love", "romance"], d_sogeum: ["Salt Star", "소금별", "", "love", "sogeum"], d_basic: ["Classic", "기본 덱", "", "soft", "basic"]
  };
  /* 2026-12-26 대표님이 드라이브에 올린 메뉴 카드 그림(한밤타로 메뉴 카드 3종 WebP): 글씨가 그림에 들어 있어서 그림만 보여 줌.
     스타일 3종: moonlib(01 달빛서재)·dawn(02 새벽편지)·garden(03 꿈의정원). 바꾸려면 MSTYLE만 바꾸면 됨. */
  var MSTYLE = "moonlib", MIMG = { diary: "diary", cards: "cards", guide: "guide" };
  /* 2026-12-27 님(통화): "카드 장착하면 내 진열장에 놓는 것처럼 고급지게" → "컬렉션 느낌" → "큰 고서에 한 페이지 한 페이지 모으는 느낌"
     + "그것처럼 고급화해서 그 책 안에 모으는 식으로. 아이템은" + "랜덤이나 로테이션 선택하면 복수 선택 가능".
     한밤 수집책: 가죽 표지 큰 고서, 양피지 페이지 4장(장착 · 덱 · 테두리 · 카드 뒷면). 책갈피 리본·화살표로 넘김.
     폰은 한 페이지씩, 넓은 화면은 두 페이지를 펼쳐서. 그림·장식은 모두 직접 만든 코드. */
  var BOOK_N = 4;
  var BKEY = "hbBookP"; /* 12-31 님 "나의 밤 맨 앞 네 개 메뉴를 카드 메뉴에": 카드 탭 책(hbBookC)과 마이 책(hbBookP)이 넘긴 장을 따로 기억 */
  function bookP() { var p = +(sessionStorage.getItem(BKEY) || 0); return p >= 0 && p < BOOK_N ? p : 0; }
  function eqHTML(more, opt) {
    opt = opt || {}; BKEY = opt.key || "hbBookP";
    if (!window.HB_DECKS) return "";
    var D = HB_DECKS, m = D.mode(), cur = D.current(), L = D.list, P = m === "pick" ? [] : D.pool(), cd = D.by[cur], bp = bookP();
    var bk = function (id) { return D.by[id].dir + "t/back.webp"; };
    var IC = { random: '<path d="M4 7h3.5c2 0 3 1 4.5 3.5S14.5 17 16.5 17H20M4 17h3.5c1.2 0 2-.4 2.8-1.2M14.2 8.2C15 7.4 15.8 7 17 7h3M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>', rotate: '<path d="M19 12a7 7 0 1 1-2-4.9M19 4v4h-4"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' };
    var svg = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + "</svg>"; };
    var RN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
    var head2 = function (t, sub) { return '<div class="pgh"><i>✦</i><b>' + t + '</b><i>✦</i></div>' + (sub ? '<p class="pgs">' + sub + '</p>' : ""); };
    /* I. 장착 */
    var hero;
    if (m === "pick") hero = '<img class="h2" src="' + cd.dir + "t/" + cd.art[0] + '.webp" alt="" width="320" height="480"><img class="h1" src="' + bk(cur) + '" alt="' + esc(cd.name) + '" width="320" height="480">';
    else { var others = P.filter(function (x) { return x !== cur; }).slice(0, 4), n = others.length;
      hero = others.map(function (id, k) { var a = n > 1 ? (k / (n - 1) - .5) * 2 : 0; return '<img class="hf" src="' + bk(id) + '" alt="" width="320" height="480" style="--a:' + (a * 16).toFixed(1) + 'deg;--x:' + (a * 38).toFixed(1) + '%">'; }).join("") + '<img class="h1" src="' + bk(cur) + '" alt="' + esc(cd.name) + '" width="320" height="480">'; }
    var seal = function (k, name) { var on = m === k; return '<button type="button" class="seal' + (on ? " on" : "") + '" data-eqm="' + k + '" aria-pressed="' + on + '" aria-label="' + name + (on ? " 끄기" : " 켜기") + '"><span>' + svg(k) + '</span><small>' + name + '</small></button>'; };
    var p1 = head2("장착", m === "pick" ? "지금 펼치는 카드" : (m === "random" ? "랜덤" : "로테이션") + " · 고른 " + P.length + "덱") +
      '<div class="altar"><div class="hero' + (m !== "pick" ? " fan" : "") + '">' + hero + '</div><div class="plq"><b>' + esc(cd.name) + '</b><small>' + (m === "pick" ? "장착 중" : "다음에 펼칠 덱") + '</small></div></div>' +
      '<div class="seals">' + seal("random", "랜덤") + seal("rotate", "로테이션") + '</div>' +
      '<p class="pgn">' + (m === "pick" ? "봉인을 찍으면 여러 덱을 골라 돌릴 수 있어" : "다음 장에서 넣을 덱에 봉인을 찍어 · 2개 이상") + '</p>';
    /* II. 덱 */
    var p2 = head2("덱", "수집 " + L.length + " / " + L.length) + '<div class="mounts">' + L.map(function (d) {
      var inP = P.indexOf(d.id) >= 0, on = m === "pick" ? cur === d.id : inP, nx = m !== "pick" && cur === d.id;
      return '<div class="mt2' + (on ? " on" : "") + (m !== "pick" && !inP ? " off" : "") + '"><button type="button" class="mnt" data-eq="' + d.id + '" aria-pressed="' + on + '" aria-label="' + esc(d.name) + (m === "pick" ? " 장착" : inP ? " 묶음에서 빼기" : " 묶음에 넣기") + '"><span class="ph"><img src="' + bk(d.id) + '" alt="" width="320" height="480" decoding="async"></span>' +
        (nx ? '<em>다음</em>' : m === "pick" && on ? '<em>장착</em>' : d.isNew ? '<em class="new">NEW</em>' : "") + (m !== "pick" && inP ? '<u>✓</u>' : "") + '</button><b>' + esc(d.name) + '</b><a class="peek" href="/hanbam-tarot/deck-' + d.id + '.html" aria-label="' + esc(d.name) + ' 78장 펼쳐보기">78장</a></div>';
    }).join("") + '</div>';
    /* III·IV. 테두리 · 카드 뒷면 (가진 건 빛나고, 아직 없는 건 잠긴 그림자) */
    var items = function (kind) { return MT_CATALOG.items.filter(function (x) { return x.kind === kind; }); };
    var col = function (kind, title) { var it = items(kind), own = it.filter(owned).length;
      return head2(title, "수집 " + own + " / " + it.length) + '<div class="mounts sm">' + it.map(function (x) { var o = owned(x), nm = x.name.replace(/ (테두리|뒷면)$/, "");
        var pic = x.img && x.under ? '<span class="ph fr"><img src="' + x.under + '" alt="" width="320" height="480" decoding="async"><img src="' + x.img + '" alt="" width="320" height="480" decoding="async"></span>' : x.img ? '<span class="ph"><img src="' + x.img + '" alt="" width="320" height="480" decoding="async"></span>' : kind === "frame" ? '<span class="ph cf" data-f="' + esc(((x.grant || {}).frames || [""])[0]) + '"><img src="/hanbam-tarot/assets/packs/dalbit/t/' + (it.indexOf(x) % 22) + '.webp" alt="" width="320" height="480" decoding="async"></span>' : '<span class="ph cb" data-b="' + esc(((x.grant || {}).backs || [""])[0]) + '"><i>' + ({ moon: "☾", sun: "☀", eye: "◉", cat: "🐈\uFE0E" }[((x.grant || {}).backs || [""])[0]] || "✦") + '</i></span>';
        return '<div class="mt2' + (o ? " on" : " lock") + '"><a class="mnt" href="' + (o ? "#cards" : "#deco") + '" aria-label="' + esc(x.name) + (o ? " 보유" : " 아직 없음, 꾸미기에서 보기") + '">' + pic + (o ? '<em>보유</em>' : '<u class="lk">' + svg("lock") + '</u>') + '</a><b>' + esc(nm) + '</b></div>'; }).join("") + '</div>'; };
    var pages = opt.skip4 ? [] : [p1, p2, col("frame", "테두리"), col("back", "카드 뒷면")];
    var ribs = opt.skip4 ? [] : [["장착", "#8e1f2c"], ["덱", "#2c3f8e"], ["테두리", "#2f6b4c"], ["뒷면", "#71429d"]];
    /* 12-28 님 "마이 메뉴 책안으로 전부 이동": 마이의 나머지 메뉴도 이 책의 장으로 */
    (more || []).forEach(function (x) { if (x && x[2]) { pages.push(x[2]); ribs.push([x[0], x[1], x[3]]); } });
    BOOK_N = pages.length; if (bp >= BOOK_N) bp = 0;
    var wide0 = matchMedia("(min-width:900px)").matches, v0 = wide0 ? bp - bp % 2 : bp;
    return '<div class="book" data-p="' + bp + '" data-key="' + BKEY + '"><div class="ribs">' + ribs.map(function (r, k) { return r[2] ? '<a class="rib" href="' + r[2] + '" style="--rc:' + r[1] + '" aria-label="' + r[0] + ' 바로 열기">' + r[0] + '</a>' : '<button type="button" class="rib" data-bk="' + k + '" style="--rc:' + r[1] + '" aria-label="' + r[0] + ' 페이지로">' + r[0] + '</button>'; }).join("") + '</div>' +
      '<div class="pages">' + pages.map(function (h, k) { return '<section class="pg' + (k === v0 || (wide0 && k === v0 + 1) ? " vis" : "") + (k === BOOK_N - 1 ? " last" : "") + '" data-k="' + k + '"><div class="pgi">' + h + '</div><div class="pgf"><button type="button" class="pgb" data-bkd="-1" aria-label="앞 장">‹</button><span>' + RN[k] + '</span><button type="button" class="pgb" data-bkd="1" aria-label="다음 장">›</button></div></section>'; }).join("") + '</div></div>';
  }
  /* 책장 넘기기: 다시 그리지 않고 보이는 장만 바꿈(그림이 다시 안 불려서 깜박임 없음) */
  function bookGo(book, p, dir) {
    var wide = matchMedia("(min-width:900px)").matches; BOOK_N = book.querySelectorAll(".pg").length; p = Math.max(0, Math.min(BOOK_N - 1, p)); if (wide) p -= p % 2;
    var was = +book.dataset.p; if (wide) was -= was % 2; if (p === was) return;
    book.dataset.p = p; try { sessionStorage.setItem(book.dataset.key || "hbBookP", p); } catch (e) {}
    var d = dir || (p > was ? 1 : -1);
    book.querySelectorAll(".pg").forEach(function (g) { var k = +g.dataset.k, vis = wide ? (k === p || k === p + 1) : k === p; g.classList.remove("tn", "tp"); g.classList.toggle("vis", vis); if (vis && !matchMedia("(prefers-reduced-motion:reduce)").matches) { void g.offsetWidth; g.classList.add(d > 0 ? "tn" : "tp"); } });
  }
  function ct(o) { /* o: {k, href | read, sit, badge, cnt, dim, aria} */
    var m = MC[o.k] || [o.en || "", o.ko || "", "", "gen"], p = PAL[m[3]] || PAL.gen;
    var cnt = o.cnt ? cntBadge(o.cnt) : "";
    var costb = o.cost != null ? '<em class="cost">' + (o.cost ? moonSvg(0.78, MCOL[0], 13) + dn(o.cost) + '개' : '무료') + '</em>' : "";
    if (MIMG[o.k]) {
      var pin = cnt + costb + (o.badge ? '<em>' + esc(o.badge) + '</em>' : "") + '<span class="mc pic"><img src="/hanbam-tarot/assets/menu/cards/' + MSTYLE + '-' + MIMG[o.k] + '.webp" alt="' + esc(m[0] + " · " + m[1]) + '" decoding="async" width="640" height="800"></span>';
      var pal = ' aria-label="' + esc(o.aria || m[1]) + '"';
      if (o.read) return '<button type="button" class="ct" data-read="' + o.read + '"' + (o.sit ? ' data-sit="' + o.sit + '"' : "") + pal + '>' + pin + '</button>';
      return '<a class="ct' + (o.dim ? " dim" : "") + '" href="' + o.href + '"' + pal + '>' + pin + '</a>';
    }
    var face = o.img ? '<img src="' + o.img + '" alt="" decoding="async" width="240" height="360"><i class="shade"></i>' : m[4] ? '<img src="/hanbam-tarot/assets/menu/' + m[4] + '.webp" alt="" decoding="async" width="240" height="360"><i class="shade"></i>' : artSvg(m[2]);
    var inner = cnt + costb + (o.badge ? '<em>' + esc(o.badge) + '</em>' : "") + '<span class="mc" style="--a:' + p[0] + ';--b:' + p[1] + ';--l:' + p[2] + '">' + face +
      '<span class="mt"><b lang="en">' + esc(m[0]) + '</b><small>' + esc(m[1]) + '</small></span></span>';
    var al = ' aria-label="' + esc(o.aria || m[1]) + '"';
    al += ' data-k="' + esc(o.k || "") + '"'; /* 12-28 종류별 색(m.css .cgrp .ct[data-k]) */
    if (o.act) return '<button type="button" class="ct" data-act="' + o.act + '"' + (o.link ? ' data-link="' + esc(o.link) + '"' : "") + al + '>' + inner + '</button>';
    if (o.read) return '<button type="button" class="ct" data-read="' + o.read + '"' + (o.sit ? ' data-sit="' + o.sit + '"' : "") + al + '>' + inner + '</button>';
    return '<a class="ct' + (o.dim ? " dim" : "") + '" href="' + o.href + '"' + al + '>' + inner + '</a>';
  }
  /* 12-31 님 "더보기 가독성 안 좋으니 한 줄 카드, 이해하기 좋은 그림으로": 한 줄에 그림 하나 + 이름 + 짧은 뜻 (그림은 코드로 그린 선화라 따로 안 불러옴, 깜박임 없음) */
  var ROWI = {
    mymoon: ['달빛 호수', '조용히 머무는 물가', '<path d="M15.5 4.5a6 6 0 1 0 4 8.6 5 5 0 0 1-4-8.6z"/><path d="M3 17c2 1.3 4 1.3 6 0s4-1.3 6 0 4 1.3 6 0M5 20.5c1.6.9 3.2.9 4.8 0s3.2-.9 4.8 0 3.2.9 4.8 0"/>'],
    event: ['이벤트', '지금 열린 선물과 행사', '<rect x="3.5" y="9" width="17" height="11" rx="1.5"/><path d="M2.5 9h19v-3h-19zM12 6v14M12 6c-1.5-3-5-3.5-5-1.2C7 6 9.5 6 12 6zm0 0c1.5-3 5-3.5 5-1.2C17 6 14.5 6 12 6z"/>'],
    tutorial: ['튜토리얼', '처음 오면 한 번 따라 하기', '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z"/>'],
    guide: ['이용 가이드', '뽑기·달·꾸미기 사용법', '<path d="M4 5.5C6.5 4.3 9.5 4.3 12 6c2.5-1.7 5.5-1.7 8-.5v13c-2.5-1.2-5.5-1.2-8 .5-2.5-1.7-5.5-1.7-8-.5z"/><path d="M12 6v13"/>'],
    notice: ['공지사항', '새 소식과 바뀐 점', '<path d="M4 10v4h3l6 4V6L7 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>'],
    help: ['고객센터', '궁금한 것 물어보기', '<path d="M5 13v-1a7 7 0 0 1 14 0v1"/><rect x="3.5" y="13" width="4" height="6" rx="1.5"/><rect x="16.5" y="13" width="4" height="6" rx="1.5"/><path d="M18.5 19c0 1.5-2 2.5-5 2.5"/>'],
    settings: ['설정', '소리·알림·역방향', '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/>'],
    /* 01-01 님 "사주 쪽 마이 더보기도 전부 사주에 맞게": 사주에서 연 마이(html.sj-my)에서만 쓰는 줄 */
    sseojae: ['사주 서재', '60갑자 일주·사주 기초 글', '<path d="M4 5.5C6.5 4.3 9.5 4.3 12 6c2.5-1.7 5.5-1.7 8-.5v13c-2.5-1.2-5.5-1.2-8 .5-2.5-1.7-5.5-1.7-8-.5z"/><path d="M12 6v13M7 9h2.5M7 12h2.5M14.5 9H17M14.5 12H17"/>'],
    sfirst: ['사주 처음이라면', '팔자 여덟 글자, 첫걸음', '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M8 4v16M12 4v16M16 4v16M4 12h16"/>'],
    swhen: ['사주 보는 법', '언제, 무엇을 물어볼까', '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'],
    sterm: ['사주 용어 풀이', '오행·십신·대운 낱말', '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M15 3.5V7h3.5M9 11h6M9 14h6M9 17h4"/>'],
    sset: ['설정', '소리·알림', '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/>'],
    srec: ['내 사주 기록', '내가 본 풀이를 날짜별로', '<path d="M5 4h11l3 3v13H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>'],
    terms: ['약관', '이용약관·개인정보 처리', '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M15 3.5V7h3.5M9 11h6M9 14h6M9 17h4"/>']
  };
  function rowList(list) {
    return '<ul class="mrow-list">' + list.map(function (o) { var r = ROWI[o.k] || [o.aria || "", "", '<circle cx="12" cy="12" r="8"/>'];
      return '<li><a class="mrow2" href="' + o.href + '"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + r[2] + '</svg></span><span class="tx"><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></span><i aria-hidden="true">›</i></a></li>'; }).join("") + '</ul>';
  }
  function cgrid(list, cls) { return '<div class="cgrid' + (cls ? " " + cls : "") + '">' + list.map(ct).join("") + '</div>'; }
  var SITS = [["love", "연애"], ["money", "돈"], ["work", "일"], ["relation", "관계"]];
  /* 12-30 님 작업지시서 "질문별 한 장 카드 고르기": 카테고리마다 고유 색(--qc 글자·테두리 / --qbg 은은한 바탕), 밤하늘 결의 질문 카드.
     뽑기는 기존 한 장(light) 흐름·값·무료 규칙 그대로, 고른 물음만 결과 화면에 실어 보냄 */
  var QCAT = [["all", "전체", "#e6dcc4", "rgba(230,220,196,.12)"], ["ny", "2027 신년", "#f0c975", "rgba(240,201,117,.14)"], ["love", "연애/결혼", "#e8a5b2", "rgba(232,165,178,.15)"], ["crush", "짝사랑/재회", "#d97f9e", "rgba(217,127,158,.15)"], ["money", "재물/일", "#5ec2b7", "rgba(94,194,183,.14)"], ["health", "건강/마음", "#7bc88d", "rgba(123,200,141,.14)"], ["study", "취업/학업", "#9faef5", "rgba(159,174,245,.15)"]];
  var QLIST = [
    ["q1", "ny", "2027, 내 한 해에 가장 먼저 올 변화는?", "한 해 흐름 · 첫 변화 · 새 출발"], ["q2", "ny", "올해 나에게 판이 뒤집히는 순간이 있을까?", "전환점 · 기회 · 타이밍"],
    ["q3", "love", "2027, 나를 설레게 할 인연이 가까이 있을까?", "새 인연 · 설렘 · 만남"], ["q4", "love", "지금 연애, 다음 단계로 넘어가도 괜찮을까?", "관계 흐름 · 확신 · 약속"], ["q5", "love", "우리 사이를 지키려면 내가 놓아줄 것은?", "커플 · 조율 · 마음"],
    ["q6", "crush", "그 사람도 가끔 나를 떠올리고 있을까?", "속마음 · 잔상 · 신호"], ["q7", "crush", "먼저 연락해 보면 지금 분위기가 어떨까?", "연락 · 재회 · 타이밍"],
    ["q8", "money", "2027, 돈이 들어오는 길은 어디서 열릴까?", "수입 · 기회 · 흐름"], ["q9", "money", "지금 하는 일, 밀고 갈까 방향을 틀까?", "선택 · 전략 · 결단"],
    ["q10", "health", "요즘 내 몸과 마음이 가장 필요로 하는 건?", "컨디션 · 회복 · 균형"], ["q11", "health", "올해 지치지 않고 버티려면 무엇을 비워야 할까?", "휴식 · 리듬 · 비움"],
    ["q12", "study", "준비 중인 시험·면접, 지금 필요한 기운은?", "취업 · 학업 · 집중"], ["q13", "study", "이직·새 도전, 움직이기 좋은 시기는?", "이직 · 도전 · 출발"]];
  function qcatOf(id) { return QCAT.filter(function (c) { return c[0] === id; })[0] || QCAT[0]; }
  function qById(id) { return QLIST.filter(function (q) { return q[0] === id; })[0]; }
  var qCat = "all", qOpen = (location.search.match(/[?&]q=(q\d{1,2})(?:&|$)/) || [])[1] || "", qJump = !!qOpen;
  if (qOpen && !qById(qOpen)) { qOpen = ""; qJump = false; }
  function qPick(cost) {
    var vis = QLIST.filter(function (q) { return qCat === "all" || q[1] === qCat; });
    return '<section class="qp" id="qPick" aria-labelledby="qpH"><h2 id="qpH">오늘 밤, 마음에 걸리는 물음</h2><p class="qp-sub">물음 하나를 고르면 그 물음으로 한 장을 펼쳐. 한 장 · 달 ' + dn(cost) + '개, 무료 달부터 먼저 빠져.</p>' +
      '<div class="qp-chips" role="group" aria-label="물음 갈래">' + QCAT.map(function (c) { return '<button type="button" class="qp-chip' + (c[0] === qCat ? " on" : "") + '" data-qcat="' + c[0] + '" aria-pressed="' + (c[0] === qCat) + '" style="--qc:' + c[2] + ';--qbg:' + c[3] + '"><i aria-hidden="true"></i>' + esc(c[1]) + '</button>'; }).join("") + '</div>' +
      '<div class="qp-list">' + vis.map(function (q) {
        var c = qcatOf(q[1]), on = qOpen === q[0];
        return '<article class="qp-card' + (on ? " open" : "") + '" id="qc-' + q[0] + '" style="--qc:' + c[2] + ';--qbg:' + c[3] + '">' +
          '<button type="button" class="qp-main" data-qo="' + q[0] + '" aria-expanded="' + on + '" aria-controls="qb-' + q[0] + '"><small>' + esc(c[1]) + '</small><b>' + esc(q[2]) + '</b><span>' + esc(q[3]) + '</span></button>' +
          '<button type="button" class="qp-one" data-qgo="' + q[0] + '" aria-label="' + esc(q[2]) + ' · 한 장 뽑기">한 장<br>뽑기</button>' +
          '<div class="qp-bar" id="qb-' + q[0] + '"' + (on ? "" : " hidden") + '><button type="button" class="qp-gh" data-qx="' + q[0] + '">다시 고르기</button><button type="button" class="qp-go" data-qgo="' + q[0] + '">이 물음으로 한 장 ✦</button></div></article>';
      }).join("") + '</div></section>';
  }
  var SJ = document.documentElement.classList.contains("sj-my"), SJREC = "/hanbam-tarot/saju/records.html";
  /* 사주 쪽 더보기: 달빛 호수·튜토리얼·타로 이용 가이드는 빼고 사주 글로, 이벤트·공지·고객센터·설정·약관은 그대로(설정은 역방향 빼고) */
  var MORE_SJ = [{ href: "/hanbam-tarot/saju/seojae.html", k: "sseojae" }, { href: "/hanbam-tarot/saju/saju-palja-first-step.html", k: "sfirst" }, { href: "/hanbam-tarot/saju/saju-when-to-read.html", k: "swhen" }, { href: "/hanbam-tarot/saju/saju-terms.html", k: "sterm" }, { href: "#event", k: "event" }, { href: "#notice", k: "notice" }, { href: "#help", k: "help" }, { href: "#settings", k: "sset" }, { href: "#terms", k: "terms" }];
  function sjLog() { try { return JSON.parse(localStorage.getItem("sj.log.v1") || "[]") || []; } catch (_) { return []; } }
  var MORE = [{ href: "/hanbam-tarot/moon-lake.html", k: "mymoon", aria: "달빛 호수" }, { href: "#event", k: "event", aria: "이벤트" }, { href: "#tutorial", k: "tutorial", aria: "튜토리얼" }, { href: "/hanbam-tarot/guide.html", k: "guide", aria: "이용 가이드" }, { href: "#notice", k: "notice", aria: "공지사항" }, { href: "#help", k: "help", aria: "고객센터" }, { href: "#settings", k: "settings", aria: "설정" }, { href: "#terms", k: "terms", aria: "약관" }];
  function head(kick, title, sub) { return '<p class="kick">' + kick + '</p><h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : ""); }

  var pages = {
    dal: function () {
      var tiers = MT_CATALOG.items.filter(function (x) { return x.kind === "dal"; });
      return xcard("new", head("MOON", "달빛 채우기", "달파편 1개 = 100원 (부가세 포함). 한 장 타로 0.3개(30원) · 세 장 리딩 1개(100원) · 일곱 장 리딩 5개(500원).") + balCard(true) +
        '<p class="note" style="margin:10px 0 0">모든 리딩은 무료 달파편부터 먼저 빠지고, 모자란 만큼 유료 달파편에서 빠져. 무료 달파편은 매일 0시에 1개씩 들어오고(1개로 한 장 타로 하루 세 번 · 잔돈 0.1개) 5일까지만 쌓여(최대 5개), 그보다 오래된 것부터 사라지고, 유료로 바꿀 수 없어. 상점에서 덱·꾸미기를 살 때는 유료 달파편만 쓰고, 무료 달파편은 리딩 전용이야.</p>') +
        '<div class="tiers">' + tiers.map(function (x) {
          return '<div class="tier">' + (x.badge ? '<span class="bd">' + esc(x.badge) + '</span>' : "") + moonSvg(1, MCOL[2], 30) + '<div class="tn"><b>' + x.grant.dal + '개</b><small>' + esc(x.desc) + '</small></div><button class="btn sm" data-buy="' + x.id + '">' + MTPay.won(x.price) + '</button></div>';
        }).join("") + '</div>' + passCard() +
        xcard("new fn", '<p class="fine">' + DAL_NOTE + '</p>' +
        '<p class="fine">유료 달파편으로 리딩을 1회라도 펼친 사용분은 청약철회가 안 돼. 미사용 유료 달파편의 유효기간과 부분환불 기준은 <a href="/hanbam-tarot/terms.html#dal">이용약관</a>에 있어.</p>');
    },
    reading: function () {
      function paidTile(type, cost, k, label, sit) {
        var can = DS ? DS.canPay(type) : false, nm = (MT_CATALOG.readings.filter(function (r) { return r.id === type; })[0] || {}).name || "";
        var n = type === "light" ? 1 : type === "basic" ? 3 : 7;
        if (can) return { read: type, sit: sit, k: k, cnt: n, cost: cost, aria: nm + " · " + label + " · " + n + "장 · 달 " + dn(cost) + "개" };
        return { href: "#dal", k: k, cnt: n, cost: cost, dim: true, aria: nm + " · " + label + " · " + n + "장 · 달 " + dn(cost) + "개 · 달빛이 모자라요, 채우러 가기" };
      }
      function row(n, list) { return xcard("old cgrp", '<h3><span class="rn">' + n + (/^\d+$/.test(String(n)) ? "장" : "") + '</span></h3>' + cgrid(list), ' data-cnt="' + esc(String(n)) + '"'); }
      function rc(id) { var r = MT_CATALOG.readings.filter(function (x) { return x.id === id; })[0]; return r ? r.cost : 0; }
      var cL = rc("light"), cB = rc("basic"), cD = rc("deep");
      /* 12-28 님 "친구뽑기메뉴 카드뽑기 안으로": 맨 위에 나에게(오늘의 한 장) · 친구에게(친구 뽑기) 무료 두 장 */
      var free2 = [{ href: "/hanbam-tarot/", k: "today", cost: 0, cnt: 1, aria: "오늘의 한 장 · 1장 · 무료" }, { href: "/hanbam-tarot/#friend", k: "friend", cost: 0, cnt: 1, aria: "친구 뽑아 주기 · 1장 · 오늘 " + (DS ? DS.friendLeft() : 5) + "번 남음" }];
      var one = [paidTile("light", cL, "ask", "질문 하나")]
        .concat(SITS.map(function (x) { return paidTile("light", cL, x[0], x[1], x[0]); }));
      var three = [paidTile("basic", cB, "flow", "흐름")].concat(SITS.map(function (x) { return paidTile("basic", cB, x[0], x[1], x[0]); }));
      var seven = [paidTile("deep", cD, "whole", "전체")].concat(SITS.map(function (x) { return paidTile("deep", cD, x[0], x[1], x[0]); }));
      return xcard("old", head("READING", "어떤 밤을 펼칠까", "마음 가는 카드를 누르면 바로 펼쳐져.") + balCard()) +
        nyCard() + attCard() +
        row("무료", free2) +
        qPick(cL) +
        row(1, one) +
        row(3, three) +
        row(7, seven) + adFree();
    },
    shop: function () {
      var kinds = [["all", "전체"]].concat(Object.keys(MT_CATALOG.kinds).filter(function (k) { return k !== "dal"; }).map(function (k) { return [k, MT_CATALOG.kinds[k]]; }));
      var items = MT_CATALOG.items.filter(function (x) { return x.kind !== "dal" && (shopKind === "all" || x.kind === shopKind); });
      return pages.dal() + xcard("new", '<h2 id="deco">나만의 밤 꾸미기</h2><p class="sub" style="margin:2px 0 10px">황금 달밤은 기본 덱이라 처음부터 곁에 있어. 그믐 왕국·백야·로맨틱 감성 덱은 원화로, 나머지 덱과 테두리·카드 뒷면은 유료 달파편으로 얻어(무료 달파편은 리딩 전용). 한 번 들이면 계속 곁에 남아.</p>' +
        '<div class="chips">' + kinds.map(function (k) { return '<button class="pill' + (k[0] === shopKind ? " on" : "") + '" data-kind="' + k[0] + '">' + k[1] + '</button>'; }).join("") + '</div>') +
        '<div class="grid">' + items.map(function (x) {
          var own = owned(x), useDal = x.dalPrice != null;
          return '<div class="it">' + (x.badge ? '<span class="bd">' + esc(x.badge) + '</span>' : "") + (x.img && x.under ? '<span style="position:relative;display:block;width:100%;aspect-ratio:2/3;border-radius:10px;background:#2a1750;overflow:hidden;margin-bottom:4px"><img src="' + x.under + '" alt="" loading="lazy" style="position:absolute;left:5%;top:4%;width:90%;height:92%;object-fit:cover;border-radius:4px"><img src="' + x.img + '" alt="' + esc(x.name) + '" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%"></span>' : x.soon && !x.img ? '<span class="soon-cv" aria-hidden="true"><i></i><b>' + esc(x.cvk || x.name.replace(/ 덱$/, "")) + '</b><small>' + esc(x.cve || "") + '</small></span>' : x.img ? '<img class="thumb" src="' + x.img + '" alt="' + esc(x.name) + '" width="640" height="960" style="width:100%;height:auto;aspect-ratio:2/3;object-fit:cover" loading="lazy">' : "") + '<span class="k">' + MT_CATALOG.kinds[x.kind] + '</span><span class="n">' + esc(x.name) + '</span><span class="d">' + esc(x.desc) + '</span><span class="p">' + (x.base ? '기본 제공' : useDal ? dn(x.dalPrice) + ' 달파편' : MTPay.won(x.price)) + '</span>' + (x.view ? '<a class="d" href="' + x.view + '" style="text-decoration:underline">카드 전체 보기</a>' : "") +
            (own ? '<span class="own">' + (x.base ? '기본 덱 · 보유 중' : '보유 중') + '</span>' : x.soon ? '<button class="btn buy" type="button" disabled aria-disabled="true">곧 출시</button>' : useDal
              ? '<button class="btn buy" data-buy="' + x.id + '"' + (confirmDal === x.id ? ' data-confirm="1"' : '') + '>' + (confirmDal === x.id ? '유료 ' + dn(x.dalPrice) + '개 내고 얻기' : '유료 달파편으로 얻기') + '</button>'
              : '<button class="btn buy" data-buy="' + x.id + '">' + (x.kind === "dal" ? "달 채우기" : "구매") + '</button>') + '</div>';
        }).join("") + '</div>' +
        xcard("new fn", '<p class="note" style="margin:0">카드 그림은 심사를 거친 작가 덱만 들어와. 확률로 나오는 상품(랜덤 팩)은 팔지 않아.</p>') + adFree();
    },
    event: function () { /* 12-28 님 "그림 카드로 바꿔": 이벤트 세 개 = 그림 카드, 글은 카드 안 한 줄 */
      var u = window.MTAuth && MTAuth.user(), link = u && DS && DS.invite ? DS.invite.link(u.uid) : "";
      var J = DS ? DS.INVITE_JOIN : 10, I = DS ? DS.INVITE_INVITER : 5;
      return HERO + head("EVENT", "달이 주는 작은 선물") +
        cgrid([{ href: "/hanbam-tarot/", k: "ev_trial", badge: "무료", aria: "가입 전 맛보기 " + (CFG.guestTrial || 1) + "장 · 로그인 없이 뽑아 보기" },
          { href: "#reading", k: "ev_daily", badge: "매일", aria: "매일 오늘의 한 장 무료와 무료 달 1개 · 카드 뽑기로" },
          link ? { act: "invcopy", link: link, k: "ev_invite", badge: "+" + J + " · +" + I, aria: "친구 초대 링크 보내기 · 친구 " + J + "개, 나 " + I + "개" } : { act: "login", k: "ev_invite", badge: "+" + J + " · +" + I, aria: "로그인하고 친구 초대 링크 받기 · 친구 " + J + "개, 나 " + I + "개" }], "ev3") +
        '<p class="evn">' + moonSvg(0.32, MCOL[0], 14) + ' 무료 달은 매일 0시 1개 · 최대 5개 · 친구 초대는 친구 ' + J + '개 + 나 ' + I + '개</p>';
    },
    my: function () {
      var u = MTAuth.user();
      var rs = (window.TarotStore && TarotStore.all()) || [];
      var top = u
        ? '<div class="card"><div class="row"><div><b>' + esc(u.name || "이름 없음") + '</b><br><small>' + (u.test ? "시험 로그인 (이 기기에만)" : esc(u.email || "구글 로그인")) + '</small></div><button class="pill" data-act="logout">로그아웃</button></div>' +
          (function () { var m = MTAuth.migration(), er = MTAuth.syncError(); return '<div class="row"><small>기기 기록 → 계정</small><span class="' + (er ? "bad" : m ? "ok" : "") + '">' + (er ? "저장 실패 (" + esc(er) + ")" : m ? m.count + "장 저장됨" : "올리는 중") + '</span></div>' + (cloud != null ? '<div class="row"><small>계정에 있는 기록</small><span>' + cloud + '장</span></div>' : ""); })() + '</div>'
        : '<div class="card"><b>로그인이 필요해</b><p class="sub" style="margin:4px 0 12px">로그인하면 기록과 산 덱·꾸미기가 계정에 남아.</p><button class="btn" data-act="login">로그인</button></div>';
      var owns = [];
      MT_CATALOG.items.forEach(function (x) { if (owned(x)) owns.push(x.name); });
      var orders = MTPay.orders().slice(0, 10);
      var st = { ready: "결제 안 함", done: "완료", fail: "실패", amount_mismatch: "금액 불일치" };
      var dst = DS ? DS.state() : { cells: 0, cycle: 0 }, cells = dst.cells, ms = moonState(cells), cyc = Math.min(dst.cycle, 2);
      var moonCard = '<div class="card mooncard"><div class="mrow">' + (dst.cycle === 0 ? '<img class="fmini" alt="" src="/hanbam-tarot/moon-life/fill/f' + ("0" + FILL_STOP[Math.max(0, Math.min(FILL_STOP.length - 1, ms.idx))]).slice(-2) + '.webp" width="46" height="69">' : moonSvg(ms.idx >= 0 ? FR[ms.idx] : 0.06, MCOL[cyc], 46)) + '<div class="mt"><b>' + (dst.cycle ? (dst.cycle + 1) + "번째 " + MOON.colors[cyc] + " · " : "") + esc(ms.name) + '</b><small>현재 ' + fc(cells) + '칸' + (ms.next ? ' / ' + esc(ms.nextName) + '까지 ' + fc(ms.next) + '칸' : '') + '</small></div><a class="pill sm" href="/hanbam-tarot/moon-lake.html">달빛 호수 보기</a></div>' +
        '<div class="gauge"><i style="width:' + ms.pct + '%"></i></div><p class="mnote">펼친 만큼 차오르고, 줄지 않아 · 보름달 다음엔 새 빛깔의 달</p>' +
        '<div class="msteps">' + MOON.steps.map(function (s, i) { return '<div class="' + (i <= ms.idx ? "on" : "") + '">' + moonSvg(FR[i], MCOL[cyc], 26) + '<b>' + s[0] + '</b><small>' + s[1] + '칸</small></div>'; }).join("") + '</div>' +
        '<p class="mnote" style="margin-top:8px">보름달(180칸)이 뜨면 고민 노트를 간직할 수 있어. 다음 달은 ' + MOON.colors.join(" → ") + ' 순서로 다시 차올라.</p></div>';
      /* 12-28 님 "마이 메뉴 책안으로 전부 이동" + "카드보디 삭제"(덱 구경하기 줄은 뺌, 덱마다 78장 보기는 덱 장에 있음): 마이 = 한밤 수집책 하나 */
      var pgT = function (t, sub) { return '<div class="pgh"><i>✦</i><b>' + t + '</b><i>✦</i></div>' + (sub ? '<p class="pgs">' + sub + '</p>' : ""); };
      var pMoon = pgT("나의 달", fc(cells) + "칸") + moonCard +
        '<div class="stats"><div class="stat"><b>' + paidDal() + '</b><span>' + moonSvg(0.32, MCOL[0], 14) + ' 보유</span></div><div class="stat"><b>' + freeDal() + '</b><span>' + moonSvg(0.32, MCOL[0], 14) + ' 무료</span></div><div class="stat"><b>' + (SJ ? sjLog().length : rs.length) + '</b><span>내 기록</span></div></div>';
      var sl = SJ ? sjLog() : null;
      var pLog = SJ ? pgT("기록", "본 사주 풀이 " + sl.length + "개") + rowList([{ href: SJREC, k: "srec" }]) + (sl.length ? '<ul class="mrow-list">' + sl.slice(0, 4).map(function (e) { return '<li><a class="mrow2" href="/hanbam-tarot/saju/?r=' + esc(e.k) + '#me"><span class="tx"><b>' + esc(e.title) + '</b><small>' + esc(e.line || "") + '</small></span><i aria-hidden="true">›</i></a></li>'; }).join("") + '</ul>' : '<p class="note">아직 본 사주 풀이가 없어. <a href="/hanbam-tarot/saju/#me">내 사주 펼치러 가기</a></p>') : pgT("기록", "지나온 밤 " + rs.length + "장") + cgrid([{ href: "/hanbam-tarot/calendar.html", k: "diary", aria: "내 기록" }]) + rankCard(rs);
      var pMe = pgT("나", u ? esc(u.name || "") : "로그인 전") + top + inviteCard() +
        '<h3 class="bh">곁에 둔 덱·꾸미기</h3><div class="card">' + (owns.length ? owns.map(function (n) { return '<div class="row"><span>' + esc(n) + '</span><span class="ok">보유</span></div>'; }).join("") : '<p class="note" style="margin:0">아직 비어 있어. <a href="#deco">나만의 밤 꾸미러 가기</a></p>') + '</div>' +
        '<h3 class="bh">결제 내역</h3><div class="card">' + (orders.length ? orders.map(function (o) { var it = MT_CATALOG.get(o.itemId); return '<div class="row"><div>' + esc(it ? it.name : "이전 상품 (추가 뽑기)") + '<br><small>' + new Date(o.at).toLocaleString("ko-KR") + (o.stub ? " · 시험(이 기기)" : "") + '</small></div><div style="text-align:right"><b>' + MTPay.won(o.amount) + '</b><br><small>' + (st[o.status] || o.status) + '</small></div></div>'; }).join("") : '<p class="note" style="margin:0">결제 내역이 없어.</p>') + '</div>';
      var pMore = pgT("더 많은 밤") + rowList(SJ ? MORE_SJ : MORE);
      var adm = adminCard();
      /* 12-31 님 "마이 누르면 나가 제일 먼저", "기록 누르면 지나온 밤의 기록이 바로": 나를 맨 앞(첫 장), 기록 띠는 내 기록 화면으로 바로 */
      var book = eqHTML([["나", "#8e3f5c", pMe], ["달", "#a07a1e", pMoon], ["기록", "#2c6b8e", pLog, SJ ? SJREC : "/hanbam-tarot/calendar.html"], ["더보기", "#4a4a6a", pMore], ["관리", "#555", adm ? pgT("관리자") + adm : ""]], { skip4: true, key: "hbBookP" });
      return head("MY", "나의 밤") + (book || (adm + top + moonCard + inviteCard() + cgrid(MORE))) + adFree();
    },
    /* 12-31 님 "보유 덱·장착·테두리… 나의밤 맨 앞 네 개 메뉴를 요 카드 메뉴에": 아래 4번째 탭 '카드' = 장착·덱·테두리·카드 뒷면 + 78장 도감 */
    cards: function () {
      var pgT = function (t, sub) { return '<div class="pgh"><i>✦</i><b>' + t + '</b><i>✦</i></div>' + (sub ? '<p class="pgs">' + sub + '</p>' : ""); };
      var dex = cgrid([{ href: "/hanbam-tarot/cards.html", k: "cards", aria: "카드 78장 도감" }]);
      var book = eqHTML([["도감", "#7a5a1e", pgT("도감", "카드 78장") + dex]], { key: "hbBookC" });
      return head("CARDS", "나의 카드") + (book || dex);
    },
    tutorial: function () {
      return head("HOW TO", "카드와 처음 만나기", "처음이라면 이 순서로 천천히.") +
        '<ol class="steps"><li><div><b>마음속 물음 하나 떠올리기</b><br><small>오늘 밤, 사랑, 돈, 일, 곁의 사람들 중 마음 가는 하나를 골라.</small></div></li>' +
        '<li><div><b>달 시계 돌리기</b><br><small>천천히 돌려 보다가 끌리는 카드에서 멈춰.</small></div></li>' +
        '<li><div><b>끝까지 당겨서 만나기</b><br><small>아래로 끝까지 당겨야 뽑혀.</small></div></li>' +
        '<li><div><b>풀이를 읽고, 별 하나 건네기</b><br><small>친구 몫으로도 뽑아 SNS로 보낼 수 있어.</small></div></li></ol>' +
        '<a class="btn" href="/hanbam-tarot/" style="margin-top:16px">지금 한 장 만나기</a>';
    },
    notice: function () {
      return head("NOTICE", "달에서 온 소식") +
        '<details open><summary>한밤타로 새 주소 · 2026.12.24</summary><p>주소가 hanbam-tarot 으로 바뀌었어. 결제는 아직 테스트 모드라 실제로 청구되지 않아.</p></details>' +
        '<details><summary>황금 달밤 덱 추가 예정</summary><p>달 채우기의 덱·꾸미기에서 소장 덱으로 팔 예정이야. 가격은 정식 오픈 때 확정돼.</p></details>';
    },
    help: function () {
      return head("HELP", "무엇이든 물어봐", "자주 묻는 것부터 모아 뒀어.") +
        '<details><summary>무료로 몇 번 뽑을 수 있어?</summary><p>오늘의 한 장은 하루 ' + (CFG.freePerDay || 1) + '번 무료야. 한국 시간 자정에 다시 채워져. 친구 뽑아 주기는 하루 5번 무료야.</p></details>' +
        '<details><summary>달파편이 뭐야?</summary><p>리딩을 펼칠 때 쓰는 재화야. 1개 = 100원(부가세 포함). 한 장 타로 0.3개, 세 장 리딩 1개, 일곱 장 리딩 5개. 매일 0시에 무료 달파편 1개가 들어오고(한 장 타로 하루 세 번 · 잔돈 0.1개) 최대 5개까지 쌓여. 5일 지난 건 오래된 것부터 사라지고, 무료분도 어느 리딩에나 쓸 수 있어. 상점에서 덱·꾸미기를 살 때는 유료 달파편만 쓰고, 무료 달파편은 리딩 전용이야.</p></details>' +
        '<details><summary>달은 어떻게 자라?</summary><p>어느 리딩이든 펼칠 때 쓴 만큼 자라. 유료 7개면 2칸, 무료 7개면 1칸이고 소수 칸도 쌓여. 채우기(결제)만으로는 안 자라. 180칸이면 보름달이고, 그다음엔 색이 바뀐 달이 다시 차올라.</p></details>' +
        '<details><summary>친구 초대는 어떻게 해?</summary><p>마이나 이벤트에서 내 초대 링크를 보내. 친구가 그 링크로 가입하면 친구에게 보너스 달파편 10개, 그 친구가 카드를 처음 뽑으면 나에게 5개. 같은 친구는 한 번만이고, 내 계정끼리는 안 돼.</p></details>' +
        '<details><summary>산 아이템은 어디서 봐?</summary><p>마이의 소장한 덱·꾸미기에 있어. 같은 계정으로 로그인하면 다른 기기에서도 보여.</p></details>' +
        '<details><summary>환불은 어떻게 해?</summary><p>환불 기준은 <a href="/hanbam-tarot/terms.html#refund">이용약관 제3조</a>에 정리해 뒀어.</p></details>' +
        '<details><summary>기록이 사라졌어</summary><p>로그인 전 기록은 그 기기 브라우저에만 있어. 로그인하면 계정으로 옮겨져.</p></details>' +
        '<div class="card soft" style="margin-top:14px"><b>1:1 문의</b><p class="sub" style="margin:4px 0 0">문의 창구는 정식 오픈 때 열어.</p></div>';
    },
    settings: function () {
      var bgm = lsGet("mtBgm", "on") !== "off", deck = window.HB_DECKS ? HB_DECKS.current() : lsGet("mtDeck", "dalbit"), pack = lsGet("mtPack", "fancy");
      var u = MTAuth.user();
      function seg(key, val, opts) { return '<div class="seg" data-key="' + key + '">' + opts.map(function (o) { return '<button data-v="' + o[0] + '" class="' + (o[0] === val ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div>'; }
      return head("SETTINGS", "나만의 밤 맞추기") +
        '<div class="card"><div class="switch"><span>배경음</span>' + seg("mtBgm", bgm ? "on" : "off", [["on", "켜기"], ["off", "끄기"]]) + '</div>' +
        '<div class="switch"><span>덱</span>' + seg("mtDeck", deck, window.HB_DECKS ? HB_DECKS.list.map(function (d) { return [d.id, d.name]; }) : []) + '</div>' +
        '<div class="switch"><span>카드팩 연출</span>' + seg("mtPack", pack, [["classic", "클래식"], ["fancy", "화려"]]) + '</div></div>' +
        '<div class="card"><div class="row"><span>계정</span>' + (u ? '<button class="pill" data-act="logout">로그아웃</button>' : '<button class="pill on" data-act="login">로그인</button>') + '</div>' +
        '<div class="row"><span>로그인 방식</span><small>' + (MTAuth.isLive() ? "Firebase" : "시험 로그인") + '</small></div>' +
        '<div class="row"><span>결제 모드</span><small>' + (MTPay.isTest() ? "토스 테스트" : "실결제") + (MTPay.hasServer() ? " · 승인 서버 연결" : " · 승인 서버 없음") + '</small></div></div>' +
        (window.HBPush ? HBPush.card() : "") + /* 12-30 아침 7시 푸시 (push.js) — 벤치 8번 알림 칸을 이걸로 바꿈 */
        '<p class="note">앱처럼 쓰려면: 휴대폰 브라우저 메뉴에서 "홈 화면에 추가".</p>';
    },
    terms: function () {
      return head("POLICY", "서로의 약속") +
        cgrid([{ href: "/hanbam-tarot/terms.html", k: "tos", aria: "이용약관" }, { href: "/hanbam-tarot/privacy.html", k: "privacy", aria: "개인정보처리방침" }]) +
        '<div class="card soft" style="margin-top:12px"><b>결제·환불 정책 / 사업자 정보</b><p class="sub" style="margin:4px 0 0">통신판매업 신고 뒤 상호·대표자·사업자번호·통신판매업 번호와 환불 기준을 여기 적어야 해. 지금은 비어 있어.</p></div>';
    },
    menu: function () {
      var K = { reading: "draw", shop: "fill", my: "me" };
      return HERO + head("MORE", "더 많은 밤") + cgrid(MENU.filter(function (m) { return m && K[m[0]]; }).map(function (m) { return { href: m[0] === "moon" ? "/hanbam-tarot/moon-lake.html" : "#" + m[0], k: K[m[0]], aria: m[1] }; }).concat(MORE));
    }
  };

  var lastKey = null, lastHTML = "";
  /* 2026-12-27 버벅임: 로그인 확인이 끝나면 화면 전체를 통째로 다시 그려서, 그 순간 누른 카드가 안 눌리고 화면이 멈칫했음.
     → 바뀐 덩어리만 그 자리에서 바꿈 */
  /* 달 그림마다 새 이름표(id)가 붙어서 내용이 같아도 늘 달라 보였음 → 이름표를 빼고 비교 */
  function norm(h) { return h.replace(/ id="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "url()"); }
  function patch(el, html) {
    var t = document.createElement("template"); t.innerHTML = html;
    var nw = t.content.childNodes, old = el.childNodes;
    if (nw.length !== old.length) { el.innerHTML = html; return; }
    for (var i = nw.length - 1; i >= 0; i--) {
      var a = old[i], b = nw[i];
      if (a.nodeType !== b.nodeType || (a.nodeType === 1 ? norm(a.outerHTML) !== norm(b.outerHTML) : a.nodeValue !== b.nodeValue)) el.replaceChild(b, a);
    }
  }
  function render() {
    var k = (location.hash || "#shop").slice(1).split("?")[0];
    if (k === "dal") k = "shop";
    if (!pages[k]) k = "shop";
    document.body.dataset.pg = k; /* 12-28 깜박임 차단: 카드 뽑기 화면은 바닥부터 밤색 */
    /* 2026-12-26 깜박임 원인: 로그인 확인·달 동기화·로그인 상태 알림이 올 때마다 화면 전체를 투명→보이게 다시 그려서
       페이지가 열릴 때 2~3번 깜박이고 맨 위로 튀었음. 이제 화면(#이름)이 바뀔 때만 살짝 나타나고,
       같은 화면을 다시 그릴 땐 내용이 그대로면 손대지 않고, 바뀐 부분만 그 자리에서 바꿈(스크롤 유지). */
    var html = pages[k](), same = k === lastKey;
    if (same) {
      if (norm(html) !== norm(lastHTML)) { var y = scrollY; patch(view, html); lastHTML = html; scrollTo(0, y); }
      if (window.HNav) { HNav.mark(); HNav.dal(); }
      return;
    }
    lastKey = k; lastHTML = html;
    /* 2026-12-27 대표님 "전 화면 깜박임": 투명→보이게(흰 바탕에 하얗게 번짐)를 빼고, 내용은 바로 보이게 + 살짝 올라오기만 */
    view.style.transition = "none"; view.style.opacity = ""; view.style.transform = "translateY(4px)";
    view.innerHTML = html;
    requestAnimationFrame(function () { requestAnimationFrame(function () { view.style.transition = "transform .18s ease-out"; view.style.transform = "none"; }); });
    if (window.HNav) { HNav.mark(); HNav.dal(); }
    if (location.hash === "#deco") { var dc = $("#deco"); if (dc) dc.scrollIntoView(); }
    else if (k === "reading" && qJump) { qJump = false; var qe = $("#qc-" + qOpen); try { history.replaceState(null, "", location.pathname + "#reading"); } catch (_) {} if (qe) qe.scrollIntoView({ block: "center" }); else scrollTo(0, 0); }
    else scrollTo(0, 0);
  }
  function refresh() {
    return Promise.all([
      MTAuth.entitlements().then(function (e) { ent = e; }).catch(function () {}),
      MTAuth.cloudCount().then(function (n) { cloud = n; })
    ]).then(render);
  }

  /* 로그인 창 */
  var sheet = $("#loginSheet"), pendingBuy = null;
  function openLogin(after) {
    pendingBuy = after || null;
    var p = MTAuth.providers(), live = MTAuth.isLive(), h = "";
    h += '<button class="btn" data-login="google"' + (live && p.google ? "" : " disabled") + '>구글로 계속하기</button>';
    /* 01-01 님 "네이버 카톡 로그인도 추가": 키가 들어와 켜졌을 때만 버튼이 보임 */
    if (MTAuth.canKakao && MTAuth.canKakao()) h += '<button class="btn kakao" data-login="kakao">카카오로 계속하기</button>';
    if (MTAuth.canNaver && MTAuth.canNaver()) h += '<button class="btn naver" data-login="naver">네이버로 계속하기</button>';
    if (!live) h += '<button class="btn line" data-login="test">시험 로그인 (이 기기에만)</button>';
    $("#loginBtns").innerHTML = h;
    $("#loginNote").textContent = live ? "구글 계정으로 들어와. 기록과 산 덱·꾸미기가 계정에 저장돼." : "실제 로그인은 Firebase 설정 뒤 켜져. 지금은 시험 로그인으로 흐름만 볼 수 있어.";
    sheet.hidden = false;
  }
  function afterLogin() { sheet.hidden = true; toast("로그인됐어"); refresh().then(function () {
    if (!pendingBuy) return; var it = MT_CATALOG.get(pendingBuy); pendingBuy = null;
    if (it && it.dalPrice != null) buyClick(it.id);   /* 달파편 결제 아이템은 결제 화면 대신 확인 버튼으로 */
    else location.href = "checkout.html?item=" + encodeURIComponent(it ? it.id : "");
  }); }
  /* 달파편으로 얻는 꾸미기(테두리·카드 뒷면): 두 번 눌러 확인(1차 '달파편으로 얻기' → 2차 'N개 내고 얻기') → 달파편 차감 → 이용권 붙임.
     화면 결제(checkout)는 거치지 않고 달파편 지갑에서 바로 빠져. 로그인 전에는 이용권을 붙일 계정이 없어 먼저 로그인 받음 */
  function buyClick(id) {
    var it = MT_CATALOG.get(id); if (!it) return; if (it.soon) { toast(it.name + "은 곧 열려"); return; }
    if (it.dalPrice == null) { if (!MTAuth.user()) openLogin(id); else location.href = "checkout.html?item=" + encodeURIComponent(id); return; }
    if (owned(it)) { toast("이미 보유 중이야"); return; }
    if (!MTAuth.user()) { confirmDal = null; openLogin(id); return; }
    if (confirmDal !== id) {
      confirmDal = id;   /* 버튼 글자만 바꿔 자리(스크롤)를 지킴 */
      var prev = document.querySelector('.btn.buy[data-confirm="1"]'); if (prev && prev.dataset.buy !== id) { prev.removeAttribute("data-confirm"); prev.textContent = "유료 달파편으로 얻기"; }
      var btn = document.querySelector('.btn.buy[data-buy="' + id + '"]');
      if (btn) { btn.dataset.confirm = "1"; btn.textContent = "유료 " + dn(it.dalPrice) + "개 내고 얻기"; }
      return;
    }
    buyDalItem(it);
  }
  function buyDalItem(it) {
    confirmDal = null; var y = scrollY;
    if (!DS || !DS.spendItemAsync) { toast("지금은 얻을 수 없어. 잠시 뒤에 다시 해 줘"); return; }
    DS.spendItemAsync(it.dalPrice, it.id).then(function (res) {
      if (!res || !res.ok) {
        if (res && res.need) { toast("유료 달파편이 " + dn(res.need) + "개 더 필요해"); location.hash = "#dal"; render(); }
        else { toast("지금은 얻을 수 없어. 잠시 뒤에 다시 해 줘"); render(); }
        return;
      }
      return MTAuth.grantDalItem(it, "dal-" + it.id + "-" + res.ts).then(function () {
        dalToast(it.name + " · 유료 달파편 " + dn(res.n) + "개로 얻었어", 1);
        return refresh().then(function () { scrollTo(0, y); });
      }, function (e) { toast((e && e.message) || "지급에 실패했어"); refresh(); });
    });
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button,a"); if (!t) return;
    if (window.HBPush && HBPush.handle(t, toast, render)) return;
    if ((t.dataset.bk || t.dataset.bkd) && t.closest(".book")) { var bkE = t.closest(".book"), wd = matchMedia("(min-width:900px)").matches, cp = +bkE.dataset.p; bookGo(bkE, t.dataset.bk ? +t.dataset.bk : cp + (+t.dataset.bkd) * (wd ? 2 : 1), t.dataset.bk ? 0 : +t.dataset.bkd); return; }
    if (t.dataset.eq && window.HB_DECKS) { var nm = (HB_DECKS.by[t.dataset.eq] || {}).name; if (HB_DECKS.mode() === "pick") { HB_DECKS.choose(t.dataset.eq); render(); toast(nm + " 장착했어"); } else { var was = HB_DECKS.pool().indexOf(t.dataset.eq) >= 0; if (HB_DECKS.togglePool(t.dataset.eq)) { render(); toast(nm + (was ? " 뺐어" : " 넣었어")); } else toast("2개 이상은 켜 둬야 해"); } return; }
    if (t.dataset.eqm && window.HB_DECKS) { var wm = HB_DECKS.mode(); HB_DECKS.setMode(t.dataset.eqm); render(); toast(wm === t.dataset.eqm ? (HB_DECKS.by[HB_DECKS.current()] || {}).name + " 하나로 장착했어" : t.dataset.eqm === "random" ? "랜덤 · 불 켜진 덱 중 무작위" : "로테이션 · 불 켜진 덱 차례대로"); return; }
    if (t.dataset.close != null || e.target === sheet) { sheet.hidden = true; return; }
    if (t.dataset.kind) { shopKind = t.dataset.kind; render(); return; }
    if (t.dataset.buy) { buyClick(t.dataset.buy); return; }
    if (t.dataset.act === "login") { openLogin(); return; }
    if (t.dataset.adm && DS && DS.admin) {
      var a = t.dataset.adm, v = t.dataset.v;
      if (a === "fill") DS.admin.fill();
      else if (a === "cells") DS.admin.setCells(v);
      else if (a === "cycle") DS.admin.setCycle(v);
      else if (a === "seen") DS.admin.seenNow();
      toast("관리자: 바꿨어"); render(); return;
    }
    if (t.dataset.act === "invcopy") {
      var lk = t.dataset.link, sh = { title: "한밤타로", text: "한밤타로에서 오늘의 카드 뽑아 봐. 이 링크로 가입하면 달파편 10개를 받아.", url: lk };
      if (window.HBShare) window.HBShare({ title: sh.title, text: sh.text, url: lk, button: "한밤타로 가기" });
      else if (navigator.share) navigator.share(sh).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(lk).then(function () { toast("링크를 복사했어"); }, function () { toast("링크를 길게 눌러 복사해 줘"); });
      return;
    }
    if (t.dataset.qcat) { qCat = t.dataset.qcat; render(); return; }
    if (t.dataset.qo) { qOpen = qOpen === t.dataset.qo ? "" : t.dataset.qo; render(); return; }
    if (t.dataset.qx) { qOpen = ""; render(); return; }
    if (t.dataset.qgo) {
      var qq = qById(t.dataset.qgo); if (!qq || !DS) return;
      if (!DS.canPay("light")) { toast("달빛이 모자라요"); location.hash = "#dal"; return; }
      if (t.disabled) return; t.disabled = true;
      try { sessionStorage.setItem("mt.sit", ""); } catch (_) {}
      DS.spendAsync("light").then(function (r) {
        t.disabled = false;
        if (!r || !r.ok) { toast(r && r.error && !r.need ? "지금은 펼칠 수 없어. 잠시 뒤에 다시 해 줘" : "달빛이 모자라요"); if (r && r.need) location.hash = "#dal"; render(); return; }
        var qc0 = qcatOf(qq[1]); r.qid = qq[0]; r.q = qq[2]; r.cat = qc0[1]; r.qc = qc0[2];
        try { sessionStorage.setItem("mt.reading", JSON.stringify(r)); } catch (_) {}
        location.href = "/hanbam-tarot/?reading=" + encodeURIComponent(r.type);
      });
      return;
    }
    if (t.dataset.read) {
      if (!DS) return;
      if (t.disabled) return; t.disabled = true;
      try { sessionStorage.setItem("mt.sit", t.dataset.sit || ""); } catch (_) {}
      DS.spendAsync(t.dataset.read).then(function (r) {
        t.disabled = false;
        if (!r || !r.ok) { toast(r && r.error && !r.need ? "지금은 펼칠 수 없어. 잠시 뒤에 다시 해 줘" : "달빛이 모자라요"); if (r && r.need) location.hash = "#dal"; render(); return; }
        try { sessionStorage.setItem("mt.reading", JSON.stringify(r)); } catch (_) {}
        location.href = "/hanbam-tarot/?reading=" + encodeURIComponent(r.type);
      });
      return;
    }
    if (t.dataset.act === "logout") { MTAuth.signOut().then(function () { ent = { credits: 0, decks: [], frames: [], backs: [] }; toast("로그아웃했어"); render(); }); return; }
    if (t.dataset.login === "google") { MTAuth.signInGoogle().then(afterLogin).catch(function (er) { toast(er.message || "로그인 실패"); }); return; }
    if (t.dataset.login === "kakao") { MTAuth.signInKakao().then(afterLogin).catch(function (er) { toast(er.message || "로그인 실패"); }); return; }
    if (t.dataset.login === "naver") { MTAuth.signInNaver().catch(function (er) { toast(er.message || "로그인 실패"); }); return; }
    if (t.dataset.login === "test") { MTAuth.signInTest().then(afterLogin); return; }
    var seg = t.closest(".seg"); if (seg && t.dataset.v) { if (seg.dataset.key === "mtDeck" && window.HB_DECKS) HB_DECKS.choose(t.dataset.v); else lsSet(seg.dataset.key, t.dataset.v); render(); toast("저장했어"); }
  });
  sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.hidden = true; });
  if (!MTPay.isTest()) $("#testBar").hidden = true;
  addEventListener("hashchange", render);
  MTAuth.onChange(function () { refresh(); });
  addEventListener("mt:dal-sync", function () { render(); });
  addEventListener("mt:admin", function (e) { render(); if (e.detail) toast("관리자 모드 켜짐 · 마이 > 관리"); });
  window.__hbAttToast = true;
  addEventListener("mt:att-bonus", function (e) { dalToast(((window.HBAtt && HBAtt.STREAK.DAYS) || 7) + "일 연속 출석 선물로 보너스 달파편 " + ((e.detail && e.detail.got) || 1) + "개가 들어왔어", 1); render(); });
  addEventListener("mt:invite-bonus", function (e) { dalToast("초대 선물로 달 " + ((e.detail && e.detail.got) || 10) + "개가 들어왔어", 1); render(); });
  /* 2026-12-27 깜박임: 로그인 모듈(파이어베이스)을 기다리는 동안 빈 흰 화면이 보였다가 카드가 확 나타났음.
     이제 기기에 있는 정보로 바로 그리고, 로그인 확인이 끝나면 바뀐 부분만 그 자리에서 바꿈 */
  try { render(); } catch (e) { lastKey = null; }
  MTAuth.ready.then(refresh, function () { toast("로그인 모듈을 못 불러왔어"); render(); });
  if (/[?&]login=1/.test(location.search)) MTAuth.ready.then(function () { if (!MTAuth.user()) openLogin(); });

  /* 12-28 대표님 "하단 해시태그로 한 장·세 장·일곱 장 바로 가게": menu.html?go=light|basic|deep (&sit=…)
     12-29 대표님 "태그 누르면 그 메뉴로 가기만 하지 실행시키지 말란 얘기야": 카드 뽑기 화면으로만 가서
     그 타일을 화면 가운데로 옮기고 잠깐 빛나게만 함. 뽑기는 시작하지 않음 */
  (function () {
    var m = location.search.match(/[?&]go=(light|basic|deep)(?:&|$)/);
    if (!m) return;
    var sm = location.search.match(/[?&]sit=(love|money|work|relation)(?:&|$)/);
    var type = m[1], sit = sm ? sm[1] : "", tries = 0;
    var sel = '.ct[data-read="' + type + '"]' + (sit ? '[data-sit="' + sit + '"]' : ":not([data-sit])");
    try { history.replaceState(null, "", location.pathname + "#reading"); } catch (_) {}
    if (location.hash !== "#reading") location.hash = "#reading"; else render();
    if (!document.getElementById("goHlCss")) { var st = document.createElement("style"); st.id = "goHlCss";
      st.textContent = "@keyframes goHl{0%,100%{box-shadow:0 0 0 0 rgba(243,220,154,0)}35%{box-shadow:0 0 0 4px rgba(243,220,154,.95),0 0 26px 6px rgba(243,220,154,.55)}}.ct.go-hl{animation:goHl 1.1s ease-in-out 3;position:relative;z-index:2}";
      document.head.appendChild(st); }
    (function attempt() {
      var b = view.querySelector(sel);
      if (b) { try { b.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) { b.scrollIntoView(); } b.classList.add("go-hl"); setTimeout(function () { b.classList.remove("go-hl"); }, 3500); return; }
      if (++tries < 30) setTimeout(attempt, 120);
    })();
  })();

  /* 앱처럼: 홈 화면 추가 + 기본 캐시 (/hanbam-tarot/ 안에서만) */
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(function () {}); });
})();
