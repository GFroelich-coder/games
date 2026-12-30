// Regular cube bullets ricochet off walls and solid blocks.
// A cube bounces twice, then disappears on the third wall contact.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.config || !TC.textures || !TC.map || !TC.tank) {
    throw new Error("Load config, textures, map, and tank before bullets.js.");
  }

  var C = TC.config;

  function spawn(scene, owner) {
    if (!owner.alive || owner.ammo <= 0 || owner.fireMs > 0) {
      return null;
    }
    owner.ammo -= 1;
    owner.fireMs = C.FIRE_COOLDOWN_MS;
    var muzzle = C.TANK_RADIUS + 8;
    var x = owner.x + Math.cos(owner.angle) * muzzle;
    var y = owner.y + Math.sin(owner.angle) * muzzle;
    var sprite = scene.add.image(x, y, TC.textures.bulletKey(owner.colorIndex));
    sprite.setDepth(9);
    sprite.setRotation(owner.angle);
    return {
      ownerId: owner.id,
      colorIndex: owner.colorIndex,
      x: x,
      y: y,
      vx: Math.cos(owner.angle) * C.BULLET_SPEED,
      vy: Math.sin(owner.angle) * C.BULLET_SPEED,
      alive: true,
      bounces: 0,
      bounced: false,
      sprite: sprite,
      kind: "regular"
    };
  }

  function nudgeOut(bullet, map) {
    var guard = 0;
    var speed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy) || 1;
    var nx = bullet.vx / speed;
    var ny = bullet.vy / speed;
    while (guard < 12 && TC.map.circleHitsSolid(map, bullet.x, bullet.y, C.BULLET_RADIUS)) {
      bullet.x += nx * 0.6;
      bullet.y += ny * 0.6;
      guard += 1;
    }
  }

  function registerContact(bullet) {
    if (bullet.bounces >= C.BULLET_MAX_BOUNCES) {
      bullet.alive = false;
      return false;
    }
    bullet.bounces += 1;
    bullet.bounced = true;
    return true;
  }

  function advance(bullet, map, dt) {
    var prevX = bullet.x;
    var prevY = bullet.y;
    var nextX = bullet.x + bullet.vx * dt;
    var nextY = bullet.y + bullet.vy * dt;
    var hitX = TC.map.circleHitsSolid(map, nextX, bullet.y, C.BULLET_RADIUS);
    var hitY = TC.map.circleHitsSolid(map, bullet.x, nextY, C.BULLET_RADIUS);
    var hitBoth = TC.map.circleHitsSolid(map, nextX, nextY, C.BULLET_RADIUS);

    if (!hitX && !hitY && !hitBoth) {
      bullet.x = nextX;
      bullet.y = nextY;
      return;
    }

    if (!registerContact(bullet)) {
      return;
    }

    if (hitX && hitY) {
      bullet.vx = -bullet.vx;
      bullet.vy = -bullet.vy;
    } else if (hitX || (hitBoth && Math.abs(bullet.vx) >= Math.abs(bullet.vy))) {
      bullet.vx = -bullet.vx;
      if (!hitX && hitBoth) {
        bullet.vy = -bullet.vy;
      }
    } else {
      bullet.vy = -bullet.vy;
      if (!hitY && hitBoth) {
        bullet.vx = -bullet.vx;
      }
    }

    bullet.x = prevX;
    bullet.y = prevY;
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
    var r = C.TANK_RADIUS + C.BULLET_RADIUS;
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
})();
