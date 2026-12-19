// Trophy Room on the title screen. Medals, best times, coins, and the
// Hen-Fish album. The gold skin toggle lives here.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  if (!VX.config) {
    throw new Error("Load config.js before trophy-room.js.");
  }

  var C = VX.config;
  var built = null;

  function button(scene, x, y, w, h, label, name) {
    var rect = scene.add.rectangle(x, y, w, h, 0x141820, 1);
    rect.setStrokeStyle(2, 0x8be9ff, 1);
    rect.setDepth(14);
    rect.setName(name);
    rect.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);
    if (rect.input) {
      rect.input.cursor = "pointer";
    }
    var text = scene.add.text(x, y, label, {
      fontFamily: C.FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0.5);
    text.setDepth(15);
    text.setName(name + "-label");
    return { button: rect, text: text };
  }

  function silhouette(scene, x, y) {
    var g = scene.add.graphics();
    g.setDepth(14);
    g.setName("trophy-silhouette");
    g.fillStyle(0x1a2230, 1);
    g.fillEllipse(x, y + 4, 22, 16);
    g.fillCircle(x + 4, y - 8, 8);
    g.fillTriangle(x - 2, y - 14, x + 2, y - 18, x + 4, y - 10);
    g.fillTriangle(x + 6, y - 14, x + 12, y - 16, x + 8, y - 8);
    return g;
  }

  function build(scene) {
    var nodes = [];
    var heading = scene.add.text(C.VIEW_WIDTH / 2, 156, "Trophy Room", {
      fontFamily: C.FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    heading.setOrigin(0.5);
    heading.setDepth(14);
    heading.setName("trophy-heading");
    nodes.push(heading);
    var banner = scene.add.text(C.VIEW_WIDTH / 2, 182, "", {
      fontFamily: C.FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffd15a"
    });
    banner.setOrigin(0.5);
    banner.setDepth(14);
    banner.setName("trophy-banner");
    nodes.push(banner);
    var rows = [];
    var f;
    for (f = 1; f <= 6; f += 1) {
      var y = 214 + (f - 1) * 36;
      var label = scene.add.text(150, y, "", {
        fontFamily: C.FONT,
        fontSize: "15px",
        fontStyle: "bold",
        color: "#f4f6fb"
      });
      label.setOrigin(0, 0.5);
      label.setDepth(14);
      label.setName("trophy-floor-" + f);
      var photo = null;
      if (scene.textures.exists("hen-sit")) {
        photo = scene.add.image(820, y, "hen-sit");
        photo.setDisplaySize(22, 32);
        photo.setDepth(14);
        photo.setName("trophy-hen-" + f);
        nodes.push(photo);
      }
      var shade = silhouette(scene, 820, y);
      shade.setName("trophy-shade-" + f);
      nodes.push(label, shade);
      rows.push({ floor: f, label: label, photo: photo, shade: shade });
    }
    var gold = button(scene, 340, 452, 280, 36, "Gold skin: OFF", "trophy-gold");
    gold.kind = "toggle";
    var back = button(scene, 620, 452, 160, 36, "Back", "trophy-back");
    back.kind = "back";
    nodes.push(gold.button, gold.text, back.button, back.text);
    built = { nodes: nodes, rows: rows, banner: banner, gold: gold, back: back };
    refresh();
    return built;
  }

  function refresh() {
    if (!built || !VX.progress) {
      return;
    }
    var total = VX.progress.coinTotal();
    var unlocked = VX.progress.goldUnlocked();
    var totalScore = VX.progress.totalScore ? VX.progress.totalScore() : 0;
    built.banner.setText((unlocked ? "ALL 16 CUBE COINS!" : ("Cube Coins " + total + "/16")) + "   Total Score " + totalScore);
    var on = VX.progress.goldOn();
    built.gold.text.setText(unlocked ? ("Gold skin: " + (on ? "ON" : "OFF")) : "Gold skin: locked");
    var i;
    for (i = 0; i < built.rows.length; i += 1) {
      var row = built.rows[i];
      var saved = VX.progress.floor(row.floor);
      var found = !!(saved && saved.hen);
      var best = saved && saved.bestScore ? saved.bestScore : 0;
      row.label.setText("Floor " + row.floor + "   " + VX.medals.blurb(row.floor) + "   Best " + best);
      if (row.photo) {
        row.photo.setVisible(found);
      }
      row.shade.setVisible(!found);
    }
  }

  VX.trophyRoom = {
    build: build,
    refresh: refresh
  };
})();
