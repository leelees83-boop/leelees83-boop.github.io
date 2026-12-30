// 시안 v2 · 님 08번 원본 그림 위에서 돌리는 다이얼. 그림은 그대로, 숫자만 살아 있음.
// 한 칸 바뀔 때마다 딸깍 소리 + 짧은 진동을 같은 순간에 한 번. 계산은 기존 엔진 그대로. 저장·외부 전송 없음.
import { compute } from '/hanbam-tarot/saju/js/saju-engine.js';
import { lunarToSolar } from '/hanbam-tarot/saju/js/vendor/manseryeok-2.0.0.esm.js';

const YMIN = 1800, YMAX = 2100;
const S = { cal: 'solar', y: 1980, mo: 3, d: 15, h: 12, mi: 0, tu: false, leap: false };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const art = $('#p8Art'), form = $('#p8F'), out = $('#p8Out'), err = $('#p8Err');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── 달력 규칙 ── */
function lunarLen(y, m, leap) { for (const d of [30, 29]) { try { lunarToSolar(y, m, d, leap); return d; } catch (_) { /* 없음 */ } } return 0; }
const leapExists = (y, m) => lunarLen(y, m, true) > 0;
const dim = () => (S.cal === 'solar' ? new Date(Date.UTC(S.y, S.mo, 0)).getUTCDate() : (lunarLen(S.y, S.mo, S.leap) || 30));
function fix() { S.y = Math.min(YMAX, Math.max(YMIN, S.y | 0)); if (S.cal !== 'lunar' || !leapExists(S.y, S.mo)) S.leap = false; const n = dim(); if (S.d > n) S.d = n; if (S.d < 1) S.d = 1; }
const wrap = (v, lo, hi) => (v < lo ? hi - ((lo - v - 1) % (hi - lo + 1)) : lo + ((v - lo) % (hi - lo + 1)));
const key = () => [S.y, S.mo, S.d, S.h, S.mi, S.leap].join();

/* ── 딸깍 소리 + 진동 (첫 터치 뒤에만, 사이트 소리 끔이면 조용히) ── */
let ac = null, sndOn = true;
try { if (localStorage.getItem('mtBgm') === 'off') sndOn = false; } catch (_) { /* 없음 */ }
const sb = $('#p8Snd');
const setSnd = (v) => { sndOn = v; sb.setAttribute('aria-pressed', String(v)); sb.textContent = v ? '딸깍 소리 켬' : '딸깍 소리 끔'; };
setSnd(sndOn);
sb.addEventListener('click', () => setSnd(!sndOn));
function unlock() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac && ac.state === 'suspended') ac.resume(); }
function tick(k) {
  if (sndOn && ac && ac.state === 'running') {
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime({ y: 1500, mo: 1250, d: 1400, h: 1150 }[k] || 1300, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.03);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.04);
  }
  if (navigator.vibrate) { try { navigator.vibrate(7); } catch (_) { /* 없음 */ } }
  const v = $('.v-' + k); if (v && !reduce) { v.classList.remove('tick'); void v.offsetWidth; v.classList.add('tick'); }
}

/* ── 한 칸 움직이기: 값이 실제로 바뀔 때만 소리·진동 ── */
function step(k, s) {
  const before = key();
  if (k === 'y') S.y = Math.min(YMAX, Math.max(YMIN, S.y + s));
  else if (k === 'mo') S.mo = wrap(S.mo + s, 1, 12);
  else if (k === 'd') { fix(); S.d = wrap(S.d + s, 1, dim()); }
  else if (k === 'h') { if (S.tu) return; S.h = wrap(S.h + s, 0, 23); }
  fix(); draw();
  if (key() !== before) tick(k);
}
// 끌기에서 여러 칸이 한꺼번에 넘어가면 한 칸씩 28ms 간격으로: 숫자·소리·진동이 늘 같이
let q = [], qt = 0;
function queue(k, n, unit) { for (let i = 0; i < Math.abs(n); i++) q.push([k, Math.sign(n) * unit]); if (!qt) run(); }
function run() { const j = q.shift(); if (!j) { qt = 0; return; } step(j[0], j[1]); qt = setTimeout(run, 28); }

