/* PAGE 3 (walk + flowers) and PAGE 4 (cake + letter) */
(function () {
  'use strict';

  /* ===== EDIT YOUR WORDS HERE ===== */
  var FLOWERS = [
    { type: 'spider', name: 'Spider lily', msg: 'Every road feels shorter when I imagine walking it with you.' },
    { type: 'lotus',  name: 'Lotus', msg: 'Even with all this distance, what we have keeps blooming.' },
    { type: 'lily',   name: 'Lily', msg: 'My favourite place is right next to you, my pretty boy.' },
    { type: 'evil',   name: 'Uh oh... an evil flower', msg: 'It wants to keep us apart. Shall we beat it together?' }
  ];
  var LETTER = 'Happy Birthday, Abhay!\n\nI wish I could be there today. Until then, this little world is ours.\n\nI love you, my pretty boy.';
  var SECONDS = 3;   /* walking time before each new flower */

  var $ = function (id) { return document.getElementById(id); };
  var c = $('walkCanvas'), g = c.getContext('2d');
  var W = 320, H = 200, dist = 0, walked = 0, index = 0, flower = null, holding = false, last = 0;
  function img(src) { var i = new Image(); i.src = src; return i; }
  var her = img('her.png'), abhay = img('abhay.png');

  function R(x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); }
  function oval(x, y, rx, ry, a, col) {
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.3); g.fill();
  }
  function drawFlower(type, x, y) {
    var i, a;
    R(x - 1, y, 3, 30, '#2f8f55'); oval(x + 6, y + 20, 7, 3, -0.5, '#3fae67');
    if (type === 'spider') {
      for (i = 0; i < 8; i++) {
        var s = i < 4 ? -1 : 1, k = i % 4;
        g.strokeStyle = '#3f6fe0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + s * (6 + k * 5), y - 22 + k * 3, x + s * (16 + k * 3), y - 5 + k * 3); g.stroke();
        g.strokeStyle = '#a9ccff'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + s * (3 + k * 6), y - 36 + k * 5, x + s * (13 + k * 5), y - 22 + k * 5); g.stroke();
      }
    } else if (type === 'lotus') {
      [-1.2, 1.2, -0.65, 0.65, 0].forEach(function (p, n) {
        oval(x + Math.sin(p) * 10, y - Math.cos(p) * 10, 5, 13, p, n < 2 ? '#e0457f' : n < 4 ? '#f47fb0' : '#ffc1da');
      });
      oval(x, y + 1, 9, 3, 0, '#fff3c4');
    } else {
      var evil = type === 'evil';
      for (i = 0; i < 6; i++) {
        a = i * Math.PI / 3 + Math.PI / 6;
        oval(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 11, evil ? 3 : 5, a, evil ? (i % 2 ? '#4b0f5e' : '#23102e') : (i % 2 ? '#ffffff' : '#ffe3ee'));
      }
      oval(x, y, 5, 5, 0, evil ? '#8cff4a' : '#ffd666');
      if (evil) { R(x - 3, y - 2, 2, 2, '#c4003a'); R(x + 2, y - 2, 2, 2, '#c4003a'); R(x - 3, y + 2, 7, 1, '#23102e'); }
    }
  }
  function person(p, x, h, bob) {
    if (!p.complete || !p.width) return 0;
    var w = Math.round(h * p.width / p.height);
    g.drawImage(p, x, 168 - h + bob, w, h);
    return w;
  }
  function draw() {
    var x, i, off = dist % 32;
    R(0, 0, W, H, '#fbd3de');
    for (i = 0; i < 6; i++) {            /* bushes drift slowly */
      x = ((i * 70 - dist * 0.3) % 420 + 420) % 420 - 50;
      oval(x, 108, 30, 22, 0, '#7cc98f'); R(x - 8, 96, 3, 3, '#fff'); R(x + 10, 104, 3, 3, '#e0457f');
    }
    R(0, 120, W, 70, '#e9c3a6');          /* footpath tiles */
    for (x = -off; x < W; x += 32) {
      for (i = 0; i < 4; i++) {
        var sx = x + (i % 2) * 16;
        R(sx, 122 + i * 17, 30, 15, (i % 2) ? '#f3d5bb' : '#efcdb0');
      }
    }
    R(0, 118, W, 4, '#a8285e'); R(0, 190, W, 10, '#7cc98f');
    var bob = holding && !flower ? Math.round(Math.sin(walked * 14)) : 0;
    var w = person(her, 70, 78, bob);
    person(abhay, 70 + w - 6, 84, -bob);
    R(70 + w - 6, 132, 8, 5, '#f6c9a8');  /* joined hands */
    if (flower) drawFlower(flower.type, flower.x, 135);
  }
  function loop(t) {
    var dt = Math.min((t - last) / 1000, 0.05); last = t;
    if ($('scene3').classList.contains('active')) {
      if (holding && $('wCard').hidden) {
        if (!flower) {
          dist += 45 * dt; walked += dt;
          if (walked >= SECONDS && index < FLOWERS.length) {
            flower = { type: FLOWERS[index].type, x: W + 20 };
            walked = 0;
          }
        } else if (flower.x > 215) { flower.x -= 45 * dt; dist += 45 * dt; }
      }
      var ready = flower && flower.x <= 215;
      $('wHint').textContent = ready ? 'Tap the flower' : 'Hold WALK to stroll together';
      draw();
    }
    requestAnimationFrame(loop);
  }

  function hold(v) { return function (e) { e.preventDefault(); holding = v; }; }
  var btn = $('walkBtn');
  btn.addEventListener('pointerdown', hold(true));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { btn.addEventListener(n, hold(false)); });
  function key(v) {
    return function (e) {
      if ($('scene3').classList.contains('active') && (e.key === 'ArrowRight' || e.key === 'd')) holding = v;
    };
  }
  window.addEventListener('keydown', key(true));
  window.addEventListener('keyup', key(false));
  window.addEventListener('blur', function () { holding = false; });

  c.addEventListener('click', function (e) {
    if (!flower || flower.x > 215) return;
    var r = c.getBoundingClientRect();
    if (Math.abs((e.clientX - r.left) / r.width * W - flower.x) > 40) return;
    $('wName').textContent = FLOWERS[index].name;
    $('wMsg').textContent = FLOWERS[index].msg;
    $('wOk').textContent = flower.type === 'evil' ? 'Fight it together' : 'Keep walking';
    $('wCard').hidden = false; holding = false;
  });
  $('wOk').addEventListener('click', function () {
    $('wCard').hidden = true; flower = null; index++;
    if (index >= FLOWERS.length) window.goToScene(4);
  });

  /* ----- page 4 ----- */
  var hits = 0;
  $('evil').addEventListener('click', function () {
    hits++;
    this.style.transform = 'scale(' + (1 - hits * 0.18) + ') rotate(' + hits * 25 + 'deg)';
    if (hits === 5) { $('scene4').classList.add('won'); $('fight').hidden = true; $('party').hidden = false; $('wish').hidden = false; $('cake').hidden = false; }
  });
  $('cake').addEventListener('click', function () {
    this.classList.add('out'); $('wish').hidden = true;
    $('letter4').textContent = LETTER; $('letter4').hidden = false;
  });

  if (location.hash === '#scene4') window.goToScene(4);
  requestAnimationFrame(loop);
})();
