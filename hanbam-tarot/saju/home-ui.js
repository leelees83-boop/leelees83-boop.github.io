/* home-ui.js — 한밤사주 홈 화면 연결 (2026-12-30 님 작업지시서 17 "한밤사주 계산 엔진 연결").
   엔진(js/ 5개)은 고치지 않고 불러다 쓰기만 해. 계산은 전부 이 기기 안에서, 바깥으로 보내는 코드 0건.
   저장은 '이 기기에 저장'을 눌렀을 때만 saveRecord(). 궁합 상대 정보는 저장하지 않아. */
import { compute } from './js/saju-engine.js';
import { menu, saveRecord, reopenRecord, removeRecord, DISCLAIMERS } from './js/saju-menus.js';
import { MORE, MORE_NAME, PURPOSES, DREAMS } from './js/saju-more.js'; // 12-31 준비 중이던 7개 메뉴 엔진
import { PRODUCTS, priceOf } from './js/saju-products.js';
import { DETAIL, DETAIL_NAME } from './js/saju-detail.js?v=2'; // 01-01 님 "상세 풀이 엔진 전부"
import { cardOfPillar } from './js/saju-60gapja.js'; // 12-31 결과 보내기 미리보기 = 님 60갑자 카드 // 12-31 님 "다른 데서 잠그는 건 우리도 값 매겨 잠궈"

const READY = ['chart', 'luck', 'today', 'compat', 'luckyNumber', 'archive', 'newyear', ...Object.keys(MORE), ...Object.keys(DETAIL)];
const NAME = { chart: '내 사주 · 만세력', luck: '대운·세운', today: '오늘의 사주', compat: '궁합', luckyNumber: '행운의 번호', archive: '내 사주 기록', newyear: '2027 신년운세', ...MORE_NAME, ...DETAIL_NAME };
/* 01-01 상세 풀이 = 다른 화면(#sjDetail)에서 로딩 연출 뒤 펼침. 기본 결과 아래 '상세 풀이' 버튼이 여기로 이어짐 */
const DEEP = ['chart_deep', 'compat_deep', 'luck_deep', 'day_deep', 'month_deep', 'year_deep', 'tojeong', 'move', 'goodday'];
let lastOther = null, lastMode = 'romance'; // 궁합 상대: 이 화면 메모리에만, 저장 안 함
const EL = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
const DB_BADGE = { midnight: '자정 경계', jasi: '자시 경계(23시)', splitJasi: '야자시·조자시 분리' };

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = (n) => String(n).padStart(2, '0');

const form = $('#sjForm'), out = $('#sjOut'), err = $('#sjErr');
if (!form || !out) throw new Error('사주 홈 자리 없음');

let me = null, meInput = null, pending = null, last = null;

/* ── 입력칸 채우기 ── */
function fill(sel, from, to, fmt, val) {
  const s = form.elements[sel]; if (!s || !s.options || s.options.length) return; // 2026-12-30 팔괘 입력: 숫자 칸(input)이면 채울 것 없음
  for (let i = from; i <= to; i++) s.add(new Option(fmt(i), i, false, i === val));
}
function fillPair(f) {
  fill(f.y, 1900, 2030, (i) => i + '년', 1990);
  fill(f.mo, 1, 12, (i) => i + '월', 1);
  fill(f.d, 1, 31, (i) => i + '일', 1);
  fill(f.h, 0, 23, (i) => pad(i) + '시', 12);
  fill(f.mi, 0, 59, (i) => pad(i) + '분', 0);
}
fillPair({ y: 'y', mo: 'mo', d: 'd', h: 'h', mi: 'mi' });

function syncForm(f, p) {
  const lunar = f.elements[p + 'cal'].value === 'lunar';
  const leap = f.querySelector('[data-leap="' + p + '"]'); if (leap) leap.hidden = !lunar;
  if (!lunar && f.elements[p + 'leap']) f.elements[p + 'leap'].checked = false;
  const tu = f.elements[p + 'tu'].checked;
  f.elements[p + 'h'].disabled = tu; f.elements[p + 'mi'].disabled = tu;
}
function syncBadge() {
  const b = $('#sjDb'); if (b) b.textContent = DB_BADGE[form.elements.db.value] || '';
}
form.addEventListener('change', () => { syncForm(form, ''); syncBadge(); });
syncForm(form, ''); syncBadge();

