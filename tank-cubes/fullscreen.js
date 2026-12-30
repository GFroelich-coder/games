// Fullscreen toggle, landscape lock, and viewport relayout.
// Hidden when the Fullscreen API is missing (for example iPhone Safari).
(function () {
  "use strict";

  var TC = (window.TankCubes = window.TankCubes || {});

  var gameRef = null;
  var bound = false;

  function shell() {
    return document.getElementById("shell") || document.getElementById("game");
  }

  function supported() {
    var el = document.documentElement;
    var enabled =
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      document.msFullscreenEnabled;
    var canRequest = !!(
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen ||
      el.msRequestFullscreen
    );
    return !!(enabled && canRequest);
  }

  function isActive() {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement
    );
  }

  function lockLandscape() {
    try {
      if (screen.orientation && typeof screen.orientation.lock === "function") {
        var result = screen.orientation.lock("landscape");
        if (result && typeof result.catch === "function") {
          result.catch(function () {});
        }
      }
    } catch (err) {
      // Orientation lock is optional. Phones that refuse it still play.
    }
  }

  function unlockOrientation() {
    try {
      if (screen.orientation && typeof screen.orientation.unlock === "function") {
        screen.orientation.unlock();
      }
    } catch (err) {
      // Ignore unlock failures the same way as lock failures.
    }
  }

  function requestOn(el) {
    if (!el) {
      return Promise.reject(new Error("missing fullscreen target"));
    }
    var req =
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen ||
      el.msRequestFullscreen;
    if (!req) {
      return Promise.reject(new Error("fullscreen unsupported"));
    }
    try {
      return Promise.resolve(req.call(el));
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function exitNative() {
    var exit =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.webkitCancelFullScreen ||
      document.msExitFullscreen;
    if (!exit) {
      return Promise.resolve();
    }
    try {
      return Promise.resolve(exit.call(document));
    } catch (err) {
      return Promise.resolve();
    }
  }

  function enter() {
    if (!supported()) {
      return Promise.resolve(false);
    }
    var started = false;
    try {
      if (gameRef && gameRef.scale && typeof gameRef.scale.startFullscreen === "function") {
        gameRef.scale.startFullscreen();
        started = true;
      }
    } catch (err) {
      started = false;
    }
    var next = started ? Promise.resolve() : requestOn(shell());
    return next
      .catch(function () {
        return requestOn(shell());
      })
      .then(function () {
        lockLandscape();
        relayout();
        return true;
      })
      .catch(function () {
        return false;
      });
  }

  function leave() {
    try {
      if (gameRef && gameRef.scale && typeof gameRef.scale.stopFullscreen === "function") {
        gameRef.scale.stopFullscreen();
      }
    } catch (err) {
      // Fall through to the native exit path.
    }
    return exitNative().then(function () {
      unlockOrientation();
      relayout();
      return false;
    });
  }

  function toggle() {
    if (isActive()) {
      return leave();
    }
    return enter();
  }

  function viewportSize() {
    var box = shell();
    var vv = window.visualViewport;
    var w = Math.round((box && box.clientWidth) || (vv && vv.width) || window.innerWidth);
    var h = Math.round((box && box.clientHeight) || (vv && vv.height) || window.innerHeight);
    return { width: Math.max(1, w), height: Math.max(1, h) };
  }

  function relayout() {
    var size = viewportSize();
    if (gameRef && gameRef.scale) {
      try {
        gameRef.scale.resize(size.width, size.height);
        gameRef.scale.refresh();
      } catch (err) {
        // Phaser may not be ready on the first layout pass.
      }
    }
    syncButtons();
    return size;
  }

  function setButtonState(btn, active) {
    if (!btn) {
      return;
    }
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    if (btn.id === "fullscreen-setup") {
      btn.textContent = active ? "Exit Full Screen" : "Full Screen";
    } else {
      btn.textContent = active ? "⤢" : "⛶";
      btn.setAttribute("aria-label", active ? "Exit full screen" : "Full screen");
    }
  }

  function syncButtons() {
    var ok = supported();
    var active = isActive();
    var setupBtn = document.getElementById("fullscreen-setup");
    var playBtn = document.getElementById("fullscreen-play");
    var setup = document.getElementById("setup");
    var menu = document.getElementById("menu");
    var lobby = document.getElementById("lobby-panel");
    var host = document.getElementById("host-panel");
    var join = document.getElementById("join-panel");
    var hud = document.getElementById("hud");
    var end = document.getElementById("end-screen");
    var howTo = document.getElementById("how-to");
    if (setupBtn) {
      setupBtn.hidden = !ok;
      setButtonState(setupBtn, active);
    }
    if (playBtn) {
      var inMatch = (hud && !hud.hidden) || (end && !end.hidden);
      var blocking =
        (setup && !setup.hidden) ||
        (howTo && !howTo.hidden) ||
        (menu && !menu.hidden) ||
        (lobby && !lobby.hidden) ||
        (host && !host.hidden) ||
        (join && !join.hidden);
      playBtn.hidden = !ok || !inMatch || blocking;
      setButtonState(playBtn, active);
    }
  }

  function bindButton(id) {
    var btn = document.getElementById(id);
    if (!btn) {
      return;
    }
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      if (TC.audio && TC.audio.ui) {
        TC.audio.ui();
      }
      toggle();
    });
  }

  function install(game) {
    gameRef = game || gameRef;
    if (!bound) {
      bound = true;
      bindButton("fullscreen-setup");
      bindButton("fullscreen-play");
      window.addEventListener("resize", relayout);
      window.addEventListener("orientationchange", function () {
        window.setTimeout(relayout, 50);
        window.setTimeout(relayout, 250);
      });
      document.addEventListener("fullscreenchange", relayout);
      document.addEventListener("webkitfullscreenchange", relayout);
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", relayout);
        window.visualViewport.addEventListener("scroll", relayout);
      }
    }
    syncButtons();
    relayout();
  }

  TC.fullscreen = {
    supported: supported,
    isActive: isActive,
    enter: enter,
    leave: leave,
    toggle: toggle,
    relayout: relayout,
    syncButtons: syncButtons,
    install: install,
    viewportSize: viewportSize
  };
})();
