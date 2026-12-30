// Tank Cubes Step 1: offline timed match, player vs Easy bots.
(function () {
  "use strict";

  if (typeof Phaser === "undefined") {
    var miss = document.createElement("p");
    miss.className = "miss";
    miss.textContent = "The game library did not load. Check the connection and reload.";
    document.body.appendChild(miss);
    return;
  }

  var TC = window.TankCubes;
  if (
    !TC ||
    !TC.config ||
    !TC.palette ||
    !TC.textures ||
    !TC.map ||
    !TC.tank ||
    !TC.bullets ||
    !TC.pickups ||
    !TC.mystery ||
    !TC.powerups ||
    !TC.specials ||
    !TC.bots ||
    !TC.input ||
    !TC.hud ||
    !TC.modes ||
    !TC.audio ||
    !TC.fullscreen ||
    !TC.vision ||
    typeof TC.installTestHook !== "function"
  ) {
    var missing = document.createElement("p");
    missing.className = "miss";
    missing.textContent = "The game files did not load. Reload the page.";
    document.body.appendChild(missing);
    return;
  }

  var C = TC.config;
  var sceneRef = null;
  var world = null;
  var playing = false;
  var ended = false;
  var lastSetup = { bots: 3, minutes: 3, levels: ["easy", "easy", "easy"], mode: C.MODE_TIMED };
  var botsFrozen = false;

  function pulseSpawn(tankId) {
    var i;
    if (!world || !world.spawns) {
      return;
    }
    for (i = 0; i < world.spawns.length; i += 1) {
      if (world.spawns[i].tankId === tankId) {
        world.spawns[i].pulseMs = 420;
      }
    }
  }

  function tickSpawns(dtMs) {
    var i;
    if (!world || !world.spawns) {
      return;
    }
    for (i = 0; i < world.spawns.length; i += 1) {
      var marker = world.spawns[i];
      if (marker.pulseMs > 0) {
        marker.pulseMs = Math.max(0, marker.pulseMs - dtMs);
        marker.sprite.setScale(1 + 0.18 * (marker.pulseMs / 420));
      } else {
        marker.sprite.setScale(1);
      }
    }
  }

  function tankById(id) {
    var i;
    for (i = 0; i < world.tanks.length; i += 1) {
      if (world.tanks[i].id === id) {
        return world.tanks[i];
      }
    }
    return null;
  }

  function playerTank() {
    return world && world.tanks[0];
  }

  function clearWorld() {
    if (!world) {
      return;
    }
    var i;
    if (world.map && world.map.sprites) {
      for (i = 0; i < world.map.sprites.length; i += 1) {
        world.map.sprites[i].destroy();
      }
    }
    for (i = 0; i < world.tanks.length; i += 1) {
      world.tanks[i].sprite.destroy();
      world.tanks[i].shieldSprite.destroy();
    }
    for (i = 0; i < world.bullets.length; i += 1) {
      TC.bullets.destroy(world.bullets[i]);
    }
    for (i = 0; i < world.pickups.length; i += 1) {
      world.pickups[i].sprite.destroy();
    }
    if (world.mysteries) {
      for (i = 0; i < world.mysteries.length; i += 1) {
        world.mysteries[i].sprite.destroy();
      }
    }
    if (world.traps) {
      for (i = 0; i < world.traps.length; i += 1) {
        TC.powerups.destroyTrap(world.traps[i]);
      }
    }
    if (world.spawns) {
      for (i = 0; i < world.spawns.length; i += 1) {
        world.spawns[i].sprite.destroy();
      }
    }
    world = null;
  }

  function shuffle(list) {
    var arr = list.slice();
    var i;
    for (i = arr.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function startGame(setup) {
    lastSetup = setup || lastSetup;
    var botCount = Math.max(C.MIN_BOTS, Math.min(C.MAX_BOTS, Number(lastSetup.bots) || 3));
    var minutes = Number(lastSetup.minutes) || C.DEFAULT_MINUTES;
    var levels = lastSetup.levels || [];
    ended = false;
    playing = true;
    botsFrozen = false;
    if (sceneRef && sceneRef.scene) {
      sceneRef.scene.resume();
    }
    TC.hud.showSetup(false);
    TC.hud.showEnd(false);
    TC.hud.showHud(true);

    clearWorld();
    var scene = sceneRef;
    var map = TC.map.build();
    TC.map.draw(scene, map);
    scene.cameras.main.setBounds(0, 0, map.widthPx, map.heightPx);
    scene.cameras.main.setBackgroundColor(0x07090e);

    var homes = shuffle(map.homeRooms);
    var tanks = [];
    var total = botCount + 1;
    var i;
    for (i = 0; i < total; i += 1) {
      var home = homes[i];
      var center = TC.map.roomCenter(home);
      tanks.push(
        TC.tank.create(scene, {
          id: i,
          name: i === 0 ? "You" : "Bot " + i,
          isPlayer: i === 0,
          isBot: i !== 0,
          botLevel: i === 0 ? null : levels[i - 1] || "easy",
          colorIndex: i,
          homeRoomId: home.id,
          x: center.x,
          y: center.y
        })
      );
    }

    var spawns = [];
    for (i = 0; i < tanks.length; i += 1) {
      var spawnRoom = TC.map.roomById(map, tanks[i].homeRoomId);
      var spawnAt = TC.map.roomCenter(spawnRoom);
      var marker = scene.add.image(spawnAt.x, spawnAt.y, TC.textures.spawnKey(tanks[i].colorIndex));
      marker.setDepth(2);
      spawns.push({
        tankId: tanks[i].id,
        colorIndex: tanks[i].colorIndex,
        color: TC.palette.tanks[tanks[i].colorIndex].fill,
        x: spawnAt.x,
        y: spawnAt.y,
        pulseMs: 0,
        sprite: marker
      });
    }

    world = {
      map: map,
      tanks: tanks,
      bullets: [],
      pickups: TC.pickups.placeForMap(scene, map),
      mysteries: TC.mystery.placeForMatch(scene, map, tanks),
      traps: [],
      spawns: spawns,
      mode: TC.modes.createTimed(minutes),
      playerAreaId: tanks[0].homeRoomId
    };

    TC.vision.fitCamera(scene, tanks[0], map);
    TC.vision.apply(scene, map, tanks[0], tanks, world.bullets, world.pickups);
    TC.hud.updateHud(tanks[0], tanks, world.mode);
    return snapshot();
  }

  function fireFrom(tank) {
    if (!world || !playing || ended) {
      return null;
    }
    var shots = TC.specials.fire(sceneRef, tank);
    var i;
    for (i = 0; i < shots.length; i += 1) {
      world.bullets.push(shots[i]);
    }
    if (shots.length && tank.isPlayer) {
      TC.audio.fire();
    }
    return shots[0] || null;
  }

  function usePower(tank) {
    if (!world || !playing || ended || !tank) {
      return null;
    }
    return TC.powerups.useStored(sceneRef, tank, world.traps);
  }

  function resolveHits() {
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
        var result = TC.tank.applyHit(tank);
        if (result && bullet.kind === "freeze" && tank.alive) {
          tank.freezeMs = C.FREEZE_MS;
        }
        TC.bullets.destroy(bullet);
        world.bullets.splice(b, 1);
        if (result === "blocked") {
          TC.audio.hit();
        } else if (result === "hit") {
          TC.audio.hit();
        } else if (result === "knockout") {
          var attacker = tankById(bullet.ownerId);
          if (attacker && attacker.id !== tank.id) {
            attacker.knockouts += 1;
          }
          TC.audio.knockout();
        }
        break;
      }
    }
  }

  function step(dt) {
    if (!world || !playing || ended) {
      return;
    }
    var dtMs = dt * 1000;
    var i;
    var player = playerTank();
    var input = TC.input.read();
    TC.tank.drive(player, world.map, input.moveX, input.moveY, dt);
    if (input.fire) {
      fireFrom(player);
    }
    if (input.usePower) {
      usePower(player);
    }

    for (i = 1; i < world.tanks.length; i += 1) {
      var bot = world.tanks[i];
      if (!bot.alive || botsFrozen) {
        continue;
      }
      var decision = TC.bots.think(bot, world, dtMs);
      TC.tank.drive(bot, world.map, decision.moveX, decision.moveY, dt);
      if (decision.fire) {
        fireFrom(bot);
      }
      if (decision.usePower) {
        usePower(bot);
      }
    }

    for (i = 0; i < world.bullets.length; i += 1) {
      TC.specials.steer(world.bullets[i], world.tanks, dt);
      if (TC.bullets.step(world.bullets[i], world.map, dt)) {
        TC.audio.bounce();
      }
    }
    resolveHits();

    for (i = 0; i < world.tanks.length; i += 1) {
      var tank = world.tanks[i];
      var revived = TC.tank.tickTimers(tank, world.map, dtMs);
      TC.powerups.tickTank(tank, dtMs);
      if (revived) {
        TC.audio.respawn();
        pulseSpawn(tank.id);
      }
      var p;
      for (p = 0; p < world.pickups.length; p += 1) {
        var gained = TC.pickups.tryGrab(world.pickups[p], tank);
        if (gained) {
          TC.hud.showPickupPop(sceneRef, world.pickups[p].x, world.pickups[p].y, gained);
          if (tank.isPlayer) {
            TC.audio.pickup();
          }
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
        var applied = TC.powerups.applyPrize(grabber, prize);
        if (grabber.isPlayer) {
          TC.hud.showPrizePop(applied);
          TC.audio.pickup();
        }
      }
      TC.mystery.tick(world.mysteries[i], world.map, world.tanks, dtMs);
      world.mysteries[i].sprite.setVisible(!!world.mysteries[i].active);
    }
    var trapHits = TC.powerups.tickTraps(world.traps, world.tanks, dtMs);
    for (i = 0; i < trapHits.length; i += 1) {
      var trapResult = TC.tank.applyHit(trapHits[i].tank);
      if (trapResult === "hit" || trapResult === "knockout" || trapResult === "blocked") {
        TC.audio.hit();
      }
      if (trapResult === "knockout") {
        var trapOwner = tankById(trapHits[i].trap.ownerId);
        if (trapOwner && trapOwner.id !== trapHits[i].tank.id) {
          trapOwner.knockouts += 1;
        }
      }
    }
    TC.powerups.syncTraps(world.traps, player);
    tickSpawns(dtMs);

    TC.modes.tick(world.mode, dtMs);
    world.playerAreaId = TC.vision.apply(
      sceneRef,
      world.map,
      player,
      world.tanks,
      world.bullets,
      world.pickups
    );
    TC.hud.updateHud(player, world.tanks, world.mode);

    if (world.mode.ended) {
      finishMatch();
    }
  }

  function finishMatch() {
    if (ended) {
      return;
    }
    ended = true;
    playing = false;
    TC.audio.timeUp();
    TC.hud.renderEnd(world.tanks);
  }

  function snapshot() {
    if (!world) {
      return {
        playing: false,
        ended: ended,
        tanks: [],
        hits: {},
        ammo: {},
        knockouts: {},
        timer: 0,
        mode: lastSetup.mode
      };
    }
    var tanks = world.tanks.map(function (tank) {
      return {
        id: tank.id,
        name: tank.name,
        isPlayer: tank.isPlayer,
        isBot: tank.isBot,
        botLevel: tank.botLevel,
        colorName: tank.colorName,
        colorIndex: tank.colorIndex,
        color: TC.palette.tanks[tank.colorIndex].fill,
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
        invisible: TC.tank.invisible(tank)
      };
    });
    var hits = {};
    var ammo = {};
    var knockouts = {};
    var i;
    for (i = 0; i < tanks.length; i += 1) {
      hits[tanks[i].id] = tanks[i].hitsLeft;
      ammo[tanks[i].id] = tanks[i].ammo;
      knockouts[tanks[i].id] = tanks[i].knockouts;
    }
    return {
      playing: playing,
      ended: ended,
      tanks: tanks,
      hits: hits,
      ammo: ammo,
      knockouts: knockouts,
      timer: world.mode.remainingMs,
      mode: world.mode.id,
      minutes: world.mode.minutes,
      playerAreaId: world.playerAreaId,
      pickups: world.pickups.map(function (item) {
        return {
          id: item.id,
          x: item.x,
          y: item.y,
          active: item.active,
          visible: !!(item.sprite && item.sprite.visible)
        };
      }),
      bullets: world.bullets.map(function (bullet) {
        return {
          ownerId: bullet.ownerId,
          x: bullet.x,
          y: bullet.y,
          vx: bullet.vx,
          vy: bullet.vy,
          bounces: bullet.bounces,
          alive: bullet.alive,
          kind: bullet.kind,
          radius: bullet.radius,
          seekMs: bullet.seekMs,
          speed: Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy)
        };
      }),
      mysteries: world.mysteries.map(function (item) {
        return {
          id: item.id,
          x: item.x,
          y: item.y,
          active: item.active,
          respawnMs: item.respawnMs
        };
      }),
      spawns: (world.spawns || []).map(function (marker) {
        return {
          tankId: marker.tankId,
          colorIndex: marker.colorIndex,
          color: marker.color,
          x: marker.x,
          y: marker.y,
          visible: !!(marker.sprite && marker.sprite.visible)
        };
      }),
      traps: world.traps.map(function (trap) {
        return {
          id: trap.id,
          kind: trap.kind,
          ownerId: trap.ownerId,
          x: trap.x,
          y: trap.y,
          lifeMs: trap.lifeMs,
          alive: trap.alive
        };
      }),
      prizePop: TC.hud.prizePopState(),
      camera: cameraState(),
      endVisible: !document.getElementById("end-screen").hidden,
      winner: document.getElementById("winner-banner").textContent
    };
  }

  function simulate(seconds) {
    if (sceneRef && sceneRef.scene) {
      sceneRef.scene.pause();
    }
    var steps = Math.max(0, Math.round(Number(seconds) * C.STEP_HZ));
    var i;
    for (i = 0; i < steps; i += 1) {
      step(1 / C.STEP_HZ);
    }
    return snapshot();
  }

  function simulateBullets(seconds) {
    if (sceneRef && sceneRef.scene) {
      sceneRef.scene.pause();
    }
    if (!world) {
      return snapshot();
    }
    var steps = Math.max(0, Math.round(Number(seconds) * C.STEP_HZ));
    var i;
    var b;
    for (i = 0; i < steps; i += 1) {
      for (b = world.bullets.length - 1; b >= 0; b -= 1) {
        TC.specials.steer(world.bullets[b], world.tanks, 1 / C.STEP_HZ);
        TC.bullets.step(world.bullets[b], world.map, 1 / C.STEP_HZ);
        if (!world.bullets[b].alive) {
          TC.bullets.destroy(world.bullets[b]);
          world.bullets.splice(b, 1);
        }
      }
    }
    return snapshot();
  }

  function visibility() {
    var snap = snapshot();
    var player = snap.tanks[0];
    return {
      playerAreaId: snap.playerAreaId,
      tanks: snap.tanks.map(function (tank) {
        return {
          id: tank.id,
          areaId: tank.areaId,
          sameArea: tank.areaId === snap.playerAreaId,
          visibleToPlayer: tank.visibleToPlayer,
          spriteVisible: tank.spriteVisible
        };
      }),
      player: player
    };
  }

  function buildTestApi() {
    return {
      startGame: startGame,
      simulate: simulate,
      simulateBullets: simulateBullets,
      snapshot: snapshot,
      setTimer: function (ms) {
        if (world) {
          world.mode.remainingMs = Math.max(0, Number(ms) || 0);
        }
        return world ? world.mode.remainingMs : 0;
      },
      setAmmo: function (tankId, ammo) {
        var tank = tankById(tankId);
        if (tank) {
          tank.ammo = Math.max(0, Math.min(C.MAX_AMMO, Number(ammo) || 0));
        }
        return tank ? tank.ammo : 0;
      },
      placeTank: function (tankId, x, y) {
        var tank = tankById(tankId);
        if (tank) {
          tank.x = x;
          tank.y = y;
          tank.alive = true;
        }
        if (world) {
          TC.vision.apply(sceneRef, world.map, playerTank(), world.tanks, world.bullets, world.pickups);
        }
        return snapshot();
      },
      fireTank: function (tankId) {
        var tank = tankById(tankId);
        return tank ? fireFrom(tank) : null;
      },
      grabPickup: function (tankId, pickupId) {
        var tank = tankById(tankId);
        var i;
        if (!tank || !world) {
          return 0;
        }
        var chosen = null;
        for (i = 0; i < world.pickups.length; i += 1) {
          if (pickupId && world.pickups[i].id !== pickupId) {
            continue;
          }
          if (world.pickups[i].active) {
            chosen = world.pickups[i];
            break;
          }
          if (!chosen) {
            chosen = world.pickups[i];
          }
        }
        if (!chosen) {
          for (i = 0; i < world.pickups.length; i += 1) {
            if (world.pickups[i].active) {
              chosen = world.pickups[i];
              break;
            }
          }
        }
        if (chosen) {
          chosen.active = true;
          chosen.respawnMs = 0;
          tank.x = chosen.x;
          tank.y = chosen.y;
          var gained = TC.pickups.tryGrab(chosen, tank);
          if (gained) {
            TC.hud.showPickupPop(sceneRef, chosen.x, chosen.y, gained);
          }
          return gained;
        }
        return 0;
      },
      forceHit: function (attackerId, victimId) {
        var attacker = tankById(attackerId);
        var victim = tankById(victimId);
        if (!victim) {
          return null;
        }
        victim.shieldMs = 0;
        var result = TC.tank.applyHit(victim);
        if (result === "knockout" && attacker) {
          attacker.knockouts += 1;
        }
        return result;
      },
      visibility: visibility,
      layout: layoutSnapshot,
      relayout: function () {
        return TC.fullscreen.relayout();
      },
      showTouch: function (on) {
        TC.input.showTouch(!!on);
        return !!on;
      },
      howTo: function () {
        return TC.hud.howToState();
      },
      dismissHowTo: function (hideAgain) {
        return TC.hud.dismissHowTo(hideAgain);
      },
      openHowTo: function () {
        TC.hud.showHowTo(true);
        return TC.hud.howToState();
      },
      pickupPop: function () {
        return TC.hud.pickupPopState();
      },
      tuning: function () {
        return {
          tankSpeed: C.TANK_SPEED,
          roomInteriorPx: C.ROOM_INTERIOR_PX,
          roomCrossSec: C.ROOM_CROSS_SEC,
          crossSec: C.ROOM_INTERIOR_PX / C.TANK_SPEED
        };
      },
      freezeBots: function (on) {
        botsFrozen = !!on;
        return botsFrozen;
      },
      aimTank: function (tankId, angle) {
        var tank = tankById(tankId);
        if (tank) {
          tank.angle = Number(angle) || 0;
          tank.fireMs = 0;
        }
        return tank ? tank.angle : 0;
      },
      camera: cameraState,
      hudBoxes: hudBoxes,
      forcePrize: function (tankId, prize, specialKind) {
        var tank = tankById(tankId);
        if (!tank) {
          return null;
        }
        return TC.powerups.applyPrize(tank, prize, specialKind);
      },
      usePower: function (tankId) {
        return usePower(tankById(tankId));
      },
      grabMystery: function (tankId) {
        var tank = tankById(tankId);
        var i;
        if (!tank || !world) {
          return null;
        }
        for (i = 0; i < world.mysteries.length; i += 1) {
          if (!world.mysteries[i].active) {
            continue;
          }
          tank.x = world.mysteries[i].x;
          tank.y = world.mysteries[i].y;
          var prize = TC.mystery.tryGrab(world.mysteries[i], tank);
          if (prize) {
            var applied = TC.powerups.applyPrize(tank, prize);
            if (tank.isPlayer) {
              TC.hud.showPrizePop(applied);
            }
            return applied;
          }
        }
        return null;
      },
      botView: function (tankId) {
        var tank = tankById(tankId);
        return tank ? TC.bots.fairView(tank, world) : null;
      },
      clearBullets: function () {
        var i;
        if (!world) {
          return 0;
        }
        for (i = 0; i < world.bullets.length; i += 1) {
          TC.bullets.destroy(world.bullets[i]);
        }
        world.bullets = [];
        return 0;
      },
      fireProbe: function (x, y, vx, vy, kind) {
        var player = playerTank();
        var spec;
        var sprite;
        if (!world || !player) {
          return null;
        }
        spec = TC.specials.stats(kind || "regular");
        sprite = sceneRef.add.image(x, y, TC.textures.bulletKey(player.colorIndex));
        sprite.setDepth(9);
        sprite.setScale(spec.size);
        world.bullets.push({
          ownerId: player.id,
          colorIndex: player.colorIndex,
          x: x,
          y: y,
          vx: vx * spec.speed,
          vy: vy * spec.speed,
          alive: true,
          bounces: 0,
          bounced: false,
          sprite: sprite,
          kind: kind || "regular",
          radius: C.BULLET_RADIUS * spec.size,
          canBounce: spec.bounce !== false,
          seekMs: 0
        });
        return snapshot();
      },
      wallFace: function (kind) {
        var player = playerTank();
        var room = player && world ? TC.map.roomById(world.map, player.homeRoomId) : null;
        var y;
        var x;
        if (!room) {
          return null;
        }
        if (kind === "vertical") {
          for (y = room.ty + 3; y < room.ty + room.th - 3; y += 1) {
            for (x = room.tx + 1; x < room.tx + room.tw - 1; x += 1) {
              if (world.map.grid[y][x] !== TC.map.FLOOR) {
                continue;
              }
              if (
                world.map.grid[y][x + 1] === TC.map.WALL &&
                world.map.grid[y - 1][x + 1] === TC.map.WALL &&
                world.map.grid[y + 1][x + 1] === TC.map.WALL
              ) {
                return { x: (x + 1) * C.TILE, y: (y + 0.5) * C.TILE, dir: 1 };
              }
              if (
                world.map.grid[y][x - 1] === TC.map.WALL &&
                world.map.grid[y - 1][x - 1] === TC.map.WALL &&
                world.map.grid[y + 1][x - 1] === TC.map.WALL
              ) {
                return { x: x * C.TILE, y: (y + 0.5) * C.TILE, dir: -1 };
              }
            }
          }
        } else {
          for (x = room.tx + 3; x < room.tx + room.tw - 3; x += 1) {
            for (y = room.ty + 1; y < room.ty + room.th - 1; y += 1) {
              if (world.map.grid[y][x] !== TC.map.FLOOR) {
                continue;
              }
              if (
                world.map.grid[y + 1][x] === TC.map.WALL &&
                world.map.grid[y + 1][x - 1] === TC.map.WALL &&
                world.map.grid[y + 1][x + 1] === TC.map.WALL
              ) {
                return { x: (x + 0.5) * C.TILE, y: (y + 1) * C.TILE, dir: 1 };
              }
              if (
                world.map.grid[y - 1][x] === TC.map.WALL &&
                world.map.grid[y - 1][x - 1] === TC.map.WALL &&
                world.map.grid[y - 1][x + 1] === TC.map.WALL
              ) {
                return { x: (x + 0.5) * C.TILE, y: y * C.TILE, dir: -1 };
              }
            }
          }
        }
        return null;
      },
      wallShot: function (kind) {
        var player = playerTank();
        var room = player && world ? TC.map.roomById(world.map, player.homeRoomId) : null;
        var y;
        var x;
        if (!room) {
          return null;
        }
        if (kind === "vertical") {
          for (y = room.ty + 2; y < room.ty + room.th - 2; y += 1) {
            for (x = room.tx + room.tw - 2; x > room.tx + 1; x -= 1) {
              if (
                world.map.grid[y][x] === TC.map.FLOOR &&
                world.map.grid[y][x + 1] !== TC.map.FLOOR &&
                world.map.grid[y - 1][x + 1] !== TC.map.FLOOR &&
                world.map.grid[y + 1][x + 1] !== TC.map.FLOOR &&
                world.map.grid[y - 1][x] === TC.map.FLOOR &&
                world.map.grid[y + 1][x] === TC.map.FLOOR
              ) {
                return { x: (x - 0.4) * C.TILE, y: (y + 0.15) * C.TILE, angle: Math.PI / 4 };
              }
            }
          }
        } else {
          for (x = room.tx + 2; x < room.tx + room.tw - 2; x += 1) {
            for (y = room.ty + room.th - 2; y > room.ty + 1; y -= 1) {
              if (
                world.map.grid[y][x] === TC.map.FLOOR &&
                world.map.grid[y + 1][x] !== TC.map.FLOOR &&
                world.map.grid[y + 1][x - 1] !== TC.map.FLOOR &&
                world.map.grid[y + 1][x + 1] !== TC.map.FLOOR &&
                world.map.grid[y][x - 1] === TC.map.FLOOR &&
                world.map.grid[y][x + 1] === TC.map.FLOOR
              ) {
                return { x: (x + 0.15) * C.TILE, y: (y - 0.4) * C.TILE, angle: Math.PI / 4 };
              }
            }
          }
        }
        return null;
      },
      blockShot: function (kind) {
        var cover = null;
        var player = playerTank();
        var room = player && world ? TC.map.roomById(world.map, player.homeRoomId) : null;
        if (!room) {
          return null;
        }
        cover = { tx: room.tx + 2, ty: room.ty + 2 };
        if (kind === "vertical") {
          return {
            x: (cover.tx - 0.7) * C.TILE,
            y: (cover.ty + 0.5) * C.TILE - 18,
            angle: Math.PI / 4
          };
        }
        return {
          x: (cover.tx + 0.5) * C.TILE - 18,
          y: (cover.ty - 0.7) * C.TILE,
          angle: Math.PI / 4
        };
      },
      coverPoint: function () {
        var player = playerTank();
        var room = player && world ? TC.map.roomById(world.map, player.homeRoomId) : null;
        if (!room) {
          return null;
        }
        return {
          x: (room.tx + 2 + 0.5) * C.TILE,
          y: (room.ty + 2 + 0.5) * C.TILE
        };
      },
      faceTank: function (angle) {
        var tank = playerTank();
        if (!tank) {
          return null;
        }
        tank.angle = angle;
        tank.fireMs = 0;
        tank.moving = true;
        tank.treadMs = 80;
        TC.tank.syncSprites(tank);
        return {
          x: tank.x,
          y: tank.y,
          angle: tank.angle,
          rotation: tank.sprite.rotation,
          textureKey: tank.sprite.texture.key
        };
      },
      texturesReady: function () {
        var keys = [];
        var i;
        for (i = 0; i < TC.palette.tanks.length; i += 1) {
          keys.push(TC.textures.tankKey(i, false));
          keys.push(TC.textures.tankKey(i, true));
        }
        return keys.map(function (key) {
          return { key: key, exists: !!(sceneRef && sceneRef.textures.exists(key)) };
        });
      }
    };
  }

  function boxOf(id) {
    var el = document.getElementById(id);
    if (!el) {
      return null;
    }
    var rect = el.getBoundingClientRect();
    return {
      id: id,
      hidden: !!el.hidden,
      display: window.getComputedStyle(el).display,
      width: rect.width,
      height: rect.height,
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom
    };
  }

  function cameraState() {
    if (!sceneRef) {
      return null;
    }
    var cam = sceneRef.cameras.main;
    var base = TC.vision.baseZoomForView(sceneRef.scale.width, sceneRef.scale.height);
    return {
      zoom: cam.zoom,
      baseZoom: base,
      expectedZoom: base * C.CAMERA_ZOOM_SCALE,
      bounds: cam.getBounds ? cam.getBounds() : null,
      width: sceneRef.scale.width,
      height: sceneRef.scale.height
    };
  }

  function hudBoxes() {
    return {
      texts: [boxOf("hud-hits"), boxOf("hud-ammo"), boxOf("hud-timer"), boxOf("hud-kos")],
      buttons: [boxOf("fullscreen-play"), boxOf("sfx-toggle"), boxOf("music-toggle"), boxOf("fire-btn"), boxOf("power-btn")]
    };
  }

  function layoutSnapshot() {
    return {
      fullscreenSupported: TC.fullscreen.supported(),
      fullscreenActive: TC.fullscreen.isActive(),
      viewport: TC.fullscreen.viewportSize(),
      inner: { width: window.innerWidth, height: window.innerHeight },
      shell: boxOf("shell"),
      setupButton: boxOf("fullscreen-setup"),
      playButton: boxOf("fullscreen-play"),
      hud: boxOf("hud"),
      stick: boxOf("stick"),
      fire: boxOf("fire-btn"),
      hudHits: boxOf("hud-hits"),
      hudAmmo: boxOf("hud-ammo"),
      hudTimer: boxOf("hud-timer"),
      hudKos: boxOf("hud-kos"),
      sfx: boxOf("sfx-toggle"),
      music: boxOf("music-toggle"),
      canvas: (function () {
        var canvas = document.querySelector("#game canvas");
        if (!canvas) {
          return null;
        }
        var rect = canvas.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      })()
    };
  }

  function preload() {
    TC.textures.makeAll(this);
  }

  function create() {
    sceneRef = this;
    this.cameras.main.setBackgroundColor(0x07090e);
    TC.input.install(document);
    var coarse = false;
    try {
      coarse = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    } catch (err) {
      coarse = "ontouchstart" in window;
    }
    TC.input.showTouch(coarse || window.innerWidth < 900);
    TC.fullscreen.install(this.sys.game);
    TC.hud.bindSetup(function (setup) {
      startGame(setup);
    });
    TC.hud.showSetup(true);
    TC.hud.showHud(false);
    TC.hud.showEnd(false);
    TC.installTestHook(buildTestApi());
    this.scale.on("resize", function () {
      if (world && playerTank()) {
        TC.vision.fitCamera(sceneRef, playerTank(), world.map);
      }
    });
  }

  function update(time, delta) {
    if (!playing || ended) {
      return;
    }
    var dt = Math.min(0.05, (delta || 16) / 1000);
    step(dt);
  }

  var config = {
    type: Phaser.AUTO,
    parent: "game",
    width: Math.max(1, (document.getElementById("shell") || document.body).clientWidth || window.innerWidth),
    height: Math.max(1, (document.getElementById("shell") || document.body).clientHeight || window.innerHeight),
    backgroundColor: "#07090e",
    banner: false,
    audio: { noAudio: true },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      fullscreenTarget: document.getElementById("shell")
    },
    scene: {
      key: "Play",
      preload: preload,
      create: create,
      update: update
    }
  };

  window.TankCubes.game = new Phaser.Game(config);
  TC.fullscreen.install(window.TankCubes.game);
})();
