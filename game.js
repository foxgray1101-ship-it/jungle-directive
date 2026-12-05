/* ===========================================================================
 *  NES17 engine prelude — shared by every game at build time.
 *  Vanilla JS, one canvas, no dependencies, no network.
 * ========================================================================= */
var NES = (function () {
  "use strict";

  var cvs = document.getElementById("game");
  var ctx = cvs.getContext("2d", { alpha: false });
  var W = 256, H = 240;
  ctx.imageSmoothingEnabled = false;

  var C = {
    black: "#0b0b10", white: "#f4f4f4", gray: "#8b8b93", dark: "#2a2a33",
    red: "#e04040", green: "#5ac45a", blue: "#4a6ee0", yellow: "#f2d24b",
    cyan: "#59d6d6", magenta: "#d05ad0", orange: "#e08a3c", brown: "#8a5a2b",
    navy: "#1a2340", sky: "#5c94fc", grass: "#4a9a3a", dirt: "#a06a3a"
  };

  /* ---------- input ---------- */
  var keymap = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
    KeyZ: "a", KeyX: "b", KeyJ: "a", KeyK: "b",
    Enter: "start", Space: "a"
  };
  var keys = { left: false, right: false, up: false, down: false, a: false, b: false, start: false };
  var pressed = {};

  function setKey(name, v) {
    if (!name) return;
    if (v && !keys[name]) pressed[name] = true;
    keys[name] = v;
  }

  function onDown(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    unlock();
    setKey(k, true);
  }
  function onUp(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    setKey(k, false);
  }
  addEventListener("keydown", onDown);
  addEventListener("keyup", onUp);
  addEventListener("blur", function () {
    for (var k in keys) keys[k] = false;
  });

  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    var k = b.getAttribute("data-key");
    var down = function (e) { e.preventDefault(); unlock(); setKey(k, true); b.classList.add("on"); };
    var up = function (e) { e.preventDefault(); setKey(k, false); b.classList.remove("on"); };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });

  function just(k) { return !!pressed[k]; }

  /* ---------- audio ---------- */
  var ac = null;
  function unlock() {
    if (ac) {
      try { if (ac.state === "suspended") ac.resume(); } catch (e) {}
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    } catch (e) {}
  }
  function tone(freq, dur, type, vol) {
    if (!ac) return;
    try {
      var t0 = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol == null ? 0.045 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function noise(dur, vol) {
    if (!ac) return;
    try {
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = vol == null ? 0.05 : vol;
      src.buffer = buf;
      src.connect(g).connect(ac.destination);
      src.start();
    } catch (e) {}
  }
  function jingle(kind) {
    var seqs = {
      start: [[523, 0.07], [659, 0.07], [784, 0.1], [1047, 0.14]],
      win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25], [784, 0.1], [1047, 0.3]],
      lose: [[392, 0.12], [330, 0.12], [262, 0.2], [196, 0.3]],
      hit: [[180, 0.05], [120, 0.08]]
    };
    var seq = seqs[kind] || seqs.start;
    seq.forEach(function (s, i) {
      setTimeout(function () { tone(s[0], s[1], "square", 0.05); }, i * 90);
    });
  }

  /* ---------- drawing helpers ---------- */
  function text(str, x, y, color, size, align) {
    ctx.fillStyle = color || C.white;
    ctx.font = "bold " + (size || 8) + "px monospace";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(str), Math.round(x), Math.round(y));
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color || C.white;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function strokeRect(x, y, w, h, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color || C.white;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------- lifecycle ---------- */
  var mode = "title";
  var score = 0, lives = 3, t = 0, frameN = 0;
  var overMsg = "";
  var game = null;

  function startGame() {
    mode = "play";
    score = 0;
    lives = 3;
    t = 0;
    overMsg = "";
    if (game && game.start) game.start();
    jingle("start");
  }
  function end(win, msg) {
    if (mode !== "play") return;
    mode = win ? "win" : "over";
    overMsg = msg || (win ? "YOU WIN" : "GAME OVER");
    jingle(win ? "win" : "lose");
  }
  function addScore(n) { score += n | 0; }

  function drawHUD() {
    var label = "SCORE " + String(score).padStart(6, "0");
    text(label, 6, 5, C.white, 8);
    for (var i = 0; i < lives; i++) {
      rect(W - 10 - i * 10, 6, 6, 6, C.red);
    }
  }

  function drawTitle() {
    rect(0, 0, W, H, C.black);
    for (var i = 0; i < 60; i++) {
      var x = (i * 73 + frameN * (0.2 + (i % 3) * 0.1)) % W;
      var y = (i * 37) % H;
      rect(x, y, 1, 1, i % 4 ? "#23233a" : "#3c3c5a");
    }
    if (game && game.titleDraw) game.titleDraw(frameN);
    // title plate
    rect(10, 74, W - 20, 66, "rgba(8,8,14,0.86)");
    strokeRect(10, 74, W - 20, 66, C.gray, 1);
    text(game.title || "GAME", W / 2, 86, C.yellow, 18, "center");
    text(game.tagline || "", W / 2, 110, C.cyan, 8, "center");
    var blink = Math.floor(frameN / 24) % 2 === 0;
    if (blink) text("PRESS ENTER / TAP START", W / 2, 126, C.white, 8, "center");
    text(game.controls || "", W / 2, 162, C.gray, 8, "center");
    text("ORIGINAL 8-BIT HOMAGE", W / 2, 190, "#4a4a5e", 8, "center");
  }

  function drawOverlay() {
    rect(0, 0, W, H, "rgba(4,4,8,0.72)");
    var win = mode === "win";
    text(win ? "YOU WIN" : "GAME OVER", W / 2, 78, win ? C.yellow : C.red, 20, "center");
    if (overMsg) text(overMsg, W / 2, 108, C.white, 8, "center");
    text("SCORE " + String(score).padStart(6, "0"), W / 2, 126, C.cyan, 10, "center");
    if (Math.floor(frameN / 24) % 2 === 0) {
      text("PRESS ENTER TO PLAY AGAIN", W / 2, 156, C.white, 8, "center");
    }
  }

  function snapshot() {
    try {
      var d = ctx.getImageData(0, 0, W, H).data;
      var sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4 * 89) {
        sum += d[i] + d[i + 1] + d[i + 2];
        n++;
      }
      return n ? sum / n : 0;
    } catch (e) { return 0; }
  }

  function tick(dt) {
    frameN++;
    if (mode === "title") {
      if (pressed.start || pressed.a || pressed.b) startGame();
    } else if (mode === "play") {
      t += dt;
      if (game.update) game.update(dt);
    } else {
      if (pressed.start || pressed.a || pressed.b) startGame();
    }
    pressed = {};
  }

  function render() {
    if (mode === "title") {
      drawTitle();
      return;
    }
    rect(0, 0, W, H, C.black);
    if (game.draw) game.draw();
    drawHUD();
    if (mode === "over" || mode === "win") drawOverlay();
  }

  var last = 0, acc = 0;
  function loop(ts) {
    if (!last) last = ts;
    var elapsed = Math.min(120, ts - last);
    last = ts;
    acc += elapsed;
    var step = 1000 / 60;
    var guard = 0;
    while (acc >= step && guard++ < 5) {
      tick(step / 1000);
      acc -= step;
    }
    render();
    requestAnimationFrame(loop);
  }

  function boot(cfg) {
    game = cfg || {};
    requestAnimationFrame(loop);
  }

  var api = {
    W: W, H: H, ctx: ctx, cvs: cvs, C: C, keys: keys, just: just,
    sfx: tone, noise: noise, jingle: jingle,
    text: text, rect: rect, strokeRect: strokeRect, circle: circle, line: line,
    clamp: clamp, lerp: lerp, rand: rand, randi: randi, dist: dist, overlap: overlap,
    boot: boot, end: end, addScore: addScore,
    get score() { return score; }, set score(v) { score = v | 0; },
    get lives() { return lives; }, set lives(v) { lives = v | 0; },
    get time() { return t; },
    get frame() { return frameN; },
    get state() { return mode; },
    snapshot: snapshot,
    step: tick,
    paint: render
  };
  window.__NES = api;
  window.NES = api;
  return api;
})();