/* ── 그리기 ── */
const pad = (v) => String(v).padStart(2, '0');
function draw() {
  const mo = (S.leap ? '윤' : '') + S.mo, h = S.tu ? '모름' : pad(S.h) + ':' + pad(S.mi);
  for (const el of $$('[data-v=y]')) el.textContent = S.y;
  for (const el of $$('[data-v=mo]')) { el.textContent = mo; el.classList.toggle('sm', mo.length > 2); }
  for (const el of $$('[data-v=d]')) el.textContent = S.d;
  for (const el of $$('[data-v=h]')) el.textContent = h;
  const z = (k, now, txt, max) => { const e = $('.z-' + k); e.setAttribute('aria-valuenow', now); e.setAttribute('aria-valuetext', txt); if (max) e.setAttribute('aria-valuemax', max); };
  z('y', S.y, S.y + '년'); z('mo', S.mo, mo + '월', 12); z('d', S.d, S.d + '일', dim()); z('h', S.h, S.tu ? '시각 모름' : S.h + '시 ' + S.mi + '분', 23);
  const f = form.elements, a = art.querySelector.bind(art);
  const iy = a('[name=y]'); if (document.activeElement !== iy) iy.value = S.y;
  fill(a('[name=mo]'), 12, S.mo, (i) => i + '월'); fill(a('[name=d]'), dim(), S.d, (i) => i + '일');
  const it = a('[name=t]'); if (document.activeElement !== it) it.value = pad(S.h) + ':' + pad(S.mi); it.disabled = S.tu;
  f.tu.checked = S.tu;
  const can = S.cal === 'lunar' && leapExists(S.y, S.mo); f.leap.disabled = !can; f.leap.checked = S.leap; $('#p8LeapL').classList.toggle('off', !can);
}
function fill(sel, n, v, lab) { if (sel.options.length !== n) { let h = ''; for (let i = 1; i <= n; i++) h += `<option value="${i}">${lab(i)}</option>`; sel.innerHTML = h; } sel.value = String(v); }

/* ── 넓은 터치 자리: 톡 = 한 칸(왼/아래 = 앞, 오른/위 = 뒤), 누르고 있으면 점점 빨리, 밀면 그 고리만 ── */
const PX = { y: 10, mo: 26, d: 15, h: 18 };
let act = null;
art.addEventListener('pointerdown', (e) => {
  const z = e.target.closest('.p8-z'); if (!z) { unlock(); return; }
  e.preventDefault(); unlock();
  const k = z.dataset.k; if (k === 'h' && S.tu) return;
  const r = z.getBoundingClientRect(), horiz = z.dataset.o === 'h';
  const dir = horiz ? (e.clientX < r.left + r.width / 2 ? -1 : 1) : (e.clientY < r.top + r.height / 2 ? 1 : -1);
  act = { z, k, horiz, dir, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, acc: 0, moved: false, n: 0, hold: 0 };
  z.setPointerCapture(e.pointerId); z.classList.add('on');
  act.hold = setTimeout(function rep() { if (!act || act.moved) return; act.n++; step(k, dir * (k === 'y' && act.n > 14 ? 5 : 1)); act.hold = setTimeout(rep, act.n > 6 ? 60 : 110); }, 380);
});
art.addEventListener('pointermove', (e) => {
  if (!act || e.pointerId !== act.id) return;
  if (!act.moved && Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 8) { act.moved = true; clearTimeout(act.hold); }
  if (!act.moved) return;
  const d = act.horiz ? e.clientX - act.x : act.y - e.clientY;
  const sp = Math.abs(d) / Math.max(1, e.timeStamp - act.t);
  act.x = e.clientX; act.y = e.clientY; act.t = e.timeStamp; act.acc += d;
  const n = Math.trunc(act.acc / PX[act.k]);
  if (n) { act.acc -= n * PX[act.k]; queue(act.k, n, act.k === 'y' && sp > 0.9 ? 5 : 1); }
});
function end(e) {
  if (!act || (e && e.pointerId !== act.id)) return;
  clearTimeout(act.hold);
  if (!act.moved && act.n === 0 && e && e.type === 'pointerup') step(act.k, act.dir);
  act.z.classList.remove('on'); act = null;
}
art.addEventListener('pointerup', end); art.addEventListener('pointercancel', end);

