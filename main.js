/* ===========================================================
   main.js  - things shared by all three chapters:
   1) floating hearts and twinkling sparkles
   2) the envelope on Page 1
   3) moving from one chapter (scene) to the next
   =========================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. SPARKLES + FLOATING HEARTS ---------- */
  var canvas = document.getElementById('sky');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, sparkles = [], hearts = [];

  function rand(a, b) { return a + Math.random() * (b - a); }

  function build() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var i, n = Math.round((W * H) / 15000);
    sparkles = [];
    for (i = 0; i < n; i++) {
      sparkles.push({
        x: rand(0, W), y: rand(0, H), r: rand(3, 9),
        phase: rand(0, 6.28), speed: rand(0.8, 2.2),
        color: Math.random() < 0.5 ? '255,255,255' : '255,214,102'
      });
    }
    hearts = [];
    for (i = 0; i < 16; i++) {
      hearts.push({
        x: rand(0, W), y: rand(0, H), size: rand(9, 24),
        vy: rand(0.25, 0.7), sway: rand(0, 6.28),
        color: ['255,127,176', '255,179,207', '255,255,255', '224,69,127'][Math.floor(rand(0, 4))],
        alpha: rand(0.35, 0.75)
      });
    }
  }

  function sparkle(x, y, r, a, rgb) {       /* a little 4-point star */
    ctx.fillStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }

  function heart(x, y, s, a, rgb) {
    ctx.fillStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.5, y - s * 0.95, x, y - s * 0.4);
    ctx.bezierCurveTo(x + s * 0.5, y - s * 0.95, x + s, y - s * 0.3, x, y + s * 0.35);
    ctx.fill();
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    var i, s, h;
    for (i = 0; i < sparkles.length; i++) {
      s = sparkles[i];
      var a = reduceMotion ? 0.7 : 0.15 + 0.85 * (0.5 + 0.5 * Math.sin(t / 1000 * s.speed + s.phase));
      sparkle(s.x, s.y, s.r * (0.6 + 0.4 * a), a, s.color);
    }
    for (i = 0; i < hearts.length; i++) {
      h = hearts[i];
      if (!reduceMotion) {
        h.y -= h.vy;
        h.x += Math.sin(t / 1500 + h.sway) * 0.35;
        if (h.y < -30) { h.y = H + 30; h.x = rand(0, W); }
      }
      heart(h.x, h.y, h.size, h.alpha, h.color);
    }
  }

  function loop(t) { draw(t); requestAnimationFrame(loop); }

  build();
  if (reduceMotion) { draw(0); } else { requestAnimationFrame(loop); }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { build(); if (reduceMotion) draw(0); }, 200);
  });

  /* ---------- 2. THE ENVELOPE (tap to open / close) ---------- */
  var envelope = document.getElementById('envelope');
  if (envelope) {
    envelope.addEventListener('click', function () {
      var open = envelope.classList.toggle('open');
      envelope.setAttribute('aria-expanded', open ? 'true' : 'false');
      envelope.setAttribute('aria-label', open ? 'Close the envelope' : 'Open the envelope');
    });
  }

  /* ---------- 3. SCENE SWITCHING ----------
     goToScene(2) fades Page 1 out and Page 2 in. The other
     chapters call this too (e.g. when the hug is done -> goToScene(3)). */
  function goToScene(n) {
    var next = document.getElementById('scene' + n);
    var current = document.querySelector('.scene.active');
    if (!next || next === current) return;

    if (current) {
      current.classList.add('leaving');
      current.classList.remove('active');
      setTimeout(function () { current.classList.remove('leaving'); }, 1100);
    }
    next.classList.add('active');
    document.dispatchEvent(new CustomEvent('scenechange', { detail: n }));
  }
  window.goToScene = goToScene;

  document.getElementById('play').addEventListener('click', function () { goToScene(2); });

  /* handy for testing: yoursite/#scene3 jumps straight to chapter 3 */
  var m = /^#scene([123])$/.exec(window.location.hash);
  if (m && m[1] !== '1') {
    document.getElementById('scene1').classList.remove('active');
    document.getElementById('scene' + m[1]).classList.add('active');
    document.dispatchEvent(new CustomEvent('scenechange', { detail: +m[1] }));
  }
})();
