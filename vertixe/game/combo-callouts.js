// Three or more defeats, each within 3 seconds of the last, pop a
// callout. The chain breaks when the gap is longer than that.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var WINDOW = 3000;
  var streak = 0;
  var lastAt = 0;
  var label = "";
  var node = null;

  function reset() {
    streak = 0;
    lastAt = 0;
    label = "";
    node = null;
  }

  function nameFor(n) {
    if (n < 3) {
      return "";
    }
    if (n === 3) {
      return "TRIPLE!";
    }
    if (n === 4) {
      return "QUAD!";
    }
    if (n === 5) {
      return "MEGA COMBO!";
    }
    if (n === 6) {
      return "SUPER!";
    }
    if (n === 7) {
      return "ULTRA COMBO!";
    }
    return n + "-HIT COMBO!";
  }

  function show(scene, text) {
    label = text;
    if (!scene || !text) {
      return;
    }
    if (node && node.scene) {
      node.destroy();
    }
    var banner = scene.add.text(VX.config.VIEW_WIDTH / 2, 210, text, {
      fontFamily: VX.config.FONT,
      fontSize: "42px",
      fontStyle: "bold",
      color: "#fff6c2",
      stroke: "#10141e",
      strokeThickness: 8
    });
    banner.setOrigin(0.5);
    banner.setScrollFactor(0);
    banner.setDepth(47);
    banner.setName("combo-callout");
    node = banner;
    scene.tweens.add({
      targets: banner,
      y: 180,
      alpha: 0,
      delay: 500,
      duration: 700,
      onComplete: function () {
        banner.destroy();
        if (node === banner) {
          node = null;
        }
      }
    });
  }

  function kill(scene, now) {
    var at = typeof now === "number" ? now : (scene && scene.time ? scene.time.now : 0);
    if (streak > 0 && at - lastAt > WINDOW) {
      streak = 0;
    }
    streak += 1;
    lastAt = at;
    var text = nameFor(streak);
    if (text) {
      show(scene, text);
    } else {
      label = "";
    }
    return { streak: streak, text: text };
  }

  VX.combo = {
    WINDOW: WINDOW,
    reset: reset,
    kill: kill,
    nameFor: nameFor,
    debugStreak: function () {
      return streak;
    },
    debugText: function () {
      return label;
    }
  };
})();
