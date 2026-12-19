// Rooftop Proving Grounds. Five drills before the Floor 6 arena.
// Each zone remixes one earlier floor, then a mini-boss and a laser gate.
// Zones 1 and 2 scale up a regular enemy. Zones 3, 4, and 5 use Henry's
// ADVANCED, ADVANCED GEAR, and ADVANCED POWER.
// floor6.js appends the weapon rack, the arena checkpoint, and the boss.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config) {
    throw new Error("Load config.js before floor6-proving.js.");
  }

  var C = VX.config;
  var bridge = null;
  var built = null;
  var runtime = null;
  var ZONE = 3360;

  // HP climbs from the first drill to the last. Speed and damage sit
  // above the enemy they copy. Zones 3-5 use the drawn textures.
  var MINIS = [
    { kind: "rookie", baseKind: "rookie", name: "MEGA ROOKIE SQUARE", hp: 120, haste: 1.22, damageMul: 1.25, scale: 1.8 },
    { kind: "gear", baseKind: "gear", name: "MEGA GEAR ROOKIE", hp: 165, haste: 1.22, damageMul: 1.3, scale: 1.8 },
    { kind: "rookie", baseKind: "rookie", name: "ADVANCED", hp: 210, haste: 1.4, damageMul: 1.4, texture: "advanced" },
    { kind: "gear", baseKind: "gear", name: "ADVANCED GEAR", hp: 255, haste: 1.45, damageMul: 1.5, texture: "advanced-gear" },
    { kind: "power", baseKind: "power", name: "ADVANCED POWER", hp: 300, haste: 1.5, damageMul: 1.5, texture: "advanced-power" }
  ];

  var KINDS = [
    ["rookie", "junior", "rookie"],
    ["gear", "junior", "gear"],
    ["power", "junior", "power"],
    ["power-junior", "junior", "power-junior"],
    ["junior", "power", "gear"]
  ];

  var TITLES = [
    "ZONE 1  ·  ROOKIES",
    "ZONE 2  ·  GEARS",
    "ZONE 3  ·  POWER",
    "ZONE 4  ·  MUTATION",
    "ZONE 5  ·  CITADEL"
  ];

  function install(next) {
    bridge = next;
    if (VX.movingPlatforms) {
      VX.movingPlatforms.install(next);
    }
    if (VX.searchlight) {
      VX.searchlight.install(next);
    }
  }

  function reset() {
    runtime = null;
    if (VX.movingPlatforms) {
      VX.movingPlatforms.reset();
    }
    if (VX.searchlight) {
      VX.searchlight.reset();
    }
  }

  function shelf(x, top, w) {
    return {
      x: x,
      y: top,
      w: w,
      h: 22,
      color: 0x243044,
      lip: 0x9ecbff,
      oneWay: true
    };
  }

  function coverAt(x, kind) {
    return {
      x: x,
      y: C.GROUND_TOP - 118,
      w: 120,
      h: 32,
      kind: kind
    };
  }

  function makeLayout() {
    var G = C.GROUND_TOP;
    var solids = [];
    var rookies = [];
    var checkpoints = [];
    var spikes = [];
    var hanging = [];
    var kittens = [];
    var cabinets = [];
    var zones = [];
    var lights = [];
    var covers = [];
    var movers = [];
    var pads = [];
    var crushers = [];
    var lasers = [];
    var panels = [];
    var minibosses = [];
    var coverKinds = ["ac", "vent", "crate", "solar"];
    var i;

    for (i = 0; i < 5; i += 1) {
      var x0 = i * ZONE;
      var spec = MINIS[i];
      checkpoints.push({ x: x0 + 220, platformTop: G, zone: i + 1 });
      var enemyX = [x0 + 780, x0 + 1500, x0 + 2200];
      var e;
      for (e = 0; e < enemyX.length; e += 1) {
        rookies.push({ x: enemyX[e], platformTop: G, kind: KINDS[i][e] });
      }
      // Vertical deck starts on the ground and rises to this shelf.
      // Both sit before the spike row and the searchlight covers.
      solids.push(shelf(x0 + 250, G - 112, 130));
      movers.push({
        zone: i + 1,
        x: x0 + 620,
        y: G - 80,
        w: 120,
        axis: "x",
        distance: 120,
        speed: 48,
        pause: 420
      });
      movers.push({
        zone: i + 1,
        x: x0 + 300,
        y: G - 2,
        w: 110,
        axis: "y",
        distance: 110,
        speed: 36,
        pause: 380
      });
      var mini = {
        zone: i + 1,
        x: x0 + 2920,
        platformTop: G,
        kind: spec.kind,
        baseKind: spec.baseKind,
        name: spec.name,
        hp: spec.hp,
        hpMul: spec.hp / C.ROOKIE_MAX_HP,
        speedMul: spec.haste,
        damageMul: spec.damageMul,
        haste: spec.haste,
        scale: spec.scale || 1,
        texture: spec.texture || "",
        gateX: x0 + 3240
      };
      minibosses.push(mini);
      zones.push({
        id: i + 1,
        title: TITLES[i],
        origin: x0,
        end: x0 + ZONE,
        source: i + 1,
        mini: mini
      });
    }

    // Searchlights only in zone 2 and zone 4. Covers are a short hop apart.
    for (i = 0; i < 5; i += 1) {
      if (i !== 1 && i !== 3) {
        continue;
      }
      var origin = i * ZONE;
      var row = [];
      var n;
      for (n = 0; n < 8; n += 1) {
        row.push(coverAt(origin + 880 + n * 240, coverKinds[n % coverKinds.length]));
      }
      for (n = 0; n < row.length; n += 1) {
        covers.push(row[n]);
      }
      lights.push({
        zone: i + 1,
        x0: origin + 860,
        x1: origin + 880 + 7 * 240 + 60,
        speed: 46,
        damage: 15,
        coneWidth: 130,
        reach: 150,
        heliY: 168,
        covers: row
      });
    }

    spikes.push({ x: ZONE + 480, w: 40 });
    spikes.push({ x: 3 * ZONE + 480, w: 40 });
    hanging.push({ x: ZONE + 400, y: G - 188, w: 48, h: 64 });

    panels.push({ x: 2 * ZONE + 1100, w: 70 });
    panels.push({ x: 2 * ZONE + 2100, w: 70 });

    pads.push({ x: 3 * ZONE + 640, top: G, w: 72 });
    pads.push({ x: 3 * ZONE + 2780, top: G, w: 72 });

    crushers.push(4 * ZONE + 1200);
    crushers.push(4 * ZONE + 2100);
    lasers.push(4 * ZONE + 980);
    lasers.push(4 * ZONE + 2500);

    kittens.push({ x: 640, platformTop: G, spot: "dish" });
    kittens.push({ x: ZONE + 700, platformTop: G, spot: "vent" });
    kittens.push({ x: 3 * ZONE + 440, platformTop: G, spot: "panel" });
    kittens.push({ x: 4 * ZONE + 700, platformTop: G, spot: "crate" });

    var tail = 5 * ZONE;
    cabinets.push({ x: 360, platformTop: G, kind: "mystery" });
    cabinets.push({ x: 500, platformTop: G, kind: "heal" });
    cabinets.push({ x: ZONE + 560, platformTop: G, kind: "ammo", ammo: 8 });
    cabinets.push({ x: 3 * ZONE + 900, platformTop: G, kind: "ammo", ammo: 8 });
    cabinets.push({ x: tail + 240, platformTop: G, kind: "upgrade" });

    var rackX = tail + 520;
    var arenaCp = tail + 1180;
    var door = tail + 1420;
    checkpoints.push({ x: arenaCp, platformTop: G, arena: true, zone: 6 });

    return {
      tail: tail,
      rackX: rackX,
      arenaCp: arenaCp,
      door: door,
      solids: solids,
      rookies: rookies,
      checkpoints: checkpoints,
      spikes: spikes,
      hanging: hanging,
      kittens: kittens,
      cabinets: cabinets,
      zones: zones,
      lights: lights,
      covers: covers,
      movers: movers,
      pads: pads,
      crushers: crushers,
      lasers: lasers,
      panels: panels,
      minibosses: minibosses
    };
  }

  function build() {
    if (!built) {
      built = makeLayout();
    }
    return built;
  }

  function drawCover(scene, cover) {
    var g = scene.add.graphics();
    g.setDepth(5);
    g.setName("roof-cover");
    g.setData("kind", cover.kind);
    var x = cover.x;
    var y = cover.y;
    var w = cover.w;
    var h = cover.h;
    if (cover.kind === "vent") {
      g.fillStyle(0x5c6a7c, 1);
      g.fillRoundedRect(x, y, w, h, 4);
      g.lineStyle(2, 0x9ecbff, 0.8);
      g.strokeRoundedRect(x, y, w, h, 4);
      g.lineStyle(2, 0x1c2433, 1);
      for (var i = 0; i < 4; i += 1) {
        g.lineBetween(x + 10, y + 8 + i * 6, x + w - 10, y + 8 + i * 6);
      }
    } else if (cover.kind === "crate") {
      g.fillStyle(0x8a5a32, 1);
      g.fillRect(x + 8, y, w - 16, h);
      g.lineStyle(2, 0xd7b48a, 1);
      g.strokeRect(x + 8, y, w - 16, h);
      g.lineBetween(x + 8, y, x + w - 8, y + h);
      g.lineBetween(x + w - 8, y, x + 8, y + h);
    } else if (cover.kind === "solar") {
      g.fillStyle(0x16343a, 1);
      g.fillRect(x, y + 8, w, h - 8);
      g.fillStyle(0x1d4e6e, 1);
      g.fillRect(x + 4, y + 12, w - 8, h - 16);
      g.lineStyle(1, 0x8be9ff, 0.7);
      g.strokeRect(x + 4, y + 12, (w - 8) / 2, h - 16);
      g.strokeRect(x + w / 2, y + 12, (w - 8) / 2, h - 16);
    } else {
      g.fillStyle(0x3a4658, 1);
      g.fillRoundedRect(x, y, w, h, 3);
      g.fillStyle(0x8be9ff, 0.35);
      g.fillCircle(x + 18, y + h / 2, 6);
      g.fillStyle(0x2a3444, 1);
      g.fillRect(x + w - 28, y + 8, 16, h - 16);
    }
    return g;
  }

  function drawPanel(scene, panel) {
    var y = C.GROUND_TOP - 8;
    var rect = scene.add.rectangle(panel.x + panel.w / 2, y, panel.w, 10, 0xf5d90a, 0.85);
    rect.setDepth(3);
    rect.setName("roof-panel");
    panel.node = rect;
    panel.cool = 0;
  }

  function drawLaser(scene, x) {
    var beam = scene.add.rectangle(x, 640, 6, 260, 0xe23b3b, 0.28);
    beam.setDepth(2);
    beam.setName("roof-laser");
    return beam;
  }

  function wallTexture(scene) {
    if (bridge && bridge.textureFor) {
      return bridge.textureFor(scene, 0x2a3140);
    }
    if (VX.textures && VX.textures.textureFor) {
      return VX.textures.textureFor(scene, 0x2a3140);
    }
    return null;
  }

  function collideWall(scene, body) {
    if (!body || !scene || !scene.physics) {
      return;
    }
    if (bridge && bridge.player) {
      scene.physics.add.collider(bridge.player, body);
    }
    if (VX.coop && VX.coop.partner && VX.coop.partner()) {
      scene.physics.add.collider(VX.coop.partner(), body);
    }
    var list = (bridge && bridge.rookies) || [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i] && list[i].sprite) {
        scene.physics.add.collider(list[i].sprite, body);
      }
    }
  }

  function makeWallBody(scene, x, w, h) {
    var tex = wallTexture(scene);
    if (!bridge || !bridge.solidsGroup || !tex) {
      return null;
    }
    var y = C.GROUND_TOP - h;
    var body = bridge.solidsGroup.create(x + w / 2, y + h / 2, tex);
    body.setDisplaySize(w, h);
    body.refreshBody();
    body.setVisible(false);
    body.setName("cube-wall-body");
    collideWall(scene, body);
    return body;
  }

  function drawCubeStack(scene, x, name) {
    var g = scene.add.graphics();
    g.setDepth(6);
    g.setName(name);
    var size = 22;
    var cols = 2;
    var rows = 10;
    var top = C.GROUND_TOP - rows * size;
    var r;
    var c;
    for (r = 0; r < rows; r += 1) {
      for (c = 0; c < cols; c += 1) {
        var px = x + c * size;
        var py = top + r * size;
        g.fillStyle(0x2a3140, 1);
        g.fillRect(px, py, size - 2, size - 2);
        g.lineStyle(2, 0x8d97a8, 1);
        g.strokeRect(px, py, size - 2, size - 2);
        g.fillStyle(0x7cf6ff, 0.85);
        g.fillRect(px + 6, py + 6, 6, 6);
      }
    }
    return g;
  }

  function addGate(scene, mini) {
    if (mini.zone >= 3) {
      return addBlockWalls(scene, mini);
    }
    var w = 22;
    var h = 230;
    var x = mini.gateX;
    var y = C.GROUND_TOP - h;
    var visual = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0xff4d6a, 0.72);
    visual.setStrokeStyle(2, 0xffd0d8, 0.9);
    visual.setDepth(6);
    visual.setName("zone-gate");
    var label = scene.add.text(x + w / 2, y - 8, "GATE", {
      fontFamily: C.FONT,
      fontSize: "12px",
      fontStyle: "bold",
      color: "#ffd0d8"
    });
    label.setOrigin(0.5, 1);
    label.setDepth(7);
    var body = makeWallBody(scene, x, w, h);
    return {
      zone: mini.zone,
      x: x,
      open: false,
      visual: visual,
      label: label,
      body: body,
      advanced: false,
      backClosed: false,
      exitClosed: true,
      defeated: false
    };
  }

  function addBlockWalls(scene, mini) {
    var zone = mini.zone;
    var x0 = (zone - 1) * ZONE;
    var backX = x0 + 2680;
    var exitX = mini.gateX;
    var w = 44;
    var h = 220;
    var backArt = drawCubeStack(scene, backX, "cube-wall-back-" + zone);
    var exitArt = drawCubeStack(scene, exitX, "cube-wall-exit-" + zone);
    backArt.setVisible(false);
    var backLabel = scene.add.text(backX + w / 2, C.GROUND_TOP - h - 8, "CUBE WALL", {
      fontFamily: C.FONT,
      fontSize: "11px",
      fontStyle: "bold",
      color: "#7cf6ff"
    });
    backLabel.setOrigin(0.5, 1);
    backLabel.setDepth(7);
    backLabel.setVisible(false);
    var exitLabel = scene.add.text(exitX + w / 2, C.GROUND_TOP - h - 8, "CUBE WALL", {
      fontFamily: C.FONT,
      fontSize: "11px",
      fontStyle: "bold",
      color: "#7cf6ff"
    });
    exitLabel.setOrigin(0.5, 1);
    exitLabel.setDepth(7);
    var exitBody = makeWallBody(scene, exitX, w, h);
    return {
      zone: zone,
      x: exitX,
      backX: backX,
      open: false,
      visual: exitArt,
      label: exitLabel,
      body: exitBody,
      backArt: backArt,
      backLabel: backLabel,
      backBody: null,
      advanced: true,
      backClosed: false,
      exitClosed: true,
      defeated: false,
      entered: false,
      crumbled: false
    };
  }

  function setBackWall(scene, gate, closed) {
    if (!gate || !gate.advanced || gate.defeated) {
      return;
    }
    gate.backClosed = !!closed;
    if (gate.backArt) {
      gate.backArt.setVisible(!!closed);
    }
    if (gate.backLabel) {
      gate.backLabel.setVisible(!!closed);
    }
    if (closed) {
      if (!gate.backBody) {
        gate.backBody = makeWallBody(scene, gate.backX, 44, 220);
      }
    } else if (gate.backBody) {
      gate.backBody.destroy();
      gate.backBody = null;
    }
  }

  function crumbleWall(scene, x) {
    var i;
    for (i = 0; i < 8; i += 1) {
      var chunk = scene.add.rectangle(x + 10 + (i % 2) * 18, C.GROUND_TOP - 20 - Math.floor(i / 2) * 22, 16, 16, 0x2a3140, 1);
      chunk.setStrokeStyle(2, 0x7cf6ff, 0.9);
      chunk.setDepth(8);
      chunk.setName("cube-chunk");
      scene.tweens.add({
        targets: chunk,
        y: C.GROUND_TOP + 40 + i * 6,
        x: chunk.x + (i % 2 === 0 ? -28 : 32),
        angle: (i % 2 === 0 ? -1 : 1) * (40 + i * 12),
        alpha: 0,
        duration: 520 + i * 30,
        onComplete: function () {
          chunk.destroy();
        }
      });
    }
  }

  function openGate(gate) {
    if (!gate || gate.open) {
      return;
    }
    gate.open = true;
    gate.exitClosed = false;
    gate.backClosed = false;
    gate.defeated = true;
    if (gate.body) {
      gate.body.destroy();
      gate.body = null;
    }
    if (gate.backBody) {
      gate.backBody.destroy();
      gate.backBody = null;
    }
    var scene = gate.visual && gate.visual.scene ? gate.visual.scene : (bridge && bridge.player && bridge.player.scene);
    if (gate.advanced) {
      if (scene) {
        crumbleWall(scene, gate.x);
        crumbleWall(scene, gate.backX);
      }
      if (gate.visual) {
        gate.visual.setVisible(false);
      }
      if (gate.backArt) {
        gate.backArt.setVisible(false);
      }
      if (gate.label) {
        gate.label.setVisible(false);
      }
      if (gate.backLabel) {
        gate.backLabel.setVisible(false);
      }
      if (bridge && bridge.playSound) {
        bridge.playSound("break");
      }
      gate.crumbled = true;
      return;
    }
    if (gate.visual) {
      gate.visual.setAlpha(0.15);
      gate.visual.setScale(1, 0.12);
      gate.visual.y = C.GROUND_TOP - 210;
    }
    if (gate.label) {
      gate.label.setText("OPEN");
      gate.label.setColor("#d7ffe8");
    }
    if (bridge && bridge.playSound) {
      bridge.playSound("gate");
    }
  }

  function tickWalls(scene) {
    if (!runtime || !bridge || !bridge.player) {
      return;
    }
    var px = bridge.player.x;
    var p2 = VX.coop && VX.coop.partner ? VX.coop.partner() : null;
    var p2x = p2 ? p2.x : -99999;
    var i;
    for (i = 0; i < runtime.gates.length; i += 1) {
      var gate = runtime.gates[i];
      if (!gate || !gate.advanced || gate.defeated) {
        continue;
      }
      var p1in = px > gate.backX + 36 && px < gate.x - 8;
      var p2in = p2x > gate.backX + 36 && p2x < gate.x - 8;
      if (!gate.entered && (p1in || p2in)) {
        gate.entered = true;
        if (VX.coop && VX.coop.pullPartnerInside) {
          VX.coop.pullPartnerInside(gate);
        }
        setBackWall(scene, gate, true);
        if (bridge.playSound) {
          bridge.playSound("slam");
        }
      }
      if (gate.body) {
        collideWall(scene, gate.body);
      }
      if (gate.backBody) {
        collideWall(scene, gate.backBody);
      }
    }
  }

  function onRespawn() {
    if (!runtime || !bridge || !bridge.player) {
      return;
    }
    var scene = bridge.player.scene;
    var i;
    for (i = 0; i < runtime.gates.length; i += 1) {
      var gate = runtime.gates[i];
      if (!gate || !gate.advanced || gate.defeated) {
        continue;
      }
      gate.entered = false;
      setBackWall(scene, gate, false);
    }
  }

  function fitMini(rookie, top) {
    var sprite = rookie.sprite;
    if (rookie.scale && rookie.scale !== 1) {
      sprite.setScale(rookie.scale);
    }
    if (sprite.refreshBody) {
      sprite.refreshBody();
    }
    var h = sprite.displayHeight || C.ROOKIE_SIZE;
    var y = top - h / 2 - 2;
    sprite.setPosition(sprite.x, y);
    if (sprite.body) {
      sprite.body.reset(sprite.x, y);
    }
    rookie.spawnY = y;
    rookie.scale = h / C.ROOKIE_SIZE;
  }

  function addMiniUi(scene, rookie) {
    var y = rookie.sprite.y - rookie.sprite.displayHeight / 2 - 28;
    var label = scene.add.text(rookie.sprite.x, y, rookie.miniName, {
      fontFamily: C.FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 3
    });
    label.setOrigin(0.5, 1);
    label.setDepth(16);
    label.setName("mini-boss-label");
    var back = scene.add.rectangle(rookie.sprite.x, y + 12, 58, 8, 0x141820, 1);
    back.setStrokeStyle(1, 0x9ecbff, 0.8);
    back.setDepth(16);
    back.setName("mini-boss-bar");
    var fill = scene.add.rectangle(rookie.sprite.x - 26, y + 12, 52, 4, 0xff8d7a, 1);
    fill.setOrigin(0, 0.5);
    fill.setDepth(17);
    return { label: label, back: back, fill: fill };
  }

  function spawnMini(scene, spec) {
    var spot = {
      x: spec.x,
      platformTop: spec.platformTop,
      kind: spec.kind,
      texture: spec.texture || "",
      noRespawn: true,
      hp: spec.hp,
      haste: spec.haste,
      damageMul: spec.damageMul
    };
    bridge.spawnRookie(scene, bridge.solidsGroup, spot);
    var rookie = bridge.rookies[bridge.rookies.length - 1];
    rookie.hp = spec.hp;
    rookie.maxHp = spec.hp;
    rookie.haste = spec.haste;
    rookie.damageMul = spec.damageMul;
    rookie.scale = spec.scale || 1;
    rookie.miniName = spec.name;
    if (VX.coop && VX.coop.scaleMini) {
      VX.coop.scaleMini(rookie);
    }
    rookie.miniZone = spec.zone;
    rookie.baseKind = spec.baseKind;
    rookie.canRespawn = false;
    if (!spec.texture) {
      rookie.sprite.setTint(0xd5e2f2);
    }
    fitMini(rookie, spec.platformTop);
    rookie.sprite.setDepth(8);
    var ui = addMiniUi(scene, rookie);
    var spin = null;
    if (spec.texture === "advanced-gear") {
      spin = scene.add.image(rookie.sprite.x, rookie.sprite.y, "advanced-gear-spin");
      spin.setDepth(9);
      spin.setName("advanced-gear-spin");
    }
    return { spec: spec, rookie: rookie, ui: ui, spin: spin };
  }

  function spawn(scene) {
    var layout = build();
    var run = {
      gates: [],
      minis: [],
      pads: [],
      crushers: [],
      panels: layout.panels,
      lasers: [],
      hooked: false
    };
    runtime = run;
    VX.textures.makeAdvancedTexture(scene);
    VX.textures.makeAdvancedGearTexture(scene);
    VX.textures.makeAdvancedPowerTexture(scene);
    var i;
    for (i = 0; i < layout.covers.length; i += 1) {
      drawCover(scene, layout.covers[i]);
    }
    for (i = 0; i < layout.panels.length; i += 1) {
      drawPanel(scene, layout.panels[i]);
    }
    for (i = 0; i < layout.lasers.length; i += 1) {
      run.lasers.push(drawLaser(scene, layout.lasers[i]));
    }
    for (i = 0; i < layout.zones.length; i += 1) {
      var zone = layout.zones[i];
      var sign = scene.add.text(zone.origin + 48, 760, zone.title, {
        fontFamily: C.FONT,
        fontSize: "20px",
        fontStyle: "bold",
        color: "#d7e6ff"
      });
      sign.setDepth(5);
      sign.setName("zone-sign");
    }
    if (VX.searchlight) {
      VX.searchlight.reset();
      VX.searchlight.create(scene, layout.lights);
    }
    if (VX.movingPlatforms) {
      VX.movingPlatforms.reset();
      VX.movingPlatforms.create(scene, layout.movers);
    }
    if (VX.floor4 && layout.pads.length) {
      run.pads = VX.floor4.placePads(scene, layout.pads);
    }
    if (VX.floor5 && layout.crushers.length) {
      run.crushers = VX.floor5.placeCrushers(scene, layout.crushers);
    }
    for (i = 0; i < layout.minibosses.length; i += 1) {
      var spec = layout.minibosses[i];
      var gate = addGate(scene, spec);
      var made = spawnMini(scene, spec);
      if (gate.body && made.rookie && made.rookie.sprite) {
        scene.physics.add.collider(made.rookie.sprite, gate.body);
      }
      if (gate.backBody && made.rookie && made.rookie.sprite) {
        scene.physics.add.collider(made.rookie.sprite, gate.backBody);
      }
      var r;
      for (r = 0; r < bridge.rookies.length; r += 1) {
        if (bridge.rookies[r] && bridge.rookies[r].sprite && gate.body) {
          scene.physics.add.collider(bridge.rookies[r].sprite, gate.body);
        }
      }
      run.minis.push(made);
      run.gates.push(gate);
    }
    if (!scene._vxPlatformHook) {
      scene._vxPlatformHook = true;
      scene.events.on("preupdate", function (time, delta) {
        if (bridge && bridge.activeFloor === 6 && VX.movingPlatforms) {
          VX.movingPlatforms.preupdate(delta);
        }
      });
    }
    var note = scene.children && scene.children.getByName ? scene.children.getByName("floor-note") : null;
    if (note) {
      note.setText("Five rooftop drills. Hide from the searchlight. Ride the gear platforms. Then the weapon rack.");
    }
  }

  function paintMini(entry) {
    var rookie = entry.rookie;
    var ui = entry.ui;
    if (!rookie || !rookie.sprite || !rookie.sprite.active) {
      if (ui.label) {
        ui.label.setVisible(false);
      }
      if (ui.back) {
        ui.back.setVisible(false);
      }
      if (ui.fill) {
        ui.fill.setVisible(false);
      }
      if (entry.spin) {
        entry.spin.setVisible(false);
      }
      return;
    }
    var sprite = rookie.sprite;
    var y = sprite.y - sprite.displayHeight / 2 - 28;
    ui.label.setPosition(sprite.x, y);
    ui.back.setPosition(sprite.x, y + 12);
    ui.fill.setPosition(sprite.x - 26, y + 12);
    var ratio = rookie.maxHp ? Math.max(0, rookie.hp / rookie.maxHp) : 0;
    ui.fill.setScale(Math.max(ratio, 0.001), 1);
    var live = rookie.state === "live";
    ui.label.setVisible(live);
    ui.back.setVisible(live);
    ui.fill.setVisible(live);
    if (entry.spin) {
      entry.spin.setVisible(live);
      entry.spin.setPosition(sprite.x, sprite.y);
      entry.spin.angle += 4;
    }
  }

  function tickPanels(delta) {
    var run = runtime;
    var player = bridge && bridge.player;
    if (!run || !player || !player.body) {
      return;
    }
    for (var i = 0; i < run.panels.length; i += 1) {
      var panel = run.panels[i];
      if (panel.cool > 0) {
        panel.cool = Math.max(0, panel.cool - delta);
      }
      if (panel.node) {
        var pulse = 0.45 + 0.4 * Math.abs(Math.sin((panel.cool > 0 ? 0 : Date.now()) / 180));
        panel.node.setAlpha(panel.cool > 0 ? 0.35 : pulse);
      }
      if (panel.cool > 0) {
        continue;
      }
      var feet = player.body.bottom;
      if (feet < C.GROUND_TOP - C.SPIKE_H - 8) {
        continue;
      }
      var left = player.x - C.PLAYER_SIZE / 2;
      var right = player.x + C.PLAYER_SIZE / 2;
      if (right < panel.x || left > panel.x + panel.w) {
        continue;
      }
      panel.cool = 700;
      if (bridge.hurt) {
        bridge.hurt(panel.x, 10, false);
      }
    }
  }

  function tick(scene, delta) {
    if (!runtime || !bridge || bridge.activeFloor !== 6) {
      return;
    }
    if (VX.searchlight) {
      VX.searchlight.tick(delta);
    }
    if (runtime.pads && runtime.pads.length && VX.floor4) {
      VX.floor4.tickPadList(runtime.pads, delta);
    }
    if (runtime.crushers && runtime.crushers.length && VX.floor5) {
      VX.floor5.tickCrusherList(runtime.crushers, delta, 0);
    }
    tickPanels(delta);
    tickWalls(scene);
    var i;
    for (i = 0; i < runtime.minis.length; i += 1) {
      var entry = runtime.minis[i];
      paintMini(entry);
      var rookie = entry.rookie;
      var gate = runtime.gates[i];
      if (gate && !gate.open && rookie && (rookie.hp <= 0 || rookie.state !== "live")) {
        openGate(gate);
      }
    }
  }

  function snapshot() {
    var layout = build();
    var gates = [];
    var walls = [];
    var minis = [];
    if (runtime) {
      var i;
      for (i = 0; i < runtime.gates.length; i += 1) {
        var gate = runtime.gates[i];
        gates.push({ zone: gate.zone, x: gate.x, open: gate.open });
        if (gate.advanced) {
          walls.push({
            zone: gate.zone,
            backClosed: !!gate.backClosed,
            exitClosed: !!gate.exitClosed,
            defeated: !!gate.defeated,
            backX: gate.backX,
            exitX: gate.x
          });
        }
      }
      for (i = 0; i < runtime.minis.length; i += 1) {
        var rookie = runtime.minis[i].rookie;
        minis.push({
          zone: rookie.miniZone,
          name: rookie.miniName,
          kind: rookie.kind,
          baseKind: rookie.baseKind,
          hp: rookie.hp,
          maxHp: rookie.maxHp,
          haste: rookie.haste,
          damageMul: rookie.damageMul,
          state: rookie.state,
          width: rookie.sprite ? rookie.sprite.displayWidth : 0
        });
      }
    }
    return {
      zones: layout.zones,
      minibosses: layout.minibosses,
      checkpoints: layout.checkpoints,
      door: layout.door,
      lights: VX.searchlight ? VX.searchlight.list() : [],
      platforms: VX.movingPlatforms ? VX.movingPlatforms.list() : [],
      gates: gates,
      walls: walls,
      cabinets: layout.cabinets,
      minis: minis,
      covers: layout.covers,
      spikes: layout.spikes,
      hanging: layout.hanging,
      panels: layout.panels,
      crushers: layout.crushers
    };
  }

  function applyWalls(rows) {
    if (!runtime || !rows) {
      return;
    }
    var scene = bridge && bridge.player ? bridge.player.scene : null;
    var i;
    for (i = 0; i < rows.length; i += 1) {
      var src = rows[i];
      var gate = null;
      var g;
      for (g = 0; g < runtime.gates.length; g += 1) {
        if (runtime.gates[g] && runtime.gates[g].zone === src.zone) {
          gate = runtime.gates[g];
          break;
        }
      }
      if (!gate || !src) {
        continue;
      }
      if (src.defeated && !gate.defeated) {
        openGate(gate);
        continue;
      }
      if (gate.advanced && scene) {
        setBackWall(scene, gate, !!src.backClosed);
      }
    }
  }

  VX.floor6Proving = {
    install: install,
    reset: reset,
    build: build,
    spawn: spawn,
    tick: tick,
    snapshot: snapshot,
    applyWalls: applyWalls,
    onRespawn: onRespawn,
    MINIS: MINIS
  };
})();
