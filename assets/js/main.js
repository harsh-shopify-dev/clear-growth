/* ============================================================
   Clear/Growth — landing interactions
   Preloader ticker · scroll progress · reveal-on-scroll · mobile menu
   Vanilla JS, no dependencies.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------- Preloader -------------------- */
  var pre       = document.getElementById('preloader');
  var elPct     = document.getElementById('pl-pct');
  var elBar     = document.getElementById('pl-bar');
  var elRev     = document.getElementById('pl-rev');
  var elStage   = document.getElementById('pl-stage');
  var elSession = document.getElementById('pl-session');
  var elTime    = document.getElementById('pl-time');

  var REV_TARGET = 184000000; // ₹ revenue influenced — set to your real figure

  if (elSession) elSession.textContent = String(Math.floor(1000 + Math.random() * 8999));
  if (elTime) {
    elTime.textContent =
      new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' UTC';
  }

  function stageFor(p) {
    if (p >= 100) return 'Ready to convert';
    if (p > 85)   return 'Shipping to production';
    if (p > 60)   return 'Killing blurry vision';
    if (p > 30)   return 'Wiring GA4 + Clarity';
    return 'Auditing revenue leaks';
  }

  function setProgress(p) {
    p = Math.max(0, Math.min(100, Math.round(p)));
    if (elPct)   elPct.textContent = p;
    if (elBar)   elBar.style.width = p + '%';
    if (elRev)   elRev.textContent = Math.round(REV_TARGET * (p / 100)).toLocaleString('en-IN');
    if (elStage) elStage.textContent = stageFor(p);
  }

  function openCurtain() {
    if (!pre) return;
    pre.classList.add('is-open');
    setTimeout(function () { pre.classList.add('is-gone'); }, 1300);
  }

  var seen = false;
  try { seen = sessionStorage.getItem('cg-seen-intro') === '1'; } catch (e) {}

  if (!pre) {
    /* nothing to do */
  } else if (seen || reduce) {
    setProgress(100);
    pre.classList.add('is-open', 'is-gone');
  } else {
    var start = performance.now();
    var dur = 1800;
    (function step() {
      var t = Math.min(1, (performance.now() - start) / dur);
      var eased = 1 - Math.pow(1 - t, 2);
      setProgress(eased * 100);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(openCurtain, 180);
        try { sessionStorage.setItem('cg-seen-intro', '1'); } catch (e) {}
      }
    })();
  }

  /* -------------------- Scroll progress bar -------------------- */
  var prog = document.getElementById('scroll-progress');
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var doc = document.documentElement;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var p = Math.max(0, Math.min(1, window.scrollY / max));
      if (prog) prog.style.width = (p * 100) + '%';
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* -------------------- Reveal on scroll -------------------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* -------------------- Device scroll hint -------------------- */
  /* Hide the "Scroll ↓" cue + bottom fade once the visitor scrolls
     the phone's inner viewport. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-scroll]'), function (sc) {
    var host = sc.closest('.device__phone, .wsite__frame');
    if (!host) return;
    sc.addEventListener('scroll', function () {
      host.classList.toggle('is-scrolled', sc.scrollTop > 8);
    }, { passive: true });
  });

  /* -------------------- Testimonial slider -------------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-slider]'), function (slider) {
    var scope = slider.parentNode;
    var prev = scope.querySelector('[data-slider-prev]');
    var next = scope.querySelector('[data-slider-next]');
    var gap = parseFloat(getComputedStyle(slider).columnGap || getComputedStyle(slider).gap) || 16;

    function step() {
      var card = slider.children[0];
      return (card ? card.getBoundingClientRect().width : 300) + gap;
    }
    function update() {
      var atStart = slider.scrollLeft <= 2;
      var atEnd = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 2;
      if (prev) prev.disabled = atStart;
      if (next) next.disabled = atEnd;
    }
    if (prev) prev.addEventListener('click', function () { slider.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { slider.scrollBy({ left: step(), behavior: 'smooth' }); });
    slider.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  });

  /* -------------------- Contact form (Netlify, AJAX) -------------------- */
  var cform = document.querySelector('[data-contact-form]');
  if (cform) {
    // On localhost/file there's no Netlify backend to receive the POST, so we
    // simulate success to preview the flow. The real submit runs once deployed.
    var isLocal = location.protocol === 'file:' ||
      /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname);

    // Website URL is mandatory unless the visitor is starting a brand-new
    // Shopify store (they won't have a URL yet).
    var needSelect = cform.querySelector('[data-need-select]');
    var websiteInput = cform.querySelector('[data-website-input]');
    var requiredMark = cform.querySelector('[data-website-required-mark]');
    var websiteHint = cform.querySelector('[data-website-hint]');

    function syncWebsiteRequired() {
      if (!needSelect || !websiteInput) return;
      var isNewStore = needSelect.value === 'New Shopify store';
      websiteInput.required = !isNewStore;
      if (requiredMark) requiredMark.hidden = isNewStore;
      if (websiteHint) {
        websiteHint.textContent = isNewStore
          ? 'Optional, add it later once your store is live.'
          : 'Required. No need to type https:// — just the domain is fine, e.g. yourstore.com';
      }
    }
    // /ai-ads/ links here with ?need=ai-ads so the form opens on the right option
    if (needSelect && /[?&]need=ai-ads(&|$)/.test(location.search)) needSelect.value = 'AI video ads';
    if (needSelect) {
      needSelect.addEventListener('change', syncWebsiteRequired);
      syncWebsiteRequired();
    }

    // Accept "yourstore.com" as well as "https://yourstore.com" — normalize
    // to a full URL right before submitting so the stored lead is a clean link.
    function normalizeWebsite() {
      if (!websiteInput || !websiteInput.value) return;
      var v = websiteInput.value.trim();
      if (v && !/^https?:\/\//i.test(v)) websiteInput.value = 'https://' + v;
    }

    function showSuccess() {
      // Meta Pixel conversion — fires only on the live site (not localhost tests)
      if (!isLocal && window.fbq) fbq('track', 'Lead');
      var ok = document.querySelector('[data-form-success]');
      cform.hidden = true;
      if (ok) { ok.hidden = false; ok.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }

    cform.addEventListener('submit', function (e) {
      e.preventDefault();
      normalizeWebsite();
      var btn = cform.querySelector('[type="submit"]');
      if (btn) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.textContent = 'Sending…'; }

      if (isLocal) {
        console.info('[dev] Form OK — simulated locally. Real submission works on the deployed Netlify site.');
        setTimeout(showSuccess, 600);
        return;
      }

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(cform)).toString()
      })
        .then(function (r) {
          if (!r.ok) throw new Error('submit failed');
          showSuccess();
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.html; }
          alert('Something went wrong sending your request. Please try again, or email us directly.');
        });
    });
  }

  /* -------------------- Mobile menu -------------------- */
  var burger = document.getElementById('nav-burger');
  var drawer = document.getElementById('nav-drawer');
  if (burger && drawer) {
    burger.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        drawer.classList.remove('is-open');
        burger.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }
})();
