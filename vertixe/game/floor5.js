// Floor 5, the Cube Citadel. Layout, Crushers, the fortified wall,
// Titan Crusher, and the lines Professor Cube says when his escape breaks.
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
        { x: 6900, platformTop: G }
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
    run.crushers = [];
    for (let i = 0; i < layout.crushers.length; i += 1) {
      const x = layout.crushers[i];
      const homeY = C.GROUND_TOP - C.CRUSHER_HANG - C.CRUSHER_H / 2;
      const body = scene.add.rectangle(x, homeY, C.CRUSHER_W, C.CRUSHER_H, 0x3a4250, 1);
      body.setStrokeStyle(4, 0xc5ced8, 1);
      body.setDepth(6);
      body.setName("crusher");
      const lamp = scene.add.circle(x, homeY - C.CRUSHER_H / 2 + 10, 6, 0x5a1820, 1);
      lamp.setDepth(7);
      lamp.setName("crusher-lamp");
      run.crushers.push({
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

  function tickCrushers(delta, time) {
    const run = runtime;
    if (!run) {
      return;
    }
    for (let i = 0; i < run.crushers.length; i += 1) {
      const crusher = run.crushers[i];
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
      const star = scene.add.circle((i - 1) * 16, 0, 5, 0xffe08a, 1);
      star.setStrokeStyle(2, 0xfff6c2, 1);
      stars.add(star);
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
      arenaLeft: bridge.arenaLeft(),
      arenaRight: bridge.arenaRight(),
      vaultX: vaultX
    };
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
      const warn = boss.state === "slamWarn" || boss.state === "chargeWarn";
      const hot = warn && Math.floor((time || 0) / 90) % 2 === 0;
      boss.lamp.setFillStyle(hot || boss.state === "charge" ? 0xff4a3a : 0x5a1820, 1);
    }
    if (boss.stars) {
      boss.stars.setVisible(boss.state === "daze" && !boss.professorFree);
      boss.stars.setPosition(boss.x, boss.y - C.TITAN_H / 2 - 22);
      boss.stars.angle = ((time || 0) / 8) % 360;
    }
    boss.root.setData("state", boss.state);
    boss.root.setData("hp", Math.max(0, Math.round(boss.hp)));
  }

  function enterGap(next) {
    const boss = bridge.boss;
    boss.state = "gap";
    boss.timer = C.TITAN_GAP_MS;
    boss.nextAttack = next;
    boss.shakeX = 0;
    boss.wobble = 0;
    boss.y = boss.homeY;
    clearShock();
  }

  function clearShock() {
    const run = runtime;
    if (run && run.shock && run.shock.sprite) {
      run.shock.sprite.destroy();
      run.shock = null;
    }
  }

  function spawnShock(scene) {
    clearShock();
    const boss = bridge.boss;
    const dir = boss.dir < 0 ? -1 : 1;
    const y = C.GROUND_TOP - C.TITAN_SHOCK_H / 2;
    const wave = scene.add.rectangle(boss.x, y, C.TITAN_SHOCK_W, C.TITAN_SHOCK_H, 0xe23b3b, 0.92);
    wave.setStrokeStyle(2, 0xfff3a0, 0.9);
    wave.setDepth(8);
    wave.setName("titan-shock");
    ensureRuntime().shock = { sprite: wave, dir: dir, x: boss.x, hit: false };
  }

  function shockHitsPlayer() {
    const run = runtime;
    const shock = run && run.shock;
    const player = bridge.player;
    if (!shock || shock.hit || !player || !player.body) {
      return;
    }
    const feet = player.body.bottom;
    if (feet < C.GROUND_TOP - C.TITAN_SHOCK_H - 10) {
      return;
    }
    if (Math.abs(player.x - shock.x) > C.TITAN_SHOCK_W / 2 + C.PLAYER_SIZE / 2) {
      return;
    }
    shock.hit = true;
    bridge.hurt(shock.x, C.TITAN_SHOCK_DAMAGE);
  }

  function moveShock(delta) {
    const shock = runtime && runtime.shock;
    if (!shock || !shock.sprite) {
      return;
    }
    shock.x += shock.dir * C.TITAN_SHOCK_SPEED * delta / 1000;
    shock.sprite.x = shock.x;
    shockHitsPlayer();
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
    clearShock();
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
      return;
    }
    if (boss.state === "intro") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        boss.state = "slamWarn";
        boss.timer = C.TITAN_WARN_MS;
        boss.nextAttack = "slam";
        bridge.playSound("telegraph");
      }
      return;
    }
    if (boss.state === "gap") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        boss.state = boss.nextAttack === "charge" ? "chargeWarn" : "slamWarn";
        boss.timer = C.TITAN_WARN_MS;
        bridge.playSound("telegraph");
      }
      return;
    }
    if (boss.state === "slamWarn") {
      boss.timer -= delta;
      boss.shakeX = Math.sin((time || 0) / 20) * 5;
      if (boss.timer <= 0) {
        boss.state = "slam";
        boss.timer = C.TITAN_SLAM_MS;
        boss.shakeX = 0;
      }
      return;
    }
    if (boss.state === "slam") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / C.TITAN_SLAM_MS;
      boss.y = boss.homeY + (C.GROUND_TOP - C.TITAN_H / 2 - boss.homeY) * Math.min(1, t);
      if (boss.timer <= 0) {
        boss.y = C.GROUND_TOP - C.TITAN_H / 2;
        boss.state = "shock";
        boss.timer = C.TITAN_SHOCK_MS;
        const dx = bridge.player ? bridge.player.x - boss.x : 1;
        boss.dir = dx < 0 ? -1 : 1;
        spawnShock(scene);
        bridge.playSound("thud");
      }
      return;
    }
    if (boss.state === "shock") {
      boss.timer -= delta;
      moveShock(delta);
      if (boss.timer <= 0) {
        enterGap("charge");
      }
      return;
    }
    if (boss.state === "chargeWarn") {
      boss.timer -= delta;
      boss.shakeX = Math.sin((time || 0) / 16) * 6;
      if (boss.lamp) {
        boss.lamp.setFillStyle(0xff4a3a, 1);
      }
      const dx = bridge.player ? bridge.player.x - boss.x : boss.dir;
      if (Math.abs(dx) > 8) {
        boss.dir = dx < 0 ? -1 : 1;
      }
      if (boss.timer <= 0) {
        boss.state = "charge";
        boss.shakeX = 0;
        boss.hitPlayer = false;
        boss.y = boss.homeY;
      }
      return;
    }
    if (boss.state === "charge") {
      boss.x += boss.dir * C.TITAN_CHARGE_SPEED * delta / 1000;
      const limit = boss.dir < 0 ? boss.arenaLeft + C.TITAN_W / 2 : boss.arenaRight - C.TITAN_W / 2;
      const hitWall = boss.dir < 0 ? boss.x <= limit : boss.x >= limit;
      if (!boss.hitPlayer && bridge.player && Math.abs(bridge.player.x - boss.x) < (C.TITAN_W + C.PLAYER_SIZE) / 2 - 6 &&
          Math.abs(bridge.player.y - boss.y) < (C.TITAN_H + C.PLAYER_SIZE) / 2) {
        boss.hitPlayer = true;
        bridge.hurt(boss.x, C.TITAN_CHARGE_DAMAGE);
      }
      if (hitWall) {
        boss.x = limit;
        boss.state = "daze";
        boss.timer = C.TITAN_DAZE_MS;
        boss.shakeX = 0;
        if (boss.stars) {
          boss.stars.setVisible(true);
        }
        bridge.playSound("stuck");
      }
      return;
    }
    if (boss.state === "daze") {
      boss.timer -= delta;
      boss.wobble = Math.sin((time || 0) / 40) * 4;
      if (boss.timer <= 0 && boss.hp > 0 && !boss.beaten) {
        enterGap("slam");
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

  function damageTitan(kind) {
    const boss = bridge.boss;
    if (!boss || boss.kind !== "titan" || !boss.started || boss.beaten) {
      return false;
    }
    if (boss.state !== "daze") {
      return false;
    }
    let amount = C.PUNCH_DAMAGE;
    if (kind === "shot") {
      amount = C.RHOMBUS_DAMAGE;
    } else if (bridge.hasFlail) {
      amount = C.FLAIL_DAMAGE;
    }
    if (bridge.scaleDamage) {
      amount = bridge.scaleDamage(amount);
    }
    const before = boss.hp;
    const dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    boss.flash = C.BOSS_FLASH_MS;
    bridge.showDamage(boss.root.scene, boss.x, boss.y - C.TITAN_H / 2 - 8, dealt, "enemy");
    bridge.updateBossBar();
    if (boss.hp <= 0) {
      beginDefeat(boss.root.scene);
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
    return {
      crushers: crushers,
      wall: !!(run && run.wall && !run.wall.broken),
      wallBroken: !!(run && run.wall && run.wall.broken),
      prompt: run && run.wall && run.wall.label ? run.wall.label.text : "",
      bossState: boss && boss.kind === "titan" ? boss.state : "",
      bossHp: boss && boss.kind === "titan" ? boss.hp : 0,
      nextAttack: boss && boss.nextAttack ? boss.nextAttack : "",
      timer: boss ? boss.timer : 0,
      stars: !!(boss && boss.stars && boss.stars.visible),
      shock: !!(run && run.shock && run.shock.sprite && run.shock.sprite.visible),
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
    HINT: HINT,
    RESCUED_TEXT: RESCUED_TEXT,
    CAT_LINES: CAT_LINES,
    ESCAPE_LINES: ESCAPE_LINES
  };
})();
