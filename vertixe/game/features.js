// One hook for the replay, juice, and variety modules.
// game.js calls prepare, boot, tick, and the event names below.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var bridge = null;
  var deaths = 0;

  function sceneOf(scene) {
    if (scene) {
      return scene;
    }
    return bridge && bridge.scene ? bridge.scene() : null;
  }

  VX.fx = {
    get bridge() {
      return bridge;
    },
    install: function (next) {
      bridge = next;
      VX.juice.install(next);
    },
    prepare: function () {
      if (!bridge) {
        return;
      }
      var solids = bridge.solids();
      VX.sideRooms.prepare(solids, bridge.floor());
      VX.coins.rememberSolids(solids);
    },
    reset: function () {
      deaths = 0;
      VX.coins.resetRun();
      VX.combo.reset();
      VX.juice.reset();
      if (VX.cosmetics && VX.cosmetics.beginRun && bridge) {
        VX.cosmetics.beginRun(bridge.floor());
      }
    },
    boot: function (scene) {
      if (!bridge) {
        return;
      }
      var solids = bridge.solids();
      VX.coins.rememberSolids(solids);
      VX.sideRooms.draw(scene, bridge.floor());
      VX.coins.spawn(scene, bridge.floor());
      VX.juice.boot(scene);
      VX.intercom.floorStart(scene);
      if (VX.cosmetics && VX.cosmetics.bootPlay) {
        VX.cosmetics.bootPlay(scene, bridge.floor());
      }
    },
    tick: function (scene, delta, time) {
      if (!bridge) {
        return;
      }
      VX.coins.tick(scene, bridge.player());
      if (VX.coop && VX.coop.partner) {
        VX.coins.tick(scene, VX.coop.partner());
      }
      VX.juice.tick(scene, delta, time);
      if (VX.cosmetics && VX.cosmetics.tickPlay) {
        VX.cosmetics.tickPlay(scene, time);
      }
    },
    hurt: function (amount) {
      VX.juice.onHurt(sceneOf(null), amount);
    },
    death: function (scene) {
      deaths += 1;
      VX.intercom.death(sceneOf(scene));
    },
    defeat: function (scene) {
      VX.combo.kill(sceneOf(scene));
      if (VX.cosmetics && VX.cosmetics.onEnemyDown) {
        VX.cosmetics.onEnemyDown(sceneOf(scene));
      }
    },
    checkpoint: function (scene, cp, announce) {
      var live = sceneOf(scene);
      if (cp) {
        VX.juice.confetti(live, cp.x, cp.platformTop || (VX.config && VX.config.GROUND_TOP));
      }
      if (announce && cp && cp.index % 2 === 1) {
        VX.intercom.checkpoint(live);
      }
    },
    slam: function (scene) {
      VX.juice.slam(sceneOf(scene));
    },
    bossHit: function (scene) {
      VX.juice.bossHit(sceneOf(scene));
    },
    deaths: function () {
      return deaths;
    },
    complete: function (scene) {
      if (!bridge) {
        return null;
      }
      var floor = bridge.floor();
      var ids = VX.coins.runIds();
      var earned = VX.medals.judge({
        floor: floor,
        elapsedMs: bridge.elapsed(),
        deaths: deaths,
        hen: bridge.secret() > 0,
        got: ids.length
      });
      var saved = VX.progress.commitRun({
        floor: floor,
        elapsedMs: bridge.elapsed(),
        hen: bridge.secret() > 0,
        coinIds: ids,
        medals: earned,
        score: bridge.score ? bridge.score() : 0
      });
      paintResults(sceneOf(scene), floor, earned, saved);
      if (VX.cosmetics && VX.cosmetics.onFloorClear) {
        VX.cosmetics.onFloorClear(sceneOf(scene), floor);
      }
      return { earned: earned, saved: saved };
    }
  };

  function paintResults(scene, floor, earned, saved) {
    if (!scene) {
      return;
    }
    var names = [
      ["time", "TIME"],
      ["nodeath", "NO FALLS"],
      ["hen", "HEN"],
      ["coins", "COINS"]
    ];
    var bits = [];
    var i;
    for (i = 0; i < names.length; i += 1) {
      bits.push((earned[names[i][0]] ? "\u25c6 " : "\u25c7 ") + names[i][1]);
    }
    var line = scene.add.text(948, 46, bits.join("\n"), {
      fontFamily: VX.config.FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#ffe08a",
      align: "right"
    });
    line.setOrigin(1, 0);
    line.setScrollFactor(0);
    line.setDepth(88);
    line.setName("results-medals");
    if (saved && saved.total >= 16) {
      var banner = scene.add.text(948, 128, "ALL 16 CUBE COINS!", {
        fontFamily: VX.config.FONT,
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffd15a",
        align: "right"
      });
      banner.setOrigin(1, 0);
      banner.setScrollFactor(0);
      banner.setDepth(88);
      banner.setName("results-all-coins");
    }
  }
})();
