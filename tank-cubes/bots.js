// Bot brains. Easy is live. Medium, Hard, and Expert keep seats for later.
// Easy bots still aim with line-of-sight in their own room or hallway.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.map) {
    throw new Error("Load config.js and map.js before bots.js.");
  }

  var C = TC.config;

  var LEVELS = {
    easy: {
      id: "easy",
      implemented: true,
      fireChance: 0.92,
      wanderMs: 900
    },
    medium: { id: "medium", implemented: false },
    hard: { id: "hard", implemented: false },
    expert: { id: "expert", implemented: false }
  };

  function fairView(bot, world) {
    var areaId = TC.map.areaAt(world.map, bot.x, bot.y) || bot.lastAreaId;
    var tanks = [];
    var pickups = [];
    var i;
    for (i = 0; i < world.tanks.length; i += 1) {
      var other = world.tanks[i];
      if (other.id === bot.id || !other.alive || other.invisMs > 0) {
        continue;
      }
      var otherArea = TC.map.areaAt(world.map, other.x, other.y) || other.lastAreaId;
      if (otherArea !== areaId) {
        continue;
      }
      if (!TC.map.hasLineOfSight(world.map, bot.x, bot.y, other.x, other.y)) {
        continue;
      }
      tanks.push({
        id: other.id,
        x: other.x,
        y: other.y,
        shielded: TC.tank.shielded(other)
      });
    }
    for (i = 0; i < world.pickups.length; i += 1) {
      var item = world.pickups[i];
      if (!item.active) {
        continue;
      }
      var itemArea = TC.map.areaAt(world.map, item.x, item.y);
      if (itemArea !== areaId) {
        continue;
      }
      pickups.push({ id: item.id, x: item.x, y: item.y, kind: item.kind });
    }
    var mysteries = [];
    var cubes = world.mysteries || [];
    for (i = 0; i < cubes.length; i += 1) {
      if (!cubes[i].active) {
        continue;
      }
      var cubeArea = TC.map.areaAt(world.map, cubes[i].x, cubes[i].y);
      if (cubeArea !== areaId) {
        continue;
      }
      mysteries.push({ id: cubes[i].id, x: cubes[i].x, y: cubes[i].y, kind: "mystery" });
    }
    var traps = world.traps || [];
    for (i = 0; i < traps.length; i += 1) {
      if (!traps[i].alive || traps[i].kind !== "decoy") {
        continue;
      }
      var trapArea = TC.map.areaAt(world.map, traps[i].x, traps[i].y);
      if (trapArea !== areaId) {
        continue;
      }
      mysteries.push({ id: traps[i].id, x: traps[i].x, y: traps[i].y, kind: "decoy" });
    }
    return {
      areaId: areaId,
      tanks: tanks,
      pickups: pickups,
      mysteries: mysteries,
      neighbors: TC.map.neighborsOf(world.map, areaId)
    };
  }

  function aimAt(bot, x, y) {
    bot.angle = Math.atan2(y - bot.y, x - bot.x);
  }

  function thinkEasy(bot, world, dtMs) {
    var view = fairView(bot, world);
    bot.lastAreaId = view.areaId;
    bot.brain = bot.brain || { wanderMs: 0, goalX: bot.x, goalY: bot.y, stuckMs: 0, lastX: bot.x, lastY: bot.y };

    var target = null;
    var i;
    var best = 1e9;
    for (i = 0; i < view.tanks.length; i += 1) {
      if (view.tanks[i].shielded) {
        continue;
      }
      var dx = view.tanks[i].x - bot.x;
      var dy = view.tanks[i].y - bot.y;
      var d = dx * dx + dy * dy;
      if (d < best) {
        best = d;
        target = view.tanks[i];
      }
    }

    var moveX = 0;
    var moveY = 0;
    var fire = false;
    var usePower = false;

    if (bot.stored === "mine" && Math.random() < 0.012) {
      usePower = true;
    }

    if (target) {
      aimAt(bot, target.x, target.y);
      var dist = Math.sqrt(best);
      if (dist > 70) {
        moveX = target.x - bot.x;
        moveY = target.y - bot.y;
      } else if (dist < 36) {
        moveX = bot.x - target.x;
        moveY = bot.y - target.y;
      } else {
        moveX = -(target.y - bot.y);
        moveY = target.x - bot.x;
      }
      fire = bot.ammo > 0 && Math.random() < LEVELS.easy.fireChance;
    } else if (view.mysteries && view.mysteries.length) {
      var cube = view.mysteries[0];
      moveX = cube.x - bot.x;
      moveY = cube.y - bot.y;
      aimAt(bot, cube.x, cube.y);
    } else if (bot.ammo <= 12 && view.pickups.length) {
      var p = view.pickups[0];
      moveX = p.x - bot.x;
      moveY = p.y - bot.y;
      aimAt(bot, p.x, p.y);
    } else {
      bot.brain.wanderMs -= dtMs;
      var gdx = bot.brain.goalX - bot.x;
      var gdy = bot.brain.goalY - bot.y;
      if (bot.brain.wanderMs <= 0 || gdx * gdx + gdy * gdy < 20 * 20) {
        var nextId = view.areaId;
        if (view.neighbors.length) {
          nextId = view.neighbors[Math.floor(Math.random() * view.neighbors.length)];
        }
        var focus = TC.map.areaFocus(world.map, nextId);
        bot.brain.goalX = focus.x + (Math.random() * 24 - 12);
        bot.brain.goalY = focus.y + (Math.random() * 24 - 12);
        bot.brain.wanderMs = LEVELS.easy.wanderMs + Math.random() * 700;
      }
      moveX = bot.brain.goalX - bot.x;
      moveY = bot.brain.goalY - bot.y;
      if (moveX || moveY) {
        aimAt(bot, bot.brain.goalX, bot.brain.goalY);
      }
    }

    var moved = Math.abs(bot.x - bot.brain.lastX) + Math.abs(bot.y - bot.brain.lastY);
    if (moved < 0.4) {
      bot.brain.stuckMs += dtMs;
    } else {
      bot.brain.stuckMs = 0;
    }
    bot.brain.lastX = bot.x;
    bot.brain.lastY = bot.y;
    if (bot.brain.stuckMs > 500) {
      moveX = Math.random() * 2 - 1;
      moveY = Math.random() * 2 - 1;
      bot.brain.stuckMs = 0;
      bot.brain.wanderMs = 0;
    }

    return { moveX: moveX, moveY: moveY, fire: fire, usePower: usePower, view: view };
  }

  function think(bot, world, dtMs) {
    var level = LEVELS[bot.botLevel] || LEVELS.easy;
    if (!level.implemented) {
      return thinkEasy(bot, world, dtMs);
    }
    if (level.id === "easy") {
      return thinkEasy(bot, world, dtMs);
    }
    return thinkEasy(bot, world, dtMs);
  }

  TC.bots = {
    LEVELS: LEVELS,
    fairView: fairView,
    think: think
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
