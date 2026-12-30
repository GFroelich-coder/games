// Special cube shots: big, tiny, spread, freeze, and heat-seeking.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.bullets) {
    throw new Error("Load config.js and bullets.js before specials.js.");
  }

  var C = TC.config;

  function stats(kind) {
    if (kind === "big") {
      return { size: 2, speed: 0.5, bounce: true };
    }
    if (kind === "tiny") {
      return { size: 0.5, speed: 2, bounce: true };
    }
    if (kind === "seek") {
      return { size: 1, speed: 1, bounce: false };
    }
    return { size: 1, speed: 1, bounce: true };
  }

  function currentKind(tank) {
    if (tank.specialMs > 0 && tank.specialKind) {
      return tank.specialKind;
    }
    return "regular";
  }

  function fire(scene, tank) {
    var kind = currentKind(tank);
    var freeAmmo = kind !== "regular";
    if (!tank.alive || tank.fireMs > 0) {
      return [];
    }
    if (!freeAmmo && tank.ammo <= 0) {
      return [];
    }
    var shots = [];
    var angles = [tank.angle];
    if (kind === "spread") {
      angles = [tank.angle - Math.PI / 12, tank.angle, tank.angle + Math.PI / 12];
    }
    var i;
    for (i = 0; i < angles.length; i += 1) {
      var bullet = TC.bullets.spawn(scene, tank, {
        kind: kind === "spread" ? "spread" : kind,
        angle: angles[i],
        freeAmmo: freeAmmo || i > 0,
        ignoreCooldown: i > 0
      });
      if (bullet) {
        shots.push(bullet);
      }
    }
    return shots;
  }

  function nearestTarget(bullet, tanks) {
    var best = null;
    var bestD = 1e9;
    var i;
    for (i = 0; i < tanks.length; i += 1) {
      var tank = tanks[i];
      if (!tank.alive || tank.id === bullet.ownerId || tank.invisMs > 0) {
        continue;
      }
      var dx = tank.x - bullet.x;
      var dy = tank.y - bullet.y;
      var d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = tank;
      }
    }
    return best;
  }

  function steer(bullet, tanks, dt) {
    if (!bullet.alive || bullet.kind !== "seek") {
      return;
    }
    bullet.seekMs = Math.max(0, (bullet.seekMs || 0) - dt * 1000);
    if (bullet.seekMs <= 0) {
      return;
    }
    var target = nearestTarget(bullet, tanks);
    if (!target) {
      return;
    }
    var speed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy) || C.BULLET_SPEED;
    var want = Math.atan2(target.y - bullet.y, target.x - bullet.x);
    var cur = Math.atan2(bullet.vy, bullet.vx);
    var diff = want - cur;
    while (diff > Math.PI) {
      diff -= Math.PI * 2;
    }
    while (diff < -Math.PI) {
      diff += Math.PI * 2;
    }
    var maxTurn = C.SEEK_TURN * dt;
    if (diff > maxTurn) {
      diff = maxTurn;
    } else if (diff < -maxTurn) {
      diff = -maxTurn;
    }
    var next = cur + diff;
    bullet.vx = Math.cos(next) * speed;
    bullet.vy = Math.sin(next) * speed;
  }

  TC.specials = {
    stats: stats,
    currentKind: currentKind,
    fire: fire,
    steer: steer,
    nearestTarget: nearestTarget
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
