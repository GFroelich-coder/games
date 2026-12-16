// Procedural Phaser textures. ensureTexture skips a key the scene already has.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config) {
    throw new Error("Load config.js before textures.js.");
  }
  var C = VX.config;

  function ensureTexture(scene, key, w, h, drawFn) {
    if (scene.textures.exists(key)) {
      return;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    drawFn(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  function paintCabinet(g, topPad, w, h, open) {
    const y0 = topPad;
    g.fillStyle(0x3c4658, 1);
    g.fillRect(0, y0, w, h);
    g.fillStyle(0x6e788c, 1);
    g.fillRect(2, y0 + 2, w - 4, h - 6);
    g.fillStyle(0xd5deea, 1);
    g.fillRect(2, y0 + 2, w - 4, 4);
    const drawerTop = y0 + 10;
    const dh = 12;
    for (let i = 0; i < 3; i += 1) {
      const y = drawerTop + i * (dh + 2);
      const pull = open && i === 0 ? -8 : 0;
      if (open && i === 0) {
        g.fillStyle(0x1c2230, 1);
        g.fillRect(6, y, w - 12, dh);
      }
      g.fillStyle(i === 1 ? 0x8d98ab : 0x9aa6b8, 1);
      g.fillRect(5, y + pull, w - 10, dh);
      g.fillStyle(0x2c3548, 1);
      g.fillRect(5, y + pull, w - 10, 1);
      g.fillStyle(0x8be9ff, 1);
      g.fillRect(w / 2 - 5, y + pull + 5, 10, 3);
    }
    if (open) {
      g.fillStyle(0xf4f6fb, 1);
      g.fillRect(10, 1, 16, 16);
      g.fillStyle(0x8be9ff, 1);
      g.fillRect(12, 5, 10, 2);
      g.fillRect(12, 9, 7, 2);
    }
    g.fillStyle(0x1c2230, 1);
    g.fillRect(4, y0 + h - 4, 6, 4);
    g.fillRect(w - 10, y0 + h - 4, 6, 4);
  }

  function makeGunIcon(scene) {
    ensureTexture(scene, "gun-icon", 24, 18, function (g) {
      g.fillStyle(0xd5deea, 1);
      g.fillRect(1, 5, 20, 6);
      g.fillRect(5, 10, 5, 7);
      g.fillStyle(0x141820, 1);
      g.fillRect(15, 7, 4, 2);
      g.fillStyle(0x8be9ff, 1);
      g.fillRect(3, 7, 3, 2);
    });
  }

  function makeRookieTexture(scene) {
    const s = C.ROOKIE_SIZE;
    ensureTexture(scene, "rookie", s, s, function (g) {
      g.fillStyle(0x9aa3b5, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x5c6778, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.fillStyle(0x2c3340, 1);
      g.fillRect(3, 3, s - 6, 8);
      g.fillStyle(0x8be9ff, 1);
      g.fillRect(8, s - 8, s - 16, 3);
    });
  }

  function makeGearRookieTexture(scene) {
    const s = C.ROOKIE_SIZE;
    ensureTexture(scene, "gear-rookie", s, s, function (g) {
      g.fillStyle(0x6a7380, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x3e4650, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.fillStyle(0xf0c14a, 1);
      g.fillCircle(s / 2, s / 2 + 2, 8);
      g.fillStyle(0x2a2418, 1);
      g.fillCircle(s / 2, s / 2 + 2, 3);
      g.fillStyle(0xf0c14a, 1);
      g.fillRect(s / 2 - 2, 6, 4, 6);
      g.fillRect(s / 2 - 2, s - 12, 4, 6);
    });
  }

  function makePowerRookieTexture(scene) {
    const s = C.ROOKIE_SIZE;
    ensureTexture(scene, "power-rookie", s, s, function (g) {
      g.fillStyle(0x1a3c4a, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x12303c, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.fillStyle(0xf5e27a, 1);
      g.fillTriangle(s / 2, 6, s / 2 - 7, s / 2 + 1, s / 2 + 2, s / 2 - 1);
      g.fillTriangle(s / 2, s - 6, s / 2 + 7, s / 2 - 1, s / 2 - 2, s / 2 + 1);
      g.fillStyle(0xf7f8fb, 1);
      g.fillRect(s - 10, s / 2 - 3, 8, 6);
      g.fillStyle(0x8be9ff, 1);
      g.fillRect(4, s - 7, s - 14, 3);
    });
  }

  // Same body colors as the Power Rookie. A tall jagged bolt down the middle,
  // and two upward triangles in the bottom corners only.
  function makePowerJuniorTexture(scene) {
    const s = C.ROOKIE_SIZE;
    ensureTexture(scene, "power-junior", s, s, function (g) {
      g.fillStyle(0x1a3c4a, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x12303c, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.fillStyle(0xfff200, 1);
      const mid = s / 2;
      g.fillRect(mid - 1, 4, 3, s - 8);
      let y = 4;
      let side = -1;
      while (y < s - 6) {
        const y2 = Math.min(s - 5, y + 5);
        g.fillTriangle(mid + side * 7, y, mid, y2, mid - side * 2, y + 1);
        y = y2;
        side = -side;
      }
      g.fillTriangle(1, s - 1, 12, s - 1, 6, s - 14);
      g.fillTriangle(s - 1, s - 1, s - 12, s - 1, s - 6, s - 14);
    });
  }

  function makeCloneTexture(scene) {
    const s = C.ROOKIE_SIZE;
    ensureTexture(scene, "mutant-clone", s, s, function (g) {
      g.fillStyle(0x14683a, 1);
      g.fillRect(2, 4, s - 4, s - 6);
      g.fillStyle(0x3dff78, 1);
      g.fillRect(6, 8, s - 12, s - 14);
      g.fillStyle(0xc8ff6a, 1);
      g.fillCircle(s / 2, s / 2, 4);
      g.fillStyle(0x0e3d24, 1);
      g.fillRect(8, s - 10, s - 16, 3);
    });
  }

  function makeOozeIcon(scene) {
    ensureTexture(scene, "ooze-icon", 28, 18, function (g) {
      g.fillStyle(0x1a3c28, 1);
      g.fillRoundedRect(1, 6, 12, 10, 3);
      g.fillRoundedRect(15, 6, 12, 10, 3);
      g.fillStyle(0x3dff78, 1);
      g.fillCircle(7, 8, 4);
      g.fillCircle(21, 8, 4);
      g.fillCircle(7, 14, 3);
      g.fillCircle(21, 14, 3);
    });
  }

  function makeWaveIcon(scene) {
    ensureTexture(scene, "wave-icon", 28, 16, function (g) {
      g.fillStyle(0x14301c, 1);
      g.fillRoundedRect(1, 4, 16, 8, 2);
      g.fillStyle(0x7dff6a, 1);
      g.fillTriangle(14, 2, 14, 14, 26, 8);
      g.fillStyle(0xe8ffb0, 1);
      g.fillRect(4, 7, 8, 2);
    });
  }

  function makeRhomboTexture(scene) {
    const s = 42;
    ensureTexture(scene, "rhombo", s, s, function (g) {
      g.fillStyle(0x4a2070, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xb06cff, 1);
      g.fillRect(4, 4, s - 8, s - 8);
      g.fillStyle(0xf0d8ff, 1);
      g.fillRect(4, 4, s - 8, 6);
      g.fillStyle(0x3a1860, 1);
      g.fillRect(6, s - 12, s - 12, 4);
    });
  }

  function makeDrillTexture(scene) {
    ensureTexture(scene, "mega-drill", 28, 36, function (g) {
      g.fillStyle(0xd7dde6, 1);
      g.fillRect(6, 16, 16, 16);
      g.fillStyle(0xf0c14a, 1);
      g.fillTriangle(14, 2, 4, 20, 24, 20);
      g.fillStyle(0x8d97a8, 1);
      g.fillRect(8, 22, 12, 3);
      g.fillRect(8, 28, 12, 3);
    });
  }

  function makePlasmaTexture(scene) {
    ensureTexture(scene, "plasma-icon", 24, 18, function (g) {
      g.fillStyle(0xf5e27a, 1);
      g.fillRoundedRect(1, 6, 20, 7, 2);
      g.fillRect(6, 12, 5, 6);
      g.fillStyle(0xfff6c2, 1);
      g.fillRect(14, 8, 8, 3);
      g.fillStyle(0x49e0c2, 1);
      g.fillRect(3, 8, 4, 3);
    });
  }

  function makeJuniorTexture(scene) {
    const s = C.ROOKIE_SIZE;
    ensureTexture(scene, "junior", s, s, function (g) {
      g.fillStyle(0x3d7ea3, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x16384a, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.fillStyle(0xb7ecff, 1);
      g.fillRect(6, 8, s - 12, 4);
      g.fillTriangle(8, s - 8, s / 2, s - 16, s - 8, s - 8);
    });
  }

  function makeRatchetTexture(scene) {
    ensureTexture(scene, "ratchet", 34, 28, function (g) {
      g.fillStyle(0xd7dde6, 1);
      g.fillRoundedRect(2, 10, 28, 8, 2);
      g.fillStyle(0xf0c14a, 1);
      g.fillCircle(8, 14, 7);
      g.fillStyle(0x1c2230, 1);
      g.fillCircle(8, 14, 3);
      g.fillStyle(0xf0c14a, 1);
      g.fillRect(24, 8, 8, 12);
    });
  }

  function makeEdgeTexture(scene) {
    const s = C.EDGE_SIZE;
    ensureTexture(scene, "edge", s, s, function (g) {
      g.fillStyle(0x8a6a12, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xf5d90a, 1);
      g.fillRect(4, 4, s - 8, s - 8);
      g.fillStyle(0xfff3a0, 1);
      g.fillRect(4, 4, s - 8, 6);
      g.fillStyle(0x6a5010, 1);
      g.fillRect(6, s - 12, s - 12, 4);
    });
  }

  function makeBlocksterTexture(scene) {
    const s = C.BLOCKSTER_SIZE;
    ensureTexture(scene, "blockster", s, s, function (g) {
      g.fillStyle(0x7a1418, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xe23b3b, 1);
      g.fillRect(4, 4, s - 8, s - 8);
      g.fillStyle(0xff8d86, 1);
      g.fillRect(4, 4, s - 8, 7);
      g.fillStyle(0x6e1212, 1);
      g.fillRect(4, s - 14, s - 8, 8);
      g.fillStyle(0xffd0c9, 1);
      g.fillRect(8, s - 12, s - 16, 3);
    });
  }

  function makeProfessorTexture(scene) {
    ensureTexture(scene, "professor", 26, 26, function (g) {
      g.fillStyle(0xd8d0c4, 1);
      g.fillRect(2, 12, 22, 14);
      g.fillStyle(0x8d97a8, 1);
      g.fillRect(6, 2, 14, 14);
      g.fillStyle(0x16343a, 1);
      g.fillRect(7, 7, 12, 4);
      g.fillStyle(0x37d6c5, 1);
      g.fillRect(8, 8, 4, 2);
      g.fillRect(14, 8, 4, 2);
    });
  }

  function makeShapeKitten(scene) {
    ensureTexture(scene, "kitten-sit", 44, 48, function (g) {
      g.fillStyle(0xf4f6fb, 1);
      g.fillRoundedRect(8, 22, 28, 22, 8);
      g.fillCircle(14, 40, 5);
      g.fillCircle(30, 40, 5);
      g.fillStyle(0x1c2230, 1);
      g.fillCircle(22, 16, 12);
      g.fillTriangle(10, 10, 16, 2, 18, 14);
      g.fillTriangle(26, 14, 28, 2, 34, 10);
      g.fillStyle(0xf2b6c6, 1);
      g.fillTriangle(12, 10, 16, 5, 17, 12);
      g.fillTriangle(27, 12, 28, 5, 32, 10);
      g.fillStyle(0x37d67a, 1);
      g.fillCircle(18, 16, 2);
      g.fillCircle(26, 16, 2);
      g.fillStyle(0xf4a6b8, 1);
      g.fillCircle(22, 20, 1.5);
    });
  }

  function makeGearTexture(scene) {
    ensureTexture(scene, "gear", 48, 48, function (g) {
      g.fillStyle(0xf0c14a, 1);
      g.fillCircle(24, 24, 14);
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8;
        const cx = 24 + Math.cos(a) * 16;
        const cy = 24 + Math.sin(a) * 16;
        g.fillRect(cx - 4, cy - 4, 8, 8);
      }
      g.fillStyle(0x2a2418, 1);
      g.fillCircle(24, 24, 5);
    });
  }

  function textureFor(scene, color) {
    const key = "solid-" + color.toString(16);
    ensureTexture(scene, key, 8, 8, function (g) {
      g.fillStyle(color, 1);
      g.fillRect(0, 0, 8, 8);
    });
    return key;
  }

  function arrowTexture(scene, dir) {
    const key = dir < 0 ? "arrow-left" : "arrow-right";
    ensureTexture(scene, key, 44, 48, function (g) {
      g.fillStyle(0xf4f6fb, 1);
      if (dir < 0) {
        g.fillTriangle(36, 6, 36, 42, 8, 24);
      } else {
        g.fillTriangle(8, 6, 8, 42, 36, 24);
      }
    });
    return key;
  }

  function makeCabinetTextures(scene) {
    if (scene.textures.exists("cabinet")) {
      return;
    }
    const w = C.CABINET_W;
    const h = C.CABINET_H;
    ensureTexture(scene, "cabinet", w, h, function (g) {
      paintCabinet(g, 0, w, h, false);
    });
    ensureTexture(scene, "cabinet-open", w, h + 14, function (g) {
      paintCabinet(g, 14, w, h, true);
    });
  }

  function makeQuadraTexture(scene) {
    const s = C.QUADRA_SIZE;
    ensureTexture(scene, "quadra", s, s, function (g) {
      g.fillStyle(0x14683a, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x3cba6a, 1);
      g.fillRect(4, 4, s - 8, s - 8);
      g.fillStyle(0xc8f8dc, 1);
      g.fillRect(4, 4, s - 8, 6);
      g.fillStyle(0x0e3d24, 1);
      g.fillRect(6, s - 12, s - 12, 4);
    });
  }

  function makeRhombusGun(scene) {
    ensureTexture(scene, "rhombus-gun", 32, 14, function (g) {
      g.fillStyle(0x1a1e28, 1);
      g.fillRoundedRect(1, 3, 22, 8, 2);
      g.fillStyle(0x0a0c12, 1);
      g.fillRect(16, 5, 14, 4);
      g.fillStyle(0x3a4250, 1);
      g.fillRect(4, 5, 8, 4);
      g.fillStyle(0xe23b3b, 1);
      g.fillRect(8, 6, 3, 2);
    });
  }

  function makeRhombusBolt(scene) {
    ensureTexture(scene, "rhombus-bolt", C.RHOMBUS_W, C.RHOMBUS_H, function (g) {
      const w = C.RHOMBUS_W;
      const h = C.RHOMBUS_H;
      g.fillStyle(0x101218, 1);
      g.fillTriangle(0, h / 2, w / 2, 0, w, h / 2);
      g.fillTriangle(0, h / 2, w / 2, h, w, h / 2);
      g.lineStyle(1, 0x2a3140, 1);
      g.strokeTriangle(0, h / 2, w / 2, 0, w, h / 2);
      g.strokeTriangle(0, h / 2, w / 2, h, w, h / 2);
    });
  }

  // Floor 6 mini-bosses. Drawn at about 1.8x a normal enemy so the
  // outline reads on the night roof. Henry's shapes:
  // ADVANCED is an outlined square with a big triangle and an inner edge.
  // ADVANCED GEAR is a square, corner triangles, and a separate spinning gear.
  // ADVANCED POWER is a square, two mirrored bolts, and a center triangle.
  function advancedSize() {
    return Math.round(C.ROOKIE_SIZE * 1.8);
  }

  function makeAdvancedTexture(scene) {
    const s = advancedSize();
    ensureTexture(scene, "advanced", s, s, function (g) {
      g.fillStyle(0x1a2433, 1);
      g.fillRect(1, 1, s - 2, s - 2);
      g.lineStyle(3, 0xd7e6ff, 1);
      g.strokeRect(2, 2, s - 4, s - 4);
      g.lineStyle(3, 0x8be9ff, 1);
      g.strokeTriangle(s / 2, 8, 8, s - 8, s - 8, s - 8);
      g.lineStyle(2, 0xf4f6fb, 1);
      g.strokeTriangle(s / 2, 18, 16, s - 16, s - 16, s - 16);
    });
  }

  function makeAdvancedGearTexture(scene) {
    const s = advancedSize();
    ensureTexture(scene, "advanced-gear", s, s, function (g) {
      g.fillStyle(0x2a2418, 1);
      g.fillRect(1, 1, s - 2, s - 2);
      g.lineStyle(3, 0xf0c14a, 1);
      g.strokeRect(2, 2, s - 4, s - 4);
      g.fillStyle(0xf0c14a, 1);
      g.fillTriangle(5, 5, 16, 5, 5, 16);
      g.fillTriangle(s - 5, 5, s - 16, 5, s - 5, 16);
      g.fillTriangle(5, s - 5, 16, s - 5, 5, s - 16);
      g.fillTriangle(s - 5, s - 5, s - 16, s - 5, s - 5, s - 16);
    });
    ensureTexture(scene, "advanced-gear-spin", 40, 40, function (g) {
      g.fillStyle(0xf0c14a, 1);
      g.fillCircle(20, 20, 8);
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8;
        const x = 20 + Math.cos(a) * 8;
        const y = 20 + Math.sin(a) * 8;
        const ox = 20 + Math.cos(a) * 18;
        const oy = 20 + Math.sin(a) * 18;
        g.fillTriangle(x, y, ox + Math.cos(a + 1.2) * 4, oy + Math.sin(a + 1.2) * 4, ox + Math.cos(a - 1.2) * 4, oy + Math.sin(a - 1.2) * 4);
      }
      g.fillStyle(0xfff6c8, 1);
      g.fillTriangle(20, 12, 15, 24, 25, 24);
      g.fillStyle(0x2a2418, 1);
      g.fillCircle(20, 20, 3);
    });
  }

  function makeAdvancedPowerTexture(scene) {
    const s = advancedSize();
    ensureTexture(scene, "advanced-power", s, s, function (g) {
      g.fillStyle(0x102028, 1);
      g.fillRect(1, 1, s - 2, s - 2);
      g.lineStyle(3, 0xf5e27a, 1);
      g.strokeRect(2, 2, s - 4, s - 4);
      g.lineStyle(3, 0xfff3a0, 1);
      function bolt(x, dir) {
        g.beginPath();
        g.moveTo(x, 10);
        g.lineTo(x + dir * 10, s * 0.32);
        g.lineTo(x, s * 0.48);
        g.lineTo(x + dir * 10, s * 0.68);
        g.lineTo(x, s - 10);
        g.strokePath();
      }
      bolt(16, 1);
      bolt(s - 16, -1);
      g.fillStyle(0xf7f8fb, 1);
      g.fillTriangle(s / 2, s / 2 - 8, s / 2 - 7, s / 2 + 7, s / 2 + 7, s / 2 + 7);
    });
  }

  function makeRainCube(scene) {
    ensureTexture(scene, "rain-cube", 16, 16, function (g) {
      g.fillStyle(0x8d97a8, 1);
      g.fillRect(1, 1, 14, 14);
      g.fillStyle(0xd5deea, 1);
      g.fillRect(3, 3, 10, 4);
      g.lineStyle(1, 0x3aa0ff, 1);
      g.strokeRect(1, 1, 14, 14);
    });
  }

  function makePlayerTexture(scene) {
    if (scene.textures.exists("vertixe")) {
      return;
    }
    const size = C.PLAYER_SIZE;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf4f6fb, 1);
    g.fillRect(0, 0, size, size);
    g.generateTexture("vertixe", size, size);
    g.destroy();
  }

  VX.textures = {
    ensureTexture: ensureTexture,
    textureFor: textureFor,
    arrowTexture: arrowTexture,
    makeGunIcon: makeGunIcon,
    makeRookieTexture: makeRookieTexture,
    makeGearRookieTexture: makeGearRookieTexture,
    makePowerRookieTexture: makePowerRookieTexture,
    makePowerJuniorTexture: makePowerJuniorTexture,
    makeCloneTexture: makeCloneTexture,
    makeOozeIcon: makeOozeIcon,
    makeWaveIcon: makeWaveIcon,
    makeRhomboTexture: makeRhomboTexture,
    makeDrillTexture: makeDrillTexture,
    makePlasmaTexture: makePlasmaTexture,
    makeJuniorTexture: makeJuniorTexture,
    makeRatchetTexture: makeRatchetTexture,
    makeEdgeTexture: makeEdgeTexture,
    makeBlocksterTexture: makeBlocksterTexture,
    makeProfessorTexture: makeProfessorTexture,
    makeCabinetTextures: makeCabinetTextures,
    makeShapeKitten: makeShapeKitten,
    makeGearTexture: makeGearTexture,
    makeQuadraTexture: makeQuadraTexture,
    makePlayerTexture: makePlayerTexture,
    makeRhombusGun: makeRhombusGun,
    makeRhombusBolt: makeRhombusBolt,
    makeRainCube: makeRainCube,
    makeAdvancedTexture: makeAdvancedTexture,
    makeAdvancedGearTexture: makeAdvancedGearTexture,
    makeAdvancedPowerTexture: makeAdvancedPowerTexture
  };
})();
