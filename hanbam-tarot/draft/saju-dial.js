// 시안 v4 · 님 08번 원본 그림 위에서 돌리는 다이얼. 그림은 그대로, 숫자만 살아 있음.
// 한 칸 바뀔 때마다 태엽 소리 + 짧은 진동을 같은 순간에 한 번. 계산은 기존 엔진 그대로. 저장·외부 전송 없음.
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

/* ── 태엽 소리 + 진동 ──
   자동 시계 용두를 감을 때 나는 "따라라락": 아주 잘게 이어지는 금속 딸깍 몇 개를 한 묶음으로,
   첫 터치 때 소리판을 한 번만 만들어 두고, 숫자가 바뀌는 바로 그 순간에 지금 시각으로 울림.
   빠르게 끌 때는 밀린 소리를 쌓지 않고 버림(늦게 따라오는 소리 없음). 사이트 소리 끔이면 조용히. */
let ac = null, buf = null, sndOn = true, lastSnd = 0, lastVib = 0;
try { if (localStorage.getItem('mtBgm') === 'off') sndOn = false; } catch (_) { /* 없음 */ }
const sb = $('#p8Snd');
const setSnd = (v) => { sndOn = v; sb.setAttribute('aria-pressed', String(v)); sb.textContent = v ? '태엽 소리 켬' : '태엽 소리 끔'; };
setSnd(sndOn);
sb.addEventListener('click', () => { unlock(); setSnd(!sndOn); });
function makeRatchet(ctx) {
  // 46ms 안에 잘게 4번(따·라·라·락), 마지막이 조금 더 또렷. 금속 울림 3개 + 아주 짧은 잡음.
  const sr = ctx.sampleRate, len = Math.round(sr * 0.05), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
  const hits = [[0, 0.55], [0.011, 0.42], [0.021, 0.46], [0.032, 0.8]];
  const modes = [[3150, 1], [4720, 0.7], [6930, 0.45], [9800, 0.25]];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const [t0, amp] of hits) {
    const i0 = Math.round(t0 * sr);
    for (let i = 0; i < len - i0; i++) {
      const t = i / sr, env = Math.exp(-t / 0.0016);
      let v = 0; for (const [f, a] of modes) v += a * Math.sin(2 * Math.PI * f * t);
      v = v * env * 0.5 + rnd() * Math.exp(-t / 0.0004) * 0.6;
      d[i0 + i] += v * amp;
    }
  }
  let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(d[i]));
  for (let i = 0; i < len; i++) d[i] /= m || 1;
  return b;
}
function unlock() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) { try { ac = new A({ latencyHint: 'interactive' }); } catch (_) { ac = new A(); } buf = makeRatchet(ac); } }
  if (ac && ac.state !== 'running') ac.resume();
}
const RATE = { y: 1, mo: 0.92, d: 1.06, h: 0.86, mi: 1.12 };
function tick(k) {
  const now = performance.now();
  if (sndOn && ac && buf && ac.state === 'running' && now - lastSnd > 38) {
    lastSnd = now;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; s.playbackRate.value = RATE[k] || 1; g.gain.value = 0.32;
    s.connect(g).connect(ac.destination); s.start(0);
  }
  if (navigator.vibrate && now - lastVib > 45) { lastVib = now; try { navigator.vibrate(10); } catch (_) { /* 없음 */ } }
  const v = $('.v-' + k); if (v && !reduce) { v.classList.remove('tick'); void v.offsetWidth; v.classList.add('tick'); }
}

/* ── 한 칸(또는 몇 칸) 움직이기: 값이 실제로 바뀔 때만, 바뀐 그 자리에서 바로 소리·진동 ── */
function move(k, s) {
  if (k === 'y') S.y = Math.min(YMAX, Math.max(YMIN, S.y + s));
  else if (k === 'mo') S.mo = wrap(S.mo + s, 1, 12);
  else if (k === 'd') { fix(); S.d = wrap(S.d + s, 1, dim()); }
  else if (k === 'h') { if (S.tu) return; S.h = wrap(S.h + s, 0, 23); }
  else if (k === 'mi') { if (S.tu) return; S.mi = wrap(S.mi + s, 0, 59); }
}
function step(k, s, times = 1) {
  const before = key();
  for (let i = 0; i < times; i++) move(k, s);
  fix(); draw();
  if (key() !== before) tick(k);
}

