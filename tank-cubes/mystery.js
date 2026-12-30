// ? cubes: spawn count, random floor spots, grab, and 10 s replacement.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.map) {
    throw new Error("Load config.js and map.js before mystery.js.");
  }

  var C = TC.config;
  var PRIZES = ["shield", "speed", "invis", "repair", "special", "mine", "decoy"];
  var INSTANT = ["shield", "speed", "invis", "repair", "special"];

  function wantedCount(tankCount) {
    return Math.ceil(Math.max(1, tankCount) / 2);
  }

  function openSpots(map, tanks) {
    var spots = [];
    var y;
    var x;
    for (y = 1; y < map.h - 1; y += 1) {
      for (x = 1; x < map.w - 1; x += 1) {
        if (map.grid[y][x] !== TC.map.FLOOR) {
          continue;
        }
        var px = (x + 0.5) * C.TILE;
        var py = (y + 0.5) * C.TILE;
        if (TC.map.circleHitsSolid(map, px, py, C.MYSTERY_RADIUS)) {
          continue;
        }
        var blocked = false;
        var i;
        for (i = 0; i < tanks.length; i += 1) {
          var dx = tanks[i].x - px;
          var dy = tanks[i].y - py;
          if (dx * dx + dy * dy < 36 * 36) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          spots.push({ x: px, y: py });
        }
      }
    }
    return spots;
  }

  function pickSpot(map, tanks, used) {
    var spots = openSpots(map, tanks);
    var i;
    for (i = spots.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = spots[i];
      spots[i] = spots[j];
      spots[j] = tmp;
    }
    for (i = 0; i < spots.length; i += 1) {
      var taken = false;
      var u;
      for (u = 0; u < used.length; u += 1) {
        var dx = used[u].x - spots[i].x;
        var dy = used[u].y - spots[i].y;
        if (dx * dx + dy * dy < 28 * 28) {
          taken = true;
          break;
        }
      }
      if (!taken) {
        return spots[i];
      }
    }
    return spots[0] || { x: C.TILE * 2, y: C.TILE * 2 };
  }

  function makeCube(scene, id, spot) {
    var sprite = null;
    if (scene) {
      sprite = scene.add.image(spot.x, spot.y, "pickup-mystery");
      sprite.setDepth(6);
    }
    return {
      id: id,
      kind: "mystery",
      x: spot.x,
      y: spot.y,
      active: true,
      respawnMs: 0,
      sprite: sprite
    };
  }

  function placeForMatch(scene, map, tanks) {
    var count = wantedCount(tanks.length);
    var items = [];
    var used = [];
    var i;
    for (i = 0; i < count; i += 1) {
      var spot = pickSpot(map, tanks, used);
      used.push(spot);
      items.push(makeCube(scene, "mystery-" + i, spot));
    }
    return items;
  }

  function rollPrize(tank) {
    var pool = PRIZES;
    if (tank.stored) {
      pool = INSTANT;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function tryGrab(item, tank) {
    if (!item.active || !tank.alive) {
      return null;
    }
    var dx = tank.x - item.x;
    var dy = tank.y - item.y;
    var r = C.TANK_RADIUS + C.MYSTERY_RADIUS;
    if (dx * dx + dy * dy > r * r) {
      return null;
    }
    item.active = false;
    item.respawnMs = C.MYSTERY_RESPAWN_MS;
    if (item.sprite) {
      item.sprite.setVisible(false);
    }
    return rollPrize(tank);
  }

  function tick(item, map, tanks, dtMs) {
    if (item.active) {
      return;
    }
    item.respawnMs -= dtMs;
    if (item.respawnMs <= 0) {
      var spot = pickSpot(map, tanks, []);
      item.x = spot.x;
      item.y = spot.y;
      if (item.sprite) {
        item.sprite.setPosition(spot.x, spot.y);
      }
      item.active = true;
      item.respawnMs = 0;
    }
  }

  TC.mystery = {
    PRIZES: PRIZES,
    INSTANT: INSTANT,
    wantedCount: wantedCount,
    placeForMatch: placeForMatch,
    tryGrab: tryGrab,
    tick: tick,
    rollPrize: rollPrize
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
