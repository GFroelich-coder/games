// Retro arcade blips via Web Audio. Music and SFX use separate buses into a limited master.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC) {
    throw new Error("Load config.js before audio.js.");
  }

  var MUSIC_GAIN = 0.22;
  var SFX_GAIN = 0.72;
  var MASTER_GAIN = 0.85;
  var FIRE_GAIN = 0.034;
  var MUSIC_NOTE_GAIN = 0.09;

  var ctx = null;
  var sfxMuted = false;
  var musicMuted = false;
  var AUDIO_KEY = (TC.config && TC.config.AUDIO_STORAGE_KEY) || "tankCubesAudio.v1";

  function loadMutes() {
    try {
      var raw = window.localStorage.getItem(AUDIO_KEY);
      if (!raw) {
        return;
      }
      var data = JSON.parse(raw);
      sfxMuted = !!data.sfxMuted;
      musicMuted = !!data.musicMuted;
    } catch (err) {
      // Ignore blocked storage.
    }
  }

  function saveMutes() {
    try {
      window.localStorage.setItem(AUDIO_KEY, JSON.stringify({ sfxMuted: sfxMuted, musicMuted: musicMuted }));
    } catch (err) {
      // Ignore blocked storage.
    }
  }

  loadMutes();
  var musicTimer = null;
  var musicStep = 0;
  var buses = null;

  function makeBuses(ac) {
    var master = ac.createGain();
    var sfx = ac.createGain();
    var music = ac.createGain();
    var limiter = ac.createDynamicsCompressor();
    master.gain.value = MASTER_GAIN;
    sfx.gain.value = sfxMuted ? 0 : SFX_GAIN;
    music.gain.value = musicMuted ? 0 : MUSIC_GAIN;
    limiter.threshold.value = -10;
    limiter.knee.value = 8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;
    sfx.connect(master);
    music.connect(master);
    master.connect(limiter);
    limiter.connect(ac.destination);
    return { master: master, sfx: sfx, music: music, limiter: limiter };
  }

  function ensure() {
    if (ctx) {
      return ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      return null;
    }
    ctx = new AC();
    buses = makeBuses(ctx);
    return ctx;
  }

  function applyMutes() {
    if (!buses) {
      return;
    }
    buses.sfx.gain.value = sfxMuted ? 0 : SFX_GAIN;
    buses.music.gain.value = musicMuted ? 0 : MUSIC_GAIN;
  }

  function scheduleBeep(ac, dest, freq, dur, type, gain, when) {
    var osc = ac.createOscillator();
    var g = ac.createGain();
    var start = when == null ? ac.currentTime : when;
    osc.type = type || "square";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.05, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function beep(freq, dur, type, gain) {
    var ac = ensure();
    if (!ac || !buses) {
      return;
    }
    if (ac.state === "suspended") {
      ac.resume();
    }
    scheduleBeep(ac, buses.sfx, freq, dur, type, gain);
  }

  function scheduleMusicNote(ac, dest, step, when) {
    var notes = [196, 247, 294, 247, 220, 262, 330, 262];
    scheduleBeep(ac, dest, notes[step % notes.length], 0.18, "triangle", MUSIC_NOTE_GAIN, when);
  }

  function musicNote() {
    var ac = ensure();
    if (!ac || !buses) {
      return;
    }
    scheduleMusicNote(ac, buses.music, musicStep, ac.currentTime);
    musicStep += 1;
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

  function rmsOf(buffer) {
    var data = buffer.getChannelData(0);
    var sum = 0;
    var i;
    for (i = 0; i < data.length; i += 1) {
      sum += data[i] * data[i];
    }
    return Math.sqrt(sum / data.length);
  }

  function renderBus(kind, seconds) {
    var Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Offline) {
      return Promise.resolve(null);
    }
    var sampleRate = 44100;
    var ac = new Offline(1, Math.ceil(sampleRate * seconds), sampleRate);
    var graph = makeBuses(ac);
    graph.sfx.gain.value = kind === "sfx" ? SFX_GAIN : 0;
    graph.music.gain.value = kind === "music" ? MUSIC_GAIN : 0;
    var t;
    if (kind === "music") {
      for (t = 0; t < seconds; t += 0.28) {
        scheduleMusicNote(ac, graph.music, Math.round(t / 0.28), t);
      }
    } else {
      for (t = 0; t < seconds; t += 0.28) {
        scheduleBeep(ac, graph.sfx, 520, 0.08, "square", FIRE_GAIN, t);
      }
    }
    return ac.startRendering().then(rmsOf);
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
      beep(520, 0.08, "square", FIRE_GAIN);
    },
    blocked: function () {
      beep(210, 0.05, "triangle", 0.018);
    },
    boom: function () {
      beep(90, 0.28, "sawtooth", 0.05);
      beep(55, 0.36, "triangle", 0.04);
    },
    bounce: function () {
      beep(740, 0.05, "square", 0.024);
    },
    hit: function () {
      beep(180, 0.12, "sawtooth", 0.04);
    },
    knockout: function () {
      beep(140, 0.22, "square", 0.046);
      beep(90, 0.28, "triangle", 0.032);
    },
    pickup: function () {
      beep(660, 0.07, "square", 0.032);
      beep(880, 0.1, "square", 0.028);
    },
    respawn: function () {
      beep(392, 0.1, "triangle", 0.032);
    },
    ui: function () {
      beep(440, 0.06, "square", 0.024);
    },
    timeUp: function () {
      beep(330, 0.16, "square", 0.04);
      beep(220, 0.22, "square", 0.032);
    },
    setSfxMuted: function (muted) {
      sfxMuted = !!muted;
      applyMutes();
      saveMutes();
    },
    setMusicMuted: function (muted) {
      musicMuted = !!muted;
      applyMutes();
      saveMutes();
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
    },
    gains: function () {
      return {
        music: MUSIC_GAIN,
        sfx: SFX_GAIN,
        master: MASTER_GAIN,
        fire: FIRE_GAIN,
        musicNote: MUSIC_NOTE_GAIN,
        busesReady: !!buses,
        sfxBus: buses ? buses.sfx.gain.value : null,
        musicBus: buses ? buses.music.gain.value : null,
        masterBus: buses ? buses.master.gain.value : null,
        limiter: !!(buses && buses.limiter)
      };
    },
    measureRms: function (seconds) {
      var dur = seconds || 3;
      return Promise.all([renderBus("music", dur), renderBus("sfx", dur)]).then(function (pair) {
        var music = pair[0];
        var sfx = pair[1];
        var db = music && sfx ? 20 * Math.log(music / sfx) / Math.LN10 : null;
        return { music: music, sfx: sfx, deltaDb: db };
      });
    }
  };
})();