function readInput(f, p, withPlace) {
  const v = (n) => f.elements[p + n];
  const input = {
    calendar: v('cal').value === 'lunar' ? 'lunar' : 'solar',
    year: +v('y').value, month: +v('mo').value, day: +v('d').value,
  };
  if (input.calendar === 'lunar' && v('leap') && v('leap').checked) input.isLeapMonth = true;
  if (v('tu').checked) input.timeUnknown = true; else { input.hour = +v('h').value; input.minute = +v('mi').value; }
  const g = v('g') && [...f.querySelectorAll('[name="' + p + 'g"]')].find((r) => r.checked);
  if (g) input.gender = g.value;
  if (withPlace) { input.regionLongitude = +f.elements.place.value; input.dayBoundary = f.elements.db.value; }
  return input;
}
function writeInput(i) {
  const e = form.elements;
  [...form.querySelectorAll('[name="cal"]')].forEach((r) => (r.checked = r.value === (i.calendar || 'solar')));
  e.leap.checked = !!i.isLeapMonth;
  e.y.value = i.year; e.mo.value = i.month; e.d.value = i.day;
  e.tu.checked = !!i.timeUnknown;
  if (!i.timeUnknown) { e.h.value = i.hour; e.mi.value = i.minute || 0; }
  [...form.querySelectorAll('[name="g"]')].forEach((r) => (r.checked = r.value === i.gender));
  if (i.regionLongitude != null && [...e.place.options].some((o) => +o.value === i.regionLongitude)) e.place.value = String(i.regionLongitude);
  if (i.dayBoundary) e.db.value = i.dayBoundary;
  syncForm(form, ''); syncBadge();
  form.dispatchEvent(new Event('input', { bubbles: true })); // 팔괘 다이얼도 따라 바뀜
}

/* ── 히어로 네 기둥 미리보기 ── */
function mini(o) {
  const box = $('.sh-mini'); if (!box) return;
  const P = o ? o.pillars : null;
  const cells = [['hour', '시'], ['day', '일'], ['month', '월'], ['year', '연']];
  box.innerHTML = cells.map(([k, l]) => {
    const p = P && P[k];
    const c = (ch, el) => '<i' + (el ? ' class="e-' + EL[el] + '"' : '') + '>' + (ch || (P ? '·' : '?')) + '</i>';
    return '<span' + (k === 'day' ? ' class="me"' : '') + '>' + c(p && p.stem, p && p.element.stem) + c(p && p.branch, p && p.element.branch) + '<small>' + l + '</small></span>';
  }).join('');
  box.classList.toggle('on', !!o);
}

/* ── 결과 그리기 ── */
const SUF = { year: '년', month: '월', day: '일', hour: '시' };
function pillarsBlock(b) {
  const line = b.items.slice().reverse().map((p) => esc(p.kor) + SUF[p.position]).join(' · ');
  return '<p class="sj-pline">' + line + '</p><div class="sj-pil" style="--n:' + b.items.length + '">' + b.items.map((p) =>
    '<div class="sj-p' + (p.position === 'day' ? ' me' : '') + '"><small>' + esc(p.label) + '</small>' +
    '<em>' + esc(p.tenGodStem) + '</em><b class="e-' + EL[p.element.stem] + '">' + esc(p.stem) + '<i>' + esc(p.hanja[0]) + '</i></b>' +
    '<b class="e-' + EL[p.element.branch] + '">' + esc(p.branch) + '<i>' + esc(p.hanja[1]) + '</i></b><em>' + esc(p.tenGodBranch) + '</em>' +
    '<span>' + esc(p.twelveStage) + '</span><span class="hs">' + p.hiddenStems.map((h) => esc(h.stem)).join(' ') + '</span></div>').join('') + '</div>' +
    (b.note ? '<p class="sj-note">' + esc(b.note) + '</p>' : '');
}
function barsBlock(b) {
  const max = Math.max(1, ...b.items.map((x) => (x.count != null ? x.count : x.score || 0)));
  return '<ul class="sj-bars">' + b.items.map((x) => {
    const val = x.count != null ? x.count : x.score;
    const w = x.count != null ? (x.count / max) * 100 : x.score;
    return '<li class="' + (EL[x.label] ? 'e-' + EL[x.label] : 'e-gold') + '"><span>' + esc(x.label) + (x.hanja ? '<i>' + esc(x.hanja) + '</i>' : '') + '</span>' +
      '<s><u style="width:' + Math.max(4, Math.min(100, w)).toFixed(1) + '%"></u></s><b>' + esc(val) + (x.count != null ? '' : '점') + '</b></li>';
  }).join('') + '</ul>';
}
function timelineBlock(b) {
  return '<ol class="sj-tl">' + b.items.map((x) =>
    '<li' + (x.highlight ? ' class="on"' : '') + '><small>' + esc(x.label) + '</small><b>' + esc(x.text) + '</b>' +
    (x.sub ? '<span>' + esc(x.sub) + '</span>' : '') + (x.note ? '<p>' + esc(x.note) + '</p>' : '') + '</li>').join('') + '</ol>';
}
function listBlock(b, id) {
  return '<ul class="sj-list">' + b.items.map((x) =>
    '<li><small>' + esc(x.label) + '</small><span>' + esc(x.text) + '</span>' +
    (id === 'archive' && x.id ? '<p class="sj-act"><button type="button" data-open="' + esc(x.id) + '">다시 열기</button><button type="button" class="ghost" data-del="' + esc(x.id) + '">지우기</button></p>' : '') +
    '</li>').join('') + '</ul>';
}
function cardsBlock(b) {
  return '<ul class="sj-gz">' + b.items.map((x) =>
    '<li><img src="/hanbam-tarot/assets/saju/cards/' + pad(x.no) + '.webp" width="480" height="720" alt="' + esc(x.label) + '" decoding="async"><b>' + esc(x.label) + '</b><span>' + esc(x.text) + '</span></li>').join('') + '</ul>';
}
function block(b, id) {
  const h = b.title ? '<h3>' + esc(b.title) + '</h3>' : '';
  if (b.type === 'cards') return '<section class="sj-b">' + h + cardsBlock(b) + '</section>';
  if (b.type === 'pillars') return '<section class="sj-b">' + h + pillarsBlock(b) + '</section>';
  if (b.type === 'bars') return '<section class="sj-b">' + h + barsBlock(b) + '</section>';
  if (b.type === 'timeline') return '<section class="sj-b">' + h + timelineBlock(b) + '</section>';
  if (b.type === 'list') return '<section class="sj-b">' + h + listBlock(b, id) + '</section>';
  return '<section class="sj-b">' + h + (b.lines || []).map((l) => '<p>' + esc(l) + '</p>').join('') + '</section>';
}

