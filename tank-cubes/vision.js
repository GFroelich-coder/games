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

  function baseZoomForView(viewW, viewH) {
    var span = Math.min(viewW, viewH);
    return Math.max(0.35, span / neighborhoodPx());
  }

  function zoomForView(viewW, viewH, map) {
    var follow = baseZoomForView(viewW, viewH) * C.CAMERA_ZOOM_SCALE;
    if (!map || !map.widthPx || !map.heightPx) {
      return follow;
    }
    // Keep the follow zoom on large maps. Small maps zoom in just enough
    // that the world covers the view, so no empty strip is left around it.
    var fill = Math.max(viewW / map.widthPx, viewH / map.heightPx);
    return Math.max(follow, fill);
  }

  function themeColor(map) {
    var theme = map && map.theme;
    if (theme && theme.wall) {
      return theme.wall;
    }
    if (theme && theme.floor) {
      return theme.floor;
    }
    return 0x243044;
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

  function fitCamera(scene, player, map) {
    var cam = scene.cameras.main;
    var zoom = zoomForView(scene.scale.width, scene.scale.height, map);
    cam.setZoom(zoom);
    if (map) {
      cam.setBounds(0, 0, map.widthPx, map.heightPx);
      cam.setBackgroundColor(themeColor(map));
    }
    cam.useBounds = true;
    if (player && player.sprite) {
      var offsetY = 0;
      var touch = document.getElementById("touch-controls");
      var landscape = (scene.scale.width || 0) > (scene.scale.height || 0) && (scene.scale.height || 0) < 520;
      if (touch && !touch.hidden) {
        offsetY = Math.round((scene.scale.height || 0) * (landscape ? 0.08 : 0.16));
      }
      if (landscape) {
        offsetY += 18;
      }
      cam.startFollow(player.sprite, true, 0.18, 0.18, 0, offsetY);
    }
  }

  TC.vision = {
    apply: apply,
    fitCamera: fitCamera,
    zoomForView: zoomForView,
    baseZoomForView: baseZoomForView,
    themeColor: themeColor,
    currentArea: currentArea,
    neighborhoodPx: neighborhoodPx
  };
})();
