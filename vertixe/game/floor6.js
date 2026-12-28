// Floor 6, the Transformation Core. A short night rooftop, a weapon rack,
// one-way arena platforms, and Ultimate Professor Cube.
// Attacks are a single-active-state table: enter, update, exit.
// exit clears that attack's timers, telegraphs, and hazards.
// game.js calls floor6.install, then build / draw / spawn / tick / updateBoss.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config || !VX.textures) {
    throw new Error("Load config.js and textures.js before floor6.js.");
  }

  var C = VX.config;
  var bridge = null;
  var built = null;
  var runtime = null;
  var guestHazards = [];

  var INTRO_LINE = "You climbed ALL those floors just to get squished on my roof? Behold... ULTIMATE PROFESSOR CUBE!";
  var PHASE2_LINE = "Okay, THAT tickled. Time to turn up the lasers!";
  var PHASE3_LINE = "My antenna gets 900 bars of pure LIGHTNING. Can your phone do that?";
  var DEFEAT_LINE = "No, no, NO! My beautiful cube body... I'm shrinking!";
  var COPTER_LINE = "Ha! Nobody can stop my getaway cop—";
  var BROTHERS_LINE = "Going somewhere, Professor? The Square Siblings are back together!";

  var CAT_LINES = [
    "The helicopter seat is warm. I am the copilot now.",
    "Nine hundred bars? I only need one sunny spot.",
    "I batted a star. It stayed in the sky. Rude.",
    "This roof is mine. The H is for Hen."
  ];

  var HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Punch: F\nMystery cabinet, ammo cabinets, then the weapon rack     Fire: hold E     Pause: P or Esc     Mute: M     Music: N";
  var RESCUED_TEXT = "The Square Siblings stopped Professor Cube!";

  var MELEE = [
    { kind: "fists", label: "Fists" },
    { kind: "ooze", label: "Ooze" },
    { kind: "flail", label: "Flail" }
  ];
  var GUNS = [
    { kind: "cube", label: "Cube" },
    { kind: "plasma", label: "Plasma" },
    { kind: "wave", label: "Wave" },
    { kind: "rhombus", label: "Rhombus" }
  ];
  var SUMMON_KINDS = ["rookie", "junior", "gear", "power", "power-junior"];

  function install(next) {
    bridge = next;
    if (VX.floor6Proving) {
      VX.floor6Proving.install(next);
    }
  }

  function ground(x, w) {
    return {
      x: x,
      y: C.GROUND_TOP,
      w: w,
      h: 48,
      color: 0x1c2433,
      lip: 0x8ea0b8
    };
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

  function makeLayout() {
    var proving = VX.floor6Proving.build();
    var door = proving.door;
    var arenaLeft = door + C.BOSS_DOOR_W + 30;
    var arenaRight = arenaLeft + 1360;
    var liftX = arenaRight + 90;
    var world = liftX + 160;
    var heliX = arenaRight - 220;
    var shift = door - 2580;
    var basePlats = [
      { x: 3040, y: 945, w: 120 },
      { x: 3240, y: 955, w: 110 },
      { x: 3460, y: 935, w: 120 },
      { x: 3680, y: 960, w: 100 },
      { x: 3100, y: 855, w: 130 },
      { x: 3340, y: 845, w: 120 },
      { x: 3580, y: 865, w: 110 },
      { x: 3080, y: 770, w: 120 },
      { x: 3320, y: 785, w: 140 },
      { x: 3560, y: 755, w: 110 },
      { x: 3180, y: 705, w: 110 },
      { x: 3420, y: 715, w: 100 },
      { x: 3640, y: 690, w: 130 }
    ];
    var plats = [];
    var i;
    for (i = 0; i < basePlats.length; i += 1) {
      plats.push({
        x: basePlats[i].x + shift,
        y: basePlats[i].y,
        w: basePlats[i].w
      });
    }
    var solids = [ground(0, world)];
    for (i = 0; i < proving.solids.length; i += 1) {
      solids.push(proving.solids[i]);
    }
    for (i = 0; i < plats.length; i += 1) {
      solids.push(shelf(plats[i].x, plats[i].y, plats[i].w));
    }
    return {
      phase2: proving.zones[1].origin,
      phase3: proving.zones[3].origin,
      bossCp: proving.arenaCp,
      door: door,
      arenaLeft: arenaLeft,
      arenaRight: arenaRight,
      liftX: liftX,
      world: world,
      heliX: heliX,
      bossX: arenaLeft + 200,
      high: 924,
      rackX: proving.rackX,
      platforms: plats,
      haven: plats[plats.length - 1],
      solids: solids,
      cabinets: proving.cabinets,
      rookies: proving.rookies,
      checkpoints: proving.checkpoints,
      kittens: proving.kittens,
      hanging: proving.hanging,
      gears: [],
      spikes: proving.spikes,
      proving: proving
    };
  }

  function build() {
    if (!built) {
      built = makeLayout();
    }
    return built;
  }

  function reset() {
    runtime = null;
    guestHazards = [];
    if (VX.floor6Proving) {
      VX.floor6Proving.reset();
    }
  }

  function blankSlot() {
    return { name: "", step: "", timer: 0, age: 0, nodes: [], meta: null };
  }

  function blankRuntime() {
    return {
      sky: null,
      flail: null,
      rack: [],
      prompt: null,
      melee: "fists",
      gun: "none",
      heli: null,
      rotor: null,
      antennaLamp: null,
      antennaHot: false,
      brothers: [],
      professor: null,
      primary: blankSlot(),
      secondary: blankSlot(),
      prevFeet: null,
      stars: []
    };
  }

  function ensureRuntime() {
    if (!runtime) {
      runtime = blankRuntime();
    }
    return runtime;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(a, b, t) {
    var ar = (a >> 16) & 255;
    var ag = (a >> 8) & 255;
    var ab = a & 255;
    var br = (b >> 16) & 255;
    var bg = (b >> 8) & 255;
    var bb = b & 255;
    var r = Math.round(lerp(ar, br, t));
    var g = Math.round(lerp(ag, bg, t));
    var bl = Math.round(lerp(ab, bb, t));
    return (r << 16) | (g << 8) | bl;
  }

  function paintSky(t) {
    var run = ensureRuntime();
    var g = run.sky;
    if (!g) {
      return;
    }
    var layout = build();
    var fade = Math.max(0, Math.min(1, t || 0));
    g.clear();
    g.fillStyle(lerpColor(0x070b16, 0xffb087, fade), 1);
    g.fillRect(0, 0, layout.world, 380);
    g.fillStyle(lerpColor(0x12182c, 0xffd2a0, fade), 1);
    g.fillRect(0, 380, layout.world, 320);
    g.fillStyle(lerpColor(0x1a2444, 0xffe6c2, fade), 1);
    g.fillRect(0, 700, layout.world, C.GROUND_TOP - 700);
    var starA = 1 - fade;
    if (starA > 0.04) {
      g.fillStyle(0xf7fbff, starA);
      for (var i = 0; i < run.stars.length; i += 1) {
        var star = run.stars[i];
        g.fillRect(star.x, star.y, star.s, star.s);
      }
    }
    if (fade < 0.7) {
      g.fillStyle(0xd7e6ff, 0.85 * (1 - fade));
      g.fillCircle(layout.world * 0.22, 120, 16);
    }
    if (fade > 0.05) {
      var sunY = C.GROUND_TOP - 40 - fade * 260;
      g.fillStyle(0xfff3c4, fade);
      g.fillCircle(layout.heliX, sunY, 26 + fade * 8);
    }
    var cityTop = C.GROUND_TOP + 56;
    for (var x = 16; x < layout.world; x += 34) {
      var bh = 36 + ((x * 13) % 64);
      g.fillStyle(lerpColor(0x101622, 0x4a342c, fade), 1);
      g.fillRect(x, cityTop, 26, Math.min(bh, C.WORLD_HEIGHT - cityTop - 2));
      g.fillStyle(0xffe08a, 0.25 + 0.55 * (1 - fade));
      g.fillRect(x + 5, cityTop + 8, 5, 5);
      g.fillRect(x + 15, cityTop + 16, 5, 5);
    }
  }

  function draw(scene) {
    var layout = build();
    var run = ensureRuntime();
    run.stars = [];
    for (var i = 0; i < 70; i += 1) {
      run.stars.push({
        x: (i * 97) % layout.world,
        y: 24 + ((i * 53) % 560),
        s: i % 5 === 0 ? 3 : 2
      });
    }
    var sky = scene.add.graphics();
    sky.setDepth(0);
    sky.setName("roof-sky");
    run.sky = sky;
    paintSky(0);
    var sign = scene.add.text(860, 760, "CUBE CORP", {
      fontFamily: C.FONT,
      fontSize: "42px",
      fontStyle: "bold",
      color: "#7cf6ff",
      stroke: "#ff4fa3",
      strokeThickness: 6
    });
    sign.setOrigin(0.5);
    sign.setDepth(4);
    sign.setName("cube-corp-sign");
  }

  function drawHelipad(scene, layout) {
    var g = scene.add.graphics();
    g.setDepth(3);
    g.setName("helipad");
    var x = layout.heliX;
    var y = C.GROUND_TOP - 6;
    g.fillStyle(0x2a3548, 1);
    g.fillCircle(x, y, 84);
    g.lineStyle(4, 0xf4f6fb, 0.9);
    g.strokeCircle(x, y, 84);
    g.lineStyle(8, 0xf4f6fb, 1);
    g.beginPath();
    g.moveTo(x - 26, y - 28);
    g.lineTo(x - 26, y + 22);
    g.moveTo(x + 26, y - 28);
    g.lineTo(x + 26, y + 22);
    g.moveTo(x - 26, y - 2);
    g.lineTo(x + 26, y - 2);
    g.strokePath();
    var heli = scene.add.graphics();
    heli.setDepth(6);
    heli.setName("helicopter");
    heli.fillStyle(0xc5ced8, 1);
    heli.fillRoundedRect(x - 46, C.GROUND_TOP - 78, 92, 36, 8);
    heli.fillStyle(0x8d97a8, 1);
    heli.fillRect(x + 40, C.GROUND_TOP - 70, 48, 10);
    heli.fillRect(x + 82, C.GROUND_TOP - 82, 8, 28);
    heli.fillStyle(0x243044, 1);
    heli.fillRect(x - 30, C.GROUND_TOP - 46, 18, 8);
    heli.fillRect(x + 16, C.GROUND_TOP - 46, 18, 8);
    heli.fillStyle(0x16343a, 1);
    heli.fillRect(x - 16, C.GROUND_TOP - 70, 28, 16);
    var rotor = scene.add.rectangle(x, C.GROUND_TOP - 84, 120, 4, 0xd5deea, 1);
    rotor.setDepth(7);
    rotor.setName("heli-rotor");
    ensureRuntime().heli = heli;
    ensureRuntime().rotor = rotor;
  }

  function drawAntenna(scene, layout) {
    var x = layout.arenaLeft + 36;
    var g = scene.add.graphics();
    g.setDepth(4);
    g.setName("antenna");
    g.fillStyle(0x8d97a8, 1);
    g.fillRect(x - 6, 430, 12, C.GROUND_TOP - 430);
    g.lineStyle(4, 0xb7c2d1, 1);
    g.strokeEllipse(x + 28, 470, 70, 28);
    g.fillStyle(0x243044, 1);
    g.fillEllipse(x + 28, 470, 46, 16);
    var lamp = scene.add.circle(x, 430, 8, 0x3aa0ff, 0.4);
    lamp.setDepth(5);
    lamp.setName("antenna-lamp");
    ensureRuntime().antennaLamp = lamp;
  }

  function meleeName(kind) {
    if (kind === "ooze") {
      return "Ooze Gloves";
    }
    if (kind === "flail") {
      return "Electric Flail";
    }
    return "Fists";
  }

  function gunName(kind) {
    if (kind === "plasma") {
      return "Plasma Gun";
    }
    if (kind === "wave") {
      return "Wave Gun";
    }
    if (kind === "rhombus") {
      return "Black Rhombus Gun";
    }
    if (kind === "cube") {
      return "Black Cube Gun";
    }
    return "none";
  }

  function refreshPrompt() {
    var run = runtime;
    if (!run || !run.prompt) {
      return;
    }
    var locked = rackLocked();
    var text = "WEAPON RACK\nPunch one melee and one gun. Swap them before the arena.\nMelee: " + meleeName(run.melee) + "    Gun: " + gunName(run.gun);
    if (locked) {
      text += "\nArena locked.";
    }
    run.prompt.setText(text);
  }

  function markToken(item, on) {
    if (!item || !item.node) {
      return;
    }
    item.node.setStrokeStyle(on ? 4 : 2, on ? 0xfff3a0 : 0x9ecbff, 1);
  }

  function refreshRack() {
    var run = runtime;
    if (!run || !run.rack) {
      return;
    }
    for (var i = 0; i < run.rack.length; i += 1) {
      var item = run.rack[i];
      var on = item.group === "melee" ? item.kind === run.melee : item.kind === run.gun;
      markToken(item, on);
    }
    refreshPrompt();
  }

  function rackLocked() {
    return !!(bridge && bridge.boss && bridge.boss.started);
  }

  function clearGuns() {
    bridge.hasGun = false;
    bridge.hasPlasma = false;
    bridge.hasWave = false;
    bridge.hasRhombus = false;
    bridge.ammo = 0;
  }

  function finishGun(texture) {
    if (bridge.armLoaded) {
      bridge.armLoaded();
    }
    if (bridge.fireCooldown != null) {
      bridge.fireCooldown = 0;
    }
    if (bridge.gunIcon && texture) {
      bridge.gunIcon.setTexture(texture);
    }
    if (bridge.showAmmoHud) {
      bridge.showAmmoHud();
    }
    if (bridge.applyTouchVisibility) {
      bridge.applyTouchVisibility();
    }
  }

  function equipMelee(kind) {
    if (!bridge || rackLocked()) {
      return false;
    }
    var run = ensureRuntime();
    if (kind === "ooze") {
      bridge.hasOoze = true;
      bridge.hasFlail = false;
    } else if (kind === "flail") {
      bridge.hasFlail = true;
      bridge.hasOoze = false;
      syncFlail(1);
    } else {
      kind = "fists";
      bridge.hasOoze = false;
      bridge.hasFlail = false;
      syncFlail(0);
    }
    run.melee = kind;
    refreshRack();
    if (bridge.player) {
      bridge.floatText(bridge.player.scene, bridge.player.x, bridge.player.y - 28, meleeName(kind), "#fff3a0");
      bridge.playSound("pickup");
    }
    return true;
  }

  function equipGun(kind) {
    if (!bridge || rackLocked()) {
      return false;
    }
    var scene = bridge.player ? bridge.player.scene : null;
    clearGuns();
    var texture = "gun-icon";
    if (kind === "plasma") {
      bridge.hasPlasma = true;
      texture = "plasma-icon";
      if (scene) {
        VX.textures.makePlasmaTexture(scene);
      }
    } else if (kind === "wave") {
      bridge.hasWave = true;
      bridge.ammo = C.WAVE_MAX_AMMO;
      texture = "wave-icon";
      if (scene) {
        VX.textures.makeWaveIcon(scene);
      }
    } else if (kind === "rhombus") {
      bridge.hasRhombus = true;
      bridge.ammo = C.RHOMBUS_START_AMMO;
      texture = "rhombus-gun";
      if (scene) {
        VX.textures.makeRhombusGun(scene);
        VX.textures.makeRhombusBolt(scene);
      }
    } else {
      kind = "cube";
      bridge.hasGun = true;
      bridge.ammo = C.GUN_STARTING_AMMO;
      texture = "gun-icon";
    }
    finishGun(texture);
    ensureRuntime().gun = kind;
    refreshRack();
    if (bridge.player) {
      bridge.floatText(bridge.player.scene, bridge.player.x, bridge.player.y - 46, gunName(kind), "#d5deea");
      bridge.playSound("pickup");
    }
    return true;
  }

  function rackPunchHits(sprite, facing, item, range) {
    if (!sprite || !item) {
      return false;
    }
    var size = C.PLAYER_SIZE || 36;
    var reach = range || C.PUNCH_RANGE || 56;
    var face = facing < 0 ? -1 : 1;
    var dx = (item.x - sprite.x) * face;
    var nearEdge = dx - item.hw;
    var farEdge = dx + item.hw;
    var near = size / 2 - 6;
    var overlapsX = farEdge > near && nearEdge < reach;
    // Rack icons sit above the floor. Standing in front leaves about 26px
    // between player center and the icon, so keep extra Y slack.
    var overlapsY = Math.abs(item.y - sprite.y) < 44 + item.hh;
    return overlapsX && overlapsY;
  }

  function closestRackHit(sprite, facing, range) {
    var rack = runtime && runtime.rack;
    if (!rack || !sprite) {
      return null;
    }
    var best = null;
    var bestDist = Infinity;
    var i;
    for (i = 0; i < rack.length; i += 1) {
      var item = rack[i];
      if (!rackPunchHits(sprite, facing, item, range)) {
        continue;
      }
      var dist = Math.abs(item.x - sprite.x);
      if (dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  function tryRack() {
    if (!bridge || rackLocked()) {
      return false;
    }
    var player = bridge.player;
    if (!player) {
      return false;
    }
    var facing = bridge.punchFacing || bridge.facing || 1;
    var range = C.PUNCH_RANGE || 56;
    if (bridge.hasFlail) {
      range += C.FLAIL_BONUS_RANGE || 0;
    }
    var item = closestRackHit(player, facing, range);
    if (!item && bridge.punchOverlaps) {
      var rack = runtime && runtime.rack;
      var i;
      if (rack) {
        for (i = 0; i < rack.length; i += 1) {
          if (bridge.punchOverlaps(rack[i].x, rack[i].y, rack[i].hw, rack[i].hh)) {
            item = rack[i];
            break;
          }
        }
      }
    }
    if (!item) {
      return false;
    }
    if (item.group === "melee") {
      return equipMelee(item.kind);
    }
    return equipGun(item.kind);
  }

  function punchHits(sprite, facing, item) {
    return rackPunchHits(sprite, facing, item, C.PUNCH_RANGE || 56);
  }

  function tryRackFor(sprite, facing, grant) {
    if (rackLocked()) {
      return false;
    }
    if (typeof grant !== "function") {
      return false;
    }
    var item = closestRackHit(sprite, facing, C.PUNCH_RANGE || 56);
    if (!item) {
      return false;
    }
    grant(item.group, item.kind);
    if (bridge && bridge.playSound) {
      bridge.playSound("pickup");
    }
    return true;
  }

  function addRack(scene, layout) {
    var run = ensureRuntime();
    var y = C.GROUND_TOP - 44;
    var x0 = layout.rackX || 2080;
    var step = 62;
    var list = [];
    var i;
    for (i = 0; i < MELEE.length; i += 1) {
      list.push({ group: "melee", kind: MELEE[i].kind, label: MELEE[i].label });
    }
    for (i = 0; i < GUNS.length; i += 1) {
      list.push({ group: "gun", kind: GUNS[i].kind, label: GUNS[i].label });
    }
    run.rack = [];
    for (i = 0; i < list.length; i += 1) {
      var spec = list[i];
      var x = x0 + i * step;
      var node = scene.add.rectangle(x, y, 52, 32, spec.group === "melee" ? 0x243044 : 0x1a2838, 1);
      node.setStrokeStyle(2, 0x9ecbff, 1);
      node.setDepth(6);
      node.setName("rack-" + spec.kind);
      var label = scene.add.text(x, y, spec.label, {
        fontFamily: C.FONT,
        fontSize: "11px",
        fontStyle: "bold",
        color: "#f4f6fb"
      });
      label.setOrigin(0.5);
      label.setDepth(7);
      run.rack.push({
        group: spec.group,
        kind: spec.kind,
        x: x,
        y: y,
        hw: 26,
        hh: 16,
        node: node,
        label: label
      });
    }
    var prompt = scene.add.text(x0 + 160, y - 78, "", {
      fontFamily: C.FONT,
      fontSize: "15px",
      fontStyle: "bold",
      color: "#f4f6fb",
      align: "center",
      wordWrap: { width: 460 }
    });
    prompt.setOrigin(0.5, 1);
    prompt.setDepth(7);
    prompt.setName("weapon-rack-prompt");
    run.prompt = prompt;
    refreshRack();
    if (x0 + (list.length - 1) * step > layout.door - 80) {
      prompt.setColor("#ffb086");
    }
  }

  function spawn(scene) {
    var layout = build();
    var run = ensureRuntime();
    VX.textures.makeRainCube(scene);
    VX.textures.makeWaveIcon(scene);
    VX.textures.makeRhombusGun(scene);
    VX.textures.makeRhombusBolt(scene);
    VX.textures.makeOozeIcon(scene);
    VX.textures.makePlasmaTexture(scene);
    VX.textures.makeProfessorTexture(scene);
    drawHelipad(scene, layout);
    drawAntenna(scene, layout);
    addRack(scene, layout);
    var flail = scene.add.graphics();
    flail.setDepth(11);
    flail.setName("electric-flail");
    flail.setVisible(false);
    run.flail = flail;
    var title = scene.add.text(48, 790, "TRANSFORMATION CORE", {
      fontFamily: C.FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#d7e6ff"
    });
    title.setDepth(5);
    title.setName("floor-title");
    var note = scene.add.text(48, 822, "Mystery cabinet first, then five rooftop drills and the weapon rack. Hide under cover when the searchlight sweeps.", {
      fontFamily: C.FONT,
      fontSize: "16px",
      color: "#d5deea"
    });
    note.setDepth(5);
    note.setName("floor-note");
    var professor = scene.add.image(layout.bossX, C.GROUND_TOP, "professor");
    professor.setOrigin(0.5, 1);
    professor.setDepth(14);
    professor.setVisible(false);
    professor.setName("ultimate-professor");
    run.professor = professor;
    if (VX.floor6Proving) {
      VX.floor6Proving.spawn(scene);
    }
  }

  function syncFlail(extend) {
    var run = runtime;
    var flail = run && run.flail;
    if (!flail) {
      return;
    }
    if (!bridge.hasFlail || !bridge.player) {
      flail.setVisible(false);
      return;
    }
    flail.setVisible(true);
    flail.clear();
    var player = bridge.player;
    var dir = (extend > 0 && bridge.punchFacing < 0) || (extend <= 0 && bridge.facing < 0) ? -1 : 1;
    var reach = (C.PLAYER_SIZE / 2 + 18) + (C.FLAIL_BONUS_RANGE + 16) * Math.max(extend, 0.35);
    var x0 = player.x + dir * (C.PLAYER_SIZE / 2 + 4);
    var y0 = player.y;
    var x1 = player.x + dir * reach;
    var y1 = player.y + 4;
    flail.lineStyle(2, 0xd5deea, 0.95);
    for (var i = 1; i <= 4; i += 1) {
      var t = i / 5;
      flail.strokeCircle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 4);
    }
    flail.fillStyle(0xc5ced8, 1);
    flail.fillCircle(x1, y1, 9);
    flail.fillStyle(0xfff3a0, 1);
    for (var s = 0; s < 6; s += 1) {
      var a = (Math.PI * 2 * s) / 6;
      flail.fillTriangle(
        x1 + Math.cos(a) * 14,
        y1 + Math.sin(a) * 14,
        x1 + Math.cos(a + 0.5) * 8,
        y1 + Math.sin(a + 0.5) * 8,
        x1 + Math.cos(a - 0.5) * 8,
        y1 + Math.sin(a - 0.5) * 8
      );
    }
  }

  function oneWaySpecs() {
    var solids = build().solids;
    var list = [];
    for (var i = 0; i < solids.length; i += 1) {
      if (solids[i].oneWay) {
        list.push(solids[i]);
      }
    }
    return list;
  }

  function supportPlatforms() {
    var player = bridge.player;
    if (!player || !player.body || !bridge.solidsGroup) {
      return;
    }
    var run = ensureRuntime();
    var feet = player.body.bottom;
    var prev = run.prevFeet == null ? feet : run.prevFeet;
    var specs = oneWaySpecs();
    var vy = player.body.velocity.y;
    var i;
    if (vy >= 0) {
      for (i = 0; i < specs.length; i += 1) {
        var spec = specs[i];
        if (player.x <= spec.x + 6 || player.x >= spec.x + spec.w - 6) {
          continue;
        }
        if (prev <= spec.y + 6 && feet > spec.y && feet < spec.y + 28) {
          var y = spec.y - C.PLAYER_SIZE / 2;
          player.y = y;
          player.body.position.y = y - C.PLAYER_SIZE / 2;
          player.body.position.x = player.x - C.PLAYER_SIZE / 2;
          player.body.setVelocityY(0);
          feet = spec.y;
          break;
        }
      }
    }
    var children = bridge.solidsGroup.getChildren();
    for (i = 0; i < children.length; i += 1) {
      var sprite = children[i];
      if (!sprite.body) {
        continue;
      }
      var matched = false;
      for (var s = 0; s < specs.length; s += 1) {
        var mid = specs[s].x + specs[s].w / 2;
        if (Math.abs(sprite.body.top - specs[s].y) < 3 && Math.abs(sprite.x - mid) < 4) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        continue;
      }
      sprite.body.checkCollision.down = false;
      sprite.body.checkCollision.left = false;
      sprite.body.checkCollision.right = false;
      sprite.body.checkCollision.up = true;
    }
    run.prevFeet = feet;
  }

  function pulseUpgrade(time) {
    if (!bridge.playerUpgrade || bridge.playerUpgrade.kind !== "white" || !bridge.upgradeFrame) {
      return;
    }
    var glow = 0.72 + 0.28 * Math.abs(Math.sin((time || 0) / 140));
    bridge.upgradeFrame.setStrokeStyle(8, 0xffffff, glow);
  }

  function tick(scene, delta, time) {
    if (!bridge || bridge.activeFloor !== 6) {
      return;
    }
    if (VX.floor6Proving) {
      VX.floor6Proving.tick(scene, delta, time || 0);
    }
    supportPlatforms();
    pulseUpgrade(time || 0);
    refreshRack();
    var rotor = runtime && runtime.rotor;
    if (rotor) {
      var spin = bridge.boss && (bridge.boss.state === "run" || bridge.boss.state === "copter") ? 0.9 : 0.35;
      rotor.angle += delta * spin;
    }
    var lamp = runtime && runtime.antennaLamp;
    if (lamp) {
      var hot = runtime.antennaHot;
      lamp.setFillStyle(hot ? 0xfff3a0 : 0x3aa0ff, hot ? 1 : 0.35);
      lamp.setScale(hot ? 1.8 : 1);
    }
  }

  function destroyNodes(slot) {
    if (!slot || !slot.nodes) {
      return;
    }
    for (var i = 0; i < slot.nodes.length; i += 1) {
      if (slot.nodes[i] && slot.nodes[i].destroy) {
        slot.nodes[i].destroy();
      }
    }
    slot.nodes = [];
  }

  function exitSlot(slot) {
    if (!slot) {
      return;
    }
    if (slot.name && ATTACKS[slot.name] && ATTACKS[slot.name].exit) {
      ATTACKS[slot.name].exit(slot);
    }
    destroyNodes(slot);
    slot.name = "";
    slot.step = "";
    slot.timer = 0;
    slot.age = 0;
    slot.meta = null;
  }

  function exitAll() {
    var run = ensureRuntime();
    exitSlot(run.primary);
    exitSlot(run.secondary);
    run.antennaHot = false;
  }

  function phaseTable(phase) {
    if (phase === 2) {
      return {
        phase: 2,
        gap: C.ULTIMATE_GAP_2,
        attacks: ["laser", "rain", "claw", "summon"],
        overlap: false,
        color: C.ULTIMATE_COLOR_2,
        line: PHASE2_LINE
      };
    }
    if (phase === 3) {
      return {
        phase: 3,
        gap: C.ULTIMATE_GAP_3,
        attacks: ["zap", "claw", "laser", "rain", "summon"],
        overlap: true,
        color: C.ULTIMATE_COLOR_3,
        line: PHASE3_LINE
      };
    }
    return {
      phase: 1,
      gap: C.ULTIMATE_GAP_1,
      attacks: ["rain", "summon", "claw"],
      overlap: false,
      color: C.ULTIMATE_COLOR_1,
      line: ""
    };
  }

  function phaseFor(hp) {
    if (hp > 1000) {
      return 1;
    }
    if (hp > 500) {
      return 2;
    }
    return 3;
  }

  function noteSeen(name) {
    var boss = bridge.boss;
    if (!boss.seen) {
      boss.seen = { 1: [], 2: [], 3: [] };
    }
    var list = boss.seen[boss.phase] || [];
    if (list.indexOf(name) < 0) {
      list.push(name);
    }
    boss.seen[boss.phase] = list;
  }

  function pickName(exclude) {
    var boss = bridge.boss;
    var list = phaseTable(boss.phase).attacks;
    var guard = 0;
    var name = list[boss.cursor % list.length];
    boss.cursor += 1;
    while (exclude && name === exclude && guard < list.length) {
      name = list[boss.cursor % list.length];
      boss.cursor += 1;
      guard += 1;
    }
    return name;
  }

  function enterAttack(slot, name) {
    exitSlot(slot);
    slot.name = name;
    slot.step = "telegraph";
    slot.timer = C.ULTIMATE_TELEGRAPH_MS;
    slot.age = 0;
    slot.nodes = [];
    slot.meta = { hazards: [] };
    ATTACKS[name].enter(slot);
    noteSeen(name);
    var run = ensureRuntime();
    if (run.primary.name && run.secondary.name && run.primary.name !== run.secondary.name) {
      bridge.boss.overlapped = true;
      bridge.boss.overlapPair = [run.primary.name, run.secondary.name];
    }
  }

  function updateTimed(slot, delta, liveMs, onLive) {
    slot.age += delta;
    if (slot.step === "telegraph") {
      slot.timer -= delta;
      if (slot.timer <= 0) {
        slot.step = "live";
        slot.timer = liveMs;
        if (onLive) {
          onLive(slot);
        }
      }
      return false;
    }
    slot.timer -= delta;
    return slot.timer <= 0;
  }

  function playerBox() {
    var player = bridge.player;
    if (!player) {
      return null;
    }
    return {
      x: player.x - C.PLAYER_SIZE / 2,
      y: player.y - C.PLAYER_SIZE / 2,
      w: C.PLAYER_SIZE,
      h: C.PLAYER_SIZE
    };
  }

  function hitRect(rect) {
    var box = playerBox();
    if (!box || !rect) {
      return false;
    }
    return box.x < rect.x + rect.w && box.x + box.w > rect.x && box.y < rect.y + rect.h && box.y + box.h > rect.y;
  }

  function hurtOnce(slot, x, amount) {
    if (!slot.meta || slot.meta.hurt || slot.step !== "live") {
      return;
    }
    slot.meta.hurt = true;
    bridge.hurt(x, amount);
  }

  function rowOf(y) {
    if (y >= 900) {
      return 0;
    }
    if (y >= 820) {
      return 1;
    }
    if (y >= 740) {
      return 2;
    }
    return 3;
  }

  function platsInRow(row) {
    var plats = build().platforms;
    var list = [];
    for (var i = 0; i < plats.length; i += 1) {
      if (rowOf(plats[i].y) === row) {
        list.push(plats[i]);
      }
    }
    return list;
  }

  var ATTACKS = {
    rain: {
      enter: function (slot) {
        var scene = bridge.boss.root.scene;
        var xs = [3120, 3300, 3480];
        slot.meta.xs = xs;
        slot.meta.cubes = [];
        slot.meta.hazards = [];
        for (var i = 0; i < xs.length; i += 1) {
          var shadow = scene.add.ellipse(xs[i], C.GROUND_TOP - 4, 28, 10, 0x05070c, 0.55);
          shadow.setDepth(5);
          shadow.setName("rain-shadow");
          slot.nodes.push(shadow);
          slot.meta.hazards.push({ x: xs[i] - 16, y: 180, w: 32, h: C.GROUND_TOP - 180 });
        }
      },
      update: function (slot, delta) {
        return updateTimed(slot, delta, C.ULTIMATE_RAIN_MS, function () {
          var scene = bridge.boss.root.scene;
          for (var i = 0; i < slot.meta.xs.length; i += 1) {
            var cube = scene.add.image(slot.meta.xs[i], 180, "rain-cube");
            cube.setDepth(12);
            cube.setName("rain-cube");
            slot.nodes.push(cube);
            slot.meta.cubes.push(cube);
          }
        }) || (function () {
          var cubes = slot.meta.cubes || [];
          var hit = false;
          for (var i = 0; i < cubes.length; i += 1) {
            var cube = cubes[i];
            if (!cube || !cube.scene || slot.step !== "live") {
              continue;
            }
            cube.y += 460 * delta / 1000;
            if (!slot.meta.hurt && hitRect({ x: cube.x - 12, y: cube.y - 12, w: 24, h: 24 })) {
              hit = true;
            }
          }
          if (hit) {
            hurtOnce(slot, bridge.player.x, C.ULTIMATE_RAIN_DAMAGE);
          }
          return false;
        })();
      },
      exit: function () {}
    },
    summon: {
      enter: function (slot) {
        var scene = bridge.boss.root.scene;
        var n = 1 + (bridge.boss.summonN % 3);
        bridge.boss.summonN += 1;
        slot.meta.count = n;
        slot.meta.hazards = [];
        for (var i = 0; i < n; i += 1) {
          var x = 3720 + i * 70;
          var ring = scene.add.ellipse(x, C.GROUND_TOP - 6, 36, 12, 0x3aa0ff, 0.35);
          ring.setDepth(5);
          ring.setName("summon-mark");
          slot.nodes.push(ring);
        }
      },
      update: function (slot, delta) {
        return updateTimed(slot, delta, C.ULTIMATE_SUMMON_MS, function () {
          var scene = bridge.boss.root.scene;
          var n = slot.meta.count;
          for (var i = 0; i < n; i += 1) {
            var kind = SUMMON_KINDS[(bridge.boss.summonN + i) % SUMMON_KINDS.length];
            bridge.spawnRookie(scene, bridge.solidsGroup, {
              x: 3720 + i * 70,
              platformTop: C.GROUND_TOP,
              kind: kind,
              isBossClone: true,
              noRespawn: true
            });
            bridge.boss.summoned = (bridge.boss.summoned || 0) + 1;
            if (!bridge.boss.summonKinds) {
              bridge.boss.summonKinds = [];
            }
            bridge.boss.summonKinds.push(kind);
          }
          bridge.playSound("telegraph");
        });
      },
      exit: function () {}
    },
    claw: {
      enter: function (slot) {
        var rows = [0, 1, 2];
        var row = rows[bridge.boss.cursor % rows.length];
        var plats = platsInRow(row);
        slot.meta.row = row;
        slot.meta.plats = plats;
        slot.meta.hazards = [];
        var scene = bridge.boss.root.scene;
        for (var i = 0; i < plats.length; i += 1) {
          var plat = plats[i];
          var glow = scene.add.rectangle(plat.x + plat.w / 2, plat.y + 6, plat.w, 16, 0xfff3a0, 0.45);
          glow.setDepth(6);
          glow.setName("claw-row");
          slot.nodes.push(glow);
          slot.meta.hazards.push({ x: plat.x, y: plat.y - 36, w: plat.w, h: 48 });
        }
        bridge.playSound("telegraph");
      },
      update: function (slot, delta) {
        var done = updateTimed(slot, delta, C.ULTIMATE_CLAW_MS, null);
        if (slot.step === "live" && !slot.meta.hurt) {
          var feet = bridge.player && bridge.player.body ? bridge.player.body.bottom : 0;
          var plats = slot.meta.plats || [];
          for (var i = 0; i < plats.length; i += 1) {
            if (Math.abs(feet - plats[i].y) < 28 && bridge.player.x > plats[i].x - 8 && bridge.player.x < plats[i].x + plats[i].w + 8) {
              hurtOnce(slot, plats[i].x, C.ULTIMATE_CLAW_DAMAGE);
              break;
            }
          }
        }
        return done;
      },
      exit: function () {}
    },
    laser: {
      enter: function (slot) {
        var high = bridge.boss.laserFlip;
        bridge.boss.laserFlip = !high;
        var y = high ? 770 : C.GROUND_TOP - 18;
        slot.meta.y = y;
        slot.meta.hazards = [{
          x: bridge.arenaLeft(),
          y: y - 20,
          w: bridge.arenaRight() - bridge.arenaLeft(),
          h: 40
        }];
        var scene = bridge.boss.root.scene;
        var line = scene.add.rectangle((bridge.arenaLeft() + bridge.arenaRight()) / 2, y, bridge.arenaRight() - bridge.arenaLeft(), 2, 0xff4a4a, 0.95);
        line.setDepth(12);
        line.setName("laser-aim");
        slot.nodes.push(line);
        slot.meta.line = line;
        bridge.playSound("telegraph");
      },
      update: function (slot, delta) {
        return updateTimed(slot, delta, C.ULTIMATE_LASER_MS, function () {
          var scene = bridge.boss.root.scene;
          var y = slot.meta.y;
          var beam = scene.add.rectangle((bridge.arenaLeft() + bridge.arenaRight()) / 2, y, bridge.arenaRight() - bridge.arenaLeft(), 14, 0xff2a2a, 0.9);
          beam.setDepth(13);
          beam.setName("laser-beam");
          slot.nodes.push(beam);
          if (slot.meta.line) {
            slot.meta.line.setVisible(false);
          }
          bridge.playSound("zap");
        }) || (function () {
          if (slot.step === "live" && !slot.meta.hurt && hitRect(slot.meta.hazards[0])) {
            hurtOnce(slot, bridge.boss.x, C.ULTIMATE_LASER_DAMAGE);
          }
          return false;
        })();
      },
      exit: function () {}
    },
    zap: {
      enter: function (slot) {
        var scene = bridge.boss.root.scene;
        var plats = build().platforms;
        var targets = [];
        for (var i = 0; i < plats.length && targets.length < 4; i += 1) {
          if (rowOf(plats[i].y) === 3) {
            continue;
          }
          targets.push(plats[i]);
        }
        slot.meta.targets = targets;
        slot.meta.hazards = [];
        ensureRuntime().antennaHot = true;
        for (var n = 0; n < targets.length; n += 1) {
          var plat = targets[n];
          var mark = scene.add.circle(plat.x + plat.w / 2, plat.y - 8, 12, 0xfff3a0, 0.85);
          mark.setDepth(12);
          mark.setName("zap-mark");
          slot.nodes.push(mark);
          slot.meta.hazards.push({ x: plat.x + plat.w / 2 - 22, y: plat.y - 40, w: 44, h: 48 });
        }
        bridge.playSound("telegraph");
      },
      update: function (slot, delta) {
        return updateTimed(slot, delta, C.ULTIMATE_ZAP_MS, function () {
          var scene = bridge.boss.root.scene;
          var targets = slot.meta.targets || [];
          var bolt = scene.add.graphics();
          bolt.setDepth(14);
          bolt.setName("antenna-zap");
          var ax = build().arenaLeft + 36;
          for (var i = 0; i < targets.length; i += 1) {
            var x = targets[i].x + targets[i].w / 2;
            var y = targets[i].y - 8;
            bolt.lineStyle(3, 0xfff6c2, 1);
            bolt.beginPath();
            bolt.moveTo(ax, 430);
            bolt.lineTo(x, y);
            bolt.strokePath();
          }
          slot.nodes.push(bolt);
          bridge.playSound("zap");
          if (!slot.meta.hurt) {
            var hazards = slot.meta.hazards || [];
            for (var h = 0; h < hazards.length; h += 1) {
              if (hitRect(hazards[h])) {
                hurtOnce(slot, hazards[h].x, C.ULTIMATE_ZAP_DAMAGE);
                break;
              }
            }
          }
        });
      },
      exit: function () {
        if (runtime) {
          runtime.antennaHot = false;
        }
      }
    }
  };

  function updateSlot(slot, delta) {
    if (!slot || !slot.name || !ATTACKS[slot.name]) {
      return;
    }
    var done = ATTACKS[slot.name].update(slot, delta);
    if (done) {
      exitSlot(slot);
    }
  }

  function noteActive() {
    var boss = bridge.boss;
    var run = ensureRuntime();
    var n = (run.primary.name ? 1 : 0) + (run.secondary.name ? 1 : 0);
    if (n > (boss.maxActive || 0)) {
      boss.maxActive = n;
    }
  }

  function launchNext() {
    var boss = bridge.boss;
    boss.state = "fight";
    enterAttack(ensureRuntime().primary, pickName(null));
    bridge.playSound("telegraph");
  }

  function tickMode(scene, delta) {
    var boss = bridge.boss;
    var run = ensureRuntime();
    var table = phaseTable(boss.phase);
    if (boss.state === "intro") {
      if (!boss.spokeIntro) {
        boss.spokeIntro = true;
        boss.timer = C.ULTIMATE_INTRO_MS;
        boss.lastLine = INTRO_LINE;
        bridge.showSpeech(scene, boss.x, boss.y - C.ULTIMATE_H / 2, INTRO_LINE, "above");
      }
      boss.timer -= delta;
      if (boss.timer <= 0) {
        bridge.clearSpeech();
        boss.state = "gap";
        boss.timer = table.gap;
      }
      return;
    }
    if (boss.state === "phase") {
      boss.timer -= delta;
      boss.shakeX = Math.sin((boss.timer || 0) / 30) * 4;
      if (boss.timer <= 0) {
        boss.invuln = false;
        boss.shakeX = 0;
        bridge.clearSpeech();
        boss.state = "gap";
        boss.timer = 280;
      }
      return;
    }
    if (boss.state === "gap") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        launchNext();
      }
      return;
    }
    if (boss.state === "fight") {
      updateSlot(run.primary, delta);
      updateSlot(run.secondary, delta);
      if (table.overlap && run.primary.name && !run.secondary.name && run.primary.age >= C.ULTIMATE_OVERLAP_MS) {
        enterAttack(run.secondary, pickName(run.primary.name));
      }
      noteActive();
      if (!run.primary.name && !run.secondary.name) {
        boss.state = "gap";
        boss.timer = table.gap;
      }
    }
  }

  function beginPhase(phase) {
    var boss = bridge.boss;
    var scene = boss.root.scene;
    exitAll();
    var table = phaseTable(phase);
    boss.phase = phase;
    boss.glow = table.color;
    boss.cracks = phase;
    boss.cursor = 0;
    boss.maxActive = 0;
    boss.state = "phase";
    boss.timer = C.ULTIMATE_PHASE_MS;
    boss.invuln = true;
    if (table.line) {
      boss.lastLine = table.line;
      bridge.showSpeech(scene, boss.x, boss.y - C.ULTIMATE_H / 2, table.line, "above");
    }
  }

  function syncPhase() {
    var boss = bridge.boss;
    if (!boss.started || boss.beaten || boss.hp <= 0 || boss.state === "phase") {
      return;
    }
    var ending = boss.state === "shrink" || boss.state === "run" || boss.state === "copter" || boss.state === "brothers" || boss.state === "sunrise" || boss.state === "victory";
    if (ending) {
      return;
    }
    var next = phaseFor(boss.hp);
    if (next !== boss.phase) {
      beginPhase(next);
    }
  }

  function drawPincer(g, x, y, open, dir) {
    var spread = 10 + open * 16;
    g.lineStyle(4, 0xd5deea, 1);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dir * 18, y - spread);
    g.moveTo(x, y);
    g.lineTo(x + dir * 18, y + spread);
    g.strokePath();
  }

  function paintBoss(time) {
    var boss = bridge.boss;
    if (!boss || !boss.art) {
      return;
    }
    var g = boss.art;
    g.clear();
    var w = C.ULTIMATE_W;
    var h = C.ULTIMATE_H;
    var top = -h / 2;
    var pulse = boss.state === "phase" ? 0.45 + 0.4 * Math.abs(Math.sin((time || 0) / 80)) : 0.28;
    g.fillStyle(boss.glow || C.ULTIMATE_COLOR_1, pulse);
    g.fillRoundedRect(-w / 2 - 12, top - 12, w + 24, h + 24, 14);
    if (boss.flash > 0) {
      g.fillStyle(0xf4f6fb, 1);
    } else {
      g.fillStyle(0x8d97a8, 1);
    }
    g.fillRect(-w / 2, top, w, h);
    g.lineStyle(5, boss.glow || C.ULTIMATE_COLOR_1, 1);
    g.strokeRect(-w / 2, top, w, h);
    var bolts = [[-w / 2 + 14, top + 14], [w / 2 - 14, top + 14], [-w / 2 + 14, h / 2 - 14], [w / 2 - 14, h / 2 - 14]];
    for (var b = 0; b < bolts.length; b += 1) {
      g.fillStyle(0x4a5568, 1);
      g.fillCircle(bolts[b][0], bolts[b][1], 7);
      g.fillStyle(0xd5deea, 1);
      g.fillCircle(bolts[b][0], bolts[b][1], 3);
    }
    var gy = top + 52;
    g.fillStyle(0x10141c, 1);
    g.fillEllipse(-28, gy, 36, 26);
    g.fillEllipse(28, gy, 36, 26);
    g.fillRect(-16, gy - 4, 32, 8);
    g.fillStyle(boss.glow || C.ULTIMATE_COLOR_1, 0.95);
    g.fillEllipse(-28, gy, 18, 12);
    g.fillEllipse(28, gy, 18, 12);
    g.fillStyle(0xf7f8fb, 1);
    g.fillRect(-w / 2 + 8, 0, w - 16, h / 2 - 8);
    g.lineStyle(2, 0xc5ced8, 1);
    g.beginPath();
    g.moveTo(0, 6);
    g.lineTo(0, h / 2 - 16);
    g.strokePath();
    g.fillStyle(0xf0c14a, 1);
    g.fillCircle(0, h * 0.16, 6);
    g.fillCircle(0, h * 0.30, 6);
    g.lineStyle(3, 0x1a1020, 0.95);
    var cracks = boss.cracks || 1;
    var lines = [
      [-46, -150, -8, -88],
      [36, -140, 8, -70],
      [-54, -16, -6, 48],
      [42, 12, 6, 78],
      [-24, 50, 22, 120],
      [18, -96, 48, -24],
      [-36, 88, 12, 148]
    ];
    var count = cracks <= 1 ? 2 : cracks === 2 ? 4 : 7;
    for (var c = 0; c < count; c += 1) {
      g.beginPath();
      g.moveTo(lines[c][0], lines[c][1]);
      g.lineTo(lines[c][2], lines[c][3]);
      g.strokePath();
    }
    var run = ensureRuntime();
    var claw = run.primary && run.primary.name === "claw" ? run.primary : run.secondary && run.secondary.name === "claw" ? run.secondary : null;
    var open = claw && claw.step === "telegraph" ? 1 : 0.15;
    var reach = claw && claw.step === "live" ? 90 : 0;
    g.lineStyle(8, 0x6a7588, 1);
    g.beginPath();
    g.moveTo(-w / 2, -10);
    g.lineTo(-w / 2 - 36, 20);
    g.lineTo(-w / 2 - 70, 46);
    g.strokePath();
    drawPincer(g, -w / 2 - 70, 46, 0.2, -1);
    g.lineStyle(8, 0x6a7588, 1);
    g.beginPath();
    g.moveTo(w / 2, -24);
    g.lineTo(w / 2 + 40 + reach * 0.4, -8);
    g.lineTo(w / 2 + 78 + reach, 18);
    g.strokePath();
    drawPincer(g, w / 2 + 78 + reach, 18, open, 1);
    boss.root.x = boss.x + (boss.shakeX || 0);
    boss.root.y = boss.y;
    boss.root.setData("state", boss.state);
    boss.root.setData("hp", Math.max(0, Math.round(boss.hp)));
    boss.root.setData("phase", boss.phase);
  }

  function addBoss(scene) {
    VX.textures.makeProfessorTexture(scene);
    var layout = build();
    var homeX = layout.bossX;
    var y = C.GROUND_TOP - C.ULTIMATE_H / 2;
    var root = scene.add.container(homeX, y);
    root.setDepth(10);
    root.setName("boss");
    var art = scene.add.graphics();
    art.setName("ultimate-art");
    root.add(art);
    bridge.boss = {
      kind: "ultimate",
      root: root,
      art: art,
      x: homeX,
      y: y,
      homeX: homeX,
      homeY: y,
      w: C.ULTIMATE_W,
      h: C.ULTIMATE_H,
      maxHp: C.ULTIMATE_MAX_HP,
      hp: C.ULTIMATE_MAX_HP,
      phase: 1,
      glow: C.ULTIMATE_COLOR_1,
      cracks: 1,
      dir: 1,
      state: "asleep",
      timer: 0,
      started: false,
      beaten: false,
      shakeX: 0,
      wobble: 0,
      flash: 0,
      invuln: false,
      lastLine: "",
      spokeIntro: false,
      cursor: 0,
      summonN: 0,
      summoned: 0,
      summonKinds: [],
      seen: { 1: [], 2: [], 3: [] },
      overlapped: false,
      overlapPair: [],
      maxActive: 0,
      laserFlip: false,
      sun: 0,
      victoryShown: false,
      professorFree: false
    };
    paintBoss(0);
  }

  function quietSummons() {
    var list = bridge.rookies || [];
    for (var i = 0; i < list.length; i += 1) {
      var rookie = list[i];
      if (!rookie.isBossClone || rookie.state !== "live") {
        continue;
      }
      rookie.state = "wait";
      if (rookie.sprite) {
        rookie.sprite.setVisible(false);
        if (rookie.sprite.body) {
          rookie.sprite.body.enable = false;
        }
      }
    }
  }

  function beginDefeat(scene) {
    var boss = bridge.boss;
    if (!boss || boss.beaten || boss.kind !== "ultimate") {
      return;
    }
    boss.beaten = true;
    boss.invuln = true;
    boss.state = "shrink";
    boss.timer = C.ULTIMATE_SHRINK_MS;
    boss.shakeX = 0;
    boss.lastLine = DEFEAT_LINE;
    exitAll();
    quietSummons();
    bridge.hideBossBar();
    bridge.setMusicTrack("level");
    bridge.awardBoss(C.ULTIMATE_SCORE);
    bridge.floatText(scene, boss.x, boss.y - C.ULTIMATE_H / 2, "+" + C.ULTIMATE_SCORE, C.ENEMY_DAMAGE_COLOR, 20);
    bridge.playSound("bossDown");
    bridge.showSpeech(scene, boss.x, boss.y - 40, DEFEAT_LINE, "above");
  }

  function placeBrothers(p) {
    var run = ensureRuntime();
    var layout = build();
    var goal = layout.heliX - 100;
    for (var i = 0; i < run.brothers.length; i += 1) {
      var bro = run.brothers[i];
      var x = bro.fromX + (bro.toX - bro.fromX) * p;
      var y = C.GROUND_TOP - (1 - p) * 30 - Math.sin(p * Math.PI) * 90;
      bro.sprite.setPosition(x, y);
    }
    if (run.professor) {
      run.professor.x = Math.min(run.professor.x, goal);
    }
  }

  function tickEnding(scene, delta, time) {
    var boss = bridge.boss;
    var run = ensureRuntime();
    var layout = build();
    if (boss.state === "shrink") {
      boss.timer -= delta;
      var t = 1 - Math.max(0, boss.timer) / C.ULTIMATE_SHRINK_MS;
      boss.root.setScale(Math.max(0.18, 1 - t * 0.82));
      if (boss.timer <= 0) {
        boss.root.setVisible(false);
        run.professor.setVisible(true);
        run.professor.setPosition(boss.x, C.GROUND_TOP);
        boss.state = "run";
        boss.timer = C.ULTIMATE_RUN_MS;
        bridge.clearSpeech();
        bridge.playSound("escape");
      }
      return;
    }
    if (boss.state === "run") {
      boss.timer -= delta;
      var goal = layout.heliX - 110;
      var step = 260 * delta / 1000;
      if (run.professor.x < goal) {
        run.professor.x = Math.min(goal, run.professor.x + step);
      }
      if (boss.timer <= 0 || Math.abs(run.professor.x - goal) < 8) {
        run.professor.x = goal;
        boss.state = "copter";
        boss.timer = C.ULTIMATE_TALK_MS;
        boss.lastLine = COPTER_LINE;
        bridge.showSpeech(scene, run.professor.x, run.professor.y - 20, COPTER_LINE, "above");
      }
      return;
    }
    if (boss.state === "copter") {
      boss.timer -= delta;
      if (bridge.speech && run.professor) {
        bridge.speech.x = run.professor.x;
        bridge.speech.y = run.professor.y - 20;
      }
      if (boss.timer <= 0) {
        bridge.clearSpeech();
        boss.state = "brothers";
        boss.timer = C.ULTIMATE_TALK_MS;
        boss.lastLine = BROTHERS_LINE;
        spawnBrothers(scene);
        bridge.showSpeech(scene, layout.heliX, C.GROUND_TOP - 80, BROTHERS_LINE, "above");
        bridge.playSound("rescue");
      }
      return;
    }
    if (boss.state === "brothers") {
      boss.timer -= delta;
      var p = 1 - Math.max(0, boss.timer) / C.ULTIMATE_TALK_MS;
      placeBrothers(Math.max(0, Math.min(1, p)));
      if (boss.timer <= 0) {
        placeBrothers(1);
        bridge.clearSpeech();
        boss.state = "sunrise";
        boss.timer = C.ULTIMATE_SUN_MS;
        boss.sun = 0;
      }
      return;
    }
    if (boss.state === "sunrise") {
      boss.timer -= delta;
      boss.sun = 1 - Math.max(0, boss.timer) / C.ULTIMATE_SUN_MS;
      paintSky(boss.sun);
      if (boss.timer <= 0) {
        boss.sun = 1;
        paintSky(1);
        boss.state = "victory";
        if (!boss.victoryShown && bridge.showEnding) {
          boss.victoryShown = true;
          bridge.showEnding(scene);
        }
      }
      return;
    }
    if (time) {
      paintSky(boss.sun || 0);
    }
  }

  function spawnBrothers(scene) {
    var run = ensureRuntime();
    var layout = build();
    VX.textures.makeBlocksterTexture(scene);
    VX.textures.makeEdgeTexture(scene);
    VX.textures.makeQuadraTexture(scene);
    VX.textures.makeRhomboTexture(scene);
    var crew = [
      { key: "blockster", name: "Blockster" },
      { key: "edge", name: "Edge" },
      { key: "quadra", name: "Quadra" },
      { key: "rhombo", name: "Rhombo" }
    ];
    run.brothers = [];
    for (var i = 0; i < crew.length; i += 1) {
      var fromX = i < 2 ? layout.arenaLeft - 40 : layout.arenaRight + 40;
      var toX = layout.heliX - 40 + i * 28;
      var sprite = scene.add.image(fromX, C.GROUND_TOP - 20, crew[i].key);
      sprite.setOrigin(0.5, 1);
      sprite.setDepth(15);
      sprite.setName("brother-" + crew[i].key);
      run.brothers.push({ sprite: sprite, fromX: fromX, toX: toX, name: crew[i].name });
    }
  }

  function updateBoss(scene, delta, time) {
    var boss = bridge.boss;
    if (!boss || boss.kind !== "ultimate") {
      return;
    }
    if (boss.flash > 0) {
      boss.flash = Math.max(0, boss.flash - delta);
    }
    if (boss.beaten) {
      tickEnding(scene, delta, time || 0);
      paintBoss(time || 0);
      return;
    }
    if (boss.started && (boss.state === "asleep" || boss.state === "wait")) {
      boss.state = "intro";
    }
    if (boss.hp <= 0 && boss.started) {
      beginDefeat(scene);
      paintBoss(time || 0);
      return;
    }
    syncPhase();
    var left = Math.max(0, delta || 0);
    while (left > 0 && !boss.beaten) {
      var step = Math.min(100, left);
      left -= step;
      tickMode(scene, step);
      noteActive();
    }
    paintBoss(time || 0);
  }

  function bandFor(hitY) {
    var boss = bridge.boss;
    var top = boss.y - boss.h / 2;
    var rel = (hitY - top) / boss.h;
    if (rel < C.ULTIMATE_BAND_TOP) {
      return { mul: 2, tag: "2x!", name: "goggles" };
    }
    if (rel < C.ULTIMATE_BAND_MID) {
      return { mul: 1.5, tag: "1.5x!", name: "chest" };
    }
    return { mul: 1, tag: "", name: "coat" };
  }

  function baseDamage(kind) {
    if (kind === "shot") {
      if (bridge.hasRhombus) {
        return C.RHOMBUS_DAMAGE;
      }
      if (bridge.hasWave) {
        return C.WAVE_DAMAGE;
      }
      if (bridge.hasPlasma) {
        return C.PLASMA_DAMAGE;
      }
      return C.SHOT_DAMAGE;
    }
    if (bridge.hasFlail) {
      return C.FLAIL_DAMAGE;
    }
    if (bridge.hasOoze) {
      return C.OOZE_DAMAGE;
    }
    return C.PUNCH_DAMAGE;
  }

  function vulnerable() {
    var boss = bridge.boss;
    if (!boss || boss.kind !== "ultimate" || !boss.started || boss.beaten) {
      return false;
    }
    if (boss.invuln || boss.state === "phase") {
      return false;
    }
    if (boss.state === "shrink" || boss.state === "run" || boss.state === "copter" || boss.state === "brothers" || boss.state === "sunrise" || boss.state === "victory") {
      return false;
    }
    return true;
  }

  function damageUltimate(kind) {
    var boss = bridge.boss;
    if (!vulnerable()) {
      return false;
    }
    var hitY = kind === "shot" && boss.hitY != null ? boss.hitY : (bridge.player ? bridge.player.y : boss.y);
    var band = bandFor(hitY);
    var amount = Math.round(baseDamage(kind) * band.mul);
    if (bridge.scaleDamage) {
      amount = bridge.scaleDamage(amount);
    }
    var before = boss.hp;
    var dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    boss.flash = C.BOSS_FLASH_MS;
    boss.lastBand = band.name;
    var scene = boss.root.scene;
    bridge.showDamage(scene, boss.x, hitY, dealt, "enemy");
    if (band.tag) {
      bridge.floatText(scene, boss.x + 36, hitY - 16, band.tag, "#ffe08a", 18);
    }
    bridge.updateBossBar();
    if (boss.hp <= 0) {
      beginDefeat(scene);
      return dealt > 0;
    }
    var next = phaseFor(boss.hp);
    if (next !== boss.phase && boss.state !== "phase") {
      beginPhase(next);
    }
    return dealt > 0;
  }

  function activeNames() {
    var run = runtime;
    var names = [];
    if (run && run.primary && run.primary.name) {
      names.push(run.primary.name);
    }
    if (run && run.secondary && run.secondary.name) {
      names.push(run.secondary.name);
    }
    return names;
  }

  function hazardList() {
    var run = runtime;
    var list = [];
    var slots = run ? [run.primary, run.secondary] : [];
    for (var s = 0; s < slots.length; s += 1) {
      var meta = slots[s] && slots[s].meta;
      var hazards = meta && meta.hazards ? meta.hazards : [];
      for (var i = 0; i < hazards.length; i += 1) {
        list.push(hazards[i]);
      }
    }
    return list;
  }

  function safeClear(hazards) {
    var haven = build().haven;
    var box = {
      x: haven.x + haven.w / 2 - C.PLAYER_SIZE / 2,
      y: haven.y - C.PLAYER_SIZE,
      w: C.PLAYER_SIZE,
      h: C.PLAYER_SIZE
    };
    for (var i = 0; i < hazards.length; i += 1) {
      var rect = hazards[i];
      if (box.x < rect.x + rect.w && box.x + box.w > rect.x && box.y < rect.y + rect.h && box.y + box.h > rect.y) {
        return false;
      }
    }
    return true;
  }

  function snapshot() {
    var boss = bridge && bridge.boss;
    var run = runtime;
    var layout = build();
    var top = boss && boss.y != null ? boss.y - C.ULTIMATE_H / 2 : 0;
    var hazards = hazardList();
    return {
      platforms: layout.platforms.length,
      oneWay: layout.platforms.length,
      haven: layout.haven,
      melee: run ? run.melee : "fists",
      gun: run ? run.gun : "none",
      rackLocked: rackLocked(),
      rack: run && run.rack ? run.rack.map(function (item) {
        return { kind: item.kind, group: item.group, x: item.x, y: item.y };
      }) : [],
      bossState: boss && boss.kind === "ultimate" ? boss.state : "",
      bossHp: boss && boss.kind === "ultimate" ? boss.hp : 0,
      maxHp: boss && boss.kind === "ultimate" ? boss.maxHp : 0,
      phase: boss ? boss.phase : 0,
      glow: boss ? boss.glow : 0,
      cracks: boss ? boss.cracks : 0,
      invuln: !!(boss && boss.invuln),
      active: activeNames(),
      seen: boss && boss.seen ? boss.seen : { 1: [], 2: [], 3: [] },
      overlapped: !!(boss && boss.overlapped),
      overlapPair: boss && boss.overlapPair ? boss.overlapPair : [],
      maxActive: boss ? boss.maxActive || 0 : 0,
      summoned: boss ? boss.summoned || 0 : 0,
      summonKinds: boss && boss.summonKinds ? boss.summonKinds.slice() : [],
      lastLine: boss && boss.lastLine ? boss.lastLine : "",
      lastBand: boss && boss.lastBand ? boss.lastBand : "",
      sun: boss ? boss.sun || 0 : 0,
      hazards: hazards,
      safe: safeClear(hazards),
      bands: {
        goggles: { top: top, bottom: top + C.ULTIMATE_H * C.ULTIMATE_BAND_TOP, mul: 2 },
        chest: { top: top + C.ULTIMATE_H * C.ULTIMATE_BAND_TOP, bottom: top + C.ULTIMATE_H * C.ULTIMATE_BAND_MID, mul: 1.5 },
        coat: { top: top + C.ULTIMATE_H * C.ULTIMATE_BAND_MID, bottom: top + C.ULTIMATE_H, mul: 1 }
      }
    };
  }

  VX.floor6 = {
    install: install,
    build: build,
    reset: reset,
    draw: draw,
    spawn: spawn,
    tick: tick,
    addBoss: addBoss,
    updateBoss: updateBoss,
    beginDefeat: beginDefeat,
    damageUltimate: damageUltimate,
    equipMelee: equipMelee,
    equipGun: equipGun,
    tryRack: tryRack,
    tryRackFor: tryRackFor,
    syncFlail: syncFlail,
    snapshot: snapshot,
    paintGuest: function (time) {
      paintBoss(time || 0);
    },
    applyGuest: function (snap) {
      const scene = bridge && bridge.boss && bridge.boss.root ? bridge.boss.root.scene : null;
      paintBoss(scene && scene.time ? scene.time.now : 0);
      if (!scene) {
        return;
      }
      const hazards = snap && snap.hazards ? snap.hazards : [];
      while (guestHazards.length > hazards.length) {
        const extra = guestHazards.pop();
        if (extra && extra.destroy) {
          extra.destroy();
        }
      }
      for (let i = 0; i < hazards.length; i += 1) {
        const rect = hazards[i];
        if (!guestHazards[i]) {
          guestHazards[i] = scene.add.rectangle(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w, rect.h, 0xff4d6a, 0.28);
          guestHazards[i].setDepth(11);
          guestHazards[i].setName("guest-hazard");
        }
        guestHazards[i].setPosition(rect.x + rect.w / 2, rect.y + rect.h / 2);
        guestHazards[i].setSize(rect.w, rect.h);
        guestHazards[i].setVisible(true);
      }
    },
    bandFor: bandFor,
    HINT: HINT,
    RESCUED_TEXT: RESCUED_TEXT,
    CAT_LINES: CAT_LINES,
    LINES: {
      intro: INTRO_LINE,
      phase2: PHASE2_LINE,
      phase3: PHASE3_LINE,
      defeat: DEFEAT_LINE,
      copter: COPTER_LINE,
      brothers: BROTHERS_LINE
    }
  };
})();
