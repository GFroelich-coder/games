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

  // Texture faces +X, which is Phaser rotation 0. Treads run along that same
  // axis on the top and bottom, so they stay on the tank's left and right
  // after the sprite is rotated to the movement heading.
  var TANK_TEX_W = 52;
  var TANK_TEX_H = 40;
  var BARREL_REACH = 24;

  function drawTreads(g, x, y, w, shift) {
    g.fillStyle(P.ink, 1);
    g.fillRoundedRect(x, y, w, 8, 2);
    g.fillStyle(0x2a3140, 1);
    g.fillRect(x + 2, y + 2, w - 4, 4);
    var link;
    for (link = 0; link < 7; link += 1) {
      var lx = x + 3 + ((link * 5 + shift) % (w - 6));
      g.fillStyle(0x8a93a6, 1);
      g.fillRect(lx, y + 2, 2, 4);
    }
  }

  function drawTankBody(g, color, shift) {
    drawTreads(g, 3, 1, 34, shift);
    drawTreads(g, 3, 31, 34, shift);

    g.fillStyle(P.ink, 1);
    g.fillRect(6, 8, 30, 24);
    g.fillStyle(color.dark, 1);
    g.fillRect(8, 10, 26, 20);
    g.fillStyle(color.fill, 1);
    g.fillRect(9, 11, 24, 18);
    g.fillStyle(color.dark, 1);
    g.fillRect(13, 14, 16, 12);
    g.fillStyle(color.light, 1);
    g.fillRect(9, 11, 24, 3);
    g.fillRect(9, 11, 3, 18);

    g.fillStyle(P.ink, 1);
    g.fillCircle(22, 20, 9);
    g.fillStyle(color.dark, 1);
    g.fillCircle(22, 20, 7);
    g.fillStyle(color.fill, 1);
    g.fillCircle(22, 20, 6);
    g.fillStyle(color.light, 1);
    g.fillCircle(20, 18, 2);

    g.fillStyle(P.ink, 1);
    g.fillRect(28, 17, 20, 6);
    g.fillStyle(color.dark, 1);
    g.fillRect(29, 18, 18, 4);
    g.fillStyle(color.light, 1);
    g.fillRect(29, 18, 18, 1);
    g.fillStyle(P.ink, 1);
    g.fillRect(47, 16, 4, 8);
  }

  function makeTankTexture(scene, colorIndex) {
    var color = P.tanks[colorIndex];
    var key = "tank-" + color.id;
    ensureTexture(scene, key, TANK_TEX_W, TANK_TEX_H, function (g) {
      drawTankBody(g, color, 0);
    });
    ensureTexture(scene, key + "-roll", TANK_TEX_W, TANK_TEX_H, function (g) {
      drawTankBody(g, color, 2);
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

  function makeMapTiles(scene, mapId) {
    var t = C.TILE;
    var id = (TC.maps && TC.maps.resolve(mapId)) || "classic";
    var theme = (TC.maps && TC.maps.theme(id)) || P;
    ensureTexture(scene, "tile-floor-" + id, t, t, function (g) {
      g.fillStyle(theme.floor, 1);
      g.fillRect(0, 0, t, t);
      g.fillStyle(theme.floorAlt, 1);
      g.fillRect(0, 0, t, 2);
      g.fillStyle(theme.floorLight, 0.35);
      g.fillRect(2, 2, 6, 2);
      if (id === "jungle") {
        g.fillStyle(theme.coverLight, 0.45);
        g.fillRect(18, 10, 8, 2);
        g.fillRect(8, 20, 2, 8);
      }
      if (id === "candy") {
        g.fillStyle(theme.accent, 0.28);
        g.fillCircle(10, 22, 3);
        g.fillCircle(22, 12, 2);
      }
      if (id === "snow") {
        g.fillStyle(0xffffff, 0.35);
        g.fillRect(4, 18, 5, 2);
        g.fillRect(20, 8, 4, 2);
      }
    });
    ensureTexture(scene, "tile-wall-" + id, t, t, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRect(0, 0, t, t);
      g.fillStyle(theme.wall, 1);
      g.fillRect(1, 1, t - 2, t - 2);
      g.fillStyle(theme.wallMid, 1);
      g.fillRect(3, 3, t - 6, t - 6);
      g.fillStyle(theme.wallLight, 1);
      g.fillRect(3, 3, t - 6, 3);
      if (id === "space") {
        g.fillStyle(theme.accent, 0.9);
        g.fillRect(6, 14, t - 12, 3);
      }
      if (id === "jungle") {
        g.fillStyle(theme.coverLight, 0.7);
        g.fillRect(4, 8, 3, 16);
        g.fillRect(24, 6, 3, 18);
      }
      if (id === "snow") {
        g.fillStyle(0xffffff, 0.85);
        g.fillRect(2, 2, t - 4, 5);
      }
    });
    ensureTexture(scene, "tile-cover-" + id, t, t, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(2, 2, t - 4, t - 4, id === "candy" ? 10 : 5);
      g.fillStyle(theme.cover, 1);
      g.fillRoundedRect(4, 4, t - 8, t - 8, id === "candy" ? 8 : 4);
      g.fillStyle(theme.coverMid, 1);
      g.fillRoundedRect(6, 6, t - 12, t - 12, 3);
      g.fillStyle(theme.coverLight, 1);
      g.fillRect(7, 7, t - 14, 3);
      if (id === "candy") {
        g.fillStyle(0xffffff, 0.55);
        g.fillCircle(12, 12, 3);
      }
      if (id === "jungle") {
        g.fillStyle(theme.coverLight, 0.8);
        g.fillRect(8, 8, 3, 14);
      }
    });
    ensureTexture(scene, "tile-floor", t, t, function (g) {
      g.fillStyle(P.floor, 1);
      g.fillRect(0, 0, t, t);
    });
    ensureTexture(scene, "tile-wall", t, t, function (g) {
      g.fillStyle(P.wall, 1);
      g.fillRect(0, 0, t, t);
    });
    ensureTexture(scene, "tile-cover", t, t, function (g) {
      g.fillStyle(P.cover, 1);
      g.fillRect(0, 0, t, t);
    });
  }

  function makeWorldTextures(scene) {
    var ids = (TC.maps && TC.maps.IDS) || ["classic"];
    var i;
    for (i = 0; i < ids.length; i += 1) {
      makeMapTiles(scene, ids[i]);
    }
    ensureTexture(scene, "pickup-ammo", 40, 40, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillRoundedRect(2, 2, 36, 36, 6);
      g.fillStyle(0x167878, 1);
      g.fillRoundedRect(4, 4, 32, 32, 5);
      g.fillStyle(0x2ec4c4, 1);
      g.fillRoundedRect(6, 6, 28, 28, 4);
      g.fillStyle(0x9af0f0, 1);
      g.fillRect(8, 8, 24, 3);

      // Stacked cube bullets, not a question mark.
      g.fillStyle(P.ink, 1);
      g.fillRect(10, 22, 10, 10);
      g.fillRect(20, 22, 10, 10);
      g.fillRect(15, 12, 10, 10);
      g.fillStyle(0xf4f6fb, 1);
      g.fillRect(12, 24, 6, 6);
      g.fillRect(22, 24, 6, 6);
      g.fillRect(17, 14, 6, 6);
    });
    ensureTexture(scene, "pickup-mystery", 40, 40, function (g) {
      g.fillStyle(P.ink, 1);
      g.fillCircle(20, 20, 18);
      g.fillStyle(0x5c2ea8, 1);
      g.fillCircle(20, 20, 16);
      g.fillStyle(0x9b62ff, 1);
      g.fillCircle(20, 20, 13);
      g.fillStyle(0xf4f6fb, 1);
      g.fillRect(14, 9, 12, 4);
      g.fillRect(22, 9, 4, 10);
      g.fillRect(14, 16, 12, 4);
      g.fillRect(18, 20, 4, 6);
      g.fillRect(18, 28, 5, 5);
    });
    ensureTexture(scene, "trap-mine", 22, 22, function (g) {
      g.fillStyle(0x2a3140, 0.9);
      g.fillCircle(11, 11, 9);
      g.lineStyle(2, 0x8a93a6, 0.8);
      g.strokeCircle(11, 11, 7);
    });
    ensureTexture(scene, "owner-pip", 10, 10, function (g) {
      g.fillStyle(0xffffff, 1);
      g.fillCircle(5, 5, 4);
    });
    function iconBadge(key, fill, draw) {
      ensureTexture(scene, key, 28, 28, function (g) {
        g.fillStyle(P.ink, 1);
        g.fillRoundedRect(0, 0, 28, 28, 6);
        g.fillStyle(fill, 1);
        g.fillRoundedRect(2, 2, 24, 24, 5);
        draw(g);
      });
    }
    iconBadge("icon-shield", 0x8be9ff, function (g) {
      g.lineStyle(3, 0x141820, 1);
      g.strokeCircle(14, 14, 7);
    });
    iconBadge("icon-speed", 0xf0c93a, function (g) {
      g.fillStyle(0x141820, 1);
      g.fillTriangle(8, 20, 14, 7, 20, 20);
    });
    iconBadge("icon-invis", 0xc9cfdb, function (g) {
      g.fillStyle(0x141820, 0.45);
      g.fillCircle(14, 14, 7);
    });
    iconBadge("icon-repair", 0x2fbf6a, function (g) {
      g.fillStyle(0x141820, 1);
      g.fillRect(12, 7, 4, 14);
      g.fillRect(7, 12, 14, 4);
    });
    iconBadge("icon-special", 0xf08a24, function (g) {
      g.fillStyle(0x141820, 1);
      g.fillRect(8, 8, 12, 12);
    });
    iconBadge("icon-mine", 0x6a5340, function (g) {
      g.fillStyle(0x141820, 1);
      g.fillCircle(14, 14, 6);
    });
    iconBadge("icon-decoy", 0xf0c93a, function (g) {
      g.fillStyle(0x141820, 1);
      g.fillRect(12, 8, 5, 8);
      g.fillRect(12, 18, 4, 4);
    });
    ensureTexture(scene, "shield-ring", 56, 56, function (g) {
      g.lineStyle(3, P.shield, 0.95);
      g.strokeCircle(28, 28, 24);
      g.lineStyle(2, P.visorShine, 0.7);
      g.strokeCircle(28, 28, 20);
    });
  }

  function makeSpawnTexture(scene, colorIndex) {
    var color = P.tanks[colorIndex];
    var key = "spawn-" + color.id;
    ensureTexture(scene, key, 56, 56, function (g) {
      g.fillStyle(P.ink, 0.9);
      g.fillCircle(28, 28, 26);
      g.fillStyle(color.fill, 0.38);
      g.fillCircle(28, 28, 23);
      g.lineStyle(3, color.light, 0.95);
      g.strokeCircle(28, 28, 20);
    });
    return key;
  }

  function makeAll(scene) {
    makeWorldTextures(scene);
    var i;
    for (i = 0; i < P.tanks.length; i += 1) {
      makeTankTexture(scene, i);
      makeBulletTexture(scene, i);
      makeSpawnTexture(scene, i);
    }
  }

  function hexColor(n) {
    return "#" + (n >>> 0).toString(16).padStart(6, "0");
  }

  function drawTankCanvas(ctx, colorIndex, x, y, angle, scale) {
    var color = P.tanks[colorIndex] || P.tanks[0];
    var s = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.scale(s, s);
    ctx.translate(-TANK_TEX_W / 2, -TANK_TEX_H / 2);

    function tread(tx, ty) {
      ctx.fillStyle = hexColor(P.ink);
      ctx.fillRect(tx, ty, 34, 8);
      ctx.fillStyle = "#2a3140";
      ctx.fillRect(tx + 2, ty + 2, 30, 4);
      var link;
      for (link = 0; link < 7; link += 1) {
        ctx.fillStyle = "#8a93a6";
        ctx.fillRect(tx + 3 + link * 5, ty + 2, 2, 4);
      }
    }
    tread(3, 1);
    tread(3, 31);

    ctx.fillStyle = hexColor(P.ink);
    ctx.fillRect(6, 8, 30, 24);
    ctx.fillStyle = hexColor(color.dark);
    ctx.fillRect(8, 10, 26, 20);
    ctx.fillStyle = hexColor(color.fill);
    ctx.fillRect(9, 11, 24, 18);
    ctx.fillStyle = hexColor(color.dark);
    ctx.fillRect(13, 14, 16, 12);
    ctx.fillStyle = hexColor(color.light);
    ctx.fillRect(9, 11, 24, 3);
    ctx.fillRect(9, 11, 3, 18);

    ctx.fillStyle = hexColor(P.ink);
    ctx.beginPath();
    ctx.arc(22, 20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexColor(color.dark);
    ctx.beginPath();
    ctx.arc(22, 20, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexColor(color.fill);
    ctx.beginPath();
    ctx.arc(22, 20, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexColor(color.light);
    ctx.beginPath();
    ctx.arc(20, 18, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hexColor(P.ink);
    ctx.fillRect(28, 17, 20, 6);
    ctx.fillStyle = hexColor(color.dark);
    ctx.fillRect(29, 18, 18, 4);
    ctx.fillStyle = hexColor(color.light);
    ctx.fillRect(29, 18, 18, 1);
    ctx.fillStyle = hexColor(P.ink);
    ctx.fillRect(47, 16, 4, 8);
    ctx.restore();
  }

  TC.textures = {
    ensureTexture: ensureTexture,
    makeAll: makeAll,
    makeMapTiles: makeMapTiles,
    drawTankCanvas: drawTankCanvas,
    tankKey: function (colorIndex, rolling) {
      var key = "tank-" + P.tanks[colorIndex].id;
      return rolling ? key + "-roll" : key;
    },
    spawnKey: function (colorIndex) {
      return "spawn-" + P.tanks[colorIndex].id;
    },
    tankArt: {
      width: TANK_TEX_W,
      height: TANK_TEX_H,
      barrelReach: BARREL_REACH,
      treadAxis: { x: 1, y: 0 }
    },
    bulletKey: function (colorIndex) {
      return "bullet-" + P.tanks[colorIndex].id;
    }
  };
})();