/* ── 그리기 ── */
const pad = (v) => String(v).padStart(2, '0');
function draw() {
  const mo = (S.leap ? '윤' : '') + S.mo, h = S.tu ? '모름' : pad(S.h) + ':' + pad(S.mi);
  for (const el of $$('[data-v=y]')) el.textContent = S.y;
  for (const el of $$('[data-v=mo]')) { el.textContent = mo; el.classList.toggle('sm', mo.length > 2); }
  for (const el of $$('[data-v=d]')) el.textContent = S.d;
  for (const el of $$('[data-v=h]')) el.textContent = h;
  for (const el of $$('[data-v=hh]')) el.textContent = S.tu ? '--' : pad(S.h);
  for (const el of $$('[data-v=mi]')) el.textContent = S.tu ? '--' : pad(S.mi);
  $('.p8-hm').classList.toggle('off', S.tu);
  const z = (k, now, txt, max) => { const e = $('.z-' + k); e.setAttribute('aria-valuenow', now); e.setAttribute('aria-valuetext', txt); if (max) e.setAttribute('aria-valuemax', max); };
  z('y', S.y, S.y + '년'); z('mo', S.mo, mo + '월', 12); z('d', S.d, S.d + '일', dim()); z('h', S.h, S.tu ? '시각 모름' : S.h + '시', 23); z('mi', S.mi, S.tu ? '시각 모름' : S.mi + '분', 59);
  const f = form.elements, a = form.querySelector.bind(form);
  const sv = (n, v) => { const i = a('[name=' + n + ']'); if (document.activeElement !== i) i.value = v; return i; };
  sv('y', S.y); sv('mo', S.mo); sv('d', S.d);
  for (const n of ['hh', 'mi']) { const i = sv(n, S.tu ? '' : pad(n === 'hh' ? S.h : S.mi)); i.disabled = S.tu; i.closest('.p8-cell').classList.toggle('off', S.tu); }
  f.tu.checked = S.tu;
  const can = S.cal === 'lunar' && leapExists(S.y, S.mo); f.leap.disabled = !can; f.leap.checked = S.leap; $('#p8LeapL').classList.toggle('off', !can);
}

/* ── 넓은 터치 자리: 톡 = 한 칸(왼/아래 = 앞, 오른/위 = 뒤), 누르고 있으면 점점 빨리, 밀면 그 고리만 ── */
const PX = { y: 10, mo: 26, d: 15, h: 18, mi: 11 };
let act = null;
art.addEventListener('pointerdown', (e) => {
  const z = e.target.closest('.p8-z'); if (!z) { unlock(); return; }
  e.preventDefault(); unlock();
  const k = z.dataset.k; if ((k === 'h' || k === 'mi') && S.tu) return;
  const r = z.getBoundingClientRect(), horiz = z.dataset.o === 'h';
  const dir = horiz ? (e.clientX < r.left + r.width / 2 ? -1 : 1) : (e.clientY < r.top + r.height / 2 ? 1 : -1);
  act = { z, k, horiz, dir, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, acc: 0, moved: false, n: 0, hold: 0 };
  z.setPointerCapture(e.pointerId); z.classList.add('on');
  act.hold = setTimeout(function rep() { if (!act || act.moved) return; act.n++; step(k, dir * ((k === 'y' || k === 'mi') && act.n > 14 ? 5 : 1)); act.hold = setTimeout(rep, act.n > 6 ? 60 : 110); }, 380);
});
art.addEventListener('pointermove', (e) => {
  if (!act || e.pointerId !== act.id) return;
  if (!act.moved && Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 8) { act.moved = true; clearTimeout(act.hold); }
  if (!act.moved) return;
  const d = act.horiz ? e.clientX - act.x : act.y - e.clientY;
  const sp = Math.abs(d) / Math.max(1, e.timeStamp - act.t);
  act.x = e.clientX; act.y = e.clientY; act.t = e.timeStamp; act.acc += d;
  const n = Math.trunc(act.acc / PX[act.k]);
  if (n) { act.acc -= n * PX[act.k]; step(act.k, Math.sign(n) * ((act.k === 'y' || act.k === 'mi') && sp > 0.9 ? 5 : 1), Math.abs(n)); }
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
  const k = z.dataset.k, big = k === 'y' || k === 'mi' ? 10 : k === 'h' ? 6 : 5;
  const m = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: big, PageDown: -big }[e.key];
  if (m) { e.preventDefault(); step(k, m); return; }
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault(); const endK = e.key === 'End', b = key();
    if (k === 'y') S.y = endK ? YMAX : YMIN; else if (k === 'mo') S.mo = endK ? 12 : 1; else if (k === 'd') S.d = endK ? dim() : 1; else if (k === 'mi') { if (!S.tu) S.mi = endK ? 59 : 0; } else if (!S.tu) S.h = endK ? 23 : 0;
    fix(); draw(); if (key() !== b) tick(k);
  }
});

