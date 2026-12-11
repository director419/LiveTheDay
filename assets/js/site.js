/* Live The Day Holidays — site.js
   1. the day travels with the reader (dawn -> day -> gold -> dusk -> night)
   2. "the same day twice" tiles open on tap as well as hover
   3. quiet reveals
   No dependencies. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var body = document.body;
  var railTime = document.getElementById("railTime");
  var bands = Array.prototype.slice.call(document.querySelectorAll("[data-tone]"));
  var hero = document.querySelector(".hero");

  /* ---- 1. tone rail ------------------------------------------------------ */
  /* each band carries the hour it represents; we pick the band nearest the
     reading line and let its hour drive both the palette and the clock. */
  function minuteOf(clock) {
    if (!clock) return null;
    var p = clock.split(":");
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }

  function stamp(mins) {
    var h = Math.floor(mins / 60) % 24;
    var m = mins % 60;
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  var ticking = false;
  function paint() {
    ticking = false;
    var line = window.innerHeight * 0.42;
    var current = bands[0];
    var best = Infinity;

    for (var i = 0; i < bands.length; i++) {
      var box = bands[i].getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) continue;
      var d = Math.abs(box.top - line);
      if (d < best) { best = d; current = bands[i]; }
    }

    var tone = current.getAttribute("data-tone");
    if (tone && body.getAttribute("data-tone") !== tone) {
      body.setAttribute("data-tone", tone);
    }
    if (railTime) {
      var mins = minuteOf(current.getAttribute("data-clock"));
      if (mins !== null) railTime.textContent = stamp(mins);
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(paint);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", paint);
  paint();

  /* ---- 2. tiles ---------------------------------------------------------- */
  var tiles = document.querySelectorAll(".tile");
  Array.prototype.forEach.call(tiles, function (tile) {
    tile.addEventListener("click", function () {
      var open = tile.getAttribute("aria-pressed") === "true";
      /* one open at a time keeps the row calm */
      Array.prototype.forEach.call(tiles, function (t) { t.setAttribute("aria-pressed", "false"); });
      tile.setAttribute("aria-pressed", open ? "false" : "true");
    });
  });

  /* ---- 3. reveals -------------------------------------------------------- */
  var items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(items, function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  }

  /* ---- 4. hero parallax, very slight ------------------------------------ */
  if (!reduce && hero) {
    var plate = hero.querySelector(".plate img");
    if (plate) {
      window.addEventListener("scroll", function () {
        var y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
          plate.style.transform = "translate3d(0," + (y * 0.045).toFixed(2) + "px,0) scale(1.02)";
        }
      }, { passive: true });
    }
  }

  /* ---- 5. year ----------------------------------------------------------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
