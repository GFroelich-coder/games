// Procedural Phaser textures. ensureTexture skips a key the scene already has.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.config || !TC.palette) {
    throw new Error("Load config.js and palette.js before textures.js.");
  }

  var C = TC.config;
  var P = TC.palette;

  function ensureTexture(scene, key, w, h, drawFn) {
    if (scene.textures.exists(key)) {
      return;
    }
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    drawFn(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  function makeTankTexture(scene, colorIndex) {
    var color = P.tanks[colorIndex];
    var key = "tank-" + color.id;
    var s = C.TANK_SIZE;
    ensureTexture(scene, key, s, s, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(1, 7, 8, 22, 3);
      g.fillRoundedRect(s - 9, 7, 8, 22, 3);
      g.fillStyle(color.dark, 1);
      g.fillRoundedRect(2, 9, 6, 18, 2);
      g.fillRoundedRect(s - 8, 9, 6, 18, 2);
      g.fillStyle(color.light, 1);
      g.fillRect(3, 11, 4, 2);
      g.fillRect(s - 7, 11, 4, 2);

      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(6, 3, 24, 30, 9);
      g.fillStyle(color.fill, 1);
      g.fillRoundedRect(8, 5, 20, 26, 8);
      g.fillStyle(color.light, 1);
      g.fillRoundedRect(10, 6, 16, 3, 2);

      g.fillStyle(P.visor, 1);
      g.fillRoundedRect(16, 11, 14, 10, 4);
      g.fillStyle(P.visorGlass, 1);
      g.fillRoundedRect(18, 13, 10, 5, 2);
      g.fillStyle(P.visorShine, 0.85);
      g.fillRect(19, 13, 4, 2);

      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(26, 16, 10, 6, 2);
      g.fillStyle(color.fill, 1);
      g.fillRect(27, 17, 8, 4);
      g.fillStyle(color.light, 1);
      g.fillRect(27, 17, 8, 1);
    });
    return key;
  }

  function makeBulletTexture(scene, colorIndex) {
    var color = P.tanks[colorIndex];
    var key = "bullet-" + color.id;
    var s = C.BULLET_SIZE;
    ensureTexture(scene, key, s, s, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(0, 0, s, s, 3);
      g.fillStyle(color.fill, 1);
      g.fillRoundedRect(2, 2, s - 4, s - 4, 2);
      g.fillStyle(color.light, 1);
      g.fillRect(3, 3, s - 6, 2);
    });
    return key;
  }

  function makeWorldTextures(scene) {
    var t = C.TILE;
    ensureTexture(scene, "tile-floor", t, t, function (g) {
      g.fillStyle(P.floor, 1);
      g.fillRect(0, 0, t, t);
      g.fillStyle(P.floorAlt, 1);
      g.fillRect(0, 0, t, 2);
      g.fillStyle(P.floorLight, 0.35);
      g.fillRect(2, 2, 6, 2);
    });
    ensureTexture(scene, "tile-wall", t, t, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRect(0, 0, t, t);
      g.fillStyle(P.wall, 1);
      g.fillRect(1, 1, t - 2, t - 2);
      g.fillStyle(P.wallMid, 1);
      g.fillRect(3, 3, t - 6, t - 6);
      g.fillStyle(P.wallLight, 1);
      g.fillRect(3, 3, t - 6, 3);
    });
    ensureTexture(scene, "tile-cover", t, t, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(2, 2, t - 4, t - 4, 5);
      g.fillStyle(P.cover, 1);
      g.fillRoundedRect(4, 4, t - 8, t - 8, 4);
      g.fillStyle(P.coverMid, 1);
      g.fillRoundedRect(6, 6, t - 12, t - 12, 3);
      g.fillStyle(P.coverLight, 1);
      g.fillRect(7, 7, t - 14, 3);
    });
    ensureTexture(scene, "pickup-ammo", 40, 40, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(0, 0, 40, 40, 8);
      g.fillStyle(P.ammoDark, 1);
      g.fillRoundedRect(2, 2, 36, 36, 7);
      g.fillStyle(P.ammo, 1);
      g.fillRoundedRect(4, 4, 32, 32, 6);
      g.fillStyle(P.ammoLight, 1);
      g.fillRect(6, 6, 28, 4);

      // Small cube bullet mark on the left.
      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(7, 16, 12, 12, 2);
      g.fillStyle(0xfff6d0, 1);
      g.fillRoundedRect(9, 18, 8, 8, 2);
      g.fillStyle(P.ammoLight, 1);
      g.fillRect(10, 19, 6, 2);

      // Readable +5 mark.
      g.fillStyle(P.ink, 1);
      g.fillRect(22, 18, 12, 3);
      g.fillRect(26, 14, 3, 11);
      g.fillRect(22, 28, 12, 3);
      g.fillRect(22, 28, 3, 6);
      g.fillRect(22, 32, 12, 3);
      g.fillRect(31, 32, 3, 5);
      g.fillRect(22, 35, 12, 3);
    });
    ensureTexture(scene, "shield-ring", 44, 44, function (g) {
      g.lineStyle(3, P.shield, 0.95);
      g.strokeCircle(22, 22, 18);
      g.lineStyle(2, P.visorShine, 0.55);
      g.strokeCircle(22, 22, 15);
    });
  }

  function makeAll(scene) {
    makeWorldTextures(scene);
    var i;
    for (i = 0; i < P.tanks.length; i += 1) {
      makeTankTexture(scene, i);
      makeBulletTexture(scene, i);
    }
  }

  TC.textures = {
    ensureTexture: ensureTexture,
    makeAll: makeAll,
    tankKey: function (colorIndex) {
      return "tank-" + P.tanks[colorIndex].id;
    },
    bulletKey: function (colorIndex) {
      return "bullet-" + P.tanks[colorIndex].id;
    }
  };
})();
