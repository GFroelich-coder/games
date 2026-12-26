// VertiXe gamepad. Standard layout (W3C "standard" mapping), the same indices
// Chrome and Edge report for Xbox, PlayStation, Switch Pro, and generic pads.
// Button 0 is the bottom face button: Xbox A, PlayStation Cross, Switch B.
//
// Gameplay
//   Left stick X, deadzone 0.3, or D-pad left/right: move
//   B / Circle (button 1): jump. A tap is one jump. Holding hops again on each
//     landing. Jump buffer and coyote time are the keyboard path, unchanged.
//   A / Cross (button 0): punch / melee. Also opens cabinets and the Floor 6
//     weapon rack (those are punches, not a separate interact or swap key).
//     Hold to charge the Gear Ratchet, release to swing.
//   X / Square (button 2): fire. Held, same as E. Ammo, reload, and cooldown
//     stay in the existing gun code. Reload is automatic when a magazine
//     empties, so there is no reload button.
//   Start / Menu / Options / Plus (button 9): pause and resume
//   Y / Triangle (button 3): unbound
//   LB / L1 (button 4): mute sound effects (same as M)
//   RB / R1 (button 5): music on/off (same as N)
//
// Menus (title, Play panel, leaderboard, How to Play, pause, floor complete,
// victory): D-pad or left stick moves one highlight per press. The stick has
// to come back inside the deadzone before the next step. A presses the
// highlighted button. B goes back where a Back button exists. Select / View /
// Share / Minus (button 8) is the same back.
//
// A saved Map Controller layout in localStorage replaces those button indices.
// Pads that report mapping other than "standard" also accept common DirectInput
// and Switch-style fallbacks for fire, pause, and back until a custom map is saved.
//
// Name entry on the results screen stays on the keyboard. B or Select skips
// that prompt. D-pad and A can also reach Save and Skip.
// A pad with no buttons is ignored. Disconnect releases every held input.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var DEADZONE = 0.3;
  var A = 0;
  var B = 1;
  var X = 2;
  var Y = 3;
  var LB = 4;
  var RB = 5;
  var SELECT = 8;
  var START = 9;
  var UP = 12;
  var DOWN = 13;
  var LEFT = 14;
  var RIGHT = 15;
  var MAP_KEY = "vertixe-gamepad-map-v1";
  var MAP_FIELDS = ["jump", "punch", "fire", "pause", "back", "mute", "music"];
  var DEFAULT_MAP = {
    jump: B,
    punch: A,
    fire: X,
    pause: START,
    back: SELECT,
    mute: LB,
    music: RB
  };
  var WIZARD_STEPS = [
    { key: "jump", prompt: "Press JUMP" },
    { key: "punch", prompt: "Press PUNCH" },
    { key: "fire", prompt: "Press SHOOT" },
    { key: "pause", prompt: "Press PAUSE" },
    { key: "back", prompt: "Press BACK" },
    { key: "mute", prompt: "Press MUTE SFX" },
    { key: "music", prompt: "Press MUSIC" }
  ];

  var provider = null;
  var connected = false;
  var prevNavX = 0;
  var prevNavY = 0;
  var prevDown = {};
  var cue = null;
  var cueUntil = 0;
  var customMap = null;
  var wizard = null;

  var state = {
    left: false,
    right: false,
    jumpDown: false,
    jumpEdge: false,
    punchDown: false,
    punchEdge: false,
    fireDown: false,
    menuUp: false,
    menuDown: false,
    menuLeft: false,
    menuRight: false,
    confirm: false,
    cancel: false,
    start: false,
    select: false,
    music: false,
    mute: false,
    touch: false
  };

  function resetHeld() {
    state.left = false;
    state.right = false;
    state.jumpDown = false;
    state.punchDown = false;
    state.fireDown = false;
  }

  function resetEdges() {
    state.jumpEdge = false;
    state.punchEdge = false;
    state.menuUp = false;
    state.menuDown = false;
    state.menuLeft = false;
    state.menuRight = false;
    state.confirm = false;
    state.cancel = false;
    state.start = false;
    state.select = false;
    state.music = false;
    state.mute = false;
    state.touch = false;
  }

  function resetPrev() {
    prevNavX = 0;
    prevNavY = 0;
    prevDown = {};
  }

  function cloneMap(src) {
    var out = {};
    var i;
    for (i = 0; i < MAP_FIELDS.length; i += 1) {
      out[MAP_FIELDS[i]] = src[MAP_FIELDS[i]];
    }
    return out;
  }

  function validIndex(value) {
    return typeof value === "number" && isFinite(value) && value >= 0 && value <= 32 && Math.floor(value) === value;
  }

  function sanitizeMap(raw) {
    var next = cloneMap(DEFAULT_MAP);
    var i;
    var key;
    if (!raw || typeof raw !== "object") {
      return next;
    }
    for (i = 0; i < MAP_FIELDS.length; i += 1) {
      key = MAP_FIELDS[i];
      if (validIndex(raw[key])) {
        next[key] = raw[key];
      }
    }
    return next;
  }

  function readStoredMap() {
    try {
      if (typeof localStorage === "undefined") {
        return null;
      }
      var raw = localStorage.getItem(MAP_KEY);
      if (!raw) {
        return null;
      }
      return sanitizeMap(JSON.parse(raw));
    } catch (err) {
      return null;
    }
  }

  function writeStoredMap(map) {
    try {
      if (typeof localStorage === "undefined") {
        return;
      }
      if (!map) {
        localStorage.removeItem(MAP_KEY);
        return;
      }
      localStorage.setItem(MAP_KEY, JSON.stringify(sanitizeMap(map)));
    } catch (err) {
      // Private mode or blocked storage should not break play.
    }
  }

  function loadMap() {
    customMap = readStoredMap();
  }

  function getMap() {
    return cloneMap(customMap || DEFAULT_MAP);
  }

  function hasCustomMap() {
    return !!customMap;
  }

  function setMap(next) {
    customMap = sanitizeMap(next);
    writeStoredMap(customMap);
    return getMap();
  }

  function resetMap() {
    customMap = null;
    writeStoredMap(null);
    return getMap();
  }

  function listFrom(raw) {
    var out = [];
    if (!raw || typeof raw.length !== "number") {
      return out;
    }
    for (var i = 0; i < raw.length; i += 1) {
      if (raw[i]) {
        out.push(raw[i]);
      }
    }
    return out;
  }

  function readRaw() {
    if (provider) {
      try {
        return listFrom(provider());
      } catch (err) {
        return [];
      }
    }
    if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
      return [];
    }
    try {
      return listFrom(navigator.getGamepads());
    } catch (err) {
      return [];
    }
  }

  function usable(pad) {
    return !!(pad && pad.buttons && pad.buttons.length > 0);
  }

  function pickPad(pads) {
    for (var i = 0; i < pads.length; i += 1) {
      if (usable(pads[i])) {
        return pads[i];
      }
    }
    return null;
  }

  function buttonDown(pad, index) {
    var buttons = pad.buttons;
    if (!buttons || index < 0 || index >= buttons.length) {
      return false;
    }
    var button = buttons[index];
    if (!button) {
      return false;
    }
    if (button.pressed) {
      return true;
    }
    return typeof button.value === "number" && button.value > 0.5;
  }

  function fallbacksFor(action, pad) {
    if (customMap || !pad || pad.mapping === "standard") {
      return [];
    }
    if (action === "fire") {
      return [Y];
    }
    if (action === "pause") {
      return [7, 11];
    }
    if (action === "back") {
      return [6, 10];
    }
    return [];
  }

  function actionDown(pad, action) {
    if (!usable(pad) || MAP_FIELDS.indexOf(action) < 0) {
      return false;
    }
    var map = customMap || DEFAULT_MAP;
    if (buttonDown(pad, map[action])) {
      return true;
    }
    var extra = fallbacksFor(action, pad);
    var i;
    for (i = 0; i < extra.length; i += 1) {
      if (extra[i] !== map[action] && buttonDown(pad, extra[i])) {
        return true;
      }
    }
    return false;
  }

  function anyButtonDown(pad) {
    if (!usable(pad)) {
      return false;
    }
    var i;
    for (i = 0; i < pad.buttons.length; i += 1) {
      if (buttonDown(pad, i)) {
        return true;
      }
    }
    return false;
  }

  function firstPressedIndex(pad) {
    if (!usable(pad)) {
      return -1;
    }
    var i;
    for (i = 0; i < pad.buttons.length; i += 1) {
      if (buttonDown(pad, i)) {
        return i;
      }
    }
    return -1;
  }

  function axis(pad, index) {
    if (!pad.axes || index >= pad.axes.length) {
      return 0;
    }
    var value = pad.axes[index];
    if (typeof value !== "number" || !isFinite(value)) {
      return 0;
    }
    return value;
  }

  function edge(name, down) {
    var fresh = down && !prevDown[name];
    prevDown[name] = down;
    return fresh;
  }

  function attach(scene) {
    if (!scene || !scene.input || !scene.input.gamepad) {
      return;
    }
    var plugin = scene.input.gamepad;
    if (plugin.enabled) {
      return;
    }
    if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
      return;
    }
    if (!plugin.target) {
      return;
    }
    plugin.enabled = true;
    if (!plugin.onGamepadHandler && typeof plugin.startListeners === "function") {
      plugin.startListeners();
    }
  }

  function tickCue() {
    if (!cue) {
      return;
    }
    if (!cue.scene) {
      cue = null;
      return;
    }
    var left = cueUntil - Date.now();
    if (left <= 0) {
      cue.destroy();
      cue = null;
      return;
    }
    cue.setAlpha(left < 450 ? Math.max(0, left / 450) : 1);
  }

  function showCue(scene) {
    if (!scene || !scene.add) {
      return;
    }
    if (cue && cue.scene) {
      cue.destroy();
    }
    cue = null;
    var font = (VX.config && VX.config.FONT) || "Inter, sans-serif";
    var width = (scene.scale && scene.scale.width) || (VX.config && VX.config.VIEW_WIDTH) || 960;
    var text = scene.add.text(width / 2, 68, "Controller connected", {
      fontFamily: font,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 4
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(240);
    text.setName("controller-cue");
    cue = text;
    cueUntil = Date.now() + 1600;
  }

  function wizardSnapshot() {
    if (!wizard) {
      return null;
    }
    var step = WIZARD_STEPS[wizard.step] || null;
    return {
      active: !wizard.done,
      done: !!wizard.done,
      step: wizard.step,
      total: WIZARD_STEPS.length,
      prompt: wizard.done ? "Controller mapped" : (step ? step.prompt : ""),
      captured: wizard.captured,
      waiting: !!wizard.waitRelease,
      draft: cloneMap(wizard.draft)
    };
  }

  function finishWizard() {
    if (!wizard) {
      return getMap();
    }
    var saved = setMap(wizard.draft);
    wizard.done = true;
    wizard.active = false;
    return saved;
  }

  function startMapWizard() {
    wizard = {
      step: 0,
      waitRelease: true,
      captured: -1,
      showUntil: 0,
      done: false,
      draft: getMap()
    };
    return wizardSnapshot();
  }

  function skipMapStep() {
    if (!wizard || wizard.done) {
      return wizardSnapshot();
    }
    wizard.captured = -1;
    wizard.showUntil = 0;
    wizard.step += 1;
    wizard.waitRelease = true;
    if (wizard.step >= WIZARD_STEPS.length) {
      finishWizard();
    }
    return wizardSnapshot();
  }

  function cancelMapWizard() {
    wizard = null;
    return null;
  }

  function resetMapWizard() {
    resetMap();
    wizard = null;
    return getMap();
  }

  function pollMapWizard() {
    if (!wizard || wizard.done) {
      return wizardSnapshot();
    }
    var pad = pickPad(readRaw());
    var now = Date.now();
    if (wizard.showUntil && now < wizard.showUntil) {
      return wizardSnapshot();
    }
    if (wizard.showUntil && now >= wizard.showUntil) {
      wizard.showUntil = 0;
      wizard.captured = -1;
    }
    if (!pad) {
      wizard.waitRelease = true;
      return wizardSnapshot();
    }
    if (wizard.waitRelease) {
      if (!anyButtonDown(pad)) {
        wizard.waitRelease = false;
      }
      return wizardSnapshot();
    }
    var index = firstPressedIndex(pad);
    if (index < 0) {
      return wizardSnapshot();
    }
    var step = WIZARD_STEPS[wizard.step];
    if (step) {
      wizard.draft[step.key] = index;
    }
    wizard.captured = index;
    wizard.showUntil = now + 450;
    wizard.step += 1;
    wizard.waitRelease = true;
    if (wizard.step >= WIZARD_STEPS.length) {
      finishWizard();
    }
    return wizardSnapshot();
  }

  function poll(scene) {
    attach(scene);
    resetHeld();
    resetEdges();
    tickCue();
    var pad = pickPad(readRaw());
    if (!pad) {
      if (connected) {
        connected = false;
        resetPrev();
      }
      return state;
    }
    if (!connected) {
      connected = true;
      resetPrev();
      showCue(scene);
    }
    var ax = axis(pad, 0);
    var ay = axis(pad, 1);
    var dLeft = buttonDown(pad, LEFT);
    var dRight = buttonDown(pad, RIGHT);
    var dUp = buttonDown(pad, UP);
    var dDown = buttonDown(pad, DOWN);
    state.left = ax < -DEADZONE || dLeft;
    state.right = ax > DEADZONE || dRight;

    var navX = 0;
    var navY = 0;
    if (Math.abs(ax) >= DEADZONE || Math.abs(ay) >= DEADZONE) {
      if (Math.abs(ax) >= Math.abs(ay)) {
        navX = ax < 0 ? -1 : 1;
      } else {
        navY = ay < 0 ? -1 : 1;
      }
    }
    if (dLeft && !dRight) {
      navX = -1;
    } else if (dRight && !dLeft) {
      navX = 1;
    }
    if (dUp && !dDown) {
      navY = -1;
    } else if (dDown && !dUp) {
      navY = 1;
    }
    var freshX = navX !== 0 && prevNavX === 0;
    var freshY = navY !== 0 && prevNavY === 0;
    if (freshX && freshY) {
      if (Math.abs(ay) > Math.abs(ax)) {
        freshX = false;
      } else {
        freshY = false;
      }
    }
    if (freshX) {
      if (navX < 0) {
        state.menuLeft = true;
      } else {
        state.menuRight = true;
      }
    }
    if (freshY) {
      if (navY < 0) {
        state.menuUp = true;
      } else {
        state.menuDown = true;
      }
    }
    prevNavX = navX;
    prevNavY = navY;

    if (wizard && !wizard.done) {
      resetHeld();
      resetEdges();
      return state;
    }

    var jumpDown = actionDown(pad, "jump");
    var punchDown = actionDown(pad, "punch");
    var fireDown = actionDown(pad, "fire");
    var pauseDown = actionDown(pad, "pause");
    var backDown = actionDown(pad, "back");
    var muteDown = actionDown(pad, "mute");
    var musicDown = actionDown(pad, "music");
    state.jumpDown = jumpDown;
    state.punchDown = punchDown;
    state.fireDown = fireDown;
    state.jumpEdge = edge("jump", jumpDown);
    state.punchEdge = edge("punch", punchDown);
    state.confirm = state.punchEdge;
    state.cancel = state.jumpEdge;
    state.music = edge("music", musicDown);
    state.mute = edge("mute", muteDown);
    state.touch = false;
    state.start = edge("pause", pauseDown);
    state.select = edge("back", backDown);
    return state;
  }

  function pushPlayTaps(queue, flags) {
    if (!queue) {
      return;
    }
    var paused = !!(flags && flags.paused);
    var ended = !!(flags && flags.ended);
    var naming = !!(flags && flags.naming);
    var boardOpen = !!(flags && flags.boardOpen);
    if (!naming) {
      if (state.music) {
        queue.push("music");
      }
      if (state.mute) {
        queue.push("mute");
      }
      if (state.touch) {
        queue.push("touch");
      }
    }
    if (state.start && !ended) {
      queue.push("pause");
    }
    var menu = (paused && !ended) || ended;
    if (!menu) {
      return;
    }
    var dir = 0;
    if (state.menuUp || state.menuLeft) {
      dir -= 1;
    }
    if (state.menuDown || state.menuRight) {
      dir += 1;
    }
    if (dir < 0) {
      queue.push("up");
    } else if (dir > 0) {
      queue.push("down");
    }
    if (paused && !ended && state.confirm) {
      queue.push("enter");
    }
    if (ended) {
      if (state.confirm) {
        queue.push("enter");
      }
      if (boardOpen && (state.cancel || state.select)) {
        queue.push("back");
      } else if (naming && (state.cancel || state.select)) {
        queue.push("skip");
      }
    }
  }

  function pushTitleTaps(queue, mode) {
    if (!queue) {
      return;
    }
    if (wizard && !wizard.done) {
      return;
    }
    var horizontal = mode === "menu";
    if (horizontal) {
      var dir = 0;
      if (state.menuLeft || state.menuUp) {
        dir -= 1;
      }
      if (state.menuRight || state.menuDown) {
        dir += 1;
      }
      if (dir < 0) {
        queue.push("left");
      } else if (dir > 0) {
        queue.push("right");
      }
    } else if (state.menuUp) {
      queue.push("up");
    } else if (state.menuDown) {
      queue.push("down");
    } else if (state.menuLeft) {
      queue.push("left");
    } else if (state.menuRight) {
      queue.push("right");
    }
    if (state.confirm) {
      queue.push("go");
    }
    if (state.cancel || state.select) {
      queue.push("back");
    }
  }

  loadMap();

  VX.gamepad = {
    DEADZONE: DEADZONE,
    MAP_KEY: MAP_KEY,
    DEFAULT_MAP: cloneMap(DEFAULT_MAP),
    state: state,
    get connected() {
      return connected;
    },
    poll: poll,
    pushPlayTaps: pushPlayTaps,
    pushTitleTaps: pushTitleTaps,
    getMap: getMap,
    setMap: setMap,
    resetMap: resetMap,
    reloadMap: function () {
      loadMap();
      return getMap();
    },
    hasCustomMap: hasCustomMap,
    actionDown: actionDown,
    startMapWizard: startMapWizard,
    skipMapStep: skipMapStep,
    cancelMapWizard: cancelMapWizard,
    resetMapWizard: resetMapWizard,
    pollMapWizard: pollMapWizard,
    mapWizard: wizardSnapshot,
    // Tests pass a function that returns the same list navigator.getGamepads would.
    setProvider: function (next) {
      provider = typeof next === "function" ? next : null;
      if (!provider) {
        connected = false;
        resetHeld();
        resetEdges();
        resetPrev();
      }
    }
  };
})();
