// Among Us-style limited vision: camera follows the player, one room fills the
// view, and only the current room or hallway is drawn.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.config || !TC.map) {
    throw new Error("Load config.js and map.js before vision.js.");
  }

  var C = TC.config;

  function roomSpanPx() {
    return 10 * C.TILE;
  }

  function zoomForView(viewW, viewH) {
    var span = Math.min(viewW, viewH);
    return Math.max(0.7, span / (roomSpanPx() * 1.08));
  }

  function currentArea(map, tank) {
    if (!tank || !tank.alive) {
      return tank ? tank.lastAreaId : null;
    }
    return TC.map.areaAt(map, tank.x, tank.y) || tank.lastAreaId;
  }

  function apply(scene, map, player, tanks, bullets, pickups) {
    var areaId = currentArea(map, player);
    if (player && areaId) {
      player.lastAreaId = areaId;
    }
    var i;
    if (map.sprites) {
      for (i = 0; i < map.sprites.length; i += 1) {
        var spr = map.sprites[i];
        spr.setVisible(spr.getData("areaId") === areaId);
      }
    }
    for (i = 0; i < tanks.length; i += 1) {
      var tank = tanks[i];
      var tankArea = tank.alive
        ? TC.map.areaAt(map, tank.x, tank.y) || tank.lastAreaId
        : tank.homeRoomId;
      if (tank.alive && tankArea) {
        tank.lastAreaId = tankArea;
      }
      var visible = tank.isPlayer || (tank.alive && tankArea === areaId);
      tank.visibleToPlayer = visible;
      TC.tank.syncSprites(tank);
    }
    for (i = 0; i < bullets.length; i += 1) {
      var bullet = bullets[i];
      if (!bullet.sprite) {
        continue;
      }
      var bArea = TC.map.areaAt(map, bullet.x, bullet.y);
      bullet.sprite.setVisible(bullet.alive && bArea === areaId);
    }
    for (i = 0; i < pickups.length; i += 1) {
      var item = pickups[i];
      var pArea = TC.map.areaAt(map, item.x, item.y);
      item.sprite.setVisible(item.active && pArea === areaId);
    }
    return areaId;
  }

  function fitCamera(scene, player) {
    var cam = scene.cameras.main;
    var zoom = zoomForView(scene.scale.width, scene.scale.height);
    cam.setZoom(zoom);
    if (player && player.sprite) {
      cam.startFollow(player.sprite, true, 0.18, 0.18);
    }
  }

  TC.vision = {
    apply: apply,
    fitCamera: fitCamera,
    zoomForView: zoomForView,
    currentArea: currentArea
  };
})();