/* ── 키보드: 고리마다 ←→↑↓ · PgUp/PgDn · Home/End ── */
art.addEventListener('keydown', (e) => {
  const z = e.target.closest('.p8-z'); if (!z) return;
  unlock();
  const k = z.dataset.k, big = k === 'y' ? 10 : k === 'h' ? 6 : 5;
  const m = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: big, PageDown: -big }[e.key];
  if (m) { e.preventDefault(); step(k, m); return; }
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault(); const endK = e.key === 'End', b = key();
    if (k === 'y') S.y = endK ? YMAX : YMIN; else if (k === 'mo') S.mo = endK ? 12 : 1; else if (k === 'd') S.d = endK ? dim() : 1; else if (!S.tu) S.h = endK ? 23 : 0;
    fix(); draw(); if (key() !== b) tick(k);
  }
});

/* ── 아래 2×2 칸: 누르면 기기 고르개가 열림 ── */
art.addEventListener('click', (e) => { const t = e.target.closest('.p8-in[name=t]'); if (t && t.showPicker) { try { t.showPicker(); } catch (_) { /* 없음 */ } } });
art.addEventListener('input', (e) => {
  const t = e.target;
  if (t.name === 'y') { const v = +t.value; if (t.value.length === 4 && v >= YMIN && v <= YMAX) { S.y = v; fix(); draw(); } }
  if (t.name === 't') { const m = /^(\d{2}):(\d{2})/.exec(t.value); if (m) { S.h = +m[1]; S.mi = +m[2]; draw(); } }
});
art.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'y') { const v = +t.value; if (Number.isInteger(v) && v >= YMIN && v <= YMAX) S.y = v; }
  else if (t.name === 'mo') S.mo = +t.value; else if (t.name === 'd') S.d = +t.value; else return;
  fix(); draw();
});
art.addEventListener('focusout', (e) => { if (e.target.name === 'y') draw(); });
form.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'tu') S.tu = t.checked; else if (t.name === 'leap') S.leap = t.checked; else if (t.name === 'cal') S.cal = t.value; else return;
  fix(); draw();
});

/* ── 내 사주 펼치기 (그림 속 먹 버튼 자리) → 기존 엔진 ── */
form.addEventListener('submit', (e) => {
  e.preventDefault(); err.textContent = '';
  const f = form.elements;
  const input = { calendar: S.cal, year: S.y, month: S.mo, day: S.d, regionLongitude: +f.place.value, dayBoundary: f.db.value };
  if (S.cal === 'lunar' && S.leap) input.isLeapMonth = true;
  if (S.tu) input.timeUnknown = true; else { input.hour = S.h; input.minute = S.mi; }
  const g = $$('[name=g]', form).find((r) => r.checked); if (g) input.gender = g.value;
  let r;
  try { r = compute(input); } catch (x) { err.textContent = x && x.message ? x.message : '입력을 다시 확인해 주세요.'; out.hidden = true; err.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return; }
  const P = r.pillars, cols = [['시주', P.hour], ['일주', P.day], ['월주', P.month], ['년주', P.year]];
  out.innerHTML = `<h3>내 여덟 글자</h3><p class="p8-meta">${[P.year, P.month, P.day, P.hour].filter(Boolean).map((p, i) => p.kor + ['년', '월', '일', '시'][i]).join(' · ')}</p>` +
    `<div class="p8-pp">${cols.map(([l, p]) => `<div><small>${l}</small><b>${p ? p.hanja : '—'}</b><small>${p ? p.kor : '시각 모름'}</small></div>`).join('')}</div>` +
    `<p class="p8-meta">양력 ${r.meta.solarDate}${r.meta.lunarDate ? ' · 음력 ' + r.meta.lunarDate + (r.meta.lunarIsLeapMonth ? ' (윤달)' : '') : ''}${r.meta.apparentTime ? ' · 진태양시 ' + r.meta.apparentTime : ''}</p>` +
    (r.meta.nearBoundaryWarning ? `<p class="p8-meta">${r.meta.nearBoundaryWarning}</p>` : '');
  out.hidden = false;
  out.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
});

fix(); draw();
window.__gd = { S, step, dim, leapExists };
