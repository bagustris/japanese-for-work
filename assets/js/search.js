(function () {
  var input = document.getElementById('search-input');
  var box = document.getElementById('search-results');
  var toggle = document.getElementById('nav-toggle');
  var sidebar = document.getElementById('sidebar');
  if (toggle) toggle.addEventListener('click', function () {
    var open = sidebar.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  function closeNav() { sidebar.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  if (sidebar) {
    sidebar.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) closeNav(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
  }
  if (!input || typeof lunr === 'undefined') return;

  var idx, docs = {}, loading;
  function load() {
    if (loading) return loading;
    loading = fetch(window.SEARCH_INDEX_URL).then(function (r) { return r.json(); }).then(function (data) {
      idx = lunr(function () {
        this.ref('url');
        this.field('title', { boost: 10 });
        this.field('content');
        data.forEach(function (d) { docs[d.url] = d; this.add(d); }, this);
      });
    });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function snippet(text, q) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean), lower = text.toLowerCase(), pos = -1;
    for (var i = 0; i < words.length && pos < 0; i++) pos = lower.indexOf(words[i]);
    if (pos < 0) return text.slice(0, 80);
    return (pos > 30 ? '…' : '') + text.slice(Math.max(0, pos - 30), pos + 70) + '…';
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function search() {
    var q = input.value.trim();
    if (!q) { box.hidden = true; return; }
    load().catch(function () { box.innerHTML = '<li class="none">Search unavailable</li>'; box.hidden = false; return null; }).then(function (ok) {
      if (!idx) return;
      var hits = [];
      try {
        hits = idx.search(q.split(/\s+/).map(function (w) { return w.replace(/[:^~*+\-]/g, '') ; }).filter(Boolean).map(function (w) { return '+' + w + '*'; }).join(' '));
      } catch (e) {}
      if (!hits.length) {  // Japanese text isn't tokenised by lunr: substring fallback
        var ql = q.toLowerCase();
        hits = Object.keys(docs).filter(function (u) { return (docs[u].title + ' ' + docs[u].content).toLowerCase().indexOf(ql) >= 0; }).map(function (u) { return { ref: u }; });
      }
      box.innerHTML = hits.length ? hits.slice(0, 15).map(function (h) {
        var d = docs[h.ref];
        return '<li><a href="' + d.url + '">' + esc(d.title) + '<small>' + esc(snippet(d.content, q)) + '</small></a></li>';
      }).join('') : '<li class="none">No results</li>';
      box.hidden = false;
    });
  }
  input.addEventListener('focus', load);
  input.addEventListener('input', search);
  input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { box.hidden = true; input.blur(); } });
})();
