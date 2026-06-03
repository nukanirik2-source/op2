/* ════════════════════════════════════════════════════════════════
   SchoolMind · sm-fx.js
   Reusable visual-enhancement layer. Drop into any page with:
     <script src="assets/js/sm-fx.js" defer></script>
   (adjust the relative path: ../assets/js/sm-fx.js inside subfolders)

   Provides:
   • Animated "aurora" background (brand indigo → violet → pink),
     GPU-friendly canvas, gentle pointer parallax.
   • Scroll-reveal for any element with class "sm-reveal".
   • Subtle 3D tilt for elements with class "sm-tilt".
   All effects respect prefers-reduced-motion and pause on hidden tab.
   100% self-contained — no dependencies, works over file:// too.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var REDUCED = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Aurora background ---------- */
  function aurora() {
    // Don't double-inject.
    if (document.getElementById('sm-aurora')) return;

    var canvas = document.createElement('canvas');
    canvas.id = 'sm-aurora';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;' +
      'z-index:-1;pointer-events:none;display:block;';
    // Put it as the very first body child so page content paints on top.
    if (document.body.firstChild) {
      document.body.insertBefore(canvas, document.body.firstChild);
    } else {
      document.body.appendChild(canvas);
    }

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = 0, H = 0;

    // Brand ribbon colours.
    var COLORS = [
      [113, 112, 255],  // #7170ff
      [94, 106, 210],   // #5e6ad2
      [168, 116, 206],  // #a874ce
      [252, 126, 182]   // #fc7eb6
    ];

    var blobs = [];
    function makeBlobs() {
      blobs = [];
      var n = window.innerWidth < 720 ? 4 : 6;
      for (var i = 0; i < n; i++) {
        blobs.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.30 + Math.random() * 0.28,           // fraction of min(W,H)
          vx: (Math.random() - 0.5) * 0.00018,
          vy: (Math.random() - 0.5) * 0.00018,
          c: COLORS[i % COLORS.length]
        });
      }
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var px = 0.5, py = 0.5;       // target pointer (0..1)
    var cx = 0.5, cy = 0.5;       // smoothed pointer
    window.addEventListener('pointermove', function (e) {
      px = e.clientX / window.innerWidth;
      py = e.clientY / window.innerHeight;
    }, { passive: true });

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      var min = Math.min(W, H);
      cx += (px - cx) * 0.04;
      cy += (py - cy) * 0.04;
      var ox = (cx - 0.5) * min * 0.18;
      var oy = (cy - 0.5) * min * 0.18;

      for (var i = 0; i < blobs.length; i++) {
        var b = blobs[i];
        var bx = b.x * W + ox * ((i % 2) ? 1 : -0.6);
        var by = b.y * H + oy * ((i % 2) ? -0.6 : 1);
        var br = b.r * min;
        var g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        var c = b.c;
        g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.13)');
        g.addColorStop(0.5, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.05)');
        g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
        ctx.fillStyle = g;
        ctx.fillRect(bx - br, by - br, br * 2, br * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function step() {
      for (var i = 0; i < blobs.length; i++) {
        var b = blobs[i];
        b.x += b.vx; b.y += b.vy;
        if (b.x < -0.2 || b.x > 1.2) b.vx *= -1;
        if (b.y < -0.2 || b.y > 1.2) b.vy *= -1;
      }
      draw();
      raf = requestAnimationFrame(step);
    }

    var raf = null;
    function start() { if (!raf && !REDUCED) raf = requestAnimationFrame(step); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

    window.addEventListener('resize', function () { resize(); makeBlobs(); draw(); }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    resize();
    makeBlobs();
    draw();          // always paint at least one static frame
    start();         // animate unless reduced-motion
  }

  /* ---------- 2. Scroll reveal (opt-in via .sm-reveal) ---------- */
  function reveal() {
    var els = document.querySelectorAll('.sm-reveal');
    if (!els.length) return;
    if (REDUCED || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el, i) {
      el.style.transitionDelay = (i % 5) * 55 + 'ms';
      io.observe(el);
    });
  }

  /* ---------- 3. Subtle 3D tilt (opt-in via .sm-tilt) ---------- */
  function tilt() {
    if (REDUCED) return;
    var els = document.querySelectorAll('.sm-tilt');
    els.forEach(function (el) {
      el.style.transformStyle = 'preserve-3d';
      el.style.transition = 'transform .18s cubic-bezier(.22,1,.36,1)';
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - 0.5;
        var dy = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform =
          'perspective(900px) rotateX(' + (-dy * 5).toFixed(2) + 'deg) rotateY(' +
          (dx * 5).toFixed(2) + 'deg) translateZ(0)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = 'perspective(900px) rotateX(0) rotateY(0)';
      });
    });
  }

  /* ---------- 4. Decor for dark (opaque-background) pages ----------
     A behind-content canvas is hidden on dashboards (a full-size wrapper
     paints over it). Instead add a soft animated edge-glow that sits ON
     TOP with `mix-blend-mode:screen` + pointer-events:none, so it only
     adds brand colour at the corners and never blocks clicks or harms
     text contrast in the content area. */
  function isOpaque(bg) {
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return false;
    var p = bg.match(/[\d.]+/g);
    return !p || p.length < 4 || parseFloat(p[3]) >= 0.99;
  }

  function glowOverlay() {
    if (document.getElementById('sm-glow')) return;
    if (!document.getElementById('sm-glow-css')) {
      var s = document.createElement('style');
      s.id = 'sm-glow-css';
      s.textContent =
        '#sm-glow{position:fixed;inset:0;z-index:1;pointer-events:none;mix-blend-mode:screen;overflow:hidden}' +
        '#sm-glow i{position:absolute;border-radius:50%;filter:blur(38px);will-change:transform}' +
        '#sm-glow .g1{top:-24vmax;right:-12vmax;width:60vmax;height:60vmax;background:radial-gradient(circle,rgba(113,112,255,.45),transparent 60%);animation:smG1 24s ease-in-out infinite}' +
        '#sm-glow .g2{bottom:-28vmax;left:-14vmax;width:60vmax;height:60vmax;background:radial-gradient(circle,rgba(252,126,182,.30),transparent 60%);animation:smG2 28s ease-in-out infinite}' +
        '#sm-glow .g3{top:-20vmax;left:26%;width:42vmax;height:42vmax;background:radial-gradient(circle,rgba(168,116,206,.26),transparent 62%);animation:smG3 32s ease-in-out infinite}' +
        '@keyframes smG1{0%,100%{transform:translate(0,0)}50%{transform:translate(-6vmax,5vmax)}}' +
        '@keyframes smG2{0%,100%{transform:translate(0,0)}50%{transform:translate(7vmax,-4vmax)}}' +
        '@keyframes smG3{0%,100%{transform:translate(0,0)}50%{transform:translate(4vmax,4vmax)}}' +
        '@media(prefers-reduced-motion:reduce){#sm-glow i{animation:none}}';
      document.head.appendChild(s);
    }
    var d = document.createElement('div');
    d.id = 'sm-glow';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i class="g1"></i><i class="g2"></i><i class="g3"></i>';
    document.body.appendChild(d);
  }

  function init() {
    if (document.body.hasAttribute('data-sm-no-fx')) { reveal(); tilt(); return; }
    // The landing has a `.bg-fx` background layer and transparent sections,
    // so a behind-content canvas aurora shows there. Dashboards have a
    // full-size opaque wrapper that would hide it — those get a top-layer
    // edge glow instead (screen blend, never covers content).
    if (document.querySelector('.bg-fx')) {
      aurora();
    } else {
      glowOverlay();
    }
    reveal(); tilt();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
