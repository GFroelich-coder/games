// Secret nooks for Cube Coins. Each nook is a one-way shelf one jump
// above open ground, with a short lip on the left. The right end is
// open, so VertiXe walks off and drops back to the path. Nothing here
// seals a room. Fake walls are drawings only. You walk through them.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  if (!VX.config) {
    throw new Error("Load config.js before side-rooms.js.");
  }

  var C = VX.config;
  var plans = null;

  function shelf(x, rise, w) {
    var top = C.GROUND_TOP - rise;
    return {
      x: x,
      y: top,
      w: w,
      h: 22,
      color: 0x3d4a63,
      lip: 0xf0c14a,
      oneWay: true,
      sideRoom: true
    };
  }

  function lip(x, rise) {
    var top = C.GROUND_TOP - rise;
    return {
      x: x,
      y: top - 56,
      w: 14,
      h: 56,
      color: 0x141820,
      lip: 0x8be9ff,
      sideRoom: true
    };
  }

  function coin(id, floor, x, rise, kind) {
    return {
      id: id,
      floor: floor,
      x: x,
      platformTop: C.GROUND_TOP - rise,
      kind: kind
    };
  }

  function nook(x, rise, w) {
    return [shelf(x, rise, w), lip(x, rise)];
  }

  function buildPlans() {
    // Rises stay under a normal jump (about 112, kept to 96 or 88).
    // X spots sit on open ground, clear of the steps and spikes read
    // off each floor's layout.
    return {
      1: {
        solids: nook(2460, 96, 130).concat(nook(7488, 90, 120)),
        coins: [
          coin("f1-yard", 1, 4600, 0, "easy"),
          coin("f1-nook", 1, 2540, 96, "nook"),
          coin("f1-pipe", 1, 7550, 90, "pipe")
        ]
      },
      2: {
        solids: nook(1840, 96, 120).concat(nook(3400, 96, 140)),
        coins: [
          coin("f2-line", 2, 1100, 0, "easy"),
          coin("f2-nook", 2, 1900, 96, "nook"),
          coin("f2-pipe", 2, 3480, 96, "pipe")
        ]
      },
      3: {
        solids: nook(1500, 96, 130).concat(nook(2860, 90, 130)),
        coins: [
          coin("f3-catwalk", 3, 1000, 0, "easy"),
          coin("f3-nook", 3, 1570, 96, "nook"),
          coin("f3-pipe", 3, 2930, 90, "pipe")
        ]
      },
      4: {
        solids: nook(1980, 96, 130).concat(nook(4200, 96, 130)),
        coins: [
          coin("f4-vat", 4, 800, 0, "easy"),
          coin("f4-nook", 4, 2050, 96, "nook"),
          coin("f4-pipe", 4, 4270, 96, "pipe")
        ]
      },
      5: {
        solids: nook(2150, 88, 140).concat(nook(5320, 88, 130)),
        coins: [
          coin("f5-hall", 5, 3500, 0, "easy"),
          coin("f5-nook", 5, 2220, 88, "nook"),
          coin("f5-pipe", 5, 5380, 88, "pipe")
        ]
      },
      6: {
        solids: nook(430, 90, 120),
        coins: [
          coin("f6-dish", 6, 490, 90, "pipe")
        ]
      }
    };
  }

  function all() {
    if (!plans) {
      plans = buildPlans();
    }
    return plans;
  }

  function plan(floor) {
    return all()[floor] || { solids: [], coins: [] };
  }

  function allCoins() {
    var out = [];
    var f;
    for (f = 1; f <= 6; f += 1) {
      var list = plan(f).coins;
      var i;
      for (i = 0; i < list.length; i += 1) {
        out.push(list[i]);
      }
    }
    return out;
  }

  function prepare(solids, floor) {
    if (!solids) {
      return [];
    }
    var i;
    for (i = solids.length - 1; i >= 0; i -= 1) {
      if (solids[i] && solids[i].sideRoom) {
        solids.splice(i, 1);
      }
    }
    var extra = plan(floor).solids;
    for (i = 0; i < extra.length; i += 1) {
      solids.push(extra[i]);
    }
    return extra;
  }

  function drawFakeWall(scene, x) {
    var g = scene.add.graphics();
    g.setDepth(5);
    g.setName("fake-wall");
    var top = C.GROUND_TOP - 78;
    g.fillStyle(0x2a3344, 0.92);
    g.fillRect(x - 34, top, 22, 78);
    g.fillRect(x + 12, top, 22, 78);
    g.fillStyle(0x8be9ff, 0.35);
    g.fillRect(x - 34, top, 22, 6);
    g.fillRect(x + 12, top, 22, 6);
    g.fillStyle(0x05070c, 0.35);
    g.fillRect(x - 12, top + 18, 24, 60);
  }

  function drawPipe(scene, x, top) {
    var g = scene.add.graphics();
    g.setDepth(5);
    g.setName("coin-pipe");
    g.fillStyle(0x1f6b4a, 1);
    g.fillRoundedRect(x - 16, top - 48, 32, 54, 8);
    g.fillStyle(0x143c28, 1);
    g.fillRect(x - 10, top - 36, 20, 28);
    g.lineStyle(3, 0x9dffc8, 0.9);
    g.strokeRoundedRect(x - 16, top - 48, 32, 54, 8);
  }

  function draw(scene, floor) {
    var list = plan(floor).coins;
    var i;
    for (i = 0; i < list.length; i += 1) {
      var spot = list[i];
      if (spot.kind === "easy") {
        drawFakeWall(scene, spot.x);
      } else if (spot.kind === "pipe") {
        drawPipe(scene, spot.x, spot.platformTop);
      }
    }
  }

  VX.sideRooms = {
    plan: plan,
    allCoins: allCoins,
    prepare: prepare,
    draw: draw
  };
})();
