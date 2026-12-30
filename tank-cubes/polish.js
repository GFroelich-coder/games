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
  var menuTanks = [];
  var menuShots = [];
  var lastMenu = 0;
  var lastKo = {};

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

  function displayName(tank) {
    if (!tank) {
      return "Tank";
    }
    return (tank.colorName || "Tank") + " Tank";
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
    if (player.stored === "mine" || player.stored === "decoy") {
      bits.push('<span class="status-chip status-' + player.stored + '">' + (player.stored === "mine" ? "Mine" : "Decoy") + "</span>");
    }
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
        if (cell === TC.map.WALL) {
          ctx.fillStyle = "#33445c";
        } else if (cell === TC.map.COVER) {
          ctx.fillStyle = "#8a6a4e";
        } else {
          ctx.fillStyle = "#243044";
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

  function frame(world, player) {
    paintStatus(player);
    drawMinimap(world, player);
    paintFeed();
    if (practiceOn) {
      tickPractice(world, player);
    }
    if (TC.online && TC.online.isActive && TC.online.isActive()) {
      watchOnlineKnockouts(world);
    }
  }

  var PROMPTS = [
    "Drive with WASD or the joystick.",
    "Shoot the practice target.",
    "Grab a ? cube.",
    "Use a stored mine or decoy with E or Power."
  ];

  function setPrompt(text) {
    var el = $("practice-prompt");
    if (el) {
      el.textContent = text;
    }
  }

  function startPractice() {
    practiceOn = true;
    practiceStep = 0;
    setPrompt(PROMPTS[0]);
    var panel = $("practice");
    if (panel) {
      panel.hidden = false;
      panel.classList.add("banner");
    }
    if (TC.gameApi && TC.gameApi.startPractice) {
      TC.gameApi.startPractice();
    }
  }

  function finishPractice() {
    practiceOn = false;
    setPracticeDone();
    var panel = $("practice");
    if (panel) {
      panel.hidden = true;
    }
  }

  function tickPractice(world, player) {
    if (!player || !world) {
      return;
    }
    if (practiceStep === 0 && (Math.abs(player.x - world.tanks[0].homeX) > 8 || player.moving)) {
      practiceStep = 1;
    } else if (practiceStep === 1 && world.bullets.length) {
      practiceStep = 2;
    } else if (practiceStep === 2 && (player.stored || player.powerShield || player.speedMs || player.invisMs || player.specialMs)) {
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
        color: TC.palette.tanks[i].fill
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
      ctx.fillStyle = "#" + tank.color.toString(16).padStart(6, "0");
      ctx.fillRect(tank.x - 14, tank.y - 10, 28, 20);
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
    var practiceBtn = $("practice-menu");
    if (practiceBtn) {
      practiceBtn.addEventListener("click", function () {
        TC.hud.showMenu(false);
        startPractice();
      });
    }
    var skip = $("practice-skip");
    if (skip) {
      skip.addEventListener("click", function () {
        finishPractice();
        TC.hud.showMenu(true);
      });
    }
    var mapToggle = $("minimap-toggle");
    if (mapToggle) {
      mapToggle.addEventListener("click", function () {
        $("minimap-wrap").classList.toggle("collapsed");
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
    if (!practiceDone() && TC.netConfig && TC.netConfig.queryParam("test") !== "1") {
      TC.hud.showMenu(false);
      var panel = $("practice");
      if (panel) {
        panel.hidden = false;
      }
      setPrompt("Try a short practice round?");
    }
    if (window.innerWidth < 900) {
      var wrap = $("minimap-wrap");
      if (wrap) {
        wrap.classList.add("collapsed");
      }
    }
  }

  TC.polish = {
    bind: bind,
    frame: frame,
    menuFrame: menuFrame,
    noteKnockout: noteKnockout,
    paused: function () {
      return paused;
    },
    setPaused: setPaused,
    startPractice: startPractice,
    practiceState: function () {
      return { on: practiceOn, step: practiceStep, done: practiceDone(), prompt: ($("practice-prompt") || {}).textContent || "" };
    },
    feed: function () {
      return feed.map(function (item) {
        return item.text;
      });
    }
  };
})();
