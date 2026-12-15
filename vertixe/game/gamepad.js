// VertiXe gamepad. Standard layout (W3C "standard" mapping), the same indices
// Chrome and Edge report for Xbox, PlayStation, Switch Pro, and generic pads.
// Button 0 is the bottom face button: Xbox A, PlayStation Cross, Switch B.
//
// Gameplay
//   Left stick X, deadzone 0.3, or D-pad left/right: move
//   A / Cross (button 0): jump. A tap is one jump. Holding hops again on each
//     landing. Jump buffer and coyote time are the keyboard path, unchanged.
//   X / Square (button 2): punch / melee. Also opens cabinets and the Floor 6
//     weapon rack (those are punches, not a separate interact or swap key).
//     Hold to charge the Gear Ratchet, release to swing.
//   B / Circle (button 1): fire. Held, same as E. Ammo, reload, and cooldown
//     stay in the existing gun code. Reload is automatic when a magazine
//     empties, so there is no reload button.
//   Start / Menu / Options / Plus (button 9): pause and resume
//   Y / Triangle (button 3): music on/off (same as N)
//   LB / L1 (button 4): mute sound effects (same as M)
//   RB / R1 (button 5): show or hide touch controls (same as T)
//
// Menus (title, Play panel, leaderboard, How to Play, pause, floor complete,
// victory): D-pad or left stick moves one highlight per press. The stick has
// to come back inside the deadzone before the next step. A presses the
// highlighted button. B goes back where a Back button exists. Select / View /
// Share / Minus (button 8) is the same back.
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

  var provider = null;
  var connected = false;
  var prevNavX = 0;
  var prevNavY = 0;
  var prevDown = {};
  var cue = null;
  var cueUntil = 0;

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

    var aDown = buttonDown(pad, A);
    var bDown = buttonDown(pad, B);
    var xDown = buttonDown(pad, X);
    var yDown = buttonDown(pad, Y);
    var lbDown = buttonDown(pad, LB);
    var rbDown = buttonDown(pad, RB);
    var startDown = buttonDown(pad, START);
    var selectDown = buttonDown(pad, SELECT);
    state.jumpDown = aDown;
    state.punchDown = xDown;
    state.fireDown = bDown;
    state.jumpEdge = edge("A", aDown);
    state.punchEdge = edge("X", xDown);
    state.confirm = state.jumpEdge;
    state.cancel = edge("B", bDown);
    state.music = edge("Y", yDown);
    state.mute = edge("LB", lbDown);
    state.touch = edge("RB", rbDown);
    state.start = edge("START", startDown);
    state.select = edge("SELECT", selectDown);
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

  VX.gamepad = {
    DEADZONE: DEADZONE,
    state: state,
    get connected() {
      return connected;
    },
    poll: poll,
    pushPlayTaps: pushPlayTaps,
    pushTitleTaps: pushTitleTaps,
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
