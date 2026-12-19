// Floor 5, the Cube Citadel. Layout, Crushers, the fortified wall,
// Titan Crusher (hop, stepped ground wave, stuck after every third slam),
// and the lines Professor Cube says when his escape breaks.
// game.js calls floor5.install, then build / draw / spawn / tick / updateBoss.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config || !VX.textures) {
    throw new Error("Load config.js and textures.js before floor5.js.");
  }

  var C = VX.config;
  var bridge = null;
  var built = null;
  var runtime = null;

  var ESCAPE_LINES = [
    "Engage the Escape Jet—WAIT, why is it making toast?! Forget it, I'm running to the Transformation Core!",
    "Haha! Behold my Escape Pod! …Did I really forget to put batteries in it?! Retreat to Floor 6!",
    "No problem! Plan B: Teleport—*BZZZT*—ow! Fine, I'll just sprint into the Transformation Core myself!",
    "My Escape Rocket is out of fuel?! Who used it to go get snacks?! You haven't won yet, VertiXe—Floor 6 awaits!",
    "Initiating Emergency Escape—*CLUNK*—uh, the door fell off! Okay, tactical jog to the Transformation Core!"
  ];

  var CAT_LINES = [
    "This fortress is drafty. I live on the warm plate now.",
    "The red light blinks. I blink back.",
    "I knocked a bolt off the wall. On purpose.",
    "Steel floor: three stars. Needs a blanket.",
    "Meow-tress of the citadel."
  ];

  var HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Electric Flail: F\nBlack Rhombus Gun: hold E, 16 shots then a 1s reload     Pause: P or Esc     Mute: M     Music: N";
  var RESCUED_TEXT = "Cube fled to the Transformation Core!";
  var SPUTTER_MS = 700;
  var BREAK_MS = 480;
  var TALK_MS = 1600;
  var FLEE_MS = 900;

  function install(next) {
    bridge = next;
  }

  function ground(x, w, arena) {
    return {
      x: x,
      y: C.GROUND_TOP,
      w: w,
      h: C.WORLD_HEIGHT - C.GROUND_TOP,
      color: arena ? 0x1a1014 : 0x242830,
      lip: arena ? 0xe23b3b : 0x8d97a8,
      arena: !!arena
    };
  }

  function shelf(x, top, w) {
    return {
      x: x,
      y: top,
      w: w,
      h: 22,
      color: 0x2a303c,
      lip: 0xe23b3b,
      oneWay: true
    };
  }

  function makeLayout() {
    const G = C.GROUND_TOP;
    const high = G - 88;
    const door = 7600;
    const arenaLeft = door + C.BOSS_DOOR_W + 30;
    const arenaRight = arenaLeft + 1040;
    const liftX = arenaRight + 90;
    const world = liftX + 150;
    return {
      phase2: 2400,
      phase3: 4600,
      bossCp: 6900,
      door: door,
      arenaLeft: arenaLeft,
      arenaRight: arenaRight,
      liftX: liftX,
      world: world,
      wallX: 7180,
      high: high,
      solids: [
        ground(0, 7680),
        shelf(1180, high, 200),
        ground(7520, world - 7520, true)
      ],
      cabinets: [
        { x: 400, platformTop: G, kind: "heal" },
        { x: 1000, platformTop: G, kind: "flail" },
        { x: 1600, platformTop: G, kind: "upgrade" },
        { x: 2800, platformTop: G, kind: "ammo", ammo: 10 },
        { x: 3600, platformTop: G, kind: "rhombus" },
        { x: 5000, platformTop: G, kind: "heal" },
        { x: 6400, platformTop: G, kind: "ammo", ammo: 10 }
      ],
      rookies: [
        { x: 700, platformTop: G, kind: "junior" },
        { x: 1400, platformTop: G, kind: "power" },
        { x: 1900, platformTop: G, kind: "gear" },
        { x: 3000, platformTop: G, kind: "power-junior" },
        { x: 3800, platformTop: G, kind: "junior" },
        { x: 5200, platformTop: G, kind: "power" },
        { x: 6000, platformTop: G, kind: "gear" }
      ],
      checkpoints: [
        { x: 180, platformTop: G },
        { x: 2400, platformTop: G },
        { x: 4600, platformTop: G },
        { x: 6900, platformTop: G, arena: true }
      ],
      kittens: [
        { x: 1280, platformTop: high, spot: "shelf" },
        { x: 2200, platformTop: G, spot: "pillar" },
        { x: 3400, platformTop: G, spot: "laser" },
        { x: 5600, platformTop: G, spot: "vault" }
      ],
      hanging: [],
      gears: [],
      spikes: [
        { x: 2050, w: 40 },
        { x: 4900, w: 40 }
      ],
      crushers: [1100, 2500, 4300, 6200],
      lasers: [1800, 4100, 5900]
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
  }

  function blankRuntime() {
    return {
      crushers: [],
      lasers: [],
      lights: [],
      wall: null,
      flail: null,
      stars: null,
      shock: null,
      gadget: null,
      vault: null
    };
  }

  function ensureRuntime() {
    if (!runtime) {
      runtime = blankRuntime();
    }
    return runtime;
  }

  function draw(scene) {
    const layout = build();
    const g = scene.add.graphics();
    g.setDepth(0);
    g.setName("citadel-backdrop");
    g.fillStyle(0x0c0e14, 1);
    g.fillRect(0, 0, layout.world, C.WORLD_HEIGHT);
    g.fillStyle(0x1a1e28, 1);
    for (let x = 0; x < layout.world; x += 160) {
      g.fillRect(x, 40, 28, C.GROUND_TOP - 40);
      g.fillStyle(0x3a2418, 1);
      g.fillRect(x + 10, 40, 8, C.GROUND_TOP - 40);
      g.fillStyle(0x1a1e28, 1);
    }
    g.fillStyle(0x2a303c, 0.9);
    for (let x = 80; x < layout.world; x += 320) {
      g.fillRoundedRect(x, 120, 70, 46, 4);
      g.lineStyle(2, 0x6a7384, 0.8);
      g.strokeRoundedRect(x, 120, 70, 46, 4);
    }
    const run = ensureRuntime();
    run.lights = [];
    for (let i = 0; i < 14; i += 1) {
      const x = 180 + i * 520;
      const lamp = scene.add.circle(x, 86, 8, 0xe23b3b, 0.95);
      lamp.setDepth(1);
      lamp.setName("warning-light");
      run.lights.push(lamp);
    }
  }

  function spawn(scene) {
    const layout = build();
    const run = ensureRuntime();
    VX.textures.makeRhombusGun(scene);
    VX.textures.makeRhombusBolt(scene);
    run.crushers = placeCrushers(scene, layout.crushers);
    run.lasers = [];
    for (let i = 0; i < layout.lasers.length; i += 1) {
      const x = layout.lasers[i];
      const beam = scene.add.rectangle(x, 640, 6, 280, 0xe23b3b, 0.45);
      beam.setDepth(2);
      beam.setName("security-laser");
      run.lasers.push(beam);
    }
    const flail = scene.add.graphics();
    flail.setDepth(11);
    flail.setName("electric-flail");
    flail.setVisible(false);
    run.flail = flail;
    addWall(scene, layout);
    const title = scene.add.text(48, 790, "CUBE CITADEL", {
      fontFamily: C.FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#e23b3b"
    });
    title.setDepth(5);
    title.setName("floor-title");
    const note = scene.add.text(48, 822, "Crushers drop when you pass under them. The Electric Flail breaks the wall.", {
      fontFamily: C.FONT,
      fontSize: "16px",
      color: "#d5deea"
    });
    note.setDepth(5);
    note.setName("floor-note");
    scene.add.text(860, 790, "CRUSHERS", {
      fontFamily: C.FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#ffb086"
    }).setDepth(4);
  }

  function addWall(scene, layout) {
    const w = 48;
    const h = 250;
    const x = layout.wallX;
    const y = C.GROUND_TOP - h;
    const visual = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x2a3140);
    visual.setStrokeStyle(4, 0xe23b3b, 0.95);
    visual.setDepth(6);
    visual.setName("fortress-wall");
    const cracks = scene.add.graphics();
    cracks.setPosition(x + w / 2, y + h / 2);
    cracks.setDepth(7);
    cracks.lineStyle(2, 0xffb086, 0.9);
    cracks.beginPath();
    cracks.moveTo(-8, -40);
    cracks.lineTo(4, -10);
    cracks.lineTo(-6, 20);
    cracks.lineTo(8, 60);
    cracks.strokePath();
    cracks.setName("fortress-cracks");
    const label = scene.add.text(x + w / 2, y - 28, "Fortified wall\nElectric Flail smashes it", {
      fontFamily: C.FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffb086",
      align: "center"
    });
    label.setOrigin(0.5, 1);
    label.setDepth(7);
    label.setName("fortress-prompt");
    const body = bridge.solidsGroup.create(x + w / 2, y + h / 2, bridge.textureFor(scene, 0x2a3140));
    body.setDisplaySize(w, h);
    body.refreshBody();
    body.setVisible(false);
    scene.physics.add.collider(bridge.player, body);
    bridge.dynamicSolids.push({ x: x, y: y, w: w, h: h, gate: true });
    ensureRuntime().wall = {
      x: x,
      y: y,
      w: w,
      h: h,
      visual: visual,
      cracks: cracks,
      label: label,
      body: body,
      broken: false
    };
  }

  function breakWall(scene) {
    const wall = ensureRuntime().wall;
    if (!wall || wall.broken) {
      return false;
    }
    wall.broken = true;
    bridge.puzzleSolved = true;
    if (wall.body) {
      wall.body.destroy();
      wall.body = null;
    }
    if (wall.visual) {
      wall.visual.setVisible(false);
    }
    if (wall.cracks) {
      wall.cracks.setVisible(false);
    }
    if (wall.label) {
      wall.label.setText("WALL OPEN");
      wall.label.setColor("#ffe08a");
    }
    const solids = bridge.dynamicSolids;
    for (let i = solids.length - 1; i >= 0; i -= 1) {
      if (solids[i].gate) {
        solids.splice(i, 1);
      }
    }
    bridge.playSound("break");
    bridge.floatText(scene, wall.x + wall.w / 2, wall.y + 40, "Wall smashed!", "#ffe08a", 18);
    return true;
  }

  function tryWall(scene) {
    const wall = runtime && runtime.wall;
    if (!wall || wall.broken || !bridge.hasFlail || !bridge.punchOverlaps) {
      return false;
    }
    const cx = wall.x + wall.w / 2;
    const cy = wall.y + wall.h / 2;
    if (!bridge.punchOverlaps(cx, cy, wall.w / 2, wall.h / 2)) {
      return false;
    }
    return breakWall(scene);
  }

  function playerUnder(crusher) {
    const player = bridge.player;
    if (!player) {
      return false;
    }
    return Math.abs(player.x - crusher.x) < C.CRUSHER_W / 2 + 12;
  }

  function crusherHits(crusher) {
    const player = bridge.player;
    if (!player || !player.body || crusher.struck) {
      return;
    }
    const halfW = C.CRUSHER_W / 2;
    const halfH = C.CRUSHER_H / 2;
    const overlapX = Math.abs(player.x - crusher.x) < C.PLAYER_SIZE / 2 + halfW - 4;
    const overlapY = Math.abs(player.y - crusher.y) < C.PLAYER_SIZE / 2 + halfH - 4;
    if (!overlapX || !overlapY) {
      return;
    }
    crusher.struck = true;
    bridge.hurt(crusher.x, C.CRUSHER_DAMAGE);
  }

  function paintCrusher(crusher, time) {
    crusher.body.setPosition(crusher.x, crusher.y);
    crusher.lamp.setPosition(crusher.x, crusher.y - C.CRUSHER_H / 2 + 10);
    const warn = crusher.state === "warn" || crusher.state === "drop";
    const flash = warn && Math.floor((time || 0) / 80) % 2 === 0;
    crusher.body.setFillStyle(flash ? 0x8a3030 : 0x3a4250, 1);
    crusher.lamp.setFillStyle(warn ? 0xff4a3a : 0x5a1820, 1);
    if (crusher.state === "warn") {
      crusher.body.x = crusher.x + Math.sin((time || 0) / 30) * 3;
    }
    crusher.body.setData("state", crusher.state);
  }

  function placeCrushers(scene, xs) {
    const list = [];
    for (let i = 0; i < xs.length; i += 1) {
      const x = xs[i];
      const homeY = C.GROUND_TOP - C.CRUSHER_HANG - C.CRUSHER_H / 2;
      const body = scene.add.rectangle(x, homeY, C.CRUSHER_W, C.CRUSHER_H, 0x3a4250, 1);
      body.setStrokeStyle(4, 0xc5ced8, 1);
      body.setDepth(6);
      body.setName("crusher");
      const lamp = scene.add.circle(x, homeY - C.CRUSHER_H / 2 + 10, 6, 0x5a1820, 1);
      lamp.setDepth(7);
      lamp.setName("crusher-lamp");
      list.push({
        x: x,
        y: homeY,
        homeY: homeY,
        body: body,
        lamp: lamp,
        state: "up",
        timer: 0,
        struck: false
      });
    }
    return list;
  }

  function tickCrusherList(list, delta, time) {
    if (!list) {
      return;
    }
    for (let i = 0; i < list.length; i += 1) {
      const crusher = list[i];
      if (crusher.state === "up") {
        if (playerUnder(crusher)) {
          crusher.state = "warn";
          crusher.timer = C.CRUSHER_WARN_MS;
          crusher.struck = false;
          bridge.playSound("telegraph");
        }
      } else if (crusher.state === "warn") {
        crusher.timer -= delta;
        if (crusher.timer <= 0) {
          crusher.state = "drop";
        }
      } else if (crusher.state === "drop") {
        crusher.y += C.CRUSHER_DROP_SPEED * delta / 1000;
        const floorY = C.GROUND_TOP - C.CRUSHER_H / 2;
        if (crusher.y >= floorY) {
          crusher.y = floorY;
          crusher.state = "down";
          crusher.timer = C.CRUSHER_REST_MS;
          bridge.playSound("thud");
        }
        crusherHits(crusher);
      } else if (crusher.state === "down") {
        crusherHits(crusher);
        crusher.timer -= delta;
        if (crusher.timer <= 0) {
          crusher.state = "rise";
        }
      } else if (crusher.state === "rise") {
        crusher.y -= C.CRUSHER_RISE_SPEED * delta / 1000;
        if (crusher.y <= crusher.homeY) {
          crusher.y = crusher.homeY;
          crusher.state = "up";
          crusher.struck = false;
        }
      }
      paintCrusher(crusher, time || 0);
    }
  }

  function tickCrushers(delta, time) {
    const run = runtime;
    if (!run) {
      return;
    }
    tickCrusherList(run.crushers, delta, time);
  }

  function tickLasers(time) {
    const run = runtime;
    if (!run || !run.lasers) {
      return;
    }
    const pulse = 0.25 + 0.45 * Math.abs(Math.sin((time || 0) / 180));
    for (let i = 0; i < run.lasers.length; i += 1) {
      run.lasers[i].setAlpha(pulse);
    }
    if (run.lights) {
      for (let i = 0; i < run.lights.length; i += 1) {
        const on = Math.floor(((time || 0) / 280) + i) % 2 === 0;
        run.lights[i].setAlpha(on ? 1 : 0.25);
      }
    }
  }

  function syncFlail(extend) {
    const run = runtime;
    const flail = run && run.flail;
    if (!flail) {
      return;
    }
    if (!bridge.hasFlail || !bridge.player) {
      flail.setVisible(false);
      return;
    }
    flail.setVisible(true);
    flail.clear();
    const player = bridge.player;
    const dir = (extend > 0 && bridge.punchFacing < 0) || (extend <= 0 && bridge.facing < 0) ? -1 : 1;
    const reach = (C.PLAYER_SIZE / 2 + 18) + (C.FLAIL_BONUS_RANGE + 16) * Math.max(extend, 0.35);
    const x0 = player.x + dir * (C.PLAYER_SIZE / 2 + 4);
    const y0 = player.y;
    const x1 = player.x + dir * reach;
    const y1 = player.y + 4;
    flail.lineStyle(2, 0xd5deea, 0.95);
    for (let i = 1; i <= 4; i += 1) {
      const t = i / 5;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      flail.strokeCircle(x, y, 4);
    }
    flail.fillStyle(0xc5ced8, 1);
    flail.fillCircle(x1, y1, 9);
    flail.fillStyle(0xe23b3b, 1);
    for (let s = 0; s < 6; s += 1) {
      const a = (Math.PI * 2 * s) / 6;
      const sx = x1 + Math.cos(a) * 8;
      const sy = y1 + Math.sin(a) * 8;
      flail.fillTriangle(
        sx + Math.cos(a) * 6,
        sy + Math.sin(a) * 6,
        x1 + Math.cos(a + 0.4) * 8,
        y1 + Math.sin(a + 0.4) * 8,
        x1 + Math.cos(a - 0.4) * 8,
        y1 + Math.sin(a - 0.4) * 8
      );
    }
    flail.lineStyle(2, 0xfff3a0, 0.95);
    for (let b = 0; b < 3; b += 1) {
      const flip = b % 2 === 0 ? 1 : -1;
      flail.beginPath();
      flail.moveTo(x1 - dir * 6, y1);
      flail.lineTo(x1 + dir * 4, y1 - 10 * flip);
      flail.lineTo(x1 + dir * 2, y1 + 4 * flip);
      flail.lineTo(x1 + dir * 14, y1 - 12 * flip);
      flail.strokePath();
    }
  }

  function tick(scene, delta, time) {
    if (!bridge || bridge.activeFloor !== 5) {
      return;
    }
    tickCrushers(delta, time);
    tickLasers(time);
  }

  function markZap(rookie) {
    if (!rookie || !rookie.sprite || !rookie.sprite.scene) {
      return;
    }
    rookie.zapMs = C.FLAIL_STUN_MS;
    rookie.stun = Math.max(rookie.stun || 0, C.FLAIL_STUN_MS);
    const scene = rookie.sprite.scene;
    if (rookie.zap) {
      rookie.zap.destroy();
    }
    const bolt = scene.add.graphics();
    bolt.setDepth(13);
    bolt.setName("flail-zap");
    bolt.lineStyle(2, 0xfff3a0, 1);
    bolt.beginPath();
    bolt.moveTo(rookie.sprite.x - 12, rookie.sprite.y - 8);
    bolt.lineTo(rookie.sprite.x - 2, rookie.sprite.y + 2);
    bolt.lineTo(rookie.sprite.x + 2, rookie.sprite.y - 6);
    bolt.lineTo(rookie.sprite.x + 14, rookie.sprite.y + 8);
    bolt.strokePath();
    rookie.zap = bolt;
    scene.time.delayedCall(C.FLAIL_STUN_MS, function () {
      if (rookie.zap) {
        rookie.zap.destroy();
        rookie.zap = null;
      }
    });
  }

  function grantCabinet(scene, kind, x, y) {
    if (kind === "flail") {
      bridge.hasFlail = true;
      bridge.floatText(scene, x, y, "Electric Flail", "#fff3a0");
      bridge.playSound("upgrade");
      syncFlail(1);
      return true;
    }
    if (kind === "rhombus") {
      bridge.hasRhombus = true;
      bridge.hasGun = false;
      bridge.hasWave = false;
      bridge.hasPlasma = false;
      VX.textures.makeRhombusGun(scene);
      if (bridge.gunIcon) {
        bridge.gunIcon.setTexture("rhombus-gun");
      }
      const gained = bridge.addAmmo(C.RHOMBUS_START_AMMO);
      if (bridge.armLoaded) {
        bridge.armLoaded();
      }
      bridge.showAmmoHud();
      if (bridge.applyTouchVisibility) {
        bridge.applyTouchVisibility();
      }
      bridge.floatText(scene, x, y, "Black Rhombus Gun", "#d5deea");
      if (gained > 0) {
        bridge.floatText(scene, x, y - 22, "+" + gained + " ammo", "#f4f6fb");
      }
      bridge.playSound("pickup");
      return true;
    }
    return false;
  }

  function fireRhombus(scene) {
    if (!bridge.hasRhombus) {
      return false;
    }
    const player = bridge.player;
    const dir = bridge.facing < 0 ? -1 : 1;
    const x = player.x + dir * (C.PLAYER_SIZE / 2 + C.RHOMBUS_W);
    const bolt = scene.add.image(x, player.y, "rhombus-bolt");
    bolt.setDepth(9);
    bolt.setName("rhombus-shot");
    bridge.shots.push({
      sprite: bolt,
      vx: dir * C.RHOMBUS_SPEED,
      life: C.RHOMBUS_LIFE_MS,
      damage: C.RHOMBUS_DAMAGE,
      rhombus: true
    });
    bridge.playSound("shot");
    return true;
  }

  function addBoss(scene) {
    VX.textures.makeProfessorTexture(scene);
    const homeX = (bridge.arenaLeft() + bridge.arenaRight()) / 2;
    const y = C.GROUND_TOP - C.TITAN_H / 2;
    const root = scene.add.container(homeX, y);
    root.setDepth(10);
    root.setName("boss");
    const plate = scene.add.rectangle(0, C.TITAN_H / 2 - 12, C.TITAN_W + 16, 22, 0x1a1e28);
    const body = scene.add.rectangle(0, -4, C.TITAN_W, C.TITAN_H - 16, 0x3a4250);
    body.setStrokeStyle(4, 0x10141c);
    const lamp = scene.add.circle(0, -C.TITAN_H / 2 + 16, 8, 0x5a1820);
    lamp.setName("titan-lamp");
    const dome = scene.add.circle(0, -C.TITAN_H / 2 + 6, 22, 0x10141c, 0.94);
    dome.setStrokeStyle(3, 0xe23b3b, 0.9);
    const professor = scene.add.image(0, -C.TITAN_H / 2 + 2, "professor");
    root.add([plate, body, lamp, dome, professor]);
    const stars = scene.add.container(homeX, y - C.TITAN_H / 2 - 18);
    stars.setDepth(12);
    stars.setVisible(false);
    stars.setName("titan-stars");
    for (let i = 0; i < 3; i += 1) {
      stars.add(makeStar(scene, (i - 1) * 18, 0));
    }
    const vaultX = bridge.arenaRight() - 70;
    const vault = scene.add.rectangle(vaultX, C.GROUND_TOP - 70, 36, 140, 0x141820);
    vault.setStrokeStyle(3, 0xe23b3b, 0.9);
    vault.setDepth(5);
    vault.setName("vault-door");
    scene.add.text(vaultX, C.GROUND_TOP - 150, "FLOOR 6", {
      fontFamily: C.FONT,
      fontSize: "12px",
      fontStyle: "bold",
      color: "#ffb086"
    }).setOrigin(0.5, 1).setDepth(5);
    ensureRuntime().stars = stars;
    ensureRuntime().vault = vault;
    bridge.boss = {
      kind: "titan",
      root: root,
      body: body,
      lamp: lamp,
      professor: professor,
      stars: stars,
      x: homeX,
      y: y,
      homeX: homeX,
      homeY: y,
      w: C.TITAN_W,
      h: C.TITAN_H,
      maxHp: C.TITAN_MAX_HP,
      hp: C.TITAN_MAX_HP,
      dir: -1,
      state: "asleep",
      timer: 0,
      nextAttack: "slam",
      started: false,
      beaten: false,
      shakeX: 0,
      wobble: 0,
      flash: 0,
      professorFree: false,
      lastLine: "",
      hitPlayer: false,
      slamCount: 0,
      hopMark: 0,
      hopFromX: homeX,
      hopToX: homeX,
      hopMs: 0,
      shockElapsed: 0,
      arenaLeft: bridge.arenaLeft(),
      arenaRight: bridge.arenaRight(),
      vaultX: vaultX
    };
  }

  function makeStar(scene, x, y) {
    const g = scene.add.graphics();
    g.fillStyle(0xffe08a, 1);
    g.fillTriangle(x, y - 8, x + 2.4, y - 1.4, x - 2.4, y - 1.4);
    g.fillTriangle(x + 8, y, x + 1.4, y - 2.4, x + 1.4, y + 2.4);
    g.fillTriangle(x, y + 8, x + 2.4, y + 1.4, x - 2.4, y + 1.4);
    g.fillTriangle(x - 8, y, x - 1.4, y - 2.4, x - 1.4, y + 2.4);
    g.fillStyle(0xfff6c2, 1);
    g.fillCircle(x, y, 1.7);
    return g;
  }

  function hopReach() {
    return C.TITAN_W / 2 + C.TITAN_WAVE_W * C.TITAN_WAVE_HEIGHTS.length + C.TITAN_HOP_MARGIN;
  }

  function pickHopX(boss) {
    const reach = hopReach();
    let left = boss.arenaLeft + reach;
    let right = boss.arenaRight - reach;
    if (right - left < 80) {
      const mid = (boss.arenaLeft + boss.arenaRight) / 2;
      left = mid - 40;
      right = mid + 40;
    }
    const spots = [left, (left + right) / 2, right];
    let mark = ((boss.hopMark || 0) + 1) % spots.length;
    let target = spots[mark];
    if (Math.abs(target - boss.x) < C.TITAN_HOP_MIN_SEP) {
      mark = (mark + 1) % spots.length;
      target = spots[mark];
    }
    boss.hopMark = mark;
    return target;
  }

  function beginHop() {
    const boss = bridge.boss;
    boss.state = "hop";
    boss.hopFromX = boss.x;
    boss.hopToX = pickHopX(boss);
    boss.hopMs = C.TITAN_HOP_MS;
    boss.timer = C.TITAN_HOP_MS;
    boss.dir = boss.hopToX < boss.x ? -1 : 1;
    boss.y = boss.homeY;
    boss.shakeX = 0;
    boss.wobble = 0;
    boss.nextAttack = "slam";
    clearShock();
    clearCracks();
    hideStuck();
  }

  function waveLayout(boss) {
    const width = C.TITAN_WAVE_W;
    const heights = C.TITAN_WAVE_HEIGHTS;
    const blocks = [];
    const half = C.TITAN_W / 2;
    for (let s = 0; s < 2; s += 1) {
      const side = s === 0 ? -1 : 1;
      for (let i = 0; i < heights.length; i += 1) {
        const near = boss.x + side * (half + i * width);
        const far = boss.x + side * (half + (i + 1) * width);
        const lo = Math.min(near, far);
        const hi = Math.max(near, far);
        const clipLo = Math.max(lo, boss.arenaLeft);
        const clipHi = Math.min(hi, boss.arenaRight);
        if (clipHi - clipLo < 8) {
          continue;
        }
        blocks.push({
          side: side,
          index: i,
          x: (clipLo + clipHi) / 2,
          w: clipHi - clipLo,
          h: heights[i],
          lo: clipLo,
          hi: clipHi
        });
      }
    }
    return blocks;
  }

  function sideSpans(blocks) {
    const spans = [];
    for (let s = 0; s < 2; s += 1) {
      const side = s === 0 ? -1 : 1;
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i < blocks.length; i += 1) {
        if (blocks[i].side !== side) {
          continue;
        }
        if (blocks[i].lo < lo) {
          lo = blocks[i].lo;
        }
        if (blocks[i].hi > hi) {
          hi = blocks[i].hi;
        }
      }
      if (hi > lo) {
        spans.push({ lo: lo, hi: hi, side: side });
      }
    }
    return spans;
  }

  function traceCrack(g, lo, hi, salt) {
    let x = lo;
    let flip = salt;
    g.beginPath();
    g.moveTo(lo, C.GROUND_TOP - 1);
    while (x < hi) {
      x += 16;
      const y = C.GROUND_TOP - 1 + (flip % 2 === 0 ? -7 : 5);
      g.lineTo(Math.min(x, hi), y);
      flip += 1;
    }
    g.strokePath();
  }

  function ensureCracks(scene) {
    const run = ensureRuntime();
    if (run.cracks && run.cracks.scene) {
      return run.cracks;
    }
    const g = scene.add.graphics();
    g.setDepth(7);
    g.setName("titan-cracks");
    g.setVisible(false);
    run.cracks = g;
    return g;
  }

  function paintCracks(scene, time) {
    const boss = bridge.boss;
    if (!boss || !scene) {
      return;
    }
    const g = ensureCracks(scene);
    const blocks = waveLayout(boss);
    const spans = sideSpans(blocks);
    g.clear();
    g.setVisible(spans.length > 0);
    const pulse = 0.62 + 0.38 * Math.abs(Math.sin((time || 0) / 70));
    let left = 0;
    let right = 0;
    for (let i = 0; i < spans.length; i += 1) {
      const span = spans[i];
      const w = span.hi - span.lo;
      if (span.side < 0) {
        left = w;
      } else {
        right = w;
      }
      g.fillStyle(0xff2418, 0.34 * pulse);
      g.fillRect(span.lo, C.GROUND_TOP - 12, w, 16);
      g.lineStyle(6, 0xff1c12, 0.55 * pulse);
      traceCrack(g, span.lo, span.hi, 0);
      g.lineStyle(2, 0xfff0a0, 0.95 * pulse);
      traceCrack(g, span.lo, span.hi, 1);
    }
    const run = ensureRuntime();
    run.crackLeft = left;
    run.crackRight = right;
  }

  function clearCracks() {
    const run = runtime;
    if (!run) {
      return;
    }
    if (run.cracks) {
      run.cracks.clear();
      run.cracks.setVisible(false);
    }
    run.crackLeft = 0;
    run.crackRight = 0;
  }

  function ensureStuck(scene) {
    const run = ensureRuntime();
    if (run.stuckCover && run.stuckCover.scene) {
      return run;
    }
    const cover = scene.add.rectangle(0, C.GROUND_TOP + 30, C.TITAN_W + 36, 60, 0x1a1014, 1);
    cover.setDepth(11);
    cover.setVisible(false);
    cover.setName("titan-stuck-cover");
    const lip = scene.add.rectangle(0, C.GROUND_TOP + 3, C.TITAN_W + 36, 6, 0xe23b3b, 1);
    lip.setDepth(12);
    lip.setVisible(false);
    lip.setName("titan-stuck-lip");
    const cracks = scene.add.graphics();
    cracks.setDepth(13);
    cracks.setVisible(false);
    cracks.setName("titan-stuck-cracks");
    run.stuckCover = cover;
    run.stuckLip = lip;
    run.stuckCracks = cracks;
    return run;
  }

  function paintStuck(time) {
    const boss = bridge.boss;
    const scene = boss && boss.root ? boss.root.scene : null;
    if (!boss || !scene) {
      return;
    }
    const run = ensureStuck(scene);
    run.stuckCover.setPosition(boss.x, C.GROUND_TOP + 30);
    run.stuckCover.setVisible(true);
    run.stuckLip.setPosition(boss.x, C.GROUND_TOP + 3);
    run.stuckLip.setVisible(true);
    const g = run.stuckCracks;
    g.clear();
    g.setVisible(true);
    const pulse = 0.7 + 0.3 * Math.abs(Math.sin((time || 0) / 80));
    const half = C.TITAN_W / 2 + 28;
    g.fillStyle(0xff2a18, 0.4 * pulse);
    g.fillRect(boss.x - half, C.GROUND_TOP - 8, half * 2, 12);
    g.lineStyle(3, 0xff3a18, pulse);
    g.beginPath();
    g.moveTo(boss.x - half, C.GROUND_TOP);
    g.lineTo(boss.x - 36, C.GROUND_TOP - 8);
    g.lineTo(boss.x - 8, C.GROUND_TOP + 2);
    g.lineTo(boss.x + 18, C.GROUND_TOP - 9);
    g.lineTo(boss.x + half, C.GROUND_TOP);
    g.strokePath();
    g.lineStyle(2, 0xfff0a0, 0.85 * pulse);
    g.beginPath();
    g.moveTo(boss.x - half + 10, C.GROUND_TOP - 1);
    g.lineTo(boss.x - 20, C.GROUND_TOP - 6);
    g.lineTo(boss.x + 12, C.GROUND_TOP - 2);
    g.lineTo(boss.x + half - 8, C.GROUND_TOP - 7);
    g.strokePath();
  }

  function hideStuck() {
    const run = runtime;
    if (!run) {
      return;
    }
    if (run.stuckCover) {
      run.stuckCover.setVisible(false);
    }
    if (run.stuckLip) {
      run.stuckLip.setVisible(false);
    }
    if (run.stuckCracks) {
      run.stuckCracks.clear();
      run.stuckCracks.setVisible(false);
    }
  }

  function enterDaze() {
    const boss = bridge.boss;
    boss.state = "daze";
    boss.timer = C.TITAN_DAZE_MS;
    boss.y = boss.homeY + C.TITAN_STUCK_SINK;
    if (boss.root) {
      boss.root.y = boss.y;
    }
    boss.shakeX = 0;
    boss.wobble = 0;
    if (boss.stars) {
      boss.stars.setVisible(true);
    }
    paintStuck(0);
    bridge.playSound("stuck");
  }

  function paintTitan(time) {
    const boss = bridge.boss;
    if (!boss || boss.kind !== "titan" || !boss.root) {
      return;
    }
    if (!boss.professorFree) {
      boss.root.x = boss.x + boss.shakeX;
      boss.root.y = boss.y;
      boss.root.angle = boss.wobble;
      if (boss.flash > 0) {
        boss.body.setFillStyle(0xf4f6fb);
      } else if (boss.state === "daze") {
        boss.body.setFillStyle(0x6a7384);
      } else {
        boss.body.setFillStyle(0x3a4250);
      }
      const warn = boss.state === "slamWarn";
      const hot = warn && Math.floor((time || 0) / 90) % 2 === 0;
      boss.lamp.setFillStyle(hot ? 0xff4a3a : 0x5a1820, 1);
    }
    if (boss.stars) {
      const overhead = (boss.state === "daze" ? boss.homeY : boss.y) - C.TITAN_H / 2 - 28;
      boss.stars.setVisible(boss.state === "daze" && !boss.professorFree);
      boss.stars.setPosition(boss.x, overhead);
      boss.stars.angle = ((time || 0) / 8) % 360;
    }
    if (!boss.professorFree && boss.state === "daze") {
      paintStuck(time || 0);
    } else if (!boss.professorFree) {
      hideStuck();
    }
    if (!boss.professorFree && boss.state === "slamWarn" && boss.root.scene) {
      paintCracks(boss.root.scene, time || 0);
    }
    boss.root.setData("state", boss.state);
    boss.root.setData("hp", Math.max(0, Math.round(boss.hp)));
  }

  function enterGap() {
    const boss = bridge.boss;
    boss.state = "gap";
    boss.timer = C.TITAN_GAP_MS;
    boss.nextAttack = "hop";
    boss.shakeX = 0;
    boss.wobble = 0;
    boss.y = boss.homeY;
    clearShock();
    clearCracks();
  }

  function clearShock() {
    const run = runtime;
    const shock = run && run.shock;
    if (!shock) {
      return;
    }
    const blocks = shock.blocks || [];
    for (let i = 0; i < blocks.length; i += 1) {
      if (blocks[i].root) {
        blocks[i].root.destroy();
      }
    }
    if (shock.mask) {
      shock.mask.destroy();
    }
    run.shock = null;
  }

  function blockMotion(index, elapsed) {
    const start = index * C.TITAN_WAVE_STAGGER_MS;
    const t = elapsed - start;
    const rise = C.TITAN_WAVE_RISE_MS;
    const hold = C.TITAN_WAVE_HOLD_MS;
    const sink = C.TITAN_WAVE_SINK_MS;
    if (t <= 0) {
      return { p: 0, phase: "wait" };
    }
    if (t < rise) {
      const u = t / rise;
      return { p: 1 - (1 - u) * (1 - u), phase: "rise" };
    }
    if (t < rise + hold) {
      return { p: 1, phase: "hold" };
    }
    if (t < rise + hold + sink) {
      return { p: 1 - (t - rise - hold) / sink, phase: "sink" };
    }
    return { p: 0, phase: "done" };
  }

  function spawnShock(scene) {
    clearShock();
    const boss = bridge.boss;
    const spec = waveLayout(boss);
    const blocks = [];
    for (let i = 0; i < spec.length; i += 1) {
      const item = spec[i];
      const root = scene.add.container(item.x, C.GROUND_TOP + item.h);
      root.setDepth(8);
      root.setName("titan-wave");
      root.setVisible(false);
      const body = scene.add.rectangle(0, -item.h / 2, item.w, item.h, 0x243044, 1);
      body.setStrokeStyle(4, 0xff3a18, 1);
      const vein = scene.add.rectangle(0, -item.h * 0.62, Math.max(8, item.w - 18), Math.max(8, item.h * 0.28), 0xff4a22, 0.95);
      const rim = scene.add.rectangle(0, -item.h + 5, Math.max(8, item.w - 10), 6, 0xffd27a, 1);
      root.add([body, vein, rim]);
      root.setData("p", 0);
      root.setData("phase", "wait");
      root.setData("index", item.index);
      root.setData("side", item.side);
      item.root = root;
      blocks.push(item);
    }
    const mid = (boss.arenaLeft + boss.arenaRight) / 2;
    const span = boss.arenaRight - boss.arenaLeft;
    const mask = scene.add.rectangle(mid, C.GROUND_TOP + 100, span + 4, 200, 0x1a1014, 1);
    mask.setDepth(9);
    mask.setName("titan-wave-mask");
    ensureRuntime().shock = { blocks: blocks, mask: mask, elapsed: 0 };
  }

  function placeBlock(block, motion) {
    const p = motion.p;
    block.root.y = C.GROUND_TOP + (1 - p) * block.h;
    block.root.setVisible(p > 0.04);
    block.root.setData("p", p);
    block.root.setData("phase", motion.phase);
  }

  function blockHitsPlayer(block, p) {
    const player = bridge.player;
    if (!player || !player.body || p <= 0.08) {
      return false;
    }
    const visH = block.h * p;
    const rectX = block.x;
    const rectY = C.GROUND_TOP - visH / 2;
    const overlapX = Math.abs(player.x - rectX) < C.PLAYER_SIZE / 2 + block.w / 2 - 2;
    const overlapY = Math.abs(player.y - rectY) < C.PLAYER_SIZE / 2 + visH / 2 - 2;
    if (!overlapX || !overlapY) {
      return false;
    }
    return launchFromShock(block.x);
  }

  function launchFromShock(fromX) {
    const player = bridge.player;
    const scene = player.scene;
    const before = scene.children.list.length;
    const yBefore = player.y;
    bridge.hurt(fromX, C.TITAN_SHOCK_DAMAGE);
    if (scene.children.list.length > before && player.y === yBefore && player.body) {
      player.setVelocityY(C.TITAN_KNOCK_UP);
      return true;
    }
    return false;
  }

  function moveShock() {
    const shock = runtime && runtime.shock;
    if (!shock || !shock.blocks) {
      return;
    }
    const elapsed = shock.elapsed || 0;
    let launched = false;
    for (let i = 0; i < shock.blocks.length; i += 1) {
      const block = shock.blocks[i];
      const motion = blockMotion(block.index, elapsed);
      placeBlock(block, motion);
      const live = motion.phase === "rise" || motion.phase === "hold";
      if (!launched && live && blockHitsPlayer(block, motion.p)) {
        launched = true;
      }
    }
  }

  function pickLine(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function beginDefeat(scene) {
    const boss = bridge.boss;
    if (!boss || boss.beaten || boss.kind !== "titan") {
      return;
    }
    boss.beaten = true;
    boss.state = "sputter";
    boss.timer = SPUTTER_MS;
    boss.shakeX = 0;
    boss.wobble = 0;
    boss.y = boss.homeY;
    clearShock();
    clearCracks();
    hideStuck();
    if (boss.stars) {
      boss.stars.setVisible(false);
    }
    bridge.hideBossBar();
    bridge.setMusicTrack("level");
    bridge.awardBoss(C.TITAN_SCORE);
    bridge.floatText(scene, boss.x, boss.y - C.TITAN_H, "+" + C.TITAN_SCORE, C.ENEMY_DAMAGE_COLOR, 20);
    bridge.playSound("bossDown");
    bridge.popProfessor(scene);
    boss.professor.setDepth(14);
    boss.professor.setPosition(boss.x, C.GROUND_TOP - 70);
    const gadget = scene.add.rectangle(boss.x, C.GROUND_TOP - 96, 28, 16, 0x8d97a8, 1);
    gadget.setStrokeStyle(2, 0xe23b3b, 1);
    gadget.setDepth(13);
    gadget.setName("escape-gadget");
    ensureRuntime().gadget = gadget;
    bridge.playSound("sputter");
  }

  function updateBoss(scene, delta, time) {
    const boss = bridge.boss;
    if (!boss || boss.kind !== "titan") {
      return;
    }
    if (boss.flash > 0) {
      boss.flash = Math.max(0, boss.flash - delta);
    }
    paintTitan(time || 0);
    if (boss.state === "asleep" || boss.state === "wait") {
      boss.slamCount = 0;
      boss.y = boss.homeY;
      boss.shakeX = 0;
      boss.wobble = 0;
      clearShock();
      clearCracks();
      hideStuck();
      return;
    }
    if (boss.state === "charge" || boss.state === "chargeWarn") {
      beginHop();
    }
    if (boss.state === "intro") {
      boss.slamCount = 0;
      boss.timer -= delta;
      if (boss.timer <= 0) {
        beginHop();
      }
      return;
    }
    if (boss.state === "hop") {
      boss.timer -= delta;
      const total = boss.hopMs || C.TITAN_HOP_MS;
      const t = Math.max(0, Math.min(1, 1 - Math.max(0, boss.timer) / total));
      boss.x = boss.hopFromX + (boss.hopToX - boss.hopFromX) * t;
      boss.y = boss.homeY - Math.sin(t * Math.PI) * C.TITAN_HOP_H;
      if (boss.timer <= 0) {
        boss.x = boss.hopToX;
        boss.y = boss.homeY;
        boss.state = "slamWarn";
        boss.timer = C.TITAN_WARN_MS;
        boss.shakeX = 0;
        paintCracks(scene, time || 0);
        bridge.playSound("telegraph");
      }
      return;
    }
    if (boss.state === "gap") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        beginHop();
      }
      return;
    }
    if (boss.state === "slamWarn") {
      boss.timer -= delta;
      const warnT = Math.max(0, Math.min(1, 1 - Math.max(0, boss.timer) / C.TITAN_WARN_MS));
      boss.y = boss.homeY - Math.sin(warnT * Math.PI * 0.5) * C.TITAN_WARN_LIFT;
      boss.shakeX = Math.sin((time || 0) / 22) * 4;
      if (boss.timer <= 0) {
        boss.state = "slam";
        boss.timer = C.TITAN_SLAM_MS;
        boss.shakeX = 0;
        clearCracks();
      }
      return;
    }
    if (boss.state === "slam") {
      boss.timer -= delta;
      const t = Math.max(0, Math.min(1, 1 - Math.max(0, boss.timer) / C.TITAN_SLAM_MS));
      const fromY = boss.homeY - C.TITAN_WARN_LIFT;
      boss.y = fromY + (boss.homeY - fromY) * t;
      if (boss.timer <= 0) {
        boss.y = boss.homeY;
        boss.slamCount = (boss.slamCount || 0) + 1;
        boss.state = "shock";
        boss.timer = C.TITAN_SHOCK_MS;
        boss.shockElapsed = 0;
        boss.shakeX = 0;
        clearCracks();
        spawnShock(scene);
        bridge.playSound("thud");
        if (window.VertiXe.fx) {
          window.VertiXe.fx.slam(scene);
        }
      }
      return;
    }
    if (boss.state === "shock") {
      boss.timer -= delta;
      boss.shockElapsed = (boss.shockElapsed || 0) + delta;
      if (runtime && runtime.shock) {
        runtime.shock.elapsed = boss.shockElapsed;
      }
      moveShock();
      if (boss.timer <= 0) {
        clearShock();
        if ((boss.slamCount || 0) >= 3) {
          enterDaze();
        } else {
          enterGap();
        }
      }
      return;
    }
    if (boss.state === "daze") {
      boss.timer -= delta;
      boss.y = boss.homeY + C.TITAN_STUCK_SINK;
      boss.wobble = Math.sin((time || 0) / 50) * 2;
      if (boss.timer <= 0 && boss.hp > 0 && !boss.beaten) {
        boss.slamCount = 0;
        beginHop();
      }
      return;
    }
    if (boss.state === "sputter") {
      boss.timer -= delta;
      const gadget = runtime && runtime.gadget;
      if (gadget) {
        gadget.angle = Math.sin((time || 0) / 40) * 18;
        gadget.setPosition(boss.professor.x, boss.professor.y - 28);
      }
      if (boss.timer <= 0) {
        boss.state = "broke";
        boss.timer = BREAK_MS;
        bridge.playSound("break");
        if (gadget) {
          gadget.setFillStyle(0x5a1820, 1);
        }
      }
      return;
    }
    if (boss.state === "broke") {
      boss.timer -= delta;
      const gadget = runtime && runtime.gadget;
      if (gadget) {
        gadget.angle += delta * 0.4;
        gadget.setAlpha(Math.max(0, gadget.alpha - delta / BREAK_MS));
      }
      if (boss.timer <= 0) {
        boss.state = "talk";
        boss.timer = TALK_MS;
        boss.lastLine = pickLine(ESCAPE_LINES);
        if (gadget) {
          gadget.setVisible(false);
        }
        bridge.showSpeech(scene, boss.professor.x, boss.professor.y - 20, boss.lastLine, "above");
      }
      return;
    }
    if (boss.state === "talk") {
      boss.timer -= delta;
      if (bridge.speech && boss.professor) {
        bridge.speech.x = boss.professor.x;
        bridge.speech.y = boss.professor.y - 20;
      }
      if (boss.timer <= 0) {
        bridge.clearSpeech();
        boss.state = "flee";
        boss.timer = FLEE_MS;
        bridge.playSound("escape");
      }
      return;
    }
    if (boss.state === "flee") {
      boss.timer -= delta;
      const goal = boss.vaultX;
      const step = 280 * delta / 1000;
      if (boss.professor.x < goal) {
        boss.professor.x = Math.min(goal, boss.professor.x + step);
      } else {
        boss.professor.x = Math.max(goal, boss.professor.x - step);
      }
      if (boss.timer <= 0 || Math.abs(boss.professor.x - goal) < 8) {
        boss.state = "gone";
        boss.professor.setVisible(false);
        if (bridge.openLift) {
          bridge.openLift();
        }
      }
    }
  }

  function titanCanDamage(boss) {
    if (!boss || boss.kind !== "titan" || !boss.started || boss.beaten) {
      return false;
    }
    return boss.state !== "sputter" && boss.state !== "broke" && boss.state !== "talk" && boss.state !== "flee" && boss.state !== "gone";
  }

  function damageTitan(kind) {
    const boss = bridge.boss;
    if (!titanCanDamage(boss)) {
      return false;
    }
    const stuck = boss.state === "daze";
    let amount = C.PUNCH_DAMAGE;
    if (kind === "shot") {
      amount = C.RHOMBUS_DAMAGE;
    } else if (bridge.hasFlail) {
      amount = C.FLAIL_DAMAGE;
    }
    if (stuck) {
      amount *= 2;
    }
    if (bridge.scaleDamage) {
      amount = bridge.scaleDamage(amount);
    }
    const before = boss.hp;
    const dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    boss.flash = C.BOSS_FLASH_MS;
    const scene = boss.root.scene;
    if (stuck) {
      const popY = boss.y - C.TITAN_H / 2 - 36;
      bridge.floatText(scene, boss.x, popY, String(dealt), "#ffe08a", 20);
      bridge.floatText(scene, boss.x + 28, popY - 20, "2x!", "#ffe08a", 18);
    } else {
      bridge.showDamage(scene, boss.x, boss.y - C.TITAN_H / 2 - 8, dealt, "enemy");
    }
    bridge.updateBossBar();
    if (boss.hp <= 0) {
      beginDefeat(scene);
    }
    return dealt > 0;
  }

  function snapshot() {
    const boss = bridge && bridge.boss;
    const run = runtime;
    const crushers = [];
    if (run && run.crushers) {
      for (let i = 0; i < run.crushers.length; i += 1) {
        const crusher = run.crushers[i];
        crushers.push({
          x: crusher.x,
          y: Math.round(crusher.y),
          homeY: crusher.homeY,
          state: crusher.state
        });
      }
    }
    const blocks = [];
    if (run && run.shock && run.shock.blocks) {
      for (let i = 0; i < run.shock.blocks.length; i += 1) {
        const block = run.shock.blocks[i];
        blocks.push({
          index: block.index,
          side: block.side,
          x: block.x,
          w: block.w,
          h: block.h,
          lo: block.lo,
          hi: block.hi,
          p: block.root ? block.root.getData("p") || 0 : 0,
          phase: block.root ? block.root.getData("phase") || "wait" : "wait"
        });
      }
    }
    return {
      crushers: crushers,
      wall: !!(run && run.wall && !run.wall.broken),
      wallBroken: !!(run && run.wall && run.wall.broken),
      prompt: run && run.wall && run.wall.label ? run.wall.label.text : "",
      bossState: boss && boss.kind === "titan" ? boss.state : "",
      bossHp: boss && boss.kind === "titan" ? boss.hp : 0,
      maxHp: boss && boss.kind === "titan" ? boss.maxHp : 0,
      slamCount: boss && boss.slamCount ? boss.slamCount : 0,
      nextAttack: boss && boss.nextAttack ? boss.nextAttack : "",
      timer: boss ? boss.timer : 0,
      stars: !!(boss && boss.stars && boss.stars.visible),
      shock: blocks.length > 0,
      blocks: blocks,
      cracks: !!(run && run.cracks && run.cracks.visible),
      crackLeft: run && run.crackLeft ? run.crackLeft : 0,
      crackRight: run && run.crackRight ? run.crackRight : 0,
      sunk: boss && boss.homeY != null ? boss.y - boss.homeY : 0,
      lastLine: boss && boss.lastLine ? boss.lastLine : "",
      gapMs: C.TITAN_GAP_MS,
      dazeMs: C.TITAN_DAZE_MS
    };
  }

  VX.floor5 = {
    install: install,
    build: build,
    reset: reset,
    draw: draw,
    spawn: spawn,
    tick: tick,
    addBoss: addBoss,
    updateBoss: updateBoss,
    beginDefeat: beginDefeat,
    damageTitan: damageTitan,
    grantCabinet: grantCabinet,
    fireRhombus: fireRhombus,
    tryWall: tryWall,
    syncFlail: syncFlail,
    markZap: markZap,
    snapshot: snapshot,
    paintGuest: function (time) {
      paintTitan(time || 0);
      paintCracks(bridge && bridge.player ? bridge.player.scene : null, time || 0);
    },
    applyGuest: function (snap) {
      const scene = bridge && bridge.player ? bridge.player.scene : null;
      if (!snap) {
        paintTitan(0);
        return;
      }
      if (snap.shock && scene) {
        if (!runtime || !runtime.shock) {
          spawnShock(scene);
        }
        const blocks = runtime && runtime.shock ? runtime.shock.blocks : [];
        const rows = snap.blocks || [];
        for (let i = 0; i < blocks.length && i < rows.length; i += 1) {
          placeBlock(blocks[i], { p: rows[i].p || 0, phase: rows[i].phase || "wait" });
        }
      } else if ((!snap.shock) && runtime && runtime.shock) {
        clearShock();
      }
      paintTitan(0);
      paintCracks(scene, 0);
    },
    placeCrushers: placeCrushers,
    tickCrusherList: tickCrusherList,
    HINT: HINT,
    RESCUED_TEXT: RESCUED_TEXT,
    CAT_LINES: CAT_LINES,
    ESCAPE_LINES: ESCAPE_LINES
  };
})();
