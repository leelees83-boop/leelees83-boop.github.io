/* bgm.js — 한밤타로 배경 음악 (2026-12-27 교체: 합성 오르골 → 사용자가 고른 MP3 5곡).
   곡·허락: assets/bgm/ — Scott Buckley 4곡(CC BY 4.0, 출처 표기 필수), Universfield 1곡(Pixabay Content License).
   출처는 서비스 소개(about.html)와 index 바닥글에 적었다.
   - 처음엔 꺼짐, 뽑기 카드 펼침을 처음 만질 때 5곡 중 하나 무작위, 한 곡이 끝나면 다른 곡. 브라우저 규칙상 첫 터치/클릭 때 시작.
   - 파일은 재생할 때만 받는다(preload none) → 첫 화면 그리기를 막지 않음.
   - 끄기 상태는 기기에 기억(mtBgm). 버튼 모양·aria·볼륨(0.45)·페이드는 이전과 같다. */
/* 2026-12-27 대표님 "음악 한번 켜지면 수동 끄기 전까지 홈피 어딜 가도 음악 나오게":
   - 모든 페이지에 붙음(tabs.js가 이 파일을 불러 줌, 버튼이 없는 페이지엔 같은 모양 버튼을 만들어 붙임).
   - 듣던 곡과 위치를 이 탭에 기억(sessionStorage mtBgmPos) → 다른 페이지로 가도 그 곡 그 자리부터 이어서.
   - 새 페이지에서 브라우저가 소리 자동 재생을 막으면, 화면 어디든 처음 만질 때 바로 이어짐. */
