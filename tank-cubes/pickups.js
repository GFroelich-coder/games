// Ammo pickups. ? cubes and power-ups plug in later beside this list.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.map || !TC.tank) {
    throw new Error("Load config, map, and tank before pickups.js.");
  }

  var C = TC.config;

  function placeForMap(scene, map) {
    var spots = [];
    var i;
    for (i = 0; i < map.middleRooms.length; i += 1) {
      spots.push(TC.map.roomCenter(map.middleRooms[i]));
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