/* ── 한 줄 연·월·일·시·분 칸: 누르면 숫자 자판으로 바로 써요. 다 쓰면 다음 칸으로 ── */
const ORDER = ['y', 'mo', 'd', 'hh', 'mi'];
const RNG = { y: [YMIN, YMAX], mo: [1, 12], d: [1, 31], hh: [0, 23], mi: [0, 59] };
const full = (n, t) => (n === 'y' ? t.length === 4 : t.length === 2 || +(t + '0') > RNG[n][1]);
function put(n, v) {
  if (n === 'y') S.y = v; else if (n === 'mo') S.mo = v; else if (n === 'd') { fix(); S.d = Math.min(v, dim()); } else if (n === 'hh') S.h = v; else S.mi = v;
  fix(); draw();
}
function nextField(n) {
  let j = ORDER.indexOf(n) + 1;
  while (j < ORDER.length && form.elements[ORDER[j]].disabled) j++;
  const el = j < ORDER.length ? form.elements[ORDER[j]] : null;
  if (el) { el.focus(); el.select(); } else form.elements[n].blur();
}
form.addEventListener('focusin', (e) => { const t = e.target; if (ORDER.includes(t.name)) { unlock(); setTimeout(() => { try { t.select(); } catch (_) { /* 없음 */ } }, 0); } });
form.addEventListener('input', (e) => {
  const t = e.target, n = t.name; if (!ORDER.includes(n)) return;
  const txt = t.value.replace(/\D/g, '').slice(0, n === 'y' ? 4 : 2); if (txt !== t.value) t.value = txt;
  if (!txt) return;
  const v = +txt, [lo, hi] = RNG[n];
  if (full(n, txt)) { if (v >= lo && v <= hi) { put(n, v); nextField(n); } }
  else if (n !== 'y' && v >= lo && v <= hi) put(n, v);
});
form.addEventListener('keydown', (e) => {
  const t = e.target; if (!ORDER.includes(t.name) || e.key !== 'Enter') return;
  e.preventDefault(); const v = +t.value, [lo, hi] = RNG[t.name];
  if (t.value && v >= lo && v <= hi) put(t.name, v); nextField(t.name);
});
form.addEventListener('focusout', (e) => {
  const t = e.target, n = t.name; if (!ORDER.includes(n)) return;
  const v = +t.value, [lo, hi] = RNG[n];
  if (t.value !== '' && Number.isInteger(v) && v >= lo && v <= hi) put(n, v);
  setTimeout(draw, 0);
});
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

document.addEventListener('touchstart', unlock, { passive: true, once: true });
document.addEventListener('pointerdown', unlock, { passive: true, once: true });
fix(); draw();
window.__gd = { S, step, dim, leapExists };
