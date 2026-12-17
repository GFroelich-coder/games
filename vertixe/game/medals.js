// Four medals on each floor. Targets live in one table.
// A time medal means the finished run took no longer than the target.
// Times are elapsed, not the countdown. The 10:00 clock can hit 0:00
// and play still continues, so Floor 6's target can pass 10 minutes.
//
// Fair clear for a kid who knows the floor, not a speedrun:
// Floor 1 is about 15 screens of lobby platforms: 6:30.
// Floor 2's door sits near 17040px, the longest factory run: 8:00.
// Floor 3's door sits near 16200px with panels to watch: 8:00.
// Floor 4's door is near 8880px: 5:30.
// Floor 5's door is near 7600px: 6:00.
// Floor 6 is five drills plus the roof boss, about 19 screens: 14:00.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};

  var TARGET_MS = {
    1: 6 * 60 * 1000 + 30 * 1000,
    2: 8 * 60 * 1000,
    3: 8 * 60 * 1000,
    4: 5 * 60 * 1000 + 30 * 1000,
    5: 6 * 60 * 1000,
    6: 14 * 60 * 1000
  };

  var COIN_TOTAL = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1 };

  function target(floor) {
    return TARGET_MS[floor] || 0;
  }

  function coinTotal(floor) {
    return COIN_TOTAL[floor] || 0;
  }

  function judge(info) {
    var floor = info.floor;
    var limit = target(floor);
    var need = info.total != null ? info.total : coinTotal(floor);
    return {
      time: limit > 0 && typeof info.elapsedMs === "number" && info.elapsedMs <= limit,
      nodeath: info.deaths === 0,
      hen: !!info.hen,
      coins: need > 0 && info.got === need
    };
  }

  function clock(ms) {
    if (ms == null || !isFinite(ms)) {
      return "--:--";
    }
    var total = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    var ss = s < 10 ? "0" + s : String(s);
    return m + ":" + ss;
  }

  function marks(row) {
    var medals = row && row.medals ? row.medals : {};
    var order = ["time", "nodeath", "hen", "coins"];
    var out = "";
    var i;
    for (i = 0; i < order.length; i += 1) {
      out += medals[order[i]] ? "\u25c6" : "\u25c7";
    }
    return out;
  }

  function blurb(floor) {
    var row = VX.progress ? VX.progress.floor(floor) : null;
    var coins = row && row.coins ? row.coins.length : 0;
    return marks(row) + "  " + clock(row && row.bestMs) + "  " + coins + "/" + coinTotal(floor);
  }

  VX.medals = {
    TARGET_MS: TARGET_MS,
    COIN_TOTAL: COIN_TOTAL,
    target: target,
    coinTotal: coinTotal,
    judge: judge,
    clock: clock,
    marks: marks,
    blurb: blurb
  };
})();