/* ===== game: jungle-directive ===== */
/* Jungle Directive — run, shoot, reach the chopper. */
(function () {
  var WORLD = 1680;
  var px, py, vx, vy, onGround, bullets, enemies, lives, cam, inv, won, dead;
  var GROUND = [
    { x: 0, y: 200, w: 210 }, { x: 250, y: 200, w: 150 }, { x: 440, y: 200, w: 110 },
    { x: 590, y: 200, w: 200 }, { x: 830, y: 200, w: 90 }, { x: 960, y: 200, w: 170 },
    { x: 1170, y: 200, w: 120 }, { x: 1330, y: 200, w: 350 }
  ];
  var FLOAT = [
    { x: 300, y: 150, w: 70 }, { x: 610, y: 146, w: 60 }, { x: 900, y: 150, w: 60 },
    { x: 1190, y: 144, w: 70 }, { x: 1400, y: 150, w: 60 }
  ];

  function reset() {
    px = 24; py = 176; vx = 0; vy = 0; onGround = false; cam = 0; lives = 3; inv = 0; won = false; dead = false;
    bullets = []; enemies = [];
    for (var i = 0; i < 12; i++) {
      var x = 330 + i * 100;
      enemies.push({ x: x, y: 174, min: x - 40, max: x + 40, dir: i % 2 ? 1 : -1, hp: 1 + (i > 7 ? 1 : 0), t: NES.rand(0.8, 2), on: true });
    }
  }

  function shoot() {
    bullets.push({ x: px + 10, y: py + 6, vx: 300, life: 1.2 });
    NES.sfx(920, 0.04, "square", 0.03);
  }

  function hurt() {
    if (inv > 0 || dead) return;
    lives--; inv = 1.6;
    NES.noise(0.12, 0.06);
    if (lives <= 0) { dead = true; NES.end(false, "THE JUNGLE WINS"); return; }
    px = Math.max(20, px - 70); py = 170; vy = 0;
  }

  function update(dt) {
    if (dead || won) return;
    inv = Math.max(0, inv - dt);

    var dir = (NES.keys.right ? 1 : 0) - (NES.keys.left ? 1 : 0);
    vx = dir * 104;
    px += vx * dt;

    if (NES.just("a")) shoot();
    if (NES.just("up") && onGround) { vy = -330; onGround = false; NES.sfx(430, 0.06, "square", 0.04); }

    vy += 940 * dt;
    var prevY = py;
    py += vy * dt;
    px = NES.clamp(px, 6, WORLD - 16);

    onGround = false;
    var plats = GROUND.concat(FLOAT);
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      if (px + 10 > p.x && px < p.x + p.w) {
        if (prevY + 16 <= p.y && py + 16 >= p.y && vy >= 0) {
          py = p.y - 16; vy = 0; onGround = true;
        }
      }
    }
    if (py > 244) hurt();

    for (var b = bullets.length - 1; b >= 0; b--) {
      var B = bullets[b];
      if (B.enemy) continue;
      B.x += B.vx * dt; B.life -= dt;
      if (B.life <= 0 || B.x > WORLD) { bullets.splice(b, 1); continue; }
      for (var e = 0; e < enemies.length; e++) {
        var E = enemies[e];
        if (!E.on) continue;
        if (NES.dist(B.x, B.y, E.x + 6, E.y + 6) < 12) {
          bullets.splice(b, 1); E.hp--;
          if (E.hp <= 0) { E.on = false; NES.addScore(80); NES.sfx(180, 0.08); }
          break;
        }
      }
    }

    for (var k = 0; k < enemies.length; k++) {
      var en = enemies[k];
      if (!en.on) continue;
      en.x += en.dir * 20 * dt;
      if (en.x < en.min) { en.x = en.min; en.dir = 1; }
      if (en.x > en.max) { en.x = en.max; en.dir = -1; }
      if (Math.abs(en.x - px) < 190) {
        en.t -= dt;
        if (en.t <= 0) {
          en.t = NES.rand(1.6, 3);
          bullets.push({ x: en.x, y: en.y + 4, vx: -140, enemy: true, life: 1.4 });
        }
      }
      if (NES.dist(px + 5, py + 8, en.x + 6, en.y + 6) < 14) hurt();
    }

    // enemy bullets live in the same array
    for (var q = bullets.length - 1; q >= 0; q--) {
      var bb = bullets[q];
      if (!bb.enemy) continue;
      bb.x += bb.vx * dt; bb.life -= dt;
      if (bb.life <= 0) { bullets.splice(q, 1); continue; }
      if (NES.dist(px + 5, py + 8, bb.x, bb.y) < 10) { bullets.splice(q, 1); hurt(); }
    }

    if (px > 1590 && py < 200) {
      won = true;
      NES.addScore(400);
      NES.end(true, "EXTRACTED");
    }
    cam = NES.clamp(px - 108, 0, WORLD - 256);
  }

  function draw() {
    NES.rect(0, 0, 256, 240, "#12240f");
    // sky glow
    NES.rect(0, 0, 256, 90, "#1a3016");
    // parallax fronds
    for (var f = 0; f < 16; f++) {
      var fx = (f * 58 - cam * 0.35) % 320; if (fx < -40) fx += 320;
      NES.circle(fx, 70 + (f % 3) * 16, 22 + (f % 4) * 6, "#173014");
    }

    NES.ctx.save();
    NES.ctx.translate(-Math.round(cam), 0);

    // ground
    GROUND.forEach(function (g) {
      NES.rect(g.x, g.y, g.w, 40, "#3a2a18");
      NES.rect(g.x, g.y, g.w, 6, "#4f7a2a");
      for (var t = 0; t < g.w; t += 14) {
        NES.rect(g.x + t, g.y - 4, 2, 5, "#5f9a34");
      }
    });
    FLOAT.forEach(function (f) {
      NES.rect(f.x, f.y, f.w, 9, "#4a3a22");
      NES.rect(f.x, f.y, f.w, 3, "#4f7a2a");
    });

    // extraction
    NES.rect(1618, 148, 46, 52, "#2a2a30");
    NES.rect(1622, 152, 38, 20, "#4a5a6a");
    NES.rect(1632, 176, 18, 24, "#3a4a5a");
    NES.circle(1641, 188, 7, Math.floor(NES.time * 10) % 2 ? "#e04040" : "#f2d24b");
    NES.text("EXIT", 1641, 136, "#f2d24b", 7, "center");

    // enemies
    for (var e = 0; e < enemies.length; e++) {
      var E = enemies[e];
      if (!E.on) continue;
      NES.rect(E.x, E.y, 12, 18, "#6a4a2a");
      NES.rect(E.x + 1, E.y - 7, 10, 8, "#e0b080");
      NES.rect(E.x + 2, E.y - 4, 2, 2, "#201008");
      NES.rect(E.x + 7, E.y - 4, 2, 2, "#201008");
      NES.rect(E.x + (E.dir > 0 ? 9 : -3), E.y + 4, 6, 3, "#3a3a3a");
    }

    for (var b = 0; b < bullets.length; b++) {
      var B = bullets[b];
      NES.rect(B.x, B.y, 6, 2, B.enemy ? "#e06a4a" : "#f2d24b");
    }

    // player
    if (inv <= 0 || Math.floor(NES.time * 12) % 2 === 0) {
      NES.rect(px - 2, py - 4, 14, 20, "#3a5a3a");
      NES.rect(px, py - 10, 10, 8, "#e0b080");
      NES.rect(px - 1, py - 12, 12, 3, "#2a3a22");
      NES.rect(px + 10, py + 2, 8, 3, "#20202a");
      NES.rect(px + 2, py + 4, 3, 6, "#2a2a22");
      NES.rect(px + 8, py + 4, 3, 6, "#2a2a22");
    }
    NES.ctx.restore();

    NES.text("DIST " + Math.max(0, Math.round((1590 - px) / 10)) + "m", 128, 5, "#9ac89a", 8, "center");
  }

  NES.boot({
    title: "JUNGLE DIRECTIVE",
    tagline: "RUN, SHOOT, REACH THE CHOPPER.",
    controls: "LEFT/RIGHT RUN · UP JUMP · A FIRE",
    start: reset,
    update: update,
    draw: draw
  });
})();
