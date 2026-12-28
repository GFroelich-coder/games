// VertiXe title screen. Night skyscraper, bouncing logo, three icon buttons,
// and the street chase along the bottom. game.js calls title.install.
(function () {
  "use strict";

  var VX = window.VertiXe;
  if (!VX || !VX.config || !VX.audio || !VX.textures) {
    throw new Error("Load config.js, audio.js, and textures.js before title.js.");
  }

  var C = VX.config;
  var bridge = null;
  var titleUi = null;
  var titleTaps = [];

  var VIEW_W = C.VIEW_WIDTH;
  var VIEW_H = C.VIEW_HEIGHT;
  var FONT = C.FONT;
  var FLOOR_Y = 456;
  var HOLE_L = 792;
  var HOLE_R = 890;
  var HERO_SPEED = 168;
  var ENEMY_SPEED = 112;
  var JUMP_V = -500;
  var JUMP_G = 920;
  var TAKEOFF_X = HOLE_L - 64;

  var GLYPHS = {
    V: ["1000001", "1000001", "1000001", "0100010", "0100010", "0010100", "0001000"],
    E: ["1111111", "1000000", "1000000", "1111110", "1000000", "1000000", "1111111"],
    R: ["1111110", "1000001", "1000001", "1111110", "1001000", "1000100", "1000001"],
    T: ["1111111", "0011100", "0001000", "0001000", "0001000", "0001000", "0001000"],
    I: ["1111111", "0001000", "0001000", "0001000", "0001000", "0001000", "1111111"],
    X: ["1000001", "0100010", "0010100", "0001000", "0010100", "0100010", "1000001"]
  };

  var HOW_CONTROLS_TITLE = "Controls";
  var HOW_CONTROLS = [
    "Move: Arrow keys, or A and D",
    "Controller: left stick or D-pad",
    "Jump: Up, W, Space, or B",
    "Tap once. Hold to hop again on each landing.",
    "Punch: Shift, F, or A",
    "A punch also opens file cabinets.",
    "Fire: hold E or X",
    "Pause: P, Esc, or +",
    "Mute: M or LB     Music: N or RB",
    "Touch controls: T",
    "Touch: Left, Right, Punch, Jump, Fire",
    "Menus: D-pad highlight, A confirm, B back",
    "Map Controller remaps a pad.",
    "2P: couch co-op or 6-letter room code"
  ].join("\n");
  var HOW_WEAPONS_TITLE = "Floor Weapons, Reloads & Shortcuts";
  var HOW_WEAPONS = [
    "Black Cube Gun (Floors 1 and 2)",
    "16-shot reload, then 1 second.",
    "Hold E. Total ammo can pass 16.",
    "Plasma Gun (Floor 3)",
    "Unlimited. 2 seconds per shot.",
    "No ammo pickups. No reload counter.",
    "Wave Gun (Floor 4)",
    "12-shot reload, then 1 second.",
    "Total ammo can pass 16.",
    "Floor 5: Electric Flail and Rhombus Gun.",
    "Floor 6: mystery cabinet, ammo, weapon rack.",
    "Upgrades: one cabinet on each floor.",
    "Gear Ratchet (Floor 2): hold F, release."
  ].join("\n");
  var PANEL_TOP = 132;
  var PANEL_BOTTOM = 536;
  var BACK_Y = 508;
  var BACK_H = 32;
  var BOARD_LAYOUT = {
    rowStep: 20,
    headerGap: 18,
    fontSize: "13px",
    rowH: 16,
    cheer: { top: 186, bottom: 248, maxWidth: 500, fontSize: 13 }
  };

  function installTitle(next) {
    bridge = next;
  }

  function rand(n) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function drawSky(scene) {
    const g = scene.add.graphics();
    g.setDepth(0);
    g.setName("title-sky");
    const bands = 18;
    for (let i = 0; i < bands; i += 1) {
      const t = i / (bands - 1);
      const r = Math.round(mix(7, 18, t));
      const gc = Math.round(mix(10, 24, t));
      const b = Math.round(mix(22, 52, t));
      g.fillStyle((r << 16) | (gc << 8) | b, 1);
      g.fillRect(0, Math.floor(VIEW_H * i / bands), VIEW_W, Math.ceil(VIEW_H / bands) + 1);
    }
    g.fillStyle(0xc9e4ff, 0.9);
    g.fillCircle(132, 62, 16);
    g.fillStyle(0x8ec8ff, 0.18);
    g.fillCircle(132, 62, 36);
    g.fillStyle(0x8be9ff, 0.05);
    g.fillEllipse(480, 220, 520, 280);
    return g;
  }

  function buildStars() {
    const stars = [];
    for (let i = 0; i < 56; i += 1) {
      stars.push({
        x: Math.floor(rand(i + 3) * VIEW_W),
        y: Math.floor(rand(i + 90) * 400),
        s: rand(i + 40) > 0.82 ? 3 : 2,
        phase: rand(i + 12) * Math.PI * 2
      });
    }
    return stars;
  }

  function drawStars(g, stars, time) {
    g.clear();
    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time / 420 + star.phase));
      g.fillStyle(0xf7fbff, tw);
      g.fillRect(star.x, star.y, star.s, star.s);
    }
  }

  function drawBuilding(scene) {
    const g = scene.add.graphics();
    g.setDepth(1);
    g.setName("title-building");
    g.fillStyle(0x10151f, 1);
    g.fillRect(268, 168, 46, 288);
    g.fillRect(646, 188, 48, 268);
    g.fillRect(292, 86, 376, 370);
    g.fillStyle(0x161c2a, 1);
    g.fillRect(352, 52, 256, 40);
    g.fillRect(412, 30, 136, 28);
    g.fillStyle(0x8be9ff, 1);
    g.fillRect(476, 8, 8, 26);
    g.fillCircle(480, 8, 4);
    g.fillStyle(0x2a3348, 1);
    g.fillRect(292, 86, 376, 4);
    g.fillRect(352, 52, 256, 3);
    return g;
  }

  function drawWindows(g, time) {
    g.clear();
    const cols = 8;
    const rows = 9;
    const x0 = 314;
    const y0 = 108;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const n = row * 17 + col * 3 + 2;
        const lit = rand(n) > 0.38;
        if (!lit) {
          g.fillStyle(0x0c1018, 0.85);
        } else {
          const flick = rand(n + 4) > 0.86 && Math.sin(time / 180 + n) > 0.2;
          const warm = rand(n + 8) > 0.55;
          g.fillStyle(flick ? 0x243044 : warm ? 0xf6d98a : 0x7ee7ff, flick ? 0.45 : 0.92);
        }
        g.fillRect(x0 + col * 42, y0 + row * 36, 22, 16);
      }
    }
    g.fillStyle(0xf6d98a, 0.8);
    g.fillRect(448, 40, 14, 8);
    g.fillRect(498, 40, 14, 8);
  }

  function drawStreet(scene) {
    const g = scene.add.graphics();
    g.setDepth(3);
    g.setName("title-street");
    const pitW = HOLE_R - HOLE_L;
    g.fillStyle(0x1a2230, 1);
    g.fillRect(0, FLOOR_Y, HOLE_L, VIEW_H - FLOOR_Y);
    g.fillRect(HOLE_R, FLOOR_Y, VIEW_W - HOLE_R, VIEW_H - FLOOR_Y);
    g.fillStyle(0x8be9ff, 0.45);
    g.fillRect(0, FLOOR_Y, HOLE_L, 4);
    g.fillRect(HOLE_R, FLOOR_Y, VIEW_W - HOLE_R, 4);
    g.fillStyle(0x05060c, 1);
    g.fillRect(HOLE_L, FLOOR_Y + 8, pitW, VIEW_H - FLOOR_Y);
    g.fillStyle(0x000000, 1);
    g.fillEllipse(HOLE_L + pitW / 2, FLOOR_Y + 30, pitW - 8, 26);
    g.fillStyle(0xf0c14a, 1);
    for (let i = 0; i < 4; i += 1) {
      g.fillRect(HOLE_L - 16, FLOOR_Y + 10 + i * 14, 8, 8);
      g.fillRect(HOLE_R + 8, FLOOR_Y + 10 + i * 14, 8, 8);
    }
    return g;
  }

  function drawGlyph(g, rows, x, y, px, color) {
    g.fillStyle(color, 1);
    for (let row = 0; row < rows.length; row += 1) {
      const line = rows[row];
      for (let col = 0; col < line.length; col += 1) {
        if (line.charAt(col) === "1") {
          g.fillRect(x + col * px, y + row * px, px, px);
        }
      }
    }
  }

  function addLogo(scene) {
    const px = 10;
    const gap = 14;
    const word = "VERTIXE";
    const letterW = 7 * px;
    const total = word.length * letterW + (word.length - 1) * gap;
    const start = Math.round((VIEW_W - total) / 2);
    const root = scene.add.container(0, 16);
    root.setDepth(7);
    root.setName("title-logo");
    const glow = scene.add.graphics();
    glow.setName("title-glow");
    root.add(glow);
    for (let i = 0; i < word.length; i += 1) {
      const ch = word.charAt(i);
      const letter = scene.add.graphics();
      letter.setName("title-letter-" + i);
      const x = start + i * (letterW + gap);
      drawGlyph(letter, GLYPHS[ch], x + 3, 3, px, 0x070910);
      drawGlyph(letter, GLYPHS[ch], x, 0, px, ch === "X" ? 0x8be9ff : 0xf7f8fb);
      root.add(letter);
    }
    const sub = scene.add.text(VIEW_W / 2, 7 * px + 10, "ESCAPE FROM THE CUBE CONSPIRACY", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#c9d4e4"
    });
    sub.setOrigin(0.5, 0);
    sub.setName("title-sub");
    root.add(sub);
    const sparks = scene.add.graphics();
    sparks.setName("title-sparks");
    root.add(sparks);
    return {
      root: root,
      glow: glow,
      sparks: sparks,
      sparkList: [],
      baseY: 16,
      start: start,
      letterW: letterW,
      gap: gap,
      px: px
    };
  }

  function pulseLogo(logo, time) {
    const beat = (time / 1000) * (C.TITLE_MUSIC_BPM / 60);
    const phase = beat - Math.floor(beat);
    const hop = Math.pow(Math.max(0, Math.cos(phase * Math.PI * 2)), 2);
    logo.root.y = logo.baseY - hop * 12;
    logo.glow.clear();
    logo.glow.fillStyle(0x8be9ff, 0.08 + hop * 0.14);
    logo.glow.fillEllipse(VIEW_W / 2, 36, 620, 90);
    if (hop > 0.72 && logo.sparkList.length < 28) {
      emitSparks(logo, 2);
    } else if (Math.random() < 0.35 && logo.sparkList.length < 24) {
      emitSparks(logo, 1);
    }
    const dt = 1 / 60;
    logo.sparks.clear();
    for (let i = logo.sparkList.length - 1; i >= 0; i -= 1) {
      const spark = logo.sparkList[i];
      spark.life -= dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 80 * dt;
      if (spark.life <= 0) {
        logo.sparkList.splice(i, 1);
        continue;
      }
      logo.sparks.fillStyle(spark.color, Math.max(0, spark.life * 3));
      logo.sparks.fillRect(spark.x, spark.y, 3, 3);
    }
  }

  function emitSparks(logo, count) {
    for (let n = 0; n < count; n += 1) {
      const i = Math.floor(Math.random() * 7);
      const x = logo.start + i * (logo.letterW + logo.gap) + Math.random() * logo.letterW;
      const y = Math.random() * logo.px * 7;
      const dir = Math.random() < 0.5 ? -1 : 1;
      logo.sparkList.push({
        x: x,
        y: y,
        vx: dir * (80 + Math.random() * 160),
        vy: -40 - Math.random() * 180,
        life: 0.22 + Math.random() * 0.2,
        color: Math.random() < 0.5 ? 0x8be9ff : 0xfff3a8
      });
    }
  }

  function drawCross(g, cx, cy, selected) {
    const s = 34;
    const step = 38;
    const fill = selected ? 0x8be9ff : 0x1a2233;
    const stroke = selected ? 0xf4f6fb : 0x8be9ff;
    const spots = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
    g.fillStyle(0x05070c, 0.45);
    for (let i = 0; i < spots.length; i += 1) {
      g.fillRoundedRect(cx + spots[i][0] * step - s / 2 + 4, cy + spots[i][1] * step - s / 2 + 5, s, s, 8);
    }
    g.fillStyle(fill, 1);
    for (let i = 0; i < spots.length; i += 1) {
      g.fillRoundedRect(cx + spots[i][0] * step - s / 2, cy + spots[i][1] * step - s / 2, s, s, 8);
    }
    g.lineStyle(3, stroke, 1);
    for (let i = 0; i < spots.length; i += 1) {
      g.strokeRoundedRect(cx + spots[i][0] * step - s / 2, cy + spots[i][1] * step - s / 2, s, s, 8);
    }
  }

  function drawMenuIcons(g, buttons) {
    g.clear();
    for (let i = 0; i < buttons.length; i += 1) {
      const button = buttons[i];
      const selected = titleUi && titleUi.mode === "menu" && titleUi.index === i;
      drawCross(g, button.x, button.y, selected);
      const ink = selected ? 0x102028 : 0xf4f6fb;
      const accent = selected ? 0x102028 : 0x8be9ff;
      g.fillStyle(ink, 1);
      if (button.icon === "dash") {
        g.fillRect(button.x + 2, button.y - 11, 22, 22);
        g.fillStyle(accent, 1);
        g.fillRect(button.x - 26, button.y - 8, 16, 3);
        g.fillRect(button.x - 22, button.y - 1, 14, 3);
        g.fillRect(button.x - 28, button.y + 6, 18, 3);
      } else if (button.icon === "play") {
        g.fillTriangle(button.x - 14, button.y - 18, button.x - 14, button.y + 18, button.x + 20, button.y);
      } else if (button.icon === "cup") {
        g.fillRect(button.x - 16, button.y + 10, 32, 5);
        g.fillRect(button.x - 3, button.y + 2, 6, 10);
        g.lineStyle(4, ink, 1);
        g.beginPath();
        g.moveTo(button.x - 14, button.y - 14);
        g.lineTo(button.x - 14, button.y + 2);
        g.lineTo(button.x + 14, button.y + 2);
        g.lineTo(button.x + 14, button.y - 14);
        g.strokePath();
      } else {
        for (let row = 0; row < 3; row += 1) {
          const y = button.y - 14 + row * 14;
          g.fillStyle(accent, 1);
          g.fillCircle(button.x - 14, y, 4);
          g.fillStyle(ink, 1);
          g.fillRoundedRect(button.x - 6, y - 3, 24, 6, 2);
        }
      }
    }
  }

  function handZone(zone, w, h) {
    const hitW = Math.max(1, w || zone.width || 1);
    const hitH = Math.max(1, h || zone.height || 1);
    zone.setInteractive(new Phaser.Geom.Rectangle(0, 0, hitW, hitH), Phaser.Geom.Rectangle.Contains);
    if (zone.input) {
      zone.input.cursor = "pointer";
      zone.input.enabled = true;
    }
  }

  function passThrough(node) {
    if (!node) {
      return;
    }
    if (node.disableInteractive) {
      node.disableInteractive();
    }
    if (node.input) {
      node.input.enabled = false;
    }
  }

  function setNodeLive(node, on) {
    if (!node || !node.setVisible) {
      return;
    }
    node.setVisible(on);
    if (node.input) {
      node.input.enabled = !!on;
    }
  }

  function setGroup(nodes, on) {
    if (!nodes) {
      return;
    }
    for (let i = 0; i < nodes.length; i += 1) {
      setNodeLive(nodes[i], on);
    }
  }

  function makeChoice(scene, x, y, w, h, label, name) {
    const button = scene.add.rectangle(x, y, w, h, 0x141820, 1);
    button.setStrokeStyle(2, 0x8be9ff, 1);
    button.setDepth(14);
    button.setName(name);
    handZone(button, w, h);
    const text = scene.add.text(x, y, label, {
      fontFamily: FONT,
      fontSize: "20px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0.5);
    text.setDepth(15);
    text.setName(name + "-label");
    passThrough(text);
    return { button: button, text: text };
  }

  function chooseFromPointer(scene, choice, index, listName, pointer) {
    if (!choice || !choice.button || !choice.button.visible || !titleUi || titleUi.listName !== listName) {
      return;
    }
    if (pointer && !pointer.wasTouch && pointer.button !== 0 && pointer.button !== undefined) {
      return;
    }
    const live = titleUi.choices ? titleUi.choices.indexOf(choice) : -1;
    titleUi.index = live >= 0 ? live : index;
    paintTitleSelection();
    activateTitleChoice(scene);
  }

  function wireHitTarget(scene, node, choice, index, listName) {
    if (!node) {
      return;
    }
    node.on("pointerover", function () {
      if (!titleUi || titleUi.listName !== listName) {
        return;
      }
      const live = titleUi.choices ? titleUi.choices.indexOf(choice) : -1;
      titleUi.index = live >= 0 ? live : index;
      paintTitleSelection();
    });
    node.on("pointerup", function (pointer) {
      chooseFromPointer(scene, choice, index, listName, pointer);
    });
  }

  function wireChoice(scene, choice, index, listName) {
    wireHitTarget(scene, choice.button, choice, index, listName);
    passThrough(choice.text);
  }

  function paintChoices(choices) {
    for (let i = 0; i < choices.length; i += 1) {
      const choice = choices[i];
      const selected = i === titleUi.index;
      if (choice.kind === "locked") {
        choice.button.setFillStyle(0x141820, 1);
        choice.button.setStrokeStyle(selected ? 4 : 2, 0x5a6578, 1);
        choice.text.setColor("#8b93a3");
        continue;
      }
      const tabOn = choice.kind === "mode" && choice.mode === titleUi.mode;
      choice.button.setFillStyle(selected || tabOn ? 0x8be9ff : 0x141820, 1);
      choice.button.setStrokeStyle(selected ? 4 : 2, selected ? 0xf4f6fb : 0x8be9ff, 1);
      choice.text.setColor(selected || tabOn ? "#102028" : "#f4f6fb");
    }
  }

  function paintTitleSelection() {
    if (!titleUi) {
      return;
    }
    if (titleUi.iconGfx && titleUi.iconButtons) {
      drawMenuIcons(titleUi.iconGfx, titleUi.iconButtons);
    }
    if (titleUi.mode !== "menu") {
      paintChoices(titleUi.choices || []);
    }
  }

  function panelHeading(scene, label, name) {
    const text = scene.add.text(VIEW_W / 2, 138, label, {
      fontFamily: FONT,
      fontSize: "28px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0.5);
    text.setDepth(14);
    text.setName(name);
    return text;
  }

  function cycleSibling(dir) {
    if (!VX.siblings || !titleUi) {
      return;
    }
    const roster = VX.siblings.roster();
    const current = titleUi.siblingPreview || VX.siblings.activeId();
    let idx = 0;
    for (let i = 0; i < roster.length; i += 1) {
      if (roster[i].id === current) {
        idx = i;
        break;
      }
    }
    idx = (idx + (dir < 0 ? -1 : 1) + roster.length) % roster.length;
    titleUi.siblingPreview = roster[idx].id;
    if (VX.siblings.unlocked(roster[idx].id) && VX.progress && VX.progress.setSibling) {
      VX.progress.setSibling(roster[idx].id);
    }
  }

  function refreshSiblingChoice() {
    if (!titleUi || !titleUi.siblingChoice || !VX.siblings) {
      return;
    }
    const spec = VX.siblings.active();
    const locked = titleUi.siblingPreview && !VX.siblings.unlocked(titleUi.siblingPreview);
    const shown = locked ? VX.siblings.get(titleUi.siblingPreview) : spec;
    titleUi.siblingChoice.kind = "sibling";
    const twoP = VX.coop && VX.coop.mode() !== "1p";
    titleUi.siblingChoice.text.setText((twoP ? "P1 Sibling: " : "Sibling: ") + shown.name + (locked ? " (Locked)" : ""));
    if (titleUi.siblingSwatch) {
      titleUi.siblingSwatch.setFillStyle(shown.color, 1);
    }
    if (titleUi.siblingPerk) {
      titleUi.siblingPerk.setText(locked ? VX.siblings.unlockHint(shown.id) : shown.perk);
    }
  }

  function refreshBoardFilter(scene) {
    if (!titleUi) {
      return;
    }
    const filter = titleUi.boardFilter || 0;
    const layout = {
      rowStep: BOARD_LAYOUT.rowStep,
      headerGap: BOARD_LAYOUT.headerGap,
      fontSize: BOARD_LAYOUT.fontSize,
      rowH: BOARD_LAYOUT.rowH,
      cheer: BOARD_LAYOUT.cheer,
      floorFilter: filter
    };
    clearBoardRows();
    titleUi.boardRows = bridge.addBoardRows(scene, 188, 258, 15, layout);
    const chips = titleUi.boardFilters || [];
    for (let i = 0; i < chips.length; i += 1) {
      const on = chips[i].filter === filter;
      chips[i].button.setFillStyle(on ? 0x8be9ff : 0x141820, 1);
      chips[i].text.setColor(on ? "#102028" : "#f4f6fb");
    }
    if (titleUi.boardTotal) {
      const total = VX.progress && VX.progress.totalScore ? VX.progress.totalScore() : 0;
      titleUi.boardTotal.setText(filter ? ("Floor " + filter + " scores") : ("Overall  ·  Total Score " + total));
    }
  }

  function coopMenuMode() {
    if (!VX.coop) {
      return "1p";
    }
    const mode = VX.coop.mode();
    if (mode === "host" || mode === "join") {
      return "online";
    }
    return mode === "local" ? "local" : "1p";
  }

  function refreshP2Choice() {
    if (!titleUi || !titleUi.p2Choice || !VX.coop || !VX.siblings) {
      return;
    }
    const sess = VX.coop.session();
    const spec = VX.siblings.get(sess.p2);
    titleUi.p2Choice.text.setText("P2 Sibling: " + spec.name);
    if (titleUi.p2Swatch) {
      titleUi.p2Swatch.setFillStyle(spec.color, 1);
    }
  }

  function refreshCoopMenu() {
    if (!titleUi) {
      return;
    }
    const menu = coopMenuMode();
    const twoP = menu !== "1p";
    const online = menu === "online";
    const joining = !!(titleUi.coopJoin);
    setNodeLive(titleUi.p2Choice && titleUi.p2Choice.button, twoP);
    setNodeLive(titleUi.p2Choice && titleUi.p2Choice.text, twoP);
    setNodeLive(titleUi.p2Swatch, twoP);
    setNodeLive(titleUi.hostChoice && titleUi.hostChoice.button, online);
    setNodeLive(titleUi.hostChoice && titleUi.hostChoice.text, online);
    setNodeLive(titleUi.joinChoice && titleUi.joinChoice.button, online);
    setNodeLive(titleUi.joinChoice && titleUi.joinChoice.text, online);
    setNodeLive(titleUi.coopStatus, online && !joining);
    setNodeLive(titleUi.joinPrompt, joining);
    refreshP2Choice();
    if (titleUi.coopStatus) {
      let line = "";
      if (VX.netCoop && VX.netCoop.code) {
        line = "Room " + VX.netCoop.code;
        if (VX.netCoop.statusText) {
          line += "  ·  " + VX.netCoop.statusText;
        }
      } else if (VX.coop && VX.coop.mode() === "join" && VX.coop.session().joinCode) {
        line = "Join code " + VX.coop.session().joinCode;
      }
      if (VX.netCoop && VX.netCoop.role === "guest" && VX.netCoop.connected) {
        line = "Room " + (VX.netCoop.code || "") + "  ·  Connected! Waiting for Host to start…";
      }
      titleUi.coopStatus.setText(line);
    }
    if (titleUi.joinPrompt) {
      const typed = (titleUi.joinTyped || "").padEnd(6, "_");
      titleUi.joinPrompt.setText(joining ? ("Enter room code: " + typed) : "");
    }
    const choices = [titleUi.startChoice, titleUi.levelChoices[0], titleUi.levelChoices[1], titleUi.levelChoices[2], titleUi.levelChoices[3], titleUi.levelChoices[4], titleUi.levelChoices[5], titleUi.siblingChoice];
    if (twoP) {
      choices.push(titleUi.p2Choice);
    }
    choices.push(titleUi.levelChoices[6]);
    choices.push(titleUi.mode1p, titleUi.modeLocal, titleUi.modeOnline);
    if (online) {
      choices.push(titleUi.hostChoice, titleUi.joinChoice);
    }
    titleUi.playChoices = choices;
    if (titleUi.mode === "levels") {
      titleUi.choices = titleUi.playChoices;
      if (titleUi.index >= titleUi.choices.length) {
        titleUi.index = 0;
      }
    }
  }

  function applyCoopSession() {
    if (!VX.coop) {
      return;
    }
    const sess = VX.coop.session();
    VX.coop.setSiblings(sess.p1, sess.p2);
  }

  function refreshLevelButtons() {
    if (!titleUi || !titleUi.levelChoices) {
      return;
    }
    refreshSiblingChoice();
    refreshCoopMenu();
    const unlocked = bridge.readUnlocked();
    const floor2 = titleUi.levelChoices[1];
    const open2 = unlocked >= 2;
    floor2.kind = open2 ? "floor" : "locked";
    floor2.floorId = 2;
    floor2.text.setText(open2 ? "Floor 2: Factory" : "Floor 2: Factory (Locked)");
    const floor3 = titleUi.levelChoices[2];
    const open3 = unlocked >= 3;
    floor3.kind = open3 ? "floor" : "locked";
    floor3.floorId = 3;
    floor3.text.setText(open3 ? "Floor 3: Power Core" : "Floor 3: Power Core (Locked)");
    const floor4 = titleUi.levelChoices[3];
    if (floor4 && floor4.floorId === 4) {
      const open4 = unlocked >= 4;
      floor4.kind = open4 ? "floor" : "locked";
      floor4.floorId = 4;
      floor4.text.setText(open4 ? "Floor 4: Mutation Facility" : "Floor 4: Mutation Facility (Locked)");
    }
    const floor5 = titleUi.levelChoices[4];
    if (floor5 && floor5.floorId === 5) {
      const open5 = unlocked >= 5;
      floor5.kind = open5 ? "floor" : "locked";
      floor5.floorId = 5;
      floor5.text.setText(open5 ? "Floor 5: Cube Citadel" : "Floor 5: Cube Citadel (Locked)");
    }
    const floor6 = titleUi.levelChoices[5];
    if (floor6 && floor6.floorId === 6) {
      const open6 = unlocked >= 6;
      floor6.kind = open6 ? "floor" : "locked";
      floor6.floorId = 6;
      floor6.text.setText(open6 ? "Floor 6: Rooftop Proving Grounds" : "Floor 6: Rooftop (Locked)");
    }
    if (titleUi.levelNote) {
      const note = unlocked >= 5 ? "Choose a floor." : unlocked >= 4 ? "Beat Floor 4 to unlock the Cube Citadel." : unlocked >= 3 ? "Beat Floor 3 to unlock the Mutation Facility." : unlocked >= 2 ? "Beat Floor 2 to unlock the Power Core." : "Beat Floor 1 to unlock the Factory.";
      titleUi.levelNote.setText(note);
    }
    const medals = titleUi.medalTexts || [];
    for (let i = 0; i < medals.length; i += 1) {
      const row = medals[i];
      if (row && row.text && VX.medals) {
        row.text.setText(VX.medals.blurb(row.floorId));
      }
    }
  }

  function refreshSettingsText() {
    const rows = titleUi.settingToggles || [];
    if (rows.length < 4) {
      return;
    }
    rows[0].text.setText("Music: " + (bridge.musicOn ? "On" : "Off"));
    rows[1].text.setText("Sound effects: " + (!bridge.muted ? "On" : "Off"));
    rows[2].text.setText("Touch controls: " + (bridge.touchOn ? "On" : "Off"));
    const shake = VX.progress && VX.progress.shakeOn();
    rows[3].text.setText("Screen Shake: " + (shake ? "ON" : "OFF"));
  }

  function clearBoardRows() {
    const rows = titleUi.boardRows || [];
    for (let i = 0; i < rows.length; i += 1) {
      if (rows[i] && rows[i].scene) {
        rows[i].destroy();
      }
    }
    titleUi.boardRows = [];
  }

  function showTitleMode(scene, mode) {
    titleUi.mode = mode;
    titleUi.index = 0;
    const menu = mode === "menu";
    setGroup(titleUi.menuNodes, menu);
    setGroup(titleUi.howNodes, mode === "how");
    setGroup(titleUi.levelNodes, mode === "levels");
    const more = mode === "board" || mode === "settings" || mode === "credits";
    setGroup(titleUi.moreChrome, more);
    setNodeLive(titleUi.shell, !menu);
    setGroup(titleUi.boardNodes, mode === "board");
    setGroup(titleUi.settingsNodes, mode === "settings");
    setGroup(titleUi.creditsNodes, mode === "credits");
    setGroup(titleUi.trophyNodes, mode === "trophy");
    setGroup(titleUi.cosmeticsNodes, mode === "cosmetics");
    if (VX.cosmetics && VX.cosmetics.setTitleVisible) {
      VX.cosmetics.setTitleVisible(mode === "cosmetics");
    }
    if (mode === "board") {
      clearBoardRows();
      refreshBoardFilter(scene);
    } else {
      clearBoardRows();
    }
    if (titleUi.boardFilterNodes) {
      setGroup(titleUi.boardFilterNodes, mode === "board");
    }
    if (mode !== "how") {
      hideMapWizard();
    }
    if (mode === "menu") {
      titleUi.choices = titleUi.menuChoices;
      titleUi.listName = "menu";
      titleUi.index = 1;
      bridge.setMusicTrack("title");
    } else if (mode === "levels") {
      titleUi.coopJoin = false;
      refreshLevelButtons();
      titleUi.choices = titleUi.playChoices;
      titleUi.listName = "levels";
      bridge.setMusicTrack("title");
    } else if (mode === "how") {
      titleUi.choices = titleUi.howChoices;
      titleUi.listName = "how";
      bridge.setMusicTrack("title");
    } else if (mode === "settings") {
      refreshSettingsText();
      titleUi.choices = titleUi.settingChoices;
      titleUi.listName = "settings";
      for (let i = 0; i < titleUi.settingChoices.length; i += 1) {
        if (titleUi.settingChoices[i].kind === "toggle") {
          titleUi.index = i;
          break;
        }
      }
      bridge.setMusicTrack("title");
    } else if (mode === "credits") {
      titleUi.choices = titleUi.creditChoices;
      titleUi.listName = "credits";
      bridge.setMusicTrack("title");
    } else if (mode === "trophy") {
      if (VX.trophyRoom) {
        VX.trophyRoom.refresh();
      }
      titleUi.choices = titleUi.trophyChoices || [];
      titleUi.listName = "trophy";
      bridge.setMusicTrack("title");
    } else if (mode === "cosmetics") {
      if (VX.cosmetics && VX.cosmetics.refreshUi) {
        VX.cosmetics.refreshUi();
      }
      titleUi.choices = [];
      titleUi.listName = "cosmetics";
      bridge.setMusicTrack("title");
    } else {
      titleUi.choices = titleUi.boardChoices;
      titleUi.listName = "board";
      bridge.setMusicTrack("leaderboard");
    }
    paintTitleSelection();
  }

  function guestLocked() {
    return !!(VX.coop && VX.coop.mode() === "join");
  }

  function hostOnline() {
    return !!(VX.coop && VX.coop.mode() === "host" && VX.netCoop);
  }

  function sendStartPacket(floor) {
    if (!hostOnline()) {
      return;
    }
    const sess = VX.coop.session();
    const hats = VX.cosmetics && VX.cosmetics.packHats ? VX.cosmetics.packHats() : { hatP1: "none", hatP2: "none" };
    const pack = { t: "start", floor: floor, p1: sess.p1, p2: sess.p2, hatP1: hats.hatP1, hatP2: hats.hatP2 };
    VX.netCoop.send(pack);
    if (titleUi) {
      titleUi.pendingStart = pack;
      titleUi.startTries = 0;
      titleUi.guestReady = false;
    }
  }

  function launchOnlineOrLocal(scene, floor) {
    if (guestLocked()) {
      return;
    }
    applyCoopSession();
    bridge.activeFloor = floor;
    sendStartPacket(floor);
    scene.scene.start("Play");
  }

  function applyGuestStart(scene, pack) {
    if (!pack || pack.t !== "start") {
      return;
    }
    if (VX.coop) {
      VX.coop.setMode("join");
      VX.coop.setSiblings(pack.p1 || VX.coop.session().p1, pack.p2 || VX.coop.session().p2);
    }
    if (VX.cosmetics && VX.cosmetics.setLiveHats) {
      VX.cosmetics.setLiveHats(pack.hatP1 || "none", pack.hatP2 || "none");
    }
    bridge.activeFloor = pack.floor || 1;
    if (VX.netCoop) {
      var guestHat = VX.progress && VX.progress.hatP1 ? VX.progress.hatP1() : "none";
      VX.netCoop.send({ t: "ready", floor: pack.floor || 1, hat: guestHat });
    }
    scene.scene.start("Play");
  }

  function onNetPacket(scene, pack) {
    if (!pack || !scene) {
      return;
    }
    if (pack.t === "start") {
      applyGuestStart(scene, pack);
      return;
    }
    if (pack.t === "ready" && titleUi) {
      titleUi.guestReady = true;
      titleUi.pendingStart = null;
    }
  }

  function activateTitleChoice(scene) {
    const choice = titleUi.choices[titleUi.index];
    if (!choice) {
      return;
    }
    bridge.unlockAudio();
    bridge.ensureMusicGraph();
    if (choice.kind === "start") {
      launchOnlineOrLocal(scene, 1);
      return;
    }
    if (choice.kind === "floor") {
      if (choice.floorId > bridge.readUnlocked()) {
        return;
      }
      launchOnlineOrLocal(scene, choice.floorId);
      return;
    }
    if (choice.kind === "coop-mode") {
      if (VX.coop) {
        if (choice.coopMode === "local") {
          VX.coop.setMode("local");
        } else if (choice.coopMode === "online") {
          VX.coop.setMode(VX.coop.mode() === "join" ? "join" : "host");
        } else {
          VX.coop.setMode("1p");
          if (VX.netCoop) {
            VX.netCoop.disconnect();
          }
        }
        const sess = VX.coop.session();
        VX.coop.setSiblings(sess.p1 === sess.p2 ? "vertixe" : sess.p1, VX.coop.defaultP2(sess.p1 === sess.p2 ? "vertixe" : sess.p1));
      }
      titleUi.coopJoin = false;
      refreshLevelButtons();
      paintTitleSelection();
      return;
    }
    if (choice.kind === "coop-host") {
      if (VX.coop) {
        VX.coop.setMode("host");
      }
      titleUi.coopJoin = false;
      if (VX.netCoop) {
        VX.netCoop.host();
      }
      refreshCoopMenu();
      paintTitleSelection();
      return;
    }
    if (choice.kind === "coop-join") {
      if (VX.coop) {
        VX.coop.setMode("join");
      }
      titleUi.coopJoin = true;
      titleUi.joinTyped = "";
      refreshCoopMenu();
      paintTitleSelection();
      return;
    }
    if (choice.kind === "sibling-p2") {
      if (VX.coop) {
        VX.coop.cycleSibling(2, 1);
      }
      refreshP2Choice();
      paintTitleSelection();
      return;
    }
    if (choice.kind === "locked") {
      return;
    }
    if (choice.kind === "mode") {
      showTitleMode(scene, choice.mode);
      return;
    }
    if (choice.kind === "toggle") {
      choice.toggle();
      refreshSettingsText();
      paintTitleSelection();
      return;
    }
    if (choice.kind === "sibling") {
      cycleSibling(1);
      if (VX.coop && VX.progress) {
        const sess = VX.coop.session();
        VX.coop.setSiblings(VX.progress.sibling(), sess.p2);
      }
      refreshSiblingChoice();
      refreshP2Choice();
      paintTitleSelection();
      return;
    }
    if (choice.kind === "board-filter") {
      titleUi.boardFilter = choice.filter;
      refreshBoardFilter(scene);
      paintTitleSelection();
      return;
    }
    if (choice.kind === "map-controller") {
      beginMapWizard();
      return;
    }
    if (choice.kind === "back") {
      showTitleMode(scene, "menu");
    }
  }

  function onTitleKeyDown(event) {
    bridge.unlockAudio();
    bridge.ensureMusicGraph();
    if (!titleUi || event.repeat) {
      return;
    }
    const key = event.key || "";
    if (titleUi && titleUi.coopJoin) {
      if (key === "Escape") {
        titleTaps.push("back");
        return;
      }
      if (key === "Backspace") {
        titleUi.joinTyped = (titleUi.joinTyped || "").slice(0, -1);
        refreshCoopMenu();
        return;
      }
      if (key === "Enter") {
        titleTaps.push("join-go");
        return;
      }
      if (/^[a-zA-Z]$/.test(key) && (titleUi.joinTyped || "").length < 6) {
        titleUi.joinTyped = ((titleUi.joinTyped || "") + key).toUpperCase();
        refreshCoopMenu();
        if (titleUi.joinTyped.length === 6 && VX.netCoop) {
          VX.netCoop.join(titleUi.joinTyped);
          titleUi.coopJoin = false;
          refreshCoopMenu();
        }
        return;
      }
    }
    if (key === "ArrowUp" || key === "w" || key === "W") {
      titleTaps.push("up");
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
      titleTaps.push("down");
    } else if (key === "ArrowLeft" || key === "a" || key === "A") {
      titleTaps.push("left");
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      titleTaps.push("right");
    } else if (key === "Enter" || key === " ") {
      titleTaps.push("go");
    } else if (key === "Escape") {
      if (mapWizardOpen()) {
        skipMapWizard();
        return;
      }
      titleTaps.push("back");
    }
  }

  function mapWizardOpen() {
    const snap = VX.gamepad && typeof VX.gamepad.mapWizard === "function" ? VX.gamepad.mapWizard() : null;
    return !!(snap && (snap.active || snap.done));
  }

  function hideMapWizard() {
    if (VX.gamepad && typeof VX.gamepad.cancelMapWizard === "function") {
      VX.gamepad.cancelMapWizard();
    }
    if (titleUi) {
      titleUi.mapDoneAt = 0;
    }
    paintMapWizard();
  }

  function beginMapWizard() {
    if (!VX.gamepad || typeof VX.gamepad.startMapWizard !== "function") {
      return;
    }
    VX.gamepad.startMapWizard();
    if (titleUi) {
      titleUi.mapDoneAt = 0;
    }
    paintMapWizard();
  }

  function skipMapWizard() {
    if (!VX.gamepad || typeof VX.gamepad.skipMapStep !== "function") {
      return;
    }
    VX.gamepad.skipMapStep();
    paintMapWizard();
  }

  function resetMapWizard() {
    if (VX.gamepad && typeof VX.gamepad.resetMapWizard === "function") {
      VX.gamepad.resetMapWizard();
    }
    if (titleUi) {
      titleUi.mapDoneAt = 0;
    }
    paintMapWizard();
  }

  function paintMapWizard() {
    if (!titleUi || !titleUi.mapWizardNodes) {
      return;
    }
    const snap = VX.gamepad && typeof VX.gamepad.mapWizard === "function" ? VX.gamepad.mapWizard() : null;
    const on = !!(snap && (snap.active || snap.done));
    setGroup(titleUi.mapWizardNodes, on);
    if (!on || !titleUi.mapPrompt) {
      return;
    }
    let line = snap.done ? "Controller mapped" : snap.prompt;
    if (!snap.done && snap.captured >= 0) {
      line = "Button #" + snap.captured;
    } else if (!snap.done && VX.gamepad && !VX.gamepad.connected) {
      line = snap.prompt + "\nConnect a controller";
    }
    titleUi.mapPrompt.setText(line);
  }

  function applyTitleTap(scene, tap) {
    if (!titleUi) {
      return;
    }
    if (mapWizardOpen()) {
      return;
    }
    if (titleUi.mode === "cosmetics" && VX.cosmetics && VX.cosmetics.handleTitleTap) {
      VX.cosmetics.handleTitleTap(tap);
      return;
    }
    if (tap === "back") {
      if (titleUi.coopJoin) {
        titleUi.coopJoin = false;
        refreshCoopMenu();
        paintTitleSelection();
        return;
      }
      if (titleUi.mode !== "menu") {
        showTitleMode(scene, "menu");
      }
      return;
    }
    if (tap === "join-go" && titleUi.coopJoin && VX.netCoop) {
      VX.netCoop.join(titleUi.joinTyped || "");
      titleUi.coopJoin = (titleUi.joinTyped || "").length !== 6;
      refreshCoopMenu();
      return;
    }
    const count = titleUi.choices.length;
    if (!count) {
      return;
    }
    const horizontal = titleUi.mode === "menu";
    if (horizontal && (tap === "left" || tap === "up")) {
      titleUi.index = (titleUi.index - 1 + count) % count;
      paintTitleSelection();
      return;
    }
    if (horizontal && (tap === "right" || tap === "down")) {
      titleUi.index = (titleUi.index + 1) % count;
      paintTitleSelection();
      return;
    }
    const choice = titleUi.choices[titleUi.index];
    if (choice && choice.kind === "toggle" && (tap === "left" || tap === "right" || tap === "go")) {
      choice.toggle();
      refreshSettingsText();
      paintTitleSelection();
      return;
    }
    if (choice && choice.kind === "sibling" && (tap === "left" || tap === "right")) {
      cycleSibling(tap === "left" ? -1 : 1);
      if (VX.coop && VX.progress) {
        const sess = VX.coop.session();
        VX.coop.setSiblings(VX.progress.sibling(), sess.p2);
      }
      refreshSiblingChoice();
      refreshP2Choice();
      paintTitleSelection();
      return;
    }
    if (choice && choice.kind === "sibling-p2" && (tap === "left" || tap === "right" || tap === "go")) {
      if (VX.coop) {
        VX.coop.cycleSibling(2, tap === "left" ? -1 : 1);
      }
      refreshP2Choice();
      paintTitleSelection();
      return;
    }
    if (titleUi.mode === "board" && (tap === "left" || tap === "right")) {
      const next = ((titleUi.boardFilter || 0) + (tap === "left" ? 6 : 1)) % 7;
      titleUi.boardFilter = next;
      refreshBoardFilter(scene);
      paintTitleSelection();
      return;
    }
    if (!horizontal && tap === "up") {
      titleUi.index = (titleUi.index - 1 + count) % count;
      paintTitleSelection();
      return;
    }
    if (!horizontal && tap === "down") {
      titleUi.index = (titleUi.index + 1) % count;
      paintTitleSelection();
      return;
    }
    if (tap === "go") {
      activateTitleChoice(scene);
    }
  }

  function ensureActors(scene) {
    VX.textures.makePlayerTexture(scene);
    VX.textures.makeRookieTexture(scene);
    VX.textures.makeJuniorTexture(scene);
    VX.textures.makeGearRookieTexture(scene);
    VX.textures.makePowerRookieTexture(scene);
  }

  function textureForKind(kind) {
    if (kind === "gear") {
      return "gear-rookie";
    }
    if (kind === "junior") {
      return "junior";
    }
    if (kind === "power") {
      return "power-rookie";
    }
    return "rookie";
  }

  function pickKind(enemies) {
    const kinds = ["rookie", "junior", "gear", "power"];
    const used = {};
    for (let i = 0; i < enemies.length; i += 1) {
      if (!enemies[i].falling) {
        used[enemies[i].kind] = true;
      }
    }
    const open = [];
    for (let i = 0; i < kinds.length; i += 1) {
      if (!used[kinds[i]]) {
        open.push(kinds[i]);
      }
    }
    const pool = open.length ? open : kinds;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function spawnEnemy(scene, enemies, x, kind) {
    const picked = kind || pickKind(enemies);
    const sprite = scene.add.image(x, FLOOR_Y, textureForKind(picked));
    sprite.setOrigin(0.5, 1);
    sprite.setDisplaySize(C.ROOKIE_SIZE, C.ROOKIE_SIZE);
    sprite.setDepth(5);
    sprite.setName("chase-enemy");
    const bolt = scene.add.graphics();
    bolt.setDepth(5);
    bolt.setVisible(picked === "power");
    enemies.push({
      sprite: sprite,
      bolt: bolt,
      kind: picked,
      x: x,
      y: FLOOR_Y,
      vy: 0,
      falling: false
    });
  }

  function drawBolt(enemy, time) {
    const g = enemy.bolt;
    g.clear();
    if (enemy.kind !== "power") {
      return;
    }
    const flick = Math.sin(time / 36 + enemy.x) * 3;
    const x = enemy.x + 14;
    const y = enemy.y - 30;
    g.lineStyle(2, 0xf5e27a, 0.95);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 7 + flick, y + 8);
    g.lineTo(x + 1, y + 10);
    g.lineTo(x + 10, y + 20);
    g.strokePath();
  }

  function placeActor(actor) {
    actor.sprite.setPosition(actor.x, actor.y);
    if (actor.bolt) {
      actor.bolt.setVisible(actor.kind === "power");
    }
  }

  function updateChase(scene, dt) {
    const chase = titleUi.chase;
    const hero = chase.hero;
    hero.x += HERO_SPEED * dt;
    if (!hero.jumping && hero.y >= FLOOR_Y - 1 && hero.x >= TAKEOFF_X && hero.x < HOLE_L) {
      hero.jumping = true;
      hero.vy = JUMP_V;
      chase.jumps += 1;
    }
    if (hero.jumping) {
      hero.vy += JUMP_G * dt;
      hero.y += hero.vy * dt;
      if (hero.vy > 0 && hero.y >= FLOOR_Y) {
        hero.y = FLOOR_Y;
        hero.vy = 0;
        hero.jumping = false;
        if (hero.x > HOLE_L && hero.x < HOLE_R) {
          chase.badLand = true;
        }
      }
    } else {
      hero.y = FLOOR_Y;
    }
    if (hero.x > VIEW_W + 36) {
      hero.x = -40;
      hero.y = FLOOR_Y;
      hero.vy = 0;
      hero.jumping = false;
      chase.wraps += 1;
    }
    hero.sprite.setPosition(hero.x, hero.y);
    const lines = chase.lines;
    lines.clear();
    if (!hero.jumping) {
      lines.fillStyle(0xd5e6f5, 0.55);
      lines.fillRect(hero.x - 36, hero.y - 22, 14, 3);
      lines.fillRect(hero.x - 30, hero.y - 14, 12, 3);
      lines.fillRect(hero.x - 38, hero.y - 8, 16, 3);
    }
    for (let i = chase.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = chase.enemies[i];
      if (!enemy.falling) {
        enemy.x += ENEMY_SPEED * dt;
        enemy.y = FLOOR_Y;
        if (enemy.x > HOLE_L + 8 && enemy.x < HOLE_R - 8) {
          enemy.falling = true;
          enemy.vy = 30;
          chase.falls += 1;
        }
      } else {
        enemy.vy += 1700 * dt;
        enemy.y += enemy.vy * dt;
      }
      placeActor(enemy);
      drawBolt(enemy, scene.time.now);
      if (enemy.y > VIEW_H + 36) {
        enemy.sprite.destroy();
        enemy.bolt.destroy();
        chase.enemies.splice(i, 1);
        spawnEnemy(scene, chase.enemies, -50 - Math.random() * 90);
      }
    }
  }

  function showHenBubble(scene) {
    if (!titleUi.hen || !titleUi.hen.sprite) {
      return;
    }
    const hen = titleUi.hen;
    if (hen.bubble) {
      hen.bubble.destroy();
      hen.bubble = null;
    }
    if (hen.label) {
      hen.label.destroy();
      hen.label = null;
    }
    const label = scene.add.text(0, 0, hen.line, {
      fontFamily: FONT,
      fontSize: "15px",
      color: "#1c2230",
      align: "center",
      wordWrap: { width: 220 }
    });
    const w = Math.ceil(label.width + 18);
    const h = Math.ceil(label.height + 12);
    const bx = hen.sprite.x;
    const top = hen.sprite.y - hen.sprite.displayHeight - 16 - h;
    const bubble = scene.add.graphics();
    bubble.fillStyle(0xf7f8fb, 0.97);
    bubble.fillRoundedRect(bx - w / 2, top, w, h, 8);
    bubble.fillTriangle(bx - 6, top + h, bx + 6, top + h, bx, top + h + 8);
    bubble.setDepth(26);
    label.setOrigin(0.5, 0);
    label.setPosition(bx, top + 6);
    label.setDepth(27);
    hen.bubble = bubble;
    hen.label = label;
  }

  function clearHen() {
    const hen = titleUi.hen;
    if (!hen) {
      return;
    }
    if (hen.sprite) {
      hen.sprite.destroy();
    }
    if (hen.bubble) {
      hen.bubble.destroy();
    }
    if (hen.label) {
      hen.label.destroy();
    }
    titleUi.hen = null;
  }

  function spawnHen(scene) {
    clearHen();
    const lines = C.TITLE_HOLE_LINES;
    const line = lines[Math.floor(Math.random() * lines.length)];
    const fall = Math.random() < 0.5;
    const key = scene.textures.exists("hen-sit") ? "hen-sit" : "kitten-sit";
    const x = 80 + Math.random() * 600;
    const y = fall ? -90 : 120 + Math.random() * 180;
    const sprite = scene.add.image(x, y, key);
    sprite.setDepth(25);
    sprite.setName("title-hen");
    if (key === "hen-sit") {
      sprite.setDisplaySize(64, 96);
    } else {
      sprite.setDisplaySize(52, 56);
    }
    sprite.setOrigin(0.5, 1);
    titleUi.hen = {
      sprite: sprite,
      bubble: null,
      label: null,
      line: line,
      mode: fall ? "fall" : "pop",
      phase: fall ? "fall" : "pop",
      timer: 0,
      landY: fall ? 168 + Math.random() * 150 : y,
      vy: 0,
      hop: 0
    };
    titleUi.henLine = line;
    titleUi.henMode = titleUi.hen.mode;
    if (!fall) {
      sprite.setScale(sprite.scaleX * 0.2, sprite.scaleY * 0.2);
      titleUi.hen.fullW = key === "hen-sit" ? 64 : 52;
      titleUi.hen.fullH = key === "hen-sit" ? 96 : 56;
    }
  }

  function updateHen(scene, dt) {
    const hen = titleUi.hen;
    if (!hen || !hen.sprite) {
      return;
    }
    if (hen.phase === "pop") {
      hen.timer += dt;
      const t = Math.min(1, hen.timer / 0.22);
      hen.sprite.setDisplaySize(hen.fullW * t, hen.fullH * t);
      if (t >= 1) {
        hen.phase = "hold";
        hen.timer = C.TITLE_HOLE_STAY_MS;
        showHenBubble(scene);
      }
      return;
    }
    if (hen.phase === "fall") {
      hen.vy += 1400 * dt;
      hen.sprite.y += hen.vy * dt;
      if (hen.sprite.y >= hen.landY) {
        hen.sprite.y = hen.landY;
        hen.phase = "hold";
        hen.timer = C.TITLE_HOLE_STAY_MS;
        showHenBubble(scene);
      }
      return;
    }
    if (hen.phase === "hold") {
      hen.timer -= dt * 1000;
      if (hen.timer <= 0) {
        hen.phase = "out";
        hen.timer = 0;
        hen.dir = hen.sprite.x < VIEW_W / 2 ? -1 : 1;
        if (scene.textures.exists("hen-run")) {
          hen.sprite.setTexture("hen-run");
          hen.sprite.setDisplaySize(96, 62);
        }
        hen.sprite.setFlipX(hen.dir < 0);
        if (hen.bubble) {
          hen.bubble.destroy();
          hen.bubble = null;
        }
        if (hen.label) {
          hen.label.destroy();
          hen.label = null;
        }
      }
      return;
    }
    hen.timer += dt;
    hen.sprite.x += hen.dir * 280 * dt;
    const hop = Math.abs(Math.sin(hen.timer * 14)) * 10;
    hen.sprite.y = hen.landY - hop;
    if (hen.sprite.x < -80 || hen.sprite.x > VIEW_W + 80) {
      clearHen();
    }
  }

  function pokeHole(scene) {
    titleUi.holeClicks += 1;
    titleUi.shakes += 1;
    bridge.unlockAudio();
    bridge.ensureMusicGraph();
    bridge.playSound("rumble");
    if (scene.cameras && scene.cameras.main && (!VX.progress || VX.progress.shakeOn())) {
      scene.cameras.main.shake(220, 0.01);
    }
    if (titleUi.holeClicks % 3 === 0) {
      spawnHen(scene);
    }
    if (VX.cosmetics && VX.cosmetics.onHoleClick) {
      VX.cosmetics.onHoleClick(scene);
    }
    return {
      clicks: titleUi.holeClicks,
      shakes: titleUi.shakes,
      hen: !!titleUi.hen,
      line: titleUi.henLine || "",
      mode: titleUi.henMode || ""
    };
  }

  function preloadTitle() {
    const scene = this;
    drawSky(scene);
    scene.starGfx = scene.add.graphics();
    scene.starGfx.setDepth(1);
    scene.starGfx.setName("title-stars");
    scene.titleStars = buildStars();
    drawStars(scene.starGfx, scene.titleStars, 0);
    drawBuilding(scene);
    scene.windowGfx = scene.add.graphics();
    scene.windowGfx.setDepth(2);
    scene.windowGfx.setName("title-windows");
    drawWindows(scene.windowGfx, 0);
    drawStreet(scene);
    const barW = 280;
    const barY = 250;
    const back = scene.add.rectangle(VIEW_W / 2, barY, barW + 12, 16, 0x141820, 1);
    back.setStrokeStyle(2, 0x8be9ff, 0.8);
    back.setDepth(6);
    back.setName("load-bar-back");
    const fill = scene.add.rectangle(VIEW_W / 2 - barW / 2, barY, 8, 8, 0x8be9ff, 1);
    fill.setOrigin(0, 0.5);
    fill.setDepth(7);
    fill.setName("load-bar-fill");
    const label = scene.add.text(VIEW_W / 2, barY + 22, "Loading 0%", {
      fontFamily: FONT,
      fontSize: "14px",
      color: "#c9d4e4"
    });
    label.setOrigin(0.5);
    label.setDepth(7);
    label.setName("load-label");
    scene.load.on("progress", function (value) {
      const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
      fill.width = Math.max(8, barW * value);
      label.setText("Loading " + pct + "%");
      scene.game.registry.set("bootProgress", pct);
    });
    if (!scene.textures.exists("hen-sit")) {
      scene.load.image("hen-sit", "../assets/henfish-sitting.webp");
    }
    if (!scene.textures.exists("hen-run")) {
      scene.load.image("hen-run", "../assets/henfish-pounce.webp");
    }
  }

  function createTitle() {
    const scene = this;
    if (VX.cosmetics) {
      if (VX.cosmetics.resetTitleSecrets) {
        VX.cosmetics.resetTitleSecrets();
      }
      if (VX.cosmetics.clearLiveHats) {
        VX.cosmetics.clearLiveHats();
      }
    }
    bridge.syncSettingsFromStorage();
    bridge.ensureTouchSetting(scene);
    bridge.setMusicTrack("title");
    bridge.unlockAudio();
    bridge.ensureMusicGraph();
    const barBack = scene.children.getByName("load-bar-back");
    const barFill = scene.children.getByName("load-bar-fill");
    const barLabel = scene.children.getByName("load-label");
    if (barBack) {
      barBack.destroy();
    }
    if (barFill) {
      barFill.destroy();
    }
    if (barLabel) {
      barLabel.destroy();
    }
    scene.game.registry.set("bootProgress", 100);
    ensureActors(scene);
    VX.textures.makeShapeKitten(scene);

    const logo = addLogo(scene);
    const logoHit = scene.add.rectangle(VIEW_W / 2, 62, 620, 112, 0x000000, 0.001);
    logoHit.setDepth(11);
    logoHit.setName("title-logo-hit");
    handZone(logoHit, 620, 112);
    logoHit.on("pointerdown", function (pointer) {
      if (pointer && !pointer.wasTouch && pointer.button !== 0 && pointer.button !== undefined) {
        return;
      }
      if (titleUi && titleUi.mode !== "menu") {
        return;
      }
      bridge.unlockAudio();
      if (logo && logo.root) {
        logo.root.setScale(1.035);
        if (scene.tweens) {
          scene.tweens.add({
            targets: logo.root,
            scaleX: 1,
            scaleY: 1,
            duration: 120
          });
        }
      }
      bridge.playSound("switch");
      if (VX.cosmetics && VX.cosmetics.onLogoClick) {
        VX.cosmetics.onLogoClick(scene);
      }
    });
    const iconGfx = scene.add.graphics();
    iconGfx.setDepth(9);
    iconGfx.setName("title-buttons");
    const iconButtons = [
      { x: 140, y: 236, icon: "dash", mode: "how", name: "menu-how" },
      { x: 360, y: 236, icon: "play", mode: "levels", name: "menu-play" },
      { x: 580, y: 236, icon: "cup", mode: "trophy", name: "menu-trophy" },
      { x: 800, y: 236, icon: "list", mode: "board", name: "menu-more" }
    ];
    const menuChoices = [];
    const menuNodes = [iconGfx];
    for (let i = 0; i < iconButtons.length; i += 1) {
      const spec = iconButtons[i];
      const zone = scene.add.rectangle(spec.x, spec.y, 104, 104, 0x000000, 0.001);
      zone.setDepth(10);
      zone.setName(spec.name);
      handZone(zone, 104, 104);
      const choice = { button: zone, text: { setColor: function () {} }, kind: "mode", mode: spec.mode };
      wireChoice(scene, choice, i, "menu");
      menuChoices.push(choice);
      menuNodes.push(zone);
    }
    const cosmeticsBtn = makeChoice(scene, VIEW_W / 2, 318, 200, 32, "Cosmetics", "menu-cosmetics");
    cosmeticsBtn.kind = "mode";
    cosmeticsBtn.mode = "cosmetics";
    wireChoice(scene, cosmeticsBtn, menuChoices.length, "menu");
    menuChoices.push(cosmeticsBtn);
    menuNodes.push(cosmeticsBtn.button, cosmeticsBtn.text);

    const hero = scene.add.image(360, FLOOR_Y, "vertixe");
    hero.setOrigin(0.5, 1);
    hero.setDisplaySize(40, 40);
    hero.setDepth(6);
    hero.setName("chase-vertixe");
    const lines = scene.add.graphics();
    lines.setDepth(5);
    lines.setName("chase-lines");
    const enemies = [];
    spawnEnemy(scene, enemies, 70, "rookie");
    spawnEnemy(scene, enemies, 160, "power");
    spawnEnemy(scene, enemies, 250, "gear");

    const hole = scene.add.rectangle((HOLE_L + HOLE_R) / 2, FLOOR_Y + 42, HOLE_R - HOLE_L, 84, 0x000000, 0.001);
    hole.setDepth(20);
    hole.setName("title-hole");
    handZone(hole, HOLE_R - HOLE_L, 84);
    hole.on("pointerdown", function (pointer) {
      if (pointer && !pointer.wasTouch && pointer.button !== 0 && pointer.button !== undefined) {
        return;
      }
      pokeHole(scene);
    });

    const shell = scene.add.rectangle(VIEW_W / 2, (PANEL_TOP + PANEL_BOTTOM) / 2, 820, PANEL_BOTTOM - PANEL_TOP, 0x0c1018, 0.94);
    shell.setStrokeStyle(3, 0x8be9ff, 0.9);
    shell.setDepth(12);
    shell.setName("panel-shell");

    const howHeading = panelHeading(scene, "How to Play", "how-heading");
    howHeading.setY(170);
    howHeading.setFontSize(22);
    function addHowColumn(x, title, body, name) {
      const head = scene.add.text(x, 196, title, {
        fontFamily: FONT,
        fontSize: "15px",
        fontStyle: "bold",
        color: "#8be9ff",
        wordWrap: { width: 340 }
      });
      head.setOrigin(0, 0);
      head.setDepth(14);
      head.setName(name + "-title");
      const copy = scene.add.text(x, head.y + head.height + 6, body, {
        fontFamily: FONT,
        fontSize: "14px",
        color: "#f4f6fb",
        align: "left",
        lineSpacing: 2,
        wordWrap: { width: 340 }
      });
      copy.setOrigin(0, 0);
      copy.setDepth(14);
      copy.setName(name);
      return [head, copy];
    }
    const howLeft = addHowColumn(96, HOW_CONTROLS_TITLE, HOW_CONTROLS, "how-controls");
    const howRight = addHowColumn(500, HOW_WEAPONS_TITLE, HOW_WEAPONS, "how-weapons");
    const howMap = makeChoice(scene, VIEW_W / 2, 468, 220, 28, "Map Controller", "how-map");
    howMap.kind = "map-controller";
    howMap.text.setFontSize(16);
    wireChoice(scene, howMap, 0, "how");
    const howBack = makeChoice(scene, VIEW_W / 2, BACK_Y, 180, BACK_H, "Back", "back-how");
    howBack.kind = "back";
    wireChoice(scene, howBack, 1, "how");
    const mapShell = scene.add.rectangle(VIEW_W / 2, 330, 420, 220, 0x0c1018, 0.96);
    mapShell.setStrokeStyle(3, 0x8be9ff, 0.95);
    mapShell.setDepth(30);
    mapShell.setName("map-wizard-shell");
    const mapPrompt = scene.add.text(VIEW_W / 2, 292, "Press JUMP", {
      fontFamily: FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#f4f6fb",
      align: "center"
    });
    mapPrompt.setOrigin(0.5);
    mapPrompt.setDepth(31);
    mapPrompt.setName("map-wizard-prompt");
    const mapSkip = makeChoice(scene, VIEW_W / 2 - 90, 372, 150, 32, "Skip", "map-wizard-skip");
    mapSkip.kind = "map-skip";
    mapSkip.button.setDepth(31);
    mapSkip.text.setDepth(32);
    mapSkip.text.setFontSize(16);
    const mapReset = makeChoice(scene, VIEW_W / 2 + 90, 372, 170, 32, "Reset Defaults", "map-wizard-reset");
    mapReset.kind = "map-reset";
    mapReset.button.setDepth(31);
    mapReset.text.setDepth(32);
    mapReset.text.setFontSize(16);
    mapSkip.button.on("pointerup", function (pointer) {
      if (pointer && !pointer.wasTouch && pointer.button !== 0 && pointer.button !== undefined) {
        return;
      }
      skipMapWizard();
    });
    mapReset.button.on("pointerup", function (pointer) {
      if (pointer && !pointer.wasTouch && pointer.button !== 0 && pointer.button !== undefined) {
        return;
      }
      resetMapWizard();
    });
    const mapWizardNodes = [mapShell, mapPrompt, mapSkip.button, mapSkip.text, mapReset.button, mapReset.text];
    setGroup(mapWizardNodes, false);

    const levelHeading = panelHeading(scene, "Play", "levels-heading");
    levelHeading.setY(158);
    levelHeading.setFontSize(22);
    const mode1p = makeChoice(scene, VIEW_W / 2 - 210, 184, 190, 24, "1-Player", "coop-mode-1p");
    mode1p.kind = "coop-mode";
    mode1p.coopMode = "1p";
    const modeLocal = makeChoice(scene, VIEW_W / 2, 184, 190, 24, "2P Local Co-op", "coop-mode-local");
    modeLocal.kind = "coop-mode";
    modeLocal.coopMode = "local";
    const modeOnline = makeChoice(scene, VIEW_W / 2 + 210, 184, 190, 24, "2P Online", "coop-mode-online");
    modeOnline.kind = "coop-mode";
    modeOnline.coopMode = "online";
    const levelNote = scene.add.text(VIEW_W / 2, 206, "Beat a floor to unlock the next one.", {
      fontFamily: FONT,
      fontSize: "14px",
      color: "#c9d4e4"
    });
    levelNote.setOrigin(0.5);
    levelNote.setDepth(14);
    levelNote.setName("levels-note");
    const levelWidth = 620;
    function pinFloorLabel(choice) {
      choice.text.setOrigin(0, 0.5);
      choice.text.setFontSize(15);
      choice.text.setX(choice.button.x - levelWidth / 2 + 12);
    }
    const medalTexts = [];
    function addMedal(choice, floorId) {
      const medal = scene.add.text(choice.button.x + levelWidth / 2 - 12, choice.button.y, "", {
        fontFamily: FONT,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffe08a"
      });
      medal.setOrigin(1, 0.5);
      medal.setDepth(15);
      medal.setName("level-medal-" + floorId);
      passThrough(medal);
      medalTexts.push({ floorId: floorId, text: medal, choice: choice });
      return medal;
    }
    const start = makeChoice(scene, VIEW_W / 2, 226, levelWidth, 24, "Start Game", "play-start");
    start.kind = "start";
    const floor1 = makeChoice(scene, VIEW_W / 2, 250, levelWidth, 22, "Floor 1: Lobby Laboratory", "level-floor-1");
    floor1.kind = "floor";
    floor1.floorId = 1;
    pinFloorLabel(floor1);
    const medal1 = addMedal(floor1, 1);
    const floor2 = makeChoice(scene, VIEW_W / 2, 272, levelWidth, 22, "Floor 2: Factory (Locked)", "level-floor-2");
    floor2.kind = "locked";
    floor2.floorId = 2;
    pinFloorLabel(floor2);
    const medal2 = addMedal(floor2, 2);
    const floor3 = makeChoice(scene, VIEW_W / 2, 294, levelWidth, 22, "Floor 3: Power Core (Locked)", "level-floor-3");
    floor3.kind = "locked";
    floor3.floorId = 3;
    pinFloorLabel(floor3);
    const medal3 = addMedal(floor3, 3);
    const floor4 = makeChoice(scene, VIEW_W / 2, 316, levelWidth, 22, "Floor 4: Mutation Facility (Locked)", "level-floor-4");
    floor4.kind = "locked";
    floor4.floorId = 4;
    pinFloorLabel(floor4);
    const medal4 = addMedal(floor4, 4);
    const floor5 = makeChoice(scene, VIEW_W / 2, 338, levelWidth, 22, "Floor 5: Cube Citadel (Locked)", "level-floor-5");
    floor5.kind = "locked";
    floor5.floorId = 5;
    pinFloorLabel(floor5);
    const medal5 = addMedal(floor5, 5);
    const floor6 = makeChoice(scene, VIEW_W / 2, 360, levelWidth, 22, "Floor 6: Rooftop (Locked)", "level-floor-6");
    floor6.kind = "locked";
    floor6.floorId = 6;
    pinFloorLabel(floor6);
    const medal6 = addMedal(floor6, 6);
    const siblingChoice = makeChoice(scene, VIEW_W / 2, 384, levelWidth, 24, "P1 Sibling: VertiXe", "level-sibling");
    siblingChoice.kind = "sibling";
    const siblingSwatch = scene.add.rectangle(VIEW_W / 2 - levelWidth / 2 + 28, 384, 16, 16, 0xf4f6fb, 1);
    siblingSwatch.setStrokeStyle(2, 0x10141e, 1);
    siblingSwatch.setDepth(16);
    siblingSwatch.setName("level-sibling-swatch");
    siblingChoice.text.setX(siblingChoice.button.x - levelWidth / 2 + 46);
    siblingChoice.text.setOrigin(0, 0.5);
    const siblingPerk = scene.add.text(VIEW_W / 2, 402, "Balanced all-rounder", {
      fontFamily: FONT,
      fontSize: "12px",
      color: "#c9d4e4"
    });
    siblingPerk.setOrigin(0.5);
    siblingPerk.setDepth(14);
    siblingPerk.setName("level-sibling-perk");
    const p2Choice = makeChoice(scene, VIEW_W / 2, 422, levelWidth, 24, "P2 Sibling: Blockster", "level-sibling-p2");
    p2Choice.kind = "sibling-p2";
    const p2Swatch = scene.add.rectangle(VIEW_W / 2 - levelWidth / 2 + 28, 422, 16, 16, 0xe23b3b, 1);
    p2Swatch.setStrokeStyle(2, 0x10141e, 1);
    p2Swatch.setDepth(16);
    p2Swatch.setName("level-sibling-p2-swatch");
    p2Choice.text.setX(p2Choice.button.x - levelWidth / 2 + 46);
    p2Choice.text.setOrigin(0, 0.5);
    const hostChoice = makeChoice(scene, VIEW_W / 2 - 160, 448, 200, 24, "Host Room", "coop-host");
    hostChoice.kind = "coop-host";
    const joinChoice = makeChoice(scene, VIEW_W / 2 + 160, 448, 200, 24, "Join Room", "coop-join");
    joinChoice.kind = "coop-join";
    const coopStatus = scene.add.text(VIEW_W / 2, 472, "", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffe08a"
    });
    coopStatus.setOrigin(0.5);
    coopStatus.setDepth(14);
    coopStatus.setName("coop-status");
    coopStatus.setWordWrapWidth(920);
    const joinPrompt = scene.add.text(VIEW_W / 2, 472, "", {
      fontFamily: FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#8be9ff"
    });
    joinPrompt.setOrigin(0.5);
    joinPrompt.setDepth(14);
    joinPrompt.setName("coop-join-code");
    const levelBack = makeChoice(scene, VIEW_W / 2, 508, 180, 26, "Back", "back-levels");
    levelBack.kind = "back";

    function makeTab(x, label, mode, name, index) {
      const tab = makeChoice(scene, x, 156, 180, 36, label, name);
      tab.kind = "mode";
      tab.mode = mode;
      return tab;
    }
    const tabBoard = makeTab(250, "Leaderboard", "board", "tab-board");
    const tabSettings = makeTab(480, "Settings", "settings", "tab-settings");
    const tabCredits = makeTab(710, "Credits", "credits", "tab-credits");
    const moreBack = makeChoice(scene, VIEW_W / 2, BACK_Y, 180, BACK_H, "Back", "back-more");
    moreBack.kind = "back";

    const settingSpecs = [
      { id: "setting-music", label: "Music: On", toggle: function () { bridge.applyMusicSetting(!bridge.musicOn); } },
      { id: "setting-sfx", label: "Sound effects: On", toggle: function () { bridge.applySfxSetting(bridge.muted); } },
      { id: "setting-touch", label: "Touch controls: On", toggle: function () { bridge.applyTouchSetting(!bridge.touchOn); } },
      { id: "setting-shake", label: "Screen Shake: ON", toggle: function () { VX.progress.setShake(!VX.progress.shakeOn()); } }
    ];
    const settingChoices = [];
    const settingNodes = [];
    for (let i = 0; i < settingSpecs.length; i += 1) {
      const spec = settingSpecs[i];
      const choice = makeChoice(scene, VIEW_W / 2, 230 + i * 58, 460, 46, spec.label, spec.id);
      choice.kind = "toggle";
      choice.toggle = spec.toggle;
      choice.text.setName(spec.id);
      settingChoices.push(choice);
      settingNodes.push(choice.button, choice.text);
    }

    const creditsBody = scene.add.text(VIEW_W / 2, 240, "Game design by the VertiXe Team\nBlockster, Edge, Quadra, and Titan Square\n\nBuilt with Phaser", {
      fontFamily: FONT,
      fontSize: "22px",
      color: "#f4f6fb",
      align: "center"
    });
    creditsBody.setOrigin(0.5);
    creditsBody.setDepth(14);
    creditsBody.setName("credits-body");
    const creditsNodes = [creditsBody];
    if (scene.textures.exists("hen-sit")) {
      const cameo = scene.add.image(760, 360, "hen-sit");
      cameo.setDisplaySize(56, 84);
      cameo.setDepth(14);
      cameo.setName("credits-kitten");
      cameo.on("pointerover", function () {
        if (scene.textures.exists("hen-run")) {
          cameo.setTexture("hen-run");
          cameo.setDisplaySize(90, 58);
        }
      });
      cameo.on("pointerout", function () {
        cameo.setTexture("hen-sit");
        cameo.setDisplaySize(56, 84);
      });
      cameo.setInteractive({ useHandCursor: true });
      creditsNodes.push(cameo);
    }

    titleUi = {
      mode: "menu",
      index: 0,
      listName: "menu",
      choices: [],
      logo: logo,
      iconGfx: iconGfx,
      iconButtons: iconButtons,
      menuChoices: menuChoices,
      menuNodes: menuNodes,
      howChoices: [howMap, howBack],
      shell: shell,
      howNodes: [howHeading, howLeft[0], howLeft[1], howRight[0], howRight[1], howMap.button, howMap.text, howBack.button, howBack.text],
      mapWizardNodes: mapWizardNodes,
      mapPrompt: mapPrompt,
      mapDoneAt: 0,
      levelChoices: [floor1, floor2, floor3, floor4, floor5, floor6, levelBack],
      playChoices: [mode1p, modeLocal, modeOnline, start, floor1, floor2, floor3, floor4, floor5, floor6, siblingChoice, p2Choice, hostChoice, joinChoice, levelBack],
      mode1p: mode1p,
      modeLocal: modeLocal,
      modeOnline: modeOnline,
      startChoice: start,
      p2Choice: p2Choice,
      p2Swatch: p2Swatch,
      hostChoice: hostChoice,
      joinChoice: joinChoice,
      coopStatus: coopStatus,
      joinPrompt: joinPrompt,
      coopJoin: false,
      joinTyped: "",
      medalTexts: medalTexts,
      levelNodes: [
        levelHeading, levelNote,
        start.button, start.text,
        floor1.button, floor1.text, medal1,
        floor2.button, floor2.text, medal2,
        floor3.button, floor3.text, medal3,
        floor4.button, floor4.text, medal4,
        floor5.button, floor5.text, medal5,
        floor6.button, floor6.text, medal6,
        siblingChoice.button, siblingChoice.text, siblingSwatch, siblingPerk,
        mode1p.button, mode1p.text, modeLocal.button, modeLocal.text, modeOnline.button, modeOnline.text,
        p2Choice.button, p2Choice.text, p2Swatch,
        hostChoice.button, hostChoice.text, joinChoice.button, joinChoice.text,
        coopStatus, joinPrompt,
        levelBack.button, levelBack.text
      ],
      siblingChoice: siblingChoice,
      siblingSwatch: siblingSwatch,
      siblingPerk: siblingPerk,
      siblingPreview: "vertixe",
      levelNote: levelNote,
      trophyNodes: [],
      trophyChoices: [],
      cosmeticsNodes: [],
      settingChoices: settingChoices,
      settingsNodes: settingNodes,
      creditChoices: [],
      creditsNodes: creditsNodes,
      boardChoices: [],
      boardNodes: [],
      boardRows: [],
      boardFilter: 0,
      boardFilters: [],
      boardFilterNodes: [],
      boardTotal: null,
      moreChrome: [],
      holeClicks: 0,
      shakes: 0,
      hen: null,
      henLine: "",
      henMode: "",
      pokeHole: function () {
        return pokeHole(scene);
      },
      chase: {
        hero: { sprite: hero, x: 360, y: FLOOR_Y, vy: 0, jumping: false },
        enemies: enemies,
        lines: lines,
        jumps: 0,
        wraps: 0,
        falls: 0,
        badLand: false
      }
    };
    scene.titleUi = titleUi;

    function wireTabs(listName, choices) {
      const tabs = [tabBoard, tabSettings, tabCredits];
      for (let i = 0; i < tabs.length; i += 1) {
        wireChoice(scene, tabs[i], i, listName);
        choices.push(tabs[i]);
      }
      wireChoice(scene, moreBack, choices.length, listName);
      choices.push(moreBack);
    }
    const boardTotal = scene.add.text(VIEW_W / 2, 176, "Overall  ·  Total Score 0", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffe08a"
    });
    boardTotal.setOrigin(0.5);
    boardTotal.setDepth(14);
    boardTotal.setName("board-total");
    const filterSpecs = [
      { filter: 0, label: "All", x: 168 },
      { filter: 1, label: "F1", x: 248 },
      { filter: 2, label: "F2", x: 328 },
      { filter: 3, label: "F3", x: 408 },
      { filter: 4, label: "F4", x: 488 },
      { filter: 5, label: "F5", x: 568 },
      { filter: 6, label: "F6", x: 648 }
    ];
    const boardFilters = [];
    const boardFilterNodes = [boardTotal];
    for (let i = 0; i < filterSpecs.length; i += 1) {
      const spec = filterSpecs[i];
      const chip = makeChoice(scene, spec.x, 200, 68, 24, spec.label, "board-filter-" + spec.filter);
      chip.kind = "board-filter";
      chip.filter = spec.filter;
      chip.text.setFontSize(13);
      boardFilters.push(chip);
      boardFilterNodes.push(chip.button, chip.text);
    }
    titleUi.boardTotal = boardTotal;
    titleUi.boardFilters = boardFilters;
    titleUi.boardFilterNodes = boardFilterNodes;
    titleUi.boardFilter = 0;
    const boardChoices = [];
    for (let i = 0; i < boardFilters.length; i += 1) {
      wireChoice(scene, boardFilters[i], i, "board");
      boardChoices.push(boardFilters[i]);
    }
    const boardTabs = [tabBoard, tabSettings, tabCredits];
    for (let i = 0; i < boardTabs.length; i += 1) {
      wireChoice(scene, boardTabs[i], boardChoices.length, "board");
      boardChoices.push(boardTabs[i]);
    }
    wireChoice(scene, moreBack, boardChoices.length, "board");
    boardChoices.push(moreBack);
    titleUi.boardChoices = boardChoices;
    titleUi.boardNodes = [];
    const settingsAll = [tabBoard, tabSettings, tabCredits];
    for (let i = 0; i < settingsAll.length; i += 1) {
      wireChoice(scene, settingsAll[i], i, "settings");
    }
    for (let i = 0; i < settingChoices.length; i += 1) {
      wireChoice(scene, settingChoices[i], settingsAll.length, "settings");
      settingsAll.push(settingChoices[i]);
    }
    wireChoice(scene, moreBack, settingsAll.length, "settings");
    settingsAll.push(moreBack);
    titleUi.settingToggles = settingChoices;
    titleUi.settingChoices = settingsAll;
    const creditChoices = [];
    wireTabs("credits", creditChoices);
    titleUi.creditChoices = creditChoices;
    titleUi.moreChrome = [shell, tabBoard.button, tabBoard.text, tabSettings.button, tabSettings.text, tabCredits.button, tabCredits.text, moreBack.button, moreBack.text];

    const codes = Phaser.Input.Keyboard.KeyCodes;
    scene.input.keyboard.addCapture([
      codes.UP, codes.DOWN, codes.LEFT, codes.RIGHT,
      codes.W, codes.A, codes.S, codes.D,
      codes.SPACE, codes.ENTER, codes.ESC
    ]);
    titleTaps = [];
    scene.input.keyboard.on("keydown", onTitleKeyDown);
    scene.input.on("pointerdown", function () {
      bridge.unlockAudio();
      bridge.ensureMusicGraph();
    });

    if (VX.cosmetics && VX.cosmetics.buildTitle) {
      const cosmeticsUi = VX.cosmetics.buildTitle(scene);
      titleUi.cosmeticsNodes = cosmeticsUi.nodes || [];
    }

    if (VX.trophyRoom) {
      const trophy = VX.trophyRoom.build(scene);
      trophy.gold.toggle = function () {
        VX.progress.toggleGold();
        VX.trophyRoom.refresh();
        paintTitleSelection();
      };
      wireChoice(scene, trophy.gold, 0, "trophy");
      wireChoice(scene, trophy.back, 1, "trophy");
      titleUi.trophyNodes = trophy.nodes;
      titleUi.trophyChoices = [trophy.gold, trophy.back];
    }

    const playWire = [mode1p, modeLocal, modeOnline, start, floor1, floor2, floor3, floor4, floor5, floor6, siblingChoice, p2Choice, hostChoice, joinChoice, levelBack];
    for (let w = 0; w < playWire.length; w += 1) {
      wireChoice(scene, playWire[w], w, "levels");
    }
    for (let m = 0; m < medalTexts.length; m += 1) {
      passThrough(medalTexts[m] && medalTexts[m].text);
    }
    if (VX.coop) {
      VX.coop.setMode("1p");
      VX.coop.setSiblings("vertixe", "blockster");
    }
    if (VX.netCoop) {
      VX.netCoop.onStatus = function () {
        if (titleUi && titleUi.mode === "levels") {
          refreshCoopMenu();
        }
      };
      VX.netCoop.onMessage = function (pack) {
        onNetPacket(scene, pack);
      };
    }
    titleUi.scene = scene;
    titleUi.pendingStart = null;
    titleUi.guestReady = false;
    titleUi.startTries = 0;

    showTitleMode(scene, "menu");
  }

  function updateTitle(time, delta) {
    const scene = this;
    if (!titleUi) {
      return;
    }
    const dt = Math.min(0.05, Math.max(0, delta) / 1000);
    if (scene.starGfx && scene.titleStars) {
      drawStars(scene.starGfx, scene.titleStars, time);
    }
    if (scene.windowGfx) {
      drawWindows(scene.windowGfx, time);
    }
    pulseLogo(titleUi.logo, time);
    updateChase(scene, dt);
    updateHen(scene, dt);
    bridge.ensureMusicGraph();
    if (VX.gamepad) {
      VX.gamepad.poll(scene);
      if (mapWizardOpen() && typeof VX.gamepad.pollMapWizard === "function") {
        const snap = VX.gamepad.pollMapWizard();
        if (snap && snap.done) {
          if (!titleUi.mapDoneAt) {
            titleUi.mapDoneAt = Date.now();
          } else if (Date.now() - titleUi.mapDoneAt > 700) {
            hideMapWizard();
          }
        }
        paintMapWizard();
      } else {
        VX.gamepad.pushTitleTaps(titleTaps, titleUi.mode);
      }
    }
    if (titleUi.pendingStart && VX.netCoop && !titleUi.guestReady) {
      titleUi.startTries = (titleUi.startTries || 0) + 1;
      if (titleUi.startTries % 10 === 0) {
        VX.netCoop.send(titleUi.pendingStart);
      }
    }
    const taps = titleTaps;
    titleTaps = [];
    for (let i = 0; i < taps.length; i += 1) {
      applyTitleTap(scene, taps[i]);
    }
  }

  VX.title = {
    install: installTitle,
    preload: preloadTitle,
    create: createTitle,
    update: updateTitle,
    get showTitleMode() {
      return showTitleMode;
    },
    get titleUi() {
      return titleUi;
    }
  };
})();
