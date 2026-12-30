// Headless checks open the game with ?test=1. Players do not need this hook.
(function () {
  "use strict";

  var TC = (window.TankCubes = window.TankCubes || {});

  TC.installTestHook = function (api) {
    var enabled = false;
    try {
      enabled = new URLSearchParams(window.location.search).get("test") === "1";
    } catch (err) {
      enabled = false;
    }
    if (!enabled) {
      return;
    }

    window.TankCubesTest = {
      start: function (opts) {
        return api.startGame(opts || { bots: 3, minutes: 3, levels: ["easy", "easy", "easy"] });
      },
      simulate: function (seconds) {
        return api.simulate(seconds);
      },
      simulateBullets: function (seconds) {
        return api.simulateBullets(seconds);
      },
      state: function () {
        return api.snapshot();
      },
      setTimer: function (ms) {
        return api.setTimer(ms);
      },
      setAmmo: function (tankId, ammo) {
        return api.setAmmo(tankId, ammo);
      },
      placeTank: function (tankId, x, y) {
        return api.placeTank(tankId, x, y);
      },
      fireTank: function (tankId) {
        return api.fireTank(tankId);
      },
      grabPickup: function (tankId, pickupId) {
        return api.grabPickup(tankId, pickupId);
      },
      forceHit: function (attackerId, victimId) {
        return api.forceHit(attackerId, victimId);
      },
      visibility: function () {
        return api.visibility();
      },
      layout: function () {
        return api.layout();
      },
      relayout: function () {
        return api.relayout();
      },
      showTouch: function (on) {
        return api.showTouch(on);
      },
      howTo: function () {
        return api.howTo();
      },
      dismissHowTo: function (hideAgain) {
        return api.dismissHowTo(hideAgain);
      },
      openHowTo: function () {
        return api.openHowTo();
      },
      pickupPop: function () {
        return api.pickupPop();
      },
      tuning: function () {
        return api.tuning();
      },
      freezeBots: function (on) {
        return api.freezeBots(on);
      },
      aimTank: function (tankId, angle) {
        return api.aimTank(tankId, angle);
      },
      camera: function () {
        return api.camera();
      },
      hudBoxes: function () {
        return api.hudBoxes();
      },
      forcePrize: function (tankId, prize, specialKind) {
        return api.forcePrize(tankId, prize, specialKind);
      },
      usePower: function (tankId) {
        return api.usePower(tankId);
      },
      grabMystery: function (tankId) {
        return api.grabMystery(tankId);
      },
      botView: function (tankId) {
        return api.botView(tankId);
      },
      texturesReady: function () {
        return api.texturesReady();
      },
      clearBullets: function () {
        return api.clearBullets();
      },
      coverPoint: function () {
        return api.coverPoint();
      },
      wallShot: function (kind) {
        return api.wallShot(kind);
      },
      wallFace: function (kind) {
        return api.wallFace(kind);
      },
      fireProbe: function (x, y, vx, vy, kind) {
        return api.fireProbe(x, y, vx, vy, kind);
      },
      blockShot: function (kind) {
        return api.blockShot(kind);
      },
      faceTank: function (angle) {
        return api.faceTank(angle);
      }
    };
  };
})();