/* 01-01 님 "사주 쪽 마이의 기록은 사주 기록으로": 본 풀이를 이 기기(localStorage 'sj.log.v1')에 쌓아 둠 → saju/records.html 에서 보고 다시 열기. 서버로 안 보냄 */
const LOG = 'sj.log.v1';
function logAll() { try { return JSON.parse(localStorage.getItem(LOG) || '[]') || []; } catch (_) { return []; } }
function logPut(id, r, extra) {
  if (!me || !meInput || id === 'archive' || !r || !r.summary3) return;
  try {
    const day = todayStr(0), title = (extra && extra.title) || NAME[id] || (MORE_NAME && MORE_NAME[id]) || '사주';
    let no = 0; try { const p = me.pillars.day; const c = cardOfPillar(p.kor || p.stem + p.branch); no = c && c.no; } catch (_) {}
    const e = { k: Date.now().toString(36), t: Date.now(), day, id, title, d: DEEP.includes(id) ? 1 : 0, line: String(r.summary3[0] || '').slice(0, 90), dp: me.pillars.day.kor, no, in: meInput, opt: lastOpt || {} };
    const a = logAll().filter((x) => !(x.day === day && x.id === id && x.title === title));
    a.unshift(e); localStorage.setItem(LOG, JSON.stringify(a.slice(0, 80)));
  } catch (_) {}
}
let lastOpt = null;
function deepBtn(id, opt) {
  opt = opt || lastOpt || {};
  let to = null, o = {};
  if (id === 'chart') to = 'chart_deep';
  else if (id === 'luck') to = 'luck_deep';
  else if (id === 'compat') { to = 'compat_deep'; o.mode = lastMode; }
  else if (id === 'newyear') { to = 'year_deep'; o.year = 2027; }
  else if (id === 'today') { to = 'day_deep'; o.date = opt.date || todayStr(opt.add || 0); }
  if (!to) return '';
  const n = priceOf(to), nm = to === 'day_deep' ? (opt.add ? '내일' : opt.date ? '그날' : '오늘') + ' 상세 풀이' : to === 'year_deep' ? '2027 상세 풀이' : '상세 풀이';
  return '<button type="button" class="sj-deep" data-m="' + to + '"' + (o.date ? ' data-date="' + o.date + '"' : '') + (o.year ? ' data-year="' + o.year + '"' : '') + (o.mode ? ' data-mode="' + o.mode + '"' : '') + '>✦ ' + nm + ' 펼치기' + (n ? ' <small>달 ' + n + '개</small>' : '') + '</button>';
}
function render(id, r, extra) {
  if (DEEP.includes(id)) return renderDetail(id, r, extra);
  toOut();
  last = id; logPut(id, r, extra);
  const next = r.next && READY.includes(r.next.menu) && r.next.menu !== id ? '<button type="button" class="sj-next" data-go="' + r.next.menu + '">' + esc(r.next.label) + ' →</button>' : '';
  const tools = me && id !== 'archive' && id !== 'dream' ? '<p class="sj-tools"><button type="button" data-save>이 기기에 저장</button><button type="button" class="ghost" data-edit>다시 입력</button></p>' : '';
  out.innerHTML =
    '<div class="sj-head"><p class="sj-kick">한밤사주</p><h2>' + esc(extra && extra.title || NAME[id] || '') + '</h2>' +
    '<p class="sj-badges">' + r.badges.map((b) => '<span' + (/주간은 전통/.test(b) ? ' class="warn"' : '') + '>' + esc(b) + '</span>').join('') + '</p></div>' +
    '<p class="adz adz-sm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 15l1.6-6 1.6 6M7.5 13.2h2.2M13 9v6h1.4a3 3 0 0 0 0-6z"/><path d="M3.5 20.5 20.5 3.5"/></svg><b>광고 0</b><span>이 결과 앞뒤로 광고 없어</span></p>' + (extra && extra.pre || '') +
    '<ol class="sj-sum">' + r.summary3.map((s, i) => '<li><i>' + (i + 1) + '</i>' + esc(s) + '</li>').join('') + '</ol>' +
    r.blocks.map((b) => block(b, id)).join('') + deepBtn(id) + next + tools + shareRow(id, r, extra) +
    '<div class="sj-disc"><p class="sj-local">기기 안에서만 계산해요 · 서버로 보내지 않아요</p>' + (r.disclaimers || DISCLAIMERS).map((d) => '<p>' + esc(d) + '</p>').join('') + '</div>';
  out.hidden = false;
  show();
}
let quiet = false; // 팔괘 연출 중엔 결과 칸으로 끌어내리지 않음
function show() {
  if (quiet) { quiet = false; return; }
  requestAnimationFrame(() => { try { out.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) { out.scrollIntoView(); } });
}
/* ── 01-01 상세 풀이 화면 ── */
let dEl = null, dOpen = false, dTimer = 0;
function dBuild() {
  if (dEl) return dEl;
  dEl = document.createElement('div');
  dEl.id = 'sjDetail'; dEl.className = 'sjd'; dEl.hidden = true;
  dEl.setAttribute('role', 'dialog'); dEl.setAttribute('aria-modal', 'true');
  dEl.innerHTML = '<header class="sjd-h"><button type="button" class="sjd-x" aria-label="상세 풀이 닫기">‹</button><b></b><span></span></header>' +
    '<div class="sjd-sc"><div class="sjd-load" aria-live="polite"><div class="sjd-card"><i><img alt="" width="480" height="720" decoding="async"></i></div><p></p><span class="sjd-dots" aria-hidden="true"><u></u><u></u><u></u></span></div><div class="sjd-body sj-out" hidden></div></div>';
  document.body.appendChild(dEl);
  dEl.querySelector('.sjd-x').addEventListener('click', dBack);
  dEl.addEventListener('click', (ev) => { if (ev.target.closest('[data-dclose]')) dBack(); });
  return dEl;
}
function dBack() { if (history.state && history.state.sjd) history.back(); else dClose(); }
function dClose() {
  if (!dEl || !dOpen) return;
  clearTimeout(dTimer); dOpen = false; dEl.hidden = true; document.documentElement.classList.remove('sjd-on');
}
window.addEventListener('popstate', () => { if (dOpen && !(history.state && history.state.sjd)) dClose(); });
function toOut() { if (dOpen) { if (history.state && history.state.sjd) { try { history.replaceState(null, '', location.pathname + location.search + '#me'); } catch (_) {} } dClose(); } }
function renderDetail(id, r, extra) {
  last = id; logPut(id, r, extra);
  const el = dBuild(), title = (extra && extra.title) || NAME[id] || '상세 풀이';
  const cb = r.blocks.find((b) => b.type === 'cards' && b.items && b.items[0]);
  let no = cb ? cb.items[0].no : 0;
  if (!no) { try { no = cardOfPillar(me.pillars.day.kor).no; } catch (_) { no = 1; } }
  el.querySelector('.sjd-h b').textContent = title;
  el.setAttribute('aria-label', title);
  const load = el.querySelector('.sjd-load'), body = el.querySelector('.sjd-body'), img = load.querySelector('img'), sc = el.querySelector('.sjd-sc');
  load.querySelector('p').textContent = title + ' 펼치는 중';
  const next = r.next && READY.includes(r.next.menu) && r.next.menu !== id ? '<button type="button" class="sj-next" data-go="' + r.next.menu + '">' + esc(r.next.label) + ' →</button>' : '';
  const parts = [
    '<div class="sj-head"><p class="sj-kick">한밤사주 · 상세 풀이</p><h2>' + esc(title) + '</h2><p class="sj-badges">' + r.badges.map((b) => '<span' + (/주간은 전통/.test(b) ? ' class="warn"' : '') + '>' + esc(b) + '</span>').join('') + '</p></div>',
    '<p class="adz adz-sm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 15l1.6-6 1.6 6M7.5 13.2h2.2M13 9v6h1.4a3 3 0 0 0 0-6z"/><path d="M3.5 20.5 20.5 3.5"/></svg><b>광고 0</b><span>이 풀이 앞뒤로 광고 없어 · 내 사주 기록에 남았어</span></p>',
    '<ol class="sj-sum">' + r.summary3.map((s2, i) => '<li><i>' + (i + 1) + '</i>' + esc(s2) + '</li>').join('') + '</ol>',
    ...r.blocks.map((b) => block(b, id)),
    next + shareRow(id, r, extra),
    '<div class="sj-disc"><p class="sj-local">기기 안에서만 계산해요 · 서버로 보내지 않아요</p>' + (r.disclaimers || DISCLAIMERS).map((d) => '<p>' + esc(d) + '</p>').join('') + '</div>',
    '<p class="sjd-end"><button type="button" data-dclose>풀이 닫기</button></p>',
  ];
  body.innerHTML = parts.map((h, i) => h.replace(/^<(\w+)/, '<$1 style="--i:' + Math.min(i, 14) + '"')).join('');
  body.hidden = true; load.hidden = false; sc.scrollTop = 0;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = reduce ? 250 : 1150;
  const flip = load.querySelector('.sjd-card i');
  const go = () => {
    flip.style.animation = 'none'; void flip.offsetWidth; flip.style.animation = '';
    if (!dOpen) { dOpen = true; el.hidden = false; document.documentElement.classList.add('sjd-on'); try { if (!(history.state && history.state.sjd)) history.pushState({ sjd: 1 }, '', location.pathname + location.search + '#detail'); } catch (_) {} }
    el.querySelector('.sjd-x').focus({ preventScroll: true });
    clearTimeout(dTimer);
    dTimer = setTimeout(() => { load.hidden = true; body.hidden = false; sc.scrollTop = 0; }, wait);
  };
  const src = '/hanbam-tarot/assets/saju/cards/' + pad(no) + '.webp';
  if (img.getAttribute('src') === src) go();
  else { img.src = src; (img.decode ? img.decode() : Promise.resolve()).then(go, go); }
}
function fail(e, where) {
  const m = e && e.message ? e.message : '계산하지 못했어요. 입력을 다시 확인해 주세요.';
  (where || err).textContent = m;
}

