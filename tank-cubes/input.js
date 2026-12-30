// Keyboard (WASD / arrows, Space) and a floating on-screen joystick + fire button.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC) {
    throw new Error("Load config.js before input.js.");
  }

  var keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    usePower: false
  };
  var stick = { x: 0, y: 0, active: false };
  var fireHeld = false;
  var powerPressed = false;
  var bound = false;
  var DEADZONE = 0.15;

  function setKey(code, down) {
    if (code === "KeyW" || code === "ArrowUp") {
      keys.up = down;
    } else if (code === "KeyS" || code === "ArrowDown") {
      keys.down = down;
    } else if (code === "KeyA" || code === "ArrowLeft") {
      keys.left = down;
    } else if (code === "KeyD" || code === "ArrowRight") {
      keys.right = down;
    } else if (code === "Space") {
      keys.fire = down;
    } else if (code === "KeyE") {
      keys.usePower = down;
    }
  }

  function onKey(ev, down) {
    if (ev.repeat) {
      return;
    }
    var code = ev.code;
    var tag = ev.target && ev.target.tagName;
    var typing =
      tag === "INPUT" ||
      tag === "SELECT" ||
      tag === "TEXTAREA" ||
      (ev.target && ev.target.isContentEditable);
    if (
      !typing &&
      (code === "Space" ||
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight")
    ) {
      ev.preventDefault();
    }
    if (typing) {
      return;
    }
    setKey(code, down);
  }

  function bindStick(root) {
    var zone = root.querySelector("#stick-zone");
    var pad = root.querySelector("#stick");
    var knob = root.querySelector("#stick-knob");
    if (!zone || !pad || !knob) {
      return;
    }
    var pid = null;
    var origin = { x: 0, y: 0 };
    var radius = 46;

    function placePad(clientX, clientY) {
      var size = pad.offsetWidth || 112;
      radius = size / 2 - 10;
      pad.style.left = Math.round(clientX - size / 2) + "px";
      pad.style.top = Math.round(clientY - size / 2) + "px";
      pad.style.bottom = "auto";
      pad.hidden = false;
    }

    function apply(clientX, clientY) {
      var dx = clientX - origin.x;
      var dy = clientY - origin.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      if (len > radius) {
        origin.x = clientX - (dx / len) * radius;
        origin.y = clientY - (dy / len) * radius;
        placePad(origin.x, origin.y);
        dx = clientX - origin.x;
        dy = clientY - origin.y;
        len = Math.sqrt(dx * dx + dy * dy) || 1;
      }
      var mag = Math.min(len, radius);
      var nx = (dx / len) * mag;
      var ny = (dy / len) * mag;
      knob.style.transform = "translate(" + nx + "px," + ny + "px)";
      var ax = nx / radius;
      var ay = ny / radius;
      var strength = Math.sqrt(ax * ax + ay * ay);
      if (strength < DEADZONE) {
        stick.x = 0;
        stick.y = 0;
        stick.active = false;
        return;
      }
      stick.x = ax;
      stick.y = ay;
      stick.active = true;
    }

    function clear() {
      pid = null;
      stick.x = 0;
      stick.y = 0;
      stick.active = false;
      knob.style.transform = "translate(0px,0px)";
      pad.hidden = true;
    }

    zone.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      pid = ev.pointerId;
      zone.setPointerCapture(pid);
      origin.x = ev.clientX;
      origin.y = ev.clientY;
      placePad(origin.x, origin.y);
      apply(ev.clientX, ev.clientY);
    });
    zone.addEventListener("pointermove", function (ev) {
      if (pid !== ev.pointerId) {
        return;
      }
      ev.preventDefault();
      apply(ev.clientX, ev.clientY);
    });
    zone.addEventListener("pointerup", clear);
    zone.addEventListener("pointercancel", clear);
  }

  function bindFire(root) {
    var btn = root.querySelector("#fire-btn");
    if (!btn) {
      return;
    }
    function down(ev) {
      ev.preventDefault();
      fireHeld = true;
      btn.classList.add("held");
    }
    function up(ev) {
      ev.preventDefault();
      fireHeld = false;
      btn.classList.remove("held");
    }
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("pointerleave", up);
  }

  function install(root) {
    if (bound) {
      return;
    }
    bound = true;
    window.addEventListener("keydown", function (ev) {
      onKey(ev, true);
    });
    window.addEventListener("keyup", function (ev) {
      onKey(ev, false);
    });
    bindStick(root);
    bindFire(root);
    bindPower(root);
  }

  function bindPower(root) {
    var btn = root.querySelector("#power-btn");
    if (!btn) {
      return;
    }
    btn.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      powerPressed = true;
    });
  }

  function read() {
    var x = 0;
    var y = 0;
    if (keys.left) {
      x -= 1;
    }
    if (keys.right) {
      x += 1;
    }
    if (keys.up) {
      y -= 1;
    }
    if (keys.down) {
      y += 1;
    }
    if (stick.active) {
      x = stick.x;
      y = stick.y;
    }
    var usePower = keys.usePower || powerPressed;
    powerPressed = false;
    keys.usePower = false;
    return {
      moveX: x,
      moveY: y,
      fire: keys.fire || fireHeld,
      usePower: usePower
    };
  }

  function showTouch(on) {
    var el = document.getElementById("touch-controls");
    if (el) {
      el.hidden = !on;
    }
    var pad = document.getElementById("stick");
    if (pad && !on) {
      pad.hidden = true;
    }
  }

  TC.input = {
    install: install,
    read: read,
    showTouch: showTouch
  };
})();
