/* ============================================================
   Clear/Growth — landing interactions
   Preloader ticker · scroll progress · reveal-on-scroll · mobile menu
   Vanilla JS, no dependencies.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------- Preloader: revenue odometer -------------------- */
  (function () {
    var pre = document.getElementById('preloader');
    if (!pre) return;
    var $ = function (id) { return document.getElementById(id); };
    var elOdo = $('pl-odo'), elPct = $('pl-pct'), elBar = $('pl-bar'), elStage = $('pl-stage');

    var REV_TARGET = 184000000; // same figure the site already shows
    var DUR = 1900;             // ms until the curtain lifts

    if ($('pl-session')) $('pl-session').textContent = String(Math.floor(1000 + Math.random() * 8999));
    if ($('pl-time')) $('pl-time').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    var seen = false;
    try { seen = sessionStorage.getItem('cg-seen-intro') === '1'; } catch (e) {}
    if (seen || reduce) { pre.classList.add('is-open', 'is-gone'); return; }

    // Build the odometer: each digit is a strip of 0-9 x3 that rolls to its final place.
    var text = REV_TARGET.toLocaleString('en-IN'), strips = [], di = 0;
    elOdo.textContent = '';
    for (var c = 0; c < text.length; c++) {
      var ch = text.charAt(c);
      if (!/\d/.test(ch)) {
        var sep = document.createElement('span'); sep.className = 'pl-sep'; sep.textContent = ch;
        elOdo.appendChild(sep); continue;
      }
      var box = document.createElement('span'); box.className = 'pl-d';
      var strip = document.createElement('span');
      var html = '';
      for (var k = 0; k < 30; k++) html += '<i>' + (k % 10) + '</i>';
      strip.innerHTML = html;
      box.appendChild(strip); elOdo.appendChild(box);
      strips.push({ el: strip, d: +ch });
      di++;
    }
    // Digits roll from the same clock as the bar, left to right in a slight wave,
    // so every digit lands exactly when the bar reaches 100%.
    var LAG = 0.035, SPAN = 1 - LAG * (strips.length - 1);
    function roll(t) {
      strips.forEach(function (s, i) {
        var u = Math.max(0, Math.min(1, (t - i * LAG) / SPAN));
        var e = 1 - Math.pow(1 - u, 3);
        s.el.style.transform = 'translateY(' + (-(20 + s.d) * e).toFixed(3) + 'em)';
      });
    }
    roll(0);

    var STAGES = [[0, 'Auditing revenue leaks'], [30, 'Wiring GA4 + Clarity'], [58, 'Rewriting the product page'], [84, 'Shipping to production'], [100, 'Ready to convert']];
    var stageIdx = 0;
    function setStage(p) {
      var i = stageIdx;
      while (i + 1 < STAGES.length && p >= STAGES[i + 1][0]) i++;
      if (i === stageIdx) return;
      stageIdx = i;
      elStage.textContent = STAGES[i][1];
      elStage.classList.remove('is-in'); void elStage.offsetWidth; elStage.classList.add('is-in');
    }

    function setP(p) {
      p = Math.max(0, Math.min(100, Math.round(p)));
      elPct.textContent = p;
      elBar.style.width = p + '%';
      setStage(p);
    }

    var done = false;
    function finish() {
      if (done) return; done = true;
      setP(100);
      roll(1);
      pre.classList.add('is-done');
      try { sessionStorage.setItem('cg-seen-intro', '1'); } catch (e) {}
      setTimeout(function () {
        pre.classList.add('is-open');
        setTimeout(function () { pre.classList.add('is-gone'); }, 1250);
      }, 420);
    }

    pre.addEventListener('click', finish);
    var start = performance.now();
    (function loop(now) {
      if (done) return;
      var t = Math.min(1, (now - start) / DUR);
      setP((1 - Math.pow(1 - t, 2.2)) * 100);
      roll(t);
      if (t >= 1) finish(); else requestAnimationFrame(loop);
    })(start);
  })();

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

  /* -------------------- Case study tabs -------------------- */
  (function () {
    var tabs = document.querySelectorAll('.casetab');
    var idx = document.getElementById('case-index');
    function show(tab) {
      tabs.forEach(function (t) {
        var on = t === tab, pane = document.getElementById(t.getAttribute('aria-controls'));
        t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
        if (!pane) return;
        pane.hidden = !on;
        if (on) {
          pane.classList.remove('is-in'); void pane.offsetWidth; pane.classList.add('is-in');
          pane.querySelectorAll('[data-scroll]').forEach(function (sc) { sc.scrollTop = 0; });
          pane.querySelectorAll('.is-scrolled').forEach(function (el) { el.classList.remove('is-scrolled'); });
        }
      });
      if (idx && tab.dataset.index) idx.innerHTML = tab.dataset.index;
      var bar = tab.parentNode; if (bar && bar.scrollTo) bar.scrollTo({ left: tab.offsetLeft - 8, behavior: 'smooth' });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); show(n);
      });
    });
  })();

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
