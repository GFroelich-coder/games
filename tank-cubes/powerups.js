// Instant prizes, stored mines/decoys, and trap hits.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.palette || !TC.tank) {
    throw new Error("Load config, palette, and tank before powerups.js.");
  }

  var C = TC.config;
  var P = TC.palette;
  var SPECIALS = ["big", "tiny", "spread", "freeze", "seek"];
  var INFO = {
    shield: { name: "Shield", icon: "icon-shield", line: "Blocks the next hit." },
    speed: { name: "Speed Boost", icon: "icon-speed", line: "Move faster for 8 seconds." },
    invis: { name: "Invisibility", icon: "icon-invis", line: "Hide for 8 seconds." },
    repair: { name: "Repair", icon: "icon-repair", line: "Restore 1 hit, up to 3." },
    special: { name: "Special Ammo", icon: "icon-special", line: "Unlimited special shots for 10 seconds." },
    mine: { name: "Mine", icon: "icon-mine", line: "Store it, then drop it behind you." },
    decoy: { name: "Decoy", icon: "icon-decoy", line: "A fake ? cube that bumps opponents." }
  };

  function giveShield(tank) {
    tank.powerShield = true;
  }

  function applyPrize(tank, prize, forceSpecial) {
    var applied = prize;
    if (prize === "repair") {
      if (tank.hitsTaken <= 0) {
        giveShield(tank);
        applied = "shield";
      } else {
        tank.hitsTaken = Math.max(0, tank.hitsTaken - 1);
      }
    } else if (prize === "shield") {
      giveShield(tank);
    } else if (prize === "speed") {
      tank.speedMs = C.SPEED_BOOST_MS;
    } else if (prize === "invis") {
      tank.invisMs = C.INVIS_MS;
    } else if (prize === "special") {
      tank.specialMs = C.SPECIAL_AMMO_MS;
      tank.specialKind = forceSpecial || SPECIALS[Math.floor(Math.random() * SPECIALS.length)];
    } else if (prize === "mine" || prize === "decoy") {
      if (tank.stored) {
        return applyPrize(tank, INSTANT_FALLBACK(), forceSpecial);
      }
      tank.stored = prize;
    }
    return applied;
  }

  function INSTANT_FALLBACK() {
    return TC.mystery.INSTANT[Math.floor(Math.random() * TC.mystery.INSTANT.length)];
  }

  function tickTank(tank, dtMs) {
    if (tank.speedMs > 0) {
      tank.speedMs = Math.max(0, tank.speedMs - dtMs);
    }
    if (tank.invisMs > 0) {
      tank.invisMs = Math.max(0, tank.invisMs - dtMs);
    }
    if (tank.specialMs > 0) {
      tank.specialMs = Math.max(0, tank.specialMs - dtMs);
      if (tank.specialMs <= 0) {
        tank.specialKind = null;
      }
    }
    if (tank.freezeMs > 0) {
      tank.freezeMs = Math.max(0, tank.freezeMs - dtMs);
    }
  }

  function dropBehind(tank) {
    return {
      x: tank.x - Math.cos(tank.angle) * 26,
      y: tank.y - Math.sin(tank.angle) * 26
    };
  }

  function useStored(scene, tank, traps) {
    if (!tank.alive || !tank.stored) {
      return null;
    }
    var kind = tank.stored;
    tank.stored = null;
    var pos = dropBehind(tank);
    var key = kind === "decoy" ? "pickup-mystery" : "trap-mine";
    var sprite = null;
    var marker = null;
    if (scene) {
      sprite = scene.add.image(pos.x, pos.y, key);
      sprite.setDepth(5);
      marker = scene.add.image(pos.x, pos.y - 14, "owner-pip");
      marker.setDepth(7);
      marker.setTint(P.tanks[tank.colorIndex].fill);
    }
    var trap = {
      id: kind + "-" + traps.length + "-" + Date.now(),
      kind: kind,
      ownerId: tank.ownerId || tank.id,
      x: pos.x,
      y: pos.y,
      lifeMs: C.TRAP_LIFE_MS,
      alive: true,
      sprite: sprite,
      marker: marker
    };
    trap.ownerId = tank.id;
    traps.push(trap);
    return trap;
  }

  function tickTraps(traps, tanks, dtMs) {
    var hits = [];
    var i;
    var t;
    for (i = traps.length - 1; i >= 0; i -= 1) {
      var trap = traps[i];
      if (!trap.alive) {
        destroyTrap(trap);
        traps.splice(i, 1);
        continue;
      }
      trap.lifeMs -= dtMs;
      if (trap.lifeMs <= 0) {
        trap.alive = false;
        destroyTrap(trap);
        traps.splice(i, 1);
        continue;
      }
      for (t = 0; t < tanks.length; t += 1) {
        var tank = tanks[t];
        if (!tank.alive || tank.id === trap.ownerId) {
          continue;
        }
        var dx = tank.x - trap.x;
        var dy = tank.y - trap.y;
        var r = C.TANK_RADIUS + C.TRAP_RADIUS;
        if (dx * dx + dy * dy <= r * r) {
          hits.push({ trap: trap, tank: tank });
          trap.alive = false;
          break;
        }
      }
    }
    return hits;
  }

  function destroyTrap(trap) {
    if (trap.sprite) {
      trap.sprite.destroy();
      trap.sprite = null;
    }
    if (trap.marker) {
      trap.marker.destroy();
      trap.marker = null;
    }
  }

  function syncTraps(traps, player) {
    var i;
    for (i = 0; i < traps.length; i += 1) {
      var trap = traps[i];
      if (!trap.sprite) {
        continue;
      }
      trap.sprite.setPosition(trap.x, trap.y);
      if (trap.kind === "mine") {
        trap.sprite.setAlpha(0.18);
      } else {
        trap.sprite.setAlpha(1);
      }
      var ownerView = player && trap.ownerId === player.id;
      if (trap.marker) {
        trap.marker.setVisible(!!ownerView && trap.alive);
        trap.marker.setPosition(trap.x, trap.y - 14);
      }
      trap.sprite.setVisible(!!trap.alive);
    }
  }

  TC.powerups = {
    INFO: INFO,
    SPECIALS: SPECIALS,
    applyPrize: applyPrize,
    tickTank: tickTank,
    useStored: useStored,
    tickTraps: tickTraps,
    destroyTrap: destroyTrap,
    syncTraps: syncTraps
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
