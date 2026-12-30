// Playtest polish: HUD extras, pause, minimap, practice, knockout feed, menu tanks.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.config || !TC.palette) {
    throw new Error("Load config and palette before polish.js.");
  }

  var C = TC.config;
  var paused = false;
  var feed = [];
  var practiceStep = 0;
  var practiceOn = false;
  var practiceHits = 0;
  var menuTanks = [];
  var menuShots = [];
  var lastMenu = 0;
  var lastKo = {};
  var celebrateBits = [];
  var celebrateWinner = null;
  var celebrateTied = [];
  var fxBits = [];
  var celebrateUntil = 0;
  var celebrateRaf = 0;

  function $(id) {
    return document.getElementById(id);
  }

  function practiceDone() {
    try {
      return window.localStorage.getItem(C.PRACTICE_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function setPracticeDone() {
    try {
      window.localStorage.setItem(C.PRACTICE_STORAGE_KEY, "1");
    } catch (err) {
      // Private mode can skip remembering practice.
    }
  }

  function joiningFromLink() {
    try {
      if (/^#join=/i.test(location.hash || "")) {
        return true;
      }
    } catch (err) {
      // Ignore missing location.
    }
    var join = $("join-panel");
    return !!(join && !join.hidden);
  }

  function displayName(tank) {
    if (!tank) {
      return "Tank";
    }
    return (tank.name || tank.colorName || "Tank") + (tank.colorName && tank.name !== tank.colorName ? "" : " Tank");
  }

  function noteKnockout(world, attackerId, victimId) {
    if (!world) {
      return;
    }
    var attacker = TC.sim.tankById(world, attackerId);
    var victim = TC.sim.tankById(world, victimId);
    var line = displayName(attacker) + " knocked out " + displayName(victim);
    feed.push({ text: line, until: Date.now() + 4000 });
    paintFeed();
  }

  function clearFeed() {
    feed = [];
    lastKo = {};
    paintFeed();
  }

  function paintFeed() {
    var box = $("ko-feed");
    if (!box) {
      return;
    }
    var now = Date.now();
    feed = feed.filter(function (item) {
      return item.until > now;
    });
    box.innerHTML = feed
      .map(function (item) {
        return "<p>" + item.text + "</p>";
      })
      .join("");
  }

  function secs(ms) {
    return Math.max(0, Math.ceil((ms || 0) / 1000));
  }

  function paintStatus(player) {
    var box = $("hud-status");
    var hint = $("ammo-hint");
    if (!box || !player) {
      return;
    }
    var bits = [];
    if (player.speedMs > 0) {
      bits.push('<span class="status-chip">Speed ' + secs(player.speedMs) + "s</span>");
    }
    if (player.invisMs > 0) {
      bits.push('<span class="status-chip">Invis ' + secs(player.invisMs) + "s</span>");
    }
    if (player.specialMs > 0) {
      bits.push('<span class="status-chip">Special ' + secs(player.specialMs) + "s</span>");
    }
    if (player.freezeMs > 0) {
      bits.push('<span class="status-chip">Freeze ' + secs(player.freezeMs) + "s</span>");
    }
    if (!player.alive) {
      bits.push('<span class="status-chip">Respawn ' + secs(player.knockoutMs) + "s</span>");
    }
    box.innerHTML = bits.join("");
    if (hint) {
      var empty = player.alive && player.ammo <= 0 && !(player.specialMs > 0);
      hint.hidden = !empty;
    }
  }

  function drawMinimap(world, player) {
    var canvas = $("minimap");
    var wrap = $("minimap-wrap");
    if (!canvas || !world || !world.map) {
      return;
    }
    if (wrap && wrap.classList.contains("collapsed")) {
      return;
    }
    var ctx = canvas.getContext("2d");
    var map = world.map;
    var sx = canvas.width / map.widthPx;
    var sy = canvas.height / map.heightPx;
    ctx.fillStyle = "#0b1018";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    var y;
    var x;
    for (y = 0; y < map.h; y += 2) {
      for (x = 0; x < map.w; x += 2) {
        var cell = map.grid[y][x];
        var theme = map.theme || {};
        if (cell === TC.map.WALL) {
          ctx.fillStyle = "#" + ((theme.wallMid || 0x33445c) >>> 0).toString(16).padStart(6, "0");
        } else if (cell === TC.map.COVER) {
          ctx.fillStyle = "#" + ((theme.coverMid || 0x8a6a4e) >>> 0).toString(16).padStart(6, "0");
        } else {
          ctx.fillStyle = "#" + ((theme.floor || 0x243044) >>> 0).toString(16).padStart(6, "0");
        }
        ctx.fillRect(x * C.TILE * sx, y * C.TILE * sy, Math.max(1, 2 * C.TILE * sx), Math.max(1, 2 * C.TILE * sy));
      }
    }
    var i;
    for (i = 0; i < world.pickups.length; i += 1) {
      if (!world.pickups[i].active) {
        continue;
      }
      ctx.fillStyle = "#f0c93a";
      ctx.fillRect(world.pickups[i].x * sx - 2, world.pickups[i].y * sy - 2, 4, 4);
    }
    var cubes = world.mysteries || [];
    for (i = 0; i < cubes.length; i += 1) {
      if (!cubes[i].active) {
        continue;
      }
      ctx.fillStyle = "#8be9ff";
      ctx.fillRect(cubes[i].x * sx - 2, cubes[i].y * sy - 2, 4, 4);
    }
    for (i = 0; i < world.tanks.length; i += 1) {
      var tank = world.tanks[i];
      if (!tank.alive) {
        continue;
      }
      if (tank.invisMs > 0 && tank !== player && !tank.isPlayer) {
        continue;
      }
      ctx.fillStyle = "#" + TC.palette.tanks[tank.colorIndex].fill.toString(16).padStart(6, "0");
      ctx.beginPath();
      ctx.arc(tank.x * sx, tank.y * sy, tank === player || tank.isPlayer ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function watchOnlineKnockouts(world) {
    if (!world) {
      return;
    }
    var i;
    for (i = 0; i < world.tanks.length; i += 1) {
      var tank = world.tanks[i];
      var prev = lastKo[tank.id] || 0;
      if (tank.timesKnockedOut > prev) {
        var attacker = null;
        var best = -1;
        var j;
        for (j = 0; j < world.tanks.length; j += 1) {
          if (world.tanks[j].id !== tank.id && world.tanks[j].knockouts > best) {
            best = world.tanks[j].knockouts;
            attacker = world.tanks[j];
          }
        }
        noteKnockout(world, attacker ? attacker.id : tank.id, tank.id);
      }
      lastKo[tank.id] = tank.timesKnockedOut || 0;
    }
  }

  function worldToScreen(x, y) {
    var game = $("game");
    var canvas = game && game.querySelector("canvas");
    if (!canvas || !TC.game || !TC.game.scene) {
      return null;
    }
    var scene = TC.game.scene.keys.Play;
    if (!scene || !scene.cameras) {
      return null;
    }
    var cam = scene.cameras.main;
    var rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (x - cam.worldView.x) * cam.zoom,
      y: rect.top + (y - cam.worldView.y) * cam.zoom
    };
  }

  function paintGuide(world, player) {
    var el = $("practice-guide");
    if (!el) {
      return;
    }
    if (!practiceOn || !world || !player) {
      el.hidden = true;
      return;
    }
    var target = null;
    var label = "▼";
    if (practiceStep <= 1) {
      target = world.tanks[1];
      label = "▼ Target";
    } else if (practiceStep === 2 && world.mysteries && world.mysteries[0]) {
      target = world.mysteries[0];
      label = "▼ ? cube";
    }
    if (!target) {
      el.hidden = true;
      return;
    }
    var pos = worldToScreen(target.x, target.y);
    if (!pos) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.textContent = label;
    el.style.left = Math.round(pos.x) + "px";
    el.style.top = Math.round(pos.y) + "px";
  }

  function frame(world, player) {
    paintStatus(player);
    drawMinimap(world, player);
    paintFeed();
    paintGuide(world, player);
    tickFx();
    if (practiceOn) {
      tickPractice(world, player);
    }
    if (TC.online && TC.online.isActive && TC.online.isActive()) {
      watchOnlineKnockouts(world);
    }
  }

  var PROMPTS = [
    "Drive with WASD or the joystick.",
    "Shoot the practice target. Only 2 cubes can fly at once.",
    "Grab a ? cube.",
    "Use a stored mine or decoy with E or Power."
  ];

  function setPrompt(text) {
    var el = $("practice-prompt");
    if (el) {
      el.textContent = text;
    }
  }

  function showStartButton(on) {
    var start = $("practice-start");
    if (start) {
      start.hidden = !on;
    }
  }

  function hidePracticeUi() {
    var panel = $("practice");
    if (panel) {
      panel.hidden = true;
      panel.classList.remove("banner");
    }
    var guide = $("practice-guide");
    if (guide) {
      guide.hidden = true;
    }
  }

  function startPractice() {
    practiceOn = true;
    practiceStep = 0;
    practiceHits = 0;
    setPrompt(PROMPTS[0]);
    showStartButton(false);
    var panel = $("practice");
    if (panel) {
      panel.hidden = false;
      panel.classList.add("banner");
    }
    if (TC.gameApi && TC.gameApi.startPractice) {
      TC.gameApi.startPractice();
    }
  }

  function stopMatchToMenu() {
    practiceOn = false;
    hidePracticeUi();
    var finish = $("practice-finish");
    if (finish) {
      finish.hidden = true;
    }
    setPaused(false);
    if (TC.gameApi && TC.gameApi.stopMatch) {
      TC.gameApi.stopMatch();
    }
    TC.hud.showHud(false);
    TC.hud.showEnd(false);
    TC.hud.showSetup(false);
    TC.hud.showMenu(true);
  }

  function finishPractice() {
    practiceOn = false;
    setPracticeDone();
    hidePracticeUi();
    if (TC.gameApi && TC.gameApi.stopMatch) {
      TC.gameApi.stopMatch();
    }
    TC.hud.showHud(false);
    var finish = $("practice-finish");
    if (finish) {
      finish.hidden = false;
    }
  }

  function skipPractice() {
    setPracticeDone();
    stopMatchToMenu();
  }

  function notePracticeHit(victimId) {
    if (!practiceOn) {
      return;
    }
    if (victimId === 1) {
      practiceHits += 1;
    }
  }

  function tickPractice(world, player) {
    if (!player || !world) {
      return;
    }
    var dummy = world.tanks[1];
    var startX = world.tanks[0].homeX || world.tanks[0].x;
    if (practiceStep === 0 && (player.moving || Math.abs(player.x - startX) > 8)) {
      practiceStep = 1;
    } else if (practiceStep === 1 && dummy && (practiceHits > 0 || dummy.hitsTaken > 0)) {
      practiceStep = 2;
    } else if (practiceStep === 2 && (player.stored === "mine" || player.stored === "decoy")) {
      practiceStep = 3;
    } else if (practiceStep === 3 && !player.stored) {
      finishPractice();
      return;
    }
    setPrompt(PROMPTS[Math.min(practiceStep, PROMPTS.length - 1)]);
  }

  function setPaused(on) {
    if (TC.online && TC.online.isActive && TC.online.isActive()) {
      return false;
    }
    paused = !!on;
    var screen = $("pause-screen");
    if (screen) {
      screen.hidden = !paused;
    }
    var btn = $("pause-btn");
    if (btn) {
      btn.textContent = paused ? "Resume" : "Pause";
    }
    return paused;
  }

  function togglePause() {
    return setPaused(!paused);
  }

  function seedMenu() {
    menuTanks = [];
    menuShots = [];
    var i;
    for (i = 0; i < 4; i += 1) {
      menuTanks.push({
        x: 80 + i * 140,
        y: 120 + (i % 2) * 180,
        vx: (i % 2 ? -1 : 1) * (40 + i * 8),
        vy: (i % 3 ? 1 : -1) * 28,
        angle: i % 2 ? Math.PI : 0,
        colorIndex: i
      });
    }
  }

  function menuFrame() {
    var canvas = $("menu-bg");
    var menu = $("menu");
    if (!canvas || !menu || menu.hidden) {
      return;
    }
    var now = Date.now();
    if (now - lastMenu < 33) {
      return;
    }
    lastMenu = now;
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (!menuTanks.length) {
      seedMenu();
    }
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    var i;
    for (i = 0; i < menuTanks.length; i += 1) {
      var tank = menuTanks[i];
      tank.x += tank.vx * 0.033;
      tank.y += tank.vy * 0.033;
      if (tank.x < 24 || tank.x > w - 24) {
        tank.vx *= -1;
      }
      if (tank.y < 24 || tank.y > h - 24) {
        tank.vy *= -1;
      }
      tank.angle = Math.atan2(tank.vy, tank.vx);
      if (TC.textures && TC.textures.drawTankCanvas) {
        TC.textures.drawTankCanvas(ctx, tank.colorIndex, tank.x, tank.y, tank.angle, 1.15);
      }
      if (Math.random() < 0.02) {
        menuShots.push({ x: tank.x, y: tank.y, vx: tank.vx * 2, vy: tank.vy * 2, life: 40 });
      }
    }
    for (i = menuShots.length - 1; i >= 0; i -= 1) {
      var shot = menuShots[i];
      shot.x += shot.vx * 0.033;
      shot.y += shot.vy * 0.033;
      shot.life -= 1;
      if (shot.x < 8 || shot.x > w - 8) {
        shot.vx *= -1;
      }
      if (shot.y < 8 || shot.y > h - 8) {
        shot.vy *= -1;
      }
      ctx.fillStyle = "#f0c93a";
      ctx.fillRect(shot.x - 3, shot.y - 3, 6, 6);
      if (shot.life <= 0) {
        menuShots.splice(i, 1);
      }
    }
  }

  function drawCelebrate() {
    var canvas = $("end-art");
    var end = $("end-screen");
    if (!canvas || !end || end.hidden) {
      celebrateRaf = 0;
      return;
    }
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    var tied = celebrateTied || [];
    if (tied.length > 1 && TC.textures && TC.textures.drawTankCanvas) {
      var gap = w / (tied.length + 1);
      var t;
      for (t = 0; t < tied.length; t += 1) {
        TC.textures.drawTankCanvas(ctx, tied[t].colorIndex || 0, gap * (t + 1), 78, -Math.PI / 2, 1.45);
      }
    } else {
      var winner = celebrateWinner;
      if (winner && TC.textures && TC.textures.drawTankCanvas) {
        TC.textures.drawTankCanvas(ctx, winner.colorIndex || 0, w / 2, 78, -Math.PI / 2, 1.8);
      }
    }
    var i;
    for (i = 0; i < celebrateBits.length; i += 1) {
      var bit = celebrateBits[i];
      bit.x += bit.vx;
      bit.y += bit.vy;
      bit.vy += 0.08;
      bit.life -= 1;
      ctx.fillStyle = bit.color;
      ctx.fillRect(bit.x, bit.y, bit.size, bit.size);
    }
    celebrateBits = celebrateBits.filter(function (bit) {
      return bit.life > 0 && bit.y < h + 8;
    });
    if (Date.now() < celebrateUntil || celebrateBits.length) {
      celebrateRaf = window.requestAnimationFrame(drawCelebrate);
    } else {
      celebrateRaf = 0;
      if (winner && TC.textures && TC.textures.drawTankCanvas) {
        ctx.clearRect(0, 0, w, h);
        TC.textures.drawTankCanvas(ctx, winner.colorIndex || 0, w / 2, 78, -Math.PI / 2, 1.8);
      }
    }
  }

  function celebrate(tanks, local) {
    var canvas = $("end-art");
    if (!canvas) {
      return;
    }
    var rows = (tanks || []).slice().sort(function (a, b) {
      return (b.knockouts || 0) - (a.knockouts || 0);
    });
    var winner = rows[0] || local || { colorIndex: 0 };
    var top = winner.knockouts || 0;
    celebrateTied = rows.filter(function (row) {
      return (row.knockouts || 0) === top;
    });
    celebrateBits = [];
    celebrateWinner = winner;
    if (celebrateTied.length > 1) {
      celebrateUntil = Date.now() + 400;
      if (!celebrateRaf) {
        celebrateRaf = window.requestAnimationFrame(drawCelebrate);
      }
      return;
    }
    var colors = ["#e23b3b", "#3b6ee2", "#2fbf6a", "#f0c93a", "#8be9ff", "#e85aad"];
    var i;
    for (i = 0; i < 36; i += 1) {
      celebrateBits.push({
        x: canvas.width / 2,
        y: 70,
        vx: (Math.random() - 0.5) * 6,
        vy: -2 - Math.random() * 4,
        size: 4 + Math.floor(Math.random() * 5),
        color: colors[i % colors.length],
        life: 50 + Math.floor(Math.random() * 30)
      });
    }
    celebrateUntil = Date.now() + 1800;
    if (!celebrateRaf) {
      celebrateRaf = window.requestAnimationFrame(drawCelebrate);
    }
  }

  function bind() {
    var pauseBtn = $("pause-btn");
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        togglePause();
      });
    }
    var resume = $("resume-btn");
    if (resume) {
      resume.addEventListener("click", function () {
        setPaused(false);
      });
    }
    var quit = $("pause-quit");
    if (quit) {
      quit.addEventListener("click", function () {
        stopMatchToMenu();
      });
    }
    var practiceBtn = $("practice-menu");
    if (practiceBtn) {
      practiceBtn.addEventListener("click", function () {
        TC.hud.showMenu(false);
        startPractice();
      });
    }
    var startBtn = $("practice-start");
    if (startBtn) {
      startBtn.addEventListener("click", function () {
        startPractice();
      });
    }
    var skip = $("practice-skip");
    if (skip) {
      skip.addEventListener("click", function () {
        skipPractice();
      });
    }
    var practiceSolo = $("practice-solo");
    if (practiceSolo) {
      practiceSolo.addEventListener("click", function () {
        var finish = $("practice-finish");
        if (finish) {
          finish.hidden = true;
        }
        TC.hud.showMenu(false);
        TC.hud.showSetup(true);
      });
    }
    var practiceMenuEnd = $("practice-menu-end");
    if (practiceMenuEnd) {
      practiceMenuEnd.addEventListener("click", function () {
        var finish = $("practice-finish");
        if (finish) {
          finish.hidden = true;
        }
        TC.hud.showMenu(true);
      });
    }
    var mapToggle = $("minimap-toggle");
    if (mapToggle) {
      mapToggle.addEventListener("click", function () {
        $("minimap-wrap").classList.toggle("collapsed");
      });
    }
    var menuBtn = $("hud-menu-btn");
    var menuPanel = $("hud-menu");
    if (menuBtn && menuPanel) {
      menuBtn.addEventListener("click", function () {
        var open = menuPanel.hidden;
        menuPanel.hidden = !open;
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    var hudQuit = $("hud-quit");
    if (hudQuit) {
      hudQuit.addEventListener("click", function () {
        if (menuPanel) {
          menuPanel.hidden = true;
        }
        if (TC.online && TC.online.isActive && TC.online.isActive() && TC.online.leaveToMenu) {
          TC.online.leaveToMenu();
          TC.hud.showHud(false);
          TC.hud.showMenu(true);
          return;
        }
        stopMatchToMenu();
      });
    }
    var emojiToggle = $("emoji-toggle");
    if (emojiToggle) {
      emojiToggle.addEventListener("click", function () {
        var bar = $("emoji-bar");
        if (bar) {
          bar.hidden = !bar.hidden;
        }
      });
    }
    window.addEventListener("keydown", function (ev) {
      if (ev.code !== "KeyP" && ev.code !== "Escape") {
        return;
      }
      if (TC.online && TC.online.isActive && TC.online.isActive()) {
        return;
      }
      var hud = $("hud");
      if (!hud || hud.hidden) {
        return;
      }
      ev.preventDefault();
      togglePause();
    });
    if (!practiceDone() && TC.netConfig && TC.netConfig.queryParam("test") !== "1" && !joiningFromLink()) {
      TC.hud.showMenu(false);
      var panel = $("practice");
      if (panel) {
        panel.hidden = false;
      }
      showStartButton(true);
      setPrompt("Try a short practice round?");
    }
    if (window.innerWidth < 900) {
      var wrap = $("minimap-wrap");
      if (wrap) {
        wrap.classList.add("collapsed");
      }
    }
  }

  function boom(scene, x, y, colorIndex) {
    if (!scene || !scene.add) {
      return;
    }
    var colors = [
      TC.palette.tanks[colorIndex] ? TC.palette.tanks[colorIndex].fill : 0xe23b3b,
      0xf0c93a,
      0x8be9ff,
      0xf4f6fb,
      0x2fbf6a
    ];
    var i;
    for (i = 0; i < 12; i += 1) {
      var cube = scene.add.rectangle(x, y, 14, 14, colors[i % colors.length], 1);
      cube.setDepth(20);
      fxBits.push({
        sprite: cube,
        vx: (Math.random() - 0.5) * 260,
        vy: (Math.random() - 0.5) * 260,
        life: 0.8,
        smoke: false
      });
    }
    var puff = scene.add.circle(x, y, 10, 0xc9cfdb, 0.55);
    puff.setDepth(19);
    fxBits.push({
      sprite: puff,
      vx: 0,
      vy: -12,
      life: 0.8,
      smoke: true
    });
    if (TC.audio && TC.audio.boom) {
      TC.audio.boom();
    }
  }

  function tickFx() {
    var i;
    for (i = fxBits.length - 1; i >= 0; i -= 1) {
      var bit = fxBits[i];
      bit.life -= 0.033;
      if (bit.sprite) {
        bit.sprite.x += bit.vx * 0.033;
        bit.sprite.y += bit.vy * 0.033;
        if (bit.smoke) {
          bit.sprite.setScale(1 + (0.8 - bit.life) * 2.2);
          bit.sprite.setAlpha(Math.max(0, bit.life));
        } else {
          bit.sprite.setAlpha(Math.max(0, bit.life / 0.8));
        }
      }
      if (bit.life <= 0) {
        if (bit.sprite) {
          bit.sprite.destroy();
        }
        fxBits.splice(i, 1);
      }
    }
  }

  TC.polish = {
    boom: boom,
    bind: bind,
    frame: frame,
    menuFrame: menuFrame,
    noteKnockout: noteKnockout,
    notePracticeHit: notePracticeHit,
    clearFeed: clearFeed,
    celebrate: celebrate,
    paused: function () {
      return paused;
    },
    setPaused: setPaused,
    startPractice: startPractice,
    skipPractice: skipPractice,
    practiceState: function () {
      return {
        on: practiceOn,
        step: practiceStep,
        done: practiceDone(),
        hits: practiceHits,
        prompt: ($("practice-prompt") || {}).textContent || "",
        finish: !($("practice-finish") || {}).hidden
      };
    },
    feed: function () {
      return feed.map(function (item) {
        return item.text;
      });
    }
  };
})();
