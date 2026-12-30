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

  function readSetup() {
    var bots = Number($("bot-count").value) || 1;
    var minutes = Number($("time-choice").value) || C.DEFAULT_MINUTES;
    var levels = [];
    var selects = document.querySelectorAll("#bot-levels select");
    var i;
    for (i = 0; i < selects.length; i += 1) {
      levels.push(selects[i].value || "easy");
    }
    return { bots: bots, minutes: minutes, levels: levels, mode: C.MODE_TIMED };
  }

  function syncFullscreen() {
    if (TC.fullscreen && TC.fullscreen.syncButtons) {
      TC.fullscreen.syncButtons();
    }
  }

  function showSetup(on) {
    $("setup").hidden = !on;
    syncFullscreen();
  }

  function showHud(on) {
    $("hud").hidden = !on;
    syncFullscreen();
  }

  function showEnd(on) {
    $("end-screen").hidden = !on;
    syncFullscreen();
  }

  function updateHud(player, tanks, mode) {
    $("hud-hits").textContent = "Hits left: " + TC.tank.hitsLeft(player);
    $("hud-ammo").textContent = "Ammo: " + player.ammo;
    $("hud-timer").textContent = formatTime(mode.remainingMs);
    var bits = [];
    var i;
    for (i = 0; i < tanks.length; i += 1) {
      bits.push(tanks[i].colorName + " " + tanks[i].knockouts);
    }
    $("hud-kos").textContent = "Knockouts: " + bits.join(" · ");
  }

  function renderEnd(tanks) {
    $("winner-banner").textContent = TC.modes.winnerBanner(tanks);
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

  function bindSetup(onStart) {
    var count = $("bot-count");
    fillBotRows(Number(count.value) || 3);
    count.addEventListener("input", function () {
      fillBotRows(Number(count.value) || 1);
    });
    $("start-btn").addEventListener("click", function () {
      TC.audio.unlock();
      TC.audio.ui();
      onStart(readSetup());
    });
    $("rematch-btn").addEventListener("click", function () {
      TC.audio.ui();
      showEnd(false);
      showSetup(true);
    });
    $("sfx-toggle").addEventListener("click", function () {
      var next = !TC.audio.sfxMuted();
      TC.audio.setSfxMuted(next);
      $("sfx-toggle").textContent = next ? "SFX off" : "SFX on";
    });
    $("music-toggle").addEventListener("click", function () {
      var next = !TC.audio.musicMuted();
      TC.audio.setMusicMuted(next);
      $("music-toggle").textContent = next ? "Music off" : "Music on";
    });
  }

  TC.hud = {
    bindSetup: bindSetup,
    readSetup: readSetup,
    showSetup: showSetup,
    showHud: showHud,
    showEnd: showEnd,
    updateHud: updateHud,
    renderEnd: renderEnd,
    formatTime: formatTime
  };
})();
