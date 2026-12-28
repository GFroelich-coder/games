// Persistent replay progress. One versioned localStorage key.
// Cube Coins, medals, best times, and Hen-Fish are written when a floor
// is completed. Picking a coin up mid-run does not save it. Quitting
// or dying keeps the pickup for that attempt only. A private window
// that blocks storage still plays: the same data stays in memory.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var KEY = "vertixe-progress-v1";
  var memory = {};
  var useMemory = false;
  var state = null;

  function blankFloor() {
    return {
      bestMs: null,
      bestScore: 0,
      completed: false,
      medals: { time: false, nodeath: false, hen: false, coins: false },
      hen: false,
      coins: []
    };
  }

  function blank() {
    var floors = {};
    var f;
    for (f = 1; f <= 6; f += 1) {
      floors[String(f)] = blankFloor();
    }
    return {
      version: 1,
      shake: true,
      gold: false,
      sibling: "vertixe",
      cosmeticsUnlocked: [],
      hatP1: "none",
      hatP2: "none",
      floors: floors
    };
  }

  var COSMETIC_IDS = {
    none: true,
    tophat: true,
    "henfish-ears": true,
    "boing-boing": true,
    aliens: true,
    "sunny-day": true,
    "party-polkadots": true,
    "party-lightning": true,
    "party-half": true,
    "beep-boop": true,
    santa: true,
    "let-there-be-light": true,
    bulbz: true,
    "disco-hair": true,
    "disco-ball": true,
    "dropped-it": true,
    hot: true,
    "cock-a-doodle-doo": true,
    "one-hair": true,
    "cool-hair": true,
    "gordan-bloxxy": true,
    "stix-brows": true,
    "poorly-drawn": true,
    ouch: true
  };

  function copyCosmetics(src) {
    var seen = {};
    var out = [];
    var list = src && src.cosmeticsUnlocked ? src.cosmeticsUnlocked : [];
    var i;
    if (!list || typeof list.length !== "number") {
      return out;
    }
    for (i = 0; i < list.length; i += 1) {
      var id = list[i];
      if (typeof id === "string" && COSMETIC_IDS[id] && id !== "none" && !seen[id]) {
        seen[id] = true;
        out.push(id);
      }
    }
    return out;
  }

  function hatAllowed(id, unlocked) {
    if (!id || id === "none") {
      return "none";
    }
    if (!COSMETIC_IDS[id]) {
      return "none";
    }
    var i;
    for (i = 0; i < unlocked.length; i += 1) {
      if (unlocked[i] === id) {
        return id;
      }
    }
    return "none";
  }

  function copyFloor(src) {
    var row = blankFloor();
    if (!src) {
      return row;
    }
    if (typeof src.bestMs === "number" && src.bestMs >= 0 && isFinite(src.bestMs)) {
      row.bestMs = Math.round(src.bestMs);
    }
    if (typeof src.bestScore === "number" && src.bestScore >= 0 && isFinite(src.bestScore)) {
      row.bestScore = Math.round(src.bestScore);
    }
    row.completed = !!src.completed || row.bestMs !== null;
    var keys = ["time", "nodeath", "hen", "coins"];
    var i;
    for (i = 0; i < keys.length; i += 1) {
      row.medals[keys[i]] = !!(src.medals && src.medals[keys[i]]);
    }
    row.hen = !!src.hen;
    var seen = {};
    var list = src.coins || [];
    for (i = 0; i < list.length; i += 1) {
      if (typeof list[i] === "string" && list[i] && !seen[list[i]]) {
        seen[list[i]] = true;
        row.coins.push(list[i]);
      }
    }
    return row;
  }

  function siblingAllowed(id, data) {
    if (!id || typeof id !== "string") {
      return false;
    }
    if (VX.siblings && VX.siblings.known && !VX.siblings.known(id)) {
      return false;
    }
    if (id === "vertixe") {
      return true;
    }
    var need = id === "blockster" ? 1 : id === "edge" ? 2 : id === "quadra" ? 3 : id === "titan" ? 4 : 0;
    if (!need) {
      return false;
    }
    var row = data.floors[String(need)];
    return !!(row && (row.completed || row.bestMs !== null));
  }

  function normalize(raw) {
    var data = blank();
    if (!raw || typeof raw !== "object") {
      return data;
    }
    data.shake = raw.shake !== false;
    data.gold = !!raw.gold;
    var f;
    for (f = 1; f <= 6; f += 1) {
      var src = raw.floors && raw.floors[String(f)];
      data.floors[String(f)] = copyFloor(src);
    }
    if (!goldUnlocked(data)) {
      data.gold = false;
    }
    data.sibling = siblingAllowed(raw.sibling, data) ? raw.sibling : "vertixe";
    data.cosmeticsUnlocked = copyCosmetics(raw);
    data.hatP1 = hatAllowed(raw.hatP1, data.cosmeticsUnlocked);
    data.hatP2 = hatAllowed(raw.hatP2, data.cosmeticsUnlocked);
    return data;
  }

  function goldUnlocked(data) {
    return uniqueCoins(data).length >= 16;
  }

  function uniqueCoins(data) {
    var seen = {};
    var out = [];
    var f;
    for (f = 1; f <= 6; f += 1) {
      var list = data.floors[String(f)].coins;
      var i;
      for (i = 0; i < list.length; i += 1) {
        if (!seen[list[i]]) {
          seen[list[i]] = true;
          out.push(list[i]);
        }
      }
    }
    return out;
  }

  function readRaw() {
    try {
      if (useMemory) {
        return memory[KEY] || null;
      }
      return window.localStorage.getItem(KEY);
    } catch (err) {
      useMemory = true;
      return memory[KEY] || null;
    }
  }

  function persist() {
    var json = JSON.stringify(state);
    try {
      if (!useMemory) {
        window.localStorage.setItem(KEY, json);
        return true;
      }
    } catch (err) {
      useMemory = true;
    }
    memory[KEY] = json;
    return false;
  }

  function load() {
    var raw = readRaw();
    if (!raw) {
      state = blank();
      return state;
    }
    try {
      state = normalize(JSON.parse(raw));
    } catch (err) {
      state = blank();
    }
    return state;
  }

  function ensure() {
    if (!state) {
      load();
    }
    return state;
  }

  function floor(id) {
    var data = ensure();
    var row = data.floors[String(id)];
    return row || blankFloor();
  }

  function snapshot() {
    return JSON.parse(JSON.stringify(ensure()));
  }

  function commitRun(info) {
    var data = ensure();
    var id = String(info.floor);
    var row = data.floors[id] || blankFloor();
    var earned = info.medals || {};
    var keys = ["time", "nodeath", "hen", "coins"];
    var i;
    for (i = 0; i < keys.length; i += 1) {
      if (earned[keys[i]]) {
        row.medals[keys[i]] = true;
      }
    }
    if (info.hen) {
      row.hen = true;
    }
    row.completed = true;
    if (typeof info.elapsedMs === "number" && info.elapsedMs >= 0 && (row.bestMs == null || info.elapsedMs < row.bestMs)) {
      row.bestMs = Math.round(info.elapsedMs);
    }
    if (row.bestMs == null) {
      row.bestMs = 0;
    }
    if (typeof info.score === "number" && info.score >= 0 && isFinite(info.score)) {
      row.bestScore = Math.max(row.bestScore || 0, Math.round(info.score));
    }
    var seen = {};
    for (i = 0; i < row.coins.length; i += 1) {
      seen[row.coins[i]] = true;
    }
    var got = info.coinIds || [];
    for (i = 0; i < got.length; i += 1) {
      if (typeof got[i] === "string" && got[i] && !seen[got[i]]) {
        seen[got[i]] = true;
        row.coins.push(got[i]);
      }
    }
    data.floors[id] = row;
    if (!goldUnlocked(data)) {
      data.gold = false;
    }
    persist();
    return {
      floor: row,
      total: uniqueCoins(data).length,
      gold: goldUnlocked(data),
      justGold: goldUnlocked(data) && uniqueCoins(data).length >= 16
    };
  }

  VX.progress = {
    KEY: KEY,
    load: load,
    reload: load,
    snapshot: snapshot,
    floor: floor,
    commitRun: commitRun,
    coinTotal: function () {
      return uniqueCoins(ensure()).length;
    },
    coinIds: function () {
      return uniqueCoins(ensure()).slice();
    },
    goldUnlocked: function () {
      return goldUnlocked(ensure());
    },
    goldOn: function () {
      var data = ensure();
      return !!(data.gold && goldUnlocked(data));
    },
    setGold: function (on) {
      var data = ensure();
      data.gold = !!on && goldUnlocked(data);
      persist();
      return data.gold;
    },
    toggleGold: function () {
      var data = ensure();
      if (!goldUnlocked(data)) {
        data.gold = false;
        persist();
        return false;
      }
      data.gold = !data.gold;
      persist();
      return data.gold;
    },
    sibling: function () {
      var data = ensure();
      if (!siblingAllowed(data.sibling, data)) {
        data.sibling = "vertixe";
      }
      return data.sibling || "vertixe";
    },
    setSibling: function (id) {
      var data = ensure();
      data.sibling = siblingAllowed(id, data) ? id : "vertixe";
      persist();
      return data.sibling;
    },
    cosmeticsUnlocked: function () {
      return (ensure().cosmeticsUnlocked || []).slice();
    },
    unlockCosmetic: function (id) {
      var data = ensure();
      if (!id || id === "none" || !COSMETIC_IDS[id]) {
        return false;
      }
      var list = data.cosmeticsUnlocked || [];
      var i;
      for (i = 0; i < list.length; i += 1) {
        if (list[i] === id) {
          return false;
        }
      }
      list.push(id);
      data.cosmeticsUnlocked = list;
      persist();
      return true;
    },
    hatP1: function () {
      var data = ensure();
      data.hatP1 = hatAllowed(data.hatP1, data.cosmeticsUnlocked || []);
      return data.hatP1;
    },
    hatP2: function () {
      var data = ensure();
      data.hatP2 = hatAllowed(data.hatP2, data.cosmeticsUnlocked || []);
      return data.hatP2;
    },
    setHat: function (who, id) {
      var data = ensure();
      var next = hatAllowed(id, data.cosmeticsUnlocked || []);
      if (who === 2 || who === "p2") {
        data.hatP2 = next;
      } else {
        data.hatP1 = next;
      }
      persist();
      return next;
    },
    totalScore: function () {
      var data = ensure();
      var sum = 0;
      var f;
      for (f = 1; f <= 6; f += 1) {
        sum += data.floors[String(f)].bestScore || 0;
      }
      return sum;
    },
    shakeOn: function () {
      return ensure().shake !== false;
    },
    setShake: function (on) {
      ensure().shake = !!on;
      persist();
      return ensure().shake;
    },
    // Tests. forceMemory skips localStorage. debugReset clears the save.
    forceMemory: function (on) {
      useMemory = !!on;
      if (useMemory) {
        memory[KEY] = JSON.stringify(ensure());
      } else {
        load();
      }
      return useMemory;
    },
    debugReset: function () {
      state = blank();
      try {
        if (!useMemory) {
          window.localStorage.removeItem(KEY);
        }
      } catch (err) {
        useMemory = true;
      }
      delete memory[KEY];
      if (useMemory) {
        memory[KEY] = JSON.stringify(state);
      }
      return snapshot();
    },
    applySkin: function (player, fists) {
      if (VX.siblings && VX.siblings.applySkin) {
        return VX.siblings.applySkin(player, fists);
      }
      var on = VX.progress.goldOn();
      var tint = 0xffd15a;
      if (player && player.setTint) {
        if (on) {
          player.setTint(tint);
        } else if (player.clearTint) {
          player.clearTint();
        }
      }
      var list = fists || [];
      var i;
      for (i = 0; i < list.length; i += 1) {
        if (!list[i] || !list[i].setFillStyle) {
          continue;
        }
        list[i].setFillStyle(on ? tint : 0xd5e2f2, 1);
      }
    }
  };

  load();
})();
