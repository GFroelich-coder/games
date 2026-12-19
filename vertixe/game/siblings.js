// Playable Square Siblings. One data table, derived unlocks, and perks.
// VertiXe is always open. Blockster, Edge, Quadra, and Titan Square unlock
// when Floors 1 through 4 are completed. Unlocks are never written to save.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};

  var HEART_HP = 20;
  var ROSTER = [
    {
      id: "vertixe",
      name: "VertiXe",
      color: 0xf4f6fb,
      css: "#f4f6fb",
      fist: 0xd5e2f2,
      unlockFloor: 0,
      perk: "Balanced all-rounder",
      hpBonus: 0,
      speedMul: 1,
      jumpMul: 1,
      fireMul: 1,
      ammoBonus: 0,
      punchMul: 1,
      stompMul: 1
    },
    {
      id: "blockster",
      name: "Blockster",
      color: 0xe23b3b,
      css: "#e23b3b",
      fist: 0xffd0c9,
      unlockFloor: 1,
      perk: "+1 max heart",
      hpBonus: HEART_HP,
      speedMul: 1,
      jumpMul: 1,
      fireMul: 1,
      ammoBonus: 0,
      punchMul: 1,
      stompMul: 1
    },
    {
      id: "edge",
      name: "Edge",
      color: 0xf5d90a,
      css: "#f5d90a",
      fist: 0xfff3a0,
      unlockFloor: 2,
      perk: "Faster run and a slightly higher jump",
      hpBonus: 0,
      speedMul: 1.22,
      jumpMul: 1.08,
      fireMul: 1,
      ammoBonus: 0,
      punchMul: 1,
      stompMul: 1
    },
    {
      id: "quadra",
      name: "Quadra",
      color: 0x3cba6a,
      css: "#3cba6a",
      fist: 0xc8f8dc,
      unlockFloor: 3,
      perk: "Faster fire rate and bonus ammo from pickups",
      hpBonus: 0,
      speedMul: 1,
      jumpMul: 1,
      fireMul: 0.72,
      ammoBonus: 4,
      punchMul: 1,
      stompMul: 1
    },
    {
      id: "titan",
      name: "Titan Square",
      color: 0x9b6bff,
      css: "#9b6bff",
      fist: 0xd7b3ff,
      unlockFloor: 4,
      perk: "Stronger punch and stomp damage",
      hpBonus: 0,
      speedMul: 1,
      jumpMul: 1,
      fireMul: 1,
      ammoBonus: 0,
      punchMul: 1.5,
      stompMul: 1.5
    }
  ];

  function byId(id) {
    var i;
    for (i = 0; i < ROSTER.length; i += 1) {
      if (ROSTER[i].id === id) {
        return ROSTER[i];
      }
    }
    return ROSTER[0];
  }

  function known(id) {
    var i;
    for (i = 0; i < ROSTER.length; i += 1) {
      if (ROSTER[i].id === id) {
        return true;
      }
    }
    return false;
  }

  function floorDone(floor) {
    if (!VX.progress) {
      return false;
    }
    var row = VX.progress.floor(floor);
    return !!(row && (row.completed || row.bestMs !== null));
  }

  function unlocked(id) {
    var spec = byId(id);
    if (!spec.unlockFloor) {
      return true;
    }
    return floorDone(spec.unlockFloor);
  }

  function unlockHint(id) {
    var spec = byId(id);
    if (!spec.unlockFloor || unlocked(id)) {
      return "";
    }
    return "Beat Floor " + spec.unlockFloor + " to unlock";
  }

  function activeId() {
    if (!VX.progress || !VX.progress.sibling) {
      return "vertixe";
    }
    var id = VX.progress.sibling();
    if (!known(id) || !unlocked(id)) {
      return "vertixe";
    }
    return id;
  }

  function active() {
    return byId(activeId());
  }

  function perk() {
    return active();
  }

  function nextId(dir) {
    var step = dir < 0 ? -1 : 1;
    var start = 0;
    var i;
    var id = activeId();
    for (i = 0; i < ROSTER.length; i += 1) {
      if (ROSTER[i].id === id) {
        start = i;
        break;
      }
    }
    for (i = 1; i <= ROSTER.length; i += 1) {
      var idx = (start + step * i + ROSTER.length * 4) % ROSTER.length;
      if (unlocked(ROSTER[idx].id)) {
        return ROSTER[idx].id;
      }
    }
    return "vertixe";
  }

  function cycle(dir) {
    var id = nextId(dir);
    if (VX.progress && VX.progress.setSibling) {
      VX.progress.setSibling(id);
    }
    return byId(id);
  }

  var FLOOR_RESCUE = {
    1: "blockster",
    2: "edge",
    3: "quadra",
    4: "titan"
  };

  function playingIds(activeIds) {
    if (activeIds && activeIds.length) {
      return activeIds.slice();
    }
    if (VX.coop && VX.coop.active && VX.coop.active() && VX.coop.session) {
      var sess = VX.coop.session();
      return [sess.p1, sess.p2];
    }
    return [activeId()];
  }

  function heroName() {
    var ids = playingIds();
    if (ids.length > 1) {
      return byId(ids[0]).name + " and " + byId(ids[1]).name;
    }
    return byId(ids[0]).name;
  }

  function formatHeroText(text) {
    if (text == null) {
      return text;
    }
    var name = heroName();
    if (name === "VertiXe") {
      return String(text);
    }
    return String(text).split("VertiXe").join(name);
  }

  function rescuedSiblingForFloor(floorId, activeIds) {
    var ids = playingIds(activeIds);
    var normal = FLOOR_RESCUE[floorId] || "";
    if (!normal) {
      return null;
    }
    if (ids.indexOf(normal) < 0) {
      return byId(normal);
    }
    if (ids.indexOf("vertixe") < 0) {
      return byId("vertixe");
    }
    var i;
    for (i = 0; i < ROSTER.length; i += 1) {
      if (ids.indexOf(ROSTER[i].id) < 0) {
        return ROSTER[i];
      }
    }
    return byId("vertixe");
  }

  function applySkin(player, fists) {
    var spec = active();
    var gold = spec.id === "vertixe" && VX.progress && VX.progress.goldOn && VX.progress.goldOn();
    var tint = gold ? 0xffd15a : spec.color;
    var fist = gold ? 0xffd15a : spec.fist;
    if (player && player.setTint) {
      if (spec.id === "vertixe" && !gold) {
        if (player.clearTint) {
          player.clearTint();
        }
      } else {
        player.setTint(tint);
      }
    }
    var list = fists || [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (!list[i] || !list[i].setFillStyle) {
        continue;
      }
      list[i].setFillStyle(fist, 1);
    }
    return spec;
  }

  VX.siblings = {
    HEART_HP: HEART_HP,
    roster: function () {
      return ROSTER.slice();
    },
    get: byId,
    known: known,
    unlocked: unlocked,
    unlockHint: unlockHint,
    activeId: activeId,
    active: active,
    perk: perk,
    nextId: nextId,
    cycle: cycle,
    applySkin: applySkin,
    hpBonus: function () {
      return active().hpBonus;
    },
    speedMul: function () {
      return active().speedMul;
    },
    jumpMul: function () {
      return active().jumpMul;
    },
    fireMul: function () {
      return active().fireMul;
    },
    ammoBonus: function () {
      return active().ammoBonus;
    },
    punchMul: function () {
      return active().punchMul;
    },
    stompMul: function () {
      return active().stompMul;
    },
    hudName: function () {
      return active().name;
    },
    playingIds: playingIds,
    heroName: heroName,
    formatHeroText: formatHeroText,
    rescuedSiblingForFloor: rescuedSiblingForFloor,
    floorRescueId: function (floorId) {
      return FLOOR_RESCUE[floorId] || "";
    }
  };
})();
