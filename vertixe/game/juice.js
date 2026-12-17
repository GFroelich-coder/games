// Screen shake on big hits and boss slams. Hit-stop on boss hits and
// stomps. Sparks when VertiXe is hit. Confetti at a checkpoint he
// reaches. A red edge pulse at 25% health, with no sound.
// Shake off skips camera.shake and leaves the rest alone.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var bridge = null;
  var vignette = null;
  var freezeLeft = 0;
  var held = false;
  var shakeCalls = 0;

  function install(next) {
    bridge = next;
  }

  function reset() {
    vignette = null;
    freezeLeft = 0;
    held = false;
  }

  function shakeOn() {
    return !VX.progress || VX.progress.shakeOn();
  }

  function shake(scene, ms, amount) {
    shakeCalls += 1;
    if (!shakeOn() || !scene || !scene.cameras || !scene.cameras.main) {
      return false;
    }
    scene.cameras.main.shake(ms || 160, amount || 0.006);
    return true;
  }

  function isPaused() {
    if (!bridge || typeof bridge.paused !== "function") {
      return false;
    }
    return !!bridge.paused();
  }

  function hold(scene) {
    if (!scene || !scene.physics || isPaused()) {
      return;
    }
    freezeLeft = 70;
    if (!held) {
      scene.physics.pause();
      held = true;
    }
  }

  function release(scene) {
    if (!held) {
      return;
    }
    held = false;
    freezeLeft = 0;
    if (scene && scene.physics && !isPaused()) {
      scene.physics.resume();
    }
  }

  function fling(scene, bit, x, y, duration) {
    scene.tweens.add({
      targets: bit,
      x: x,
      y: y,
      alpha: 0,
      duration: duration,
      onComplete: function () {
        bit.destroy();
      }
    });
  }

  function sparks(scene, x, y) {
    if (!scene) {
      return;
    }
    var i;
    for (i = 0; i < 7; i += 1) {
      var bit = scene.add.rectangle(x, y, 3, 5, 0xff8d7a, 1);
      bit.setDepth(29);
      bit.setAngle(i * 20);
      var angle = (Math.PI * 2 * i) / 7;
      fling(scene, bit, x + Math.cos(angle) * 22, y + Math.sin(angle) * 18, 260);
    }
  }

  function confetti(scene, x, y) {
    if (!scene) {
      return;
    }
    var colors = [0x8be9ff, 0xffe08a, 0xff8d7a, 0xb7ffb0, 0xd7b3ff];
    var i;
    for (i = 0; i < 14; i += 1) {
      var bit = scene.add.rectangle(x, y - 40, 4, 7, colors[i % colors.length], 1);
      bit.setDepth(27);
      bit.setAngle(i * 24);
      fling(scene, bit, x + (i - 7) * 10, y - 70 - (i % 4) * 12, 700);
    }
  }

  function ensureVignette(scene) {
    if (vignette && vignette[0] && vignette[0].scene) {
      return;
    }
    var w = VX.config.VIEW_WIDTH;
    var h = VX.config.VIEW_HEIGHT;
    var parts = [
      scene.add.rectangle(w / 2, 10, w, 20, 0xff2040, 0),
      scene.add.rectangle(w / 2, h - 10, w, 20, 0xff2040, 0),
      scene.add.rectangle(10, h / 2, 20, h, 0xff2040, 0),
      scene.add.rectangle(w - 10, h / 2, 20, h, 0xff2040, 0)
    ];
    var i;
    for (i = 0; i < parts.length; i += 1) {
      parts[i].setScrollFactor(0);
      parts[i].setDepth(36);
      parts[i].setName("low-health-edge");
    }
    vignette = parts;
  }

  function onHurt(scene, amount) {
    var player = bridge && bridge.player ? bridge.player() : null;
    if (player) {
      sparks(scene, player.x, player.y);
    }
    // 20 is a Rookie bump, 25 a Junior, 30 a spike. Those do not shake.
    // 22 and up, other than those two, is a boss-sized hit. Slams of 32
    // shake from slam() so they are not counted twice.
    if (amount >= 22 && amount !== 25 && amount !== 30 && amount !== 32) {
      shake(scene, 150, 0.007);
    }
  }

  function slam(scene) {
    shake(scene, 180, 0.01);
    hold(scene);
  }

  function bossHit(scene) {
    hold(scene);
  }

  function boot(scene) {
    ensureVignette(scene);
  }

  function tick(scene, delta, time) {
    if (held) {
      freezeLeft -= delta;
      if (freezeLeft <= 0) {
        release(scene);
      }
    }
    if (!scene) {
      return;
    }
    ensureVignette(scene);
    var max = bridge && bridge.maxHealth ? bridge.maxHealth() : 100;
    var hp = bridge && bridge.health ? bridge.health() : max;
    var low = max > 0 && hp / max <= 0.25 && hp > 0;
    var pulse = low ? 0.28 + 0.22 * Math.abs(Math.sin((time || 0) / 180)) : 0;
    var i;
    for (i = 0; i < vignette.length; i += 1) {
      if (vignette[i] && vignette[i].scene) {
        vignette[i].setAlpha(pulse);
      }
    }
    if (bridge && bridge.player && bridge.fists) {
      VX.progress.applySkin(bridge.player(), bridge.fists());
    }
  }

  VX.juice = {
    install: install,
    reset: reset,
    boot: boot,
    tick: tick,
    onHurt: onHurt,
    slam: slam,
    bossHit: bossHit,
    confetti: confetti,
    sparks: sparks,
    shake: shake,
    debugShakeCalls: function () {
      return shakeCalls;
    },
    debugResetCalls: function () {
      shakeCalls = 0;
    }
  };
})();
