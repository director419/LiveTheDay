/* Live The Day — the light, the reveal, the flip.
   No libraries. ~2 KB. */
(function () {
  'use strict';

  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1. the hour of the page ─────────────────────────── */
  var sections = [].slice.call(document.querySelectorAll('section[data-tone]'));
  var railTime = document.getElementById('railTime');
  var top = document.querySelector('.top');
  var current = null;

  function pickTone() {
    var mid = window.innerHeight * 0.42;
    var win = null;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) { win = sections[i]; break; }
    }
    if (!win) {
      // past the last section: hold whatever is closest to the fold
      win = sections[0];
      var best = Infinity;
      for (var j = 0; j < sections.length; j++) {
        var d = Math.abs(sections[j].getBoundingClientRect().top - mid);
        if (d < best) { best = d; win = sections[j]; }
      }
    }
    if (win === current) return;
    current = win;
    var tone = win.getAttribute('data-tone');
    if (tone) body.setAttribute('data-tone', tone);
    var clock = win.getAttribute('data-clock');
    if (clock && railTime) railTime.textContent = clock;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      pickTone();
      if (top) top.classList.toggle('scrolled', window.scrollY > 60);
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ── 2. the reveal ───────────────────────────────────── */
  var items = [].slice.call(document.querySelectorAll('.reveal'));

  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        // stagger siblings inside the same block
        var sibs = [].slice.call(el.parentNode.children).filter(function (n) {
          return n.classList && n.classList.contains('reveal');
        });
        var i = sibs.indexOf(el);
        el.style.transitionDelay = (i > 0 ? Math.min(i, 5) * 90 : 0) + 'ms';
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ── 3. the flip, on touch ───────────────────────────── */
  [].slice.call(document.querySelectorAll('.tile')).forEach(function (tile) {
    tile.addEventListener('click', function () {
      var on = tile.getAttribute('aria-pressed') === 'true';
      tile.setAttribute('aria-pressed', on ? 'false' : 'true');
    });
  });

  /* ── 4. the year ─────────────────────────────────────── */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();
})();
