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
  var GAP = 0.5; // keep a word lit this long after it ends, so pauses do not flicker
  var curWord = null, curLine = null, raf = 0;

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
    var w = find(words, t);
    if (w && t > w.e + GAP) w = null;
    curWord = mark(curWord, w, 'now');
    var l = find(lines, t);
    if (l && t > l.e + GAP) l = null;
    curLine = mark(curLine, l, 'now-line');
  }
  function loop() { tick(); raf = audio.paused ? 0 : requestAnimationFrame(loop); }
  function start() { if (!raf) raf = requestAnimationFrame(loop); }

  audio.addEventListener('play', start);
  audio.addEventListener('playing', start);
  ['pause', 'seeked', 'timeupdate', 'ended'].forEach(function (ev) { audio.addEventListener(ev, tick); });

  // Click a word (or a line) to jump there.
  box.addEventListener('click', function (ev) {
    var wEl = ev.target.closest('.w');
    var lEl = ev.target.closest('.dl');
    var t = wEl ? parseFloat(wEl.dataset.s) : lEl && lEl.dataset.start ? parseFloat(lEl.dataset.start) : null;
    if (t === null) return;
    audio.currentTime = Math.max(0, t - 0.05);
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
