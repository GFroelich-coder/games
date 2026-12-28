// 2-Player co-op. Local couch play and the online guest/host loop share this
// state. game.js keeps Player 1; this module owns Player 2, revive bubbles,
// shared camera, bubble-back, and the 2P HUD.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var HEART_HP = 20;
  var REVIVE_HP = HEART_HP * 2;
  var OFFSCREEN_MS = 2000;
  var BUBBLE_PULL = 0.18;

  var bridge = null;
  var session = {
    mode: "1p",
    p1: "vertixe",
    p2: "blockster",
    room: "",
    joinCode: ""
  };
  var live = null;
  var testInput = null;
  var padPrev = [{}, {}];
  var p2StartPrev = false;
  var netAcc = 0;
  var guestSnap = null;
  var disconnectShown = false;
  var guestReady = false;
  var startRetry = 0;
  var pendingEdges = { jump: false, punch: false };
  var sampledGuest = null;
  var INPUT_STALE_MS = 180;

  function C() {
    return VX.config || {};
  }

  function active() {
    return session.mode === "local" || session.mode === "host" || session.mode === "join";
  }

  function guestView() {
    return session.mode === "join";
  }

  function hostView() {
    return session.mode === "host";
  }

  function siblingSpec(id) {
    if (VX.siblings && VX.siblings.get) {
      return VX.siblings.get(id);
    }
    return { id: "vertixe", name: "VertiXe", color: 0xf4f6fb, fist: 0xd5e2f2, hpBonus: 0, speedMul: 1, jumpMul: 1, fireMul: 1, punchMul: 1, ammoBonus: 0 };
  }

  function unlockedFor(id, slot) {
    if (!VX.siblings) {
      return id === "vertixe";
    }
    if (VX.siblings.unlocked(id)) {
      return true;
    }
    // Fresh save: Blockster is P2's starter partner so Floor 1 always works.
    if (slot === 2 && id === "blockster" && !VX.siblings.unlocked("blockster")) {
      return true;
    }
    return false;
  }

  function defaultP2(p1) {
    var roster = VX.siblings ? VX.siblings.roster() : [{ id: "blockster" }, { id: "vertixe" }];
    var i;
    for (i = 0; i < roster.length; i += 1) {
      if (roster[i].id !== p1 && unlockedFor(roster[i].id, 2)) {
        return roster[i].id;
      }
    }
    return p1 === "blockster" ? "vertixe" : "blockster";
  }

  function setMode(mode) {
    session.mode = mode === "local" || mode === "host" || mode === "join" ? mode : "1p";
    return session.mode;
  }

  function setSiblings(p1, p2) {
    var a = p1 && unlockedFor(p1, 1) ? p1 : "vertixe";
    var b = p2 && unlockedFor(p2, 2) ? p2 : defaultP2(a);
    if (a === b) {
      b = defaultP2(a);
    }
    session.p1 = a;
    session.p2 = b;
    if (VX.progress && VX.progress.setSibling) {
      VX.progress.setSibling(a);
    }
    return { p1: session.p1, p2: session.p2 };
  }

  function cycleSibling(slot, dir) {
    var roster = VX.siblings ? VX.siblings.roster() : [];
    if (!roster.length) {
      return slot === 2 ? session.p2 : session.p1;
    }
    var current = slot === 2 ? session.p2 : session.p1;
    var other = slot === 2 ? session.p1 : session.p2;
    var start = 0;
    var i;
    for (i = 0; i < roster.length; i += 1) {
      if (roster[i].id === current) {
        start = i;
        break;
      }
    }
    var step = dir < 0 ? -1 : 1;
    for (i = 1; i <= roster.length; i += 1) {
      var idx = (start + step * i + roster.length * 4) % roster.length;
      var id = roster[idx].id;
      if (id !== other && unlockedFor(id, slot)) {
        if (slot === 2) {
          session.p2 = id;
        } else {
          session.p1 = id;
          if (VX.progress && VX.progress.setSibling) {
            VX.progress.setSibling(id);
          }
        }
        return id;
      }
    }
    return current;
  }

  function resetLive() {
    live = null;
    guestSnap = null;
    netAcc = 0;
    disconnectShown = false;
    testInput = null;
    padPrev = [{}, {}];
    p2StartPrev = false;
  }

  function blankP2(maxHealth) {
    return {
      sprite: null,
      left: null,
      right: null,
      tag: null,
      bubble: null,
      reviveLabel: null,
      health: maxHealth,
      maxHealth: maxHealth,
      score: 0,
      ammo: 0,
      magRounds: 0,
      hasGun: false,
      hasPlasma: false,
      hasRatchet: false,
      hasOoze: false,
      hasWave: false,
      hasFlail: false,
      hasRhombus: false,
      facing: 1,
      punchTimer: 0,
      punchCooldown: 0,
      fireCooldown: 0,
      coyote: 120,
      jumpBuffer: 0,
      jumpsUsed: 0,
      wasPlanted: true,
      invincible: 0,
      flash: 0,
      downed: false,
      offscreenMs: 0,
      shots: [],
      cabinets: {},
      racks: {}
    };
  }

  function p1Max() {
    if (bridge && bridge.maxHealth) {
      return bridge.maxHealth();
    }
    return 100;
  }

  function p2Max() {
    var base = p1Max() - (VX.siblings ? VX.siblings.hpBonus() : 0);
    var spec = siblingSpec(session.p2);
    return Math.max(HEART_HP, base + (spec.hpBonus || 0));
  }

  function applySkin(sprite, fists, id) {
    var spec = siblingSpec(id);
    if (sprite && sprite.setTint) {
      if (spec.id === "vertixe") {
        if (sprite.clearTint) {
          sprite.clearTint();
        }
      } else {
        sprite.setTint(spec.color);
      }
    }
    var list = fists || [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i] && list[i].setFillStyle) {
        list[i].setFillStyle(spec.fist, 1);
      }
    }
  }

  function makeTag(scene, label, color) {
    var text = scene.add.text(0, 0, label, {
      fontFamily: C().FONT,
      fontSize: "12px",
      fontStyle: "bold",
      color: color,
      stroke: "#10141e",
      strokeThickness: 3
    });
    text.setOrigin(0.5, 1);
    text.setDepth(18);
    text.setName("coop-tag-" + label.toLowerCase());
    return text;
  }

  function spawnP2(scene) {
    var size = C().PLAYER_SIZE || 36;
    var startX = (C().START_X || 160) + 52;
    var startY = C().START_Y || ((C().GROUND_TOP || 1020) - size / 2);
    var sprite = scene.physics.add.sprite(startX, startY, "vertixe");
    sprite.setName("player-2");
    sprite.setCollideWorldBounds(true);
    sprite.setMaxVelocity(4000, C().MAX_FALL_SPEED || 980);
    sprite.setBounce(0);
    sprite.setDepth(8);
    if (bridge && bridge.solidsGroup) {
      scene.physics.add.collider(sprite, bridge.solidsGroup);
    }
    bindP2Movers(scene, sprite);
    var left = scene.add.circle(0, 0, C().FIST_RADIUS || 6, 0xd5e2f2);
    var right = scene.add.circle(0, 0, C().FIST_RADIUS || 6, 0xd5e2f2);
    left.setStrokeStyle(2, 0x10141e);
    right.setStrokeStyle(2, 0x10141e);
    left.setDepth(7);
    right.setDepth(7);
    applySkin(sprite, [left, right], session.p2);
    live.p2.sprite = sprite;
    live.p2.left = left;
    live.p2.right = right;
    live.p2.gun = scene.add.image(startX, startY, "gun-icon");
    live.p2.gun.setScale(0.7);
    live.p2.gun.setDepth(9);
    live.p2.gun.setVisible(false);
    live.p2.gun.setName("p2-held-gun");
    live.p2.tag = makeTag(scene, "P2", "#ffd0c9");
    sprite.setAlpha(1);
    left.setAlpha(1);
    right.setAlpha(1);
    live.p1Tag = makeTag(scene, "P1", "#d7e6ff");
    live.cam = scene.add.rectangle(sprite.x, sprite.y, 4, 4, 0x000000, 0);
    live.cam.setName("coop-camera");
    scene.cameras.main.startFollow(live.cam, true, 0.12, 0.12);
  }

  function addHud(scene) {
    var font = C().FONT;
    live.hudP1 = scene.add.text(16, 154, "P1  0", {
      fontFamily: font,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#d7e6ff",
      stroke: "#10141e",
      strokeThickness: 3
    });
    live.hudP2 = scene.add.text(16, 172, "P2  0", {
      fontFamily: font,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffd0c9",
      stroke: "#10141e",
      strokeThickness: 3
    });
    live.hudHearts = scene.add.text(16, 190, "", {
      fontFamily: font,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 3
    });
    live.hudAmmo = scene.add.text(16, 208, "", {
      fontFamily: font,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 3
    });
    var nodes = [live.hudP1, live.hudP2, live.hudHearts, live.hudAmmo];
    var i;
    for (i = 0; i < nodes.length; i += 1) {
      nodes[i].setScrollFactor(0);
      nodes[i].setDepth(25);
    }
    live.hudP1.setName("hud-p1-score");
    live.hudP2.setName("hud-p2-score");
    live.hudHearts.setName("hud-p2-hearts");
    live.hudAmmo.setName("hud-p2-ammo");
  }

  function paintHud() {
    if (!live || !bridge) {
      return;
    }
    var p1Score = bridge.p1Score ? bridge.p1Score() : 0;
    live.p2Score = live.p2.score;
    if (live.hudP1) {
      live.hudP1.setText("P1  " + p1Score);
    }
    if (live.hudP2) {
      live.hudP2.setText("P2  " + live.p2.score);
    }
    if (live.hudHearts) {
      var hearts = Math.max(0, Math.ceil(live.p2.health / HEART_HP));
      live.hudHearts.setText("P2 HP " + Math.round(live.p2.health) + "  ♥" + hearts);
    }
    if (live.hudAmmo) {
      live.hudAmmo.setText(live.p2.hasGun || live.p2.hasWave || live.p2.hasRhombus || live.p2.hasPlasma ? ("P2 Ammo " + (live.p2.hasPlasma ? "∞" : live.p2.ammo)) : "P2 Fists");
    }
  }

  function boot(scene) {
    resetLive();
    if (!active() || !scene || !bridge) {
      if (VX.cosmetics && VX.cosmetics.clearLiveHats) {
        VX.cosmetics.clearLiveHats();
      }
      return;
    }
    if (session.p1 && VX.progress && VX.progress.setSibling) {
      VX.progress.setSibling(session.p1);
    }
    live = {
      scene: scene,
      p2: blankP2(p2Max()),
      p1Downed: false,
      p1Bubble: null,
      p1Revive: null,
      p1Offscreen: 0,
      p1Tag: null,
      cam: null,
      lastHitter: 1,
      p1Cabinets: {},
      disconnect: null,
      keyPrev: { jump: false, punch: false },
      remoteInput: null,
      remoteAge: 0,
      edgePending: { jump: false, punch: false }
    };
    spawnP2(scene);
    addHud(scene);
    paintHud();
    if (bridge.boss) {
      scaleBoss(bridge.boss);
    }
    guestReady = false;
    startRetry = 0;
    pendingEdges = { jump: false, punch: false };
    sampledGuest = null;
    if (session.mode === "host" && VX.netCoop) {
      var hats = VX.cosmetics && VX.cosmetics.packHats ? VX.cosmetics.packHats() : { hatP1: "none", hatP2: "none" };
      VX.netCoop.send({ t: "start", floor: bridge.floor ? bridge.floor() : 1, p1: session.p1, p2: session.p2, hatP1: hats.hatP1, hatP2: hats.hatP2 });
    }
    if (session.mode === "join" && VX.netCoop) {
      var guestHat = VX.progress && VX.progress.hatP1 ? VX.progress.hatP1() : "none";
      VX.netCoop.send({ t: "ready", floor: bridge.floor ? bridge.floor() : 1, hat: guestHat });
    }
    if (session.mode === "host" && VX.cosmetics && VX.cosmetics.setLiveHats && VX.progress) {
      VX.cosmetics.setLiveHats(VX.progress.hatP1(), VX.progress.hatP2());
    } else if (session.mode === "local" && VX.cosmetics && VX.cosmetics.clearLiveHats) {
      VX.cosmetics.clearLiveHats();
    }
  }

  function scaleBoss(boss) {
    if (!active() || !boss || boss.coopScaled) {
      return boss;
    }
    var hp = Math.round((boss.maxHp || boss.hp || 0) * 1.5);
    if (hp > 0) {
      boss.maxHp = hp;
      boss.hp = hp;
      boss.coopScaled = true;
    }
    return boss;
  }

  function scaleMini(rookie) {
    if (!active() || !rookie || rookie.coopScaled) {
      return rookie;
    }
    var name = rookie.miniName || "";
    if (name !== "ADVANCED" && name !== "ADVANCED GEAR" && name !== "ADVANCED POWER") {
      return rookie;
    }
    var hp = Math.round((rookie.maxHp || rookie.hp || 0) * 1.5);
    rookie.maxHp = hp;
    rookie.hp = hp;
    rookie.coopScaled = true;
    return rookie;
  }

  function hpMul() {
    return active() ? 1.5 : 1;
  }

  function p1Sprite() {
    return bridge && bridge.player ? bridge.player : null;
  }

  function p2Sprite() {
    return live && live.p2 ? live.p2.sprite : null;
  }

  function p1Alive() {
    if (!bridge) {
      return true;
    }
    if (live && live.p1Downed) {
      return false;
    }
    return (bridge.health ? bridge.health() : 1) > 0;
  }

  function p2Alive() {
    return !!(live && live.p2 && !live.p2.downed && live.p2.health > 0);
  }

  function partnerAlive(who) {
    return who === 1 ? p2Alive() : p1Alive();
  }

  function safeSpot(near) {
    var ground = C().GROUND_TOP || 1020;
    var size = C().PLAYER_SIZE || 36;
    var x = near && near.x ? near.x + 58 : (C().START_X || 160);
    var y = near && near.y ? near.y : ground - size / 2;
    if (near && near.body) {
      y = near.body.bottom - size / 2 - 2;
    }
    if (y > ground + 40) {
      y = ground - size / 2 - 2;
    }
    var spikes = bridge && bridge.spikeStrips ? bridge.spikeStrips : [];
    var i;
    for (i = 0; i < spikes.length; i += 1) {
      var spike = spikes[i];
      if (x > spike.x - 8 && x < spike.x + spike.w + 8) {
        x = spike.x - 40;
      }
    }
    return { x: x, y: y };
  }

  function placeBubble(who) {
    if (!live) {
      return;
    }
    var scene = live.scene;
    var partner = who === 1 ? p2Sprite() : p1Sprite();
    var spot = safeSpot(partner);
    var bubble;
    var label;
    if (who === 1) {
      bubble = live.p1Bubble;
      label = live.p1Revive;
    } else {
      bubble = live.p2.bubble;
      label = live.p2.reviveLabel;
    }
    if (!bubble) {
      bubble = scene.add.circle(spot.x, spot.y, 28, 0x8be9ff, 0.28);
      bubble.setStrokeStyle(3, 0xf4f6fb, 0.95);
      bubble.setDepth(12);
      bubble.setName(who === 1 ? "downed-bubble-p1" : "downed-bubble-p2");
      label = scene.add.text(spot.x, spot.y - 36, "REVIVE!", {
        fontFamily: C().FONT,
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffe08a",
        stroke: "#10141e",
        strokeThickness: 4
      });
      label.setOrigin(0.5, 1);
      label.setDepth(19);
      label.setName(who === 1 ? "revive-label-p1" : "revive-label-p2");
    }
    bubble.setPosition(spot.x, spot.y);
    bubble.setVisible(true);
    label.setPosition(spot.x, spot.y - 36);
    label.setVisible(true);
    if (who === 1) {
      live.p1Bubble = bubble;
      live.p1Revive = label;
      live.p1Downed = true;
      var p1 = p1Sprite();
      if (p1) {
        p1.setPosition(spot.x, spot.y);
        if (p1.body) {
          p1.body.reset(spot.x, spot.y);
          p1.body.enable = false;
        }
        p1.setAlpha(0.7);
      }
      if (bridge.setHealth) {
        bridge.setHealth(0);
      }
    } else {
      live.p2.bubble = bubble;
      live.p2.reviveLabel = label;
      live.p2.downed = true;
      live.p2.health = 0;
      var p2 = live.p2.sprite;
      if (p2) {
        p2.setPosition(spot.x, spot.y);
        if (p2.body) {
          p2.body.reset(spot.x, spot.y);
          p2.body.enable = false;
        }
        p2.setAlpha(0.7);
      }
    }
  }

  function hideBubble(who) {
    if (!live) {
      return;
    }
    if (who === 1) {
      if (live.p1Bubble) {
        live.p1Bubble.setVisible(false);
      }
      if (live.p1Revive) {
        live.p1Revive.setVisible(false);
      }
    } else if (live.p2) {
      if (live.p2.bubble) {
        live.p2.bubble.setVisible(false);
      }
      if (live.p2.reviveLabel) {
        live.p2.reviveLabel.setVisible(false);
      }
    }
  }

  function downP1() {
    if (!active() || !live) {
      return false;
    }
    placeBubble(1);
    return true;
  }

  function downP2() {
    if (!active() || !live) {
      return false;
    }
    placeBubble(2);
    return true;
  }

  function bothDown() {
    return active() && live && live.p1Downed && live.p2.downed;
  }

  function revive(who) {
    if (!live) {
      return false;
    }
    var inv = C().INVINCIBLE_MS || 1100;
    if (who === 1 && live.p1Downed) {
      live.p1Downed = false;
      hideBubble(1);
      if (bridge.setHealth) {
        bridge.setHealth(REVIVE_HP);
      }
      if (bridge.setInvincible) {
        bridge.setInvincible(inv);
      }
      var p1 = p1Sprite();
      if (p1 && p1.body) {
        p1.body.enable = true;
      }
      if (p1) {
        p1.setAlpha(1);
      }
      if (bridge.playSound) {
        bridge.playSound("revive");
      }
      return true;
    }
    if (who === 2 && live.p2.downed) {
      live.p2.downed = false;
      live.p2.health = REVIVE_HP;
      live.p2.invincible = inv;
      hideBubble(2);
      if (live.p2.sprite && live.p2.sprite.body) {
        live.p2.sprite.body.enable = true;
      }
      if (live.p2.sprite) {
        live.p2.sprite.setAlpha(1);
      }
      if (bridge.playSound) {
        bridge.playSound("revive");
      }
      paintHud();
      return true;
    }
    return false;
  }

  function tryReviveTouch() {
    if (!live) {
      return;
    }
    var p1 = p1Sprite();
    var p2 = p2Sprite();
    if (live.p2.downed && p1 && p1Alive() && live.p2.bubble) {
      if (Math.abs(p1.x - live.p2.bubble.x) < 40 && Math.abs(p1.y - live.p2.bubble.y) < 40) {
        revive(2);
      }
    }
    if (live.p1Downed && p2 && p2Alive() && live.p1Bubble) {
      if (Math.abs(p2.x - live.p1Bubble.x) < 40 && Math.abs(p2.y - live.p1Bubble.y) < 40) {
        revive(1);
      }
    }
  }

  function onP1Fatal() {
    if (!active() || !live) {
      return false;
    }
    if (p2Alive() || live.p2.downed) {
      downP1();
      return true;
    }
    return false;
  }

  function onP1Pit() {
    if (!active() || !live) {
      return false;
    }
    if (live.p1Downed) {
      return true;
    }
    if (p2Alive()) {
      bubbleToPartner(1);
      return true;
    }
    return false;
  }

  function bubbleToPartner(who) {
    var dest = who === 1 ? p2Sprite() : p1Sprite();
    var mover = who === 1 ? p1Sprite() : p2Sprite();
    if (!dest || !mover) {
      return;
    }
    var spot = safeSpot(dest);
    mover.setPosition(spot.x, spot.y - 8);
    if (mover.body) {
      mover.body.reset(spot.x, spot.y - 8);
      mover.setVelocity(0, 0);
    }
    if (bridge.playSound) {
      bridge.playSound("pickup");
    }
  }

  function cameraMid() {
    var p1 = p1Sprite();
    var p2 = p2Sprite();
    if (!p1) {
      return null;
    }
    if (!p2 || !active()) {
      return { x: p1.x, y: p1.y };
    }
    if (live.p1Downed && p2Alive()) {
      return { x: p2.x, y: p2.y };
    }
    if (live.p2.downed && p1Alive()) {
      return { x: p1.x, y: p1.y };
    }
    return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  }

  function updateCamera() {
    if (!live || !live.cam) {
      return;
    }
    var mid = cameraMid();
    if (!mid) {
      return;
    }
    live.cam.x += (mid.x - live.cam.x) * 0.18;
    live.cam.y += (mid.y - live.cam.y) * 0.18;
  }

  function offscreen(sprite, cam) {
    if (!sprite || !cam) {
      return false;
    }
    var view = cam.worldView;
    if (!view) {
      return false;
    }
    return sprite.x < view.x - 8 || sprite.x > view.x + view.width + 8 || sprite.y < view.y - 40 || sprite.y > view.y + view.height + 40;
  }

  function tickBubbleBack(delta) {
    if (!live || !live.scene) {
      return;
    }
    var cam = live.scene.cameras.main;
    var p1 = p1Sprite();
    var p2 = p2Sprite();
    if (p1 && p1Alive() && p2Alive() && offscreen(p1, cam)) {
      live.p1Offscreen += delta;
      if (live.p1Offscreen >= OFFSCREEN_MS) {
        bubbleToPartner(1);
        live.p1Offscreen = 0;
      }
    } else {
      live.p1Offscreen = 0;
    }
    if (p2 && p2Alive() && p1Alive() && offscreen(p2, cam)) {
      live.p2.offscreenMs += delta;
      if (live.p2.offscreenMs >= OFFSCREEN_MS) {
        bubbleToPartner(2);
        live.p2.offscreenMs = 0;
      }
    } else if (live.p2) {
      live.p2.offscreenMs = 0;
    }
    if (p2 && p2.y > (C().GROUND_TOP || 1020) + 80 && p2Alive()) {
      if (p1Alive()) {
        bubbleToPartner(2);
      } else if (!downP2()) {
        live.p2.health = 0;
      }
    }
  }

  function usablePad(pad) {
    return !!(pad && pad.buttons && pad.buttons.length > 0);
  }

  function listPads() {
    var raw = [];
    try {
      if (typeof navigator !== "undefined" && typeof navigator.getGamepads === "function") {
        raw = navigator.getGamepads() || [];
      }
    } catch (err) {
      raw = [];
    }
    var out = [];
    var i;
    for (i = 0; i < raw.length; i += 1) {
      if (usablePad(raw[i])) {
        out.push(raw[i]);
      }
    }
    return out;
  }

  function buttonDown(pad, index) {
    var buttons = pad.buttons;
    if (!buttons || index < 0 || index >= buttons.length || !buttons[index]) {
      return false;
    }
    if (buttons[index].pressed) {
      return true;
    }
    return typeof buttons[index].value === "number" && buttons[index].value > 0.5;
  }

  function padAction(pad, action, fallbackIndex) {
    if (VX.gamepad && typeof VX.gamepad.actionDown === "function") {
      return VX.gamepad.actionDown(pad, action);
    }
    return buttonDown(pad, fallbackIndex);
  }

  function readPad(index) {
    var pads = listPads();
    var empty = { left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: false, startEdge: false, count: pads.length };
    if (index < 0 || index >= pads.length) {
      return empty;
    }
    var pad = pads[index];
    var ax = pad.axes && typeof pad.axes[0] === "number" ? pad.axes[0] : 0;
    var left = ax < -0.3 || buttonDown(pad, 14);
    var right = ax > 0.3 || buttonDown(pad, 15);
    var jump = padAction(pad, "jump", 1);
    var punch = padAction(pad, "punch", 0);
    var fire = padAction(pad, "fire", 2);
    var start = padAction(pad, "pause", 9);
    var prev = padPrev[index] || {};
    var state = {
      left: left,
      right: right,
      jumpDown: jump,
      jumpEdge: jump && !prev.jump,
      punchDown: punch,
      punchEdge: punch && !prev.punch,
      fireDown: fire,
      startEdge: start && !prev.start,
      count: pads.length
    };
    padPrev[index] = { jump: jump, punch: punch, start: start };
    return state;
  }

  function p1Pad() {
    if (!active() || guestView()) {
      return VX.gamepad ? VX.gamepad.state : null;
    }
    var pads = listPads();
    if (pads.length >= 2) {
      return readPad(0);
    }
    return { left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: false, startEdge: false };
  }

  function emptyPad() {
    return { left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: false, startEdge: false };
  }

  function mergePad(a, b) {
    a = a || emptyPad();
    b = b || emptyPad();
    return {
      left: !!(a.left || b.left),
      right: !!(a.right || b.right),
      jumpDown: !!(a.jumpDown || b.jumpDown),
      jumpEdge: !!(a.jumpEdge || b.jumpEdge),
      punchDown: !!(a.punchDown || b.punchDown),
      punchEdge: !!(a.punchEdge || b.punchEdge),
      fireDown: !!(a.fireDown || b.fireDown),
      startEdge: !!(a.startEdge || b.startEdge)
    };
  }

  function p2Pad() {
    if (testInput) {
      return testInput;
    }
    var pads = listPads();
    var keys = (session.mode === "join" || session.mode === "local") ? keyboardP2() : emptyPad();
    if (session.mode === "join") {
      return mergePad(keys, pads.length >= 1 ? readPad(0) : emptyPad());
    }
    if (pads.length >= 2) {
      return mergePad(keys, readPad(1));
    }
    if (pads.length === 1) {
      return mergePad(keys, readPad(0));
    }
    if (session.mode === "local") {
      return keys;
    }
    return emptyPad();
  }

  function keyboardP2() {
    var scene = live && live.scene;
    if (!scene || !scene.input || !scene.input.keyboard) {
      return { left: false, right: false, jumpDown: false, jumpEdge: false, punchDown: false, punchEdge: false, fireDown: false, startEdge: false };
    }
    // Online guest may use the keyboard on their own device.
    var kb = scene.input.keyboard;
    var left = kb.addKey ? false : false;
    void left;
    var cursors = live.keys;
    if (!cursors) {
      live.keys = {
        left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
        shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E)
      };
      cursors = live.keys;
    }
    var jumpDown = cursors.up.isDown || cursors.w.isDown || cursors.space.isDown;
    var punchDown = cursors.f.isDown || cursors.shift.isDown;
    // Track previous-frame key state. Phaser JustDown is consumed by P1 first.
    var prev = live.keyPrev || { jump: false, punch: false };
    var jumpEdge = jumpDown && !prev.jump;
    var punchEdge = punchDown && !prev.punch;
    live.keyPrev = { jump: jumpDown, punch: punchDown };
    return {
      left: cursors.left.isDown || cursors.a.isDown,
      right: cursors.right.isDown || cursors.d.isDown,
      jumpDown: jumpDown,
      jumpEdge: jumpEdge,
      punchDown: punchDown,
      punchEdge: punchEdge,
      fireDown: cursors.e.isDown,
      startEdge: false
    };
  }

  // Local co-op with two pads: Player 2 is pad 1. A single pad is already
  // polled by gamepad.js, so this stays quiet and does not double-toggle pause.
  function p2StartEdge() {
    if (session.mode !== "local") {
      p2StartPrev = false;
      return false;
    }
    var pads = listPads();
    if (pads.length < 2) {
      p2StartPrev = false;
      return false;
    }
    var down = padAction(pads[1], "pause", 9);
    var edge = down && !p2StartPrev;
    p2StartPrev = down;
    return edge;
  }

  function spriteOnMover(sprite) {
    if (!sprite || !sprite.body || sprite.body.velocity.y < -30) {
      return false;
    }
    var movers = (bridge && bridge.movers) || [];
    var i;
    for (i = 0; i < movers.length; i += 1) {
      var mover = movers[i];
      if (!mover) {
        continue;
      }
      var left = mover.x - mover.w / 2;
      var right = mover.x + mover.w / 2;
      if (sprite.x < left + 10 || sprite.x > right - 4) {
        continue;
      }
      var feet = sprite.body.bottom;
      if (feet < mover.top - 24 || feet > mover.top + 36) {
        continue;
      }
      if (sprite.y > mover.top - 2) {
        continue;
      }
      return true;
    }
    if (VX.movingPlatforms && VX.movingPlatforms.list) {
      var plats = VX.movingPlatforms.list();
      for (i = 0; i < plats.length; i += 1) {
        var plat = plats[i];
        var pLeft = plat.x - plat.w / 2;
        var pRight = plat.x + plat.w / 2;
        if (sprite.x < pLeft + 8 || sprite.x > pRight - 8) {
          continue;
        }
        var pFeet = sprite.body.bottom;
        if (pFeet < plat.top - 18 || pFeet > plat.top + 20) {
          continue;
        }
        if (sprite.y > plat.top - 2) {
          continue;
        }
        return true;
      }
    }
    return false;
  }

  function spriteOnSurface(sprite) {
    if (!sprite || !sprite.body) {
      return false;
    }
    var feet = sprite.body.bottom;
    var left = sprite.body.left + 8;
    var right = sprite.body.right - 8;
    if (right <= left) {
      return false;
    }
    var lists = [];
    if (bridge && bridge.solids) {
      lists.push(bridge.solids);
    }
    if (bridge && bridge.dynamicSolids) {
      lists.push(bridge.dynamicSolids);
    }
    var n;
    for (n = 0; n < lists.length; n += 1) {
      var list = lists[n] || [];
      var i;
      for (i = 0; i < list.length; i += 1) {
        var solid = list[i];
        if (!solid) {
          continue;
        }
        if (feet < solid.y - 8 || feet > solid.y + 12) {
          continue;
        }
        if (sprite.y > solid.y - 2) {
          continue;
        }
        if (right > solid.x && left < solid.x + solid.w) {
          return true;
        }
      }
    }
    return false;
  }

  function planted(sprite) {
    if (!sprite || !sprite.body) {
      return false;
    }
    if (sprite.body.velocity.y < -30) {
      return false;
    }
    var mover = spriteOnMover(sprite);
    var ride = VX.movingPlatforms && VX.movingPlatforms.standingOnAny && VX.movingPlatforms.standingOnAny(sprite);
    var physicsDown = sprite.body.blocked.down || sprite.body.touching.down;
    if (!physicsDown && !mover && !ride) {
      return false;
    }
    if (mover || ride) {
      return true;
    }
    return spriteOnSurface(sprite);
  }

  function bindP2Movers(scene, sprite) {
    if (!scene || !sprite || !scene.physics) {
      return;
    }
    var movers = (bridge && bridge.movers) || [];
    var i;
    for (i = 0; i < movers.length; i += 1) {
      if (movers[i] && movers[i].block) {
        scene.physics.add.collider(sprite, movers[i].block);
      }
    }
    if (VX.movingPlatforms && VX.movingPlatforms.blocks) {
      var blocks = VX.movingPlatforms.blocks();
      for (i = 0; i < blocks.length; i += 1) {
        if (blocks[i]) {
          scene.physics.add.collider(sprite, blocks[i]);
        }
      }
    }
  }

  function placeFists() {
    if (!live || !live.p2.sprite) {
      return;
    }
    var p2 = live.p2;
    var size = C().PLAYER_SIZE || 36;
    var offset = size / 2 + 3 + (C().FIST_RADIUS || 6);
    var punchReach = p2.punchTimer > 0 ? 16 : 0;
    var face = p2.facing < 0 ? -1 : 1;
    p2.left.setPosition(p2.sprite.x - offset - (face < 0 ? punchReach : 0), p2.sprite.y + 4);
    p2.right.setPosition(p2.sprite.x + offset + (face > 0 ? punchReach : 0), p2.sprite.y + 4);
    if (p2.gun) {
      var armed = !!(p2.hasGun || p2.hasPlasma || p2.hasWave || p2.hasRhombus);
      p2.gun.setVisible(armed && p2.punchTimer <= 0);
      p2.gun.setTexture(p2.hasRhombus ? "rhombus-gun" : p2.hasWave ? "wave-icon" : p2.hasPlasma ? "plasma-icon" : "gun-icon");
      p2.gun.setFlipX(face < 0);
      p2.gun.setPosition(p2.sprite.x + face * (offset - 4), p2.sprite.y);
      p2.gun.setAlpha(p2.sprite.alpha);
    }
    p2.left.setAlpha(p2.sprite.alpha);
    p2.right.setAlpha(p2.sprite.alpha);
    if (p2.tag) {
      var p2HatLift = (VX.cosmetics && VX.cosmetics.hatOf && VX.cosmetics.hatOf(2) !== "none") ? 16 : 0;
      p2.tag.setPosition(p2.sprite.x, p2.sprite.y - size / 2 - 6 - p2HatLift);
    }
    var p1 = p1Sprite();
    if (live.p1Tag && p1) {
      var hatLift = (VX.cosmetics && VX.cosmetics.hatOf && VX.cosmetics.hatOf(1) !== "none") ? 16 : 0;
      live.p1Tag.setPosition(p1.x, p1.y - size / 2 - 6 - hatLift);
    }
    if (p2.bubble && p2.downed) {
      p2.bubble.setPosition(p2.sprite.x, p2.sprite.y);
      if (p2.reviveLabel) {
        p2.reviveLabel.setPosition(p2.sprite.x, p2.sprite.y - 36);
        p2.reviveLabel.setAlpha(0.55 + 0.45 * Math.abs(Math.sin(Date.now() / 180)));
      }
    }
    if (live.p1Bubble && live.p1Downed && p1) {
      live.p1Bubble.setPosition(p1.x, p1.y);
      if (live.p1Revive) {
        live.p1Revive.setPosition(p1.x, p1.y - 36);
        live.p1Revive.setAlpha(0.55 + 0.45 * Math.abs(Math.sin(Date.now() / 180)));
      }
    }
  }

  function punchOverlaps(sprite, facing, cx, cy, halfW, halfH) {
    var range = C().PUNCH_RANGE || 56;
    var size = C().PLAYER_SIZE || 36;
    var dx = (cx - sprite.x) * facing;
    var nearEdge = dx - halfW;
    var farEdge = dx + halfW;
    var near = size / 2 - 6;
    var overlapsX = farEdge > near && nearEdge < range;
    var overlapsY = Math.abs(cy - sprite.y) < 28 + halfH;
    return overlapsX && overlapsY;
  }

  function grantP2Cabinet(kind, cab) {
    var p2 = live.p2;
    var scene = live.scene;
    var x = cab.x;
    var y = cab.y - 70;
    if (kind === "gun") {
      p2.hasGun = true;
      p2.hasPlasma = false;
      p2.ammo += C().GUN_STARTING_AMMO || 16;
      if (bridge.floatText) {
        bridge.floatText(scene, x, y, "P2 Black Cube Gun", "#8be9ff");
      }
    } else if (kind === "ratchet") {
      p2.hasRatchet = true;
      if (bridge.floatText) {
        bridge.floatText(scene, x, y, "P2 Gear Ratchet", "#f0c14a");
      }
    } else if (kind === "plasma") {
      p2.hasPlasma = true;
      p2.hasGun = false;
      if (bridge.floatText) {
        bridge.floatText(scene, x, y, "P2 Plasma Gun", "#ffe14a");
      }
    } else if (kind === "ooze") {
      p2.hasOoze = true;
      p2.hasFlail = false;
    } else if (kind === "wave") {
      p2.hasWave = true;
      p2.hasGun = false;
      p2.ammo += C().WAVE_MAX_AMMO || 16;
    } else if (kind === "flail") {
      p2.hasFlail = true;
      p2.hasOoze = false;
    } else if (kind === "rhombus") {
      p2.hasRhombus = true;
      p2.hasGun = false;
      p2.ammo += C().RHOMBUS_START_AMMO || 16;
    } else if (kind === "mystery") {
      p2.hasGun = true;
      p2.ammo += C().GUN_STARTING_AMMO || 16;
      if (bridge.floatText) {
        bridge.floatText(scene, x, y, "P2 mystery weapon", "#fff3a0");
      }
    } else if (kind === "heal") {
      p2.health = Math.min(p2.maxHealth, p2.health + 20);
    } else if (kind === "upgrade") {
      p2.maxHealth += 20;
      p2.health = Math.min(p2.maxHealth, p2.health + 20);
    } else {
      p2.ammo += Math.min(C().CH1_MAX_AMMO_PICKUP || 8, cab.getData("ammo") || 8);
    }
    if (bridge.playSound) {
      bridge.playSound("cabinet");
    }
    paintHud();
  }

  function cabinetTaken(cab, who) {
    if (!cab) {
      return true;
    }
    var kind = cab.getData("kind");
    var shared = kind === "heal" || kind === "ammo" || !kind;
    if (shared) {
      return !!cab.getData("opened");
    }
    if (who === 2) {
      return !!(live && live.p2.cabinets[cab.x + ":" + kind]);
    }
    return !!(live && live.p1Cabinets[cab.x + ":" + kind]);
  }

  function markCabinet(cab, who) {
    var kind = cab.getData("kind");
    var key = cab.x + ":" + kind;
    if (who === 2) {
      live.p2.cabinets[key] = true;
    } else {
      live.p1Cabinets[key] = true;
    }
    if (!cab.getData("opened")) {
      cab.setData("opened", true);
      if (cab.setTexture) {
        cab.setTexture("cabinet-open");
      }
    }
  }

  function p2Punch() {
    if (!live || live.p2.downed || !live.p2.sprite) {
      return;
    }
    var p2 = live.p2;
    live.lastHitter = 2;
    p2.punchTimer = C().PUNCH_MS || 160;
    p2.punchCooldown = C().PUNCH_COOLDOWN_MS || 340;
    var rookies = bridge.rookies || [];
    var i;
    var hit = false;
    var dmg = Math.round((C().PUNCH_DAMAGE || 10) * (siblingSpec(session.p2).punchMul || 1));
    if (p2.hasFlail) {
      dmg = C().FLAIL_DAMAGE || 35;
    } else if (p2.hasOoze) {
      dmg = C().OOZE_DAMAGE || 25;
    }
    for (i = 0; i < rookies.length; i += 1) {
      var rookie = rookies[i];
      if (!rookie || rookie.state !== "live" || !rookie.sprite) {
        continue;
      }
      var half = ((C().ROOKIE_SIZE || 34) * (rookie.scale || 1)) / 2;
      if (punchOverlaps(p2.sprite, p2.facing, rookie.sprite.x, rookie.sprite.y, half, half)) {
        if (bridge.hitRookie) {
          bridge.hitRookie(rookie, "punch", dmg);
        }
        hit = true;
      }
    }
    if (bridge.boss && punchOverlaps(p2.sprite, p2.facing, bridge.boss.x, bridge.boss.y, (bridge.boss.w || 80) / 2, (bridge.boss.h || 80) / 2)) {
      if (bridge.damageBoss) {
        bridge.damageBoss("punch");
      }
      hit = true;
    }
    var cabinets = bridge.cabinets || [];
    for (i = 0; i < cabinets.length; i += 1) {
      var cab = cabinets[i];
      if (cabinetTaken(cab, 2)) {
        continue;
      }
      if (punchOverlaps(p2.sprite, p2.facing, cab.x, cab.y - (C().CABINET_H || 52) / 2, (C().CABINET_W || 40) / 2, (C().CABINET_H || 52) / 2)) {
        markCabinet(cab, 2);
        grantP2Cabinet(cab.getData("kind"), cab);
        hit = true;
      }
    }
    if (bridge.floor && bridge.floor() === 6 && VX.floor6 && VX.floor6.tryRackFor) {
      if (VX.floor6.tryRackFor(p2.sprite, p2.facing, function (group, kind) {
        p2.racks[group] = kind;
        if (group === "melee") {
          p2.hasOoze = kind === "ooze";
          p2.hasFlail = kind === "flail";
          p2.hasRatchet = false;
        } else {
          p2.hasGun = kind === "cube";
          p2.hasPlasma = kind === "plasma";
          p2.hasWave = kind === "wave";
          p2.hasRhombus = kind === "rhombus";
          if (kind === "cube") {
            p2.ammo = Math.max(p2.ammo, C().GUN_STARTING_AMMO || 16);
          } else if (kind === "wave") {
            p2.ammo = C().WAVE_MAX_AMMO || 16;
          } else if (kind === "rhombus") {
            p2.ammo = C().RHOMBUS_START_AMMO || 16;
          }
        }
        paintHud();
      })) {
        hit = true;
      }
    }
    if (!hit && bridge.playSound) {
      bridge.playSound("punch");
    }
    live.lastHitter = 1;
  }

  function p2Fire() {
    if (!live || live.p2.downed) {
      return;
    }
    var p2 = live.p2;
    if (p2.fireCooldown > 0) {
      return;
    }
    if (!p2.hasGun && !p2.hasPlasma && !p2.hasWave && !p2.hasRhombus) {
      return;
    }
    if (!p2.hasPlasma) {
      if (p2.ammo <= 0) {
        return;
      }
      p2.ammo -= 1;
    }
    p2.fireCooldown = p2.hasPlasma ? (C().PLASMA_COOLDOWN_MS || 2000) : Math.round((C().FIRE_COOLDOWN_MS || 180) * (siblingSpec(session.p2).fireMul || 1));
    var dir = p2.facing < 0 ? -1 : 1;
    var size = C().CUBE_SIZE || 10;
    var shot = live.scene.add.rectangle(p2.sprite.x + dir * (C().PLAYER_SIZE / 2 + size), p2.sprite.y, size, size, p2.hasPlasma ? 0xffe14a : 0x101218);
    shot.setDepth(9);
    shot.setName("p2-shot");
    p2.shots.push({ sprite: shot, vx: dir * (C().CUBE_SPEED || 520), life: C().CUBE_LIFE_MS || 900, damage: p2.hasPlasma ? (C().PLASMA_DAMAGE || 20) : (C().SHOT_DAMAGE || 15) });
    if (bridge.playSound) {
      bridge.playSound("shot");
    }
    paintHud();
  }

  function updateP2Shots(delta) {
    if (!live) {
      return;
    }
    var shots = live.p2.shots;
    var i = 0;
    while (i < shots.length) {
      var shot = shots[i];
      shot.life -= delta;
      shot.sprite.x += shot.vx * delta / 1000;
      var remove = shot.life <= 0;
      var rookies = bridge.rookies || [];
      var r;
      if (!remove) {
        live.lastHitter = 2;
        for (r = 0; r < rookies.length; r += 1) {
          if (rookies[r].state !== "live") {
            continue;
          }
          var sprite = rookies[r].sprite;
          if (Math.abs(shot.sprite.x - sprite.x) < 22 && Math.abs(shot.sprite.y - sprite.y) < 22) {
            if (bridge.hitRookie) {
              bridge.hitRookie(rookies[r], "shot", shot.damage);
            }
            remove = true;
            break;
          }
        }
        if (!remove && bridge.boss && Math.abs(shot.sprite.x - bridge.boss.x) < 40 && Math.abs(shot.sprite.y - bridge.boss.y) < 40) {
          if (bridge.damageBoss) {
            bridge.damageBoss("shot");
          }
          remove = true;
        }
        live.lastHitter = 1;
      }
      if (remove) {
        shot.sprite.destroy();
        shots.splice(i, 1);
        continue;
      }
      i += 1;
    }
  }

  function hurtP2(fromX, amount) {
    if (!live || live.p2.downed || live.p2.health <= 0) {
      return false;
    }
    if (live.p2.invincible > 0 && amount < 900) {
      return false;
    }
    live.p2.health = Math.max(0, live.p2.health - Math.max(1, Math.round(amount || 10)));
    live.p2.invincible = C().INVINCIBLE_MS || 1100;
    live.p2.flash = live.p2.invincible;
    if (bridge.playSound) {
      bridge.playSound("hurt");
    }
    if (live.p2.health <= 0) {
      if (!downP2()) {
        live.p2.downed = true;
      }
    }
    paintHud();
    return live.p2.health <= 0;
  }

  function hurtTarget(fromX) {
    if (!active() || !live) {
      return 1;
    }
    var p1 = p1Sprite();
    var p2 = p2Sprite();
    if (!p2) {
      return 1;
    }
    if (live.p1Downed) {
      return 2;
    }
    if (live.p2.downed) {
      return 1;
    }
    var d1 = p1 ? Math.abs(p1.x - fromX) : 9999;
    var d2 = Math.abs(p2.x - fromX);
    if (d1 < 70 && d2 < 70) {
      return 3;
    }
    return d2 + 8 < d1 ? 2 : 1;
  }

  function tickP2Combat() {
    if (!live || live.p2.downed || !live.p2.sprite) {
      return;
    }
    var p2 = live.p2;
    var rookies = bridge.rookies || [];
    var i;
    for (i = 0; i < rookies.length; i += 1) {
      var rookie = rookies[i];
      if (!rookie || rookie.state !== "live" || !rookie.sprite) {
        continue;
      }
      var half = ((C().ROOKIE_SIZE || 34) * (rookie.scale || 1)) / 2;
      var size = C().PLAYER_SIZE || 36;
      if (Math.abs(p2.sprite.x - rookie.sprite.x) < size / 2 + half && Math.abs(p2.sprite.y - rookie.sprite.y) < size / 2 + half) {
        if (rookie.kind !== "gear" && rookie.kind !== "power" && rookie.kind !== "power-junior") {
          hurtP2(rookie.sprite.x, 12);
        }
      }
    }
    var spikes = bridge.spikeStrips || [];
    for (i = 0; i < spikes.length; i += 1) {
      var spike = spikes[i];
      if (p2.sprite.x > spike.x && p2.sprite.x < spike.x + spike.w && p2.sprite.body && Math.abs(p2.sprite.body.bottom - (spike.top || C().GROUND_TOP)) < 18) {
        hurtP2(p2.sprite.x, 10);
      }
    }
  }

  function tickPickups() {
    if (!live || live.p2.downed || !bridge.pickups) {
      return;
    }
    var pickups = bridge.pickups;
    var p2 = live.p2.sprite;
    var i = 0;
    while (i < pickups.length) {
      var pickup = pickups[i];
      if (pickup && pickup.sprite && Math.abs(p2.x - pickup.sprite.x) < 28 && Math.abs(p2.y - pickup.sprite.y) < 28) {
        var n = Math.round(pickup.amount || 0) + (siblingSpec(session.p2).ammoBonus || 0);
        live.p2.ammo += n;
        if (bridge.playSound) {
          bridge.playSound("pickup");
        }
        if (bridge.floatText) {
          bridge.floatText(live.scene, pickup.sprite.x, pickup.sprite.y - 16, "P2 +" + n + " ammo", "#f4f6fb");
        }
        pickup.sprite.destroy();
        pickups.splice(i, 1);
        paintHud();
        continue;
      }
      i += 1;
    }
  }

  function driveP2(delta, input) {
    if (!live || !live.p2.sprite || live.p2.downed) {
      return;
    }
    var p2 = live.p2;
    var spec = siblingSpec(session.p2);
    var speed = (C().BASE_RUN_SPEED || 250) * (C().VERTIXE_SPEED || 1) * (spec.speedMul || 1);
    if (input.left && !input.right) {
      p2.facing = -1;
      p2.sprite.setVelocityX(-speed);
    } else if (input.right && !input.left) {
      p2.facing = 1;
      p2.sprite.setVelocityX(speed);
    } else {
      p2.sprite.setVelocityX(0);
    }
    var onGround = planted(p2.sprite);
    var justLanded = onGround && !p2.wasPlanted;
    p2.wasPlanted = onGround;
    if (onGround) {
      p2.coyote = C().COYOTE_TIME_MS || 90;
      p2.jumpsUsed = 0;
    } else {
      p2.coyote = Math.max(0, p2.coyote - delta);
    }
    if (input.jumpEdge) {
      p2.jumpBuffer = C().JUMP_BUFFER_MS || 100;
    } else {
      p2.jumpBuffer = Math.max(0, p2.jumpBuffer - delta);
    }
    var hop = p2.jumpBuffer > 0 && p2.jumpsUsed === 0 && p2.coyote > 0;
    var rising = !!(p2.sprite.body && p2.sprite.body.velocity.y < -30);
    var heldHop = !!(input.jumpDown && justLanded && onGround && !rising && p2.jumpsUsed === 0 && p2.coyote > 0);
    if (hop || heldHop) {
      p2.sprite.setVelocityY((C().JUMP_VELOCITY || -616) * (spec.jumpMul || 1));
      p2.jumpBuffer = 0;
      p2.coyote = 0;
      p2.jumpsUsed = 1;
      if (bridge.playSound) {
        bridge.playSound("jump");
      }
    }
    if (p2.punchTimer > 0) {
      p2.punchTimer = Math.max(0, p2.punchTimer - delta);
    }
    if (p2.punchCooldown > 0) {
      p2.punchCooldown = Math.max(0, p2.punchCooldown - delta);
    }
    if (input.punchEdge && p2.punchCooldown <= 0) {
      p2Punch();
    }
    if (p2.fireCooldown > 0) {
      p2.fireCooldown = Math.max(0, p2.fireCooldown - delta);
    }
    if (input.fireDown) {
      p2Fire();
    }
    if (p2.invincible > 0) {
      p2.invincible = Math.max(0, p2.invincible - delta);
    }
    if (p2.flash > 0) {
      p2.flash = Math.max(0, p2.flash - delta);
      p2.sprite.setAlpha(Math.floor(Date.now() / 80) % 2 === 0 ? 0.3 : 1);
    } else if (!p2.downed) {
      p2.sprite.setAlpha(1);
    }
  }

  function kitFromP2() {
    var p2 = live.p2;
    return {
      face: p2.facing,
      punch: p2.punchTimer,
      gun: !!p2.hasGun,
      plasma: !!p2.hasPlasma,
      wave: !!p2.hasWave,
      rhombus: !!p2.hasRhombus,
      ratchet: !!p2.hasRatchet,
      flail: !!p2.hasFlail,
      ooze: !!p2.hasOoze,
      ammo: p2.ammo,
      alpha: p2.sprite ? p2.sprite.alpha : 1
    };
  }

  function applyP2Kit(kit) {
    if (!kit || !live) {
      return;
    }
    live.p2.facing = kit.face < 0 ? -1 : 1;
    live.p2.punchTimer = Math.max(0, kit.punch || 0);
    live.p2.hasGun = !!kit.gun;
    live.p2.hasPlasma = !!kit.plasma;
    live.p2.hasWave = !!kit.wave;
    live.p2.hasRhombus = !!kit.rhombus;
    live.p2.hasRatchet = !!kit.ratchet;
    live.p2.hasFlail = !!kit.flail;
    live.p2.hasOoze = !!kit.ooze;
    if (typeof kit.ammo === "number") {
      live.p2.ammo = kit.ammo;
    }
    if (live.p2.sprite && typeof kit.alpha === "number") {
      live.p2.sprite.setAlpha(kit.alpha);
    }
    applySkin(live.p2.sprite, [live.p2.left, live.p2.right], session.p2);
  }

  function syncGuestShots(rows, key) {
    if (!live || !live.scene) {
      return;
    }
    if (!live[key]) {
      live[key] = [];
    }
    var list = live[key];
    var i;
    rows = rows || [];
    while (list.length > rows.length) {
      var extra = list.pop();
      if (extra && extra.destroy) {
        extra.destroy();
      }
    }
    for (i = 0; i < rows.length; i += 1) {
      if (!list[i]) {
        list[i] = live.scene.add.rectangle(rows[i].x, rows[i].y, 10, 10, 0x101218);
        list[i].setDepth(9);
        list[i].setName(key);
      }
      list[i].setPosition(rows[i].x, rows[i].y);
      list[i].setVisible(true);
    }
  }

  function snapshot() {
    if (!live || !bridge) {
      return null;
    }
    var p1 = p1Sprite();
    var p2 = live.p2.sprite;
    var p1Kit = bridge.readP1Kit ? bridge.readP1Kit() : {};
    var world = bridge.readWorld ? bridge.readWorld() : {};
    var p2Shots = [];
    var i;
    for (i = 0; i < live.p2.shots.length; i += 1) {
      if (live.p2.shots[i] && live.p2.shots[i].sprite) {
        p2Shots.push({ x: live.p2.shots[i].sprite.x, y: live.p2.shots[i].sprite.y });
      }
    }
    return {
      t: "state",
      p1: p1 ? {
        x: p1.x,
        y: p1.y,
        hp: bridge.health ? bridge.health() : 0,
        down: !!live.p1Downed,
        face: p1Kit.face,
        punch: p1Kit.punch,
        punchFace: p1Kit.punchFace,
        gun: p1Kit.gun,
        plasma: p1Kit.plasma,
        wave: p1Kit.wave,
        rhombus: p1Kit.rhombus,
        ratchet: p1Kit.ratchet,
        flail: p1Kit.flail,
        ooze: p1Kit.ooze,
        ammo: p1Kit.ammo,
        alpha: p1.alpha
      } : null,
      p2: p2 ? {
        x: p2.x,
        y: p2.y,
        hp: live.p2.health,
        down: !!live.p2.downed,
        ammo: live.p2.ammo,
        score: live.p2.score,
        face: live.p2.facing,
        punch: live.p2.punchTimer,
        gun: live.p2.hasGun,
        plasma: live.p2.hasPlasma,
        wave: live.p2.hasWave,
        rhombus: live.p2.hasRhombus,
        ratchet: live.p2.hasRatchet,
        flail: live.p2.hasFlail,
        ooze: live.p2.hasOoze,
        alpha: p2.alpha
      } : null,
      p1Kit: p1Kit,
      p2Kit: kitFromP2(),
      shots1: world.shots || [],
      shots2: p2Shots,
      world: world,
      rookies: world.rookies || [],
      score1: bridge.p1Score ? bridge.p1Score() : 0,
      sib1: session.p1,
      sib2: session.p2,
      hatP1: VX.cosmetics && VX.cosmetics.hatOf ? VX.cosmetics.hatOf(1) : "none",
      hatP2: VX.cosmetics && VX.cosmetics.hatOf ? VX.cosmetics.hatOf(2) : "none"
    };
  }

  function applySnap(snap) {
    if (!snap || !live) {
      return;
    }
    guestSnap = snap;
    if (snap.sib1 || snap.sib2) {
      setSiblings(snap.sib1 || session.p1, snap.sib2 || session.p2);
    }
    if (VX.cosmetics && VX.cosmetics.setLiveHats && (snap.hatP1 || snap.hatP2)) {
      VX.cosmetics.setLiveHats(snap.hatP1 || "none", snap.hatP2 || "none");
    }
    var p1 = p1Sprite();
    if (p1 && snap.p1) {
      p1.x += (snap.p1.x - p1.x) * 0.35;
      p1.y += (snap.p1.y - p1.y) * 0.35;
      if (p1.body) {
        p1.body.reset(p1.x, p1.y);
      }
      if (bridge.setHealth) {
        bridge.setHealth(snap.p1.hp);
      }
      live.p1Downed = !!snap.p1.down;
      if (typeof snap.p1.alpha === "number") {
        p1.setAlpha(snap.p1.alpha);
      } else if (!snap.p1.down) {
        p1.setAlpha(1);
      }
      if (bridge.applyP1Kit) {
        bridge.applyP1Kit(snap.p1Kit || snap.p1);
      }
      applySkin(p1, null, session.p1);
    }
    if (live.p2.sprite && snap.p2) {
      live.p2.sprite.x += (snap.p2.x - live.p2.sprite.x) * 0.45;
      live.p2.sprite.y += (snap.p2.y - live.p2.sprite.y) * 0.45;
      if (live.p2.sprite.body) {
        live.p2.sprite.body.reset(live.p2.sprite.x, live.p2.sprite.y);
      }
      live.p2.health = snap.p2.hp;
      live.p2.downed = !!snap.p2.down;
      live.p2.ammo = snap.p2.ammo || 0;
      live.p2.score = snap.p2.score || 0;
      applyP2Kit(snap.p2Kit || snap.p2);
      if (!live.p2.downed && live.p2.flash <= 0 && typeof snap.p2.alpha !== "number") {
        live.p2.sprite.setAlpha(1);
      }
    }
    if (bridge.applyWorld) {
      bridge.applyWorld(snap.world || snap);
    }
    if (bridge.paintGuestBoss) {
      bridge.paintGuestBoss();
    }
    syncGuestShots(snap.shots1, "guestShots1");
    syncGuestShots(snap.shots2, "guestShots2");
    paintHud();
  }

  function showDisconnect() {
    if (!live || disconnectShown) {
      return;
    }
    disconnectShown = true;
    var scene = live.scene;
    var dim = scene.add.rectangle((C().VIEW_WIDTH || 960) / 2, (C().VIEW_HEIGHT || 540) / 2, C().VIEW_WIDTH || 960, C().VIEW_HEIGHT || 540, 0x07090e, 0.82);
    dim.setScrollFactor(0);
    dim.setDepth(200);
    dim.setName("coop-disconnect");
    var text = scene.add.text((C().VIEW_WIDTH || 960) / 2, (C().VIEW_HEIGHT || 540) / 2, "Disconnected. Returning to menu.", {
      fontFamily: C().FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(201);
    live.disconnect = { dim: dim, text: text, wait: 1400 };
    var sceneRef = scene;
    setTimeout(function () {
      if (live && live.disconnect && bridge.leaveToTitle) {
        if (VX.netCoop) {
          VX.netCoop.disconnect();
        }
        bridge.leaveToTitle(sceneRef);
      }
    }, 1500);
  }

  function tickNet(delta) {
    if (!VX.netCoop || (session.mode !== "host" && session.mode !== "join")) {
      return;
    }
    if (VX.netCoop.status === "disconnected") {
      showDisconnect();
    }
    if (live && live.disconnect) {
      live.disconnect.wait -= delta;
      if (live.disconnect.wait <= 0 && bridge.leaveToTitle) {
        VX.netCoop.disconnect();
        bridge.leaveToTitle(live.scene);
      }
      return;
    }
    var packets = VX.netCoop.takeInbox();
    var i;
    for (i = 0; i < packets.length; i += 1) {
      var pack = packets[i];
      if (!pack) {
        continue;
      }
      if ((pack.t === "state" || pack.t === "snap") && guestView()) {
        applySnap(pack);
      } else if (pack.t === "input" && hostView()) {
        live.remoteInput = pack;
        live.remoteAge = 0;
        live.edgePending = {
          jump: !!(pack.jumpEdge),
          punch: !!(pack.punchEdge)
        };
      } else if (pack.t === "ready" && hostView()) {
        guestReady = true;
        if (pack.hat && VX.cosmetics && VX.cosmetics.setLiveHats) {
          var hostHats = VX.cosmetics.packHats ? VX.cosmetics.packHats() : { hatP1: "none", hatP2: "none" };
          VX.cosmetics.setLiveHats(hostHats.hatP1, pack.hat);
        }
      } else if (pack.t === "start" && guestView() && bridge.startFloor) {
        setSiblings(pack.p1 || session.p1, pack.p2 || session.p2);
        if (VX.cosmetics && VX.cosmetics.setLiveHats) {
          VX.cosmetics.setLiveHats(pack.hatP1 || "none", pack.hatP2 || "none");
        }
        if (!bridge.floor || bridge.floor() !== (pack.floor || 1) || !live) {
          bridge.startFloor(pack.floor || 1);
        }
        VX.netCoop.send({ t: "ready", floor: pack.floor || 1 });
      }
    }
    if (guestView()) {
      var now = p2Pad();
      if (now.jumpEdge) {
        pendingEdges.jump = true;
      }
      if (now.punchEdge) {
        pendingEdges.punch = true;
      }
      sampledGuest = now;
    }
    netAcc += delta;
    if (hostView() && netAcc >= 50) {
      netAcc = 0;
      VX.netCoop.send(snapshot());
      if (!guestReady) {
        startRetry += 50;
        if (startRetry >= 200) {
          startRetry = 0;
          var retryHats = VX.cosmetics && VX.cosmetics.packHats ? VX.cosmetics.packHats() : { hatP1: "none", hatP2: "none" };
          VX.netCoop.send({ t: "start", floor: bridge.floor ? bridge.floor() : 1, p1: session.p1, p2: session.p2, hatP1: retryHats.hatP1, hatP2: retryHats.hatP2 });
        }
      }
    }
    if (guestView() && netAcc >= 33) {
      netAcc = 0;
      var input = sampledGuest || p2Pad();
      VX.netCoop.send({
        t: "input",
        left: !!input.left,
        right: !!input.right,
        jumpEdge: !!(input.jumpEdge || pendingEdges.jump),
        jumpDown: !!input.jumpDown,
        punchEdge: !!(input.punchEdge || pendingEdges.punch),
        punchDown: !!input.punchDown,
        fireDown: !!input.fireDown
      });
      pendingEdges.jump = false;
      pendingEdges.punch = false;
    }
  }

  function tick(scene, delta, time) {
    if (!active() || !live) {
      return;
    }
    tickNet(delta);
    if (guestView()) {
      placeFists();
      if (bridge.paintGuestBoss) {
        bridge.paintGuestBoss();
      }
      updateCamera();
      paintHud();
      return;
    }
    var input = hostView() && live.remoteInput ? live.remoteInput : p2Pad();
    input = input || {};
    if (hostView()) {
      live.remoteAge = (live.remoteAge || 0) + delta;
      if (!live.remoteInput || live.remoteAge > INPUT_STALE_MS) {
        input = emptyPad();
        live.edgePending = { jump: false, punch: false };
      } else {
        input = {
          left: !!live.remoteInput.left,
          right: !!live.remoteInput.right,
          jumpDown: !!live.remoteInput.jumpDown,
          jumpEdge: !!(live.edgePending && live.edgePending.jump),
          punchDown: !!live.remoteInput.punchDown,
          punchEdge: !!(live.edgePending && live.edgePending.punch),
          fireDown: !!live.remoteInput.fireDown
        };
        live.edgePending = { jump: false, punch: false };
      }
    }
    driveP2(delta, input);
    updateP2Shots(delta);
    tickP2Combat();
    tickPickups();
    tryReviveTouch();
    tickBubbleBack(delta);
    placeFists();
    updateCamera();
    paintHud();
    if (bothDown() && bridge.respawnBoth) {
      bridge.respawnBoth();
    }
    void time;
    void BUBBLE_PULL;
  }

  function onP1Cabinet(cab) {
    if (!active() || !live || !cab) {
      return false;
    }
    if (cabinetTaken(cab, 1)) {
      return true;
    }
    markCabinet(cab, 1);
    return false;
  }

  function skipOpenedCabinet(cab) {
    if (!active() || !cab) {
      return !!cab.getData("opened");
    }
    return cabinetTaken(cab, 1);
  }

  function addScore(amount) {
    if (!active() || !live) {
      return false;
    }
    if (live.lastHitter === 2) {
      live.p2.score += amount;
      paintHud();
      return true;
    }
    return false;
  }

  function pullPartnerInside(gate) {
    if (!active() || !live || !gate) {
      return;
    }
    var insideX = (gate.backX || 0) + 70;
    var y = (C().GROUND_TOP || 1020) - (C().PLAYER_SIZE || 36) / 2 - 2;
    var p1 = p1Sprite();
    var p2 = p2Sprite();
    function inside(sprite) {
      return sprite && sprite.x > (gate.backX || 0) + 36 && sprite.x < (gate.x || 0) - 8;
    }
    if (p1 && p2) {
      if (inside(p1) && !inside(p2) && p2Alive()) {
        p2.setPosition(insideX, y);
        if (p2.body) {
          p2.body.reset(insideX, y);
        }
      } else if (inside(p2) && !inside(p1) && p1Alive()) {
        p1.setPosition(insideX + 28, y);
        if (p1.body) {
          p1.body.reset(insideX + 28, y);
        }
      }
    }
  }

  function respawnP2() {
    if (!live || !live.p2.sprite) {
      return;
    }
    hideBubble(2);
    live.p2.downed = false;
    live.p2.health = live.p2.maxHealth;
    var p1 = p1Sprite();
    var x = p1 ? p1.x + 40 : (C().START_X || 160);
    var y = p1 ? p1.y : (C().START_Y || 1000);
    live.p2.sprite.setPosition(x, y);
    if (live.p2.sprite.body) {
      live.p2.sprite.body.enable = true;
      live.p2.sprite.body.reset(x, y);
    }
    live.p2.sprite.setAlpha(1);
    paintHud();
  }

  function respawnP1Bubble() {
    if (!live) {
      return;
    }
    hideBubble(1);
    live.p1Downed = false;
    var p1 = p1Sprite();
    if (p1 && p1.body) {
      p1.body.enable = true;
    }
    if (p1) {
      p1.setAlpha(1);
    }
  }

  function teamScore() {
    var p1 = bridge && bridge.p1Score ? bridge.p1Score() : 0;
    var p2 = live ? live.p2.score : 0;
    return { p1: p1, p2: p2, team: p1 + p2 };
  }

  function paintResults(scene) {
    if (!active() || !scene) {
      return;
    }
    var scores = teamScore();
    var line = scene.add.text((C().VIEW_WIDTH || 960) / 2, 248, "P1 " + scores.p1 + "    P2 " + scores.p2 + "    Team " + scores.team, {
      fontFamily: C().FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#ffe08a"
    });
    line.setOrigin(0.5);
    line.setScrollFactor(0);
    line.setDepth(86);
    line.setName("results-coop-scores");
  }

  function install(next) {
    bridge = next;
  }

  function debugState() {
    return {
      mode: session.mode,
      p1: session.p1,
      p2: session.p2,
      active: active(),
      p2Health: live ? live.p2.health : 0,
      p2Max: live ? live.p2.maxHealth : 0,
      p2Ammo: live ? live.p2.ammo : 0,
      p2Score: live ? live.p2.score : 0,
      p2HasGun: live ? !!(live.p2.hasGun || live.p2.hasPlasma || live.p2.hasWave || live.p2.hasRhombus) : false,
      p2HasPlasma: live ? !!live.p2.hasPlasma : false,
      p2HasWave: live ? !!live.p2.hasWave : false,
      p2HasRhombus: live ? !!live.p2.hasRhombus : false,
      p2Planted: live && live.p2.sprite ? planted(live.p2.sprite) : false,
      p2Vy: live && live.p2.sprite && live.p2.sprite.body ? live.p2.sprite.body.velocity.y : 0,
      p1Downed: live ? live.p1Downed : false,
      p2Downed: live ? live.p2.downed : false,
      p2x: live && live.p2.sprite ? live.p2.sprite.x : 0,
      p2y: live && live.p2.sprite ? live.p2.sprite.y : 0,
      p2Alpha: live && live.p2.sprite ? live.p2.sprite.alpha : 1,
      p2Face: live ? live.p2.facing : 1,
      p2Punch: live ? live.p2.punchTimer : 0,
      p2Shots: live ? live.p2.shots.length : 0,
      guestSnap: guestSnap,
      revive: live && live.p2.reviveLabel ? live.p2.reviveLabel.text : (live && live.p1Revive ? live.p1Revive.text : ""),
      tags: !!(live && live.p1Tag && live.p2.tag)
    };
  }

  VX.coop = {
    install: install,
    active: active,
    guestView: guestView,
    hostView: hostView,
    mode: function () { return session.mode; },
    setMode: setMode,
    session: function () { return { mode: session.mode, p1: session.p1, p2: session.p2, room: session.room, joinCode: session.joinCode }; },
    setSiblings: setSiblings,
    cycleSibling: cycleSibling,
    defaultP2: defaultP2,
    unlockedFor: unlockedFor,
    boot: boot,
    tick: tick,
    reset: resetLive,
    p1Pad: p1Pad,
    p2Pad: p2Pad,
    p2StartEdge: p2StartEdge,
    onP1Fatal: onP1Fatal,
    onP1Pit: onP1Pit,
    downP1: downP1,
    downP2: downP2,
    revive: revive,
    hurtP2: hurtP2,
    hurtTarget: hurtTarget,
    scaleBoss: scaleBoss,
    scaleMini: scaleMini,
    hpMul: hpMul,
    partner: p2Sprite,
    p1Downed: function () { return !!(live && live.p1Downed); },
    p2Downed: function () { return !!(live && live.p2.downed); },
    p2Facing: function () { return live && live.p2 ? (live.p2.facing < 0 ? -1 : 1) : 1; },
    bothDown: bothDown,
    skipOpenedCabinet: skipOpenedCabinet,
    onP1Cabinet: onP1Cabinet,
    addScore: addScore,
    pullPartnerInside: pullPartnerInside,
    respawnP2: respawnP2,
    respawnP1Bubble: respawnP1Bubble,
    teamScore: teamScore,
    paintResults: paintResults,
    cameraMid: cameraMid,
    debug: debugState,
    snapshot: snapshot,
    applySnap: applySnap,
    bindP2Movers: function () {
      if (live && live.scene && live.p2 && live.p2.sprite) {
        bindP2Movers(live.scene, live.p2.sprite);
      }
    },
    plantedP2: function () {
      return !!(live && live.p2 && live.p2.sprite && planted(live.p2.sprite));
    },
    setTestInput: function (next) { testInput = next; },
    grantP2Gun: function () {
      if (live) {
        live.p2.hasGun = true;
        live.p2.ammo = Math.max(live.p2.ammo, 16);
        paintHud();
      }
    },
    setP2Score: function (n) {
      if (live) {
        live.p2.score = n;
        paintHud();
      }
    },
    forceOffscreen: function (who) {
      var sprite = who === 2 ? p2Sprite() : p1Sprite();
      if (sprite) {
        sprite.x -= 1400;
        if (sprite.body) {
          sprite.body.reset(sprite.x, sprite.y);
        }
      }
      if (live) {
        if (who === 2) {
          live.p2.offscreenMs = OFFSCREEN_MS;
        } else {
          live.p1Offscreen = OFFSCREEN_MS;
        }
      }
    }
  };
})();
