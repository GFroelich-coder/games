// Ammo pickups. ? cubes and power-ups plug in later beside this list.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.map || !TC.tank) {
    throw new Error("Load config, map, and tank before pickups.js.");
  }

  var C = TC.config;

  function safeSpot(map, x, y) {
    if (!TC.map.circleHitsSolid(map, x, y, C.PICKUP_RADIUS)) {
      return { x: x, y: y };
    }
    var tx0 = Math.floor(x / C.TILE);
    var ty0 = Math.floor(y / C.TILE);
    var r;
    var ty;
    var tx;
    for (r = 1; r <= 4; r += 1) {
      for (ty = ty0 - r; ty <= ty0 + r; ty += 1) {
        for (tx = tx0 - r; tx <= tx0 + r; tx += 1) {
          var px = (tx + 0.5) * C.TILE;
          var py = (ty + 0.5) * C.TILE;
          if (map.grid[ty] && map.grid[ty][tx] === TC.map.FLOOR && !TC.map.circleHitsSolid(map, px, py, C.PICKUP_RADIUS)) {
            return { x: px, y: py };
          }
        }
      }
    }
    return { x: x, y: y };
  }

  function placeForMap(scene, map) {
    var spots = [];
    var rooms = map.pickupRooms && map.pickupRooms.length ? map.pickupRooms : map.middleRooms;
    var i;
    for (i = 0; i < rooms.length; i += 1) {
      var center = TC.map.roomCenter(rooms[i]);
      spots.push(safeSpot(map, center.x, center.y));
    }
    if (!spots.length) {
      spots.push(safeSpot(map, map.widthPx / 2, map.heightPx / 2));
    }
    var items = [];
    for (i = 0; i < C.PICKUP_COUNT; i += 1) {
      var spot = spots[i % spots.length];
      var sprite = null;
      if (scene) {
        sprite = scene.add.image(spot.x, spot.y, "pickup-ammo");
        sprite.setDepth(6);
      }
      items.push({
        id: "ammo-" + i,
        kind: "ammo",
        x: spot.x,
        y: spot.y,
        active: true,
        respawnMs: 0,
        sprite: sprite
      });
    }
    return items;
  }

  function overlaps(item, tank) {
    if (!item || !item.active || !tank || !tank.alive) {
      return false;
    }
    var dx = tank.x - item.x;
    var dy = tank.y - item.y;
    var r = C.TANK_RADIUS + C.PICKUP_RADIUS;
    return dx * dx + dy * dy <= r * r;
  }

  function tryGrab(item, tank) {
    if (!item.active || !tank.alive) {
      return 0;
    }
    var dx = tank.x - item.x;
    var dy = tank.y - item.y;
    var r = C.TANK_RADIUS + C.PICKUP_RADIUS;
    if (dx * dx + dy * dy > r * r) {
      return 0;
    }
    if (tank.ammo >= C.MAX_AMMO) {
      return 0;
    }
    var gained = TC.tank.addAmmo(tank, C.PICKUP_AMMO);
    if (gained > 0) {
      item.active = false;
      item.respawnMs = C.PICKUP_RESPAWN_MS;
      if (item.sprite) {
        item.sprite.setVisible(false);
      }
    }
    return gained;
  }

  function tick(item, dtMs) {
    if (item.active) {
      return;
    }
    item.respawnMs -= dtMs;
    if (item.respawnMs <= 0) {
      item.active = true;
      item.respawnMs = 0;
    }
  }

  TC.pickups = {
    placeForMap: placeForMap,
    tryGrab: tryGrab,
    overlaps: overlaps,
    tick: tick
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
