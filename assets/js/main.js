/* ============================================================
   Clear/Growth — landing interactions
   Preloader ticker · scroll progress · reveal-on-scroll · mobile menu
   Vanilla JS, no dependencies.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------- Preloader: conversion engine boot -------------------- */
  var pre = document.getElementById('preloader');

  (function () {
    if (!pre) return;
    var $ = function (id) { return document.getElementById(id); };
    var elPct = $('pl-pct'), elBar = $('pl-bar'), elRev = $('pl-rev'), elStage = $('pl-stage'),
        elLog = $('pl-log'), elCount = $('pl-count'), cv = $('pl-grid');
    var terms = pre.querySelectorAll('#pl-formula > span');

    var REV_TARGET = 184000000; // same figure the site already shows
    var DUR = 2300;

    var STAGES = [
      [0,  'Booting'], [12, 'Auditing revenue leaks'], [32, 'Rewriting the hook'],
      [52, 'Rebuilding the layout'], [72, 'Wiring GA4 + Clarity'], [90, 'Shipping to production'], [100, 'Ready to convert']
    ];
    var LOG = [
      [4,  'scanning checkout for friction <em>ok</em>'],
      [16, 'heatmaps: where thumbs actually go <em>ok</em>'],
      [28, 'killing the blurry hero <em>ok</em>'],
      [40, 'rewriting headline for the scroll-stop <em>ok</em>'],
      [54, 'moving the CTA above the fold <em>ok</em>'],
      [66, 'compressing every image <em>ok</em>'],
      [78, 'events firing: view → cart → buy <em>ok</em>'],
      [92, 'deploying <em>live</em>']
    ];

    var sess = $('pl-session'), tm = $('pl-time');
    if (sess) sess.textContent = String(Math.floor(1000 + Math.random() * 8999));
    if (tm) tm.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    var seen = false;
    try { seen = sessionStorage.getItem('cg-seen-intro') === '1'; } catch (e) {}
    if (/[?&]intro=1/.test(location.search)) seen = false;

    if (seen || reduce) { pre.classList.add('is-open', 'is-gone'); return; }

    document.documentElement.style.overflow = 'hidden';

    /* ---- heatmap grid on canvas ---- */
    var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
    var W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1), GAP = 26, pts = [];
    var mouse = { x: -9999, y: -9999 };
    var hot = [];
    function size() {
      if (!ctx) return;
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      GAP = W < 640 ? 22 : 28; pts = [];
      for (var y = GAP / 2; y < H; y += GAP) for (var x = GAP / 2; x < W; x += GAP) pts.push([x, y, Math.random()]);
      hot = [];
      for (var k = 0; k < 6; k++) hot.push({ x: Math.random() * W, y: Math.random() * H, r: 80 + Math.random() * 160, vx: (Math.random() - 0.5) * 1.4, vy: (Math.random() - 0.5) * 1.4 });
    }
    size();
    window.addEventListener('resize', size);
    pre.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });

    function draw(p) {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      var scanY = (performance.now() % 1600) / 1600 * H * 1.2 - H * 0.1;
      for (var h = 0; h < hot.length; h++) { var o = hot[h]; o.x += o.vx; o.y += o.vy; if (o.x < 0 || o.x > W) o.vx *= -1; if (o.y < 0 || o.y > H) o.vy *= -1; }
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i], heat = 0;
        for (var j = 0; j < hot.length; j++) {
          var dx = q[0] - hot[j].x, dy = q[1] - hot[j].y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < hot[j].r) heat = Math.max(heat, 1 - d / hot[j].r);
        }
        var mdx = q[0] - mouse.x, mdy = q[1] - mouse.y, md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 170) heat = Math.max(heat, 1 - md / 170);
        var sd = Math.abs(q[1] - scanY); if (sd < 40) heat = Math.max(heat, (1 - sd / 40) * 0.9);
        heat *= 0.35 + 0.65 * (p / 100);
        var lit = q[2] < p / 100 * 0.18;               // grid fills in as progress grows
        var r = 1 + heat * 2.6 + (lit ? 0.6 : 0);
        ctx.fillStyle = heat > 0.04 || lit
          ? 'rgba(227,255,0,' + Math.min(1, 0.18 + heat * 0.9 + (lit ? 0.35 : 0)).toFixed(3) + ')'
          : 'rgba(255,255,255,0.10)';
        ctx.fillRect(q[0] - r / 2, q[1] - r / 2, r, r);
      }
    }

    /* ---- progress ---- */
    var logged = 0, lastStage = '', lastShown = -1, termOn = 0, done = false;
    function setP(p) {
      var n = Math.round(p);
      if (n !== lastShown) {
        lastShown = n;
        elPct.textContent = n; elPct.setAttribute('data-n', n);
        elCount.style.setProperty('--p', Math.min(100, p * 1.04).toFixed(1));
        if (n % 17 === 3 || n === 99) { elCount.classList.add('is-glitch'); setTimeout(function () { elCount.classList.remove('is-glitch'); }, 220); }
      }
      elBar.style.width = p + '%';
      elRev.textContent = Math.round(REV_TARGET * Math.pow(p / 100, 1.6)).toLocaleString('en-IN');
      var st = STAGES[0][1];
      for (var s = 0; s < STAGES.length; s++) if (p >= STAGES[s][0]) st = STAGES[s][1];
      if (st !== lastStage) { lastStage = st; elStage.textContent = st; }
      while (logged < LOG.length && p >= LOG[logged][0]) {
        var d = document.createElement('div'); d.innerHTML = LOG[logged][1]; elLog.appendChild(d);
        while (elLog.children.length > 4) elLog.removeChild(elLog.firstChild);
        logged++;
      }
      var want = Math.min(terms.length, Math.floor(p / 100 * (terms.length + 0.6)) + 1);
      while (termOn < want) terms[termOn++].classList.add('is-on');
    }

    function finish() {
      if (done) return; done = true;
      setP(100);
      for (var t = termOn; t < terms.length; t++) terms[t].classList.add('is-on');
      pre.classList.add('is-done');
      try { sessionStorage.setItem('cg-seen-intro', '1'); } catch (e) {}
      setTimeout(function () {
        pre.classList.add('is-open');
        document.documentElement.style.overflow = '';
        setTimeout(function () { pre.classList.add('is-gone'); window.removeEventListener('resize', size); }, 1400);
      }, 420);
    }

    var start = performance.now(), skipAt = 0;
    pre.addEventListener('click', function () { if (!skipAt) skipAt = performance.now(); });
    (function loop(now) {
      if (pre.classList.contains('is-gone')) return;
      var t = Math.min(1, (now - start) / DUR);
      if (skipAt) t = Math.min(1, t + (now - skipAt) / 250);
      // ease: fast start, stutter in the middle, slam to 100
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      var p = done ? 100 : e * 100;
      if (!done) setP(p);
      draw(p);
      if (t >= 1 && !done) finish();
      requestAnimationFrame(loop);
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
