// Professor Cube on the intercom. Floor starts, some checkpoints, and
// a roast when VertiXe falls. The same line never plays twice in a row.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};

  var START = [
    "Attention lobby: the square in the hallway is not a fire drill. He is a fire drill with fists.",
    "Welcome to Cube Corp. Please ignore the robots. They were supposed to ignore you. We are both disappointed.",
    "This floor was safety-tested by me, once, in my head, while eating a sandwich shaped like a square.",
    "If you are hearing this, you climbed the stairs. Bold. The elevator only goes sideways and into denial.",
    "Reminder: heroes belong in the gift shop, not the laboratory. The gift shop is closed. So is your luck.",
    "Today's forecast is cubes, with a chance of me winning. I checked the forecast. I wrote the forecast.",
    "Please keep your arms and legs inside the plot. Oh. You don't have those. Proceed, rectangle."
  ];

  var CHECK = [
    "Checkpoint. That lamp means you may continue being wrong, but from a nicer spot.",
    "You found a save point. I found your browser history. Kidding. I found a button that says DO NOT PRESS.",
    "Nice lamp. I put those in so the building looks like it has a plan.",
    "Progress detected. Panic scheduled. Please hold.",
    "That checkpoint just told on you. It said you jumped over the tutorial like it owed you money.",
    "Congrats. You are exactly as far as a determined square and a bad idea.",
    "If this lamp turns blue, you are winning. If it turns into a robot, that was the other button.",
    "I hid the next sibling behind science. Science is just a closet with extra beakers.",
    "Checkpoint acquired. Ego also acquired. Mine, not yours.",
    "You may rest. The robots may not. They unionized and their demand is 'chase the square'."
  ];

  var DEATH = [
    "Oof. That was less 'hero landing' and more 'dropped the leftovers'.",
    "You died. The floor sends its regards, and also a bill for the dent.",
    "Wow. Even the spike looks embarrassed. It was aiming for the dramatic pause.",
    "Back you go. I rewound you like a tape. Ask your dad what a tape is.",
    "Gravity called. It would like a word, a refund, and your y-coordinate.",
    "That was a bold strategy. The strategy was 'stand in the danger'.",
    "I have seen braver squares. They were dice. They still rolled away from that.",
    "Respawn engaged. Pride not included. Batteries were imaginary.",
    "You fell with confidence. Confidence is not a helmet.",
    "Note to self: the hero is recyclable. Note to hero: so is that excuse.",
    "If at first you don't succeed, you are doing my obstacle course correctly.",
    "The good news is you get another try. The other news is I am still talking."
  ];

  var last = { start: "", checkpoint: "", death: "" };
  var node = null;
  var plate = null;

  function pick(pool, key) {
    if (!pool.length) {
      return "";
    }
    var choice = pool[Math.floor(Math.random() * pool.length)];
    var guard = 0;
    while (choice === last[key] && pool.length > 1 && guard < 8) {
      choice = pool[Math.floor(Math.random() * pool.length)];
      guard += 1;
    }
    last[key] = choice;
    return choice;
  }

  function clear() {
    if (node && node.scene) {
      node.destroy();
    }
    if (plate && plate.scene) {
      plate.destroy();
    }
    node = null;
    plate = null;
  }

  function show(scene, line) {
    if (!scene || !line) {
      return line;
    }
    if (VX.siblings && VX.siblings.formatHeroText) {
      line = VX.siblings.formatHeroText(line);
    }
    clear();
    if (VX.audio && VX.audio.playSound) {
      VX.audio.playSound("crackle");
    }
    var text = scene.add.text(VX.config.VIEW_WIDTH / 2, 78, line, {
      fontFamily: VX.config.FONT,
      fontSize: "15px",
      fontStyle: "bold",
      color: "#d7ffe8",
      align: "center",
      wordWrap: { width: 620 }
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(46);
    text.setName("intercom-line");
    var w = Math.max(280, text.width + 36);
    var h = text.height + 18;
    var box = scene.add.rectangle(VX.config.VIEW_WIDTH / 2, text.y, w, h, 0x101810, 0.92);
    box.setStrokeStyle(3, 0x7dff9a, 0.95);
    box.setScrollFactor(0);
    box.setDepth(45);
    box.setName("intercom-plate");
    node = text;
    plate = box;
    scene.tweens.add({
      targets: [text, box],
      alpha: 0,
      delay: 3400,
      duration: 600,
      onComplete: function () {
        if (node === text) {
          clear();
        }
      }
    });
    return line;
  }

  function say(scene, key) {
    var pool = key === "start" ? START : key === "checkpoint" ? CHECK : DEATH;
    return show(scene, pick(pool, key));
  }

  VX.intercom = {
    pools: function () {
      return { start: START.slice(), checkpoint: CHECK.slice(), death: DEATH.slice() };
    },
    floorStart: function (scene) {
      return say(scene, "start");
    },
    checkpoint: function (scene) {
      return say(scene, "checkpoint");
    },
    death: function (scene) {
      return say(scene, "death");
    },
    debugNext: function (key) {
      var pool = key === "start" ? START : key === "checkpoint" ? CHECK : DEATH;
      return pick(pool, key);
    },
    debugReset: function () {
      last = { start: "", checkpoint: "", death: "" };
    }
  };
})();
