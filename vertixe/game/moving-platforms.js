// Rideable platforms on a straight track. A thin line with an end dot at
// each end, and a spinning gear at the track. Horizontal decks slide
// side to side. Vertical decks rise and fall. VertiXe rides the delta
// while his feet are on the deck. A jump (upward speed) lets go.
// Enemies do not ride. game code calls preupdate before physics.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config) {
    throw new Error("Load config.js before moving-platforms.js.");
  }

  var C = VX.config;
  var bridge = null;
  var platforms = [];

  function install(next) {
    bridge = next;
  }

  function reset() {
    platforms = [];
  }

  function drawTrack(scene, spec) {
    var g = scene.add.graphics();
    g.setDepth(2);
    g.setName("platform-track");
    var x0 = spec.x;
    var y0 = spec.axis === "y" ? spec.y + 10 : spec.y + 20;
    var x1 = spec.axis === "y" ? spec.x : spec.x + spec.distance;
    var y1 = spec.axis === "y" ? spec.y - spec.distance + 10 : y0;
    g.lineStyle(2, 0x8ea0b8, 0.9);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.strokePath();
    g.fillStyle(0xf4f6fb, 1);
    g.fillCircle(x0, y0, 4);
    g.fillCircle(x1, y1, 4);
    var gear = scene.add.image(x0, y0 - 22, "gear");
    gear.setDepth(3);
    gear.setDisplaySize(28, 28);
    gear.setName("platform-gear");
    return { track: g, gear: gear, gearX: x0, gearY: y0 - 22 };
  }

  function create(scene, specs) {
    if (!scene || !specs) {
      return platforms;
    }
    if (scene.textures && VX.textures && VX.textures.makeGearTexture) {
      VX.textures.makeGearTexture(scene);
    }
    for (var i = 0; i < specs.length; i += 1) {
      var spec = specs[i];
      var art = drawTrack(scene, spec);
      var block = scene.add.rectangle(spec.x, spec.y, spec.w, 16, 0x31445c, 1);
      block.setOrigin(0.5, 0);
      block.setStrokeStyle(2, 0x9ecbff, 1);
      block.setDepth(4);
      block.setName(spec.axis === "y" ? "moving-platform-y" : "moving-platform-x");
      scene.physics.add.existing(block);
      block.body.setAllowGravity(false);
      block.body.setImmovable(true);
      block.body.pushable = false;
      block.body.moves = false;
      block.body.checkCollision.down = false;
      block.body.checkCollision.left = false;
      block.body.checkCollision.right = false;
      block.body.updateFromGameObject();
      if (bridge && bridge.player) {
        scene.physics.add.collider(bridge.player, block);
      }
      if (VX.coop && VX.coop.partner && VX.coop.partner()) {
        scene.physics.add.collider(VX.coop.partner(), block);
      }
      var lip = scene.add.rectangle(spec.x, spec.y + 3, spec.w, 4, 0xf0c14a, 1);
      lip.setDepth(5);
      platforms.push({
        axis: spec.axis === "y" ? "y" : "x",
        originX: spec.x,
        originY: spec.y,
        x: spec.x,
        top: spec.y,
        w: spec.w,
        distance: spec.distance,
        speed: spec.speed,
        pause: spec.pause || 0,
        along: 0,
        dir: 1,
        pauseLeft: 0,
        block: block,
        lip: lip,
        gear: art.gear,
        zone: spec.zone || 0
      });
    }
    return platforms;
  }

  // Feet on the deck, and the rider is not jumping upward.
  function standingOn(plat, rider) {
    var player = rider || (bridge && bridge.player);
    if (!player || !player.body) {
      return false;
    }
    if (player.body.velocity.y < -30) {
      return false;
    }
    var left = plat.x - plat.w / 2;
    var right = plat.x + plat.w / 2;
    if (player.x < left + 8 || player.x > right - 8) {
      return false;
    }
    var feet = player.body.bottom;
    if (feet < plat.top - 18 || feet > plat.top + 20) {
      return false;
    }
    if (player.y > plat.top - 2) {
      return false;
    }
    return true;
  }

  function standingOnAny(sprite) {
    var rider = sprite || (bridge && bridge.player);
    var i;
    for (i = 0; i < platforms.length; i += 1) {
      if (standingOn(platforms[i], rider)) {
        return platforms[i];
      }
    }
    return null;
  }

  function partnerSprite() {
    if (VX.coop && VX.coop.partner) {
      return VX.coop.partner();
    }
    return null;
  }

  function placeDeck(plat) {
    plat.block.setPosition(plat.x, plat.top);
    if (plat.block.body) {
      plat.block.body.updateFromGameObject();
    }
    plat.lip.setPosition(plat.x, plat.top + 3);
  }

  function glue(player, plat, dx) {
    var y = plat.top - C.PLAYER_SIZE / 2;
    var x = player.x + dx;
    player.x = x;
    player.y = y;
    if (player.body) {
      player.body.position.x = x - C.PLAYER_SIZE / 2;
      player.body.position.y = y - C.PLAYER_SIZE / 2;
      player.body.velocity.y = 0;
      player.body.allowGravity = false;
    }
  }

  // Move every deck, then carry VertiXe by that same delta and snap his
  // feet to the new top so a collision nudge cannot leave a gap.
  function preupdate(delta) {
    if (!platforms.length || !bridge || !bridge.player || !bridge.player.body) {
      return;
    }
    if (bridge.paused || bridge.ended) {
      return;
    }
    if (VX.coop && VX.coop.guestView && VX.coop.guestView()) {
      return;
    }
    var player = bridge.player;
    var partner = partnerSprite();
    player.body.allowGravity = true;
    if (partner && partner.body && !(VX.coop && VX.coop.p2Downed && VX.coop.p2Downed())) {
      partner.body.allowGravity = true;
    }
    var rider = null;
    var rider2 = null;
    var i;
    for (i = 0; i < platforms.length; i += 1) {
      if (!rider && standingOn(platforms[i], player)) {
        rider = platforms[i];
      }
      if (!rider2 && partner && standingOn(platforms[i], partner)) {
        rider2 = platforms[i];
      }
    }
    var rideDx = 0;
    var rideDx2 = 0;
    for (i = 0; i < platforms.length; i += 1) {
      var plat = platforms[i];
      var beforeX = plat.x;
      if (plat.pauseLeft > 0) {
        plat.pauseLeft -= delta;
      } else {
        plat.along += plat.dir * plat.speed * delta / 1000;
        if (plat.along >= plat.distance) {
          plat.along = plat.distance;
          plat.dir = -1;
          plat.pauseLeft = plat.pause;
        } else if (plat.along <= 0) {
          plat.along = 0;
          plat.dir = 1;
          plat.pauseLeft = plat.pause;
        }
      }
      if (plat.axis === "y") {
        plat.top = plat.originY - plat.along;
        plat.x = plat.originX;
      } else {
        plat.x = plat.originX + plat.along;
        plat.top = plat.originY;
      }
      placeDeck(plat);
      plat.gear.angle += delta * 0.22;
      if (rider === plat) {
        rideDx = plat.x - beforeX;
      }
      if (rider2 === plat) {
        rideDx2 = plat.x - beforeX;
      }
    }
    if (rider) {
      glue(player, rider, rideDx);
    }
    if (rider2 && partner) {
      glue(partner, rider2, rideDx2);
    }
  }

  function blocks() {
    var out = [];
    for (var i = 0; i < platforms.length; i += 1) {
      if (platforms[i] && platforms[i].block) {
        out.push(platforms[i].block);
      }
    }
    return out;
  }

  function list() {
    var out = [];
    for (var i = 0; i < platforms.length; i += 1) {
      var plat = platforms[i];
      out.push({
        axis: plat.axis,
        x: plat.x,
        top: plat.top,
        w: plat.w,
        distance: plat.distance,
        speed: plat.speed,
        pause: plat.pause,
        zone: plat.zone,
        along: plat.along
      });
    }
    return out;
  }

  function applyList(rows) {
    if (!rows || !platforms.length) {
      return;
    }
    var i;
    for (i = 0; i < platforms.length && i < rows.length; i += 1) {
      var plat = platforms[i];
      var src = rows[i];
      if (!plat || !src) {
        continue;
      }
      plat.x = src.x;
      plat.top = src.top;
      if (typeof src.along === "number") {
        plat.along = src.along;
      }
      placeDeck(plat);
    }
  }

  VX.movingPlatforms = {
    install: install,
    reset: reset,
    create: create,
    preupdate: preupdate,
    list: list,
    applyList: applyList,
    blocks: blocks,
    standingOn: standingOn,
    standingOnAny: standingOnAny
  };
})();
