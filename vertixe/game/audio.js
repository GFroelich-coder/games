// VertiXe music and sound effects. Web Audio blips, note patterns, and the level loops.
// game.js calls audio.install with the live mute, music, and floor state.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config) {
    throw new Error("Load config.js before audio.js.");
  }
  var C = VX.config;
  var bridge = null;

  // Beats per minute. The boss loop is faster.
  const LEVEL_BPM = 118;
  const BOSS_BPM = 156;
  // Funky robot groove. Rests on the melody, bass on the bounce.
  const F2_LEVEL_BPM = 104;
  const F2_LEVEL_MELODY = [
    0, 74, 0, 77, 74, 0, 81, 77,
    0, 79, 0, 76, 72, 0, 74, 0,
    0, 77, 81, 0, 84, 81, 0, 77,
    74, 0, 72, 74, 0, 77, 74, 0
  ];
  const F2_LEVEL_BASS = [
    38, 0, 38, 50, 38, 0, 45, 38,
    36, 0, 36, 48, 36, 0, 43, 36,
    41, 0, 41, 53, 41, 0, 45, 41,
    38, 0, 43, 38, 36, 0, 38, 43
  ];

  // Faster, heavier, still a tune. Hats stay on, same as the Floor 1 boss loop.
  const F2_BOSS_BPM = 176;
  const F2_BOSS_MELODY = [
    70, 0, 74, 77, 82, 77, 74, 70,
    68, 70, 74, 0, 77, 74, 70, 65,
    70, 74, 77, 82, 84, 82, 77, 74,
    70, 0, 65, 68, 70, 74, 70, 65
  ];
  const F2_BOSS_BASS = [
    34, 34, 46, 34, 34, 0, 41, 34,
    32, 32, 44, 32, 32, 0, 39, 32,
    34, 34, 46, 34, 41, 41, 34, 0,
    29, 29, 41, 34, 32, 0, 34, 34
  ];
  // Power Core loop. Buzzy lead, major arpeggios, upbeat. Not a scare.
  // The Tesla coil fight plays this same loop faster (F3_BOSS_BPM).
  const F3_LEVEL_BPM = 120;
  const F3_BOSS_BPM = 168;
  const F3_LEVEL_MELODY = [
    72, 76, 79, 84, 79, 76, 84, 88,
    77, 81, 84, 89, 84, 81, 77, 72,
    79, 83, 86, 91, 86, 83, 79, 74,
    72, 76, 79, 84, 88, 84, 79, 72
  ];
  const F3_LEVEL_BASS = [
    48, 0, 48, 55, 48, 0, 52, 48,
    41, 0, 41, 53, 41, 0, 48, 41,
    43, 0, 43, 55, 43, 0, 50, 43,
    48, 0, 52, 48, 55, 0, 48, 43
  ];
  // Cube Citadel. A low iron march. The Titan Crusher fight plays the
  // same notes faster. Music still follows the on/off switch.
  const F5_LEVEL_BPM = 90;
  const F5_BOSS_BPM = 138;
  const F5_LEVEL_MELODY = [
    58, 61, 65, 61, 58, 0, 63, 61,
    56, 60, 63, 68, 63, 60, 56, 0,
    61, 65, 68, 63, 61, 58, 65, 61,
    58, 56, 53, 56, 58, 61, 58, 53
  ];
  const F5_LEVEL_BASS = [
    34, 0, 34, 41, 34, 0, 37, 34,
    32, 0, 32, 39, 32, 0, 36, 32,
    34, 0, 41, 34, 37, 0, 34, 32,
    29, 0, 34, 29, 32, 0, 34, 29
  ];
  // Rooftop at night. A wide, quiet tune. The final fight plays the same
  // notes faster, with a brighter harmony on top.
  const F6_LEVEL_BPM = 96;
  const F6_BOSS_BPM = 164;
  const F6_LEVEL_MELODY = [
    67, 70, 74, 79, 74, 70, 77, 74,
    65, 69, 72, 77, 72, 69, 65, 62,
    70, 74, 77, 82, 79, 74, 70, 67,
    64, 67, 72, 76, 72, 67, 64, 60
  ];
  const F6_LEVEL_BASS = [
    36, 0, 36, 43, 36, 0, 40, 36,
    33, 0, 33, 40, 33, 0, 36, 33,
    38, 0, 38, 45, 38, 0, 41, 38,
    36, 0, 40, 36, 43, 0, 36, 31
  ];
  // Mutation Facility. A lopsided bouncy lab groove. The boss loop is the
  // same notes, just faster, so the fight speeds up without changing the tune.
  const F4_LEVEL_BPM = 100;
  const F4_BOSS_BPM = 152;
  const F4_LEVEL_MELODY = [
    70, 73, 68, 75, 70, 0, 77, 73,
    65, 70, 74, 68, 72, 65, 70, 0,
    72, 75, 70, 77, 74, 68, 72, 79,
    70, 65, 68, 73, 70, 77, 73, 68
  ];
  const F4_LEVEL_BASS = [
    34, 0, 34, 41, 34, 0, 37, 34,
    29, 0, 29, 36, 32, 0, 34, 29,
    36, 0, 36, 43, 36, 0, 32, 36,
    34, 0, 37, 34, 41, 0, 34, 29
  ];
  // Level music, eighth notes. 0 is a rest. Midi numbers, C major, upbeat.
  const LEVEL_MELODY = [
    76, 79, 81, 79, 72, 74, 76, 79,
    81, 84, 83, 81, 79, 76, 74, 72,
    76, 79, 81, 79, 77, 76, 74, 77,
    76, 72, 74, 76, 79, 77, 76, 74
  ];
  const LEVEL_BASS = [
    48, 0, 48, 0, 53, 0, 53, 0,
    55, 0, 55, 0, 48, 0, 43, 0,
    48, 0, 48, 0, 53, 0, 45, 0,
    55, 0, 43, 0, 48, 0, 48, 0
  ];

  // Boss music. Faster, A minor, still a tune and not a scare.
  const BOSS_MELODY = [
    69, 72, 76, 81, 79, 76, 72, 74,
    76, 79, 81, 84, 83, 81, 79, 76,
    69, 72, 76, 79, 77, 76, 74, 72,
    74, 76, 79, 76, 72, 69, 72, 76
  ];
  const BOSS_BASS = [
    45, 45, 0, 45, 40, 40, 0, 40,
    41, 41, 0, 41, 40, 40, 45, 0,
    45, 45, 0, 45, 43, 43, 40, 0,
    45, 45, 40, 40, 45, 0, 45, 0
  ];

  // Title screen. Fast hero theme in C major. The logo bounces on this beat.
  const TITLE_MELODY = [
    76, 79, 84, 88, 84, 79, 84, 76,
    81, 84, 88, 91, 88, 84, 81, 76,
    77, 81, 84, 89, 84, 81, 77, 72,
    76, 79, 84, 88, 91, 88, 84, 79
  ];
  const TITLE_BASS = [
    40, 40, 47, 40, 40, 40, 47, 40,
    45, 45, 52, 45, 45, 45, 52, 45,
    41, 41, 48, 41, 41, 41, 48, 41,
    40, 40, 47, 43, 40, 40, 36, 40
  ];

  // Leaderboard. A slower victory groove. Rests keep it chill.
  const BOARD_MELODY = [
    72, 0, 76, 0, 79, 0, 76, 72,
    74, 0, 77, 0, 81, 0, 77, 74,
    76, 0, 79, 84, 0, 79, 76, 72,
    67, 0, 72, 0, 76, 0, 72, 67
  ];
  const BOARD_BASS = [
    36, 0, 0, 43, 36, 0, 0, 43,
    38, 0, 0, 45, 38, 0, 0, 45,
    41, 0, 0, 48, 41, 0, 0, 36,
    36, 0, 43, 0, 36, 0, 31, 0
  ];

  function unlockAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      return;
    }
    if (!bridge.audioCtx) {
      try {
        bridge.audioCtx = new AC();
      } catch (err) {
        bridge.audioCtx = null;
        return;
      }
    }
    if (bridge.audioCtx.state === "suspended") {
      bridge.audioCtx.resume();
    }
  }

  function midiHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function playMusicNote(midi, when, dur, dest, type, peak) {
    if (!midi || !bridge.audioCtx || !dest || !bridge.musicOn) {
      return;
    }
    const osc = bridge.audioCtx.createOscillator();
    const gain = bridge.audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiHz(midi), when);
    const top = Math.max(0.0002, peak);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(top, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.06, dur));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.03);
  }

  function ensureNoise() {
    if (bridge.noiseBuf || !bridge.audioCtx) {
      return;
    }
    const len = Math.floor(bridge.audioCtx.sampleRate * 0.04);
    bridge.noiseBuf = bridge.audioCtx.createBuffer(1, len, bridge.audioCtx.sampleRate);
    const data = bridge.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  function playHat(when, dest) {
    if (!bridge.musicOn || !bridge.audioCtx) {
      return;
    }
    ensureNoise();
    if (!bridge.noiseBuf) {
      return;
    }
    const src = bridge.audioCtx.createBufferSource();
    src.buffer = bridge.noiseBuf;
    const filter = bridge.audioCtx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800;
    const gain = bridge.audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.08, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(when);
    src.stop(when + 0.05);
  }

  // Two detuned saws plus a short octave blip. Power Core only.
  function playBuzzLead(midi, when, dur, dest, peak) {
    if (!midi || !bridge.audioCtx || !dest || !bridge.musicOn) {
      return;
    }
    const voices = [
      { cents: -7, mul: 1, hold: dur },
      { cents: 9, mul: 0.5, hold: dur * 0.85 }
    ];
    for (let v = 0; v < voices.length; v += 1) {
      const voice = voices[v];
      const osc = bridge.audioCtx.createOscillator();
      const gain = bridge.audioCtx.createGain();
      osc.type = "sawtooth";
      const hz = midiHz(midi) * Math.pow(2, voice.cents / 1200);
      osc.frequency.setValueAtTime(hz, when);
      const top = Math.max(0.0002, peak * voice.mul);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(top, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.05, voice.hold));
      osc.connect(gain);
      gain.connect(dest);
      osc.start(when);
      osc.stop(when + voice.hold + 0.03);
    }
    const zap = bridge.audioCtx.createOscillator();
    const zapGain = bridge.audioCtx.createGain();
    zap.type = "square";
    zap.frequency.setValueAtTime(midiHz(midi + 12), when);
    zap.frequency.exponentialRampToValueAtTime(Math.max(1, midiHz(midi)), when + 0.045);
    const zapTop = Math.max(0.0002, peak * 0.35);
    zapGain.gain.setValueAtTime(0.0001, when);
    zapGain.gain.exponentialRampToValueAtTime(zapTop, when + 0.004);
    zapGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    zap.connect(zapGain);
    zapGain.connect(dest);
    zap.start(when);
    zap.stop(when + 0.06);
  }

  function schedulePattern(pattern, cursor, dest, hats) {
    const eighth = 60 / pattern.bpm / 2;
    if (cursor.time < bridge.audioCtx.currentTime - 0.05) {
      cursor.time = bridge.audioCtx.currentTime;
    }
    const horizon = bridge.audioCtx.currentTime + 0.28;
    let guard = 0;
    while (cursor.time < horizon && guard < 8) {
      guard += 1;
      const i = cursor.step % pattern.melody.length;
      const when = cursor.time;
      if (pattern.buzz) {
        playBuzzLead(pattern.melody[i], when, eighth * 0.42, dest, pattern.melodyPeak || 0.12);
      } else if (pattern.iron) {
        playIronLead(pattern.melody[i], when, eighth * 0.8, dest, pattern.melodyPeak || 0.11);
      } else if (pattern.epic) {
        playEpicLead(pattern.melody[i], when, eighth * 0.85, dest, pattern.melodyPeak || 0.16);
      } else if (pattern.night) {
        playNightLead(pattern.melody[i], when, eighth * 0.9, dest, pattern.melodyPeak || 0.12);
      } else if (pattern.slime) {
        playSlimeLead(pattern.melody[i], when, eighth * 0.7, dest, pattern.melodyPeak || 0.14);
      } else {
        playMusicNote(pattern.melody[i], when, eighth * 0.9, dest, pattern.melodyType || "square", pattern.melodyPeak || 0.2);
      }
      if (pattern.bass[i]) {
        playMusicNote(pattern.bass[i], when, eighth * 0.95, dest, pattern.bassType || "triangle", pattern.bassPeak || 0.24);
        if (pattern.bounce) {
          playMusicNote(pattern.bass[i] + 12, when, eighth * 0.42, dest, "square", 0.07);
        }
      }
      if (hats && i % 2 === 1) {
        playHat(when, dest);
      }
      cursor.time += eighth;
      cursor.step += 1;
    }
  }

  // A square that sags, plus a quiet tritone. Weird, still a tune.
  function playSlimeLead(midi, when, dur, dest, peak) {
    if (!midi || !bridge.audioCtx || !dest || !bridge.musicOn) {
      return;
    }
    const osc = bridge.audioCtx.createOscillator();
    const gain = bridge.audioCtx.createGain();
    osc.type = "square";
    const hz = midiHz(midi);
    osc.frequency.setValueAtTime(hz * 1.03, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, hz * 0.92), when + Math.max(0.05, dur));
    const top = Math.max(0.0002, peak);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(top, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.06, dur));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.03);
    const ghost = bridge.audioCtx.createOscillator();
    const ghostGain = bridge.audioCtx.createGain();
    ghost.type = "sine";
    ghost.frequency.setValueAtTime(midiHz(midi + 6), when);
    const ghostTop = Math.max(0.0002, peak * 0.35);
    ghostGain.gain.setValueAtTime(0.0001, when);
    ghostGain.gain.exponentialRampToValueAtTime(ghostTop, when + 0.02);
    ghostGain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.05, dur * 0.6));
    ghost.connect(ghostGain);
    ghostGain.connect(dest);
    ghost.start(when);
    ghost.stop(when + dur + 0.02);
  }

  function playIronLead(midi, when, dur, dest, peak) {
    if (!midi || !bridge.audioCtx || !dest || !bridge.musicOn) {
      return;
    }
    const osc = bridge.audioCtx.createOscillator();
    const gain = bridge.audioCtx.createGain();
    osc.type = "sawtooth";
    const hz = midiHz(midi);
    osc.frequency.setValueAtTime(hz, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, hz * 0.86), when + Math.max(0.06, dur));
    const top = Math.max(0.0002, peak);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(top, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.08, dur));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.03);
    const grit = bridge.audioCtx.createOscillator();
    const gritGain = bridge.audioCtx.createGain();
    grit.type = "square";
    grit.frequency.setValueAtTime(Math.max(1, hz * 0.5), when);
    const gritTop = Math.max(0.0002, peak * 0.28);
    gritGain.gain.setValueAtTime(0.0001, when);
    gritGain.gain.exponentialRampToValueAtTime(gritTop, when + 0.015);
    gritGain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.05, dur * 0.7));
    grit.connect(gritGain);
    gritGain.connect(dest);
    grit.start(when);
    grit.stop(when + dur + 0.02);
  }

  function playNightLead(midi, when, dur, dest, peak) {
    if (!midi || !bridge.audioCtx || !dest || !bridge.musicOn) {
      return;
    }
    const osc = bridge.audioCtx.createOscillator();
    const gain = bridge.audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(midiHz(midi), when);
    const top = Math.max(0.0002, peak);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(top, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.06, dur));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.03);
    const spark = bridge.audioCtx.createOscillator();
    const sparkGain = bridge.audioCtx.createGain();
    spark.type = "sine";
    spark.frequency.setValueAtTime(midiHz(midi + 12), when);
    const sparkTop = Math.max(0.0002, peak * 0.28);
    sparkGain.gain.setValueAtTime(0.0001, when);
    sparkGain.gain.exponentialRampToValueAtTime(sparkTop, when + 0.01);
    sparkGain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.04, dur * 0.55));
    spark.connect(sparkGain);
    sparkGain.connect(dest);
    spark.start(when);
    spark.stop(when + dur + 0.02);
  }

  function playEpicLead(midi, when, dur, dest, peak) {
    if (!midi || !bridge.audioCtx || !dest || !bridge.musicOn) {
      return;
    }
    const voices = [
      { add: 0, type: "square", mul: 1 },
      { add: 7, type: "triangle", mul: 0.45 },
      { add: 12, type: "square", mul: 0.22 }
    ];
    for (let v = 0; v < voices.length; v += 1) {
      const voice = voices[v];
      const osc = bridge.audioCtx.createOscillator();
      const gain = bridge.audioCtx.createGain();
      osc.type = voice.type;
      osc.frequency.setValueAtTime(midiHz(midi + voice.add), when);
      const top = Math.max(0.0002, peak * voice.mul);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(top, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.05, dur));
      osc.connect(gain);
      gain.connect(dest);
      osc.start(when);
      osc.stop(when + dur + 0.03);
    }
  }

  function roofPattern(bpm, epic) {
    return {
      bpm: bpm,
      melody: F6_LEVEL_MELODY,
      bass: F6_LEVEL_BASS,
      bassPeak: epic ? 0.36 : 0.26,
      hats: true,
      night: !epic,
      epic: !!epic,
      melodyPeak: epic ? 0.16 : 0.11
    };
  }

  function fortressPattern(bpm) {
    return {
      bpm: bpm,
      melody: F5_LEVEL_MELODY,
      bass: F5_LEVEL_BASS,
      bassPeak: 0.34,
      hats: true,
      iron: true,
      melodyPeak: 0.11
    };
  }

  function mutantPattern(bpm) {
    return {
      bpm: bpm,
      melody: F4_LEVEL_MELODY,
      bass: F4_LEVEL_BASS,
      bassPeak: 0.3,
      bounce: true,
      hats: true,
      slime: true,
      melodyPeak: 0.15
    };
  }

  function powerCorePattern(bpm) {
    return {
      bpm: bpm,
      melody: F3_LEVEL_MELODY,
      bass: F3_LEVEL_BASS,
      bassPeak: 0.32,
      bounce: true,
      hats: true,
      buzz: true,
      melodyPeak: 0.12
    };
  }

  function musicPattern(which) {
    if (which === "title") {
      return {
        bpm: C.TITLE_MUSIC_BPM,
        melody: TITLE_MELODY,
        bass: TITLE_BASS,
        bassPeak: 0.28,
        bounce: true,
        hats: true,
        melodyPeak: 0.16
      };
    }
    if (which === "leaderboard") {
      return {
        bpm: C.LEADERBOARD_MUSIC_BPM,
        melody: BOARD_MELODY,
        bass: BOARD_BASS,
        melodyType: "triangle",
        bassType: "sine",
        bassPeak: 0.18,
        hats: false,
        melodyPeak: 0.09
      };
    }
    const boss = which === "boss";
    if (bridge.activeFloor === 6) {
      return roofPattern(boss ? F6_BOSS_BPM : F6_LEVEL_BPM, boss);
    }
    if (bridge.activeFloor === 5) {
      return fortressPattern(boss ? F5_BOSS_BPM : F5_LEVEL_BPM);
    }
    if (bridge.activeFloor === 4) {
      return mutantPattern(boss ? F4_BOSS_BPM : F4_LEVEL_BPM);
    }
    if (bridge.activeFloor === 3) {
      return powerCorePattern(boss ? F3_BOSS_BPM : F3_LEVEL_BPM);
    }
    if (bridge.activeFloor === 2) {
      if (boss) {
        return { bpm: F2_BOSS_BPM, melody: F2_BOSS_MELODY, bass: F2_BOSS_BASS, bassPeak: 0.38, hats: true };
      }
      return { bpm: F2_LEVEL_BPM, melody: F2_LEVEL_MELODY, bass: F2_LEVEL_BASS, bassPeak: 0.34, bounce: true, hats: true };
    }
    if (boss) {
      return { bpm: BOSS_BPM, melody: BOSS_MELODY, bass: BOSS_BASS, hats: true };
    }
    return { bpm: LEVEL_BPM, melody: LEVEL_MELODY, bass: LEVEL_BASS };
  }

  function scheduleMusic() {
    if (!bridge.audioCtx || !bridge.musicGraph || bridge.gamePaused) {
      return;
    }
    const levelPat = musicPattern("level");
    const bossPat = musicPattern("boss");
    const titlePat = musicPattern("title");
    const boardPat = musicPattern("leaderboard");
    schedulePattern(levelPat, bridge.levelCursor, bridge.levelGain, !!levelPat.hats);
    schedulePattern(bossPat, bridge.bossCursor, bridge.bossGain, bossPat.hats !== false);
    if (bridge.titleGain && bridge.titleCursor) {
      schedulePattern(titlePat, bridge.titleCursor, bridge.titleGain, !!titlePat.hats);
    }
    if (bridge.boardGain && bridge.boardCursor) {
      schedulePattern(boardPat, bridge.boardCursor, bridge.boardGain, !!boardPat.hats);
    }
  }

  function stopMusicLoop() {
    if (bridge.musicTimer) {
      window.clearInterval(bridge.musicTimer);
      bridge.musicTimer = null;
    }
    if (bridge.audioCtx && bridge.musicMaster) {
      const now = bridge.audioCtx.currentTime;
      bridge.musicMaster.gain.cancelScheduledValues(now);
      bridge.musicMaster.gain.setValueAtTime(0, now);
    }
  }

  function ensureMusicGraph() {
    if (!bridge.audioCtx) {
      return;
    }
    if (!bridge.musicGraph) {
      bridge.musicGraph = true;
      bridge.musicMaster = bridge.audioCtx.createGain();
      bridge.musicMaster.gain.value = 0;
      bridge.musicMaster.connect(bridge.audioCtx.destination);
      bridge.levelGain = bridge.audioCtx.createGain();
      bridge.bossGain = bridge.audioCtx.createGain();
      bridge.titleGain = bridge.audioCtx.createGain();
      bridge.boardGain = bridge.audioCtx.createGain();
      bridge.levelGain.gain.value = bridge.musicTrack === "level" ? 1 : 0;
      bridge.bossGain.gain.value = bridge.musicTrack === "boss" ? 1 : 0;
      bridge.titleGain.gain.value = bridge.musicTrack === "title" ? 1 : 0;
      bridge.boardGain.gain.value = bridge.musicTrack === "leaderboard" ? 1 : 0;
      bridge.levelGain.connect(bridge.musicMaster);
      bridge.bossGain.connect(bridge.musicMaster);
      bridge.titleGain.connect(bridge.musicMaster);
      bridge.boardGain.connect(bridge.musicMaster);
    }
    if (!bridge.musicTimer) {
      const now = bridge.audioCtx.currentTime + 0.06;
      bridge.levelCursor.time = now;
      bridge.bossCursor.time = now;
      bridge.levelCursor.step = 0;
      bridge.bossCursor.step = 0;
      if (bridge.titleCursor) {
        bridge.titleCursor.time = now;
        bridge.titleCursor.step = 0;
      }
      if (bridge.boardCursor) {
        bridge.boardCursor.time = now;
        bridge.boardCursor.step = 0;
      }
      bridge.musicTimer = window.setInterval(scheduleMusic, 70);
      scheduleMusic();
      applyMusicGain();
    }
  }

  function applyMusicGain() {
    if (!bridge.audioCtx || !bridge.musicMaster) {
      return;
    }
    const now = bridge.audioCtx.currentTime;
    const target = bridge.musicOn && !bridge.gamePaused ? C.MUSIC_VOLUME : 0;
    bridge.musicMaster.gain.cancelScheduledValues(now);
    bridge.musicMaster.gain.setValueAtTime(bridge.musicMaster.gain.value, now);
    // A pause cuts the loop immediately. Turning music on or off still blends.
    if (bridge.gamePaused) {
      bridge.musicMaster.gain.setValueAtTime(0, now);
      return;
    }
    bridge.musicMaster.gain.linearRampToValueAtTime(target, now + 0.12);
  }

  function applyMusicSetting(on) {
    bridge.musicOn = !!on;
    bridge.writeStoredFlag(C.MUSIC_KEY, bridge.musicOn);
    bridge.drawMusicIcon();
    applyMusicGain();
  }

  function toggleMusic() {
    applyMusicSetting(!bridge.musicOn);
  }

  function setMusicTrack(which) {
    if (which === "boss" || which === "title" || which === "leaderboard") {
      bridge.musicTrack = which;
    } else {
      bridge.musicTrack = "level";
    }
    if (!bridge.audioCtx || !bridge.levelGain || !bridge.bossGain) {
      return;
    }
    const now = bridge.audioCtx.currentTime;
    const t = now + C.MUSIC_CROSSFADE_SEC;
    const pairs = [
      [bridge.levelGain, bridge.musicTrack === "level"],
      [bridge.bossGain, bridge.musicTrack === "boss"],
      [bridge.titleGain, bridge.musicTrack === "title"],
      [bridge.boardGain, bridge.musicTrack === "leaderboard"]
    ];
    for (let i = 0; i < pairs.length; i += 1) {
      const gain = pairs[i][0];
      if (!gain) {
        continue;
      }
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(pairs[i][1] ? 1 : 0, t);
    }
  }

  function tone(opts) {
    if (bridge.muted || !bridge.audioCtx) {
      return;
    }
    try {
      if (bridge.audioCtx.state === "suspended") {
        bridge.audioCtx.resume();
      }
      const t0 = bridge.audioCtx.currentTime + (opts.delay || 0);
      const osc = bridge.audioCtx.createOscillator();
      const gain = bridge.audioCtx.createGain();
      osc.type = opts.type || "square";
      const from = Math.max(1, opts.from);
      osc.frequency.setValueAtTime(from, t0);
      if (opts.to && opts.to !== opts.from) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.to), t0 + opts.dur);
      }
      const peak = Math.max(0.0002, opts.vol);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
      osc.connect(gain);
      gain.connect(bridge.audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + opts.dur + 0.03);
    } catch (err) {
      // A browser can refuse a blip. The game keeps going.
    }
  }

  function playSound(name) {
    const v = C.SOUND_VOLUME;
    if (name === "jump") {
      tone({ type: "square", from: 300, to: 540, dur: 0.1, vol: v * 0.55 });
    } else if (name === "punch") {
      tone({ type: "square", from: 150, to: 60, dur: 0.09, vol: v * 0.7 });
    } else if (name === "shot") {
      tone({ type: "square", from: 880, to: 210, dur: 0.05, vol: v * 0.45 });
    } else if (name === "defeat") {
      tone({ type: "square", from: 420, to: 90, dur: 0.26, vol: v * 0.6 });
    } else if (name === "cabinet") {
      tone({ type: "sine", from: 523, to: 523, dur: 0.08, vol: v * 0.5 });
      tone({ type: "sine", from: 784, to: 784, dur: 0.12, vol: v * 0.5, delay: 0.07 });
    } else if (name === "pickup") {
      tone({ type: "sine", from: 660, to: 990, dur: 0.12, vol: v * 0.55 });
    } else if (name === "revive") {
      tone({ type: "sine", from: 523, to: 784, dur: 0.12, vol: v * 0.5 });
      tone({ type: "sine", from: 784, to: 1046, dur: 0.16, vol: v * 0.45, delay: 0.1 });
    } else if (name === "hurt") {
      tone({ type: "sawtooth", from: 180, to: 50, dur: 0.16, vol: v * 0.4 });
    } else if (name === "kitten") {
      tone({ type: "sine", from: 523, to: 523, dur: 0.1, vol: v * 0.45 });
      tone({ type: "sine", from: 659, to: 659, dur: 0.1, vol: v * 0.45, delay: 0.09 });
      tone({ type: "sine", from: 784, to: 784, dur: 0.12, vol: v * 0.45, delay: 0.18 });
      tone({ type: "sine", from: 1046, to: 1046, dur: 0.16, vol: v * 0.4, delay: 0.28 });
    } else if (name === "checkpoint") {
      tone({ type: "square", from: 523, to: 523, dur: 0.08, vol: v * 0.4 });
      tone({ type: "square", from: 659, to: 659, dur: 0.08, vol: v * 0.4, delay: 0.08 });
      tone({ type: "square", from: 784, to: 784, dur: 0.12, vol: v * 0.45, delay: 0.16 });
    } else if (name === "alarm") {
      tone({ type: "square", from: 880, to: 880, dur: 0.06, vol: v * 0.28 });
      tone({ type: "square", from: 660, to: 660, dur: 0.06, vol: v * 0.22, delay: 0.08 });
    } else if (name === "gate") {
      tone({ type: "square", from: 420, to: 640, dur: 0.1, vol: v * 0.4 });
      tone({ type: "sine", from: 760, to: 760, dur: 0.12, vol: v * 0.35, delay: 0.08 });
    } else if (name === "telegraph") {
      tone({ type: "square", from: 220, to: 180, dur: 0.12, vol: v * 0.35 });
    } else if (name === "stuck") {
      tone({ type: "square", from: 90, to: 40, dur: 0.18, vol: v * 0.65 });
      tone({ type: "square", from: 180, to: 70, dur: 0.1, vol: v * 0.35, delay: 0.06 });
    } else if (name === "bossDown") {
      tone({ type: "square", from: 330, to: 90, dur: 0.28, vol: v * 0.55 });
      tone({ type: "square", from: 220, to: 60, dur: 0.22, vol: v * 0.4, delay: 0.12 });
    } else if (name === "escape") {
      tone({ type: "square", from: 440, to: 880, dur: 0.18, vol: v * 0.4 });
    } else if (name === "break") {
      tone({ type: "square", from: 180, to: 70, dur: 0.12, vol: v * 0.5 });
      tone({ type: "square", from: 90, to: 40, dur: 0.16, vol: v * 0.4, delay: 0.05 });
    } else if (name === "rescue") {
      tone({ type: "sine", from: 523, to: 523, dur: 0.1, vol: v * 0.45 });
      tone({ type: "sine", from: 659, to: 659, dur: 0.1, vol: v * 0.45, delay: 0.08 });
      tone({ type: "sine", from: 784, to: 784, dur: 0.14, vol: v * 0.4, delay: 0.16 });
    } else if (name === "lift") {
      tone({ type: "sine", from: 392, to: 523, dur: 0.16, vol: v * 0.45 });
    } else if (name === "slam") {
      tone({ type: "square", from: 90, to: 40, dur: 0.14, vol: v * 0.7 });
      tone({ type: "sawtooth", from: 140, to: 50, dur: 0.1, vol: v * 0.35, delay: 0.02 });
    } else if (name === "switch") {
      tone({ type: "square", from: 520, to: 780, dur: 0.09, vol: v * 0.5 });
    } else if (name === "buzz") {
      tone({ type: "sawtooth", from: 150, to: 70, dur: 0.14, vol: v * 0.4 });
    } else if (name === "solved") {
      tone({ type: "square", from: 523, to: 523, dur: 0.09, vol: v * 0.45 });
      tone({ type: "square", from: 659, to: 659, dur: 0.09, vol: v * 0.45, delay: 0.08 });
      tone({ type: "square", from: 784, to: 784, dur: 0.1, vol: v * 0.5, delay: 0.16 });
      tone({ type: "square", from: 1046, to: 1046, dur: 0.16, vol: v * 0.45, delay: 0.26 });
    } else if (name === "rumble") {
      tone({ type: "sawtooth", from: 78, to: 34, dur: 0.2, vol: v * 0.42 });
      tone({ type: "triangle", from: 48, to: 26, dur: 0.24, vol: v * 0.36, delay: 0.02 });
    } else if (name === "bounce") {
      tone({ type: "sine", from: 220, to: 660, dur: 0.12, vol: v * 0.55 });
      tone({ type: "triangle", from: 440, to: 880, dur: 0.1, vol: v * 0.35, delay: 0.04 });
    } else if (name === "drill") {
      tone({ type: "sawtooth", from: 90, to: 40, dur: 0.16, vol: v * 0.5 });
      tone({ type: "square", from: 140, to: 70, dur: 0.1, vol: v * 0.28, delay: 0.04 });
    } else if (name === "reload") {
      tone({ type: "square", from: 220, to: 110, dur: 0.07, vol: v * 0.42 });
      tone({ type: "square", from: 160, to: 80, dur: 0.06, vol: v * 0.28, delay: 0.06 });
    } else if (name === "reloadDone") {
      tone({ type: "square", from: 540, to: 820, dur: 0.06, vol: v * 0.4 });
      tone({ type: "sine", from: 880, to: 880, dur: 0.08, vol: v * 0.32, delay: 0.05 });
    } else if (name === "thud") {
      tone({ type: "square", from: 70, to: 28, dur: 0.22, vol: v * 0.8 });
      tone({ type: "sawtooth", from: 50, to: 24, dur: 0.28, vol: v * 0.45, delay: 0.02 });
    } else if (name === "zap") {
      tone({ type: "square", from: 880, to: 220, dur: 0.08, vol: v * 0.4 });
      tone({ type: "sawtooth", from: 1400, to: 180, dur: 0.1, vol: v * 0.28, delay: 0.02 });
    } else if (name === "sputter") {
      tone({ type: "square", from: 320, to: 90, dur: 0.08, vol: v * 0.4 });
      tone({ type: "square", from: 180, to: 60, dur: 0.1, vol: v * 0.35, delay: 0.09 });
      tone({ type: "sawtooth", from: 90, to: 40, dur: 0.12, vol: v * 0.3, delay: 0.18 });
    } else if (name === "upgrade") {
      tone({ type: "sine", from: 523, to: 659, dur: 0.08, vol: v * 0.5 });
      tone({ type: "sine", from: 784, to: 988, dur: 0.12, vol: v * 0.45, delay: 0.08 });
    } else if (name === "coin") {
      tone({ type: "square", from: 880, to: 1320, dur: 0.06, vol: v * 0.45 });
      tone({ type: "square", from: 1174, to: 1760, dur: 0.1, vol: v * 0.4, delay: 0.05 });
    } else if (name === "cosmetic") {
      tone({ type: "sine", from: 659, to: 784, dur: 0.08, vol: v * 0.5 });
      tone({ type: "sine", from: 784, to: 988, dur: 0.1, vol: v * 0.48, delay: 0.07 });
      tone({ type: "sine", from: 988, to: 1318, dur: 0.14, vol: v * 0.42, delay: 0.15 });
    } else if (name === "crackle") {
      tone({ type: "sawtooth", from: 180, to: 90, dur: 0.04, vol: v * 0.22 });
      tone({ type: "square", from: 640, to: 220, dur: 0.03, vol: v * 0.16, delay: 0.04 });
      tone({ type: "sawtooth", from: 120, to: 70, dur: 0.05, vol: v * 0.18, delay: 0.08 });
    }
  }

  VX.audio = {
    install: function (next) {
      bridge = next;
    },
    unlockAudio: unlockAudio,
    stopMusicLoop: stopMusicLoop,
    ensureMusicGraph: ensureMusicGraph,
    applyMusicGain: applyMusicGain,
    applyMusicSetting: applyMusicSetting,
    toggleMusic: toggleMusic,
    setMusicTrack: setMusicTrack,
    playSound: playSound,
    musicPattern: musicPattern
  };
})();
