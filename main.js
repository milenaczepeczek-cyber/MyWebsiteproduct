/* ==========================================================================
   AEROX LABS — Liquid Chrome Reactivity, 360° Flower Tilt & Liquid Orbs
   ========================================================================== */

(function () {
  'use strict';

  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia &&
    window.matchMedia('(pointer: fine)').matches;

  var pointer = {
    clientX: window.innerWidth * 0.5,
    clientY: window.innerHeight * 0.5,
    nx: 0,
    ny: 0,
    smoothX: 0,
    smoothY: 0,
    energy: 0,
    active: false
  };

  window.addEventListener('pointermove', function (e) {
    var prevX = pointer.clientX;
    var prevY = pointer.clientY;
    pointer.clientX = e.clientX;
    pointer.clientY = e.clientY;
    pointer.nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    pointer.ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    pointer.active = true;

    var delta = Math.hypot(e.clientX - prevX, e.clientY - prevY);
    pointer.energy = Math.min(pointer.energy + delta * 0.035, 1.0);
  }, { passive: true });

  // ------------------------------------------------------------------------
  // 1. Hero Liquid Chrome Reactivity & 360° Flower 3D Tilt
  // ------------------------------------------------------------------------
  function initHeroChrome() {
    var hero = document.getElementById('hero');
    var logoSvg = document.querySelector('.hero-logo-svg');
    var light1 = document.getElementById('hero-light-1');
    var light2 = document.getElementById('hero-light-2');
    var glintGroup = document.getElementById('hero-glint-group');
    var waveTurb = document.getElementById('hero-wave-turb');
    var waveDisp = document.getElementById('hero-wave-disp');
    var drips = Array.prototype.slice.call(document.querySelectorAll('.hero-drip'));
    var beads = Array.prototype.slice.call(document.querySelectorAll('.hero-bead'));

    if (!hero || !logoSvg) return;

    drips.forEach(function (el) {
      el.style.transformBox = 'fill-box';
      el.style.transformOrigin = '50% 0%';
    });
    beads.forEach(function (el) {
      el.style.transformBox = 'fill-box';
      el.style.transformOrigin = '50% 50%';
    });

    if (reducedMotion) return;

    var heroVisible = true;
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
      }, { threshold: 0.01 });
      obs.observe(hero);
    }

    var t0 = performance.now();
    function tickHero() {
      if (heroVisible) {
        var t = (performance.now() - t0) * 0.001;
        pointer.smoothX += (pointer.nx - pointer.smoothX) * 0.075;
        pointer.smoothY += (pointer.ny - pointer.smoothY) * 0.075;
        pointer.energy *= 0.94;

        var sx = pointer.smoothX;
        var sy = pointer.smoothY;

        if (light1) {
          light1.setAttribute('x', (660 + sx * 450).toFixed(1));
          light1.setAttribute('y', (-70 + sy * 190).toFixed(1));
        }
        if (light2) {
          light2.setAttribute('x', (600 + sx * 400).toFixed(1));
          light2.setAttribute('y', (-45 + sy * 170).toFixed(1));
        }
        if (glintGroup) {
          var gx = sx * 64 + Math.sin(t * 0.7) * 18;
          var gy = sy * 20 + Math.cos(t * 0.55) * 7;
          var gskew = sx * 7;
          glintGroup.setAttribute(
            'transform',
            'translate(' + gx.toFixed(1) + ',' + gy.toFixed(1) + ') skewX(' + gskew.toFixed(2) + ')'
          );
        }

        // Smooth fluid wave ripple on cursor motion
        if (waveTurb && waveDisp) {
          var bfX = 0.011 + Math.sin(t * 0.8) * 0.002 + pointer.energy * 0.004;
          var bfY = 0.025 + Math.cos(t * 0.9) * 0.004;
          waveTurb.setAttribute('baseFrequency', bfX.toFixed(4) + ' ' + bfY.toFixed(4));
          var dispScale = 0.4 + pointer.energy * 4.4;
          waveDisp.setAttribute('scale', dispScale.toFixed(2));
        }

        // Magnetic stretch & organic breathing on long hanging drips
        var rect = logoSvg.getBoundingClientRect();
        var svgMouseX = rect.width > 0
          ? ((pointer.clientX - rect.left) / rect.width) * 1320
          : 660;

        for (var i = 0; i < drips.length; i++) {
          var drip = drips[i];
          var dx = parseFloat(drip.getAttribute('data-x')) || 660;
          var dist = Math.abs(svgMouseX - dx);
          var magnet = pointer.active ? Math.max(0, 1 - dist / 240) : 0;
          var breathe = Math.sin(t * 1.15 + i * 1.3) * 0.06;
          var scaleY = 1 + breathe + magnet * 0.22;
          drip.style.transform = 'scaleY(' + scaleY.toFixed(3) + ')';
        }

        for (var b = 0; b < beads.length; b++) {
          var bead = beads[b];
          var bx = parseFloat(bead.getAttribute('data-x')) || 660;
          var bDist = Math.abs(svgMouseX - bx);
          var bMagnet = pointer.active ? Math.max(0, 1 - bDist / 240) : 0;
          var dropY = Math.sin(t * 1.3 + b * 2.0) * 5.5 + bMagnet * 11;
          bead.style.transform = 'translateY(' + dropY.toFixed(2) + 'px)';
        }
      }
      requestAnimationFrame(tickHero);
    }

    requestAnimationFrame(tickHero);
  }

  // ------------------------------------------------------------------------
  // 2. Full-Page Liquid White & Baby Blue Orbs / Dripping Spheres
  // ------------------------------------------------------------------------
  function initLiquidOrbs() {
    var canvas = document.getElementById('liquid-orbs-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var orbs = [];
    var COUNT = 15;
    var w = 0;
    var h = 0;
    var dpr = 1;

    function buildOrbs() {
      orbs = [];
      for (var i = 0; i < COUNT; i++) {
        var isTrickle = i % 3 === 0; // ~1/3 trickle slowly downward like liquid drops
        var radius = isTrickle
          ? 12 + (i % 4) * 5 + Math.random() * 6
          : 22 + (i % 5) * 14 + Math.random() * 14;
        orbs.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.28,
          vy: isTrickle ? 0.35 + Math.random() * 0.38 : (Math.random() - 0.5) * 0.22,
          r: radius,
          isTrickle: isTrickle,
          isBabyBlue: i % 2 === 1,
          depth: 0.25 + (i / COUNT) * 0.75,
          phase: Math.random() * Math.PI * 2,
          lobes: 3 + (i % 3)
        });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (orbs.length === 0) buildOrbs();
    }

    resize();
    window.addEventListener('resize', resize);

    function traceLiquidShape(orb, t) {
      var pts = [];
      var N = 20;
      for (var i = 0; i < N; i++) {
        var ang = (i / N) * Math.PI * 2;
        var wobble = Math.sin(ang * orb.lobes + t * 1.05 + orb.phase) * 0.1
          + Math.cos(ang * (orb.lobes + 1) - t * 0.8 + orb.phase) * 0.06;
        var rad = orb.r * (1 + wobble);
        var stretchX = orb.isTrickle ? 0.82 : 1.0;
        var stretchY = orb.isTrickle ? (1.28 + Math.sin(ang) * 0.22) : 1.0;
        pts.push({
          x: orb.x + Math.cos(ang) * rad * stretchX,
          y: orb.y + Math.sin(ang) * rad * stretchY
        });
      }

      ctx.beginPath();
      var startX = (pts[N - 1].x + pts[0].x) * 0.5;
      var startY = (pts[N - 1].y + pts[0].y) * 0.5;
      ctx.moveTo(startX, startY);
      for (var j = 0; j < N; j++) {
        var curr = pts[j];
        var next = pts[(j + 1) % N];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
      }
      ctx.closePath();
    }

    var startT = performance.now();
    var lastScrollY = window.scrollY;

    function drawFrame() {
      var t = (performance.now() - startT) * 0.001;
      var scrollY = window.scrollY;
      var scrollDelta = scrollY - lastScrollY;
      lastScrollY = scrollY;

      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < orbs.length; i++) {
        var d = orbs[i];
        if (!reducedMotion) {
          d.x += d.vx + Math.sin(t * 0.6 + d.phase) * 0.12;
          d.y += d.vy - scrollDelta * 0.18 * d.depth;

          if (pointer.active) {
            var dx = d.x - pointer.clientX;
            var dy = d.y - pointer.clientY;
            var dist = Math.hypot(dx, dy);
            if (dist < 190 && dist > 1) {
              var force = (1 - dist / 190) * 0.9;
              d.x += (dx / dist) * force;
              d.y += (dy / dist) * force;
            }
          }
        }

        var pad = d.r * 2.1;
        if (d.x < -pad) d.x = w + pad;
        if (d.x > w + pad) d.x = -pad;
        if (d.y < -pad) d.y = h + pad;
        if (d.y > h + pad) d.y = -pad;

        ctx.save();
        ctx.shadowColor = d.isBabyBlue
          ? 'rgba(56, 189, 248, 0.26)'
          : 'rgba(14, 165, 233, 0.16)';
        ctx.shadowBlur = d.r * 0.45;
        ctx.shadowOffsetY = d.r * 0.18;

        traceLiquidShape(d, t);

        var grad = ctx.createRadialGradient(
          d.x - d.r * 0.3,
          d.y - d.r * 0.35,
          d.r * 0.08,
          d.x,
          d.y,
          d.r * 1.25
        );
        if (d.isBabyBlue) {
          grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
          grad.addColorStop(0.38, 'rgba(224, 242, 254, 0.86)');
          grad.addColorStop(0.72, 'rgba(186, 230, 253, 0.78)');
          grad.addColorStop(1.0, 'rgba(125, 211, 252, 0.62)');
        } else {
          grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.98)');
          grad.addColorStop(0.55, 'rgba(246, 251, 255, 0.85)');
          grad.addColorStop(0.85, 'rgba(216, 240, 255, 0.72)');
          grad.addColorStop(1.0, 'rgba(186, 230, 253, 0.56)');
        }

        ctx.fillStyle = grad;
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.stroke();

        // Crisp mirror highlight inside orb/droplet
        ctx.beginPath();
        ctx.ellipse(
          d.x - d.r * 0.22,
          d.y - d.r * 0.3,
          d.r * 0.26,
          d.r * 0.12,
          -0.45,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fill();
        ctx.restore();
      }

      if (!reducedMotion) {
        requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();
  }

  // ------------------------------------------------------------------------
  // 3. Scroll Reveal, Frosted Navbar & Dynamic Chrome Sheen
  // ------------------------------------------------------------------------
  function initScrollStory() {
    var revealTargets = Array.prototype.slice.call(
      document.querySelectorAll('.chrome-heading-wrap, .reveal-fluid')
    );

    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealTargets.forEach(function (el) {
        el.classList.add('is-visible');
      });
    } else {
      var observer = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add('is-visible');
            observer.unobserve(entries[i].target);
          }
        }
      }, {
        threshold: 0.14,
        rootMargin: '0px 0px -6% 0px'
      });

      revealTargets.forEach(function (el) {
        observer.observe(el);
      });
    }

    var hero = document.getElementById('hero');
    var ticking = false;
    var wasScrolled = false;

    function updateChromeSheen() {
      var y = window.scrollY || window.pageYOffset || 0;
      var scrollShift = ((y % 700) / 700 - 0.5) * 28;
      var cursorShift = pointer.ny * 12;
      document.documentElement.style.setProperty(
        '--chrome-sheen',
        (scrollShift + cursorShift).toFixed(1) + 'px'
      );
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY || window.pageYOffset || 0;
        var heroH = hero ? hero.offsetHeight : window.innerHeight;
        var isScrolled = y > heroH * 0.58;

        if (isScrolled !== wasScrolled) {
          wasScrolled = isScrolled;
          document.body.classList.toggle('scrolled', isScrolled);
        }
        updateChromeSheen();
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', updateChromeSheen, { passive: true });
    onScroll();
  }

  // ------------------------------------------------------------------------
  // 4. Interactive Service Bands ("Co Tworzymy")
  // ------------------------------------------------------------------------
  function initCraftBands() {
    var bands = Array.prototype.slice.call(document.querySelectorAll('.craft-band'));
    if (!bands.length) return;

    var bandStates = bands.map(function (band) {
      var canvas = band.querySelector('.craft-visual-canvas');
      return {
        band: band,
        type: band.getAttribute('data-band'),
        canvas: canvas,
        ctx: canvas ? canvas.getContext('2d') : null,
        mx: 0.5,
        my: 0.5,
        rafId: null,
        running: false
      };
    });

    function resizeBandCanvas(state) {
      if (!state.canvas) return;
      var rect = state.canvas.parentElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      state.canvas.width = Math.floor(rect.width * dpr);
      state.canvas.height = Math.floor(rect.height * dpr);
      state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.w = rect.width;
      state.h = rect.height;
    }

    function drawAuditVisual(state, t) {
      var ctx = state.ctx;
      var w = state.w;
      var h = state.h;
      ctx.clearRect(0, 0, w, h);

      var lanes = 5;
      for (var i = 0; i < lanes; i++) {
        var frac = i / (lanes - 1);
        var baseY = h * (0.24 + frac * 0.52);

        ctx.beginPath();
        for (var x = 0; x <= w; x += 16) {
          var nx = x / w;
          var drift = (1 - Math.pow(nx, 0.72)) * 20;
          var wave = Math.sin(nx * 6.0 - t * 1.1 + i * 1.2) * drift;
          var tilt = (state.my - 0.5) * 12 * Math.sin(nx * Math.PI);
          var y = baseY + wave + tilt;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.lineWidth = i === 2 ? 2.4 : 1.3;
        ctx.strokeStyle = i === 2 ? '#0F172A' : 'rgba(56, 189, 248, 0.52)';
        ctx.stroke();

        var dotX = ((t * 0.12 + i * 0.22) % 1) * w;
        var dotDrift = (1 - Math.pow(dotX / w, 0.72)) * 20;
        var dotY = baseY + Math.sin((dotX / w) * 6.0 - t * 1.1 + i * 1.2) * dotDrift;
        ctx.beginPath();
        ctx.arc(dotX, dotY, i === 2 ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#0F172A';
        ctx.stroke();
      }
    }

    function drawBespokeVisual(state, t) {
      var ctx = state.ctx;
      var w = state.w;
      var h = state.h;
      ctx.clearRect(0, 0, w, h);

      var cx = w * 0.5 + (state.mx - 0.5) * 32;
      var cy = h * 0.5 + (state.my - 0.5) * 16;

      for (var l = 4; l >= 1; l--) {
        var rx = w * 0.11 + l * 28;
        var ry = h * 0.14 + l * 10;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(t * 0.5 + l * 0.5) * 0.1 + (state.mx - 0.5) * 0.15);

        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = l % 2 === 0
          ? 'rgba(255, 255, 255, 0.58)'
          : 'rgba(186, 230, 253, 0.34)';
        ctx.fill();

        ctx.lineWidth = l === 1 ? 1.8 : 1.1;
        ctx.strokeStyle = l === 1 ? '#0F172A' : 'rgba(56, 189, 248, 0.45)';
        ctx.stroke();
        ctx.restore();
      }
    }

    function startVisual(state) {
      if (!state.ctx || state.running) return;
      state.running = true;
      resizeBandCanvas(state);

      var tStart = performance.now();
      function loop() {
        if (!state.running) return;
        var t = (performance.now() - tStart) * 0.001;
        if (!state.w || !state.h) resizeBandCanvas(state);
        if (state.w && state.h) {
          if (state.type === 'audit') drawAuditVisual(state, t);
          else drawBespokeVisual(state, t);
        }
        if (!reducedMotion) {
          state.rafId = requestAnimationFrame(loop);
        }
      }
      state.rafId = requestAnimationFrame(loop);
    }

    function stopVisual(state) {
      state.running = false;
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    }

    function syncVisualState(state) {
      var active = state.band.classList.contains('is-active') ||
        state.band.classList.contains('is-preview');
      if (active) startVisual(state);
      else stopVisual(state);
    }

    window.addEventListener('resize', function () {
      bandStates.forEach(function (st) {
        if (st.running) resizeBandCanvas(st);
      });
    });

    bandStates.forEach(function (state) {
      var band = state.band;

      band.addEventListener('pointermove', function (e) {
        var rect = band.getBoundingClientRect();
        var mx = ((e.clientX - rect.left) / Math.max(rect.width, 1));
        var my = ((e.clientY - rect.top) / Math.max(rect.height, 1));
        state.mx = mx;
        state.my = my;
        band.style.setProperty('--mx', (mx * 100).toFixed(1) + '%');
        band.style.setProperty('--my', (my * 100).toFixed(1) + '%');
      }, { passive: true });

      if (finePointer) {
        band.addEventListener('mouseenter', function () {
          band.classList.add('is-preview');
          syncVisualState(state);
        });
        band.addEventListener('mouseleave', function () {
          band.classList.remove('is-preview');
          syncVisualState(state);
        });
      }

      function toggleBand() {
        var willActivate = !band.classList.contains('is-active');
        bandStates.forEach(function (other) {
          other.band.classList.remove('is-active');
          other.band.setAttribute('aria-expanded', 'false');
          syncVisualState(other);
        });
        if (willActivate) {
          band.classList.add('is-active');
          band.setAttribute('aria-expanded', 'true');
          syncVisualState(state);
        }
      }

      band.addEventListener('click', function (e) {
        if (e.target.closest('.product-cta, .variant-chip')) return;
        toggleBand();
      });
      band.addEventListener('keydown', function (e) {
        if (e.target.closest('.product-cta, .variant-chip')) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleBand();
        }
      });
    });
  }

  // ------------------------------------------------------------------------
  // 5. Top Navigation Dropdowns, Mobile Drawer & Product Variant Selection
  // ------------------------------------------------------------------------
  function initNavigationAndVariants() {
    var VARIANT_INFO = {
      // Aplikacje & Strony
      firma: {
        inquiry: 'Aplikacja / Strona — Dla Twojej Firmy',
        note: 'Dedykowane strony, panele klienta oraz aplikacje webowe i mobilne szyte pod procesy Twojej firmy.'
      },
      wydarzenie: {
        inquiry: 'Aplikacja / Strona — Pod Twoje Wydarzenie',
        note: 'Szybkie, dopracowane strony i aplikacje dla konferencji, targów, festiwali i wydarzeń specjalnych.'
      },
      utrzymanie: {
        inquiry: 'Aplikacja / Strona — Wdrożenie & Utrzymanie',
        note: 'Pełne wdrożenie, bezpieczny hosting, stały monitoring, aktualizacje i ciągły rozwój systemu.'
      },
      // Systemy Audytowe
      '5s': {
        inquiry: 'System do Audytów — Audyt 5S',
        note: 'Standaryzacja stanowisk, obchody stref produkcyjnych oraz dokumentacja fotograficzna niezgodności 5S.'
      },
      lean: {
        inquiry: 'System do Audytów — LEAN & Gemba',
        note: 'Cyfrowe obchody Gemba Walk, eliminacja strat, akcje korygujące i śledzenie postępów ciągłego doskonalenia.'
      },
      ehs: {
        inquiry: 'System do Audytów — EHS / BHP',
        note: 'Kontrole bezpieczeństwa pracy, zgłaszanie zagrożeń, przeglądy okresowe i pełna historia zgodności.'
      },
      aviation: {
        inquiry: 'System do Audytów — Aviation Industry',
        note: 'Audyty zgodności lotniczej, kontrole stanowisk i narzędzi FOD oraz rygorystyczny ślad audytowy.'
      },
      jakosc: {
        inquiry: 'System do Audytów — Kontrola Jakości',
        note: 'Szybkie checklisty kontroli jakości, audyty procesów produkcyjnych i automatyczne przypisywanie działań.'
      }
    };

    function selectVariant(bandEl, variantKey) {
      if (!bandEl || !variantKey) return;
      var info = VARIANT_INFO[variantKey];
      var chips = Array.prototype.slice.call(bandEl.querySelectorAll('.variant-chip'));
      chips.forEach(function (chip) {
        chip.classList.toggle('is-selected', chip.getAttribute('data-variant') === variantKey);
      });
      var noteEl = bandEl.querySelector('.product-variant-note');
      if (noteEl && info) {
        noteEl.textContent = info.note;
      }
      var ctaEl = bandEl.querySelector('.product-cta');
      if (ctaEl && info) {
        ctaEl.setAttribute('data-inquiry', info.inquiry);
      }
    }

    var allChips = Array.prototype.slice.call(document.querySelectorAll('.variant-chip'));
    allChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var bandEl = chip.closest('.craft-band');
        selectVariant(bandEl, chip.getAttribute('data-variant'));
      });
    });

    var navToggle = document.querySelector('.nav-toggle');
    var navLinks = document.getElementById('main-nav');

    function closeMobileNav() {
      if (navLinks) navLinks.classList.remove('is-open');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    }

    if (navToggle && navLinks) {
      navToggle.addEventListener('click', function () {
        var open = navLinks.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeMobileNav();
      });
    }

    var regularLinks = Array.prototype.slice.call(
      document.querySelectorAll('.nav-links > .nav-link, .nav-dropdown-trigger')
    );
    regularLinks.forEach(function (link) {
      link.addEventListener('click', closeMobileNav);
    });

    var dropdownLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-dropdown-link'));
    dropdownLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        var bandId = link.getAttribute('data-target-band');
        var variant = link.getAttribute('data-variant');
        var targetBand = bandId ? document.getElementById(bandId) : null;

        if (targetBand) {
          var allBands = Array.prototype.slice.call(document.querySelectorAll('.craft-band'));
          allBands.forEach(function (b) {
            b.classList.toggle('is-active', b === targetBand);
            b.setAttribute('aria-expanded', b === targetBand ? 'true' : 'false');
          });
          selectVariant(targetBand, variant);
        }
        closeMobileNav();
      });
    });
  }

  // ------------------------------------------------------------------------
  // 6. Product Inquiry Context & Contact Email Copy Feedback
  // ------------------------------------------------------------------------
  function initProductInquiries() {
    var topicEl = document.getElementById('contact-topic');
    var mailCta = document.querySelector('.ferro-cta');
    var buttons = Array.prototype.slice.call(document.querySelectorAll('.product-cta'));
    if (!buttons.length) return;

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inquiry = btn.getAttribute('data-inquiry');
        if (!inquiry) return;
        if (topicEl) {
          topicEl.textContent = 'Wybrany produkt: ' + inquiry;
          topicEl.hidden = false;
        }
        if (mailCta) {
          mailCta.setAttribute(
            'href',
            'mailto:kontakt@aeroxlabs.pl?subject=' + encodeURIComponent('Zapytanie: ' + inquiry)
          );
        }
      });
    });
  }

  function initCopyTrigger() {
    var btn = document.querySelector('.copy-trigger');
    if (!btn) return;
    var defaultText = btn.textContent.trim();
    var timer = null;

    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email') || 'kontakt@aeroxlabs.pl';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).catch(function () {});
      } else {
        var tmp = document.createElement('textarea');
        tmp.value = email;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try { document.execCommand('copy'); } catch (err) {}
        document.body.removeChild(tmp);
      }

      btn.textContent = 'SKOPIOWANO ✓';
      clearTimeout(timer);
      timer = setTimeout(function () {
        btn.textContent = defaultText;
      }, 2200);
    });
  }

  initHeroChrome();
  initLiquidOrbs();
  initScrollStory();
  initCraftBands();
  initNavigationAndVariants();
  initProductInquiries();
  initCopyTrigger();
})();
