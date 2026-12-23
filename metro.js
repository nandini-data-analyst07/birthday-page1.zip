/* ===========================================================
   metro.js  - PAGE 2: the metro station game (top-down view)

   How it works, in plain words:
   - The station is drawn with code (no image files needed).
   - You walk with the arrow buttons (hold them) and hop with JUMP.
   - Low things (benches, bags, signs, rolling suitcases) can be
     jumped over.  Tall things (pillars, gates, people) must be
     dodged.  If you bump a person you just stumble back - no
     game over, you simply try again.
   - Reach Abhay and a hug plays, then the NEXT button unlocks Page 3.

   Want to change the level?  Look for  LEVEL  below.
   =========================================================== */
(function () {
  'use strict';

  var canvas = document.getElementById('metroCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  var PX = 2;                 /* every game unit = 2 real canvas pixels */
  var VW = 320, VH = 200;     /* what the player sees, in game units   */
  var WORLD_W = 1440;         /* how long the platform is              */
  canvas.width = VW * PX;
  canvas.height = VH * PX;

  var Y_MIN = 58, Y_MAX = 164;        /* walkable strip (feet position) */
  var X_MIN = 14, X_MAX = WORLD_W - 14;
  var SPEED = 62;                     /* walking speed, units per second */
  var JUMP_TIME = 0.62, JUMP_HEIGHT = 15;

  var elWrap = document.getElementById('gameWrap');
  var elToast = document.getElementById('mToast');
  var elWin = document.getElementById('mWin');
  var elNext = document.getElementById('mNext');
  var elBar = document.getElementById('mBar');
  var elPin = document.getElementById('mPin');

  /* ---------------------------------------------------------
     LEVEL  - change the numbers here to move things around.
     x = how far along the platform, y = up/down on the platform
     (y goes from about 60 at the top edge to 164 at the bottom)
     --------------------------------------------------------- */
  var START = { x: 70, y: 110 };
  var BOY = { x: 1370, y: 110 };

  /* tall things - you must walk AROUND them.  w/h = size on the floor */
  var SOLIDS = [
    { t: 'pillar', x: 238, y: 96,  w: 16, h: 10 },
    { t: 'gate',   x: 560, y: 70,  w: 14, h: 12 },   /* ticket gates with a gap between */
    { t: 'gate',   x: 560, y: 134, w: 14, h: 12 },
    { t: 'pillar', x: 808, y: 76,  w: 16, h: 10 },
    { t: 'pillar', x: 808, y: 132, w: 16, h: 10 },
    { t: 'vend',   x: 968, y: 62,  w: 22, h: 10 },
    { t: 'pillar', x: 1150, y: 104, w: 16, h: 10 }
  ];

  /* low things - you can JUMP over these (or walk around) */
  var LOWS = [
    { t: 'bench', x: 118, y: 70,  w: 40, h: 8 },
    { t: 'bag',   x: 168, y: 134, w: 14, h: 8 },
    { t: 'sign',  x: 398, y: 100, w: 9,  h: 7 },
    { t: 'bench', x: 478, y: 140, w: 40, h: 8 },
    { t: 'pile',  x: 896, y: 100, w: 26, h: 9 },
    { t: 'bench', x: 1030, y: 84,  w: 60, h: 8 },
    { t: 'bench', x: 1030, y: 138, w: 60, h: 8 },
    { t: 'bag',   x: 1288, y: 92, w: 14, h: 8 }
  ];

  /* people walking up and down - wait for a gap, then dash through */
  var PEOPLE_DEF = [
    { x: 332,  minY: 62, maxY: 160, speed: 30, y: 80,  shirt: '#7aa7e8', hair: '#3b2a2a' },
    { x: 452,  minY: 62, maxY: 160, speed: 38, y: 150, shirt: '#8bd3a8', hair: '#6b3f2a' },
    { x: 700,  minY: 62, maxY: 160, speed: 34, y: 110, shirt: '#f2c14e', hair: '#222' },
    { x: 852,  minY: 62, maxY: 160, speed: 50, y: 70,  shirt: '#b98ae6', hair: '#2a2a3b' },
    { x: 1100, minY: 62, maxY: 160, speed: 42, y: 140, shirt: '#ff9f80', hair: '#5a3a1f' },
    { x: 1214, minY: 62, maxY: 160, speed: 46, y: 90,  shirt: '#6fcfd0', hair: '#1f1f1f' }
  ];

  /* rolling suitcases coming towards you - hop over them! */
  var ROLLERS_DEF = [
    { y: 100, speed: 46, minX: 640, maxX: 790, x: 760, color: '#e0457f' },
    { y: 76,  speed: 40, minX: 740, maxX: 900, x: 880, color: '#5aa9e6' },
    { y: 120, speed: 56, minX: 1150, maxX: 1290, x: 1260, color: '#f2c14e' },
    { y: 88,  speed: 60, minX: 1240, maxX: 1340, x: 1330, color: '#8bd3a8' }
  ];

  /* ---------- characters ---------- */
  var sprites = {};
  var images = { her: new Image(), abhay: new Image() };
  images.her.src = 'her.png';
  images.abhay.src = 'abhay.png';

  function makeSprite(img, hUnits) {
    var th = Math.round(hUnits * PX);
    var tw = Math.round(img.width * th / img.height);
    var w = img.width, h = img.height, src = img;
    while (h / 2 > th) {                       /* shrink in halves => smoother */
      var t = document.createElement('canvas');
      t.width = Math.round(w / 2); t.height = Math.round(h / 2);
      var tc = t.getContext('2d');
      tc.imageSmoothingQuality = 'high';
      tc.drawImage(src, 0, 0, t.width, t.height);
      src = t; w = t.width; h = t.height;
    }
    var c = document.createElement('canvas');
    c.width = tw; c.height = th;
    var x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, tw, th);
    return c;
  }
  function buildSprites() {
    sprites.her = makeSprite(images.her, 34);
    sprites.abhay = makeSprite(images.abhay, 36);
  }
  var loaded = 0;
  function onImg() { if (++loaded === 2) buildSprites(); }
  images.her.onload = onImg; images.abhay.onload = onImg;
  if (images.her.complete) onImg();
  if (images.abhay.complete) onImg();

  /* ---------- input ---------- */
  var keys = { left: false, right: false, up: false, down: false };
  var wantJump = false;

  function setKey(k, v) {
    if (k === 'jump') { if (v) wantJump = true; return; }
    keys[k] = v;
  }
  var KEYMAP = {
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
    ' ': 'jump'
  };
  window.addEventListener('keydown', function (e) {
    if (!active) return;
    var k = KEYMAP[e.key];
    if (k) { e.preventDefault(); if (!e.repeat || k !== 'jump') setKey(k, true); }
  });
  window.addEventListener('keyup', function (e) {
    var k = KEYMAP[e.key];
    if (k && k !== 'jump') setKey(k, false);
  });
  window.addEventListener('blur', function () { keys.left = keys.right = keys.up = keys.down = false; });

  /* on-screen buttons: press and HOLD */
  Array.prototype.forEach.call(document.querySelectorAll('#scene2 [data-k]'), function (btn) {
    var k = btn.getAttribute('data-k');
    function down(e) {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      btn.classList.add('on'); setKey(k, true);
    }
    function up(e) { btn.classList.remove('on'); if (k !== 'jump') setKey(k, false); }
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });

  /* ---------- game state ---------- */
  var active = false, last = 0, time = 0;
  var p, boy, people, rollers, pops, parts, state, hugT, camX, shown;

  function reset() {
    p = { x: START.x, y: START.y, face: 1, jumpT: 0, stun: 0, kvx: 0, walk: 0, moving: false };
    boy = { x: BOY.x, y: BOY.y };
    people = PEOPLE_DEF.map(function (d, i) {
      return { x: d.x, y: d.y, minY: d.minY, maxY: d.maxY, vy: (i % 2 ? -1 : 1) * d.speed, shirt: d.shirt, hair: d.hair, walk: i };
    });
    rollers = ROLLERS_DEF.map(function (d) {
      return { x: d.x, y: d.y, vx: -d.speed, minX: d.minX, maxX: d.maxX, color: d.color, spin: 0 };
    });
    pops = []; parts = [];
    state = 'play'; hugT = 0; camX = 0; shown = false;
    elWin.classList.remove('show');
    elToast.classList.remove('gone');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elToast.classList.add('gone'); }, 6500);
    keys.left = keys.right = keys.up = keys.down = false; wantJump = false;
  }
  var toastTimer = 0;

  /* ---------- collisions ---------- */
  function feetBox(o) { return { x: o.x - 5, y: o.y - 5, w: 10, h: 5 }; }
  function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function airborne() { return p.jumpT > 0.1 && p.jumpT < JUMP_TIME - 0.1; }

  function blocked() {
    if (p.x < X_MIN || p.x > X_MAX || p.y < Y_MIN || p.y > Y_MAX) return true;
    var f = feetBox(p), i;
    for (i = 0; i < SOLIDS.length; i++) if (hit(f, SOLIDS[i])) return true;
    if (!airborne()) for (i = 0; i < LOWS.length; i++) if (hit(f, LOWS[i])) return true;
    return false;
  }
  function tryMove(dx, dy) {
    p.x += dx; if (blocked()) p.x -= dx;
    p.y += dy; if (blocked()) p.y -= dy;
  }
  function unstick() {                         /* after landing on top of something */
    if (!blocked()) return;
    for (var r = 1; r < 40; r++) {
      for (var a = 0; a < 8; a++) {
        var ox = p.x, oy = p.y;
        p.x = ox + Math.cos(a * Math.PI / 4) * r; p.y = oy + Math.sin(a * Math.PI / 4) * r;
        if (!blocked()) return;
        p.x = ox; p.y = oy;
      }
    }
  }
  function pop(text, x, y) { pops.push({ text: text, x: x, y: y, t: 0 }); }
  function bump(fromX) {
    if (p.stun > 0) return;
    p.stun = 0.9;
    p.kvx = (p.x < fromX ? -1 : 1) * 120;
    pop('oops!', p.x, p.y - 38);
  }

  /* ---------- update ---------- */
  function update(dt) {
    time += dt;

    /* people and suitcases always move */
    var i, o;
    for (i = 0; i < people.length; i++) {
      o = people[i];
      o.y += o.vy * dt; o.walk += dt * 6;
      if (o.y < o.minY) { o.y = o.minY; o.vy = Math.abs(o.vy); }
      if (o.y > o.maxY) { o.y = o.maxY; o.vy = -Math.abs(o.vy); }
    }
    for (i = 0; i < rollers.length; i++) {
      o = rollers[i];
      o.x += o.vx * dt; o.spin += dt * 10;
      if (o.x < o.minX) o.x = o.maxX;
    }

    if (state === 'play') {
      /* jump */
      if (wantJump && p.jumpT === 0 && p.stun <= 0) p.jumpT = 0.0001;
      wantJump = false;
      if (p.jumpT > 0) {
        p.jumpT += dt;
        if (p.jumpT >= JUMP_TIME) { p.jumpT = 0; unstick(); }
      }

      /* walk */
      var dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      var dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (p.stun > 0) { p.stun -= dt; dx = dy = 0; }
      if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
      p.moving = !!(dx || dy);
      if (dx) p.face = dx > 0 ? 1 : -1;
      if (p.moving) p.walk += dt * 11;
      tryMove(dx * SPEED * dt, dy * SPEED * dt);

      if (p.kvx) {                                  /* stumble back after a bump */
        tryMove(p.kvx * dt, 0);
        p.kvx *= Math.pow(0.0008, dt);
        if (Math.abs(p.kvx) < 4) p.kvx = 0;
      }

      /* bumping into people and suitcases */
      var f = feetBox(p);
      for (i = 0; i < people.length; i++) {
        o = people[i];
        if (hit(f, { x: o.x - 5, y: o.y - 5, w: 10, h: 5 })) bump(o.x);
      }
      if (!airborne()) {
        for (i = 0; i < rollers.length; i++) {
          o = rollers[i];
          if (hit(f, { x: o.x - 7, y: o.y - 5, w: 14, h: 5 })) bump(o.x);
        }
      }

      /* reached Abhay? */
      if (Math.abs(p.x - (boy.x - 14)) < 16 && Math.abs(p.y - boy.y) < 14 && p.stun <= 0) {
        state = 'meet'; hugT = 0; p.jumpT = 0; p.moving = false; elToast.classList.add('gone');
      }
    } else {
      hugT += dt;
      if (state === 'meet') {                        /* walk the last steps together */
        var tx = boy.x - 10, ty = boy.y;
        p.x += (tx - p.x) * Math.min(1, dt * 6);
        p.y += (ty - p.y) * Math.min(1, dt * 6);
        p.face = 1; p.walk += dt * 10;
        if (hugT > 0.55) { state = 'hug'; hugT = 0; }
      } else if (state === 'hug') {
        if (Math.random() < dt * 14) {
          parts.push({ x: boy.x - 6 + (Math.random() - .5) * 14, y: boy.y - 30, vx: (Math.random() - .5) * 26, vy: -20 - Math.random() * 22,
                       s: 4 + Math.random() * 5, t: 0, c: ['#ff6fa3', '#ffb3cf', '#ffffff', '#e0457f'][Math.floor(Math.random() * 4)] });
        }
        if (hugT > 2.4 && !shown) { shown = true; elWin.classList.add('show'); }
      }
    }

    /* camera follows you */
    var target = Math.max(0, Math.min(WORLD_W - VW, p.x - 120));
    camX += (target - camX) * Math.min(1, dt * 6);

    /* little effects */
    for (i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; pops[i].y -= 14 * dt; if (pops[i].t > 1) pops.splice(i, 1); }
    for (i = parts.length - 1; i >= 0; i--) {
      o = parts[i]; o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 8 * dt;
      if (o.t > 1.6) parts.splice(i, 1);
    }

    /* progress bar */
    var prog = Math.max(0, Math.min(1, (p.x - START.x) / (boy.x - 14 - START.x)));
    elBar.style.width = (prog * 100) + '%';
    elPin.style.left = (prog * 100) + '%';
  }

  /* ---------- drawing helpers (everything is made of little rectangles) ---------- */
  function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  function box(x, y, w, h, H, top, front, edge) {          /* a simple 3D-looking block */
    R(x + 1, y + h - 1, w, 3, 'rgba(168,40,94,.22)');      /* shadow */
    R(x - 1, y - H - 1, w + 2, H + h + 2, edge);
    R(x, y - H + h, w, H, front);
    R(x, y - H, w, h, top);
    R(x, y - H, w, 1, 'rgba(255,255,255,.55)');
  }

  var HEART = ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...'];
  function heartPix(x, y, c, s) {
    s = s || 1;
    for (var r = 0; r < HEART.length; r++) for (var q = 0; q < 7; q++) if (HEART[r][q] === '1') R(x + q * s, y + r * s, s, s, c);
  }

  /* ---- the station floor, drawn once ---- */
  var bg = document.createElement('canvas');
  bg.width = WORLD_W * PX; bg.height = VH * PX;
  (function paintStation() {
    var save = ctx;
    var bx = bg.getContext('2d');
    bx.scale(PX, PX);
    ctx = bx;
    var x, y, seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    /* tracks (top and bottom) */
    function track(y0) {
      R(0, y0, WORLD_W, 30, '#7a6280');
      for (var sx = 2; sx < WORLD_W; sx += 8) R(sx, y0 + 2, 3, 26, '#9b7864');
      R(0, y0 + 7, WORLD_W, 3, '#d7d2d8'); R(0, y0 + 7, WORLD_W, 1, '#ffffff');
      R(0, y0 + 20, WORLD_W, 3, '#d7d2d8'); R(0, y0 + 20, WORLD_W, 1, '#ffffff');
    }
    track(0); track(170);

    /* floor tiles */
    for (y = 34; y < 168; y += 16) {
      for (x = 0; x < WORLD_W; x += 16) {
        R(x, y, 16, 16, ((x / 16 + y / 16) & 1) ? '#fdf3dc' : '#fbe4ea');
        R(x, y, 16, 1, '#f0cfd9'); R(x, y, 1, 16, '#f0cfd9');
        if (rnd() < 0.18) R(x + 3 + Math.floor(rnd() * 9), y + 3 + Math.floor(rnd() * 9), 1, 1, '#f3bccd');
      }
    }
    R(0, 34, WORLD_W, 134 - 0, 'rgba(0,0,0,0)');

    /* dotted guide line down the middle */
    for (x = 80; x < WORLD_W - 60; x += 14) R(x, 111, 7, 2, '#f4a6c4');

    /* yellow safety strips along both platform edges */
    function strip(y0) {
      R(0, y0, WORLD_W, 5, '#f6c445'); R(0, y0, WORLD_W, 1, '#fde08a'); R(0, y0 + 4, WORLD_W, 1, '#d19a1f');
      for (var dx = 1; dx < WORLD_W; dx += 4) R(dx, y0 + 2, 1, 1, '#d19a1f');
    }
    strip(30); strip(168 - 1);
    R(0, 29, WORLD_W, 1, '#8e2150'); R(0, 173, WORLD_W, 1, '#8e2150');

    /* escalator at the start (like your reference picture) */
    R(2, 38, 50, 126, '#6f5b78');
    R(6, 42, 42, 118, '#3d4a5c');
    for (y = 46; y < 158; y += 5) { R(8, y, 38, 4, '#f2c14e'); R(8, y + 3, 38, 1, '#d9a82a'); }
    R(2, 38, 4, 126, '#2c8f94'); R(48, 38, 4, 126, '#2c8f94');
    R(2, 38, 50, 3, '#e0457f'); R(2, 161, 50, 3, '#e0457f');

    /* heart mat where Abhay waits */
    R(BOY.x - 30, BOY.y - 12, 60, 28, '#ffd3e1');
    R(BOY.x - 30, BOY.y - 12, 60, 2, '#ff9fc1'); R(BOY.x - 30, BOY.y + 14, 60, 2, '#ff9fc1');
    heartPix(BOY.x - 4, BOY.y + 4, '#ff6fa3', 2);

    /* far wall at the end of the platform */
    R(WORLD_W - 12, 30, 12, 140, '#e7a3b8'); R(WORLD_W - 12, 30, 2, 140, '#ffffff');

    ctx = save;
  })();

  /* ---- things that get drawn every frame ---- */
  function drawSolid(o) {
    if (o.t === 'pillar') {
      box(o.x, o.y, o.w, o.h, 20, '#f9cfdb', '#e59ab4', '#a8285e');
      R(o.x, o.y - 6, o.w, 2, '#a8285e');
    } else if (o.t === 'gate') {
      box(o.x, o.y, o.w, o.h, 12, '#c9c5d0', '#8e8a9c', '#4a4658');
      R(o.x + 3, o.y - 9, 8, 4, '#ff6fa3');
      R(o.x + (o.y < 100 ? 2 : -5), o.y + 3, 4, 1, '#ffd166');
    } else if (o.t === 'vend') {
      box(o.x, o.y, o.w, o.h, 24, '#d9b3e8', '#8f6bb0', '#4a2f66');
      R(o.x + 3, o.y - 18, o.w - 6, 11, '#2b2540');
      for (var k = 0; k < 3; k++) R(o.x + 4 + k * 5, o.y - 16, 3, 4, ['#ff6fa3', '#ffd166', '#8bd3a8'][k]);
      R(o.x + 5, o.y - 5, o.w - 10, 3, '#2b2540');
    }
  }
  function drawLow(o) {
    if (o.t === 'bench') {
      box(o.x, o.y, o.w, o.h, 5, '#e6b27d', '#b97f4e', '#7a4a2a');
      for (var s = 3; s < o.w - 2; s += 6) R(o.x + s, o.y - 5, 1, o.h, '#b97f4e');
      R(o.x + 2, o.y + o.h, 2, 3, '#7a4a2a'); R(o.x + o.w - 4, o.y + o.h, 2, 3, '#7a4a2a');
    } else if (o.t === 'bag') {
      box(o.x, o.y, o.w, o.h, 8, '#ff9fc1', '#e0457f', '#8e2150');
      R(o.x + 4, o.y - 11, 6, 2, '#8e2150');
    } else if (o.t === 'sign') {
      R(o.x + 1, o.y + 5, o.w, 2, 'rgba(168,40,94,.22)');
      R(o.x, o.y - 6, o.w, 12, '#7a4a2a'); R(o.x + 1, o.y - 5, o.w - 2, 10, '#ffd166');
      R(o.x + 3, o.y - 3, 3, 4, '#7a4a2a'); R(o.x + 3, o.y + 2, 3, 1, '#7a4a2a');
    } else if (o.t === 'pile') {
      box(o.x, o.y, 14, o.h, 8, '#9ad1d4', '#4aa3a8', '#27666b');
      box(o.x + 12, o.y + 1, 14, o.h - 1, 12, '#ffe08a', '#e8b83f', '#8a6a1a');
      box(o.x + 5, o.y - 2, 12, 6, 6, '#ffb3cf', '#e0457f', '#8e2150');
    }
  }
  function drawPerson(o) {
    var x = Math.round(o.x), y = Math.round(o.y), step = Math.sin(o.walk) > 0 ? 1 : 0;
    R(x - 5, y - 1, 11, 3, 'rgba(168,40,94,.22)');
    R(x - 4, y - 5 + step, 3, 5 - step, '#3b3552'); R(x + 1, y - 6 + (1 - step), 3, 5 + step - 1 + 1, '#3b3552');
    R(x - 5, y - 13, 10, 8, o.shirt); R(x - 6, y - 13, 1, 6, o.shirt); R(x + 5, y - 13, 1, 6, o.shirt);
    R(x - 5, y - 13, 10, 1, 'rgba(255,255,255,.45)');
    R(x - 4, y - 20, 8, 7, '#f6c9a8');
    R(x - 4, y - 22, 8, 3, o.hair); R(x - 5, y - 20, 1, 3, o.hair);
    R(x - 2, y - 17, 1, 1, '#2b2540'); R(x + 1, y - 17, 1, 1, '#2b2540');
  }
  function drawRoller(o) {
    var x = Math.round(o.x), y = Math.round(o.y);
    R(x - 7, y - 1, 15, 3, 'rgba(168,40,94,.22)');
    R(x - 8, y - 12, 16, 11, '#3b3552');
    R(x - 7, y - 11, 14, 9, o.color);
    R(x - 7, y - 11, 14, 1, 'rgba(255,255,255,.5)');
    R(x - 1, y - 11, 2, 9, 'rgba(0,0,0,.18)');
    R(x + 6, y - 16, 2, 5, '#3b3552');                       /* handle */
    R(x - 6 + (Math.sin(o.spin) > 0 ? 0 : 1), y - 2, 3, 2, '#2b2540');
    R(x + 3 - (Math.sin(o.spin) > 0 ? 0 : 1), y - 2, 3, 2, '#2b2540');
  }

  function drawSprite(img, x, y, o) {                          /* x,y = feet */
    if (!img) return;
    o = o || {};
    var w = img.width / PX, h = img.height / PX;
    ctx.save();
    ctx.translate(Math.round(x * 2) / 2, y);
    ctx.rotate(o.rot || 0);
    ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }

  function drawTrain() {
    var len = 460, loopW = WORLD_W + len + 400;
    var tx = ((time * 150) % loopW) - len - 100;
    for (var c = 0; c < 4; c++) {
      var x = tx + c * 116;
      if (x > camX + VW || x + 112 < camX) continue;
      R(x, 5, 112, 20, '#3d4a5c');
      R(x + 1, 6, 110, 18, '#9ad1d4');
      R(x + 1, 6, 110, 3, '#c9eef0');
      R(x + 1, 14, 110, 3, '#ff6fa3');
      for (var w = 0; w < 5; w++) R(x + 8 + w * 21, 18, 14, 4, '#27666b');
      R(x + 20, 8, 12, 4, '#cfd3da'); R(x + 74, 8, 12, 4, '#cfd3da');
    }
  }

  function drawBoy(t) {
    var near = Math.abs(p.x - boy.x) < 150;
    var bob = Math.sin(t * (near ? 7 : 3.5)) * (near ? 1.6 : 1);
    var rot = 0, sx = 1, sy = 1, x = boy.x, y = boy.y;
    if (state === 'hug') { rot = -0.09 + Math.sin(t * 5) * 0.03; sy = 1 + Math.sin(t * 9) * 0.02; }
    R(x - 8, y - 1, 17, 3, 'rgba(168,40,94,.25)');
    drawSprite(sprites.abhay, x, y + (state === 'hug' ? 0 : bob * -1), { rot: rot, sy: sy });
    if (state === 'play') {                                    /* floating heart above his head */
      var hy = y - 46 + Math.sin(t * 3) * 2;
      heartPix(x - 7, hy, '#ffffff', 3); heartPix(x - 6, hy + 1, '#ff6fa3', 2);
    }
  }

  function draw(t) {
    ctx.setTransform(PX, 0, 0, PX, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#fbe4ea'; ctx.fillRect(0, 0, VW, VH);

    var cx = Math.round(camX);
    ctx.drawImage(bg, cx * PX, 0, VW * PX, VH * PX, 0, 0, VW, VH);

    ctx.save();
    ctx.translate(-cx, 0);
    drawTrain();

    /* collect everything that stands on the floor, then draw from back to front */
    var list = [], i, o;
    for (i = 0; i < SOLIDS.length; i++) if (SOLIDS[i].x > cx - 40 && SOLIDS[i].x < cx + VW + 40) list.push({ d: SOLIDS[i].y + SOLIDS[i].h, f: drawSolid, o: SOLIDS[i] });
    for (i = 0; i < LOWS.length; i++)   if (LOWS[i].x > cx - 60 && LOWS[i].x < cx + VW + 40) list.push({ d: LOWS[i].y + LOWS[i].h, f: drawLow, o: LOWS[i] });
    for (i = 0; i < people.length; i++) list.push({ d: people[i].y, f: drawPerson, o: people[i] });
    for (i = 0; i < rollers.length; i++) list.push({ d: rollers[i].y, f: drawRoller, o: rollers[i] });
    list.push({ d: boy.y, f: function () { drawBoy(t); }, o: null });
    list.push({ d: p.y, f: drawPlayer, o: null });
    list.sort(function (a, b) { return a.d - b.d; });
    for (i = 0; i < list.length; i++) list[i].f(list[i].o);

    /* effects */
    for (i = 0; i < parts.length; i++) {
      o = parts[i]; ctx.globalAlpha = Math.max(0, 1 - o.t / 1.6);
      heartPix(o.x, o.y, o.c, Math.max(1, Math.round(o.s / 3))); ctx.globalAlpha = 1;
    }
    if (state === 'hug') {                                      /* the big hug heart */
      var k = Math.min(1, hugT * 2), bounce = 1 + Math.sin(hugT * 8) * 0.06;
      var s = Math.max(1, Math.round(5 * k * bounce));
      heartPix(boy.x - 7 - 3.5 * s + 3.5, boy.y - 66, '#ffffff', s + 1);
      heartPix(boy.x - 3.5 * s, boy.y - 66 + 1, '#ff6fa3', s);
    }
    ctx.font = '9px Pacifico, "Brush Script MT", cursive';
    ctx.textAlign = 'center';
    for (i = 0; i < pops.length; i++) {
      o = pops[i]; ctx.globalAlpha = 1 - o.t;
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText(o.text, o.x, o.y);
      ctx.fillStyle = '#e0457f'; ctx.fillText(o.text, o.x, o.y); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawPlayer() {
    var z = 0;
    if (p.jumpT > 0) z = Math.sin(Math.PI * p.jumpT / JUMP_TIME) * JUMP_HEIGHT;
    var sx = 1, sy = 1, rot = 0, alpha = 1;
    if (state === 'play') {
      if (p.moving && z === 0) { sy = 1 + Math.sin(p.walk * 2) * 0.035; sx = 1 - Math.sin(p.walk * 2) * 0.02; rot = Math.sin(p.walk) * 0.05; }
      if (z > 0) { sy = 1.06; sx = 0.96; }
      if (p.stun > 0 && Math.floor(p.stun * 14) % 2) alpha = 0.35;
    } else if (state === 'meet') {
      rot = Math.sin(p.walk) * 0.05;
    } else if (state === 'hug') {
      rot = 0.09 - Math.sin(hugT * 5) * 0.03; sy = 1 + Math.sin(hugT * 9) * 0.02;
    }
    var shade = 1 - z / (JUMP_HEIGHT * 2.2);
    R(p.x - 7 * shade, p.y - 1, 14 * shade, 3, 'rgba(168,40,94,.28)');
    drawSprite(sprites.her, p.x, p.y - z, { flip: p.face < 0, sx: sx, sy: sy, rot: rot, alpha: alpha });
  }

  /* ---------- main loop ---------- */
  function frame(now) {
    if (!active) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    update(dt);
    draw(time);
    requestAnimationFrame(frame);
  }

  function start() {
    reset();
    if (active) return;
    active = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  function stop() { active = false; }

  document.addEventListener('scenechange', function (e) {
    if (e.detail === 2) start(); else stop();
  });
  if (document.getElementById('scene2').classList.contains('active')) start();

  elNext.addEventListener('click', function () {
    if (window.goToScene) window.goToScene(3);
  });

  /* tiny helper for testing in the browser console */
  window.__metro = {
    teleport: function (x, y) { p.x = x; p.y = y || p.y; },
    state: function () { return { x: p.x, y: p.y, state: state, jump: p.jumpT, stun: p.stun }; }
  };
})();
