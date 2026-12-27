/* Site search: client-side, matches the local index in search-index.js */
(function () {
  function nz(s) {
    return (s || '').toString().toLowerCase()
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/\u0640/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/[\u0649\u0626]/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/[\u200B-\u200F\u061C\uFEFF]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }
  var RAW = (window.SUKOON_SEARCH || []).map(function (e) {
    return { u: e.u, t: e.t, d: e.d, nt: nz(e.t), nh: nz((e.h || '')), nb: nz((e.b || '') + ' ' + (e.d || '')) };
  });
  var isEn = (document.documentElement.lang || 'ar').slice(0, 2) === 'en';
  var T = isEn
    ? { ph: 'Search this site…', none: 'No pages found for', open: 'Search the site', close: 'Close search', hint: 'Type a word to search, e.g. moving, packing, storage' }
    : { ph: 'ابحث في الموقع…', none: 'لا توجد صفحة تطابق', open: 'ابحث في الموقع', close: 'إغلاق البحث', hint: 'اكتب كلمة للبحث، مثل: نقل عفش، تغليف، تخزين' };

  var scrim, box, input, res, btns = [], built = false;

  function build() {
    scrim = document.createElement('div');
    scrim.className = 'sr-scrim';
    scrim.addEventListener('click', close);

    box = document.createElement('div');
    box.className = 'sr-box';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', T.open);
    box.innerHTML = '<div class="sr-in"><input type="search" autocomplete="off" enterkeyhint="search" ' +
      'aria-label="' + T.open + '" placeholder="' + T.ph + '">' +
      '<button class="sr-close" type="button" aria-label="' + T.close + '">&times;</button></div>' +
      '<div class="sr-res" role="listbox" aria-live="polite"></div>';
    input = box.querySelector('input');
    res = box.querySelector('.sr-res');
    box.querySelector('.sr-close').addEventListener('click', close);
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var a = res.querySelector('a');
        if (a) { e.preventDefault(); location.href = a.getAttribute('href'); }
      } else if (e.key === 'ArrowDown') {
        var a2 = res.querySelector('a');
        if (a2) { e.preventDefault(); a2.focus(); }
      }
    });
    document.body.appendChild(scrim);
    document.body.appendChild(box);
    built = true;
  }

  // Scoring: exact phrase in the title beats the same phrase in a heading,
  // which beats a body hit. Every token must appear somewhere on the page,
  // otherwise the page is not a match at all.
  function score(e, toks, phrase) {
    var s = 0, i, n;
    for (i = 0; i < toks.length; i++) {
      var t = toks[i], hit = false;
      n = (e.nt.split(t).length - 1); if (n) { s += 12 * n; hit = true; }
      n = (e.nh.split(t).length - 1); if (n) { s += 6 * n; hit = true; }
      n = (e.nb.split(t).length - 1); if (n) { s += 2 * Math.min(n, 4); hit = true; }
      if (!hit) return -1;
    }
    if (phrase) {
      if (e.nt.indexOf(phrase) !== -1) s += 40;
      if (e.nh.indexOf(phrase) !== -1) s += 20;
      if (e.nb.indexOf(phrase) !== -1) s += 10;
    }
    return s;
  }

  function mark(text) {
    var frag = document.createDocumentFragment();
    var n = text || '';
    var low = n.toLowerCase();
    var spans = [];
    toksNow.forEach(function (t) {
      if (!t) return;
      var i = 0;
      while ((i = low.indexOf(t, i)) !== -1) { spans.push([i, i + t.length]); i += t.length; }
    });
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [], cur;
    spans.forEach(function (sp) {
      if (cur && sp[0] <= cur[1]) { cur[1] = Math.max(cur[1], sp[1]); }
      else { cur = [sp[0], sp[1]]; merged.push(cur); }
    });
    var pos = 0;
    merged.forEach(function (sp) {
      if (sp[0] > pos) frag.appendChild(document.createTextNode(n.slice(pos, sp[0])));
      var m = document.createElement('mark');
      m.textContent = n.slice(sp[0], sp[1]);
      frag.appendChild(m);
      pos = sp[1];
    });
    if (pos < n.length) frag.appendChild(document.createTextNode(n.slice(pos)));
    return frag;
  }

  var toksNow = [];

  function render() {
    var q = nz(input.value);
    var toks = q ? q.split(' ').filter(Boolean) : [];
    toksNow = toks;
    var out = [];
    if (toks.length) {
      for (var i = 0; i < RAW.length; i++) {
        if ((RAW[i].u.indexOf('/en/') === 0) !== isEn) continue;
        var sc = score(RAW[i], toks, q);
        if (sc >= 0) out.push({ e: RAW[i], s: sc });
      }
      out.sort(function (a, b) { return b.s - a.s; });
      out = out.slice(0, 10).map(function (o) { return o.e; });
    }
    res.innerHTML = '';
    if (!out.length) {
      var p = document.createElement('div');
      p.className = 'sr-empty';
      p.textContent = toks.length ? T.none + ' «' + input.value.trim() + '»' : T.hint;
      res.appendChild(p);
      return;
    }
    out.forEach(function (e) {
      var a = document.createElement('a');
      a.href = e.u;
      a.setAttribute('role', 'option');
      var b = document.createElement('b');
      b.appendChild(mark(e.t));
      var s2 = document.createElement('span');
      s2.appendChild(mark(e.d));
      a.appendChild(b); a.appendChild(s2);
      res.appendChild(a);
    });
  }

  function open() {
    if (!built) build();
    scrim.classList.add('on');
    box.classList.add('on');
    document.body.classList.add('sr-lock');
    btns.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    input.value = '';
    render();
    setTimeout(function () { input.focus(); }, 30);
  }

  function close() {
    if (!built) return;
    scrim.classList.remove('on');
    box.classList.remove('on');
    document.body.classList.remove('sr-lock');
    btns.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (btns[0]) btns[0].focus();
  }


  function stuck() {
    var hd = document.querySelector('.hdr, .hd2');
    if (!hd) return;
    var on = window.scrollY > 4;
    if (on !== hd.classList.contains('is-stuck')) hd.classList.toggle('is-stuck', on);
  }
  window.addEventListener('scroll', stuck, { passive: true });
  stuck();

  function ready() {
    btns = [].slice.call(document.querySelectorAll('.srch-btn'));
    btns.forEach(function (b) {
      b.setAttribute('aria-controls', 'sr-dialog');
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function (e) { e.preventDefault(); open(); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && built && box.classList.contains('on')) { e.stopPropagation(); close(); }
    }, true);
    if (location.hash === '#search') open();
  }
  function boot(){ ready(); stuck(); window.addEventListener('scroll', stuck, {passive:true}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
