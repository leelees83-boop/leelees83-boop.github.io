/* bgm.js — 한밤타로 배경 음악 (2026-12-27 교체: 합성 오르골 → 사용자가 고른 MP3 5곡).
   곡·허락: assets/bgm/ — Scott Buckley 4곡(CC BY 4.0, 출처 표기 필수), Universfield 1곡(Pixabay Content License).
   출처는 서비스 소개(about.html)와 index 바닥글에 적었다.
   - 처음엔 꺼짐, 뽑기 카드 펼침을 처음 만질 때 5곡 중 하나 무작위, 한 곡이 끝나면 다른 곡. 브라우저 규칙상 첫 터치/클릭 때 시작.
   - 파일은 재생할 때만 받는다(preload none) → 첫 화면 그리기를 막지 않음.
   - 끄기 상태는 기기에 기억(mtBgm). 버튼 모양·aria·볼륨(0.45)·페이드는 이전과 같다. */
(function () {
  "use strict";
  var b = document.getElementById("bgmBtn");
  if (!b) return;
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

  function ensure() {
    if (au) return au;
    au = new Audio();
    au.preload = "none";
    au.volume = 0;
    au.addEventListener("ended", function () {           /* 곡 끝 → 잠깐 쉬고 다른 곡 */
      if (!playing) return;
      setTimeout(function () { if (playing && !mute) { au.src = pick(); go(); } }, 1800);
    });
    au.addEventListener("error", function () {           /* 한 곡이 안 열리면 다른 곡으로 한 번 */
      if (playing && !mute && !au.__retry) { au.__retry = 1; au.src = pick(); go(); }
    });
    au.addEventListener("playing", function () { au.__retry = 0; });
    au.src = pick();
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

  function play() {
    if (mute) return;
    ensure();
    playing = true;
    go();
    fade(VOL, 1500);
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
    if (pref === null) mute = false;
    started = true;
    play();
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

  document.addEventListener("visibilitychange", function () {
    if (!au || mute) return;
    if (document.hidden) pause();
    else if (started) play();
  });

  ui();
})();
