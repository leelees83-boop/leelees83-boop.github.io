/* tts.js — 한밤타로 "타로 읽어주기" (2026-12-28 님 작업지시서)
   기기에 들어 있는 기본 음성(window.speechSynthesis)만 씀 → 서버·유료 API 없음, 글이 밖으로 안 나감.
   - 한국어 목소리 자동 선택(ko-KR → ko), 목소리 목록이 늦게 오면 voiceschanged 때 다시 고름.
   - 차분한 밤 라디오 느낌: 속도 0.92, 톤 0.96.
   - 긴 글이 폰 크롬·사파리에서 중간에 끊기는 문제: 문장 단위(150자 이하)로 나눠 차례로 읽고, 문단 사이 350ms 쉼.
   - 일시정지는 브라우저 pause() 대신 "지금 문장 번호 기억 → 이어 듣기 때 그 문장부터" (안드로이드 pause 버그 피함).
   - 읽는 동안 배경 음악을 낮춤(hbBgmDuck), 멈추면 원래대로.
   - 페이지를 떠나거나 화면이 숨으면 바로 멈춤. */
(function () {
  "use strict";
  if (window.HBTts) return;
  var S = window.speechSynthesis, U = window.SpeechSynthesisUtterance;
  var ok = !!(S && U);
  var RATE = 0.92, PITCH = 0.96, MAX = 150, PGAP = 350, SGAP = 60;
  var voice = null, q = [], idx = 0, tok = 0, cb = null, state = "idle", timer = 0;

  function pickVoice() {
    if (!ok) return;
    var vs = [];
    try { vs = S.getVoices() || []; } catch (_) {}
    var ko = vs.filter(function (v) { return /^ko[-_]KR/i.test(v.lang || ""); });
    if (!ko.length) ko = vs.filter(function (v) { return /^ko\b/i.test(v.lang || ""); });
    /* 같은 한국어라도 기기에 저장된(인터넷 안 쓰는) 목소리를 먼저 */
    ko.sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
    voice = ko[0] || null;
  }
  if (ok) {
    pickVoice();
    try { S.addEventListener("voiceschanged", pickVoice); } catch (_) { S.onvoiceschanged = pickVoice; }
    /* 앞 페이지에서 남은 소리가 있으면 정리 */
    try { S.cancel(); } catch (_) {}
  }

  /* 읽기 좋게 다듬기: 태그·이모지·장식 기호 빼고, 가운데점은 쉼표로 */
  function clean(t) {
    t = String(t || "");
    t = t.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|h\d|div|section)>/gi, "\n\n").replace(/<[^>]+>/g, " ");
    t = t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    try { t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, ""); } catch (_) {}
    t = t.replace(/[✦✧★☆✩✪✫✬✭✮✯✰❖◆◇◈●○◎◉■□▪▫▶▷◀◁♥♡♪♫☾☽☀︎]/g, "");
    t = t.replace(/[—–―]+/g, ", ").replace(/~{2,}|-{2,}|_{2,}|={2,}|\*{1,}|#{1,}|`+/g, " ");
    t = t.replace(/\s*[·•∙ㆍ]\s*/g, ", ");
    t = t.replace(/\.{3,}|…+/g, ". ");
    t = t.replace(/[「」『』《》〈〉【】\[\]{}<>|\\/^]/g, " ");
    t = t.replace(/\s*,\s*(,\s*)+/g, ", ").replace(/[ \t]+/g, " ").replace(/ +([,.!?])/g, "$1").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n");
    return t.trim();
  }

  /* 문단 → 문장 → 150자 이하 조각. 문단 끝 조각은 쉼이 길다 */
  function split(t) {
    var out = [];
    clean(t).split(/\n{2,}|\n/).forEach(function (p) {
      p = p.replace(/^[\s,.]+/, "").trim();
      if (!p) return;
      var ss = p.match(/[^.!?。？！]+[.!?。？！]*["'”’)]*\s*/g) || [p];
      var part = [];
      ss.forEach(function (s) {
        s = s.trim(); if (!s) return;
        while (s.length > MAX) {
          var cut = s.lastIndexOf(", ", MAX);
          if (cut < MAX * 0.4) cut = s.lastIndexOf(" ", MAX);
          if (cut < MAX * 0.4) cut = MAX;
          part.push(s.slice(0, cut + 1).trim()); s = s.slice(cut + 1).trim();
        }
        if (s && !/^[,.\s!?]+$/.test(s)) part.push(s);
      });
      part.forEach(function (s, i) { out.push({ t: s, gap: i === part.length - 1 ? PGAP : SGAP }); });
    });
    return out;
  }

  function emit(s) {
    state = s;
    if (cb) { try { cb(s, s === "end" ? q.length : Math.min(idx + 1, q.length), q.length); } catch (_) {} }
  }
  function duck(on) { try { if (window.hbBgmDuck) window.hbBgmDuck(on); } catch (_) {} }

  function speakAt(i, my) {
    if (my !== tok) return;
    if (i >= q.length) { idx = q.length; duck(false); emit("end"); state = "idle"; return; }
    idx = i;
    var u = new U(q[i].t);
    u.lang = (voice && voice.lang) || "ko-KR";
    if (voice) u.voice = voice;
    u.rate = RATE; u.pitch = PITCH; u.volume = 1;
    u.onend = function () { if (my !== tok) return; clearTimeout(timer); timer = setTimeout(function () { speakAt(i + 1, my); }, q[i].gap); };
    u.onerror = function (e) {
      if (my !== tok) return;
      var er = e && e.error;
      if (er === "interrupted" || er === "canceled") return;   /* 우리가 멈춘 것 */
      tok++; duck(false); emit("error"); state = "idle";
    };
    emit("play");
    try { S.speak(u); } catch (_) { tok++; duck(false); emit("error"); state = "idle"; }
  }

  function halt() { tok++; clearTimeout(timer); try { S.cancel(); } catch (_) {} }

  function play(text, onState) {
    if (!ok) return false;
    if (state !== "idle") stop();
    q = split(text);
    if (!q.length) return false;
    if (!voice) pickVoice();
    cb = onState || null; idx = 0;
    halt();
    duck(true);
    var my = tok;
    speakAt(0, my);
    return true;
  }
  function pause() {
    if (!ok || state !== "play") return;
    halt(); duck(false); emit("pause");
  }
  function resume() {
    if (!ok || state !== "pause") return;
    halt(); duck(true);
    speakAt(idx, tok);
  }
  function stop() {
    if (!ok) return;
    var was = state;
    halt(); duck(false);
    q = []; idx = 0;
    if (was !== "idle") emit("stop");
    state = "idle"; cb = null;
  }

  var bye = function () { if (state !== "idle") stop(); else if (ok) { try { S.cancel(); } catch (_) {} } };
  addEventListener("pagehide", bye);
  addEventListener("beforeunload", bye);
  document.addEventListener("visibilitychange", function () { if (document.hidden) bye(); });

  window.HBTts = {
    ok: ok,
    play: play, pause: pause, resume: resume, stop: stop,
    state: function () { return state; },
    _split: split, _clean: clean
  };
})();
