// Retro arcade blips via Web Audio. Music is a light stub loop with its own mute.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC) {
    throw new Error("Load config.js before audio.js.");
  }

  var ctx = null;
  var sfxMuted = false;
  var musicMuted = false;
  var musicTimer = null;
  var musicStep = 0;

  function ensure() {
    if (ctx) {
      return ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      return null;
    }
    ctx = new AC();
    return ctx;
  }

  function beep(freq, dur, type, gain) {
    if (sfxMuted) {
      return;
    }
    var ac = ensure();
    if (!ac) {
      return;
    }
    if (ac.state === "suspended") {
      ac.resume();
    }
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || "square";
    osc.frequency.value = freq;
    g.gain.value = gain || 0.05;
    osc.connect(g);
    g.connect(ac.destination);
    var now = ac.currentTime;
    g.gain.setValueAtTime(gain || 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function musicNote() {
    if (musicMuted) {
      return;
    }
    var ac = ensure();
    if (!ac) {
      return;
    }
    var notes = [196, 247, 294, 247, 220, 262, 330, 262];
    var freq = notes[musicStep % notes.length];
    musicStep += 1;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    g.gain.value = 0.018;
    osc.connect(g);
    g.connect(ac.destination);
    var now = ac.currentTime;
    g.gain.setValueAtTime(0.018, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function startMusic() {
    if (musicTimer) {
      return;
    }
    musicTimer = window.setInterval(musicNote, 280);
  }

  function stopMusic() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  TC.audio = {
    unlock: function () {
      var ac = ensure();
      if (ac && ac.state === "suspended") {
        ac.resume();
      }
      startMusic();
    },
    fire: function () {
      beep(520, 0.08, "square", 0.045);
    },
    bounce: function () {
      beep(740, 0.05, "square", 0.03);
    },
    hit: function () {
      beep(180, 0.12, "sawtooth", 0.05);
    },
    knockout: function () {
      beep(140, 0.22, "square", 0.06);
      beep(90, 0.28, "triangle", 0.04);
    },
    pickup: function () {
      beep(660, 0.07, "square", 0.04);
      beep(880, 0.1, "square", 0.035);
    },
    respawn: function () {
      beep(392, 0.1, "triangle", 0.04);
    },
    ui: function () {
      beep(440, 0.06, "square", 0.03);
    },
    timeUp: function () {
      beep(330, 0.16, "square", 0.05);
      beep(220, 0.22, "square", 0.04);
    },
    setSfxMuted: function (muted) {
      sfxMuted = !!muted;
    },
    setMusicMuted: function (muted) {
      musicMuted = !!muted;
      if (musicMuted) {
        stopMusic();
      } else {
        startMusic();
      }
    },
    sfxMuted: function () {
      return sfxMuted;
    },
    musicMuted: function () {
      return musicMuted;
    }
  };
})();
