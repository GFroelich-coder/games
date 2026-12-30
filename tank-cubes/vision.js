// Camera follow and zoom. The whole map stays drawn; nothing is hidden by room.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.config || !TC.map) {
    throw new Error("Load config.js and map.js before vision.js.");
  }

  var C = TC.config;

  function neighborhoodPx() {
    return C.VIEW_NEIGHBORHOOD_TILES * C.TILE;
  }

  function zoomForView(viewW, viewH) {
    var span = Math.min(viewW, viewH);
    return Math.max(0.35, span / neighborhoodPx());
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
        map.sprites[i].setVisible(true);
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
      tank.visibleToPlayer = !!tank.alive;
      TC.tank.syncSprites(tank);
    }
    for (i = 0; i < bullets.length; i += 1) {
      var bullet = bullets[i];
      if (bullet.sprite) {
        bullet.sprite.setVisible(!!bullet.alive);
      }
    }
    for (i = 0; i < pickups.length; i += 1) {
      pickups[i].sprite.setVisible(!!pickups[i].active);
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
    currentArea: currentArea,
    neighborhoodPx: neighborhoodPx
  };
})();
