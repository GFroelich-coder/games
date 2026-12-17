// Sixteen Cube Coins. Three on Floors 1–5 and one on Floor 6.
// A pickup sparkles, plays cha-ching, and pops "COINS n/3" for this
// attempt. The save is updated only when that floor is completed.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var runIds = [];
  var sprites = [];
  var popup = null;
  var solids = [];

  function resetRun() {
    runIds = [];
    sprites = [];
    popup = null;
    solids = [];
  }

  function has(id) {
    var i;
    for (i = 0; i < runIds.length; i += 1) {
      if (runIds[i] === id) {
        return true;
      }
    }
    return false;
  }

  function fling(scene, bit, x, y, duration) {
    scene.tweens.add({
      targets: bit,
      x: x,
      y: y,
      alpha: 0,
      duration: duration,
      onComplete: function () {
        bit.destroy();
      }
    });
  }

  function sparkle(scene, x, y) {
    var i;
    for (i = 0; i < 8; i += 1) {
      var bit = scene.add.rectangle(x, y, 4, 4, i % 2 ? 0xfff6c2 : 0xf0c14a, 1);
      bit.setDepth(28);
      var angle = (Math.PI * 2 * i) / 8;
      fling(scene, bit, x + Math.cos(angle) * 28, y + Math.sin(angle) * 22 - 10, 380);
    }
  }

  function showPopup(scene, floor) {
    var total = VX.medals.coinTotal(floor);
    var label = "COINS " + runIds.length + "/" + total;
    if (popup && popup.scene) {
      popup.destroy();
    }
    var text = scene.add.text(VX.config.VIEW_WIDTH / 2, 132, label, {
      fontFamily: VX.config.FONT,
      fontSize: "28px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 6
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(48);
    text.setName("coin-popup");
    popup = text;
    scene.tweens.add({
      targets: text,
      y: 108,
      alpha: 0,
      delay: 700,
      duration: 500,
      onComplete: function () {
        text.destroy();
        if (popup === text) {
          popup = null;
        }
      }
    });
  }

  function collect(scene, spot, node) {
    if (has(spot.id)) {
      return;
    }
    runIds.push(spot.id);
    if (node && node.scene) {
      node.destroy();
    }
    sparkle(scene, spot.x, spot.platformTop - 18);
    if (VX.audio && VX.audio.playSound) {
      VX.audio.playSound("coin");
    }
    showPopup(scene, spot.floor);
  }

  function spawn(scene, floor) {
    sprites = [];
    var list = VX.sideRooms.plan(floor).coins;
    var i;
    for (i = 0; i < list.length; i += 1) {
      var spot = list[i];
      var node = scene.add.circle(spot.x, spot.platformTop - 14, 8, 0xf0c14a, 1);
      node.setStrokeStyle(2, 0xfff6c2, 1);
      node.setDepth(6);
      node.setName("cube-coin");
      node.setData("coinId", spot.id);
      var mark = scene.add.rectangle(spot.x, spot.platformTop - 14, 6, 6, 0xfff6c2, 1);
      mark.setAngle(45);
      mark.setDepth(7);
      mark.setName("cube-coin-mark");
      sprites.push({ spot: spot, node: node, mark: mark });
    }
  }

  function tick(scene, player) {
    if (!player || !scene) {
      return;
    }
    var i;
    for (i = 0; i < sprites.length; i += 1) {
      var row = sprites[i];
      if (!row.node || !row.node.scene || has(row.spot.id)) {
        continue;
      }
      var dx = player.x - row.spot.x;
      var dy = player.y - (row.spot.platformTop - 14);
      if (dx * dx + dy * dy <= 26 * 26) {
        if (row.mark && row.mark.scene) {
          row.mark.destroy();
        }
        collect(scene, row.spot, row.node);
      }
    }
  }

  function rememberSolids(list) {
    solids = list ? list.slice() : [];
  }

  function xGap(a, b) {
    return Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w);
  }

  function linked(a, b) {
    var gap = xGap(a, b);
    if (gap > 120) {
      return false;
    }
    var dy = b.y - a.y;
    if (dy >= -110 && dy <= 110) {
      return true;
    }
    // A long drop only counts from an edge, so a tall step you cannot
    // jump does not pretend to be a path.
    return dy > 110 && gap <= 48 && gap >= -8;
  }

  function startSolid(list) {
    var G = VX.config.GROUND_TOP;
    var i;
    for (i = 0; i < list.length; i += 1) {
      var s = list[i];
      if (Math.abs(s.y - G) <= 1 && s.x <= 160 && s.x + s.w >= 160 && !s.arena) {
        return s;
      }
    }
    return null;
  }

  function reachSet(list) {
    var start = startSolid(list);
    var seen = [];
    if (!start) {
      return seen;
    }
    var queue = [start];
    seen.push(start);
    while (queue.length) {
      var cur = queue.shift();
      var i;
      for (i = 0; i < list.length; i += 1) {
        var next = list[i];
        if (seen.indexOf(next) >= 0) {
          continue;
        }
        if (next.arena) {
          continue;
        }
        if (linked(cur, next)) {
          seen.push(next);
          queue.push(next);
        }
      }
    }
    return seen;
  }

  function supportOf(spot, list) {
    var found = null;
    var i;
    for (i = 0; i < list.length; i += 1) {
      var s = list[i];
      if (spot.x < s.x + 6 || spot.x > s.x + s.w - 6) {
        continue;
      }
      if (Math.abs(s.y - spot.platformTop) <= 3) {
        found = s;
      }
    }
    return found;
  }

  function buried(spot, list) {
    var cy = spot.platformTop - 14;
    var i;
    for (i = 0; i < list.length; i += 1) {
      var s = list[i];
      if (spot.x <= s.x || spot.x >= s.x + s.w) {
        continue;
      }
      if (cy > s.y && cy < s.y + s.h) {
        return s;
      }
    }
    return null;
  }

  function openEnd(support, list) {
    if (Math.abs(support.y - VX.config.GROUND_TOP) <= 2) {
      return true;
    }
    var ends = [support.x - 8, support.x + support.w + 8];
    var e;
    for (e = 0; e < ends.length; e += 1) {
      var x = ends[e];
      var sealed = false;
      var i;
      for (i = 0; i < list.length; i += 1) {
        var s = list[i];
        if (s === support) {
          continue;
        }
        if (x < s.x || x > s.x + s.w) {
          continue;
        }
        if (s.y < support.y + 18 && s.y + s.h > support.y + 4) {
          sealed = true;
        }
      }
      if (!sealed) {
        return true;
      }
    }
    return false;
  }

  function checkFloor(floor, list) {
    var problems = [];
    var coins = VX.sideRooms.plan(floor).coins;
    var expect = VX.medals.coinTotal(floor);
    if (coins.length !== expect) {
      problems.push("floor " + floor + " count " + coins.length);
    }
    var reached = reachSet(list);
    var i;
    for (i = 0; i < coins.length; i += 1) {
      var spot = coins[i];
      if (spot.floor !== floor) {
        problems.push(spot.id + " floor tag");
      }
      var hit = buried(spot, list);
      if (hit) {
        problems.push(spot.id + " inside a solid at " + spot.x);
      }
      var deck = supportOf(spot, list);
      if (!deck) {
        problems.push(spot.id + " has no floor at " + spot.x);
      } else if (reached.indexOf(deck) < 0) {
        problems.push(spot.id + " unreachable at " + spot.x);
      } else if (!openEnd(deck, list)) {
        problems.push(spot.id + " sealed room at " + spot.x);
      }
    }
    return { count: coins.length, problems: problems };
  }

  function checkLive() {
    var floor = 0;
    if (VX.fx && VX.fx.bridge && typeof VX.fx.bridge.floor === "function") {
      floor = VX.fx.bridge.floor();
    }
    var report = checkFloor(floor, solids);
    var live = 0;
    var i;
    for (i = 0; i < sprites.length; i += 1) {
      if (sprites[i].node && sprites[i].node.scene) {
        live += 1;
      }
    }
    if (live !== report.count) {
      report.problems.push("sprites " + live + " vs " + report.count);
    }
    report.floor = floor;
    report.ok = report.problems.length === 0;
    return report;
  }

  VX.coins = {
    resetRun: resetRun,
    spawn: spawn,
    tick: tick,
    rememberSolids: rememberSolids,
    runIds: function () {
      return runIds.slice();
    },
    checkFloor: checkFloor,
    checkLive: checkLive
  };
})();
