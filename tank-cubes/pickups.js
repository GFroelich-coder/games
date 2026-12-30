// Ammo pickups are retired. Matches keep an empty pickup list so older
// snapshot and vision code can still walk world.pickups safely.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.map) {
    throw new Error("Load config.js and map.js before pickups.js.");
  }

  function placeForMap() {
    return [];
  }

  function overlaps() {
    return false;
  }

  function tryGrab() {
    return 0;
  }

  function tick() {}

  TC.pickups = {
    placeForMap: placeForMap,
    tryGrab: tryGrab,
    overlaps: overlaps,
    tick: tick
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