/* ── 메뉴 열기 ── */
function todayStr(add) {
  const d = new Date(); d.setDate(d.getDate() + (add || 0));
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function open(id, opt) {
  opt = opt || {}; lastOpt = opt;
  if (id === 'archive') { try { render('archive', menu('archive', {})); } catch (e) { fail(e); } return; }
  if (id === 'dream') return dreamForm(opt.q || '');
  if (!me) { pending = { id, opt }; err.textContent = '먼저 생년월일을 넣고 내 사주 펼치기를 눌러 줘.'; form.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (needLogin(id, opt) && !signedIn()) return loginPanel(id, opt);
  if ((id === 'compat' || id === 'luck') && !entOk(id, opt)) return lockPanel(id, opt);
  if (id === 'luck_deep' && !entOk('luck', opt)) return lockPanel('luck', opt);
  if (id === 'compat_deep') {
    const md = opt.mode || lastMode;
    if (!lastOther || !entOk('compat', { mode: md })) return open('compat', { mode: md });
    try { render('compat_deep', DETAIL.compat_deep({ me, other: lastOther, mode: md }), { title: { romance: '연인', friend: '친구', work: '동료' }[md] + ' 궁합 상세 풀이' }); } catch (e) { fail(e); }
    return;
  }
  if (DETAIL[id]) { try { render(id, DETAIL[id]({ me })); } catch (e) { fail(e); } return; }
  try {
    if (id === 'compat') return compatForm(opt.mode || 'romance');
    if (id === 'today' && opt.pick) return pickForm();
    if (id === 'goodday' && !opt.purpose) return goodForm();
    if (MORE[id]) { if (!entOk(id, opt)) return lockPanel(id, opt); render(id, MORE[id]({ me, date: opt.date, purpose: opt.purpose, year: opt.year })); return; }
    const ctx = { me };
    if (id === 'today' && opt.add) ctx.date = todayStr(opt.add);
    if (id === 'today' && opt.date) ctx.date = opt.date;
    const r = menu(id, ctx);
    render(id, r, id === 'today' && (opt.add || opt.date) ? { title: opt.add ? '내일의 사주' : opt.date + ' 그날의 사주' } : null);
  } catch (e) { fail(e); form.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}

/* ── 12-31 님 "3단으로": ① 로그인 없이(기본) ② 로그인하면 ③ 달파편(심화). ②에 둔 것 ── */
const LOGIN_IDS = ['newyear', 'month_deep']; // 01-01 정통 사주 상세는 원래 무료 칸 자리라 로그인 없이 // 궁합·대운세운은 12-31 달파편으로 옮김
function needLogin(id, opt) { return LOGIN_IDS.includes(id) || priceOf(id) > 0 || (id === 'today' && !!(opt.add || opt.pick || opt.date)); }
function signedIn() { try { return !!(window.MTAuth && MTAuth.user()); } catch (_) { return false; } }
let loginWait = null;
function loginPanel(id, opt, note) {
  toOut();
  last = id; loginWait = { id, opt };
  const name = (PRODUCTS[id] && PRODUCTS[id].name) || NAME[id] || (id === 'today' ? (opt.add ? '내일의 운세' : '날짜 골라 보기') : '');
  const live = !!(window.MTAuth && MTAuth.isLive && MTAuth.isLive());
  out.innerHTML = '<div class="sj-head"><p class="sj-kick">한밤사주</p><h2>' + esc(name) + '</h2><p class="sj-badges"><span>로그인하면 열려</span></p></div>' +
    '<div class="sj-lock"><p class="sj-lock-n">로그인하고 <b>무료로</b> 펼쳐 봐</p><p class="sj-lock-s">오늘의 운세·만세력·오행·꿈 풀이는 로그인 없이도 볼 수 있어</p>' +
    (note ? '<p class="sj-lock-e">' + esc(note) + '</p>' : '') +
    (live ? '<button type="button" class="sj-unlock" data-sjlogin="google">구글로 로그인</button>' : '<button type="button" class="sj-unlock" data-sjlogin="test">시험 로그인 (이 기기에만)</button>') +
    '<p class="sj-lock-f">로그인하면 내 기록과 달이 계정에 남아</p></div>';
  out.hidden = false; show();
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-sjlogin]'); if (!b || !window.MTAuth) return;
  const w = loginWait; b.disabled = true; b.textContent = '로그인하는 중…';
  const p = b.dataset.sjlogin === 'google' ? MTAuth.signInGoogle() : MTAuth.signInTest();
  Promise.resolve(p).then(() => { if (w && signedIn()) open(w.id, w.opt); }, (e) => { if (w) loginPanel(w.id, w.opt, (e && e.message) || '로그인하지 못했어'); });
});
function hookAuth() { if (window.MTAuth && MTAuth.onChange) MTAuth.onChange(() => { const w = loginWait; if (w && signedIn() && last === w.id) { loginWait = null; open(w.id, w.opt); } }); else setTimeout(hookAuth, 400); }
hookAuth();

/* ── 12-31 님 "사주 결과 보내기 버튼, 나에게든 친구한테든": 결과마다 두 버튼. 링크는 내 일주 카드 미리보기 쪽(saju/c/NN.html)만, 생년월일·시간은 안 실음 ── */
function shareRow(id, r, extra) {
  if (!me || id === 'archive') return '';
  let no = 0; try { const p = me.pillars.day; const c = cardOfPillar(p.kor || p.stem + p.branch); no = c && c.no; } catch (_) {}
  if (!no) return '';
  const name = (extra && extra.title) || NAME[id] || '사주';
  const one = String((r.summary3 && r.summary3[0]) || '').slice(0, 70);
  return '<p class="sj-share"><button type="button" class="sf-share" data-no="' + no + '" data-k="res" data-msg="' + esc(name + ' · ' + one) + '">친구에게 보내기</button><button type="button" class="sf-share ghost" data-no="' + no + '" data-k="res" data-self="1" data-msg="' + esc(name + ' · ' + one) + '">나에게 보내기</button></p>';
}

/* ── 12-31 유료 풀이 잠금: 달파편(유료)으로 한 번 열면 같은 사람·같은 범위는 이 기기에서 다시 안 받음 ── */
const ENT = 'sj.ent.v1';
function scopeOf(id, opt) {
  const d = new Date(), Y = d.getFullYear();
  if (id === 'day_deep') return opt.date || todayStr(0);
  if (id === 'year_deep') return String(opt.year || Y);
  if (id === 'tojeong') return String(opt.year || (d.getMonth() >= 10 ? Y + 1 : Y));
  if (id === 'goodday') return todayStr(0) + ':' + (opt.purpose || '');
  if (id === 'luck') return 'all';
  if (id === 'compat') return todayStr(0) + ':' + (opt.mode || 'romance');
  return todayStr(0);
}
function whoKey() { const i = meInput || {}; return [i.y, i.mo, i.d, i.h, i.mi, i.cal, i.leap, i.tu, i.g].join('.'); }
function entKey(id, opt) { return id + '|' + scopeOf(id, opt) + '|' + whoKey(); }
function entAll() { try { return JSON.parse(localStorage.getItem(ENT) || '{}') || {}; } catch (_) { return {}; } }
function entOk(id, opt) { return !priceOf(id) || !!entAll()[entKey(id, opt)]; }
function entPut(id, opt) { const m = entAll(); m[entKey(id, opt)] = Date.now(); try { localStorage.setItem(ENT, JSON.stringify(m)); } catch (_) {} }
function paidDal() { try { return (window.DalStore && DalStore.paid()) || 0; } catch (_) { return 0; } }
function lockPanel(id, opt, note) {
  toOut();
  last = id;
  const n = priceOf(id), have = paidDal(), name = (PRODUCTS[id] && PRODUCTS[id].name) || NAME[id] || '';
  const sc = id === 'day_deep' ? scopeOf(id, opt) + ' 하루' : id === 'year_deep' || id === 'tojeong' ? scopeOf(id, opt) + '년' : id === 'luck' ? '한 번 열면 계속' : id === 'compat' ? '오늘 하루 몇 명이든' : '오늘부터 펼쳐 보는 날짜';
  out.innerHTML = '<div class="sj-head"><p class="sj-kick">한밤사주</p><h2>' + esc(name) + '</h2><p class="sj-badges"><span>' + esc(sc) + '</span></p></div>' +
    '<div class="sj-lock"><p class="sj-lock-n"><b>달 ' + n + '개</b>로 펼쳐 봐</p><p class="sj-lock-s">한 번 펼치면 같은 범위는 이 기기에서 다시 달이 들지 않아 · 내 유료 달 ' + have + '개</p>' +
    (note ? '<p class="sj-lock-e">' + esc(note) + '</p>' : '') +
    (have >= n ? '<button type="button" class="sj-unlock" data-unlock="' + id + '">달 ' + n + '개로 펼치기</button>' : '<a class="sj-unlock" href="/hanbam-tarot/menu.html#shop">달 채우러 가기</a>') +
    '<p class="sj-lock-f">기본 풀이와 이번 달 월운은 무료야</p></div>';
  out.dataset.lock = JSON.stringify(opt || {});
  out.hidden = false; show();
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-unlock]'); if (!b || !window.DalStore) return;
  const id = b.dataset.unlock, opt = JSON.parse(out.dataset.lock || '{}'), n = priceOf(id);
  b.disabled = true; b.textContent = '펼치는 중…';
  Promise.resolve(DalStore.spendItemAsync(n, 'saju_' + id)).then((r) => {
    if (r && r.ok) { entPut(id, opt); try { window.HNav && HNav.dal(); } catch (_) {} open(id, opt); }
    else lockPanel(id, opt, r && r.need ? '유료 달이 ' + r.need + '개 모자라' : '지금은 펼치지 못했어. 잠시 뒤에 다시 해 줘');
  }, () => lockPanel(id, opt, '지금은 펼치지 못했어. 잠시 뒤에 다시 해 줘'));
});

