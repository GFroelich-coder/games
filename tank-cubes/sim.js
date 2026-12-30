// Shared match simulation. No DOM, no Phaser. Offline client and the room
// Durable Object both step this world so rules stay in one place.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (
    !TC ||
    !TC.config ||
    !TC.palette ||
    !TC.maps ||
    !TC.map ||
    !TC.tank ||
    !TC.bullets ||
    !TC.specials ||
    !TC.pickups ||
    !TC.mystery ||
    !TC.powerups ||
    !TC.bots ||
    !TC.modes
  ) {
    throw new Error("Load the Tank Cubes rule modules before sim.js.");
  }

  var C = TC.config;
  var P = TC.palette;

  function shuffle(list, rng) {
    var rand = rng || Math.random;
    var arr = list.slice();
    var i;
    for (i = arr.length - 1; i > 0; i -= 1) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function tankById(world, id) {
    var i;
    for (i = 0; i < world.tanks.length; i += 1) {
      if (world.tanks[i].id === id) {
        return world.tanks[i];
      }
    }
    return null;
  }

  function emptyEvents() {
    return {
      fired: [],
      hits: [],
      bounces: 0,
      pickups: [],
      prizes: [],
      respawns: [],
      explosions: [],
      blocked: [],
      ammoFull: [],
      ended: false
    };
  }

  function createMatch(setup) {
    setup = setup || {};
    var scene = setup.scene || null;
    var seats = setup.seats || [];
    var minutes = Number(setup.minutes) || C.DEFAULT_MINUTES;
    var allowTestMinute = !!setup.allowTestMinute;
    var mapId = TC.maps.resolve(setup.mapId, setup.rng);
    var map = TC.map.build(mapId);
    if (scene) {
      TC.map.draw(scene, map);
    }
    var homes = shuffle(map.homeRooms, setup.rng);
    var tanks = [];
    var i;
    var total = Math.min(C.MAX_TANKS, seats.length);
    for (i = 0; i < total; i += 1) {
      var seat = seats[i];
      var home = homes[i];
      var center = TC.map.roomCenter(home);
      var colorIndex = typeof seat.colorIndex === "number" ? seat.colorIndex : i;
      tanks.push(
        TC.tank.create(scene, {
          id: typeof seat.id === "number" ? seat.id : i,
          name: seat.name || (seat.isBot ? "Bot " + (i + 1) : "Player " + (i + 1)),
          isPlayer: !!seat.isPlayer,
          isBot: !!seat.isBot,
          botLevel: seat.isBot ? seat.botLevel || "easy" : null,
          colorIndex: colorIndex,
          homeRoomId: home.id,
          x: center.x,
          y: center.y
        })
      );
      tanks[i].seat = typeof seat.seat === "number" ? seat.seat : i;
      tanks[i].dummy = !!seat.dummy;
    }

    var spawns = [];
    for (i = 0; i < tanks.length; i += 1) {
      var spawnRoom = TC.map.roomById(map, tanks[i].homeRoomId);
      var spawnAt = TC.map.roomCenter(spawnRoom);
      var marker = null;
      if (scene && TC.textures) {
        marker = scene.add.image(spawnAt.x, spawnAt.y, TC.textures.spawnKey(tanks[i].colorIndex));
        marker.setDepth(2);
      }
      spawns.push({
        tankId: tanks[i].id,
        colorIndex: tanks[i].colorIndex,
        color: P.tanks[tanks[i].colorIndex].fill,
        x: spawnAt.x,
        y: spawnAt.y,
        pulseMs: 0,
        sprite: marker
      });
    }

    return {
      map: map,
      mapId: map.id,
      tanks: tanks,
      bullets: [],
      pickups: TC.pickups.placeForMap(scene, map),
      mysteries: TC.mystery.placeForMatch(scene, map, tanks),
      traps: [],
      spawns: spawns,
      mode: TC.modes.createTimed(minutes, allowTestMinute),
      playerAreaId: tanks[0] ? tanks[0].homeRoomId : null,
      scene: scene,
      friendlyFire: !!setup.friendlyFire,
      kidSafe: !!setup.kidSafe,
      tick: 0,
      inputs: {},
      botsFrozen: false,
      practice: !!setup.practice,
      nextVolleyId: 1,
      booms: []
    };
  }

  function volleysInFlight(world, ownerId) {
    var seen = {};
    var n = 0;
    var i;
    if (!world) {
      return 0;
    }
    for (i = 0; i < world.bullets.length; i += 1) {
      var bullet = world.bullets[i];
      if (!bullet.alive || bullet.ownerId !== ownerId) {
        continue;
      }
      var key = bullet.volleyId || ("anon-" + i);
      if (!seen[key]) {
        seen[key] = true;
        n += 1;
      }
    }
    return n;
  }

  function fireFrom(world, tank, events) {
    events = events || emptyEvents();
    if (!tank || !tank.alive) {
      return null;
    }
    if (tank.stunMs > 0 || volleysInFlight(world, tank.id) >= (C.MAX_VOLLEYS || 2)) {
      if (events.blocked) {
        events.blocked.push(tank.id);
      }
      return null;
    }
    var shots = TC.specials.fire(world.scene, tank);
    var i;
    if (shots.length) {
      world.nextVolleyId = (world.nextVolleyId || 1) + 1;
      var volleyId = world.nextVolleyId;
      for (i = 0; i < shots.length; i += 1) {
        shots[i].volleyId = volleyId;
        world.bullets.push(shots[i]);
      }
      events.fired.push(tank.id);
    }
    return shots[0] || null;
  }

  function noteBoom(world, tank, events) {
    world.booms = world.booms || [];
    world.booms.push({
      tankId: tank.id,
      x: tank.x,
      y: tank.y,
      colorIndex: tank.colorIndex,
      lifeMs: C.EXPLOSION_MS || 800
    });
    if (events && events.explosions) {
      events.explosions.push({
        tankId: tank.id,
        x: tank.x,
        y: tank.y,
        colorIndex: tank.colorIndex
      });
    }
  }

  function applyCombatHit(world, tank, attackerId, kind, events) {
    var result = TC.tank.applyHit(tank);
    if (result === "hit") {
      if (kind === "freeze") {
        tank.pendingFreezeMs = C.FREEZE_MS;
        tank.freezeMs = 0;
      }
    }
    if (result === "knockout") {
      var attacker = tankById(world, attackerId);
      if (attacker && attacker.id !== tank.id) {
        attacker.knockouts += 1;
      }
      noteBoom(world, tank, events);
    }
    if (result) {
      events.hits.push({
        result: result,
        tankId: tank.id,
        attackerId: attackerId
      });
    }
    return result;
  }

  function usePower(world, tank) {
    return TC.powerups.useStored(world.scene, tank, world.traps);
  }

  function sameTeam() {
    // Teams come later. Friendly fire is stored on the world for that seam.
    return false;
  }

  function resolveHits(world, events) {
    var b;
    var t;
    for (b = world.bullets.length - 1; b >= 0; b -= 1) {
      var bullet = world.bullets[b];
      if (!bullet.alive) {
        TC.bullets.destroy(bullet);
        world.bullets.splice(b, 1);
        continue;
      }
      for (t = 0; t < world.tanks.length; t += 1) {
        var tank = world.tanks[t];
        if (!TC.bullets.hitsTank(bullet, tank)) {
          continue;
        }
        if (!world.friendlyFire && sameTeam(bullet.ownerId, tank.id) && bullet.ownerId !== tank.id) {
          continue;
        }
        applyCombatHit(world, tank, bullet.ownerId, bullet.kind, events);
        TC.bullets.destroy(bullet);
        world.bullets.splice(b, 1);
        break;
      }
    }
  }

  function readInput(world, tank, humanInputs, dtMs) {
    if (tank.dummy) {
      return { moveX: 0, moveY: 0, fire: false, usePower: false };
    }
    if (tank.isBot || tank.takeover) {
      if (!tank.alive || world.botsFrozen) {
        return { moveX: 0, moveY: 0, fire: false, usePower: false };
      }
      if (!tank.botLevel) {
        tank.botLevel = "easy";
      }
      return TC.bots.think(tank, world, dtMs);
    }
    var input = (humanInputs && humanInputs[tank.id]) || world.inputs[tank.id] || {};
    return {
      moveX: Number(input.moveX) || 0,
      moveY: Number(input.moveY) || 0,
      fire: !!input.fire,
      usePower: !!input.usePower
    };
  }

  function step(world, humanInputs, dt) {
    var events = emptyEvents();
    if (!world || world.mode.ended) {
      events.ended = !!(world && world.mode.ended);
      return events;
    }
    var dtMs = dt * 1000;
    var i;
    world.tick += 1;

    for (i = 0; i < world.tanks.length; i += 1) {
      var tank = world.tanks[i];
      var input = readInput(world, tank, humanInputs, dtMs);
      if (!tank.isBot && input.usePower) {
        world.inputs[tank.id] = world.inputs[tank.id] || {};
        world.inputs[tank.id].usePower = false;
      }
      TC.tank.drive(tank, world.map, input.moveX, input.moveY, dt);
      if (input.fire) {
        fireFrom(world, tank, events);
      }
      if (input.usePower) {
        usePower(world, tank);
      }
    }

    for (i = 0; i < world.bullets.length; i += 1) {
      TC.specials.steer(world.bullets[i], world.tanks, dt);
      if (TC.bullets.step(world.bullets[i], world.map, dt)) {
        events.bounces += 1;
      }
    }
    resolveHits(world, events);

    for (i = 0; i < world.tanks.length; i += 1) {
      var live = world.tanks[i];
      var revived = TC.tank.tickTimers(live, world.map, dtMs);
      TC.powerups.tickTank(live, dtMs);
      if (revived) {
        events.respawns.push(live.id);
      }
      var p;
      for (p = 0; p < world.pickups.length; p += 1) {
        var gained = TC.pickups.tryGrab(world.pickups[p], live);
        if (gained) {
          events.pickups.push({
            tankId: live.id,
            gained: gained,
            x: world.pickups[p].x,
            y: world.pickups[p].y
          });
        } else if (
          live.isPlayer &&
          live.ammo >= C.MAX_AMMO &&
          TC.pickups.overlaps(world.pickups[p], live)
        ) {
          events.ammoFull.push({
            tankId: live.id,
            x: live.x,
            y: live.y
          });
        }
      }
    }
    for (i = 0; i < world.pickups.length; i += 1) {
      TC.pickups.tick(world.pickups[i], dtMs);
    }
    for (i = 0; i < world.mysteries.length; i += 1) {
      var prize = null;
      var grabber = null;
      var tix;
      for (tix = 0; tix < world.tanks.length; tix += 1) {
        prize = TC.mystery.tryGrab(world.mysteries[i], world.tanks[tix]);
        if (prize) {
          grabber = world.tanks[tix];
          break;
        }
      }
      if (prize && grabber) {
        if (world.practice && prize !== "mine" && prize !== "decoy") {
          prize = world.tick % 2 ? "mine" : "decoy";
        }
        events.prizes.push({
          tankId: grabber.id,
          prize: TC.powerups.applyPrize(grabber, prize)
        });
      }
      TC.mystery.tick(world.mysteries[i], world.map, world.tanks, dtMs);
      if (world.mysteries[i].sprite) {
        world.mysteries[i].sprite.setVisible(!!world.mysteries[i].active);
      }
    }
    var trapHits = TC.powerups.tickTraps(world.traps, world.tanks, dtMs);
    for (i = 0; i < trapHits.length; i += 1) {
      applyCombatHit(world, trapHits[i].tank, trapHits[i].trap.ownerId, trapHits[i].trap.kind, events);
    }
    if (world.booms) {
      for (i = world.booms.length - 1; i >= 0; i -= 1) {
        world.booms[i].lifeMs -= dtMs;
        if (world.booms[i].lifeMs <= 0) {
          world.booms.splice(i, 1);
        }
      }
    }

    if (!world.practice) {
      TC.modes.tick(world.mode, dtMs);
    }
    if (world.mode.ended) {
      events.ended = true;
    }
    return events;
  }

  function setInput(world, tankId, input) {
    if (!world) {
      return;
    }
    var prev = world.inputs[tankId] || { moveX: 0, moveY: 0, fire: false, usePower: false };
    world.inputs[tankId] = {
      moveX: clampAxis(input.moveX),
      moveY: clampAxis(input.moveY),
      fire: !!input.fire,
      usePower: !!(input.usePower || prev.usePower)
    };
  }

  function clampAxis(v) {
    var n = Number(v);
    if (!isFinite(n)) {
      return 0;
    }
    if (n > 1) {
      return 1;
    }
    if (n < -1) {
      return -1;
    }
    return n;
  }

  function compactSnapshot(world) {
    if (!world) {
      return null;
    }
    return {
      k: world.tick,
      tm: Math.round(world.mode.remainingMs),
      ended: !!world.mode.ended,
      mapId: world.mapId || (world.map && world.map.id) || "classic",
      tanks: world.tanks.map(function (tank) {
        var flags = 0;
        if (tank.alive) {
          flags |= 1;
        }
        if (TC.tank.shielded(tank)) {
          flags |= 2;
        }
        if (tank.powerShield) {
          flags |= 4;
        }
        if (tank.invisMs > 0) {
          flags |= 8;
        }
        if (tank.freezeMs > 0) {
          flags |= 16;
        }
        if (tank.speedMs > 0) {
          flags |= 32;
        }
        if (tank.isBot) {
          flags |= 64;
        }
        if (tank.takeover || tank.reconnecting) {
          flags |= 128;
        }
        return [
          tank.id,
          Math.round(tank.x * 10) / 10,
          Math.round(tank.y * 10) / 10,
          Math.round(tank.angle * 100) / 100,
          tank.ammo,
          tank.hitsTaken,
          tank.knockouts,
          tank.timesKnockedOut,
          flags,
          tank.stored || "",
          tank.specialKind || "",
          Math.round(tank.specialMs || 0),
          tank.colorIndex,
          tank.name,
          Math.round(tank.speedMs || 0),
          Math.round(tank.invisMs || 0),
          Math.round(tank.freezeMs || 0),
          Math.round(tank.knockoutMs || 0),
          Math.round(tank.stunMs || 0),
          volleysInFlight(world, tank.id),
          Math.round(tank.flashMs || 0)
        ];
      }),
      bullets: world.bullets.map(function (bullet) {
        return [
          bullet.ownerId,
          Math.round(bullet.x * 10) / 10,
          Math.round(bullet.y * 10) / 10,
          Math.round(bullet.vx),
          Math.round(bullet.vy),
          bullet.kind,
          bullet.bounces,
          Math.round((bullet.radius || C.BULLET_RADIUS) * 10) / 10,
          bullet.volleyId || 0
        ];
      }),
      pickups: world.pickups.map(function (item) {
        return [item.id, item.active ? 1 : 0];
      }),
      mysteries: world.mysteries.map(function (item) {
        return [
          item.id,
          Math.round(item.x),
          Math.round(item.y),
          item.active ? 1 : 0
        ];
      }),
      traps: world.traps.map(function (trap) {
        return [trap.id, trap.kind, trap.ownerId, Math.round(trap.x), Math.round(trap.y), trap.alive ? 1 : 0];
      }),
      homes: world.tanks.map(function (tank) {
        return [tank.id, tank.homeRoomId];
      }),
      fx: (world.booms || []).map(function (boom) {
        return [boom.tankId, Math.round(boom.x), Math.round(boom.y), boom.colorIndex, Math.round(boom.lifeMs)];
      })
    };
  }

  function publicTank(world, tank) {
    return {
      id: tank.id,
      name: tank.name,
      isPlayer: tank.isPlayer,
      isBot: tank.isBot,
      botLevel: tank.botLevel,
      colorName: tank.colorName,
      colorIndex: tank.colorIndex,
      color: P.tanks[tank.colorIndex].fill,
      homeRoomId: tank.homeRoomId,
      x: tank.x,
      y: tank.y,
      ammo: tank.ammo,
      hitsTaken: tank.hitsTaken,
      hitsLeft: TC.tank.hitsLeft(tank),
      knockouts: tank.knockouts,
      timesKnockedOut: tank.timesKnockedOut,
      alive: tank.alive,
      shielded: TC.tank.shielded(tank),
      shieldMs: tank.shieldMs,
      knockoutMs: tank.knockoutMs,
      areaId: tank.alive ? TC.map.areaAt(world.map, tank.x, tank.y) || tank.lastAreaId : tank.homeRoomId,
      visibleToPlayer: tank.visibleToPlayer,
      spriteVisible: !!(tank.sprite && tank.sprite.visible),
      textureKey: tank.sprite ? tank.sprite.texture.key : "",
      powerShield: !!tank.powerShield,
      speedMs: tank.speedMs,
      invisMs: tank.invisMs,
      specialMs: tank.specialMs,
      specialKind: tank.specialKind,
      stored: tank.stored,
      freezeMs: tank.freezeMs,
      stunMs: tank.stunMs,
      flashMs: tank.flashMs,
      volleys: volleysInFlight(world, tank.id),
      invisible: TC.tank.invisible(tank),
      reconnecting: !!(tank.reconnecting || tank.takeover),
      takeover: !!tank.takeover
    };
  }

  TC.sim = {
    shuffle: shuffle,
    tankById: tankById,
    createMatch: createMatch,
    fireFrom: fireFrom,
    volleysInFlight: volleysInFlight,
    usePower: usePower,
    step: step,
    setInput: setInput,
    compactSnapshot: compactSnapshot,
    publicTank: publicTank,
    clampAxis: clampAxis
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
