// Tank bodies: arcade drive, hits, knockout, home respawn, spawn shield.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.config || !TC.palette || !TC.textures || !TC.map) {
    throw new Error("Load config, palette, textures, and map before tank.js.");
  }

  var C = TC.config;
  var P = TC.palette;

  function create(scene, spec) {
    var colorIndex = spec.colorIndex;
    var sprite = scene.add.image(spec.x, spec.y, TC.textures.tankKey(colorIndex));
    sprite.setDepth(10);
    var shield = scene.add.image(spec.x, spec.y, "shield-ring");
    shield.setDepth(11);
    shield.setVisible(false);
    return {
      id: spec.id,
      name: spec.name,
      isPlayer: !!spec.isPlayer,
      isBot: !!spec.isBot,
      botLevel: spec.botLevel || null,
      colorIndex: colorIndex,
      colorName: P.tanks[colorIndex].name,
      homeRoomId: spec.homeRoomId,
      x: spec.x,
      y: spec.y,
      angle: spec.angle || 0,
      ammo: C.START_AMMO,
      hitsTaken: 0,
      knockouts: 0,
      timesKnockedOut: 0,
      alive: true,
      knockoutMs: 0,
      shieldMs: C.SHIELD_MS,
      fireMs: 0,
      visibleToPlayer: !!spec.isPlayer,
      sprite: sprite,
      shieldSprite: shield,
      lastAreaId: spec.homeRoomId
    };
  }

  function hitsLeft(tank) {
    return Math.max(0, C.HITS_TO_KNOCKOUT - tank.hitsTaken);
  }

  function shielded(tank) {
    return tank.alive && tank.shieldMs > 0;
  }

  function syncSprites(tank) {
    tank.sprite.setPosition(tank.x, tank.y);
    tank.sprite.setRotation(tank.angle);
    tank.shieldSprite.setPosition(tank.x, tank.y);
    tank.shieldSprite.setVisible(tank.visibleToPlayer && shielded(tank));
    tank.sprite.setVisible(tank.visibleToPlayer && tank.alive);
    tank.sprite.setAlpha(shielded(tank) ? 0.85 : 1);
  }

  function drive(tank, map, dirX, dirY, dt) {
    if (!tank.alive) {
      return;
    }
    var len = Math.sqrt(dirX * dirX + dirY * dirY);
    if (len < 0.12) {
      return;
    }
    dirX /= len;
    dirY /= len;
    tank.angle = Math.atan2(dirY, dirX);
    var step = C.TANK_SPEED * dt;
    var moved = TC.map.tryMove(
      map,
      tank.x,
      tank.y,
      tank.x + dirX * step,
      tank.y + dirY * step,
      C.TANK_RADIUS
    );
    tank.x = moved.x;
    tank.y = moved.y;
  }

  function applyHit(tank) {
    if (!tank.alive || shielded(tank)) {
      return false;
    }
    tank.hitsTaken += 1;
    if (tank.hitsTaken >= C.HITS_TO_KNOCKOUT) {
      tank.alive = false;
      tank.knockoutMs = C.RESPAWN_MS;
      tank.timesKnockedOut += 1;
      tank.hitsTaken = C.HITS_TO_KNOCKOUT;
      return "knockout";
    }
    return "hit";
  }

  function respawn(tank, map) {
    var room = TC.map.roomById(map, tank.homeRoomId);
    var center = TC.map.roomCenter(room);
    tank.x = center.x;
    tank.y = center.y;
    tank.alive = true;
    tank.hitsTaken = 0;
    tank.knockoutMs = 0;
    tank.shieldMs = C.SHIELD_MS;
    tank.ammo = Math.max(tank.ammo, C.START_AMMO);
    tank.lastAreaId = tank.homeRoomId;
  }

  function tickTimers(tank, map, dtMs) {
    if (tank.fireMs > 0) {
      tank.fireMs = Math.max(0, tank.fireMs - dtMs);
    }
    if (tank.shieldMs > 0) {
      tank.shieldMs = Math.max(0, tank.shieldMs - dtMs);
    }
    if (!tank.alive) {
      tank.knockoutMs -= dtMs;
      if (tank.knockoutMs <= 0) {
        respawn(tank, map);
        return true;
      }
    }
    return false;
  }

  function addAmmo(tank, amount) {
    var before = tank.ammo;
    tank.ammo = Math.min(C.MAX_AMMO, tank.ammo + amount);
    return tank.ammo - before;
  }

  TC.tank = {
    create: create,
    hitsLeft: hitsLeft,
    shielded: shielded,
    syncSprites: syncSprites,
    drive: drive,
    applyHit: applyHit,
    respawn: respawn,
    tickTimers: tickTimers,
    addAmmo: addAmmo
  };
})();