function goodForm() {
  toOut();
  last = 'goodForm';
  out.innerHTML = '<div class="sj-head"><p class="sj-kick">한밤사주</p><h2>좋은 날 고르기</h2><p class="sj-badges"><span>건제 12신</span><span>내 일주와의 결</span></p></div>' +
    '<form class="sj-sub" id="sjGood"><p class="sj-q">어떤 날을 찾을까?</p><div class="sj-seg" role="radiogroup">' +
    PURPOSES.map(([v, l], i) => '<label><input type="radio" name="purpose" value="' + v + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(l) + '</span></label>').join('') +
    '</div><button class="sh-cta">좋은 날 다섯 곳 보기</button><p class="sj-note">이사는 위 \'이사 날짜\' 칸에서 따로 골라 줘.</p></form>';
  out.hidden = false; show();
  $('#sjGood').addEventListener('submit', (ev) => { ev.preventDefault(); open('goodday', { purpose: ev.target.elements.purpose.value }); });
}
function dreamForm(q) {
  last = 'dream';
  const tags = ['물', '돼지', '뱀', '돈', '이가 빠지는 꿈', '돌아가신 분', '똥', '불', '쫓기는 꿈', '시험', '나는 꿈', '전 연인'];
  const pre = '<form class="sj-sub" id="sjDream"><label class="sj-f"><span>꿈에서 가장 또렷했던 낱말</span><input type="search" name="q" value="' + esc(q) + '" placeholder="예: 뱀, 물, 이가 빠지는 꿈" maxlength="20" enterkeyhint="search"></label>' +
    '<p class="sj-tags">' + tags.map((t) => '<button type="button" data-dq="' + esc(t) + '">#' + esc(t) + '</button>').join('') + '</p><button class="sh-cta">꿈 풀이 찾기</button></form>';
  render('dream', MORE.dream({ q }), { title: '꿈 풀이', pre });
  const f = $('#sjDream');
  f.addEventListener('submit', (ev) => { ev.preventDefault(); dreamForm(f.elements.q.value.trim()); });
  f.addEventListener('click', (ev) => { const b = ev.target.closest('[data-dq]'); if (b) dreamForm(b.dataset.dq); });
}
void DREAMS;
function pickForm() {
  toOut();
  last = 'pick';
  out.innerHTML = '<div class="sj-head"><p class="sj-kick">한밤사주</p><h2>날짜 골라 보기</h2></div>' +
    '<form class="sj-sub" id="sjPick"><label class="sj-f"><span>보고 싶은 날</span><input type="date" name="day" value="' + todayStr(0) + '" min="1900-01-01" max="2099-12-31" required></label>' +
    '<p class="sj-err" role="alert"></p><button class="sh-cta">그날의 사주 보기</button></form>';
  out.hidden = false; show();
  $('#sjPick').addEventListener('submit', (ev) => {
    ev.preventDefault(); const v = ev.target.elements.day.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { $('.sj-err', ev.target).textContent = '날짜를 골라 줘.'; return; }
    open('today', { date: v });
  });
}

