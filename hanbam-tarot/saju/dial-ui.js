// dial-ui.js — 한밤사주 홈: 님 08번 사방 보석 다이얼 (2026-12-30 님 "소리 묵직하게 바꿔서 라이브 반영").
// 그림은 님 원본 그대로 두 조각(다이얼 / 먹 버튼)으로 보여 주고, 숫자와 시·분 칸만 살아 움직여.
// 값은 #sjForm 입력칸(y·mo·d·h·mi·cal·leap·tu)에 그대로 써서 home-ui.js 계산·flow-ui.js 연출이 그대로 받아.
// 숫자가 바뀌는 그 순간 태엽 소리 + 짧은 진동, 밀린 소리는 버림. 저장·외부 전송 없음.
import { lunarToSolar } from './js/vendor/manseryeok-2.0.0.esm.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const form = $('#sjForm'), art = $('#p8Art');

if (form && art) {
  const E = form.elements;
  const YMIN = 1900, YMAX = 2030;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = { cal: 'solar', y: 1990, mo: 1, d: 1, h: 12, mi: 0, tu: false, leap: false };
  const pad = (v) => String(v).padStart(2, '0');

  /* ── 달력 규칙 ── */
  const lunarLen = (y, m, leap) => { for (const d of [30, 29]) { try { lunarToSolar(y, m, d, leap); return d; } catch (_) { /* 없음 */ } } return 0; };
  const leapExists = (y, m) => lunarLen(y, m, true) > 0;
  const dim = () => (S.cal === 'solar' ? new Date(Date.UTC(S.y, S.mo, 0)).getUTCDate() : (lunarLen(S.y, S.mo, S.leap) || 30));
  const wrap = (v, lo, hi) => (v < lo ? hi - ((lo - v - 1) % (hi - lo + 1)) : lo + ((v - lo) % (hi - lo + 1)));
  function fix() {
    S.y = Math.min(YMAX, Math.max(YMIN, S.y | 0));
    if (S.cal !== 'lunar' || !leapExists(S.y, S.mo)) S.leap = false;
    const n = dim(); if (S.d > n) S.d = n; if (S.d < 1) S.d = 1;
  }
  const key = () => [S.y, S.mo, S.d, S.h, S.mi, S.leap].join();
  const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
  function read() {
    S.y = num(E.y.value, S.y); S.mo = num(E.mo.value, S.mo); S.d = num(E.d.value, S.d);
    S.h = num(E.h.value, S.h); S.mi = num(E.mi.value, S.mi);
    const c = $$('[name=cal]', form).find((r) => r.checked); S.cal = c ? c.value : 'solar';
    S.leap = !!E.leap.checked; S.tu = !!E.tu.checked;
  }
  // 값 → 입력칸 (지금 쓰고 있는 칸은 건드리지 않음) → home-ui.js가 받게 change 한 번
  function commit() {
    const a = document.activeElement;
    const sv = (n, v) => { if (E[n] !== a) E[n].value = v; };
    sv('y', S.y); sv('mo', S.mo); sv('d', S.d); sv('h', pad(S.h)); sv('mi', pad(S.mi));
    E.leap.checked = S.leap;
    form.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* ── 태엽 소리 (묵직하게) + 진동 ──
     자동 시계 용두를 감는 "따라라락": 낮은 금속 울림 + 짧은 몸통 울림을 잘게 4번.
     첫 터치 때 소리판을 한 번만 만들고, 숫자가 바뀌는 그 순간 지금 시각으로 울림. 38ms 안에 또 오면 버림. */
  let ac = null, buf = null, sndOn = true, lastSnd = 0, lastVib = 0;
  try { if (localStorage.getItem('mtBgm') === 'off') sndOn = false; } catch (_) { /* 없음 */ }
  const sb = $('#p8Snd');
  const setSnd = (v) => { sndOn = v; if (sb) { sb.setAttribute('aria-pressed', String(v)); sb.textContent = v ? '태엽 소리 켬' : '태엽 소리 끔'; } };
  setSnd(sndOn);
  function makeRatchet(ctx) {
    const sr = ctx.sampleRate, len = Math.round(sr * 0.07), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const hits = [[0, 0.6], [0.013, 0.48], [0.025, 0.52], [0.038, 0.9]];
    const modes = [[1180, 1], [1890, 0.62], [2960, 0.34], [4400, 0.14]];
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (const [t0, amp] of hits) {
      const i0 = Math.round(t0 * sr);
      for (let i = 0; i < len - i0; i++) {
        const t = i / sr, env = Math.exp(-t / 0.0034);
        let v = 0; for (const [f, a] of modes) v += a * Math.sin(2 * Math.PI * f * t);
        v = v * env * 0.55
          + Math.sin(2 * Math.PI * 165 * t) * Math.exp(-t / 0.007) * 0.75 // 몸통 울림
          + rnd() * Math.exp(-t / 0.0005) * 0.35; // 딸깍 끝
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
  if (sb) sb.addEventListener('click', () => { unlock(); setSnd(!sndOn); });
  document.addEventListener('touchstart', unlock, { passive: true, once: true });
  document.addEventListener('pointerdown', unlock, { passive: true, once: true });
  const RATE = { y: 0.94, mo: 0.88, d: 1, h: 0.84, mi: 1.06 };
  function tick(k) {
    const now = performance.now();
    if (sndOn && ac && buf && ac.state === 'running' && now - lastSnd > 38) {
      lastSnd = now;
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = buf; s.playbackRate.value = RATE[k] || 1; g.gain.value = 0.42;
      s.connect(g).connect(ac.destination); s.start(0);
    }
    if (navigator.vibrate && now - lastVib > 45) { lastVib = now; try { navigator.vibrate(10); } catch (_) { /* 없음 */ } }
    const v = $('.v-' + k, art); if (v && !reduce) { v.classList.remove('tick'); void v.offsetWidth; v.classList.add('tick'); }
  }

  /* ── 한 칸(또는 몇 칸) 움직이기: 바뀐 그 자리에서 바로 소리·진동 ── */
  function move(k, s) {
    if (k === 'y') S.y = Math.min(YMAX, Math.max(YMIN, S.y + s));
    else if (k === 'mo') S.mo = wrap(S.mo + s, 1, 12);
    else if (k === 'd') { fix(); S.d = wrap(S.d + s, 1, dim()); }
    else if (k === 'h') { if (!S.tu) S.h = wrap(S.h + s, 0, 23); }
    else if (k === 'mi') { if (!S.tu) S.mi = wrap(S.mi + s, 0, 59); }
  }
  function step(k, s, times = 1) {
    const before = key();
    for (let i = 0; i < times; i++) move(k, s);
    fix(); draw();
    if (key() !== before) { tick(k); commit(); }
  }

  /* ── 그리기 ── */
  function draw() {
    const mo = (S.leap ? '윤' : '') + S.mo;
    for (const el of $$('[data-v=y]')) el.textContent = S.y;
    for (const el of $$('[data-v=mo]')) { el.textContent = mo; el.classList.toggle('sm', mo.length > 2); }
    for (const el of $$('[data-v=d]')) el.textContent = S.d;
    for (const el of $$('[data-v=hh]')) el.textContent = S.tu ? '--' : pad(S.h);
    for (const el of $$('[data-v=mi]')) el.textContent = S.tu ? '--' : pad(S.mi);
    const hm = $('.p8-hm', art); if (hm) hm.classList.toggle('off', S.tu);
    const z = (k, now, txt, max) => { const e = $('.z-' + k, art); if (!e) return; e.setAttribute('aria-valuenow', now); e.setAttribute('aria-valuetext', txt); if (max) e.setAttribute('aria-valuemax', max); };
    z('y', S.y, S.y + '년'); z('mo', S.mo, mo + '월', 12); z('d', S.d, S.d + '일', dim());
    z('h', S.h, S.tu ? '시간 모름' : S.h + '시', 23); z('mi', S.mi, S.tu ? '시간 모름' : S.mi + '분', 59);
    const a = document.activeElement;
    const sv = (n, v) => { if (E[n] !== a) E[n].value = v; };
    sv('y', S.y); sv('mo', S.mo); sv('d', S.d);
    sv('h', S.tu ? '' : pad(S.h)); sv('mi', S.tu ? '' : pad(S.mi));
    for (const n of ['h', 'mi']) { E[n].disabled = S.tu; const c = E[n].closest('.p8-cell'); if (c) c.classList.toggle('off', S.tu); }
    E.leap.checked = S.leap;
    const lp = $('[data-leap]', form); if (lp) { const can = S.cal === 'lunar' && leapExists(S.y, S.mo); E.leap.disabled = !can; lp.classList.toggle('off', !can); }
  }

  /* ── 넓은 터치 자리: 톡 = 한 칸(왼/아래 = 앞, 오른/위 = 뒤), 누르고 있으면 점점 빨리, 밀면 그 고리만 ── */
  const PX = { y: 10, mo: 26, d: 15, h: 18, mi: 11 };
  let act = null;
  art.addEventListener('pointerdown', (e) => {
    const z = e.target.closest('.p8-z'); if (!z) return;
    e.preventDefault(); unlock(); read();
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
    unlock(); read();
    const k = z.dataset.k, big = k === 'y' || k === 'mi' ? 10 : k === 'h' ? 6 : 5;
    const m = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: big, PageDown: -big }[e.key];
    if (m) { e.preventDefault(); step(k, m); return; }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault(); const endK = e.key === 'End', b = key();
      if (k === 'y') S.y = endK ? YMAX : YMIN; else if (k === 'mo') S.mo = endK ? 12 : 1; else if (k === 'd') S.d = endK ? dim() : 1;
      else if (k === 'mi') { if (!S.tu) S.mi = endK ? 59 : 0; } else if (!S.tu) S.h = endK ? 23 : 0;
      fix(); draw(); if (key() !== b) { tick(k); commit(); }
    }
  });

  /* ── 한 줄 연·월·일·시·분 칸: 누르면 숫자 자판으로 바로 써요. 다 쓰면 다음 칸으로 ── */
  const ORDER = ['y', 'mo', 'd', 'h', 'mi'];
  const RNG = { y: [YMIN, YMAX], mo: [1, 12], d: [1, 31], h: [0, 23], mi: [0, 59] };
  const full = (n, t) => (n === 'y' ? t.length === 4 : t.length === 2 || +(t + '0') > RNG[n][1]);
  function put(n, v) {
    if (n === 'y') S.y = v; else if (n === 'mo') S.mo = v; else if (n === 'd') { fix(); S.d = Math.min(v, dim()); } else if (n === 'h') S.h = v; else S.mi = v;
    fix(); draw(); commit();
  }
  function nextField(n) {
    let j = ORDER.indexOf(n) + 1;
    while (j < ORDER.length && E[ORDER[j]].disabled) j++;
    const el = j < ORDER.length ? E[ORDER[j]] : null;
    if (el) { el.focus(); el.select(); } else E[n].blur();
  }
  form.addEventListener('focusin', (e) => { const t = e.target; if (ORDER.includes(t.name)) { unlock(); read(); setTimeout(() => { try { t.select(); } catch (_) { /* 없음 */ } }, 0); } });
  form.addEventListener('input', (e) => {
    const t = e.target, n = t.name;
    if (t === form) { read(); fix(); draw(); return; } // home-ui.js가 저장한 기록을 다시 열 때
    if (!ORDER.includes(n)) return;
    const txt = t.value.replace(/\D/g, '').slice(0, n === 'y' ? 4 : 2); if (txt !== t.value) t.value = txt;
    if (!txt) return;
    const v = +txt, [lo, hi] = RNG[n];
    if (full(n, txt)) { if (v >= lo && v <= hi) { put(n, v); nextField(n); } }
    else if (n !== 'y' && v >= lo && v <= hi) put(n, v);
  });
  form.addEventListener('keydown', (e) => {
    const t = e.target; if (!ORDER.includes(t.name) || e.key !== 'Enter') return;
    e.preventDefault(); const v = +t.value, [lo, hi] = RNG[t.name];
    if (t.value && v >= lo && v <= hi) put(t.name, v);
    nextField(t.name);
  });
  form.addEventListener('focusout', (e) => {
    const t = e.target, n = t.name; if (!ORDER.includes(n)) return;
    const v = +t.value, [lo, hi] = RNG[n];
    if (t.value !== '' && Number.isInteger(v) && v >= lo && v <= hi) put(n, v);
    setTimeout(draw, 0);
  });
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'tu' || t.name === 'leap' || t.name === 'cal') { read(); fix(); draw(); return; }
    // 결과를 이미 펼친 뒤 성별을 바꾸면 다시 계산 (대운 방향이 성별로 갈려)
    if (t.name === 'g') { const o = $('#sjOut'); if (o && !o.hidden && form.requestSubmit) form.requestSubmit(); }
  });

  read(); fix(); draw(); commit();
}
