// Helicopter searchlight. The beam sweeps slowly between two x positions.
// It passes through open air and stops on a cover object.
//
// Under cover = VertiXe's body overlaps that cover's shadow rectangle.
// The shadow is the rectangle directly beneath the cover: same x and
// width, starting at the cover's bottom edge and ending at the ground.
// A player inside any shadow is safe even if the cone is wide. A player
// the cone touches who is not inside a shadow takes damage.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config) {
    throw new Error("Load config.js before searchlight.js.");
  }

  var C = VX.config;
  var bridge = null;
  var lights = [];

  function install(next) {
    bridge = next;
  }

  function reset() {
    lights = [];
  }

  function shadowOf(cover) {
    var bottom = cover.y + cover.h;
    return {
      x: cover.x,
      y: bottom,
      w: cover.w,
      h: Math.max(0, C.GROUND_TOP - bottom),
      kind: cover.kind || "cover"
    };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function bodyBox(player) {
    var s = C.PLAYER_SIZE;
    return {
      x: player.x - s / 2,
      y: player.y - s / 2,
      w: s,
      h: s
    };
  }

  // Half-width of the cone at world y. The apex is the helicopter.
  function coneHalf(light, y) {
    var span = C.GROUND_TOP - light.heliY;
    var t = span <= 1 ? 1 : (y - light.heliY) / span;
    if (t < 0) {
      t = 0;
    }
    if (t > 1) {
      t = 1;
    }
    return (light.coneWidth / 2) * t;
  }

  function hitsBeam(light, player) {
    var s = C.PLAYER_SIZE;
    var left = player.x - s / 2;
    var right = player.x + s / 2;
    var samples = [player.y - s / 2, player.y, player.y + s / 2];
    for (var i = 0; i < samples.length; i += 1) {
      var half = coneHalf(light, samples[i]);
      if (right > light.spot - half && left < light.spot + half) {
        return true;
      }
    }
    return false;
  }

  function covered(light, player) {
    var box = bodyBox(player);
    var shades = light.shadows;
    for (var i = 0; i < shades.length; i += 1) {
      if (overlaps(box, shades[i])) {
        return true;
      }
    }
    return false;
  }

  // The cover whose column contains the spot. The beam stops on its top.
  function blocker(light) {
    var found = null;
    for (var i = 0; i < light.covers.length; i += 1) {
      var cover = light.covers[i];
      if (light.spot < cover.x || light.spot > cover.x + cover.w) {
        continue;
      }
      if (!found || cover.y < found.y) {
        found = cover;
      }
    }
    return found;
  }

  function paint(light) {
    var g = light.gfx;
    g.clear();
    var block = blocker(light);
    var baseY = block ? block.y : C.GROUND_TOP;
    var half = coneHalf(light, baseY);
    g.fillStyle(0xfff3a0, block ? 0.16 : 0.22);
    g.fillTriangle(light.spot, light.heliY, light.spot - half, baseY, light.spot + half, baseY);
    g.lineStyle(2, 0xfff6c8, 0.85);
    g.strokeTriangle(light.spot, light.heliY, light.spot - half, baseY, light.spot + half, baseY);
    if (light.heli) {
      light.heli.setPosition(light.spot, light.heliY);
    }
  }

  function drawHeli(scene, x, y) {
    var g = scene.add.graphics();
    g.setDepth(8);
    g.setName("search-heli");
    g.fillStyle(0xc5ced8, 1);
    g.fillRoundedRect(-22, -10, 44, 16, 4);
    g.fillStyle(0x8d97a8, 1);
    g.fillRect(18, -6, 16, 5);
    g.fillStyle(0xd5deea, 1);
    g.fillRect(-26, -16, 52, 3);
    g.setPosition(x, y);
    return g;
  }

  function create(scene, specs) {
    lights = [];
    if (!scene || !specs) {
      return lights;
    }
    for (var i = 0; i < specs.length; i += 1) {
      var spec = specs[i];
      var covers = spec.covers || [];
      var shades = [];
      for (var c = 0; c < covers.length; c += 1) {
        shades.push(shadowOf(covers[c]));
      }
      var heliY = spec.heliY == null ? 150 : spec.heliY;
      var spot = spec.x0;
      var gfx = scene.add.graphics();
      gfx.setDepth(1);
      gfx.setName("searchlight");
      var light = {
        id: i,
        zone: spec.zone || 0,
        x0: spec.x0,
        x1: spec.x1,
        spot: spot,
        dir: 1,
        speed: spec.speed == null ? 48 : spec.speed,
        damage: spec.damage == null ? 15 : spec.damage,
        coneWidth: spec.coneWidth == null ? 140 : spec.coneWidth,
        heliY: heliY,
        covers: covers,
        shadows: shades,
        reach: spec.reach == null ? 150 : spec.reach,
        cool: 0,
        gfx: gfx,
        heli: drawHeli(scene, spot, heliY)
      };
      lights.push(light);
      paint(light);
    }
    return lights;
  }

  function setSpot(index, x) {
    var light = lights[index];
    if (!light) {
      return;
    }
    if (x < light.x0) {
      x = light.x0;
    }
    if (x > light.x1) {
      x = light.x1;
    }
    light.spot = x;
    light.cool = 0;
    paint(light);
  }

  function tick(delta) {
    if (!lights.length || !bridge || bridge.paused || bridge.ended) {
      return;
    }
    var player = bridge.player;
    for (var i = 0; i < lights.length; i += 1) {
      var light = lights[i];
      if (light.cool > 0) {
        light.cool = Math.max(0, light.cool - delta);
      }
      light.spot += light.dir * light.speed * delta / 1000;
      if (light.spot >= light.x1) {
        light.spot = light.x1;
        light.dir = -1;
      } else if (light.spot <= light.x0) {
        light.spot = light.x0;
        light.dir = 1;
      }
      paint(light);
      if (!player || !player.body || light.cool > 0) {
        continue;
      }
      if (!hitsBeam(light, player) || covered(light, player)) {
        continue;
      }
      light.cool = 1100;
      if (bridge.playSound) {
        bridge.playSound("alarm");
      }
      if (bridge.hurt) {
        bridge.hurt(light.spot, light.damage, false);
      }
    }
  }

  function list() {
    var out = [];
    for (var i = 0; i < lights.length; i += 1) {
      var light = lights[i];
      out.push({
        id: light.id,
        zone: light.zone,
        x0: light.x0,
        x1: light.x1,
        spot: light.spot,
        speed: light.speed,
        damage: light.damage,
        coneWidth: light.coneWidth,
        reach: light.reach,
        covers: light.covers,
        shadows: light.shadows
      });
    }
    return out;
  }

  VX.searchlight = {
    install: install,
    reset: reset,
    create: create,
    setSpot: setSpot,
    tick: tick,
    list: list,
    shadowOf: shadowOf
  };
})();