(function () {
  "use strict";
  if (window.__hbBgm) return; window.__hbBgm = 1;
  var b = document.getElementById("bgmBtn");
  if (!b) {
    var st = document.createElement("style");
    st.textContent = ".bgm{position:fixed;right:14px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:200;width:42px;height:42px;border-radius:50%;border:1px solid rgba(243,220,154,.55);background:rgba(25,12,52,.72);color:#f3dc9a;display:grid;place-items:center;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent;box-shadow:0 2px 10px rgba(0,0,0,.35)}@media(min-width:720px){.bgm{bottom:20px}}.bgm svg{width:20px;height:20px}.bgm .off{display:none}.bgm.mute .on{display:none}.bgm.mute .off{display:block}.bgm.play .on{animation:bgmP 2.4s ease-in-out infinite}@keyframes bgmP{50%{opacity:.55}}";
    document.head.appendChild(st);
    b = document.createElement("button");
    b.className = "bgm mute"; b.id = "bgmBtn"; b.type = "button";
    b.setAttribute("aria-label", "배경 음악 켜기"); b.setAttribute("aria-pressed", "true");
    b.innerHTML = '<svg class="on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg><svg class="off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
    document.body.appendChild(b);
  }
  var POSK = "mtBgmPos";
  var pos = (function () { try { return JSON.parse(sessionStorage.getItem(POSK) || "null"); } catch (_) { return null; } })();
  var VOL = 0.45, BASE = "/hanbam-tarot/assets/bgm/";
  var TRACKS = ["undertow.mp3", "snowfall.mp3", "there-is-a-place.mp3", "the-long-dark.mp3", "mystical-piano.mp3"];
  /* 2026-12-27 대표님: 처음엔 꺼진 채로 → 뽑기에서 카드 펼침을 손으로 처음 만질 때 켜짐(hbBgmKick).
     한 번 버튼으로 켜거나 끄면 그 선택을 기억(mtBgm on/off). 켜 둔 사람은 다음부터 첫 터치에 바로 켜짐. */
  var pref = (function () { try { return localStorage.getItem("mtBgm"); } catch (_) { return null; } })();
  var mute = pref !== "on";
  var au = null, cur = -1, playing = false, started = false, fadeT = null;

  function pick() {
    var i;
    do { i = Math.random() * TRACKS.length | 0; } while (TRACKS.length > 1 && i === cur);
    cur = i; return BASE + TRACKS[i];
  }

  function savePos() {
    if (!au || cur < 0) return;
    try { sessionStorage.setItem(POSK, JSON.stringify({ i: cur, t: Math.floor(au.currentTime || 0) })); } catch (_) {}
  }
  function ensure() {
    if (au) return au;
    au = new Audio();
    au.preload = pos ? "metadata" : "none";
    var lastSave = 0;
    au.addEventListener("timeupdate", function () { var n = Date.now(); if (playing && n - lastSave > 1500) { lastSave = n; savePos(); } });
    au.volume = 0;
    au.addEventListener("ended", function () {           /* 곡 끝 → 잠깐 쉬고 다른 곡 */
      if (!playing) return;
      setTimeout(function () { if (playing && !mute) { au.src = pick(); savePos(); go(); } }, 1800);
    });
    au.addEventListener("error", function () {           /* 한 곡이 안 열리면 다른 곡으로 한 번 */
      if (playing && !mute && !au.__retry) { au.__retry = 1; au.src = pick(); go(); }
    });
    au.addEventListener("playing", function () { au.__retry = 0; });
    if (pos && pos.i >= 0 && pos.i < TRACKS.length) { cur = pos.i; au.src = BASE + TRACKS[cur] + (pos.t > 1 ? "#t=" + pos.t : ""); }
    else au.src = pick();
    pos = null;
    return au;
  }

  function fade(to, ms, done) {
    if (!au) return;
    clearInterval(fadeT);
    var from = au.volume, t0 = Date.now();
    fadeT = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      try { au.volume = from + (to - from) * k; } catch (_) {}
      if (k >= 1) { clearInterval(fadeT); fadeT = null; if (done) done(); }
    }, 40);
  }

  function ui() {
    b.classList.toggle("mute", mute);
    b.classList.toggle("play", !mute && playing);
    b.setAttribute("aria-pressed", mute ? "true" : "false");
    b.setAttribute("aria-label", mute ? "배경 음악 켜기" : "배경 음악 끄기");
  }

  function go() {
    var p;
    try { p = au.play(); } catch (_) {}
    if (p && p.catch) p.catch(function () { playing = false; started = false; ui(); });
  }

  function play(quick) {
    if (mute) return;
    ensure();
    playing = true;
    go();
    fade(duckOn ? DUCK : VOL, quick ? 700 : 1500);
    ui();
  }

  function pause() {
    playing = false;
    if (au) { clearInterval(fadeT); try { au.pause(); } catch (_) {} }
    ui();
  }

  function first(e) {
    if (started || pref !== "on" || (e.target.closest && e.target.closest("#bgmBtn"))) return;
    started = true;
    play();
  }
  window.hbBgmKick = function () {
    if (pref === "off" || (playing && !mute)) return;
    if (pref === null) { mute = false; pref = "on"; try { localStorage.setItem("mtBgm", "on"); } catch (_) {} }
    started = true;
    play();
  };
  /* 2026-12-28 님 "타로 읽어주기": 읽는 동안 배경 음악을 살짝 낮춤(0.45 → 0.10), 멈추면 원래대로.
     재생·위치 기억(mtBgmPos)·수동 끄기(mtBgm)는 그대로. 꺼져 있으면 아무것도 안 함. */
  var DUCK = 0.10, duckOn = false;
  window.hbBgmDuck = function (on) {
    duckOn = !!on;
    if (!au || mute || !playing) return;
    fade(duckOn ? DUCK : VOL, duckOn ? 500 : 900);
  };
  ["pointerdown", "keydown", "touchend"].forEach(function (k) { addEventListener(k, first, { capture: true, passive: true }); });

  b.addEventListener("click", function () {
    mute = !mute;
    pref = mute ? "off" : "on";
    try { localStorage.setItem("mtBgm", pref); } catch (_) {}
    started = true;
    if (mute) { playing = false; fade(0, 400, function () { if (mute && au) { try { au.pause(); } catch (_) {} } }); }
    else play();
    ui();
  });

  addEventListener("pagehide", function () {
    if (mute) { try { sessionStorage.removeItem(POSK); } catch (_) {} return; }
    if (au && au.currentTime > 0) savePos();   /* 아직 못 틀었으면 받아 둔 자리를 그대로 둠 */
  });
  /* 켜 둔 상태로 다른 페이지에 오면 바로 이어 재생을 시도(막히면 첫 터치 때 first()가 이어 줌) */
  /* 화면을 다 그린 뒤에 이어 틀기(음악 받기가 그림 받기를 늦추지 않게) */
  if (pref === "on" && pos) {
    started = true;
    var resume = function () { setTimeout(function () { if (!mute) play(true); }, 150); };
    if (document.readyState === "complete") resume(); else addEventListener("load", resume, { once: true });
  }

  document.addEventListener("visibilitychange", function () {
    if (!au || mute) return;
    if (document.hidden) pause();
    else if (started) play();
  });

  ui();
})();
