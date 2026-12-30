// Lobby names: short, letters/numbers/spaces, simple blocked-word filter.
(function (root) {
  "use strict";

  var TC = (root.TankCubes = root.TankCubes || {});
  var MAX = (TC.config && TC.config.NAME_MAX) || 12;
  var BLOCKED = [
    "fuck",
    "shit",
    "asshole",
    "bitch",
    "bastard",
    "dick",
    "cock",
    "pussy",
    "cunt",
    "slut",
    "whore",
    "nigger",
    "nigga",
    "faggot",
    "retard",
    "rape",
    "nazi"
  ];

  function clean(raw) {
    var text = String(raw || "")
      .replace(/[^A-Za-z0-9 ]+/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX);
    return text;
  }

  function blocked(name) {
    var compact = String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    var i;
    for (i = 0; i < BLOCKED.length; i += 1) {
      if (compact.indexOf(BLOCKED[i]) >= 0) {
        return true;
      }
    }
    return false;
  }

  function validate(raw) {
    var name = clean(raw);
    if (!name) {
      return { ok: false, name: "", error: "Type a short name with letters or numbers." };
    }
    if (blocked(name)) {
      return { ok: false, name: name, error: "Please pick a kinder name." };
    }
    return { ok: true, name: name, error: "" };
  }

  function colorTankName(colorName) {
    return String(colorName || "Tank") + " Tank";
  }

  TC.names = {
    clean: clean,
    blocked: blocked,
    validate: validate,
    colorTankName: colorTankName
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