function compatForm(mode) {
  toOut();
  last = 'compatForm';
  const seg = (name, items, val) => '<div class="sj-seg" role="radiogroup">' + items.map(([v, l]) =>
    '<label><input type="radio" name="' + name + '" value="' + v + '"' + (v === val ? ' checked' : '') + '><span>' + l + '</span></label>').join('') + '</div>';
  out.innerHTML = '<div class="sj-head"><p class="sj-kick">한밤사주</p><h2>궁합 · 상대 정보</h2><p class="sj-badges"><span>상대 정보는 저장하지 않아요</span></p></div>' +
    '<form class="sj-sub" id="sjOther" novalidate>' +
    seg('mode', [['romance', '연인'], ['friend', '친구'], ['work', '동료']], mode) +
    seg('ocal', [['solar', '양력'], ['lunar', '음력']], 'solar') +
    '<label class="sj-chk" data-leap="o" hidden><input type="checkbox" name="oleap"> 윤달</label>' +
    '<div class="sj-r3"><select name="oy" aria-label="상대 태어난 해"></select><select name="omo" aria-label="상대 태어난 달"></select><select name="od" aria-label="상대 태어난 날"></select></div>' +
    '<div class="sj-r3"><select name="oh" aria-label="상대 태어난 시"></select><select name="omi" aria-label="상대 태어난 분"></select><label class="sj-chk"><input type="checkbox" name="otu"> 시각 모름</label></div>' +
    seg('og', [['female', '여성'], ['male', '남성']], '') +
    '<p class="sj-err" role="alert"></p><button class="sh-cta">궁합 보기</button></form>';
  out.hidden = false;
  const f = $('#sjOther');
  fillOther(f);
  f.addEventListener('change', () => syncForm(f, 'o'));
  syncForm(f, 'o');
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const e = $('.sj-err', f); e.textContent = '';
    try {
      const other = compute(readInput(f, 'o', false));
      const md = f.elements.mode.value;
      lastOther = other; lastMode = md;
      const r = menu('compat', { me, other, mode: md });
      render('compat', r, { title: { romance: '연인 궁합', friend: '친구 궁합', work: '동료 궁합' }[md] });
    } catch (x) { fail(x, e); }
  });
  show();
}
function fillOther(f) {
  const add = (n, from, to, fmt, val) => { const s = f.elements[n]; for (let i = from; i <= to; i++) s.add(new Option(fmt(i), i, false, i === val)); };
  add('oy', 1900, 2030, (i) => i + '년', 1990); add('omo', 1, 12, (i) => i + '월', 1); add('od', 1, 31, (i) => i + '일', 1);
  add('oh', 0, 23, (i) => pad(i) + '시', 12); add('omi', 0, 59, (i) => pad(i) + '분', 0);
}

