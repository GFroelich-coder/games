// Cosmetics: 23 pure-style hats, plus None. No gameplay perks.
// Data, vector drawing, unlock chains, hat boxes, and the title overlay
// live here. game.js, title.js, and co-op only call into this module.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  if (!VX.config) {
    throw new Error("Load config.js before cosmetics.js.");
  }

  var C = VX.config;
  var FONT = C.FONT;
  var VIEW_W = C.VIEW_WIDTH;
  var VIEW_H = C.VIEW_HEIGHT;
  var HOLE_WINDOW_MS = 1500;
  var TOAST_MS = 2500;
  var COLS = 8;
  var ROWS = 3;

  var CATALOG = [
    { id: "none", name: "None", hint: "Always available", kind: "free" },
    { id: "tophat", name: "Tophat", hint: "Title screen secret", kind: "menu" },
    { id: "henfish-ears", name: "Henfish Ears", hint: "Title screen secret", kind: "menu" },
    { id: "boing-boing", name: "Boing Boing", hint: "Floor 1 · Secret spot", kind: "box", floor: 1, step: 2 },
    { id: "aliens", name: "ALIENS", hint: "Floor 6 · Secret spot", kind: "box", floor: 6, step: 2 },
    { id: "sunny-day", name: "Sunny Day", hint: "Floor 1 · Clear floor", kind: "clear", floor: 1, step: 1 },
    { id: "party-polkadots", name: "Party! (polkadots)", hint: "Title screen secret", kind: "menu" },
    { id: "party-lightning", name: "Party! (lightning)", hint: "Floor 5 · Defeat 5", kind: "kills", floor: 5, step: 3, need: 5 },
    { id: "party-half", name: "Party! (half & half)", hint: "Floor 6 · Clear floor", kind: "clear", floor: 6, step: 4 },
    { id: "beep-boop", name: "Beep Boop", hint: "Floor 2 · Clear floor", kind: "clear", floor: 2, step: 1 },
    { id: "santa", name: "Santa", hint: "Floor 6 · Clear floor", kind: "clear", floor: 6, step: 1 },
    { id: "let-there-be-light", name: "Let There Be Light", hint: "Floor 3 · Secret spot", kind: "box", floor: 3, step: 2 },
    { id: "bulbz", name: "Bulbz", hint: "Floor 2 · Secret spot", kind: "box", floor: 2, step: 2 },
    { id: "disco-hair", name: "Disco (hair)", hint: "Floor 4 · Clear floor", kind: "clear", floor: 4, step: 1 },
    { id: "disco-ball", name: "Disco (ball)", hint: "Floor 4 · Secret spot", kind: "box", floor: 4, step: 2 },
    { id: "dropped-it", name: "Dropped It", hint: "Floor 5 · Clear floor", kind: "clear", floor: 5, step: 1 },
    { id: "hot", name: "HOT", hint: "Floor 5 · Secret spot", kind: "box", floor: 5, step: 2 },
    { id: "cock-a-doodle-doo", name: "Cock a Doodle Doo", hint: "Floor 3 · Defeat 5", kind: "kills", floor: 3, step: 3, need: 5 },
    { id: "one-hair", name: "One Hair", hint: "Floor 1 · Secret spot", kind: "box", floor: 1, step: 4 },
    { id: "cool-hair", name: "Cool Hair", hint: "Floor 3 · Clear floor", kind: "clear", floor: 3, step: 1 },
    { id: "gordan-bloxxy", name: "Gordan Bloxxy", hint: "Floor 4 · Defeat 5", kind: "kills", floor: 4, step: 3, need: 5 },
    { id: "stix-brows", name: "Stix Brows", hint: "Floor 1 · Defeat 3", kind: "kills", floor: 1, step: 3, need: 3 },
    { id: "poorly-drawn", name: "Poorly Drawn", hint: "Floor 6 · Defeat 5", kind: "kills", floor: 6, step: 3, need: 5 },
    { id: "ouch", name: "Ouch", hint: "Floor 2 · Defeat 5", kind: "kills", floor: 2, step: 3, need: 5 }
  ];

  // Title grid order: None, then the 23 cosmetics in the design sheet order.
  var GRID_IDS = [
    "none",
    "tophat",
    "henfish-ears",
    "boing-boing",
    "aliens",
    "sunny-day",
    "party-polkadots",
    "party-lightning",
    "party-half",
    "beep-boop",
    "santa",
    "let-there-be-light",
    "bulbz",
    "disco-hair",
    "disco-ball",
    "dropped-it",
    "hot",
    "cock-a-doodle-doo",
    "one-hair",
    "cool-hair",
    "gordan-bloxxy",
    "stix-brows",
    "poorly-drawn",
    "ouch"
  ];

  var CHAINS = {
    1: [
      { id: "sunny-day", kind: "clear", step: 1 },
      { id: "boing-boing", kind: "box", step: 2 },
      { id: "stix-brows", kind: "kills", step: 3, need: 3 },
      { id: "one-hair", kind: "box", step: 4 }
    ],
    2: [
      { id: "beep-boop", kind: "clear", step: 1 },
      { id: "bulbz", kind: "box", step: 2 },
      { id: "ouch", kind: "kills", step: 3, need: 5 }
    ],
    3: [
      { id: "cool-hair", kind: "clear", step: 1 },
      { id: "let-there-be-light", kind: "box", step: 2 },
      { id: "cock-a-doodle-doo", kind: "kills", step: 3, need: 5 }
    ],
    4: [
      { id: "disco-hair", kind: "clear", step: 1 },
      { id: "disco-ball", kind: "box", step: 2 },
      { id: "gordan-bloxxy", kind: "kills", step: 3, need: 5 }
    ],
    5: [
      { id: "dropped-it", kind: "clear", step: 1 },
      { id: "hot", kind: "box", step: 2 },
      { id: "party-lightning", kind: "kills", step: 3, need: 5 }
    ],
    6: [
      { id: "santa", kind: "clear", step: 1 },
      { id: "aliens", kind: "box", step: 2 },
      { id: "poorly-drawn", kind: "kills", step: 3, need: 5 },
      { id: "party-half", kind: "clear", step: 4 }
    ]
  };

  // Off-path, reachable nooks already used by Cube Coins. Each box sits
  // on the same shelf, offset from the coin so both stay visible.
  var BOX_SPOTS = {
    1: [
      { id: "boing-boing", x: 2488, rise: 96 },
      { id: "one-hair", x: 7508, rise: 90 }
    ],
    2: [{ id: "bulbz", x: 1868, rise: 96 }],
    3: [{ id: "let-there-be-light", x: 1528, rise: 96 }],
    4: [{ id: "disco-ball", x: 2008, rise: 96 }],
    5: [{ id: "hot", x: 2178, rise: 88 }],
    6: [{ id: "aliens", x: 448, rise: 90 }]
  };

  var byId = {};
  var i;
  for (i = 0; i < CATALOG.length; i += 1) {
    byId[CATALOG[i].id] = CATALOG[i];
  }

  var run = {
    floor: 0,
    earned: false,
    kills: 0,
    pre: {},
    boxes: []
  };
  var liveHats = null;
  var hats = { p1: null, p2: null };
  var toast = null;
  var ui = null;
  var holeTimes = [];
  var logoClicks = 0;
  var bannerClicks = 0;

  function known(id) {
    return !!(id && byId[id]);
  }

  function spec(id) {
    return byId[id] || byId.none;
  }

  function unlockedList() {
    if (VX.progress && VX.progress.cosmeticsUnlocked) {
      return VX.progress.cosmeticsUnlocked();
    }
    return [];
  }

  function isUnlocked(id) {
    if (id === "none") {
      return true;
    }
    var list = unlockedList();
    var n;
    for (n = 0; n < list.length; n += 1) {
      if (list[n] === id) {
        return true;
      }
    }
    return false;
  }

  function unlockedCount() {
    var list = unlockedList();
    var n = 0;
    var k;
    for (k = 0; k < list.length; k += 1) {
      if (list[k] !== "none" && known(list[k])) {
        n += 1;
      }
    }
    return n;
  }

  function hatOf(who) {
    if (liveHats) {
      return who === 2 ? liveHats.p2 : liveHats.p1;
    }
    if (!VX.progress) {
      return "none";
    }
    return who === 2 ? VX.progress.hatP2() : VX.progress.hatP1();
  }

  function chainOf(floor) {
    return CHAINS[floor] || [];
  }

  function stepUnlockedPre(floor, step) {
    if (step <= 1) {
      return true;
    }
    var chain = chainOf(floor);
    var prev = chain[step - 2];
    return !!(prev && run.pre[prev.id]);
  }

  function currentStep(floor) {
    var chain = chainOf(floor);
    var n;
    for (n = 0; n < chain.length; n += 1) {
      if (!isUnlocked(chain[n].id)) {
        return chain[n];
      }
    }
    return null;
  }

  function hintFor(id) {
    var item = spec(id);
    if (id === "none" || isUnlocked(id)) {
      return item.name;
    }
    if (item.kind === "menu") {
      return "Title screen secret";
    }
    if (item.floor && item.step > 1) {
      var chain = chainOf(item.floor);
      var prev = chain[item.step - 2];
      if (prev && !isUnlocked(prev.id)) {
        return "Floor " + item.floor + " · Unlock previous first";
      }
    }
    return item.hint;
  }

  function playChime() {
    if (VX.audio && VX.audio.playSound) {
      VX.audio.playSound("cosmetic");
    }
  }

  function sceneNow(scene) {
    if (scene) {
      return scene;
    }
    var game = VX.game;
    if (!game || !game.scene) {
      return null;
    }
    var play = game.scene.getScene("Play");
    if (play && play.scene && play.scene.isActive()) {
      return play;
    }
    return game.scene.getScene("Title");
  }

  function showToast(scene, name) {
    var live = sceneNow(scene);
    if (!live) {
      return;
    }
    if (toast && toast.plate && toast.plate.scene) {
      toast.plate.destroy();
    }
    if (toast && toast.scene) {
      toast.destroy();
    }
    var plate = live.add.rectangle(VIEW_W / 2, 52, 520, 44, 0x10141e, 0.92);
    plate.setStrokeStyle(3, 0xffe08a, 1);
    plate.setScrollFactor(0);
    plate.setDepth(220);
    plate.setName("cosmetic-toast-plate");
    var text = live.add.text(VIEW_W / 2, 52, "NEW COSMETIC: " + name + "!", {
      fontFamily: FONT,
      fontSize: "26px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 6
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(221);
    text.setName("cosmetic-toast");
    toast = text;
    toast.plate = plate;
    live.tweens.add({
      targets: [text, plate],
      y: 40,
      alpha: 0,
      delay: TOAST_MS - 400,
      duration: 400,
      onComplete: function () {
        if (plate && plate.scene) {
          plate.destroy();
        }
        if (text && text.scene) {
          text.destroy();
        }
        if (toast === text) {
          toast = null;
        }
      }
    });
  }

  function unlock(id, scene) {
    if (!known(id) || id === "none" || isUnlocked(id)) {
      return false;
    }
    if (!VX.progress || !VX.progress.unlockCosmetic) {
      return false;
    }
    var ok = VX.progress.unlockCosmetic(id);
    if (!ok) {
      return false;
    }
    playChime();
    showToast(scene, spec(id).name);
    if (uiLive()) {
      refreshUi();
    }
    return true;
  }

  function markFloorEarn() {
    run.earned = true;
  }

  function tryUnlockFloor(id, scene) {
    if (run.earned) {
      return false;
    }
    if (!unlock(id, scene)) {
      return false;
    }
    markFloorEarn();
    return true;
  }

  function beginRun(floor) {
    run.floor = floor || 1;
    run.earned = false;
    run.kills = 0;
    run.pre = {};
    run.boxes = [];
    var list = unlockedList();
    var n;
    for (n = 0; n < list.length; n += 1) {
      run.pre[list[n]] = true;
    }
  }

  function boxAllowed(floor, id) {
    if (run.earned) {
      return false;
    }
    if (isUnlocked(id)) {
      return false;
    }
    var chain = chainOf(floor);
    var n;
    for (n = 0; n < chain.length; n += 1) {
      if (chain[n].id !== id) {
        continue;
      }
      if (chain[n].kind !== "box") {
        return false;
      }
      if (!stepUnlockedPre(floor, chain[n].step)) {
        return false;
      }
      var step = currentStep(floor);
      return !!(step && step.id === id);
    }
    return false;
  }

  function drawHatBox(scene, x, y) {
    var root = scene.add.container(x, y);
    root.setDepth(7);
    root.setName("hat-box");
    var g = scene.add.graphics();
    g.fillStyle(0xff4d8d, 1);
    g.fillRoundedRect(-14, -12, 28, 24, 3);
    g.fillStyle(0xffe08a, 1);
    g.fillRect(-14, -3, 28, 6);
    g.fillRect(-3, -12, 6, 24);
    g.fillStyle(0xfff6c2, 1);
    g.fillTriangle(-8, -12, 0, -22, 8, -12);
    g.lineStyle(2, 0xffffff, 1);
    g.strokeRoundedRect(-14, -12, 28, 24, 3);
    root.add(g);
    var glow = scene.add.circle(0, 0, 20, 0xffe08a, 0.22);
    glow.setName("hat-box-glow");
    root.addAt(glow, 0);
    root.setData("bob", Math.random() * Math.PI * 2);
    return root;
  }

  function spawnBoxes(scene, floor) {
    run.boxes = [];
    var spots = BOX_SPOTS[floor] || [];
    var n;
    for (n = 0; n < spots.length; n += 1) {
      var spot = spots[n];
      if (!boxAllowed(floor, spot.id)) {
        continue;
      }
      var top = C.GROUND_TOP - spot.rise;
      var node = drawHatBox(scene, spot.x, top - 22);
      node.setData("cosmeticId", spot.id);
      node.setData("baseY", top - 22);
      run.boxes.push({ id: spot.id, x: spot.x, y: top - 22, node: node });
    }
  }

  function touchesBox(sprite, box) {
    if (!sprite) {
      return false;
    }
    var dx = sprite.x - box.x;
    var dy = sprite.y - box.y;
    return dx * dx + dy * dy <= 42 * 42;
  }

  function collectBox(scene, box) {
    if (!box || !box.node) {
      return;
    }
    if (box.node.scene) {
      box.node.destroy();
    }
    box.node = null;
    tryUnlockFloor(box.id, scene);
  }

  function tickBoxes(scene, time) {
    var p1 = VX.fx && VX.fx.bridge && VX.fx.bridge.player ? VX.fx.bridge.player() : null;
    var p2 = VX.coop && VX.coop.partner ? VX.coop.partner() : null;
    var n;
    for (n = 0; n < run.boxes.length; n += 1) {
      var box = run.boxes[n];
      if (!box.node || !box.node.scene) {
        continue;
      }
      var bob = Math.sin((time || 0) / 220 + (box.node.getData("bob") || 0)) * 4;
      box.node.y = box.node.getData("baseY") + bob;
      box.y = box.node.y;
      if (run.earned) {
        continue;
      }
      if (touchesBox(p1, box) || touchesBox(p2, box)) {
        collectBox(scene, box);
      }
    }
  }

  function onEnemyDown(scene) {
    if (!run.floor || run.earned) {
      return;
    }
    run.kills += 1;
    var step = currentStep(run.floor);
    if (!step || step.kind !== "kills") {
      return;
    }
    if (!stepUnlockedPre(run.floor, step.step)) {
      return;
    }
    if (run.kills >= (step.need || 5)) {
      tryUnlockFloor(step.id, scene);
    }
  }

  function onFloorClear(scene, floor) {
    var idFloor = floor || run.floor;
    if (!idFloor || run.earned) {
      return false;
    }
    var step = currentStep(idFloor);
    if (!step || step.kind !== "clear") {
      return false;
    }
    if (!stepUnlockedPre(idFloor, step.step)) {
      return false;
    }
    return tryUnlockFloor(step.id, scene);
  }

  function onHoleClick(scene) {
    var now = Date.now();
    holeTimes.push(now);
    while (holeTimes.length && now - holeTimes[0] > HOLE_WINDOW_MS) {
      holeTimes.shift();
    }
    if (holeTimes.length >= 3) {
      holeTimes = [];
      return unlock("henfish-ears", scene);
    }
    return false;
  }

  function onLogoClick(scene) {
    logoClicks += 1;
    if (logoClicks >= 5) {
      logoClicks = 0;
      return unlock("tophat", scene);
    }
    return false;
  }

  function onBannerClick(scene) {
    bannerClicks += 1;
    if (bannerClicks >= 3) {
      bannerClicks = 0;
      return unlock("party-polkadots", scene);
    }
    return false;
  }

  function resetTitleSecrets() {
    holeTimes = [];
    logoClicks = 0;
    bannerClicks = 0;
  }

  // ----- vector hats -----
  function drawNoneIcon(g, s) {
    g.lineStyle(Math.max(2, s * 0.12), 0xf4f6fb, 1);
    g.strokeCircle(0, 0, s * 0.55);
    g.lineBetween(-s * 0.38, s * 0.38, s * 0.38, -s * 0.38);
  }

  function drawSilhouette(g, s) {
    g.fillStyle(0x1a2230, 1);
    g.fillRoundedRect(-s * 0.7, -s * 0.15, s * 1.4, s * 0.7, 3);
    g.fillEllipse(0, -s * 0.35, s * 1.1, s * 0.55);
  }

  function drawHat(g, id, s) {
    g.clear();
    if (!id || id === "none") {
      return;
    }
    var top = -s;
    if (id === "tophat") {
      g.fillStyle(0x141820, 1);
      g.fillRect(-s * 0.72, top + s * 0.08, s * 1.44, s * 0.16);
      g.fillRect(-s * 0.42, top - s * 0.72, s * 0.84, s * 0.82);
      g.fillStyle(0xf0c14a, 1);
      g.fillRect(-s * 0.42, top - s * 0.08, s * 0.84, s * 0.16);
      g.fillStyle(0xffe08a, 1);
      g.fillRect(-s * 0.1, top - s * 0.04, s * 0.2, s * 0.1);
    } else if (id === "henfish-ears") {
      g.fillStyle(0x2a3348, 1);
      g.fillTriangle(-s * 0.7, top + s * 0.1, -s * 0.38, top - s * 0.7, -s * 0.08, top + s * 0.1);
      g.fillTriangle(s * 0.08, top + s * 0.1, s * 0.38, top - s * 0.7, s * 0.7, top + s * 0.1);
      g.fillStyle(0xff9ec8, 1);
      g.fillTriangle(-s * 0.52, top + s * 0.02, -s * 0.38, top - s * 0.42, -s * 0.22, top + s * 0.02);
      g.fillTriangle(s * 0.22, top + s * 0.02, s * 0.38, top - s * 0.42, s * 0.52, top + s * 0.02);
    } else if (id === "boing-boing") {
      g.fillStyle(0xf4f6fb, 1);
      g.fillEllipse(-s * 0.28, top - s * 0.7, s * 0.28, s * 1.15);
      g.fillEllipse(s * 0.28, top - s * 0.7, s * 0.28, s * 1.15);
      g.fillStyle(0xff9ec8, 1);
      g.fillEllipse(-s * 0.28, top - s * 0.62, s * 0.12, s * 0.85);
      g.fillEllipse(s * 0.28, top - s * 0.62, s * 0.12, s * 0.85);
    } else if (id === "aliens") {
      g.fillStyle(0xc5ced8, 1);
      g.fillTriangle(0, top - s * 0.95, -s * 0.7, top + s * 0.12, s * 0.7, top + s * 0.12);
      g.lineStyle(2, 0x8b97a8, 1);
      g.lineBetween(-s * 0.2, top - s * 0.4, s * 0.15, top - s * 0.15);
      g.lineBetween(-s * 0.35, top - s * 0.05, s * 0.3, top - s * 0.28);
      g.fillStyle(0xe8eef4, 0.7);
      g.fillTriangle(-s * 0.1, top - s * 0.7, -s * 0.28, top - s * 0.2, s * 0.05, top - s * 0.35);
    } else if (id === "sunny-day") {
      g.fillStyle(0xffe14a, 1);
      g.fillEllipse(0, top + s * 0.08, s * 1.7, s * 0.28);
      g.fillStyle(0xffd000, 1);
      g.fillEllipse(0, top - s * 0.18, s * 0.95, s * 0.55);
      g.fillStyle(0xff6b9a, 1);
      g.fillCircle(s * 0.32, top - s * 0.22, s * 0.14);
      g.fillStyle(0xfff6c2, 1);
      g.fillCircle(s * 0.32, top - s * 0.22, s * 0.06);
    } else if (id === "party-polkadots" || id === "party-lightning" || id === "party-half") {
      g.fillStyle(id === "party-half" ? 0x2a3348 : 0xff5a7a, 1);
      g.fillTriangle(0, top - s * 0.95, -s * 0.55, top + s * 0.12, s * 0.55, top + s * 0.12);
      if (id === "party-half") {
        g.fillStyle(0xffe14a, 1);
        g.fillTriangle(0, top - s * 0.95, 0, top + s * 0.12, s * 0.55, top + s * 0.12);
      } else if (id === "party-polkadots") {
        g.fillStyle(0xffe14a, 1);
        g.fillCircle(-s * 0.12, top - s * 0.2, s * 0.08);
        g.fillStyle(0x8be9ff, 1);
        g.fillCircle(s * 0.14, top - s * 0.38, s * 0.07);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(0, top - s * 0.58, s * 0.06);
      } else {
        g.lineStyle(3, 0xffe14a, 1);
        g.beginPath();
        g.moveTo(-s * 0.08, top - s * 0.7);
        g.lineTo(s * 0.1, top - s * 0.42);
        g.lineTo(-s * 0.06, top - s * 0.38);
        g.lineTo(s * 0.12, top - s * 0.08);
        g.strokePath();
      }
      g.fillStyle(0xffe08a, 1);
      g.fillCircle(0, top - s * 0.95, s * 0.1);
    } else if (id === "beep-boop") {
      g.fillStyle(0x8b97a8, 1);
      g.fillEllipse(0, top - s * 0.08, s * 1.15, s * 0.7);
      g.fillStyle(0xc5ced8, 1);
      g.fillRect(-s * 0.06, top - s * 0.7, s * 0.12, s * 0.5);
      g.fillStyle(0x8be9ff, 1);
      g.fillCircle(0, top - s * 0.78, s * 0.14);
      g.fillStyle(0xffffff, 0.8);
      g.fillCircle(-s * 0.04, top - s * 0.82, s * 0.05);
    } else if (id === "santa") {
      g.fillStyle(0xe23b3b, 1);
      g.fillTriangle(s * 0.55, top - s * 0.15, -s * 0.55, top + s * 0.1, s * 0.15, top - s * 0.85);
      g.fillStyle(0xf4f6fb, 1);
      g.fillEllipse(0, top + s * 0.1, s * 1.3, s * 0.28);
      g.fillCircle(s * 0.58, top - s * 0.12, s * 0.16);
    } else if (id === "let-there-be-light") {
      g.fillStyle(0xf0c14a, 1);
      g.fillTriangle(-s * 0.7, top + s * 0.12, s * 0.7, top + s * 0.12, s * 0.38, top - s * 0.55);
      g.fillTriangle(-s * 0.7, top + s * 0.12, s * 0.38, top - s * 0.55, -s * 0.38, top - s * 0.55);
      g.fillStyle(0xfff3a8, 1);
      g.fillRect(-s * 0.38, top - s * 0.62, s * 0.76, s * 0.1);
      g.fillStyle(0xffe08a, 0.45);
      g.fillEllipse(0, top + s * 0.2, s * 1.1, s * 0.22);
    } else if (id === "bulbz") {
      g.fillStyle(0xfff3a8, 0.95);
      g.fillCircle(0, top - s * 0.38, s * 0.42);
      g.fillStyle(0xc5ced8, 1);
      g.fillRect(-s * 0.18, top - s * 0.02, s * 0.36, s * 0.22);
      g.lineStyle(2, 0x8b97a8, 1);
      g.lineBetween(-s * 0.18, top + s * 0.06, s * 0.18, top + s * 0.06);
      g.lineBetween(-s * 0.18, top + s * 0.14, s * 0.18, top + s * 0.14);
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(-s * 0.12, top - s * 0.5, s * 0.1);
    } else if (id === "disco-hair") {
      g.fillStyle(0x2a1a10, 1);
      g.fillCircle(0, top - s * 0.28, s * 0.72);
      g.fillCircle(-s * 0.42, top - s * 0.05, s * 0.38);
      g.fillCircle(s * 0.42, top - s * 0.05, s * 0.38);
      g.fillStyle(0x3d2818, 1);
      g.fillCircle(-s * 0.18, top - s * 0.42, s * 0.22);
    } else if (id === "disco-ball") {
      g.fillStyle(0xc5ced8, 1);
      g.fillCircle(0, top - s * 0.42, s * 0.48);
      g.lineStyle(1, 0x6a7380, 1);
      g.strokeCircle(0, top - s * 0.42, s * 0.48);
      g.lineBetween(-s * 0.48, top - s * 0.42, s * 0.48, top - s * 0.42);
      g.lineBetween(0, top - s * 0.9, 0, top + s * 0.06);
      g.lineBetween(-s * 0.34, top - s * 0.76, s * 0.34, top - s * 0.08);
      g.lineBetween(s * 0.34, top - s * 0.76, -s * 0.34, top - s * 0.08);
      g.fillStyle(0xffffff, 0.7);
      g.fillRect(-s * 0.12, top - s * 0.62, s * 0.1, s * 0.1);
    } else if (id === "dropped-it") {
      g.fillStyle(0xd9a066, 1);
      g.fillTriangle(0, top + s * 0.18, -s * 0.28, top - s * 0.35, s * 0.28, top - s * 0.35);
      g.fillStyle(0xff9ec8, 1);
      g.fillEllipse(0, top - s * 0.42, s * 0.7, s * 0.38);
      g.fillStyle(0xff9ec8, 1);
      g.fillEllipse(-s * 0.28, top - s * 0.05, s * 0.16, s * 0.28);
      g.fillEllipse(s * 0.22, top + s * 0.02, s * 0.12, s * 0.22);
    } else if (id === "hot") {
      g.fillStyle(0xff7a1a, 1);
      g.fillTriangle(-s * 0.55, top + s * 0.1, -s * 0.28, top - s * 0.7, 0, top + s * 0.1);
      g.fillTriangle(-s * 0.18, top + s * 0.1, 0, top - s * 0.95, s * 0.22, top + s * 0.1);
      g.fillTriangle(s * 0.05, top + s * 0.1, s * 0.38, top - s * 0.62, s * 0.58, top + s * 0.1);
      g.fillStyle(0xffe14a, 1);
      g.fillTriangle(-s * 0.12, top + s * 0.08, 0, top - s * 0.55, s * 0.14, top + s * 0.08);
    } else if (id === "cock-a-doodle-doo") {
      g.fillStyle(0xe23b3b, 1);
      g.fillTriangle(-s * 0.42, top + s * 0.08, -s * 0.28, top - s * 0.55, -s * 0.08, top + s * 0.08);
      g.fillTriangle(-s * 0.12, top + s * 0.08, 0, top - s * 0.78, s * 0.14, top + s * 0.08);
      g.fillTriangle(s * 0.08, top + s * 0.08, s * 0.28, top - s * 0.5, s * 0.42, top + s * 0.08);
    } else if (id === "one-hair") {
      g.lineStyle(Math.max(2, s * 0.1), 0x2a1a10, 1);
      g.lineBetween(0, top + s * 0.05, 0, top - s * 0.95);
    } else if (id === "cool-hair") {
      g.fillStyle(0x1c2230, 1);
      g.fillTriangle(-s * 0.7, top + s * 0.12, -s * 0.15, top - s * 0.15, -s * 0.55, top - s * 0.55);
      g.fillTriangle(-s * 0.35, top + s * 0.05, s * 0.15, top - s * 0.85, s * 0.05, top - s * 0.1);
      g.fillTriangle(s * 0.05, top + s * 0.08, s * 0.62, top - s * 0.42, s * 0.55, top + s * 0.1);
    } else if (id === "gordan-bloxxy") {
      g.fillStyle(0xf0d060, 1);
      g.fillTriangle(-s * 0.65, top + s * 0.12, -s * 0.2, top - s * 0.2, -s * 0.5, top - s * 0.7);
      g.fillTriangle(-s * 0.3, top + s * 0.05, s * 0.2, top - s * 0.9, s * 0.1, top - s * 0.05);
      g.fillTriangle(s * 0.05, top + s * 0.1, s * 0.7, top - s * 0.35, s * 0.45, top + s * 0.12);
      g.fillStyle(0xffe08a, 1);
      g.fillTriangle(-s * 0.1, top - s * 0.2, s * 0.15, top - s * 0.7, s * 0.05, top - s * 0.15);
    } else if (id === "stix-brows") {
      g.lineStyle(Math.max(3, s * 0.14), 0x2a1a10, 1);
      g.beginPath();
      g.arc(-s * 0.32, top - s * 0.28, s * 0.28, Math.PI * 1.05, Math.PI * 1.85, false);
      g.strokePath();
      g.beginPath();
      g.arc(s * 0.32, top - s * 0.28, s * 0.28, Math.PI * 1.15, Math.PI * 1.95, false);
      g.strokePath();
    } else if (id === "poorly-drawn") {
      g.lineStyle(Math.max(2, s * 0.12), 0x3d4a63, 1);
      g.beginPath();
      g.moveTo(-s * 0.55, top + s * 0.1);
      g.lineTo(-s * 0.4, top - s * 0.35);
      g.lineTo(-s * 0.05, top - s * 0.55);
      g.lineTo(s * 0.35, top - s * 0.28);
      g.lineTo(s * 0.58, top + s * 0.12);
      g.strokePath();
      g.lineBetween(-s * 0.5, top + s * 0.08, s * 0.52, top + s * 0.14);
    } else if (id === "ouch") {
      g.fillStyle(0xc5ced8, 1);
      g.fillTriangle(s * 0.15, 0, s * 0.55, -s * 0.12, s * 0.55, s * 0.12);
      g.fillStyle(0x8b5a2b, 1);
      g.fillRect(s * 0.5, -s * 0.06, s * 0.7, s * 0.12);
      g.fillStyle(0xe23b3b, 1);
      g.fillTriangle(s * 1.15, 0, s * 1.45, -s * 0.22, s * 1.35, 0);
      g.fillStyle(0xf4f6fb, 1);
      g.fillTriangle(s * 1.15, 0, s * 1.45, s * 0.22, s * 1.35, 0);
    }
  }

  function ensureHatGfx(scene, key) {
    if (hats[key] && hats[key].scene) {
      return hats[key];
    }
    var g = scene.add.graphics();
    g.setDepth(11);
    g.setName(key === "p2" ? "hat-p2" : "hat-p1");
    hats[key] = g;
    return g;
  }

  function paintPlayerHat(scene, sprite, who, facing, downed) {
    if (!scene || !sprite) {
      return;
    }
    var g = ensureHatGfx(scene, who === 2 ? "p2" : "p1");
    var id = hatOf(who);
    var face = facing < 0 ? -1 : 1;
    g.setPosition(sprite.x, sprite.y);
    g.setScale(face, 1);
    g.setVisible(!!id && id !== "none");
    g.setAlpha(downed ? 0.35 : (sprite.alpha == null ? 1 : sprite.alpha));
    drawHat(g, id, (C.PLAYER_SIZE || 36) / 2);
  }

  function tickPlay(scene, time) {
    tickBoxes(scene, time);
    var player = VX.fx && VX.fx.bridge && VX.fx.bridge.player ? VX.fx.bridge.player() : null;
    var face = 1;
    if (VX.fx && VX.fx.bridge && VX.fx.bridge.facing) {
      face = VX.fx.bridge.facing();
    }
    var p1Down = !!(VX.coop && VX.coop.active && VX.coop.active() && VX.coop.p1Downed && VX.coop.p1Downed());
    paintPlayerHat(scene, player, 1, face, p1Down);
    if (VX.coop && VX.coop.active && VX.coop.active() && VX.coop.partner) {
      var p2 = VX.coop.partner();
      var p2Face = 1;
      if (p2 && p2.body && p2.body.velocity) {
        p2Face = p2.body.velocity.x < -8 ? -1 : (p2.flipX ? -1 : 1);
      }
      if (VX.coop.p2Facing) {
        p2Face = VX.coop.p2Facing();
      }
      paintPlayerHat(scene, p2, 2, p2Face, !!(VX.coop.p2Downed && VX.coop.p2Downed()));
    } else if (hats.p2) {
      hats.p2.setVisible(false);
    }
  }

  function bootPlay(scene, floor) {
    hats = { p1: null, p2: null };
    beginRun(floor);
    spawnBoxes(scene, floor);
    tickPlay(scene, 0);
  }

  function setLiveHats(hatP1, hatP2) {
    liveHats = {
      p1: known(hatP1) ? hatP1 : "none",
      p2: known(hatP2) ? hatP2 : "none"
    };
  }

  function clearLiveHats() {
    liveHats = null;
  }

  function packHats() {
    return { hatP1: hatOf(1), hatP2: hatOf(2) };
  }

  // ----- title overlay -----
  function makeBtn(scene, x, y, w, h, label, name) {
    var rect = scene.add.rectangle(x, y, w, h, 0x141820, 1);
    rect.setStrokeStyle(2, 0x8be9ff, 1);
    rect.setDepth(14);
    rect.setName(name);
    rect.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);
    if (rect.input) {
      rect.input.cursor = "pointer";
    }
    var text = scene.add.text(x, y, label, {
      fontFamily: FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0.5);
    text.setDepth(15);
    text.setName(name + "-label");
    if (text.disableInteractive) {
      text.disableInteractive();
    }
    return { button: rect, text: text };
  }

  function buildTitle(scene) {
    var nodes = [];
    var heading = scene.add.text(VIEW_W / 2, 148, "COSMETICS", {
      fontFamily: FONT,
      fontSize: "28px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    heading.setOrigin(0.5);
    heading.setDepth(14);
    heading.setName("cosmetics-heading");
    heading.setInteractive(new Phaser.Geom.Rectangle(-90, -18, 180, 36), Phaser.Geom.Rectangle.Contains);
    if (heading.input) {
      heading.input.cursor = "pointer";
    }
    heading.on("pointerdown", function (pointer) {
      if (pointer && !pointer.wasTouch && pointer.button !== 0 && pointer.button !== undefined) {
        return;
      }
      heading.setScale(1.06);
      if (scene.tweens) {
        scene.tweens.add({
          targets: heading,
          scaleX: 1,
          scaleY: 1,
          duration: 120
        });
      }
      if (VX.audio && VX.audio.playSound) {
        VX.audio.playSound("switch");
      }
      onBannerClick(scene);
    });
    nodes.push(heading);

    var count = scene.add.text(VIEW_W / 2, 176, "0 / 23", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffe08a"
    });
    count.setOrigin(0.5);
    count.setDepth(14);
    count.setName("cosmetics-count");
    nodes.push(count);

    var tabP1 = makeBtn(scene, VIEW_W / 2 - 70, 202, 90, 26, "P1", "cosmetics-tab-p1");
    var tabP2 = makeBtn(scene, VIEW_W / 2 + 70, 202, 90, 26, "P2", "cosmetics-tab-p2");
    nodes.push(tabP1.button, tabP1.text, tabP2.button, tabP2.text);

    var previewSq = scene.add.rectangle(118, 268, 44, 44, 0xf4f6fb, 1);
    previewSq.setStrokeStyle(2, 0x10141e, 1);
    previewSq.setDepth(14);
    previewSq.setName("cosmetics-preview-square");
    var previewHat = scene.add.graphics();
    previewHat.setDepth(15);
    previewHat.setName("cosmetics-preview-hat");
    previewHat.setPosition(118, 268);
    var previewName = scene.add.text(118, 304, "None", {
      fontFamily: FONT,
      fontSize: "12px",
      fontStyle: "bold",
      color: "#c9d4e4",
      align: "center",
      wordWrap: { width: 110 }
    });
    previewName.setOrigin(0.5, 0);
    previewName.setDepth(14);
    previewName.setName("cosmetics-preview-name");
    nodes.push(previewSq, previewHat, previewName);

    var cells = [];
    var gridLeft = 188;
    var gridTop = 228;
    var cellW = 84;
    var cellH = 78;
    var n;
    for (n = 0; n < GRID_IDS.length; n += 1) {
      var col = n % COLS;
      var row = Math.floor(n / COLS);
      var x = gridLeft + col * cellW + cellW / 2;
      var y = gridTop + row * cellH + cellH / 2;
      var id = GRID_IDS[n];
      var bg = scene.add.rectangle(x, y, 76, 70, 0x141820, 1);
      bg.setStrokeStyle(2, 0x3d4a63, 1);
      bg.setDepth(14);
      bg.setName("cosmetics-cell-" + id);
      bg.setInteractive(new Phaser.Geom.Rectangle(0, 0, 76, 70), Phaser.Geom.Rectangle.Contains);
      if (bg.input) {
        bg.input.cursor = "pointer";
      }
      var hat = scene.add.graphics();
      hat.setDepth(15);
      hat.setPosition(x, y - 8);
      hat.setName("cosmetics-hat-" + id);
      var square = scene.add.rectangle(x, y - 4, 22, 22, 0xf4f6fb, 1);
      square.setDepth(14);
      square.setName("cosmetics-square-" + id);
      var label = scene.add.text(x, y + 24, spec(id).name, {
        fontFamily: FONT,
        fontSize: "9px",
        color: "#f4f6fb",
        align: "center",
        wordWrap: { width: 72 }
      });
      label.setOrigin(0.5);
      label.setDepth(15);
      label.setName("cosmetics-label-" + id);
      var mystery = scene.add.text(x, y - 2, "???", {
        fontFamily: FONT,
        fontSize: "14px",
        fontStyle: "bold",
        color: "#8b93a3"
      });
      mystery.setOrigin(0.5);
      mystery.setDepth(16);
      mystery.setName("cosmetics-mystery-" + id);
      cells.push({
        id: id,
        bg: bg,
        hat: hat,
        square: square,
        label: label,
        mystery: mystery,
        x: x,
        y: y
      });
      nodes.push(bg, hat, square, label, mystery);
    }

    var hint = scene.add.text(VIEW_W / 2, 468, "", {
      fontFamily: FONT,
      fontSize: "14px",
      color: "#c9d4e4"
    });
    hint.setOrigin(0.5);
    hint.setDepth(14);
    hint.setName("cosmetics-hint");
    nodes.push(hint);

    var back = makeBtn(scene, VIEW_W / 2, 508, 180, 28, "Back", "cosmetics-back");
    nodes.push(back.button, back.text);

    ui = {
      scene: scene,
      nodes: nodes,
      heading: heading,
      count: count,
      tabP1: tabP1,
      tabP2: tabP2,
      previewSq: previewSq,
      previewHat: previewHat,
      previewName: previewName,
      cells: cells,
      hint: hint,
      back: back,
      who: 1,
      index: 0,
      visible: false
    };

    function pickCell(index) {
      ui.index = index;
      var cell = cells[index];
      if (!cell) {
        return;
      }
      ui.hint.setText(isUnlocked(cell.id) ? spec(cell.id).name : hintFor(cell.id));
      if (isUnlocked(cell.id) && VX.progress && VX.progress.setHat) {
        VX.progress.setHat(ui.who, cell.id);
      }
      refreshUi();
    }

    tabP1.button.on("pointerup", function () {
      ui.who = 1;
      refreshUi();
    });
    tabP2.button.on("pointerup", function () {
      ui.who = 2;
      refreshUi();
    });
    back.button.on("pointerup", function () {
      if (VX.title && VX.title.showTitleMode) {
        VX.title.showTitleMode(scene, "menu");
      }
    });
    for (n = 0; n < cells.length; n += 1) {
      (function (index) {
        cells[index].bg.on("pointerover", function () {
          ui.index = index;
          ui.hint.setText(isUnlocked(cells[index].id) ? spec(cells[index].id).name : hintFor(cells[index].id));
          paintUiFocus();
        });
        cells[index].bg.on("pointerup", function (pointer) {
          if (pointer && !pointer.wasTouch && pointer.button !== 0 && pointer.button !== undefined) {
            return;
          }
          pickCell(index);
        });
      })(n);
    }

    ui.pickCell = pickCell;
    setTitleVisible(false);
    refreshUi();
    return ui;
  }

  function paintUiFocus() {
    if (!uiLive()) {
      return;
    }
    var n;
    for (n = 0; n < ui.cells.length; n += 1) {
      var cell = ui.cells[n];
      var on = n === ui.index;
      var equipped = hatOf(ui.who) === cell.id;
      cell.bg.setStrokeStyle(on ? 3 : 2, on || equipped ? 0x8be9ff : 0x3d4a63, 1);
      cell.bg.setFillStyle(equipped ? 0x1c3040 : 0x141820, 1);
    }
    ui.tabP1.button.setFillStyle(ui.who === 1 ? 0x8be9ff : 0x141820, 1);
    ui.tabP1.text.setColor(ui.who === 1 ? "#102028" : "#f4f6fb");
    ui.tabP2.button.setFillStyle(ui.who === 2 ? 0x8be9ff : 0x141820, 1);
    ui.tabP2.text.setColor(ui.who === 2 ? "#102028" : "#f4f6fb");
  }

  function uiLive() {
    return !!(ui && ui.scene && ui.scene.sys && ui.count && ui.count.scene && ui.scene.sys.isActive());
  }

  function refreshUi() {
    if (!uiLive()) {
      return;
    }
    ui.count.setText(unlockedCount() + " / 23");
    var n;
    for (n = 0; n < ui.cells.length; n += 1) {
      var cell = ui.cells[n];
      var open = isUnlocked(cell.id);
      cell.hat.clear();
      if (open) {
        cell.square.setVisible(cell.id !== "none");
        cell.mystery.setVisible(false);
        cell.label.setText(spec(cell.id).name);
        cell.label.setColor("#f4f6fb");
        if (cell.id === "none") {
          drawNoneIcon(cell.hat, 16);
        } else {
          drawHat(cell.hat, cell.id, 12);
        }
      } else {
        cell.square.setVisible(false);
        cell.mystery.setVisible(true);
        cell.label.setText("???");
        cell.label.setColor("#8b93a3");
        drawSilhouette(cell.hat, 14);
      }
    }
    var shown = GRID_IDS[ui.index] || "none";
    var previewId = isUnlocked(shown) ? shown : hatOf(ui.who);
    ui.previewHat.clear();
    if (previewId && previewId !== "none") {
      drawHat(ui.previewHat, previewId, 22);
    }
    ui.previewName.setText(isUnlocked(shown) ? spec(shown).name : "???");
    ui.hint.setText(isUnlocked(shown) ? spec(shown).name : hintFor(shown));
    paintUiFocus();
  }

  function setTitleVisible(on) {
    if (!uiLive() && !(ui && ui.nodes)) {
      return;
    }
    if (!ui) {
      return;
    }
    ui.visible = !!on;
    var n;
    for (n = 0; n < ui.nodes.length; n += 1) {
      var node = ui.nodes[n];
      if (!node || !node.setVisible) {
        continue;
      }
      node.setVisible(!!on);
      if (node.input) {
        node.input.enabled = !!on;
      }
    }
    if (on && uiLive()) {
      refreshUi();
    }
  }

  function handleTitleTap(tap) {
    if (!ui || !ui.visible) {
      return false;
    }
    if (tap === "back") {
      if (VX.title && VX.title.showTitleMode && ui.scene) {
        VX.title.showTitleMode(ui.scene, "menu");
      }
      return true;
    }
    if (tap === "left") {
      ui.index = (ui.index + GRID_IDS.length - 1) % GRID_IDS.length;
      ui.hint.setText(isUnlocked(GRID_IDS[ui.index]) ? spec(GRID_IDS[ui.index]).name : hintFor(GRID_IDS[ui.index]));
      paintUiFocus();
      refreshUi();
      return true;
    }
    if (tap === "right") {
      ui.index = (ui.index + 1) % GRID_IDS.length;
      ui.hint.setText(isUnlocked(GRID_IDS[ui.index]) ? spec(GRID_IDS[ui.index]).name : hintFor(GRID_IDS[ui.index]));
      paintUiFocus();
      refreshUi();
      return true;
    }
    if (tap === "up") {
      ui.index = (ui.index - COLS + GRID_IDS.length) % GRID_IDS.length;
      ui.hint.setText(isUnlocked(GRID_IDS[ui.index]) ? spec(GRID_IDS[ui.index]).name : hintFor(GRID_IDS[ui.index]));
      refreshUi();
      return true;
    }
    if (tap === "down") {
      ui.index = (ui.index + COLS) % GRID_IDS.length;
      ui.hint.setText(isUnlocked(GRID_IDS[ui.index]) ? spec(GRID_IDS[ui.index]).name : hintFor(GRID_IDS[ui.index]));
      refreshUi();
      return true;
    }
    if (tap === "go") {
      ui.pickCell(ui.index);
      return true;
    }
    return true;
  }

  function titleNodes() {
    return ui ? ui.nodes : [];
  }

  VX.cosmetics = {
    CATALOG: CATALOG,
    GRID_IDS: GRID_IDS,
    CHAINS: CHAINS,
    BOX_SPOTS: BOX_SPOTS,
    known: known,
    spec: spec,
    isUnlocked: isUnlocked,
    unlockedCount: unlockedCount,
    hintFor: hintFor,
    hatOf: hatOf,
    unlock: unlock,
    beginRun: beginRun,
    bootPlay: bootPlay,
    tickPlay: tickPlay,
    onEnemyDown: onEnemyDown,
    onFloorClear: onFloorClear,
    onHoleClick: onHoleClick,
    onLogoClick: onLogoClick,
    onBannerClick: onBannerClick,
    resetTitleSecrets: resetTitleSecrets,
    buildTitle: buildTitle,
    setTitleVisible: setTitleVisible,
    refreshUi: refreshUi,
    handleTitleTap: handleTitleTap,
    titleNodes: titleNodes,
    setLiveHats: setLiveHats,
    clearLiveHats: clearLiveHats,
    packHats: packHats,
    drawHat: drawHat,
    floorCosmeticEarned: function () {
      return !!run.earned;
    },
    runKills: function () {
      return run.kills;
    },
    boxes: function () {
      return run.boxes.slice();
    },
    boxSpawned: function (id) {
      var n;
      for (n = 0; n < run.boxes.length; n += 1) {
        if (run.boxes[n].id === id && run.boxes[n].node && run.boxes[n].node.scene) {
          return true;
        }
      }
      return false;
    },
    debugUnlock: function (id) {
      return unlock(id, sceneNow(null));
    },
    ui: function () {
      return ui;
    },
    toastText: function () {
      return toast && toast.scene ? toast.text : "";
    }
  };
})();
