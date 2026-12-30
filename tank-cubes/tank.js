// Tank bodies: arcade drive, hits, knockout, home respawn, spawn shield.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.palette || !TC.map) {
    throw new Error("Load config, palette, and map before tank.js.");
  }

  var C = TC.config;
  var P = TC.palette;

  function create(scene, spec) {
    var colorIndex = spec.colorIndex;
    var sprite = null;
    var shield = null;
    if (scene && TC.textures) {
      sprite = scene.add.image(spec.x, spec.y, TC.textures.tankKey(colorIndex));
      sprite.setDepth(10);
      shield = scene.add.image(spec.x, spec.y, "shield-ring");
      shield.setDepth(11);
      shield.setVisible(false);
    }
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
      visibleToPlayer: true,
      sprite: sprite,
      shieldSprite: shield,
      lastAreaId: spec.homeRoomId,
      powerShield: false,
      speedMs: 0,
      invisMs: 0,
      specialMs: 0,
      specialKind: null,
      stored: null,
      freezeMs: 0,
      stunMs: 0,
      flashMs: 0,
      shakeMs: 0,
      pendingFreezeMs: 0,
      treadMs: 0,
      moving: false
    };
  }

  function hitsLeft(tank) {
    return Math.max(0, C.HITS_TO_KNOCKOUT - tank.hitsTaken);
  }

  function shielded(tank) {
    return tank.alive && (tank.shieldMs > 0 || !!tank.powerShield);
  }

  function invisible(tank) {
    return tank.alive && tank.invisMs > 0;
  }

  function speedMult(tank) {
    var mult = 1;
    if (tank.speedMs > 0) {
      mult *= C.SPEED_BOOST_MULT;
    }
    if (tank.freezeMs > 0) {
      mult *= 0.5;
    }
    return mult;
  }

  function syncSprites(tank) {
    if (!tank.sprite) {
      tank.visibleToPlayer = !!tank.alive;
      return;
    }
    var shakeX = 0;
    var shakeY = 0;
    if (tank.shakeMs > 0) {
      shakeX = Math.sin(tank.shakeMs * 0.4) * 3;
      shakeY = Math.cos(tank.shakeMs * 0.5) * 2;
    }
    tank.sprite.setPosition(tank.x + shakeX, tank.y + shakeY);
    tank.sprite.setRotation(tank.angle);
    var rolling = tank.moving && Math.floor(tank.treadMs / 80) % 2 === 1;
    tank.sprite.setTexture(TC.textures.tankKey(tank.colorIndex, rolling));
    tank.shieldSprite.setPosition(tank.x, tank.y);
    tank.visibleToPlayer = !!tank.alive;
    tank.shieldSprite.setVisible(shielded(tank));
    tank.sprite.setVisible(!!tank.alive);
    if (tank.flashMs > 0) {
      tank.sprite.setTintFill(0xffffff);
    } else if (tank.freezeMs > 0) {
      tank.sprite.setTint(0x8be9ff);
    } else {
      tank.sprite.clearTint();
    }
    if (invisible(tank)) {
      tank.sprite.setAlpha(tank.isPlayer ? 0.35 : 0);
      tank.sprite.setVisible(tank.isPlayer && tank.alive);
    } else {
      tank.sprite.setAlpha(shielded(tank) ? 0.85 : 1);
    }
  }

  function drive(tank, map, dirX, dirY, dt) {
    if (!tank.alive || tank.stunMs > 0) {
      tank.moving = false;
      return;
    }
    var len = Math.sqrt(dirX * dirX + dirY * dirY);
    if (len < 0.12) {
      tank.moving = false;
      return;
    }
    tank.moving = true;
    tank.treadMs += dt * 1000;
    dirX /= len;
    dirY /= len;
    tank.angle = Math.atan2(dirY, dirX);
    var step = C.TANK_SPEED * speedMult(tank) * dt;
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
    if (!tank.alive) {
      return false;
    }
    if (tank.shieldMs > 0) {
      return false;
    }
    if (tank.powerShield) {
      tank.powerShield = false;
      return "blocked";
    }
    tank.hitsTaken += 1;
    if (tank.hitsTaken >= C.HITS_TO_KNOCKOUT) {
      tank.alive = false;
      tank.knockoutMs = C.RESPAWN_MS;
      tank.timesKnockedOut += 1;
      tank.hitsTaken = C.HITS_TO_KNOCKOUT;
      tank.stunMs = 0;
      tank.flashMs = 0;
      tank.shakeMs = 0;
      tank.pendingFreezeMs = 0;
      tank.freezeMs = 0;
      return "knockout";
    }
    tank.stunMs = C.STUN_MS;
    tank.flashMs = C.HIT_FLASH_MS;
    tank.shakeMs = C.HIT_FLASH_MS;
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
    tank.powerShield = false;
    tank.speedMs = 0;
    tank.invisMs = 0;
    tank.specialMs = 0;
    tank.specialKind = null;
    tank.freezeMs = 0;
    tank.stunMs = 0;
    tank.flashMs = 0;
    tank.shakeMs = 0;
    tank.pendingFreezeMs = 0;
  }

  function tickTimers(tank, map, dtMs) {
    if (tank.fireMs > 0) {
      tank.fireMs = Math.max(0, tank.fireMs - dtMs);
    }
    if (tank.shieldMs > 0) {
      tank.shieldMs = Math.max(0, tank.shieldMs - dtMs);
    }
    if (tank.flashMs > 0) {
      tank.flashMs = Math.max(0, tank.flashMs - dtMs);
    }
    if (tank.shakeMs > 0) {
      tank.shakeMs = Math.max(0, tank.shakeMs - dtMs);
    }
    if (tank.stunMs > 0) {
      tank.stunMs = Math.max(0, tank.stunMs - dtMs);
      if (tank.stunMs <= 0 && tank.pendingFreezeMs > 0) {
        tank.freezeMs = tank.pendingFreezeMs;
        tank.pendingFreezeMs = 0;
      }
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
    invisible: invisible,
    speedMult: speedMult,
    syncSprites: syncSprites,
    drive: drive,
    applyHit: applyHit,
    respawn: respawn,
    tickTimers: tickTimers,
    addAmmo: addAmmo
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
