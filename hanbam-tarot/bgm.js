/* bgm.js — 한밤타로 배경 음악 (2026-12-25 교체: MP3 5곡 → Web Audio 자체 합성 오르골 5곡).
   소리 파일이 없으니 저작권·용량 부담이 없다. 음색·화성은 moon-world 오르골(WORLD_TRACKS) 방식 참고.
   들어올 때 5곡 중 하나 무작위. 브라우저 규칙상 첫 터치/클릭 때 시작. 한 곡이 끝나면 다른 곡.
   끄기 상태는 기기에 기억(mtBgm). 버튼 모양·aria·볼륨(0.45)·페이드 시간은 이전 Audio 재생과 같다. */
(function () {
  "use strict";
  var b = document.getElementById("bgmBtn");
  if (!b) return;
  var AC = window.AudioContext || window.webkitAudioContext;
  var VOL = 0.45;

  /* ── 음색: [배음비, 볼륨비, 길이비, 파형] ── */
  var VOICES = {
    box:     { atk: 0.004, parts: [[1, 1, 1, "sine"], [2, 0.24, 0.55, "sine"], [3.01, 0.09, 0.34, "triangle"], [4.2, 0.04, 0.12, "sine"]] },   /* 오르골 쇠 */
    celesta: { atk: 0.012, parts: [[1, 1, 1, "triangle"], [2, 0.2, 0.5, "sine"], [3, 0.06, 0.28, "sine"]] },                                     /* 첼레스타 */
    piano:   { atk: 0.008, parts: [[1, 1, 1, "triangle"], [2, 0.34, 0.52, "sine"], [3, 0.12, 0.3, "sine"], [4.01, 0.05, 0.16, "sine"]] },       /* 듣기 편한 피아노 */
    harp:    { atk: 0.006, parts: [[1, 1, 1, "sine"], [2, 0.28, 0.45, "sine"], [3, 0.08, 0.22, "triangle"]] },                                  /* 수정 하프 */
    bowl:    { atk: 0.08,  parts: [[1, 1, 1, "sine"], [1.004, 0.5, 1, "sine"], [2.71, 0.16, 0.5, "sine"], [5.18, 0.05, 0.24, "sine"]] }          /* 노래하는 그릇 */
  };

  /* ── 5곡: 숲안개·자장가·깊은숨·달빛피아노·고요한전망 ──
     root·scale = 조(음계 간격), step = 한 스텝(8분음표) ms, spb = 한 마디 스텝 수,
     chords = 화음별 {b: 베이스 반음, t: 위쪽 화음 반음들}, prog = 마디별 화음 번호,
     mel = 스텝별 음계 번호(-1 쉼), mv/md/mg = 멜로디 음색·길이·세기, arp = 잔잔한 반주, pad = 바닥 울림 */
  var TRACKS = [
    { /* 1. 숲안개 속삭임 — D 장조 펜타토닉, 오르골 + 낮은 안개 패드, 16마디(약 51초) */
      n: "숲안개 속삭임", root: 62, scale: [0, 2, 4, 7, 9], step: 400, spb: 8, echo: 0.40, gap: 2.2,
      chords: [{ b: 0, t: [4, 7, 12, 14] }, { b: 9, t: [9, 12, 16, 19] }, { b: 5, t: [5, 9, 12, 14] }, { b: 7, t: [7, 12, 14, 16] }],
      prog: [0, 0, 1, 1, 2, 2, 3, 3, 0, 0, 1, 2, 3, 1, 2, 3],
      mv: "box", md: 2.0, mg: 0.17,
      bass: { v: "harp", g: 0.11, dur: 3.0, oct: -12 },
      arp: { steps: [0, 4], seq: [1, 3], v: "harp", g: 0.045, dur: 1.8, oct: 0 },
      pad: { g: 0.042, oct: -12, atk: 0.9 },
      shim: { p: 0.10, g: 0.014, v: "harp" },
      mel: [
        5, -1, 7, -1, 8, -1, 7, -1,
        5, -1, 4, -1, 2, -1, -1, -1,
        5, -1, 6, 7, 8, -1, 7, -1,
        6, -1, 5, -1, 4, -1, -1, -1,
        3, -1, 5, -1, 7, -1, 6, -1,
        5, -1, 4, -1, 3, -1, -1, -1,
        4, -1, 6, -1, 7, -1, 8, -1,
        7, -1, 6, 5, -1, -1, -1, -1,
        8, -1, 7, -1, 5, -1, 7, -1,
        6, -1, 5, -1, 2, -1, -1, -1,
        5, 6, 7, -1, 8, -1, 7, 6,
        5, -1, 4, 3, -1, 2, -1, -1,
        3, -1, 4, -1, 6, -1, 7, -1,
        5, -1, 7, -1, 8, 7, 5, -1,
        4, -1, 6, -1, 5, -1, 3, -1,
        4, 5, 6, 7, -1, -1, -1, -1
      ]
    },
    { /* 2. 자장가 — C 장조, 6/8 흔들림, 첼레스타 + 하프, 16마디(약 41초) */
      n: "자장가", root: 60, scale: [0, 2, 4, 5, 7, 9, 11], step: 430, spb: 6, echo: 0.43, gap: 2.4,
      chords: [{ b: 0, t: [0, 4, 7, 12] }, { b: 9, t: [9, 12, 16, 21] }, { b: 5, t: [5, 9, 12, 17] }, { b: 7, t: [7, 11, 14, 19] }, { b: 2, t: [2, 5, 9, 14] }, { b: 4, t: [4, 7, 11, 16] }],
      prog: [0, 0, 1, 1, 2, 2, 3, 3, 0, 0, 5, 1, 2, 3, 0, 0],
      mv: "celesta", md: 1.9, mg: 0.21,
      bass: { v: "harp", g: 0.10, dur: 3.4, oct: -12 },
      arp: { steps: [2, 5], seq: [1, 2], v: "harp", g: 0.04, dur: 1.6, oct: 0 },
      pad: { g: 0.032, oct: -12, atk: 0.8 },
      shim: { p: 0.05, g: 0.012, v: "celesta" },
      mel: [
        9, 8, 7, -1, -1, -1,
        4, 5, 7, 9, -1, -1,
        8, 7, 5, -1, -1, -1,
        2, 4, 5, 4, -1, -1,
        10, 9, 8, 7, -1, -1,
        5, 7, 8, 7, -1, -1,
        6, 8, 9, 11, -1, -1,
        11, 9, 8, -1, -1, -1,
        7, -1, 9, 8, 7, -1,
        4, 5, 7, -1, -1, -1,
        6, 7, 6, 4, -1, -1,
        5, 8, 9, 7, -1, -1,
        10, 9, 8, -1, 5, -1,
        8, 9, 8, 6, 4, -1,
        7, 9, 8, 7, 4, -1,
        0, -1, -1, -1, -1, -1
      ]
    },
    { /* 3. 깊은 숨 — A 도리안 펜타토닉, 아주 느린 그릇 소리 + 숨 쉬는 패드와 저음, 10마디(약 56초) */
      n: "깊은 숨", root: 57, scale: [0, 2, 3, 7, 10], step: 700, spb: 8, echo: 0.68, gap: 3.4,
      chords: [{ b: 0, t: [0, 3, 7, 10, 14] }, { b: 8, t: [8, 12, 15, 19] }, { b: 3, t: [3, 7, 10, 14] }, { b: 7, t: [7, 10, 14, 17] }],
      prog: [0, 0, 1, 1, 2, 3, 0, 0, 1, 3],
      mv: "bowl", md: 4.8, mg: 0.15,
      pad: { g: 0.05, oct: -12, atk: 1.6 },
      drone: { midi: 33, g: 0.05, dur: 15, every: 4 },
      shim: { p: 0.08, g: 0.013, v: "harp" },
      mel: [
        5, -1, -1, -1, -1, -1, -1, -1,
        -1, -1, -1, -1, 8, -1, -1, -1,
        7, -1, -1, -1, -1, -1, -1, -1,
        -1, -1, -1, -1, 6, -1, -1, -1,
        5, -1, -1, -1, 8, -1, -1, -1,
        9, -1, -1, -1, -1, -1, -1, -1,
        10, -1, -1, -1, 8, -1, -1, -1,
        -1, -1, -1, -1, 7, -1, -1, -1,
        8, -1, -1, -1, 9, -1, -1, -1,
        6, -1, -1, -1, -1, -1, -1, -1
      ]
    },
    { /* 4. 달빛 피아노 — C 장조, 왼손 아르페지오 + 오른손 멜로디, 16마디(약 42초) */
      n: "달빛 피아노", root: 60, scale: [0, 2, 4, 5, 7, 9, 11], step: 330, spb: 8, echo: 0.33, gap: 1.8,
      chords: [{ b: 0, t: [0, 4, 7, 12] }, { b: 9, t: [9, 12, 16, 21] }, { b: 5, t: [5, 9, 12, 17] }, { b: 7, t: [7, 11, 14, 19] }, { b: 4, t: [4, 7, 11, 16] }, { b: 2, t: [2, 5, 9, 14] }],
      prog: [0, 1, 2, 3, 0, 4, 2, 3, 0, 1, 5, 3, 2, 0, 5, 3],
      mv: "piano", md: 1.5, mg: 0.25,
      bass: { v: "piano", g: 0.095, dur: 2.4, oct: -12 },
      arp: { steps: [0, 1, 2, 3, 4, 5, 6, 7], seq: [0, 1, 2, 3, 2, 1, 0, 1], v: "piano", g: 0.095, dur: 1.5, oct: -12 },
      shim: { p: 0.04, g: 0.011, v: "harp" },
      mel: [
        7, -1, 9, -1, 11, -1, 9, -1,
        8, 9, 7, -1, 5, -1, -1, -1,
        5, -1, 7, 8, 10, -1, 9, 8,
        7, -1, 6, 4, -1, -1, -1, -1,
        11, -1, 12, -1, 11, 9, 7, -1,
        9, -1, 11, 9, -1, 6, -1, -1,
        8, -1, 10, -1, 12, -1, 10, 9,
        8, -1, 11, -1, 9, 8, 7, -1,
        7, -1, 9, 11, -1, 12, 11, 9,
        8, -1, 9, -1, 7, -1, 5, -1,
        6, -1, 8, 9, 8, -1, 6, -1,
        8, 9, 11, 9, 8, 7, 4, -1,
        10, -1, 12, -1, 11, 9, 8, -1,
        7, -1, 9, 8, 7, -1, 5, -1,
        6, 8, 9, 8, 6, -1, 5, 6,
        8, -1, 4, -1, 2, -1, -1, -1
      ]
    },
    { /* 5. 고요한 전망 — G 장조 펜타토닉(높은 음역), 수정 하프 + 반짝임 + 넓은 패드, 12마디(약 44초) */
      n: "고요한 전망", root: 67, scale: [0, 2, 4, 7, 9], step: 460, spb: 8, echo: 0.46, gap: 2.4,
      chords: [{ b: 0, t: [4, 7, 12, 14] }, { b: 5, t: [5, 9, 14, 16] }, { b: 9, t: [9, 12, 16, 19] }, { b: 7, t: [7, 12, 14, 17] }, { b: 2, t: [2, 5, 9, 14] }],
      prog: [0, 1, 2, 3, 0, 1, 2, 4, 0, 1, 2, 3],
      mv: "harp", md: 2.2, mg: 0.17,
      bass: { v: "harp", g: 0.10, dur: 3.2, oct: -12 },
      arp: { steps: [0, 2, 4, 6], seq: [0, 2, 3, 1], v: "harp", g: 0.042, dur: 1.9, oct: 0 },
      pad: { g: 0.036, oct: -12, atk: 0.9 },
      shim: { p: 0.13, g: 0.017, v: "celesta" },
      mel: [
        5, -1, 7, -1, 8, -1, 7, -1,
        5, -1, 6, -1, 5, 4, -1, -1,
        4, -1, 5, 6, 7, -1, 5, -1,
        3, 4, 5, -1, 3, -1, 2, -1,
        8, -1, 7, 5, -1, 7, -1, -1,
        6, -1, 5, -1, 4, -1, 5, 6,
        7, -1, 8, 7, 5, -1, 4, -1,
        5, 6, 4, -1, 2, -1, -1, -1,
        5, -1, 6, 7, 8, -1, 7, 6,
        5, -1, 4, 3, -1, 4, 5, -1,
        5, 7, 8, 9, 8, 7, 5, -1,
        3, 4, 5, 4, 3, -1, 2, -1
      ]
    }
  ];

  /* ── 소리 상자 ── */
  var ctx = null, master = null, send = null, echo = null, comp = null;
  var timer = null, playing = false, started = false;
  var mute = (function () { try { return localStorage.getItem("mtBgm") === "off"; } catch (_) { return false; } })();
  var cur = -1, tr = null, stepIdx = 0, stepAt = 0;

  function ensure() {
    if (ctx) return true;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
      master.connect(comp); comp.connect(ctx.destination);
      /* 달빛 울림: 짧은 되울림 한 줄 */
      echo = ctx.createDelay(1.2); echo.delayTime.value = 0.42;
      var fb = ctx.createGain(); fb.gain.value = 0.3;
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
      send = ctx.createGain(); send.gain.value = 1;
      var wet = ctx.createGain(); wet.gain.value = 0.26;
      send.connect(echo); echo.connect(lp); lp.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(master);
      return true;
    } catch (e) { ctx = null; return false; }
  }

  function freq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function tone(vname, midi, t, dur, gain) {
    if (!ctx) return;
    var V = VOICES[vname] || VOICES.harp;
    var f = freq(midi), atk = Math.min(V.atk, dur * 0.25);
    for (var i = 0; i < V.parts.length; i++) {
      var pt = V.parts[i], dd = Math.max(0.1, dur * pt[2]), gg = Math.max(0.0004, gain * pt[1]);
      if (f * pt[0] > 12000) continue;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = pt[3]; o.frequency.value = f * pt[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gg, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dd);
      o.connect(g); g.connect(master); g.connect(send);
      o.start(t); o.stop(t + dd + 0.05);
    }
  }

  /* 천천히 부풀었다 잦아드는 패드 (숨결) */
  function padNote(midi, t, dur, gain, atk) {
    if (!ctx) return;
    var f = freq(midi); atk = Math.min(atk || 0.9, dur * 0.4); var rel = Math.min(2.4, dur * 0.4);
    var parts = [[1, 1, "sine"], [1.005, 0.55, "sine"], [2, 0.07, "sine"]];
    if (f * 0.5 >= 55) parts.push([0.5, 0.3, "triangle"]);
    for (var i = 0; i < parts.length; i++) {
      var pt = parts[i], gg = Math.max(0.0004, gain * pt[1]);
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = pt[2]; o.frequency.value = f * pt[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gg, t + atk);
      g.gain.setValueAtTime(gg, t + Math.max(atk, dur - rel));
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); g.connect(send);
      o.start(t); o.stop(t + dur + 0.05);
    }
  }

  function barSec(T) { return T.spb * T.step / 1000; }
  function degMidi(T, d) { var sc = T.scale, L = sc.length; return T.root + Math.floor(d / L) * 12 + sc[d % L]; }

  function scheduleStep(T, i, t) {
    var bar = Math.floor(i / T.spb), s = i % T.spb;
    var ch = T.chords[T.prog[bar % T.prog.length]];
    var d = T.mel[i];
    if (d >= 0) tone(T.mv, degMidi(T, d), t, T.md, T.mg);
    if (s === 0) {
      if (T.bass) tone(T.bass.v, T.root + ch.b + T.bass.oct, t, T.bass.dur, T.bass.g);
      if (T.pad) for (var k = 0; k < ch.t.length; k++) padNote(T.root + ch.t[k] + T.pad.oct, t, barSec(T) * 1.12, T.pad.g, T.pad.atk);
      if (T.drone && bar % T.drone.every === 0) padNote(T.drone.midi, t, T.drone.dur, T.drone.g, 2.5);
    }
    if (T.arp) {
      var ai = T.arp.steps.indexOf(s);
      if (ai >= 0) {
        var toff = ch.t[T.arp.seq[ai % T.arp.seq.length] % ch.t.length];
        tone(T.arp.v, T.root + toff + T.arp.oct, t, T.arp.dur, T.arp.g);
      }
    }
    if (T.shim && Math.random() < T.shim.p) tone(T.shim.v, degMidi(T, T.scale.length * 2 + (Math.random() * T.scale.length | 0)), t, 2.6, T.shim.g);
  }

  function pick() {
    var i;
    do { i = Math.random() * TRACKS.length | 0; } while (TRACKS.length > 1 && i === cur);
    cur = i; return TRACKS[i];
  }

  function startTrack(T, at) {
    tr = T; stepIdx = 0; stepAt = at;
    if (echo) { try { echo.delayTime.setTargetAtTime(T.echo, ctx.currentTime, 0.4); } catch (_) { echo.delayTime.value = T.echo; } }
  }

  /* 앞을 조금 내다보며 스텝을 예약한다 (타이머 흔들림에 강함) */
  function tick() {
    if (!ctx || !playing || !tr) return;
    var horizon = ctx.currentTime + 0.14, guard = 0;
    while (stepAt < horizon && guard++ < 400) {
      if (stepIdx >= tr.mel.length) {                 /* 곡 끝 → 여운을 두고 다른 곡 (이전 'ended' 때와 같음) */
        stepAt += (tr.gap || 2.2);
        startTrack(pick(), stepAt);
        continue;
      }
      scheduleStep(tr, stepIdx, stepAt);
      stepAt += tr.step / 1000;
      stepIdx++;
    }
  }

  function fade(to, ms) {
    if (!master) return;
    var t = ctx.currentTime, g = master.gain;
    try {
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
      else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
      g.linearRampToValueAtTime(to, t + ms / 1000);
    } catch (_) {}
  }

  function ui() {
    b.classList.toggle("mute", mute);
    b.classList.toggle("play", !mute && playing);
    b.setAttribute("aria-pressed", mute ? "true" : "false");
    b.setAttribute("aria-label", mute ? "배경 음악 켜기" : "배경 음악 끄기");
  }

  function play() {
    if (mute) return;
    if (!ensure()) return;
    try { if (ctx.state === "suspended") ctx.resume(); } catch (_) {}
    if (!tr) startTrack(pick(), ctx.currentTime + 0.06);
    else if (stepAt < ctx.currentTime) stepAt = ctx.currentTime + 0.06;
    playing = true;
    fade(VOL, 1500);
    if (!timer) timer = setInterval(tick, 40);
    tick();
    ui();
  }

  function pause() {
    playing = false;
    if (timer) { clearInterval(timer); timer = null; }
    if (ctx) { try { if (ctx.state === "running") ctx.suspend(); } catch (_) {} }
    ui();
  }

  function first(e) {
    if (started || (e.target.closest && e.target.closest("#bgmBtn"))) return;
    started = true;
    play();
  }
  ["pointerdown", "keydown", "touchend"].forEach(function (k) { addEventListener(k, first, { capture: true, passive: true }); });

  b.addEventListener("click", function () {
    mute = !mute;
    try { localStorage.setItem("mtBgm", mute ? "off" : "on"); } catch (_) {}
    started = true;
    if (mute) { fade(0, 400); setTimeout(function () { if (mute) pause(); }, 420); }
    else play();
    ui();
  });

  document.addEventListener("visibilitychange", function () {
    if (!ctx || mute) return;
    if (document.hidden) pause();
    else if (started) play();
  });

  ui();
})();
