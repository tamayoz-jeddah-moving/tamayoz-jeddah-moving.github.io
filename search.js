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
  var IDX = (window.SUKOON_SEARCH || []).map(function (e) {
    return { u: e.u, t: e.t, d: e.d, h: nz(e.t + ' ' + e.k + ' ' + e.d) };
  });
  var isEn = (document.documentElement.lang || 'ar').slice(0, 2) === 'en';
  var T = isEn
    ? { ph: 'Search this site…', none: 'No pages found for', open: 'Search the site', close: 'Close search' }
    : { ph: 'ابحث في الموقع…', none: 'لا توجد صفحة تطابق', open: 'ابحث في الموقع', close: 'إغلاق البحث' };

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

  function render() {
    var q = nz(input.value);
    var toks = q ? q.split(' ') : [];
    var out = [];
    for (var i = 0; i < IDX.length; i++) {
      var e = IDX[i], ok = true;
      for (var j = 0; j < toks.length; j++) {
        if (e.h.indexOf(toks[j]) === -1) { ok = false; break; }
      }
      if (ok) out.push(e);
      if (out.length >= 8) break;
    }
    res.innerHTML = '';
    if (!out.length) {
      var p = document.createElement('div');
      p.className = 'sr-empty';
      p.textContent = T.none + ' «' + input.value.trim() + '»';
      res.appendChild(p);
      return;
    }
    out.forEach(function (e) {
      var a = document.createElement('a');
      a.href = e.u;
      a.setAttribute('role', 'option');
      var b = document.createElement('b');
      b.textContent = e.t;
      var s = document.createElement('span');
      s.textContent = e.d;
      a.appendChild(b); a.appendChild(s);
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
