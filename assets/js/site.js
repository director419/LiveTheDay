/* Live The Day — site behaviour. No dependencies. */
(function () {
  'use strict';

  /* progressive enhancement flag — without JS the .reveal blocks stay visible */
  document.documentElement.classList.add('js');

  /* sticky header shadow */
  var head = document.querySelector('.site-head');
  if (head) {
    var onScroll = function () {
      head.classList.toggle('is-stuck', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* mobile navigation */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* reveal on scroll */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* enquiry form -> WhatsApp handoff (no backend needed) */
  var form = document.querySelector('[data-enquiry]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var lines = [
        'New enquiry — Live The Day',
        'Name: ' + (d.get('name') || ''),
        'Phone: ' + (d.get('phone') || ''),
        'Email: ' + (d.get('email') || ''),
        'Travelling: ' + (d.get('travellers') || ''),
        'When: ' + (d.get('when') || ''),
        'Destination: ' + (d.get('destination') || ''),
        'Service: ' + (d.get('service') || ''),
        'Notes: ' + (d.get('notes') || '')
      ];
      var text = encodeURIComponent(lines.join('\n'));
      window.open('https://wa.me/918891230464?text=' + text, '_blank', 'noopener');
      var ok = form.querySelector('[data-enquiry-note]');
      if (ok) {
        ok.textContent = 'Opening WhatsApp with your details — press send and we will reply within the hour.';
        ok.style.color = '#0054d8';
      }
    });
  }

  /* current year */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
