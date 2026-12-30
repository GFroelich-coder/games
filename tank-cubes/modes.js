// Timed mode is live. First-to, teams, and last-tank-standing stay as seams.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config) {
    throw new Error("Load config.js before modes.js.");
  }

  var C = TC.config;

  function createTimed(minutes, allowTestMinute) {
    var mins = C.TIME_CHOICES_MIN.indexOf(minutes) >= 0 ? minutes : C.DEFAULT_MINUTES;
    if (allowTestMinute && Number(minutes) === 1) {
      mins = 1;
    }
    return {
      id: C.MODE_TIMED,
      minutes: mins,
      durationMs: mins * 60 * 1000,
      remainingMs: mins * 60 * 1000,
      ended: false
    };
  }

  function tick(mode, dtMs) {
    if (!mode || mode.ended) {
      return mode;
    }
    mode.remainingMs = Math.max(0, mode.remainingMs - dtMs);
    if (mode.remainingMs <= 0) {
      mode.ended = true;
    }
    return mode;
  }

  function standings(tanks) {
    return tanks
      .slice()
      .sort(function (a, b) {
        if (b.knockouts !== a.knockouts) {
          return b.knockouts - a.knockouts;
        }
        return a.timesKnockedOut - b.timesKnockedOut;
      })
      .map(function (tank) {
        return {
          id: tank.id,
          name: tank.name,
          colorName: tank.colorName,
          knockouts: tank.knockouts,
          timesKnockedOut: tank.timesKnockedOut
        };
      });
  }

  function winnerBanner(tanks, localTank) {
    var rows = standings(tanks);
    if (!rows.length) {
      return "Time!";
    }
    var top = rows[0].knockouts;
    var leaders = rows.filter(function (row) {
      return row.knockouts === top;
    });
    if (leaders.length > 1) {
      return "It's a tie!";
    }
    var winner = null;
    var i;
    for (i = 0; i < tanks.length; i += 1) {
      if (tanks[i].id === leaders[0].id) {
        winner = tanks[i];
        break;
      }
    }
    if (localTank && winner && winner.id === localTank.id) {
      return "You win!";
    }
    var color = (winner && winner.colorName) || leaders[0].colorName || "Tank";
    if (/ tank$/i.test(color)) {
      return color + " wins!";
    }
    return color + " Tank wins!";
  }

  TC.modes = {
    createTimed: createTimed,
    tick: tick,
    standings: standings,
    winnerBanner: winnerBanner
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
