// Floor 4, the Mutation Facility. Layout, bounce pads, DNA keys, Power Juniors,
// Mutant Prime, and the lines Professor Cube and Rhombo say.
// game.js calls floor4.install, then build / draw / spawn / tick / updateBoss.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config || !VX.textures) {
    throw new Error("Load config.js and textures.js before floor4.js.");
  }

  var C = VX.config;
  var bridge = null;
  var built = null;
  var runtime = null;

  var DRILL_LINES = [
    "AHA! Behold my Mega Drill! Wait—why is the floor getting closer?! WRONG WAY!!",
    "Sigh… who put the 'UP' button upside down?! Hold on, let me back out of the basement!",
    "Totally meant to do that! Just checking the downstairs plumbing! NOW up to Floor 5!",
    "Oops, left it in reverse! Don't laugh, VertiXe—genius is messy!",
    "Not again! Note to self: label 'CEILING' and 'FLOOR' in MUCH bigger letters!"
  ];

  var RHOMBO_LINES = [
    "Thanks, VertiXe! I was ONE punch away from breaking this cage myself… okay, maybe twelve punches.",
    "Finally! Do you know how hard it is to flex in a tiny glowing box?",
    "Awesome job! Lead the way—if there's a wall in front of us, I call dibs on smashing it!",
    "Whoo! That mutant goo smelled like gym socks and pickles. Let's get out of here!",
    "You're the best, bro! Tell Professor Cube I'm keeping the purple—it looks way better on me."
  ];

  var CAT_LINES = [
    "This vat is warm. I live here now.",
    "The goo smells like pickles. I still sat in it.",
    "Bounce pad: five stars. Would nap again.",
    "I knocked a test tube over. On purpose.",
    "Meow-tation complete."
  ];

  var HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Bounce pads launch you\nOoze Gloves: F     Wave Gun: 12 shots, then a 1s reload     Pause: P or Esc";
  var TALK_MS = 2600;
  var RESCUED_TEXT = "Rhombo rescued!";
  var DRILL_DOWN_MS = 700;
  var DRILL_POP_MS = 480;
  var DRILL_TALK_MS = 2400;
  var DRILL_UP_MS = 800;

  function install(next) {
    bridge = next;
  }

  function ground(x, w, arena) {
    return {
      x: x,
      y: C.GROUND_TOP,
      w: w,
      h: C.WORLD_HEIGHT - C.GROUND_TOP,
      color: arena ? 0x143028 : 0x1c3328,
      lip: arena ? 0x7dffb2 : 0x3d8f62,
      arena: !!arena
    };
  }

  function shelf(x, top, w) {
    return {
      x: x,
      y: top,
      w: w,
      h: 22,
      color: 0x1a4030,
      lip: 0x7dff9a,
      oneWay: true
    };
  }

  function makeLayout() {
    const G = C.GROUND_TOP;
    const high = G - 200;
    const door = 8880;
    const arenaLeft = door + C.BOSS_DOOR_W + 30;
    const arenaRight = arenaLeft + 1100;
    const liftX = arenaRight + 90;
    const world = liftX + 150;
    const arenaGroundX = door - 80;
    const g1End = 2460;
    const g2Start = 2540;
    const g2End = 5260;
    const g3Start = 5340;
    return {
      phase2: 2700,
      phase3: 5600,
      bossCp: 8200,
      door: door,
      arenaLeft: arenaLeft,
      arenaRight: arenaRight,
      liftX: liftX,
      world: world,
      gateX: 8480,
      high: high,
      solids: [
        ground(0, g1End),
        shelf(1020, high, 170),
        shelf(1680, high, 150),
        ground(g2Start, g2End - g2Start),
        shelf(3380, high, 170),
        ground(g3Start, arenaGroundX - g3Start + 16),
        shelf(6360, high, 170),
        ground(arenaGroundX, world - arenaGroundX, true)
      ],
      cabinets: [
        { x: 360, platformTop: G, kind: "heal" },
        { x: 520, platformTop: G, kind: "upgrade" },
        { x: 1240, platformTop: G, kind: "ooze" },
        { x: 2100, platformTop: G, kind: "ammo", ammo: 8 },
        { x: 3000, platformTop: G, kind: "wave" },
        { x: 4400, platformTop: G, kind: "ammo", ammo: 8 },
        { x: 5900, platformTop: G, kind: "heal" },
        { x: 7600, platformTop: G, kind: "ammo", ammo: 8 }
      ],
      rookies: [
        { x: 760, platformTop: G, kind: "power-junior" },
        { x: 980, platformTop: G, kind: "junior" },
        { x: 1500, platformTop: G, kind: "power-junior" },
        { x: 2050, platformTop: G, kind: "power-junior" },
        { x: 3200, platformTop: G, kind: "power-junior" },
        { x: 3600, platformTop: G, kind: "junior" },
        { x: 4100, platformTop: G, kind: "power-junior" },
        { x: 4900, platformTop: G, kind: "power-junior" },
        { x: 6000, platformTop: G, kind: "power-junior" },
        { x: 7000, platformTop: G, kind: "power-junior" },
        { x: 7700, platformTop: G, kind: "power-junior" }
      ],
      checkpoints: [
        { x: 200, platformTop: G },
        { x: 2700, platformTop: G },
        { x: 5600, platformTop: G },
        { x: 8200, platformTop: G, arena: true }
      ],
      // One spot is chosen each run. The first sits on a bounce-pad shelf.
      kittens: [
        { x: 1755, platformTop: high, bounce: true, spot: "pad" },
        { x: 2100, platformTop: G, spot: "tube" },
        { x: 4700, platformTop: G, spot: "vat" },
        { x: 7300, platformTop: G, spot: "crack" }
      ],
      hanging: [],
      gears: [],
      spikes: [
        { x: 1320, w: 48 },
        { x: 3900, w: 48 },
        { x: 5100, w: 44 },
        { x: 6800, w: 48 }
      ],
      pads: [
        { x: 1105, top: G, w: 72 },
        { x: 1755, top: G, w: 72 },
        { x: 3465, top: G, w: 72 },
        { x: 6445, top: G, w: 72 }
      ],
      keys: [
        { x: 1105, platformTop: high },
        { x: 3465, platformTop: high },
        { x: 6445, platformTop: high }
      ],
      vats: [520, 1900, 2800, 5200, 7100],
      tubes: [860, 2500, 4300, 6200, 8000]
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

  function draw(scene) {
    const layout = build();
    const g = scene.add.graphics();
    g.setDepth(0);
    g.setName("mutation-backdrop");
    g.fillStyle(0x07140f, 1);
    g.fillRect(0, 0, layout.world, C.WORLD_HEIGHT);
    g.fillStyle(0x10261c, 1);
    for (let x = 0; x < layout.world; x += 220) {
      g.fillRect(x, 0, 10, C.GROUND_TOP);
    }
    g.lineStyle(2, 0x2f6a48, 0.55);
    for (let i = 0; i < 18; i += 1) {
      const x0 = 80 + i * 560;
      g.beginPath();
      g.moveTo(x0, 40);
      g.lineTo(x0 + 30, 160);
      g.lineTo(x0 - 10, 280);
      g.lineTo(x0 + 24, 420);
      g.strokePath();
    }
    const vats = [];
    for (let i = 0; i < layout.vats.length; i += 1) {
      const x = layout.vats[i];
      g.fillStyle(0x0c2418, 1);
      g.fillRoundedRect(x - 28, 520, 56, 150, 8);
      g.fillStyle(0x39e86a, 0.55);
      g.fillRoundedRect(x - 20, 560, 40, 96, 6);
      g.lineStyle(3, 0x7dff9a, 0.8);
      g.strokeRoundedRect(x - 28, 520, 56, 150, 8);
      vats.push(x);
    }
    const tubes = [];
    for (let i = 0; i < layout.tubes.length; i += 1) {
      const x = layout.tubes[i];
      g.fillStyle(0xc8ffd8, 0.15);
      g.fillRoundedRect(x, 430, 16, 90, 6);
      g.fillStyle(0x3dff78, 0.85);
      g.fillRoundedRect(x + 3, 470, 10, 42, 4);
      tubes.push({ x: x + 8, y: 500 });
    }
    if (!runtime) {
      runtime = blankRuntime();
    }
    runtime.bubbles = [];
    for (let i = 0; i < tubes.length; i += 1) {
      for (let b = 0; b < 3; b += 1) {
        const bubble = scene.add.circle(tubes[i].x, tubes[i].y - b * 16, 3, 0xd8ffc8, 0.8);
        bubble.setDepth(1);
        bubble.setName("goo-bubble");
        runtime.bubbles.push({
          sprite: bubble,
          x: tubes[i].x,
          base: tubes[i].y,
          y: tubes[i].y - b * 18,
          speed: 18 + b * 8
        });
      }
    }
    runtime.vatMarks = vats;
  }

  function blankRuntime() {
    return {
      pads: [],
      keys: [],
      found: 0,
      cellOpen: false,
      hud: null,
      lockText: null,
      bubbles: [],
      vatMarks: []
    };
  }

  function ensureRuntime() {
    if (!runtime) {
      runtime = blankRuntime();
    }
    return runtime;
  }

  function paintHud() {
    const run = ensureRuntime();
    if (!run.hud) {
      return;
    }
    run.hud.setText("DNA Keys: " + run.found + "/" + C.DNA_KEY_TOTAL);
  }

  function placePads(scene, specs) {
    const list = [];
    for (let i = 0; i < specs.length; i += 1) {
      const spec = specs[i];
      const base = scene.add.rectangle(spec.x, spec.top - 6, spec.w, 12, 0x14301c, 1);
      base.setStrokeStyle(2, 0x7dff6a, 1);
      base.setDepth(3);
      base.setName("bounce-pad");
      const spring = scene.add.rectangle(spec.x, spec.top - 16, spec.w - 28, 16, 0x3dff78, 1);
      spring.setStrokeStyle(2, 0xe8ffb0, 0.9);
      spring.setDepth(4);
      spring.setName("bounce-spring");
      list.push({
        x: spec.x,
        top: spec.top,
        w: spec.w,
        base: base,
        spring: spring,
        squash: 0,
        cool: 0
      });
    }
    return list;
  }

  function spawn(scene) {
    const layout = build();
    const run = ensureRuntime();
    run.pads = placePads(scene, layout.pads);
    run.keys = [];
    run.found = 0;
    run.cellOpen = false;
    VX.textures.makeOozeIcon(scene);
    VX.textures.makeWaveIcon(scene);
    VX.textures.makeDrillTexture(scene);
    for (let i = 0; i < layout.keys.length; i += 1) {
      const spec = layout.keys[i];
      const y = spec.platformTop - 28;
      const helix = scene.add.graphics();
      helix.setPosition(spec.x, y);
      helix.setDepth(8);
      helix.setName("dna-key");
      run.keys.push({
        x: spec.x,
        y: y,
        platformTop: spec.platformTop,
        gfx: helix,
        got: false,
        pulse: i
      });
    }
    const hud = scene.add.text(16, 102, "DNA Keys: 0/3", {
      fontFamily: C.FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#d7b3ff",
      stroke: "#10141e",
      strokeThickness: 3
    });
    hud.setScrollFactor(0);
    hud.setDepth(25);
    hud.setName("dna-hud");
    run.hud = hud;
    paintHud();
    for (let i = 0; i < run.keys.length; i += 1) {
      paintKey(run.keys[i], i * 200);
    }
    addGate(scene, layout);
    const title = scene.add.text(48, 790, "MUTATION FACILITY", {
      fontFamily: C.FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#7dff9a"
    });
    title.setDepth(5);
    title.setName("floor-title");
    scene.add.text(48, 822, "Punch cabinets. Bounce pads throw you up to the DNA keys.", {
      fontFamily: C.FONT,
      fontSize: "16px",
      color: "#c9e8d4"
    }).setDepth(4);
  }

  function addGate(scene, layout) {
    const w = 34;
    const h = 220;
    const x = layout.gateX;
    const y = C.GROUND_TOP - h;
    const visual = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x14081c);
    visual.setStrokeStyle(4, 0xb06cff, 0.95);
    visual.setDepth(6);
    visual.setName("puzzle-gate");
    const bar = scene.add.rectangle(x + w / 2, y + 28, w - 8, 12, 0xe23d8a);
    bar.setDepth(7);
    const label = scene.add.text(x + w / 2, y + h / 2, "LOCK", {
      fontFamily: C.FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#d7b3ff"
    });
    label.setOrigin(0.5);
    label.setDepth(7);
    const body = bridge.solidsGroup.create(x + w / 2, y + h / 2, bridge.textureFor(scene, 0x14081c));
    body.setDisplaySize(w, h);
    body.refreshBody();
    body.setVisible(false);
    scene.physics.add.collider(bridge.player, body);
    const record = { x: x, y: y, w: w, h: h, gate: true };
    bridge.dynamicSolids.push(record);
    bridge.puzzleGate = {
      x: x,
      w: w,
      visual: visual,
      bar: bar,
      label: label,
      body: body,
      record: record,
      open: false
    };
  }

  function paintKey(key, time) {
    const g = key.gfx;
    g.clear();
    if (key.got) {
      return;
    }
    const glow = 0.45 + 0.4 * Math.abs(Math.sin(time / 220 + key.pulse));
    g.fillStyle(0xb06cff, 0.25 * glow);
    g.fillCircle(0, 0, 18);
    g.lineStyle(3, 0xf0d8ff, 0.9);
    g.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const t = i / 8;
      const y = -16 + t * 32;
      const x = Math.sin(t * Math.PI * 2 + time / 300) * 6;
      if (i === 0) {
        g.moveTo(x, y);
      } else {
        g.lineTo(x, y);
      }
    }
    g.strokePath();
    g.lineStyle(3, 0x7dff6a, 0.95);
    g.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const t = i / 8;
      const y = -16 + t * 32;
      const x = Math.sin(t * Math.PI * 2 + time / 300 + Math.PI) * 6;
      if (i === 0) {
        g.moveTo(x, y);
      } else {
        g.lineTo(x, y);
      }
    }
    g.strokePath();
  }

  function unlockCell(scene) {
    const run = ensureRuntime();
    if (run.cellOpen) {
      return;
    }
    run.cellOpen = true;
    if (run.lockText) {
      run.lockText.setText("OPEN");
      run.lockText.setColor("#d7b3ff");
    }
    bridge.openPuzzleGate(scene);
  }

  function tryKeys(scene) {
    const player = bridge.player;
    if (!player) {
      return;
    }
    const run = ensureRuntime();
    for (let i = 0; i < run.keys.length; i += 1) {
      const key = run.keys[i];
      if (key.got) {
        continue;
      }
      const dx = player.x - key.x;
      const dy = player.y - key.y;
      if (dx * dx + dy * dy > 42 * 42) {
        continue;
      }
      key.got = true;
      key.gfx.setVisible(false);
      run.found += 1;
      paintHud();
      bridge.playSound("pickup");
      bridge.floatText(scene, key.x, key.y - 16, "DNA Key", "#d7b3ff");
      if (run.found >= C.DNA_KEY_TOTAL) {
        unlockCell(scene);
      }
    }
  }

  function tickPadList(list, delta) {
    const player = bridge && bridge.player;
    if (!player || !player.body || !list) {
      return;
    }
    for (let i = 0; i < list.length; i += 1) {
      const pad = list[i];
      if (pad.cool > 0) {
        pad.cool = Math.max(0, pad.cool - delta);
      }
      const squash = pad.squash;
      if (squash > 0) {
        pad.squash = Math.max(0, squash - delta / 260);
      }
      const dip = Math.sin(Math.min(1, pad.squash) * Math.PI);
      pad.spring.setScale(1, Math.max(0.28, 1 - 0.7 * dip));
      pad.spring.y = pad.top - 16 + dip * 8;
    }
    if (player.body.velocity.y < -50) {
      return;
    }
    const feet = player.body.bottom;
    for (let i = 0; i < list.length; i += 1) {
      const pad = list[i];
      if (pad.cool > 0) {
        continue;
      }
      if (Math.abs(player.x - pad.x) > pad.w / 2 + 10) {
        continue;
      }
      if (Math.abs(feet - pad.top) > 20) {
        continue;
      }
      player.setVelocityY(C.BOUNCE_VELOCITY);
      player.body.setGravityY(0);
      pad.squash = 1;
      pad.cool = 180;
      pad.spring.setScale(1, 0.35);
      pad.spring.y = pad.top - 8;
      bridge.playSound("bounce");
      return;
    }
  }

  function tryPads(delta) {
    const run = ensureRuntime();
    tickPadList(run.pads, delta);
  }

  function tickBubbles(delta) {
    const run = runtime;
    if (!run || !run.bubbles) {
      return;
    }
    for (let i = 0; i < run.bubbles.length; i += 1) {
      const bubble = run.bubbles[i];
      bubble.y -= bubble.speed * delta / 1000;
      if (bubble.y < bubble.base - 70) {
        bubble.y = bubble.base;
      }
      bubble.sprite.setPosition(bubble.x, bubble.y);
      bubble.sprite.setAlpha(0.35 + 0.5 * ((bubble.base - bubble.y) / 70));
    }
  }

  function tick(scene, delta, time) {
    if (!bridge || bridge.activeFloor !== 4) {
      return;
    }
    tryPads(delta);
    tryKeys(scene);
    tickBubbles(delta);
    const run = runtime;
    if (!run) {
      return;
    }
    for (let i = 0; i < run.keys.length; i += 1) {
      paintKey(run.keys[i], time || 0);
    }
  }

  function markSlow(rookie) {
    if (!rookie) {
      return;
    }
    rookie.slowMs = C.OOZE_SLOW_MS;
    const sprite = rookie.sprite;
    if (!sprite || !sprite.scene) {
      return;
    }
    if (!rookie.ooze) {
      const blob = sprite.scene.add.ellipse(sprite.x, sprite.y + 12, 32, 14, 0x3dff78, 0.92);
      blob.setStrokeStyle(2, 0xc8ff6a, 1);
      blob.setDepth(12);
      blob.setName("ooze-slow");
      rookie.ooze = blob;
    }
    rookie.ooze.setVisible(true);
    rookie.ooze.setAlpha(0.92);
  }

  function grantCabinet(scene, kind, x, y) {
    if (kind === "ooze") {
      bridge.hasOoze = true;
      VX.textures.makeOozeIcon(scene);
      bridge.floatText(scene, x, y, "Ooze Gloves", "#7dff6a");
      bridge.playSound("pickup");
      return true;
    }
    if (kind === "wave") {
      bridge.hasWave = true;
      bridge.hasGun = false;
      bridge.hasPlasma = false;
      VX.textures.makeWaveIcon(scene);
      if (bridge.gunIcon) {
        bridge.gunIcon.setTexture("wave-icon");
      }
      const gained = bridge.addAmmo(C.WAVE_MAX_AMMO);
      if (bridge.armLoaded) {
        bridge.armLoaded();
      }
      bridge.showAmmoHud();
      if (bridge.applyTouchVisibility) {
        bridge.applyTouchVisibility();
      }
      bridge.floatText(scene, x, y, "Wave Gun", "#b6ff9a");
      if (gained > 0) {
        bridge.floatText(scene, x, y - 22, "+" + gained + " ammo", "#f4f6fb");
      }
      bridge.playSound("pickup");
      return true;
    }
    return false;
  }

  function fireWave(scene) {
    if (!bridge.hasWave) {
      return false;
    }
    const player = bridge.player;
    const dir = bridge.facing < 0 ? -1 : 1;
    const x = player.x + dir * (C.PLAYER_SIZE / 2 + C.WAVE_W);
    const wave = scene.add.rectangle(x, player.y, C.WAVE_W, C.WAVE_H, 0x7dff6a, 0.95);
    wave.setStrokeStyle(2, 0xe8ffb0, 1);
    wave.setDepth(9);
    wave.setName("wave-shot");
    bridge.shots.push({
      sprite: wave,
      vx: dir * C.WAVE_SPEED,
      life: C.WAVE_LIFE_MS,
      damage: C.WAVE_DAMAGE,
      pierce: true,
      wave: true,
      hit: {},
      hitBoss: false
    });
    bridge.playSound("shot");
    return true;
  }

  function liveClones() {
    const list = bridge.rookies || [];
    let n = 0;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].isBossClone && list[i].state === "live") {
        n += 1;
      }
    }
    return n;
  }

  function onCloneDown(rookie) {
    const scene = rookie.sprite.scene;
    const feet = rookie.feetY || rookie.sprite.y + C.ROOKIE_SIZE / 2;
    bridge.spawnPickup(scene, rookie.sprite.x, feet, C.CLONE_AMMO_DROP);
    const boss = bridge.boss;
    if (!boss || boss.kind !== "mutant" || boss.beaten) {
      return;
    }
    if (boss.state === "shielded" && liveClones() === 0) {
      enterStuck(boss);
    }
  }

  function enterStuck(boss) {
    boss.state = "stuck";
    boss.timer = Phaser.Math.Between(C.PRIME_STUCK_MIN_MS, C.PRIME_STUCK_MAX_MS);
    if (boss.shield) {
      boss.shield.setVisible(false);
    }
    if (boss.stuckTag) {
      boss.stuckTag.setVisible(true);
    }
    bridge.playSound("stuck");
  }

  function summon(scene) {
    const boss = bridge.boss;
    if (!boss || boss.beaten) {
      return;
    }
    const count = Phaser.Math.Between(C.PRIME_CLONE_MIN, C.PRIME_CLONE_MAX);
    const kinds = C.PRIME_CLONE_KINDS;
    const span = boss.arenaRight - boss.arenaLeft;
    for (let i = 0; i < count; i += 1) {
      const kind = kinds[Phaser.Math.Between(0, kinds.length - 1)];
      const x = boss.arenaLeft + 80 + ((i + 1) * span) / (count + 1);
      bridge.spawnRookie(scene, bridge.solidsGroup, {
        x: x,
        platformTop: C.GROUND_TOP,
        kind: kind,
        hp: C.CLONE_HP_FOR[kind] || C.CLONE_HP,
        noRespawn: true,
        isBossClone: true
      });
    }
    boss.state = "shielded";
    boss.timer = 0;
    if (boss.shield) {
      boss.shield.setVisible(true);
    }
    if (boss.stuckTag) {
      boss.stuckTag.setVisible(false);
    }
  }

  function driveClone(rookie) {
    const sprite = rookie.sprite;
    const player = bridge.player;
    if (!player || rookie.state !== "live" || !sprite.body) {
      return;
    }
    const dir = player.x < sprite.x ? -1 : 1;
    rookie.dir = dir;
    let speed = C.BASE_RUN_SPEED * C.ROOKIE_SPEED * 0.9;
    if (rookie.slowMs > 0) {
      speed *= C.OOZE_SLOW_FACTOR;
    }
    const boss = bridge.boss;
    if (boss) {
      const left = boss.arenaLeft + 16;
      const right = boss.arenaRight - 16;
      if (sprite.x < left && dir < 0) {
        sprite.setVelocityX(0);
      } else if (sprite.x > right && dir > 0) {
        sprite.setVelocityX(0);
      } else {
        sprite.setVelocityX(dir * speed);
      }
    } else {
      sprite.setVelocityX(dir * speed);
    }
    rookie.left.setPosition(sprite.x - C.ROOKIE_FIST_OFFSET, sprite.y);
    rookie.right.setPosition(sprite.x + C.ROOKIE_FIST_OFFSET, sprite.y);
  }

  function addCage(scene) {
    VX.textures.makeRhomboTexture(scene);
    const x = (bridge.arenaLeft() + bridge.arenaRight()) / 2 + 170;
    const feet = C.CAGE_FEET_Y;
    const ledge = scene.add.rectangle(x, feet - 8, 168, 16, 0x2a1840);
    ledge.setDepth(2);
    const lip = scene.add.rectangle(x, feet - 16, 168, 6, 0xb06cff);
    lip.setDepth(2);
    const back = scene.add.rectangle(x, feet - 46, 78, 70, 0x10141c, 0.92);
    back.setDepth(3);
    const sprite = scene.add.image(x, feet, "rhombo");
    sprite.setOrigin(0.5, 1);
    sprite.setDepth(4);
    sprite.setName("rhombo");
    const left = scene.add.circle(x - 24, feet - 20, 7, 0xf0d8ff);
    const right = scene.add.circle(x + 24, feet - 20, 7, 0xf0d8ff);
    left.setStrokeStyle(2, 0x3a1860);
    right.setStrokeStyle(2, 0x3a1860);
    left.setDepth(4);
    right.setDepth(4);
    const bars = [];
    const topBar = scene.add.rectangle(x, feet - 78, 84, 8, 0xb06cff);
    topBar.setDepth(5);
    bars.push(topBar);
    for (let i = 0; i < 4; i += 1) {
      const bar = scene.add.rectangle(x - 30 + i * 20, feet - 44, 6, 64, 0xb06cff);
      bar.setDepth(5);
      bars.push(bar);
    }
    const lock = scene.add.text(x, feet - 96, "LOCKED", {
      fontFamily: C.FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ff8dc7",
      stroke: "#10141e",
      strokeThickness: 3
    });
    lock.setOrigin(0.5, 1);
    lock.setDepth(6);
    lock.setName("rhombo-lock");
    const run = ensureRuntime();
    run.lockText = lock;
    const line = RHOMBO_LINES[Math.floor(Math.random() * RHOMBO_LINES.length)];
    bridge.blockster = {
      x: x,
      baseY: feet,
      freeX: x + 46,
      sprite: sprite,
      left: left,
      right: right,
      bars: bars,
      ledge: ledge,
      state: "caged",
      cheerMs: 0,
      timer: 0,
      talked: false,
      who: "rhombo",
      line: line
    };
    scene.add.text(x - 80, feet - 130, "RHOMBO'S CELL", {
      fontFamily: C.FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#d7b3ff"
    }).setDepth(4);
  }

  function addBoss(scene) {
    VX.textures.makeProfessorTexture(scene);
    VX.textures.makeDrillTexture(scene);
    const homeX = (bridge.arenaLeft() + bridge.arenaRight()) / 2 - 40;
    const y = C.GROUND_TOP - C.PRIME_H / 2;
    const root = scene.add.container(homeX, y);
    root.setDepth(10);
    root.setName("boss");
    const tread = scene.add.rectangle(0, C.PRIME_H / 2 - 10, C.PRIME_W + 12, 18, 0x102018);
    const body = scene.add.rectangle(0, 0, C.PRIME_W, C.PRIME_H - 18, 0x1f6b3a);
    body.setStrokeStyle(4, 0x0c2818);
    const vein = scene.add.rectangle(0, 4, 10, C.PRIME_H - 40, 0x7dff6a);
    const dome = scene.add.circle(0, -C.PRIME_H / 2 + 8, 26, 0x102018, 0.95);
    dome.setStrokeStyle(3, 0x7dff6a, 0.9);
    const professor = scene.add.image(0, -C.PRIME_H / 2 + 4, "professor");
    root.add([tread, body, vein, dome, professor]);
    const shield = scene.add.ellipse(homeX, y, C.PRIME_W + 36, C.PRIME_H + 28, 0x7dffb2, 0.18);
    shield.setStrokeStyle(4, 0xd8ffc8, 0.95);
    shield.setDepth(11);
    shield.setVisible(false);
    shield.setName("prime-shield");
    const stuckTag = scene.add.text(homeX, y - C.PRIME_H, "STUCK!", {
      fontFamily: C.FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 4
    });
    stuckTag.setOrigin(0.5, 1);
    stuckTag.setDepth(12);
    stuckTag.setVisible(false);
    stuckTag.setName("prime-stuck");
    const shadow = scene.add.ellipse(homeX, C.GROUND_TOP, 100, 16, 0x000000, 0.35);
    shadow.setDepth(4);
    bridge.boss = {
      kind: "mutant",
      root: root,
      body: body,
      vein: vein,
      professor: professor,
      shield: shield,
      stuckTag: stuckTag,
      sparks: [],
      shadow: shadow,
      x: homeX,
      y: y,
      homeX: homeX,
      homeY: y,
      w: C.PRIME_W,
      h: C.PRIME_H,
      maxHp: C.PRIME_MAX_HP,
      hp: C.PRIME_MAX_HP,
      dir: -1,
      state: "asleep",
      timer: 0,
      started: false,
      beaten: false,
      shakeX: 0,
      wobble: 0,
      flash: 0,
      professorFree: false,
      lastLine: "",
      arenaLeft: bridge.arenaLeft(),
      arenaRight: bridge.arenaRight(),
      cageBroken: false,
      drill: null,
      standY: 0
    };
  }

  function paintPrime(time) {
    const boss = bridge.boss;
    if (!boss || !boss.root) {
      return;
    }
    const shielded = boss.state === "shielded" || boss.state === "intro";
    if (!boss.professorFree) {
      boss.root.x = boss.x + boss.shakeX;
      boss.root.y = boss.y;
      boss.root.angle = boss.wobble;
      if (boss.shield) {
        boss.shield.setPosition(boss.root.x, boss.root.y);
        const pulse = 0.12 + 0.12 * Math.abs(Math.sin(time / 180));
        boss.shield.setFillStyle(0x7dffb2, shielded ? pulse : 0);
        boss.shield.setVisible(boss.state === "shielded");
      }
      if (boss.body) {
        if (boss.flash > 0) {
          boss.body.setFillStyle(0xf4fff0);
        } else if (boss.state === "stuck") {
          boss.body.setFillStyle(0xc8ff6a);
        } else {
          boss.body.setFillStyle(0x1f6b3a);
        }
      }
    }
    if (boss.stuckTag && !boss.professorFree) {
      boss.stuckTag.setPosition(boss.x, boss.y - C.PRIME_H / 2 - 16);
      boss.stuckTag.setVisible(boss.state === "stuck");
    }
    if (boss.drill && boss.professor) {
      boss.drill.setPosition(boss.professor.x, boss.professor.y + 18);
    }
    boss.root.setData("state", boss.state);
    boss.root.setData("hp", Math.max(0, Math.round(boss.hp)));
  }

  function placeDrill(boss, y, angle) {
    if (!boss.professor) {
      return;
    }
    boss.professor.setPosition(boss.x, y);
    if (boss.drill) {
      boss.drill.setPosition(boss.x, y + 18);
      boss.drill.setAngle(angle);
      boss.drill.setVisible(true);
    }
  }

  function pickLine(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function beginDefeat(scene) {
    const boss = bridge.boss;
    if (!boss || boss.beaten || boss.kind !== "mutant") {
      return;
    }
    boss.beaten = true;
    boss.state = "drillDown";
    boss.timer = DRILL_DOWN_MS;
    boss.shakeX = 0;
    boss.wobble = 0;
    if (boss.shield) {
      boss.shield.setVisible(false);
    }
    if (boss.stuckTag) {
      boss.stuckTag.setVisible(false);
    }
    bridge.hideBossBar();
    bridge.setMusicTrack("level");
    bridge.awardBoss(C.PRIME_SCORE);
    bridge.floatText(scene, boss.x, boss.y - C.PRIME_H, "+" + C.PRIME_SCORE, C.ENEMY_DAMAGE_COLOR, 20);
    bridge.playSound("bossDown");
    bridge.popProfessor(scene);
    boss.standY = C.GROUND_TOP - 70;
    boss.professor.setPosition(boss.x, boss.standY);
    boss.professor.setDepth(14);
    boss.drill = scene.add.image(boss.x, boss.standY + 18, "mega-drill");
    boss.drill.setDepth(13);
    boss.drill.setAngle(180);
    boss.drill.setName("mega-drill");
    bridge.playSound("drill");
  }

  function updateBoss(scene, delta, time) {
    const boss = bridge.boss;
    if (!boss || boss.kind !== "mutant") {
      return;
    }
    if (boss.flash > 0) {
      boss.flash = Math.max(0, boss.flash - delta);
    }
    paintPrime(time || 0);
    if (boss.state === "asleep" || boss.state === "wait") {
      return;
    }
    if (boss.state === "intro") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        summon(scene);
      }
      return;
    }
    if (boss.state === "shielded") {
      return;
    }
    if (boss.state === "stuck") {
      boss.timer -= delta;
      boss.wobble = Math.sin((time || 0) / 28) * 4;
      if (boss.timer <= 0 && boss.hp > 0 && !boss.beaten) {
        summon(scene);
      }
      return;
    }
    if (boss.state === "drillDown") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / DRILL_DOWN_MS;
      const y = boss.standY + (C.GROUND_TOP + 28 - boss.standY) * Math.min(1, t);
      placeDrill(boss, y, 180);
      if (boss.timer <= 0) {
        boss.state = "drillPop";
        boss.timer = DRILL_POP_MS;
      }
      return;
    }
    if (boss.state === "drillPop") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / DRILL_POP_MS;
      const y = (C.GROUND_TOP + 28) + (boss.standY - C.GROUND_TOP - 28) * Math.min(1, t);
      placeDrill(boss, y, 180);
      if (boss.timer <= 0) {
        boss.state = "drillTalk";
        boss.timer = DRILL_TALK_MS;
        boss.lastLine = pickLine(DRILL_LINES);
        bridge.showSpeech(scene, boss.x, boss.standY - 20, boss.lastLine, "above");
      }
      return;
    }
    if (boss.state === "drillTalk") {
      boss.timer -= delta;
      placeDrill(boss, boss.standY, 180);
      if (bridge.speech) {
        bridge.speech.x = boss.x;
        bridge.speech.y = boss.standY - 20;
      }
      if (boss.timer <= 0) {
        bridge.clearSpeech();
        boss.state = "drillUp";
        boss.timer = DRILL_UP_MS;
        bridge.playSound("drill");
      }
      return;
    }
    if (boss.state === "drillUp") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / DRILL_UP_MS;
      const y = boss.standY + (-140 - boss.standY) * Math.min(1, t);
      placeDrill(boss, y, 0);
      if (boss.timer <= 0) {
        boss.state = "rescue";
        if (boss.drill) {
          boss.drill.setVisible(false);
        }
        if (boss.professor) {
          boss.professor.setVisible(false);
        }
        if (!boss.cageBroken) {
          boss.cageBroken = true;
          bridge.breakCage(scene);
        }
      }
      return;
    }
    if (boss.state === "rescue" || boss.state === "banner") {
      bridge.updateRescue(scene, delta);
    }
  }

  function damagePrime(kind) {
    const boss = bridge.boss;
    if (!boss || boss.kind !== "mutant" || !boss.started || boss.beaten) {
      return false;
    }
    if (boss.state !== "stuck") {
      return false;
    }
    let amount = C.PUNCH_DAMAGE;
    if (kind === "shot") {
      amount = C.WAVE_DAMAGE;
    } else if (bridge.hasOoze) {
      amount = C.OOZE_DAMAGE;
    }
    if (bridge.scaleDamage) {
      amount = bridge.scaleDamage(amount);
    }
    const before = boss.hp;
    const dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    boss.flash = C.BOSS_FLASH_MS;
    bridge.showDamage(boss.root.scene, boss.x, boss.y - C.PRIME_H / 2 - 8, dealt, "enemy");
    bridge.updateBossBar();
    if (boss.hp <= 0) {
      beginDefeat(boss.root.scene);
    }
    return dealt > 0;
  }

  function snapshot() {
    const boss = bridge && bridge.boss;
    const run = runtime;
    return {
      dna: run ? run.found : 0,
      dnaTotal: C.DNA_KEY_TOTAL,
      cellOpen: !!(run && run.cellOpen),
      pads: run && run.pads ? run.pads.length : (built ? built.pads.length : 0),
      keys: run && run.keys ? run.keys.length : (built ? built.keys.length : 0),
      hud: run && run.hud ? run.hud.text : "",
      lock: run && run.lockText ? run.lockText.text : "",
      clones: bridge ? liveClones() : 0,
      bossState: boss ? boss.state : "",
      bossHp: boss ? boss.hp : 0,
      shielded: !!(boss && boss.shield && boss.shield.visible),
      stuckMs: boss && boss.state === "stuck" ? boss.timer : 0,
      lastLine: boss && boss.lastLine ? boss.lastLine : "",
      rhomboLine: bridge && bridge.blockster && bridge.blockster.line ? bridge.blockster.line : ""
    };
  }

  VX.floor4 = {
    install: install,
    build: build,
    reset: reset,
    draw: draw,
    spawn: spawn,
    tick: tick,
    addCage: addCage,
    addBoss: addBoss,
    updateBoss: updateBoss,
    beginDefeat: beginDefeat,
    damagePrime: damagePrime,
    markSlow: markSlow,
    grantCabinet: grantCabinet,
    fireWave: fireWave,
    onCloneDown: onCloneDown,
    driveClone: driveClone,
    summon: summon,
    snapshot: snapshot,
    paintGuest: function (time) {
      paintPrime(time || 0);
    },
    applyGuest: function () {
      paintPrime(0);
    },
    placePads: placePads,
    tickPadList: tickPadList,
    HINT: HINT,
    TALK_MS: TALK_MS,
    RESCUED_TEXT: RESCUED_TEXT,
    CAT_LINES: CAT_LINES,
    DRILL_LINES: DRILL_LINES,
    RHOMBO_LINES: RHOMBO_LINES
  };
})();
