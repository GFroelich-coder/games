// Regular cube bullets. They stop at walls. Ricochet and special ammo are later seams.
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
      sprite: sprite,
      // Seam for later cube types: regular, bounce, slow, tiny, spread, freeze, seek.
      kind: "regular"
    };
  }

  function step(bullet, map, dt) {
    if (!bullet.alive) {
      return;
    }
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (TC.map.circleHitsSolid(map, bullet.x, bullet.y, C.BULLET_RADIUS)) {
      bullet.alive = false;
    }
    bullet.sprite.setPosition(bullet.x, bullet.y);
  }

  function hitsTank(bullet, tank) {
    if (!bullet.alive || !tank.alive || tank.id === bullet.ownerId) {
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
