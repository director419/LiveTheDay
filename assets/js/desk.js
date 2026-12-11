/* Live The Day — desk.js
   Small, dependency-free. Everything degrades if it fails. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1 — reveal on scroll */
  var revs = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    revs.forEach(function (el) { io.observe(el); });
  } else {
    revs.forEach(function (el) { el.classList.add('in'); });
  }

  /* 2 — console task ticker */
  var tasks = document.querySelectorAll('.tasks li');
  if (tasks.length && !reduce) {
    var run = function () {
      tasks.forEach(function (li) {
        var d = parseInt(li.getAttribute('data-delay'), 10) || 0;
        setTimeout(function () {
          li.classList.add('done');
          var r = li.querySelector('.r');
          if (r && r.textContent.trim() === 'waiting') li.classList.add('wait');
        }, 900 + d);
      });
    };
    if ('IntersectionObserver' in window) {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { run(); io2.disconnect(); }
        });
      }, { threshold: 0.3 });
      var c = document.querySelector('.console');
      if (c) io2.observe(c);
    } else { run(); }
  } else {
    tasks.forEach(function (li) { li.classList.add('done'); });
  }

  /* 3 — Kerala / World tabs */
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('[data-panel]');
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (x) {
        x.classList.remove('is-on');
        x.setAttribute('aria-selected', 'false');
      });
      t.classList.add('is-on');
      t.setAttribute('aria-selected', 'true');
      panels.forEach(function (p) {
        p.hidden = p.getAttribute('data-panel') !== t.getAttribute('data-group');
      });
    });
  });

  /* 4 — dawn / dusk pairs, tap to hold */
  document.querySelectorAll('.pair').forEach(function (p) {
    p.addEventListener('click', function () {
      var on = p.getAttribute('aria-pressed') === 'true';
      p.setAttribute('aria-pressed', on ? 'false' : 'true');
    });
  });

  /* 5 — journey index, image follows the pointer */
  var ghost = document.querySelector('.ghost');
  var rows = document.querySelectorAll('.index li');
  if (ghost && rows.length && window.matchMedia('(pointer:fine)').matches && !reduce) {
    var raf = null, tx = 0, ty = 0;
    rows.forEach(function (li) {
      li.addEventListener('mouseenter', function () {
        var src = li.getAttribute('data-img');
        if (src) ghost.style.backgroundImage = 'url("' + src + '")';
        ghost.classList.add('on');
      });
      li.addEventListener('mouseleave', function () { ghost.classList.remove('on'); });
      li.addEventListener('mousemove', function (ev) {
        tx = ev.clientX + 24; ty = ev.clientY - 80;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          ghost.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
          raf = null;
        });
      });
    });
  }

  /* 6 — year */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();
})();
