// Cube bullets. Regular and most specials bounce until they expire. Heat-seekers stop at walls.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.map || !TC.tank) {
    throw new Error("Load config, map, and tank before bullets.js.");
  }

  var C = TC.config;

  function kindStats(kind) {
    if (TC.specials && TC.specials.stats) {
      return TC.specials.stats(kind);
    }
    return { size: 1, speed: 1, bounce: true };
  }

  function spawn(scene, owner, opts) {
    opts = opts || {};
    if (!owner.alive) {
      return null;
    }
    if (!opts.ignoreCooldown && owner.fireMs > 0) {
      return null;
    }
    if (!opts.ignoreCooldown) {
      owner.fireMs = C.FIRE_COOLDOWN_MS;
    }
    var kind = opts.kind || "regular";
    var spec = kindStats(kind);
    var angle = typeof opts.angle === "number" ? opts.angle : owner.angle;
    var muzzle = (TC.textures && TC.textures.tankArt && TC.textures.tankArt.barrelReach) || (C.TANK_RADIUS + 8);
    var x = owner.x + Math.cos(angle) * muzzle;
    var y = owner.y + Math.sin(angle) * muzzle;
    var speed = C.BULLET_SPEED * spec.speed;
    var sprite = null;
    if (scene && TC.textures) {
      sprite = scene.add.image(x, y, TC.textures.bulletKey(owner.colorIndex));
      sprite.setDepth(9);
      sprite.setRotation(angle);
      sprite.setScale(spec.size);
      if (kind === "freeze") {
        sprite.setTint(0x8be9ff);
      } else if (kind === "seek") {
        sprite.setTint(0xffc48a);
      }
    }
    return {
      ownerId: owner.id,
      colorIndex: owner.colorIndex,
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alive: true,
      bounces: 0,
      bounced: false,
      sprite: sprite,
      kind: kind,
      radius: C.BULLET_RADIUS * spec.size,
      canBounce: spec.bounce !== false,
      seekMs: kind === "seek" ? C.SEEK_MS : 0,
      volleyId: opts.volleyId || 0,
      lifeMs: C.BULLET_LIFETIME_MS
    };
  }

  function nudgeOut(bullet, map) {
    var guard = 0;
    var speed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy) || 1;
    var nx = bullet.vx / speed;
    var ny = bullet.vy / speed;
    var radius = bullet.radius || C.BULLET_RADIUS;
    while (guard < 12 && TC.map.circleHitsSolid(map, bullet.x, bullet.y, radius)) {
      bullet.x += nx * 0.6;
      bullet.y += ny * 0.6;
      guard += 1;
    }
  }

  function registerContact(bullet) {
    if (!bullet.canBounce) {
      bullet.alive = false;
      return false;
    }
    bullet.bounces += 1;
    bullet.bounced = true;
    return true;
  }

  function advance(bullet, map, dt) {
    var radius = bullet.radius || C.BULLET_RADIUS;
    var nextX = bullet.x + bullet.vx * dt;
    var nextY = bullet.y + bullet.vy * dt;
    // Separate-axis checks give the wall normal. A vertical wall blocks X only,
    // a horizontal wall blocks Y only, and a corner can block both.
    var hitX = TC.map.circleHitsSolid(map, nextX, bullet.y, radius);
    var hitY = TC.map.circleHitsSolid(map, bullet.x, nextY, radius);
    var hitBoth = !hitX && !hitY && TC.map.circleHitsSolid(map, nextX, nextY, radius);

    if (!hitX && !hitY && !hitBoth) {
      bullet.x = nextX;
      bullet.y = nextY;
      return;
    }

    if (!registerContact(bullet)) {
      return;
    }

    if (hitX || hitBoth) {
      bullet.vx = -bullet.vx;
    }
    if (hitY || hitBoth) {
      bullet.vy = -bullet.vy;
    }
    if (!hitX) {
      bullet.x = nextX;
    }
    if (!hitY) {
      bullet.y = nextY;
    }
    nudgeOut(bullet, map);
    if (bullet.sprite) {
      bullet.sprite.setRotation(Math.atan2(bullet.vy, bullet.vx));
    }
  }

  function step(bullet, map, dt) {
    if (!bullet.alive) {
      return false;
    }
    bullet.bounced = false;
    bullet.lifeMs = (typeof bullet.lifeMs === "number" ? bullet.lifeMs : C.BULLET_LIFETIME_MS) - dt * 1000;
    if (bullet.lifeMs <= 0) {
      bullet.alive = false;
      if (bullet.sprite) {
        bullet.sprite.setVisible(false);
      }
      return false;
    }
    var speed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy) || 1;
    var remain = dt;
    var maxSlice = C.BULLET_STEP_PX / speed;
    while (remain > 0 && bullet.alive) {
      var slice = Math.min(remain, maxSlice);
      advance(bullet, map, slice);
      remain -= slice;
    }
    if (bullet.sprite) {
      bullet.sprite.setPosition(bullet.x, bullet.y);
    }
    return bullet.bounced;
  }

  function hitsTank(bullet, tank) {
    if (!bullet.alive || !tank.alive) {
      return false;
    }
    if (tank.id === bullet.ownerId && bullet.bounces < 1) {
      return false;
    }
    var dx = tank.x - bullet.x;
    var dy = tank.y - bullet.y;
    var r = C.TANK_RADIUS + (bullet.radius || C.BULLET_RADIUS);
    return dx * dx + dy * dy <= r * r;
  }

  function destroy(bullet) {
    bullet.alive = false;
    if (bullet.sprite) {
      bullet.sprite.destroy();
      bullet.sprite = null;
    }
  }

  TC.bullets = {
    spawn: spawn,
    step: step,
    hitsTank: hitsTank,
    destroy: destroy
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