/* ── 내 사주 펼치기 ── */
form.addEventListener('submit', (ev) => {
  ev.preventDefault(); err.textContent = '';
  try {
    const input = readInput(form, '', true);
    const o = compute(input);
    me = o; meInput = input; mini(o);
    document.dispatchEvent(new CustomEvent('sj:me', { detail: { me: o, input } })); // flow-ui.js: 일주 카드 연출·흐름 그래프
    const p = pending; pending = null;
    if (p) open(p.id, p.opt); else { quiet = true; render('chart', menu('chart', { me })); }
  } catch (e) { me = null; meInput = null; mini(null); out.hidden = true; out.innerHTML = ''; fail(e); }
});

/* ── 누르기 ── */
document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-m],[data-go],[data-save],[data-edit],[data-open],[data-del]');
  if (!t) return;
  if (t.dataset.m) {
    ev.preventDefault();
    const o = {}; if (t.dataset.date) o.date = t.dataset.date; if (t.dataset.year) o.year = +t.dataset.year; if (t.dataset.purpose) o.purpose = t.dataset.purpose; if (t.dataset.add) o.add = +t.dataset.add; if (t.dataset.pick) o.pick = true; if (t.dataset.mode) o.mode = t.dataset.mode;
    open(t.dataset.m, o); return;
  }
  if (t.dataset.go) { open(t.dataset.go); return; }
  if (t.hasAttribute('data-save')) {
    const rec = meInput && saveRecord(meInput);
    t.textContent = rec ? '저장했어 ✓' : '저장하지 못했어'; t.disabled = !!rec; return;
  }
  if (t.hasAttribute('data-edit')) { form.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (t.dataset.open) {
    const i = reopenRecord(t.dataset.open); if (!i) return;
    try { writeInput(i); me = compute(i); meInput = i; mini(me); document.dispatchEvent(new CustomEvent('sj:me', { detail: { me, input: i, quiet: true } })); render('chart', menu('chart', { me })); } catch (e) { fail(e); }
    return;
  }
  if (t.dataset.del) { removeRecord(t.dataset.del); open('archive'); }
});

/* 01-01 사주 기록에서 '다시 보기' → ?r=기록번호 : 그때 입력으로 펼치고 그 풀이를 다시 열어 */
(function () {
  const m = location.search.match(/[?&]r=([a-z0-9]{4,14})(?:&|$)/); if (!m) return;
  try { history.replaceState(null, '', location.pathname + '#me'); } catch (_) {}
  const e = logAll().find((x) => x.k === m[1]); if (!e || !e.in) return;
  try { writeInput(e.in); me = compute(e.in); meInput = e.in; mini(me); document.dispatchEvent(new CustomEvent('sj:me', { detail: { me, input: e.in, quiet: true } })); open(e.id, e.opt || {}); } catch (err2) { fail(err2); }
})();

/* 아래 탭 '오늘 운세'(#today) — 이미 펼쳤으면 오늘의 사주로 */
window.addEventListener('hashchange', () => { if (location.hash === '#today' && me) open('today'); });

