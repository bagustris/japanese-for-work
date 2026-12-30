// Highlights the word being spoken in a .dialogue transcript while the lesson audio plays.
// Words are <span class="w" data-s data-e> (seconds) produced by tools/align_words.py.
// Runs after audio-embed.js, which swaps the mp3 link for an <audio> element.
document.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.dialogue');
  var audio = document.querySelector('audio');
  if (!box || !audio) return;

  var words = Array.prototype.map.call(box.querySelectorAll('.w'), function (el) {
    return { el: el, s: parseFloat(el.dataset.s), e: parseFloat(el.dataset.e) };
  });
  var lines = Array.prototype.map.call(box.querySelectorAll('.dl[data-start]'), function (el) {
    var ws = el.querySelectorAll('.w'), e = 0;
    for (var i = 0; i < ws.length; i++) e = Math.max(e, parseFloat(ws[i].dataset.e));
    return { el: el, s: parseFloat(el.dataset.start), e: e };
  });
  lines.forEach(function (l, i) { // where Repeat line turns back: just after the line, before the next one
    l.stop = Math.min(l.e + 0.3, i + 1 < lines.length ? lines[i + 1].s - 0.02 : Infinity);
  });
  var GAP = 0.5; // keep a word lit this long after it ends, so pauses do not flicker
  var LEAD = 0.05; // start a line this much early
  var curWord = null, curLine = null, raf = 0;
  var lastLine = null, userScroll = 0; // for keeping the spoken line in view
  var repeat = false, repLine = null;  // for Repeat line

  // Last item with s <= t (items are in time order).
  function find(list, t) {
    var lo = 0, hi = list.length - 1, ans = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (list[mid].s <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return ans < 0 ? null : list[ans];
  }
  function mark(prev, next, cls) {
    if (prev === next) return next;
    if (prev) prev.el.classList.remove(cls);
    if (next) next.el.classList.add(cls);
    return next;
  }
  function tick() {
    var t = audio.currentTime;
    if (repeat && !audio.paused && repLine && t > repLine.stop) t = audio.currentTime = Math.max(0, repLine.s - LEAD);
    var w = find(words, t);
    if (w && t > w.e + GAP) w = null;
    curWord = mark(curWord, w, 'now');
    var l = find(lines, t);
    if (l && t > l.e + GAP) l = null;
    curLine = mark(curLine, l, 'now-line');
    if (repeat && !repLine && l && t < l.stop) repLine = l;
    if (l && l !== lastLine) {
      if (!audio.paused) follow(l);
      lastLine = l;
    }
  }
  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }
  // Scroll to the spoken line, but only for a reader who is following along: not right after
  // scrolling by hand, and not when both the previous line and the player are out of view.
  function follow(l) {
    if (Date.now() - userScroll < 3000) return;
    if (visible(audio) || (lastLine && visible(lastLine.el))) l.el.scrollIntoView({ block: 'nearest' });
  }
  ['wheel', 'touchmove'].forEach(function (ev) {
    window.addEventListener(ev, function () { userScroll = Date.now(); }, { passive: true });
  });
  function loop() { tick(); raf = audio.paused ? 0 : requestAnimationFrame(loop); }
  function start() { if (!raf) raf = requestAnimationFrame(loop); }

  audio.addEventListener('play', start);
  audio.addEventListener('playing', start);
  ['pause', 'seeked', 'timeupdate', 'ended'].forEach(function (ev) { audio.addEventListener(ev, tick); });

  // A jump out of the repeated line ends its repeat; the next line that starts takes over.
  audio.addEventListener('seeking', function () {
    var t = audio.currentTime;
    if (repLine && (t < repLine.s - 2 * LEAD || t > repLine.stop)) repLine = null;
  });

  // Practice row above the transcript: slow speed (remembered) and repeat line.
  var SLOW = 0.75, KEY = 'japanese-for-work-speed';
  var tools = document.createElement('div');
  tools.className = 'dl-tools';
  function toggle(label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', onClick);
    tools.appendChild(b);
    return b;
  }
  function setSpeed(rate) { audio.defaultPlaybackRate = audio.playbackRate = rate; }
  var slowBtn = toggle('0.75×', function () {
    var rate = audio.playbackRate === SLOW ? 1 : SLOW;
    setSpeed(rate);
    try { localStorage.setItem(KEY, rate); } catch (e) {}
  });
  slowBtn.setAttribute('aria-label', 'Slow speed, 0.75×');
  var repeatBtn = toggle('Repeat line', function () {
    repeat = !repeat;
    repLine = repeat ? find(lines, audio.currentTime) : null; // the line being spoken or just heard
    repeatBtn.setAttribute('aria-pressed', repeat);
  });
  audio.addEventListener('ratechange', function () { // also when changed in the player's own menu
    slowBtn.setAttribute('aria-pressed', audio.playbackRate === SLOW);
  });
  box.parentNode.insertBefore(tools, box);
  try { if (localStorage.getItem(KEY) === String(SLOW)) setSpeed(SLOW); } catch (e) {}

  // Click a word (or a line) to jump there.
  box.addEventListener('click', function (ev) {
    var sel = window.getSelection();
    if (ev.detail && sel && !sel.isCollapsed) return; // the mouse was selecting text
    var wEl = ev.target.closest('.w');
    var lEl = ev.target.closest('.dl');
    var t = wEl ? parseFloat(wEl.dataset.s) : lEl && lEl.dataset.start ? parseFloat(lEl.dataset.start) : null;
    if (t === null) return;
    if (repeat) repLine = lines.filter(function (l) { return l.el === lEl; })[0];
    audio.currentTime = Math.max(0, t - LEAD);
    var p = audio.play();
    if (p && p.catch) p.catch(function () {});
  });
  // Keyboard: Enter/Space on a focused line jumps to it.
  box.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var lEl = ev.target.closest && ev.target.closest('.dl[data-start]');
    if (!lEl || ev.target !== lEl) return;
    ev.preventDefault();
    lEl.click();
  });
});
