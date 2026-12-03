/* PT YODE homepage interactions. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header: solid surface after leaving the hero top ---------- */
  var header = document.querySelector("[data-header]");
  function onScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector("[data-menu-toggle]");
  var nav = document.querySelector("[data-nav]");
  var menuLabel = document.querySelector("[data-menu-label]");

  function setMenu(open, returnFocus) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    header.classList.toggle("menu-open", open);
    menuLabel.textContent = open ? "Tutup menu" : "Buka menu";
    // Freeze smooth scroll behind the open menu
    if (window.yodeLenis) { if (open) window.yodeLenis.stop(); else window.yodeLenis.start(); }
    if (!open && returnFocus) toggle.focus();
  }
  toggle.addEventListener("click", function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) setMenu(false);
  });
  // Tapping the dimmed backdrop (the header's ::after) closes the menu
  header.addEventListener("click", function (e) {
    if (e.target === header && toggle.getAttribute("aria-expanded") === "true") setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") setMenu(false, true);
  });
  window.matchMedia("(min-width: 1001px)").addEventListener("change", function (mq) {
    if (mq.matches) setMenu(false);
  });

  /* ---------- Active nav item follows the section in view ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-navlink]"));
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
        var link = byId[entry.target.id];
        if (link) { link.classList.add("is-active"); link.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    // Observe every section, including ones without a nav item (konsultasi), so the highlight clears there
    document.querySelectorAll("main > section[id], footer[id]").forEach(function (el) { spy.observe(el); });
  }

  /* ---------- "Schedule Quick Call": jump to the form and focus the first field ---------- */
  document.querySelectorAll("[data-cta]").forEach(function (cta) {
    cta.addEventListener("click", function () {
      if (window.yodeLenis) return; // motion.js focuses the field once the smooth scroll lands
      var first = document.getElementById("f-name");
      if (!first) return;
      window.setTimeout(function () { first.focus({ preventScroll: true }); }, reduceMotion ? 0 : 650);
    });
  });

  /* ---------- Sector rail ---------- */
  var rail = document.querySelector("[data-rail]");
  var prev = document.querySelector("[data-rail-prev]");
  var next = document.querySelector("[data-rail-next]");
  function railStep() {
    var card = rail.querySelector(".sector");
    var gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
    return card ? card.getBoundingClientRect().width + gap : rail.clientWidth * 0.8;
  }
  function syncRail() {
    var max = rail.scrollWidth - rail.clientWidth - 2;
    prev.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft >= max;
  }
  prev.addEventListener("click", function () {
    rail.scrollBy({ left: -railStep(), behavior: reduceMotion ? "auto" : "smooth" });
  });
  next.addEventListener("click", function () {
    rail.scrollBy({ left: railStep(), behavior: reduceMotion ? "auto" : "smooth" });
  });
  rail.addEventListener("scroll", syncRail, { passive: true });
  window.addEventListener("resize", syncRail);
  rail.addEventListener("keydown", function (e) {
    if (e.target !== rail) return;
    if (e.key === "ArrowRight") { e.preventDefault(); next.click(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev.click(); }
  });
  syncRail();

  /* ---------- Article rail dots (only shown when the cards overflow: tablet and mobile) ---------- */
  var aRail = document.querySelector("[data-article-rail]");
  var aDotsWrap = document.querySelector("[data-article-dots]");
  if (aRail && aDotsWrap) {
    var aCards = Array.prototype.slice.call(aRail.querySelectorAll(".article-card"));
    var aDots = Array.prototype.slice.call(aDotsWrap.querySelectorAll("button"));
    function activeCard() {
      var left = aRail.scrollLeft;
      var best = 0, bestDist = Infinity;
      aCards.forEach(function (c, i) {
        var d = Math.abs(c.offsetLeft - aRail.offsetLeft - left);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      if (left >= aRail.scrollWidth - aRail.clientWidth - 2) best = aCards.length - 1;
      return best;
    }
    function syncDots() {
      var overflow = aRail.scrollWidth > aRail.clientWidth + 2;
      aDotsWrap.hidden = !overflow;
      var idx = activeCard();
      aDots.forEach(function (d, i) {
        if (i === idx) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
    }
    aDots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        aRail.scrollTo({ left: aCards[i].offsetLeft - aRail.offsetLeft, behavior: reduceMotion ? "auto" : "smooth" });
      });
    });
    aRail.addEventListener("scroll", syncDots, { passive: true });
    window.addEventListener("resize", syncDots);
    syncDots();
  }

  /* ---------- Keunggulan accordion: one open item, image follows ---------- */
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-acc-item]"));
  var stageImgs = document.querySelectorAll(".stage-img");
  var stageNum = document.querySelector("[data-stage-num]");
  var stageLabel = document.querySelector("[data-stage-label]");

  function openItem(target) {
    items.forEach(function (item) {
      var open = item === target;
      var btn = item.querySelector(".acc-trigger");
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      item.querySelector(".acc-panel").hidden = !open;
    });
    var idx = Number(target.getAttribute("data-image"));
    stageImgs.forEach(function (img, i) { img.classList.toggle("is-active", i === idx); });
    stageNum.textContent = String(idx + 1).padStart(2, "0");
    stageLabel.textContent = target.querySelector(".acc-title").textContent;
  }
  items.forEach(function (item) {
    item.querySelector(".acc-trigger").addEventListener("click", function () {
      if (!item.classList.contains("is-open")) openItem(item);
    });
  });

  /* ---------- Testimonials: manual only, no autoplay ---------- */
  var quotes = Array.prototype.slice.call(document.querySelectorAll("[data-quote]"));
  var current = 0;
  var counter = document.querySelector("[data-quote-current]");
  function showQuote(i) {
    current = (i + quotes.length) % quotes.length;
    quotes.forEach(function (q, n) {
      var on = n === current;
      q.hidden = !on;
      q.classList.toggle("is-active", on);
      q.classList.remove("is-entering");
      if (on && !reduceMotion) { void q.offsetWidth; q.classList.add("is-entering"); }
    });
    counter.textContent = String(current + 1).padStart(2, "0");
  }
  document.querySelector("[data-quote-prev]").addEventListener("click", function () { showQuote(current - 1); });
  document.querySelector("[data-quote-next]").addEventListener("click", function () { showQuote(current + 1); });

  /* ---------- Consultation form ---------- */
  var form = document.querySelector("[data-consult-form]");
  var statusEl = form.querySelector("[data-form-status]");
  var submitBtn = form.querySelector("[data-submit]");
  var submitLabel = form.querySelector("[data-submit-label]");

  var rules = {
    name: function (v) { return v.trim().length >= 2 || "Masukkan nama lengkap Anda."; },
    company: function (v) { return v.trim().length >= 2 || "Masukkan nama perusahaan."; },
    email: function (v) {
      if (!v.trim()) return "Masukkan email kantor.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Format email belum benar, contoh: nama@perusahaan.co.id";
    },
    phone: function (v) {
      var digits = v.replace(/[^\d]/g, "");
      if (!digits) return "Masukkan nomor telepon.";
      return (digits.length >= 9 && digits.length <= 15) || "Nomor telepon terdiri dari 9 sampai 15 digit.";
    },
    type: function (v) { return !!v || "Pilih jenis fasilitas."; }
  };

  function validateField(name) {
    var input = form.elements[name];
    var result = rules[name](input.value);
    var msg = result === true ? "" : result;
    var field = input.closest(".field");
    field.classList.toggle("has-error", !!msg);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    form.querySelector('[data-error-for="' + name + '"]').textContent = msg;
    return !msg;
  }

  Object.keys(rules).forEach(function (name) {
    var input = form.elements[name];
    input.addEventListener("blur", function () { if (input.value) validateField(name); });
    input.addEventListener("input", function () {
      if (input.closest(".field").classList.contains("has-error")) validateField(name);
    });
    input.addEventListener("change", function () {
      if (input.closest(".field").classList.contains("has-error")) validateField(name);
    });
  });

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = "form-status" + (kind ? " is-" + kind : "");
  }

  // TODO: ganti dengan endpoint asli (CRM, email service, atau API internal PT YODE).
  // Saat ini pengiriman disimulasikan di browser dan tidak ada data yang dikirim ke server.
  function sendConsultation(data) {
    return new Promise(function (resolve, reject) {
      window.setTimeout(function () {
        if (!navigator.onLine) reject(new Error("offline"));
        else resolve(data);
      }, 900);
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var invalid = Object.keys(rules).filter(function (name) { return !validateField(name); });
    if (invalid.length) {
      setStatus("Periksa kembali " + invalid.length + " kolom yang ditandai.", "error");
      form.elements[invalid[0]].focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.classList.add("is-loading");
    submitBtn.setAttribute("aria-busy", "true");
    submitLabel.textContent = "Mengirim";
    setStatus("Mengirim permintaan Anda");

    var data = Object.fromEntries(new FormData(form).entries());
    sendConsultation(data).then(function () {
      var company = data.company.trim();
      form.innerHTML =
        '<div class="form-success" tabindex="-1">' +
          '<span class="circle-arrow" aria-hidden="true"><svg viewBox="0 0 16 16" width="18" height="18"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '<h3>Permintaan konsultasi diterima</h3>' +
          '<p></p>' +
          '<p class="note">Prototipe: formulir ini belum terhubung ke server, jadi data belum benar-benar terkirim.</p>' +
          '<button type="button" class="btn-ghost" data-reset>Kirim permintaan lain</button>' +
        "</div>";
      form.querySelector(".form-success p").textContent =
        "Terima kasih. Tim kami akan menghubungi " + company + " melalui email atau telepon yang Anda cantumkan.";
      var box = form.querySelector(".form-success");
      box.focus();
      form.querySelector("[data-reset]").addEventListener("click", function () { window.location.reload(); });
    }).catch(function () {
      submitBtn.disabled = false;
      submitBtn.classList.remove("is-loading");
      submitBtn.removeAttribute("aria-busy");
      submitLabel.textContent = "Coba kirim lagi";
      setStatus("Gagal mengirim. Periksa koneksi internet Anda, lalu coba lagi.", "error");
    });
  });

  /* ---------- Footer year ---------- */
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
