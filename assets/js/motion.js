/* PT YODE homepage motion layer.
   GSAP + ScrollTrigger for entrance and scroll reveals, Lenis for smooth scrolling.
   Purpose of each piece is noted inline. Everything is skipped under prefers-reduced-motion,
   and the page stays fully usable if the CDN scripts fail to load. */
(function () {
  "use strict";

  var root = document.documentElement;
  function release() { root.classList.remove("motion-pending"); }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) { release(); return; }

  try {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add("has-gsap");
    var EASE = "power3.out";
    var header = document.querySelector("[data-header]");

    /* ---------------------------------------------------------
       Smooth scroll (Lenis), synced to GSAP's ticker so scroll-driven
       tweens and the scroll position never drift apart.
       --------------------------------------------------------- */
    if (window.Lenis) {
      var lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95, autoRaf: false });
      window.yodeLenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);

      // In-page links glide to their section and land under the fixed header
      document.addEventListener("click", function (e) {
        var link = e.target.closest('a[href^="#"]');
        if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
        var hash = link.getAttribute("href");
        if (hash.length < 2) return;
        var target = document.querySelector(hash);
        if (!target) return;
        e.preventDefault();
        var isCta = link.hasAttribute("data-cta");
        lenis.scrollTo(target, {
          offset: hash === "#main" ? 0 : -(header ? header.offsetHeight : 0),
          duration: 1.25,
          easing: function (t) { return 1 - Math.pow(1 - t, 4); },
          onComplete: function () {
            // Keyboard users land where they asked to go
            var focusTarget = isCta ? document.getElementById("f-name") : (hash === "#main" ? target : null);
            if (focusTarget) {
              if (!focusTarget.matches("input, select, textarea, a, button")) focusTarget.setAttribute("tabindex", "-1");
              focusTarget.focus({ preventScroll: true });
            }
          }
        });
        if (history.replaceState) history.replaceState(null, "", hash);
      });
    }

    /* ---------------------------------------------------------
       Scroll progress line: shows position on a long page
       --------------------------------------------------------- */
    var progress = document.querySelector(".scroll-progress");
    if (progress) {
      gsap.to(progress, {
        scaleX: 1, ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 }
      });
    }

    /* ---------------------------------------------------------
       Hero entrance: headline first, then proof (card, stats)
       --------------------------------------------------------- */
    var hero = document.querySelector(".hero");
    if (hero) {
      var tl = gsap.timeline({ defaults: { ease: EASE } });
      tl.fromTo(".hero-media", { scale: 1.1 }, { scale: 1, duration: 1.8, ease: "power2.out" }, 0)
        .fromTo(".hero-copy > *", { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.12 }, 0.15)
        .fromTo(".hero-card", { x: 48, opacity: 0 }, { x: 0, opacity: 1, duration: 1.1 }, 0.5)
        .fromTo(".stat", { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.09 }, 0.6);

      // Count the verified figures up once, so the eye lands on them
      document.querySelectorAll(".stat dd").forEach(function (dd, i) {
        var match = dd.textContent.trim().match(/^(\d+)(.*)$/);
        if (!match) return;
        var end = parseInt(match[1], 10), suffix = match[2], obj = { v: 0 };
        dd.setAttribute("aria-label", dd.textContent.trim());
        tl.to(obj, {
          v: end, duration: 1.4, ease: "power2.out",
          onUpdate: function () { dd.textContent = Math.round(obj.v) + suffix; }
        }, 0.7 + i * 0.09);
      });

      // Gentle depth while leaving the hero
      gsap.to(".hero-media", {
        yPercent: 8, ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      });
    }
    release();

    /* ---------------------------------------------------------
       Scroll reveals (play once: content never hides again on the way back up)
       --------------------------------------------------------- */
    function reveal(targets, trigger, from, extra) {
      var els = gsap.utils.toArray(targets);
      if (!els.length) return;
      var vars = Object.assign({ opacity: 0, y: 36 }, from);
      gsap.fromTo(els, vars, Object.assign({
        opacity: 1, x: 0, y: 0, scale: 1,
        duration: 0.95, ease: EASE, stagger: 0.1,
        scrollTrigger: { trigger: trigger || els[0], start: "top 82%", once: true }
      }, extra || {}));
    }

    // Section headings: eyebrow, title, then the aside/actions
    document.querySelectorAll(".section-head").forEach(function (head) {
      reveal(head.querySelectorAll(".eyebrow, .h2, .workplaces-aside, .articles-actions"), head);
    });

    // Dark panels settle into place as they arrive
    document.querySelectorAll(".panel-dark").forEach(function (panel) {
      gsap.fromTo(panel, { scale: 0.965 }, {
        scale: 1, ease: "none",
        scrollTrigger: { trigger: panel, start: "top bottom", end: "top 35%", scrub: true }
      });
    });

    // Sectors slide in from the side they scroll toward
    reveal(".sector", ".rail", { x: 90, y: 0 }, { stagger: 0.09, duration: 1.05 });

    // Keunggulan: copy and list, image revealed upward like a wiped surface
    // Trigger on the heading itself: on mobile .advantages-copy is display:contents and has no box
    reveal(".advantages-copy .eyebrow, .advantages-copy .h2", ".advantages-copy .h2");
    reveal(".acc-item", ".accordion", { y: 24 }, { stagger: 0.08 });
    var stage = document.querySelector(".stage");
    if (stage) {
      gsap.fromTo(stage, { clipPath: "inset(100% 0% 0% 0% round 28px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 28px)", duration: 1.3, ease: "power4.inOut",
        scrollTrigger: { trigger: stage, start: "top 80%", once: true }
      });
      gsap.fromTo(".stage-img", { scale: 1.18 }, {
        scale: 1, duration: 1.6, ease: "power3.out",
        scrollTrigger: { trigger: stage, start: "top 80%", once: true }
      });
      reveal(".stage-tag", stage, { x: 40, y: 0 }, { delay: 0.7 });
    }

    // Testimoni
    reveal(".testimonials-head > *", ".testimonials-head");
    reveal(".quote-stage", ".quote-stage", { y: 50 }, { duration: 1.1 });

    // Artikel
    reveal(".article-card", ".article-rail", { y: 60 }, { stagger: 0.12, duration: 1.05 });

    // Konsultasi: copy from the left, form from the right, ring turns as you scroll through
    reveal(".consult-copy > *", ".consult", { y: 30 }, { stagger: 0.08 });
    reveal(".consult-form", ".consult", { x: 60, y: 0 }, { duration: 1.1, delay: 0.15 });
    var consult = document.querySelector(".consult");
    if (consult) {
      gsap.fromTo(consult, { "--ring-rot": "-40deg", "--ring-s": 0.8 }, {
        "--ring-rot": "30deg", "--ring-s": 1, ease: "none",
        scrollTrigger: { trigger: consult, start: "top bottom", end: "bottom top", scrub: true }
      });
    }

    // Footer
    reveal(".footer-top > *", ".site-footer", { y: 30 });
    reveal(".footer-col", ".footer-grid", { y: 24 }, { stagger: 0.08 });

    /* ---------------------------------------------------------
       Card hover: distinct enter (lift, quick out-ease) and exit (settle, softer in-out)
       Pointer devices only; keyboard focus gets the same feedback on the hero card link.
       --------------------------------------------------------- */
    var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    function hoverFx(card, cfg) {
      var img = card.querySelector(cfg.img);
      var badge = cfg.badge ? card.querySelector(cfg.badge) : null;
      function enter() {
        gsap.to(card, { y: cfg.lift, duration: 0.55, ease: "power3.out", overwrite: "auto" });
        if (img) gsap.to(img, { scale: cfg.zoom, duration: 0.9, ease: "power3.out", overwrite: "auto" });
        if (badge) gsap.to(badge, Object.assign({ duration: 0.6, ease: "back.out(2.2)", overwrite: "auto" }, cfg.badgeIn));
      }
      function leave() {
        gsap.to(card, { y: 0, duration: 0.5, ease: "power2.inOut", overwrite: "auto" });
        if (img) gsap.to(img, { scale: 1, duration: 0.7, ease: "power2.inOut", overwrite: "auto" });
        if (badge) gsap.to(badge, { scale: 1, rotate: 0, duration: 0.45, ease: "power2.inOut", overwrite: "auto" });
      }
      if (canHover) {
        card.addEventListener("mouseenter", enter);
        card.addEventListener("mouseleave", leave);
      }
      if (card.matches("a, button")) {
        card.addEventListener("focus", enter);
        card.addEventListener("blur", leave);
      }
    }
    document.querySelectorAll(".sector").forEach(function (c) {
      hoverFx(c, { img: ".sector-media img", badge: ".sector-index", lift: -8, zoom: 1.08, badgeIn: { scale: 1.14 } });
    });
    document.querySelectorAll(".article-card").forEach(function (c) {
      hoverFx(c, { img: ".article-media img", badge: ".article-icon", lift: -8, zoom: 1.08, badgeIn: { scale: 1.12, rotate: -12 } });
    });
    var heroCard = document.querySelector(".hero-card");
    if (heroCard) {
      hoverFx(heroCard, { img: ".hero-card-media img", badge: ".circle-arrow", lift: -6, zoom: 1.07, badgeIn: { rotate: 45, scale: 1.08 } });
    }

    // Layout can shift once fonts and images settle
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  } catch (err) {
    release();
    root.classList.remove("has-gsap");
    if (window.console) console.warn("[motion] disabled:", err);
  }
})();
