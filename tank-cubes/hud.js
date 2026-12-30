// Setup screen, in-game HUD, mute toggles, and the end screen.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.config || !TC.palette) {
    throw new Error("Load config.js and palette.js before hud.js.");
  }

  var C = TC.config;

  function $(id) {
    return document.getElementById(id);
  }

  function formatTime(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function fillBotRows(count) {
    var wrap = $("bot-levels");
    wrap.innerHTML = "";
    var i;
    for (i = 0; i < count; i += 1) {
      var row = document.createElement("label");
      row.className = "bot-row";
      row.innerHTML =
        "<span>Bot " +
        (i + 1) +
        '</span><select data-bot="' +
        i +
        '"><option value="easy" selected>Easy</option>' +
        '<option value="medium" disabled>Medium (soon)</option>' +
        '<option value="hard" disabled>Hard (soon)</option>' +
        '<option value="expert" disabled>Expert (soon)</option></select>';
      wrap.appendChild(row);
    }
  }

  function hexColor(n) {
    return "#" + (n >>> 0).toString(16).padStart(6, "0");
  }

  function drawMapThumb(canvas, mapId) {
    if (!canvas || !TC.map || !TC.maps) {
      return;
    }
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    ctx.fillStyle = "#0b1018";
    ctx.fillRect(0, 0, w, h);
    if (mapId === "random") {
      ctx.fillStyle = "#f0c93a";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", w / 2, h / 2);
      return;
    }
    var map = TC.map.build(mapId);
    var theme = map.theme || TC.maps.theme(mapId);
    var sx = w / map.w;
    var sy = h / map.h;
    var y;
    var x;
    for (y = 0; y < map.h; y += 1) {
      for (x = 0; x < map.w; x += 1) {
        var cell = map.grid[y][x];
        if (cell === TC.map.WALL) {
          ctx.fillStyle = hexColor(theme.wallMid);
        } else if (cell === TC.map.COVER) {
          ctx.fillStyle = hexColor(theme.coverMid);
        } else {
          ctx.fillStyle = hexColor(theme.floor);
        }
        ctx.fillRect(x * sx, y * sy, Math.max(1, sx), Math.max(1, sy));
      }
    }
  }

  function fillMapPicker(choicesId, hiddenId, nameId, selected, onPick) {
    var wrap = $(choicesId);
    var hidden = $(hiddenId);
    if (!wrap || !TC.maps) {
      return;
    }
    var pick = TC.maps.validChoice(selected) ? selected : "classic";
    if (hidden) {
      hidden.value = pick;
    }
    if ($(nameId)) {
      $(nameId).textContent = TC.maps.choiceName(pick);
    }
    wrap.innerHTML = "";
    var choices = TC.maps.CHOICES;
    var i;
    for (i = 0; i < choices.length; i += 1) {
      (function (id) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "map-choice";
        btn.setAttribute("data-map", id);
        btn.setAttribute("aria-pressed", id === pick ? "true" : "false");
        var canvas = document.createElement("canvas");
        canvas.width = 72;
        canvas.height = 52;
        drawMapThumb(canvas, id);
        var label = document.createElement("span");
        label.textContent = TC.maps.choiceName(id);
        btn.appendChild(canvas);
        btn.appendChild(label);
        btn.addEventListener("click", function () {
          fillMapPicker(choicesId, hiddenId, nameId, id, onPick);
          if (onPick) {
            onPick(id);
          }
        });
        wrap.appendChild(btn);
      })(choices[i]);
    }
  }

  function readSetup() {
    var bots = Number($("bot-count").value) || 1;
    var minutes = Number($("time-choice").value) || C.DEFAULT_MINUTES;
    var levels = [];
    var selects = document.querySelectorAll("#bot-levels select");
    var i;
    for (i = 0; i < selects.length; i += 1) {
      levels.push(selects[i].value || "easy");
    }
    var mapId = $("setup-map") ? $("setup-map").value : "classic";
    if (!TC.maps.validChoice(mapId)) {
      mapId = "classic";
    }
    return { bots: bots, minutes: minutes, levels: levels, mode: C.MODE_TIMED, mapId: mapId };
  }

  function syncAudioButtons() {
    var sfx = TC.audio.sfxMuted();
    var music = TC.audio.musicMuted();
    if ($("sfx-toggle")) {
      $("sfx-toggle").textContent = sfx ? "Sound off" : "Sound on";
    }
    if ($("music-toggle")) {
      $("music-toggle").textContent = music ? "Music off" : "Music on";
    }
    if ($("menu-sfx")) {
      $("menu-sfx").textContent = sfx ? "SFX off" : "SFX on";
    }
    if ($("menu-music")) {
      $("menu-music").textContent = music ? "Music off" : "Music on";
    }
  }

  function syncFullscreen() {
    if (TC.fullscreen && TC.fullscreen.syncButtons) {
      TC.fullscreen.syncButtons();
    }
  }

  function showMenu(on) {
    var menu = $("menu");
    if (menu) {
      menu.hidden = !on;
    }
    syncFullscreen();
  }

  function showLobby(on) {
    var lobby = $("lobby-panel");
    if (lobby) {
      lobby.hidden = !on;
    }
    syncFullscreen();
  }

  function showSetup(on) {
    $("setup").hidden = !on;
    syncFullscreen();
  }

  function showHud(on) {
    $("hud").hidden = !on;
    var shell = $("shell");
    if (shell) {
      shell.classList.toggle("playing", !!on);
    }
    syncFullscreen();
  }

  function showEnd(on) {
    $("end-screen").hidden = !on;
    syncFullscreen();
  }

  function kidSafeOn() {
    var lobby = TC.online && TC.online.lobby && TC.online.lobby();
    return !!(lobby && lobby.settings && lobby.settings.kidSafe);
  }

  function updateHud(player, tanks, mode) {
    var left = TC.tank.hitsLeft(player);
    var hearts = "";
    var h;
    for (h = 0; h < 3; h += 1) {
      hearts += h < left ? "♥" : "♡";
    }
    $("hud-hits").textContent = hearts;
    $("hud-hits").setAttribute("aria-label", "Hits left " + left);
    var ammoN = $("hud-ammo-n");
    if (ammoN) {
      ammoN.textContent = String(player.ammo);
    }
    $("hud-ammo").setAttribute("aria-label", "Ammo " + player.ammo);
    var pips = $("cube-pips");
    if (pips) {
      var used = typeof player.volleys === "number"
        ? player.volleys
        : (TC.sim && TC.gameApi && TC.gameApi.worldVolleys ? TC.gameApi.worldVolleys(player.id) : 0);
      var nodes = pips.querySelectorAll(".cube-pip");
      var iPip;
      for (iPip = 0; iPip < nodes.length; iPip += 1) {
        nodes[iPip].classList.toggle("ready", iPip >= used);
        nodes[iPip].classList.toggle("spent", iPip < used);
      }
    }
    var practice = !!(TC.polish && TC.polish.practiceState && TC.polish.practiceState().on);
    $("hud-timer").textContent = practice ? "Practice" : formatTime(mode.remainingMs);
    var ordered = (tanks || []).slice().sort(function (a, b) {
      if (!!a.isPlayer !== !!b.isPlayer) {
        return a.isPlayer ? -1 : 1;
      }
      return 0;
    });
    var shown = ordered;
    var extra = 0;
    if (window.innerWidth <= 520 && ordered.length > 2) {
      var leader = ordered[0];
      var li;
      for (li = 1; li < ordered.length; li += 1) {
        if ((ordered[li].knockouts || 0) > (leader.knockouts || 0)) {
          leader = ordered[li];
        }
      }
      shown = [ordered[0]];
      if (leader !== ordered[0]) {
        shown.push(leader);
      }
      extra = ordered.length - shown.length;
    }
    var html = "";
    var i;
    for (i = 0; i < shown.length; i += 1) {
      var tank = shown[i];
      var color = "#" + TC.palette.tanks[tank.colorIndex].fill.toString(16).padStart(6, "0");
      var name = tank.name || tank.colorName || "Tank";
      html +=
        '<span class="ko-chip' +
        (tank.isPlayer ? " mine" : "") +
        '" title="' +
        name.replace(/"/g, "") +
        '"><span class="ko-dot" style="background:' +
        color +
        '"></span><span class="ko-n">' +
        tank.knockouts +
        "</span></span>";
    }
    if (extra > 0) {
      html += '<span class="ko-chip ko-more" title="' + extra + ' more">+' + extra + "</span>";
    }
    $("hud-kos").innerHTML = html;
    var power = $("power-btn");
    if (power) {
      var stored = player.stored;
      power.hidden = false;
      power.disabled = !stored;
      power.textContent = stored === "mine" ? "Mine" : stored === "decoy" ? "Decoy" : "Power";
      power.setAttribute("aria-label", stored ? "Use " + stored : "No stored power-up");
    }
  }

  function renderEnd(tanks, localTank) {
    var local = localTank || null;
    var i;
    if (!local && tanks) {
      for (i = 0; i < tanks.length; i += 1) {
        if (tanks[i].isPlayer) {
          local = tanks[i];
          break;
        }
      }
    }
    $("winner-banner").textContent = TC.modes.winnerBanner(tanks, local);
    if (TC.polish && TC.polish.celebrate) {
      TC.polish.celebrate(tanks, local);
    }
    var rows = TC.modes.standings(tanks);
    var html = "";
    var i;
    for (i = 0; i < rows.length; i += 1) {
      html +=
        "<li><span>" +
        rows[i].name +
        " (" +
        rows[i].colorName +
        ")</span><strong>" +
        rows[i].knockouts +
        " knockouts</strong></li>";
    }
    $("scoreboard").innerHTML = html;
    showEnd(true);
    showHud(false);
  }

  var pendingStart = null;
  var startMatch = null;
  var popTimer = null;
  var howToReturn = "menu";

  function howToHidden() {
    try {
      return window.localStorage.getItem(C.HOWTO_STORAGE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function setHowToHidden(on) {
    try {
      if (on) {
        window.localStorage.setItem(C.HOWTO_STORAGE_KEY, "1");
      } else {
        window.localStorage.removeItem(C.HOWTO_STORAGE_KEY);
      }
    } catch (err) {
      // Private mode can block storage. The screen still works.
    }
  }

  function showHowTo(on) {
    $("how-to").hidden = !on;
    syncFullscreen();
  }

  function howToState() {
    var panel = $("how-to");
    return {
      visible: !!(panel && !panel.hidden),
      hiddenPref: howToHidden(),
      text: panel ? panel.textContent : ""
    };
  }

  function dismissHowTo(hideAgain) {
    if (hideAgain || ($("howto-hide") && $("howto-hide").checked)) {
      setHowToHidden(true);
    }
    showHowTo(false);
    if (pendingStart && startMatch) {
      var setup = pendingStart;
      pendingStart = null;
      startMatch(setup);
    } else if (howToReturn === "setup") {
      showSetup(true);
    } else {
      showMenu(true);
    }
    return howToState();
  }

  function worldToScreen(scene, x, y) {
    var cam = scene.cameras.main;
    return {
      x: (x - cam.worldView.x) * cam.zoom,
      y: (y - cam.worldView.y) * cam.zoom
    };
  }

  var lastAmmoFullAt = 0;

  function showAmmoFull(scene, x, y) {
    var now = Date.now();
    if (now - lastAmmoFullAt < 1500) {
      return false;
    }
    lastAmmoFullAt = now;
    var el = $("pickup-pop");
    if (!el || !scene) {
      return false;
    }
    var pos = worldToScreen(scene, x, y);
    el.hidden = false;
    el.textContent = "Ammo full!";
    el.style.left = Math.round(pos.x) + "px";
    el.style.top = Math.round(pos.y - 18) + "px";
    if (popTimer) {
      window.clearTimeout(popTimer);
    }
    popTimer = window.setTimeout(function () {
      el.hidden = true;
    }, 1100);
    return true;
  }

  function showPickupPop(scene, x, y, gained) {
    var el = $("pickup-pop");
    if (!el || !scene) {
      return;
    }
    var pos = worldToScreen(scene, x, y);
    el.hidden = false;
    el.textContent = "+" + gained + " Ammo";
    el.style.left = Math.round(pos.x) + "px";
    el.style.top = Math.round(pos.y - 18) + "px";
    if (popTimer) {
      window.clearTimeout(popTimer);
    }
    popTimer = window.setTimeout(function () {
      el.hidden = true;
    }, 1100);
  }

  function pickupPopState() {
    var el = $("pickup-pop");
    return {
      visible: !!(el && !el.hidden),
      text: el ? el.textContent : ""
    };
  }

  var prizeTimer = null;

  function showPrizePop(prize) {
    var el = $("prize-pop");
    var info = TC.powerups && TC.powerups.INFO[prize];
    if (!el) {
      return;
    }
    el.hidden = false;
    el.innerHTML =
      '<span class="prize-icon prize-' +
      prize +
      '"></span><strong>' +
      (info ? info.name : prize) +
      "</strong>";
    if (prizeTimer) {
      window.clearTimeout(prizeTimer);
    }
    prizeTimer = window.setTimeout(function () {
      el.hidden = true;
    }, 1400);
  }

  function prizePopState() {
    var el = $("prize-pop");
    return {
      visible: !!(el && !el.hidden),
      text: el ? el.textContent : ""
    };
  }

  function bindSetup(onStart) {
    startMatch = onStart;
    var count = $("bot-count");
    fillBotRows(Number(count.value) || 3);
    fillMapPicker("setup-map-choices", "setup-map", "setup-map-name", "classic");
    count.addEventListener("input", function () {
      fillBotRows(Number(count.value) || 1);
    });
    count.addEventListener("keydown", function (ev) {
      var next = Number(count.value) || 1;
      if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
        next += 1;
      } else if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
        next -= 1;
      } else if (ev.key === "Home") {
        next = Number(count.min) || 1;
      } else if (ev.key === "End") {
        next = Number(count.max) || 9;
      } else {
        return;
      }
      ev.preventDefault();
      count.value = String(Math.max(Number(count.min) || 1, Math.min(Number(count.max) || 9, next)));
      count.dispatchEvent(new Event("input"));
    });
    $("start-btn").addEventListener("click", function () {
      TC.audio.unlock();
      TC.audio.ui();
      var setup = readSetup();
      if (!howToHidden()) {
        pendingStart = setup;
        howToReturn = "setup";
        showSetup(false);
        showHowTo(true);
        return;
      }
      onStart(setup);
    });
    $("howto-btn").addEventListener("click", function () {
      TC.audio.ui();
      pendingStart = null;
      howToReturn = "setup";
      showSetup(false);
      showHowTo(true);
    });
    var howtoMenu = $("howto-menu");
    if (howtoMenu) {
      howtoMenu.addEventListener("click", function () {
        TC.audio.ui();
        pendingStart = null;
        howToReturn = "menu";
        showMenu(false);
        showHowTo(true);
      });
    }
    $("howto-skip").addEventListener("click", function () {
      TC.audio.ui();
      dismissHowTo(false);
    });
    $("howto-go").addEventListener("click", function () {
      TC.audio.ui();
      dismissHowTo(false);
    });
    $("rematch-btn").addEventListener("click", function () {
      TC.audio.ui();
      if (TC.online && TC.online.wasOnlineMatch && TC.online.wasOnlineMatch()) {
        TC.online.rematch();
        return;
      }
      showEnd(false);
      if (TC.gameApi && TC.gameApi.rematchSolo) {
        TC.gameApi.rematchSolo();
        return;
      }
      showSetup(true);
    });
    var menuEnd = $("menu-end-btn");
    if (menuEnd) {
      menuEnd.addEventListener("click", function () {
        TC.audio.ui();
        showEnd(false);
        if (TC.online && TC.online.leaveToMenu) {
          TC.online.leaveToMenu();
        }
        showSetup(false);
        showLobby(false);
        showMenu(true);
      });
    }

    var soloBack = $("setup-back");
    if (soloBack) {
      soloBack.addEventListener("click", function () {
        TC.audio.ui();
        showSetup(false);
        showMenu(true);
      });
    }
    $("sfx-toggle").addEventListener("click", function () {
      var next = !TC.audio.sfxMuted();
      TC.audio.setSfxMuted(next);
      syncAudioButtons();
    });
    $("music-toggle").addEventListener("click", function () {
      var next = !TC.audio.musicMuted();
      TC.audio.setMusicMuted(next);
      syncAudioButtons();
    });
    var menuSfx = $("menu-sfx");
    var menuMusic = $("menu-music");
    if (menuSfx) {
      menuSfx.addEventListener("click", function () {
        TC.audio.setSfxMuted(!TC.audio.sfxMuted());
        syncAudioButtons();
      });
    }
    if (menuMusic) {
      menuMusic.addEventListener("click", function () {
        TC.audio.setMusicMuted(!TC.audio.musicMuted());
        syncAudioButtons();
      });
    }
    syncAudioButtons();
  }

  TC.hud = {
    bindSetup: bindSetup,
    readSetup: readSetup,
    fillMapPicker: fillMapPicker,
    drawMapThumb: drawMapThumb,
    showMenu: showMenu,
    showLobby: showLobby,
    showSetup: showSetup,
    showHud: showHud,
    showEnd: showEnd,
    showHowTo: showHowTo,
    howToState: howToState,
    dismissHowTo: dismissHowTo,
    showPickupPop: showPickupPop,
    showAmmoFull: showAmmoFull,
    pickupPopState: pickupPopState,
    showPrizePop: showPrizePop,
    prizePopState: prizePopState,
    updateHud: updateHud,
    renderEnd: renderEnd,
    formatTime: formatTime
  };
})();
