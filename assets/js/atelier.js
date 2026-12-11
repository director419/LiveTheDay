/* Live The Day Holidays — atelier.js
   Three jobs: the drawer, the journey index preview, and the enquiry form. */

(function () {
  "use strict";

  var OFFICE = "918891230464";

  /* ---- drawer ---------------------------------------------------------- */
  var menu = document.querySelector(".bar__menu");
  var drawer = document.getElementById("drawer");

  if (menu && drawer) {
    menu.addEventListener("click", function () {
      var open = menu.getAttribute("aria-expanded") === "true";
      menu.setAttribute("aria-expanded", String(!open));
      menu.textContent = open ? "Menu" : "Close";
      drawer.hidden = open;
    });
    drawer.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        drawer.hidden = true;
        menu.setAttribute("aria-expanded", "false");
        menu.textContent = "Menu";
      }
    });
  }

  /* ---- journey index preview ------------------------------------------- */
  var preview = document.querySelector(".preview__img");
  var rows = document.querySelectorAll(".row[data-img]");

  if (preview && rows.length) {
    var seen = {};

    function show(src) {
      if (!src || preview.getAttribute("src") === src) return;
      if (seen[src] === "ready") {
        preview.src = src;
        preview.classList.add("is-on");
        return;
      }
      if (seen[src] === "loading") return;
      seen[src] = "loading";
      var img = new Image();
      img.onload = function () {
        seen[src] = "ready";
        preview.src = src;
        preview.classList.add("is-on");
      };
      img.onerror = function () { seen[src] = "failed"; };
      img.src = src;
    }

    Array.prototype.forEach.call(rows, function (row) {
      var src = row.getAttribute("data-img");
      var link = row.querySelector("a");

      row.addEventListener("mouseenter", function () { show(src); });
      if (link) {
        link.addEventListener("focus", function () { show(src); });
      }
    });
  }

  /* ---- enquiry form -> WhatsApp ---------------------------------------- */
  var form = document.getElementById("enquiry-form");
  var msg = form ? form.querySelector(".form__msg") : null;

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var get = function (name) {
        var el = form.elements[name];
        return el && el.value ? el.value.trim() : "";
      };

      var name = get("name");
      var phone = get("phone");

      if (!name) {
        msg.textContent = "We need a name to reply to.";
        form.elements.name.focus();
        return;
      }
      if (!phone || phone.replace(/\D/g, "").length < 8) {
        msg.textContent = "That number does not look complete.";
        form.elements.phone.focus();
        return;
      }

      var lines = [
        "Enquiry from the website",
        "",
        "Name: " + name,
        "Number: " + phone
      ];
      if (get("when")) lines.push("When: " + get("when"));
      if (get("party")) lines.push("Travelling: " + get("party"));
      if (get("notes")) lines.push("", get("notes"));

      var url = "https://wa.me/" + OFFICE + "?text=" + encodeURIComponent(lines.join("\n"));
      msg.textContent = "Opening WhatsApp…";
      window.open(url, "_blank", "noopener");
      setTimeout(function () {
        msg.textContent = "If nothing opened, message us on +91 88912 30464.";
      }, 2200);
    });
  }

  /* ---- year ------------------------------------------------------------- */
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
