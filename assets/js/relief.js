/* Live The Day - the Kerala relief, lit through one day.
   Four tonal grades of a single SRTM hillshade (dawn, noon, dusk, night) are
   cross-faded as the section scrolls, and the five time-of-day stages light up
   in step. No dependencies. Degrades to a single still on small screens or
   reduced-motion. */
(function () {
  'use strict';

  var section = document.querySelector('[data-relief]');
  if (!section) return;

  var stack = section.querySelector('.relief__stack');
  var grades = [].slice.call(section.querySelectorAll('.relief__grade'));
  var stages = [].slice.call(section.querySelectorAll('[data-stage]'));
  if (!stack || grades.length < 2) return;

  var still = window.matchMedia('(max-width: 900px), (prefers-reduced-motion: reduce)');
  var current = -1;
  var shown = grades.map(function () { return -1; });
  var raf = 0;
  var live = false;

  function clamp(n, lo, hi) { return n < lo ? lo : n > hi ? hi : n; }

  function paint(progress) {
    /* progress 0..1 across the section -> position 0..3 across the four grades */
    var t = progress * (grades.length - 1);

    for (var i = 0; i < grades.length; i++) {
      var o = clamp(1 - Math.abs(t - i), 0, 1);
      o = Math.round(o * 100) / 100;
      if (shown[i] !== o) {
        grades[i].style.opacity = o;
        shown[i] = o;
      }
    }

    /* a slow push-in, so the map never sits dead still */
    stack.style.transform = 'scale(' + (1.045 - progress * 0.045).toFixed(4) + ')';

    var stage = clamp(Math.floor(progress * stages.length), 0, stages.length - 1);
    if (stage !== current) {
      stages.forEach(function (li, i) {
        li.classList.toggle('is-on', i === stage);
      });
      current = stage;
    }
  }

  function measure() {
    var rect = section.getBoundingClientRect();
    var span = rect.height - window.innerHeight;
    var progress = span > 0 ? clamp(-rect.top / span, 0, 1) : 1;
    paint(progress);
  }

  function onScroll() {
    if (raf) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      measure();
    });
  }

  function start() {
    if (live) return;
    live = true;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    measure();
  }

  function stop() {
    live = false;
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
  }

  function applyMode() {
    if (still.matches) {
      stop();
      stack.style.transform = '';
      grades.forEach(function (g, i) {
        g.style.opacity = i === 0 ? 1 : 0;
        shown[i] = -1;
      });
      stages.forEach(function (li) { li.classList.remove('is-on'); });
      current = -1;
    } else if (!live) {
      start();
    }
  }

  applyMode();

  if (still.addEventListener) still.addEventListener('change', applyMode);
  else if (still.addListener) still.addListener(applyMode);

  if ('IntersectionObserver' in window && !still.matches) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (still.matches) return;
        if (e.isIntersecting) start(); else stop();
      });
    }, { rootMargin: '120px 0px' }).observe(section);
  }
})();
