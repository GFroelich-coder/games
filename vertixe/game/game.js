// VertiXe lobby test.
// A white square with two fists. He can run, jump, punch, and take a hit.
// Gray Rookie Squares pace their platforms and chase when they see him.
// Three punches flatten a Rookie. Open index.html to play.
// Change one number at a time, then reload.

(function () {
  "use strict";

  if (typeof Phaser === "undefined") {
    var miss = document.createElement("p");
    miss.className = "miss";
    miss.textContent = "The game library did not load. Check the connection and reload.";
    document.body.appendChild(miss);
    return;
  }

  // ------------------------------------------------------------
  // Tuning knobs
  //
  // These numbers change how VertiXe, his punch, the Rookies, and the buttons feel.
  // Try one change at a time, then reload the page.
  // ------------------------------------------------------------

  // VertiXe's speed, compared with other characters later.
  // 1.0 is medium and easy to steer. A faster square, like Edge, would be higher.
  const VERTIXE_SPEED = 1.0;

  // Pixels per second when a speed number below is 1.0.
  // VertiXe and the Rookies all use this same base.
  const BASE_RUN_SPEED = 250;

  // How hard the lab pulls him down. Bigger = a faster, snappier fall.
  const GRAVITY = 1700;

  // Pull once he is already falling, so the drop is quicker than the rise.
  const FALL_GRAVITY = 2300;

  // Upward speed at the moment of a jump. Negative means up.
  // This jump is short: a quick rise and a quick fall.
  const JUMP_VELOCITY = -540;

  // Fastest he is allowed to fall. Stops him dropping through thin floors.
  const MAX_FALL_SPEED = 780;

  // After his feet leave a ledge, a jump still counts for this many milliseconds.
  const COYOTE_TIME_MS = 90;

  // If jump is pressed a little early, remember it for this many milliseconds.
  // Holding jump keeps hopping: he jumps again each time he lands.
  const JUMP_BUFFER_MS = 110;

  // Draw the invisible collision boxes. Handy while moving platforms around.
  const SHOW_HITBOXES = false;

  // Rookie chase speed, on the same scale as VERTIXE_SPEED.
  // 0.75 means three quarters of VertiXe when VERTIXE_SPEED is 1.0.
  const ROOKIE_SPEED = 0.75;

  // Rookie patrol speed, on that same scale. Slower than the chase,
  // so a Rookie is calm until VertiXe is on screen.
  const ROOKIE_PATROL_SPEED = 0.4;

  // How far past the screen a chasing Rookie still follows, in pixels.
  // 0 would stop the chase the instant it leaves the camera.
  const ROOKIE_CHASE_MARGIN = 32;

  // How far ahead of its feet a Rookie looks for a ledge, in pixels.
  const LEDGE_LOOK = 8;

  // Hit points. The bar at the top of the screen shows this.
  const MAX_HEALTH = 100;

  // Lost when a Rookie Square touches VertiXe.
  const ROOKIE_DAMAGE = 20;

  // The bar turns warm when health is at or below this fraction of MAX_HEALTH.
  const LOW_HEALTH_FRACTION = 0.4;

  // Wait this long after a hit before health starts coming back.
  const REGEN_DELAY_MS = 2000;

  // Hit points restored per second, once the delay has passed.
  // Slow on purpose: 3 is a slow refill. A file-cabinet chest will call heal()
  // later and refill faster. Chests are not in this step.
  const REGEN_PER_SECOND = 3;

  // After a hit, he cannot be hurt again for this many milliseconds.
  const INVINCIBLE_MS = 1100;

  // How fast he blinks while that timer is running.
  const FLASH_MS = 80;

  // After a respawn, ignore hits for this long so he can get moving.
  const SPAWN_GRACE_MS = 800;

  // How fast a hit shoves VertiXe away, in pixels per second.
  const KNOCKBACK_SPEED = 340;

  // Upward shove on a hit. Negative means up. Smaller than a full jump.
  const KNOCKBACK_LIFT = -280;

  // How long left and right are ignored after a hit, so the shove can be seen.
  const KNOCKBACK_MS = 200;

  // How long the punching fist stays stretched out, in milliseconds.
  const PUNCH_MS = 160;

  // Minimum time from one punch to the next, in milliseconds.
  // Longer than PUNCH_MS, so the fist comes back before the next punch.
  // A press during this wait does nothing, so a fast mash cannot punch every frame.
  const PUNCH_COOLDOWN_MS = 340;

  // How many extra pixels the punching fist moves forward.
  const PUNCH_REACH = 20;

  // How far in front of VertiXe's center a punch can hit, in pixels.
  // Just past the stretched fist. A short step, not a long reach.
  const PUNCH_RANGE = 56;

  // Vertical reach of a punch, measured up and down from his center, in pixels.
  // Tall enough for a Rookie standing on the same floor.
  const PUNCH_HIT_HALF_HEIGHT = 28;

  // Punches a Rookie can take. The last one flattens him.
  const ROOKIE_HITS_TO_DEFEAT = 3;

  // How fast a punch shoves a Rookie, in pixels per second.
  const ROOKIE_HIT_KNOCKBACK = 170;

  // How long that shove lasts, in milliseconds. Short, so he does not fly off.
  const ROOKIE_HIT_PUSH_MS = 130;

  // How long a punched Rookie stays bright, in milliseconds.
  const ROOKIE_FLASH_MS = 150;

  // Color of that flash. 0x8be9ff is the same light as the lab windows.
  const ROOKIE_FLASH_COLOR = 0x8be9ff;

  // How long the flatten-and-fade takes, in milliseconds.
  // He cannot hurt VertiXe during this.
  const ROOKIE_DEFEAT_MS = 420;

  // On-screen buttons for tablets. Big enough for a kid's finger, and see-through
  // so the lab still shows behind them. They also respond to a mouse click.
  const TOUCH_BUTTON_SIZE = 100;
  const TOUCH_BUTTON_ALPHA = 0.42;
  const TOUCH_BUTTON_PRESSED_ALPHA = 0.78;
  const TOUCH_BUTTON_GAP = 16;
  const TOUCH_MARGIN_X = 28;
  // Left edge of the left arrow, tight to the side of the screen.
  const TOUCH_CLUSTER_X = 16;
  // How high the buttons sit. Smaller y is higher. Above the floor, so they
  // do not cover VertiXe while he stands on the ground.
  const TOUCH_BUTTON_Y = 300;

  // Width and height of the health bar, in pixels.
  const HEALTH_BAR_WIDTH = 220;
  const HEALTH_BAR_HEIGHT = 20;

  // ------------------------------------------------------------
  // Level size
  // ------------------------------------------------------------

  const VIEW_WIDTH = 960;
  const VIEW_HEIGHT = 540;
  const WORLD_WIDTH = 1860;
  const WORLD_HEIGHT = 540;

  // Top of the floor. Smaller y is higher on the screen.
  const GROUND_TOP = 456;

  const PLAYER_SIZE = 36;
  const FIST_RADIUS = 6;
  const FIST_GAP = 3;
  const FIST_OFFSET = PLAYER_SIZE / 2 + FIST_GAP + FIST_RADIUS;

  const ROOKIE_SIZE = 34;
  const ROOKIE_FIST_RADIUS = 5;
  const ROOKIE_FIST_GAP = 2;
  const ROOKIE_FIST_OFFSET = ROOKIE_SIZE / 2 + ROOKIE_FIST_GAP + ROOKIE_FIST_RADIUS;

  const START_X = 78;
  const START_Y = GROUND_TOP - PLAYER_SIZE / 2;

  const FONT = 'Inter, "Liberation Sans", "DejaVu Sans", sans-serif';

  const HINT_BAR_HEIGHT = 44;

  // x and y are the top-left corner. h runs down toward the floor.
  // Stairs share an edge, so there is no hole to fall into.
  // Shelves are thin, high enough to walk under, and farther apart than VertiXe is wide.
  const SOLIDS = [
    { x: 0, y: GROUND_TOP, w: WORLD_WIDTH, h: WORLD_HEIGHT - GROUND_TOP, color: 0x2c3548, lip: 0x9aa8bc },
    { x: 240, y: 400, w: 220, h: GROUND_TOP - 400, color: 0x46526c, lip: 0xd5deea },
    { x: 460, y: 344, w: 200, h: GROUND_TOP - 344, color: 0x46526c, lip: 0xd5deea },
    { x: 660, y: 288, w: 180, h: GROUND_TOP - 288, color: 0x46526c, lip: 0xd5deea },
    { x: 950, y: 288, w: 170, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true },
    { x: 1240, y: 360, w: 160, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true },
    { x: 1480, y: 304, w: 150, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true }
  ];

  // Where each Rookie starts. It walks the platform under its feet.
  // platformTop uses the same top y as the floors in SOLIDS.
  const ROOKIE_SPOTS = [
    { x: 350, platformTop: 400 },
    { x: 1320, platformTop: 360 },
    { x: 1555, platformTop: 304 }
  ];

  const KEYBOARD_HINT = "Move: Arrows or A and D     Jump: Up, W, Space     Punch: Shift or F";
  const TOUCH_HINT = "Left, Right, Jump, Punch     Keys work too     A Rookie touch knocks you back";

  let player;
  let leftFist;
  let rightFist;
  let shadow;
  let cursors;
  let keyA;
  let keyD;
  let keyW;
  let keySpace;
  let keyF;
  let keyShift;
  let hintText;

  let coyoteTimer = COYOTE_TIME_MS;
  let jumpBufferTimer = 0;
  // True while a jump is still going up, so one press cannot become two jumps in the same hop.
  let jumpIsRising = false;
  let runTime = 0;
  // 1 faces right, -1 faces left. A punch uses the direction he is already facing.
  let facing = 1;
  // Direction locked in when the punch starts, so turning mid-swing does not swap fists.
  let punchFacing = 1;
  let punchTimer = 0;
  let punchCooldown = 0;
  // Set by the Punch button. Cleared on the next update, whether or not the punch starts.
  let punchRequested = false;

  let health = MAX_HEALTH;
  let regenDelay = 0;
  let invincibleTimer = 0;
  let flashTimer = 0;
  let knockbackTimer = 0;

  let healthFill;
  let healthValueText;

  let rookies = [];

  let touchOn = null;
  let touchLeftHeld = false;
  let touchRightHeld = false;
  let touchJumpHeld = false;
  let touchButtons = [];
  const heldPointers = { left: null, right: null, jump: null, punch: null };

  function textureFor(scene, color) {
    const key = "solid-" + color.toString(16);
    if (scene.textures.exists(key)) {
      return key;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(color, 1);
    g.fillRect(0, 0, 8, 8);
    g.generateTexture(key, 8, 8);
    g.destroy();
    return key;
  }

  function drawLab(scene) {
    const wall = scene.add.graphics();
    wall.setDepth(0);

    wall.fillStyle(0x121722, 1);
    wall.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Columns of the skyscraper frame.
    wall.fillStyle(0x0c1018, 1);
    for (let x = 0; x < WORLD_WIDTH; x += 240) {
      wall.fillRect(x, 0, 12, GROUND_TOP);
    }

    // Windows on the back wall. A few of them are lit.
    for (let col = 0; col < 48; col += 1) {
      for (let row = 0; row < 7; row += 1) {
        const x = 26 + col * 38;
        const y = 26 + row * 54;
        if (x > WORLD_WIDTH - 24) {
          continue;
        }
        const lit = (col * 5 + row * 3) % 13 === 0;
        wall.fillStyle(lit ? 0x8be9ff : 0xd5deea, lit ? 0.42 : 0.13);
        wall.fillRect(x, y, 12, 18);
      }
    }

    // A pale vertical light, like a lift shaft.
    wall.fillStyle(0x8be9ff, 0.2);
    wall.fillRect(34, 0, 2, GROUND_TOP);

    wall.fillStyle(0x0c1018, 1);
    wall.fillRect(0, 0, 8, WORLD_HEIGHT);
    wall.fillRect(WORLD_WIDTH - 8, 0, 8, WORLD_HEIGHT);
  }

  function addSolid(scene, group, solid) {
    const block = group.create(
      solid.x + solid.w / 2,
      solid.y + solid.h / 2,
      textureFor(scene, solid.color)
    );
    block.setDisplaySize(solid.w, solid.h);
    block.refreshBody();
    block.setDepth(1);

    // Thin shelves only collide from above, so the edge does not snag him.
    if (solid.oneWay) {
      block.body.checkCollision.left = false;
      block.body.checkCollision.right = false;
      block.body.checkCollision.down = false;
    }

    const lip = scene.add.rectangle(solid.x + solid.w / 2, solid.y + 3, solid.w, 6, solid.lip);
    lip.setDepth(2);

    // A tiny lab light on the corner. Not on the ground strip.
    if (solid.y < GROUND_TOP) {
      const light = scene.add.rectangle(solid.x + 12, solid.y + 3, 10, 6, 0x8be9ff);
      light.setDepth(3);
    }
  }

  function addSigns(scene) {
    const title = scene.add.text(48, 64, "LOBBY LABORATORY", {
      fontFamily: FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#8be9ff"
    });
    title.setDepth(4);

    const note = scene.add.text(48, 94, "Fist punch", {
      fontFamily: FONT,
      fontSize: "16px",
      color: "#c9cfdb"
    });
    note.setDepth(4);

    const bar = scene.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT - HINT_BAR_HEIGHT / 2, VIEW_WIDTH, HINT_BAR_HEIGHT, 0x090b10, 0.78);
    bar.setScrollFactor(0);
    bar.setDepth(20);

    hintText = scene.add.text(20, VIEW_HEIGHT - 32, KEYBOARD_HINT, {
      fontFamily: FONT,
      fontSize: "16px",
      color: "#f4f6fb"
    });
    hintText.setScrollFactor(0);
    hintText.setDepth(21);
  }

  function addHealthBar(scene) {
    const label = scene.add.text(16, 12, "HEALTH", {
      fontFamily: FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#c9d4e4"
    });
    label.setScrollFactor(0);
    label.setDepth(24);

    const barX = 16;
    const barY = 40;
    const back = scene.add.rectangle(
      barX + HEALTH_BAR_WIDTH / 2,
      barY,
      HEALTH_BAR_WIDTH,
      HEALTH_BAR_HEIGHT,
      0x141820,
      0.94
    );
    back.setStrokeStyle(3, 0xd5deea, 0.95);
    back.setScrollFactor(0);
    back.setDepth(24);

    const innerW = HEALTH_BAR_WIDTH - 8;
    const innerH = HEALTH_BAR_HEIGHT - 8;
    healthFill = scene.add.rectangle(barX + 4, barY, innerW, innerH, 0x8be9ff);
    healthFill.setOrigin(0, 0.5);
    healthFill.setScrollFactor(0);
    healthFill.setDepth(25);

    healthValueText = scene.add.text(barX + HEALTH_BAR_WIDTH + 12, barY, String(MAX_HEALTH), {
      fontFamily: FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    healthValueText.setOrigin(0, 0.5);
    healthValueText.setScrollFactor(0);
    healthValueText.setDepth(25);

    updateHealthBar();
  }

  function updateHealthBar() {
    const ratio = Phaser.Math.Clamp(health / MAX_HEALTH, 0, 1);
    const low = ratio <= LOW_HEALTH_FRACTION;
    healthFill.setScale(Math.max(ratio, 0.001), 1);
    healthFill.setFillStyle(low ? 0xffb086 : 0x8be9ff, 1);
    healthValueText.setText(String(Math.round(health)));
    healthValueText.setColor(low ? "#ffb086" : "#f4f6fb");
  }

  // Refill hook. Passive regen uses this. A later file-cabinet chest should call it
  // with a bigger amount so the refill is faster than REGEN_PER_SECOND. No chests yet.
  function heal(amount) {
    if (health <= 0 || amount <= 0) {
      return;
    }
    health = Math.min(MAX_HEALTH, health + amount);
    updateHealthBar();
  }

  function makeRookieTexture(scene) {
    if (scene.textures.exists("rookie")) {
      return;
    }
    const s = ROOKIE_SIZE;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    // Light rim so the gray square reads against the darker platforms.
    g.fillStyle(0x9aa3b5, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0x5c6778, 1);
    g.fillRect(3, 3, s - 6, s - 6);
    // One helmet band. No eyes — squares do not have faces.
    g.fillStyle(0x2c3340, 1);
    g.fillRect(3, 3, s - 6, 8);
    // A lab stripe along the bottom. One bar, not eyes.
    g.fillStyle(0x8be9ff, 1);
    g.fillRect(8, s - 8, s - 16, 3);
    g.generateTexture("rookie", s, s);
    g.destroy();
  }

  function spawnRookie(scene, solids, spot) {
    const sprite = scene.physics.add.sprite(
      spot.x,
      spot.platformTop - ROOKIE_SIZE / 2 - 6,
      "rookie"
    );
    sprite.setCollideWorldBounds(true);
    sprite.setBounce(0);
    sprite.setDrag(0, 0);
    sprite.setMaxVelocity(4000, MAX_FALL_SPEED);
    sprite.setDepth(6);
    scene.physics.add.collider(sprite, solids);

    const shadowEllipse = scene.add.ellipse(spot.x, spot.platformTop, 24, 8, 0x000000, 0.35);
    shadowEllipse.setDepth(4);

    const left = scene.add.circle(0, 0, ROOKIE_FIST_RADIUS, 0xd5dbe6);
    const right = scene.add.circle(0, 0, ROOKIE_FIST_RADIUS, 0xd5dbe6);
    left.setStrokeStyle(2, 0x1c2230);
    right.setStrokeStyle(2, 0x1c2230);
    left.setDepth(5);
    right.setDepth(5);

    rookies.push({
      sprite: sprite,
      left: left,
      right: right,
      shadow: shadowEllipse,
      dir: 1,
      mode: "patrol",
      turnLock: 0,
      runTime: 0,
      hits: 0,
      flash: 0,
      hitPush: 0,
      pushDir: 1,
      defeated: false,
      defeatTime: 0,
      feetY: 0
    });
  }

  function deviceHasTouch(scene) {
    const input = scene.sys.game.device.input;
    if (input && input.touch) {
      return true;
    }
    return typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
  }

  function syncTouchHeld() {
    touchLeftHeld = heldPointers.left !== null;
    touchRightHeld = heldPointers.right !== null;
    touchJumpHeld = heldPointers.jump !== null;
  }

  function releasePointer(id) {
    let changed = false;
    const names = ["left", "right", "jump", "punch"];
    for (let i = 0; i < names.length; i += 1) {
      if (heldPointers[names[i]] === id) {
        heldPointers[names[i]] = null;
        changed = true;
      }
    }
    if (changed) {
      syncTouchHeld();
    }
  }

  function paintTouchButtons() {
    for (let i = 0; i < touchButtons.length; i += 1) {
      const button = touchButtons[i];
      const held = heldPointers[button.kind] !== null;
      button.circle.setFillStyle(0x10141c, held ? TOUCH_BUTTON_PRESSED_ALPHA : TOUCH_BUTTON_ALPHA);
      button.circle.setStrokeStyle(4, 0xf4f6fb, held ? 0.95 : 0.55);
      button.icon.setAlpha(held ? 1 : 0.92);
    }
  }

  function setTouchVisible(on) {
    if (touchOn === on) {
      return;
    }
    touchOn = on;
    for (let i = 0; i < touchButtons.length; i += 1) {
      const button = touchButtons[i];
      button.circle.setVisible(on);
      button.icon.setVisible(on);
      if (on) {
        button.circle.setInteractive();
      } else {
        button.circle.disableInteractive();
        heldPointers[button.kind] = null;
      }
    }
    syncTouchHeld();
    if (hintText) {
      hintText.setText(on ? TOUCH_HINT : KEYBOARD_HINT);
    }
  }

  function arrowTexture(scene, dir) {
    const key = dir < 0 ? "arrow-left" : "arrow-right";
    if (scene.textures.exists(key)) {
      return key;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf4f6fb, 1);
    if (dir < 0) {
      g.fillTriangle(36, 6, 36, 42, 8, 24);
    } else {
      g.fillTriangle(8, 6, 8, 42, 36, 24);
    }
    g.generateTexture(key, 44, 48);
    g.destroy();
    return key;
  }

  function makeTouchButton(scene, x, y, kind) {
    const radius = TOUCH_BUTTON_SIZE / 2;
    const circle = scene.add.circle(x, y, radius, 0x10141c, TOUCH_BUTTON_ALPHA);
    circle.setStrokeStyle(4, 0xf4f6fb, 0.55);
    circle.setScrollFactor(0);
    circle.setDepth(40);

    let icon;
    if (kind === "jump" || kind === "punch") {
      icon = scene.add.text(x, y, kind === "jump" ? "JUMP" : "PUNCH", {
        fontFamily: FONT,
        fontSize: kind === "jump" ? "22px" : "18px",
        fontStyle: "bold",
        color: "#f4f6fb"
      });
      icon.setOrigin(0.5);
    } else {
      icon = scene.add.image(x, y, arrowTexture(scene, kind === "left" ? -1 : 1));
    }
    icon.setScrollFactor(0);
    icon.setDepth(41);
    icon.setAlpha(0.92);
    circle.setVisible(false);
    icon.setVisible(false);

    circle.on("pointerdown", function (pointer) {
      // Left click or a finger. A right-click should not hold the button.
      if (!pointer.wasTouch && pointer.button !== 0) {
        return;
      }
      heldPointers[kind] = pointer.id;
      syncTouchHeld();
      if (kind === "punch") {
        punchRequested = true;
      }
    });

    touchButtons.push({ circle: circle, icon: icon, kind: kind, x: x, y: y });
  }

  function addTouchControls(scene) {
    const radius = TOUCH_BUTTON_SIZE / 2;
    const y = TOUCH_BUTTON_Y;
    const leftX = TOUCH_CLUSTER_X + radius;
    const rightX = leftX + TOUCH_BUTTON_SIZE + TOUCH_BUTTON_GAP;
    // Outer right slot is Jump. Punch sits in the slot just to its left.
    // A gun button can take that slot later.
    const jumpX = VIEW_WIDTH - TOUCH_MARGIN_X - radius;
    const punchX = jumpX - TOUCH_BUTTON_SIZE - TOUCH_BUTTON_GAP;

    makeTouchButton(scene, leftX, y, "left");
    makeTouchButton(scene, rightX, y, "right");
    makeTouchButton(scene, punchX, y, "punch");
    makeTouchButton(scene, jumpX, y, "jump");

    scene.input.addPointer(3);
    scene.input.mouse.disableContextMenu();
    scene.input.on("pointerup", function (pointer) {
      releasePointer(pointer.id);
    });
    scene.input.on("pointerupoutside", function (pointer) {
      releasePointer(pointer.id);
    });
    scene.input.on("pointerdown", function (pointer) {
      if (pointer.wasTouch) {
        setTouchVisible(true);
      }
    });

    setTouchVisible(deviceHasTouch(scene));
  }

  function create() {
    const scene = this;

    drawLab(scene);

    scene.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    scene.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const solids = scene.physics.add.staticGroup();
    for (let i = 0; i < SOLIDS.length; i += 1) {
      addSolid(scene, solids, SOLIDS[i]);
    }

    const body = scene.make.graphics({ x: 0, y: 0, add: false });
    body.fillStyle(0xf4f6fb, 1);
    body.fillRect(0, 0, PLAYER_SIZE, PLAYER_SIZE);
    body.generateTexture("vertixe", PLAYER_SIZE, PLAYER_SIZE);
    body.destroy();

    player = scene.physics.add.sprite(START_X, START_Y, "vertixe");
    player.setCollideWorldBounds(true);
    player.setMaxVelocity(4000, MAX_FALL_SPEED);
    player.setBounce(0);
    player.setDrag(0, 0);
    player.setDepth(8);

    scene.physics.add.collider(player, solids);

    shadow = scene.add.ellipse(START_X, GROUND_TOP, 26, 8, 0x000000, 0.35);
    shadow.setDepth(4);

    // Fists are circles on either side. No face.
    leftFist = scene.add.circle(0, 0, FIST_RADIUS, 0xd5e2f2);
    rightFist = scene.add.circle(0, 0, FIST_RADIUS, 0xd5e2f2);
    leftFist.setStrokeStyle(2, 0x10141e);
    rightFist.setStrokeStyle(2, 0x10141e);
    leftFist.setDepth(7);
    rightFist.setDepth(7);

    makeRookieTexture(scene);
    for (let i = 0; i < ROOKIE_SPOTS.length; i += 1) {
      spawnRookie(scene, solids, ROOKIE_SPOTS[i]);
    }

    cursors = scene.input.keyboard.createCursorKeys();
    const codes = Phaser.Input.Keyboard.KeyCodes;
    keyA = scene.input.keyboard.addKey(codes.A);
    keyD = scene.input.keyboard.addKey(codes.D);
    keyW = scene.input.keyboard.addKey(codes.W);
    keySpace = scene.input.keyboard.addKey(codes.SPACE);
    keyF = scene.input.keyboard.addKey(codes.F);
    keyShift = scene.input.keyboard.addKey(codes.SHIFT);
    scene.input.keyboard.addCapture([
      codes.UP, codes.DOWN, codes.LEFT, codes.RIGHT,
      codes.SPACE, codes.W, codes.A, codes.D,
      codes.F, codes.SHIFT
    ]);

    scene.cameras.main.startFollow(player, true, 0.12, 0.12);
    addSigns(scene);
    addHealthBar(scene);
    addTouchControls(scene);
    placeFists(0, true);
  }

  function onGround() {
    const feet = player.body.blocked.down || player.body.touching.down;
    // Right after a jump the feet can still be touching for a moment.
    return feet && !jumpIsRising;
  }

  function hasFooting(x, feet) {
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (x <= solid.x + 1 || x >= solid.x + solid.w - 1) {
        continue;
      }
      if (Math.abs(feet - solid.y) <= 10) {
        return true;
      }
    }
    return false;
  }

  function rookieGrounded(sprite) {
    if (sprite.body.blocked.down || sprite.body.touching.down) {
      return true;
    }
    return hasFooting(sprite.x, sprite.body.bottom);
  }

  function blockedAhead(sprite, dir) {
    if (dir < 0) {
      return sprite.body.blocked.left || sprite.body.touching.left;
    }
    return sprite.body.blocked.right || sprite.body.touching.right;
  }

  function rookieInView(sprite, margin) {
    const view = sprite.scene.cameras.main.worldView;
    return sprite.x >= view.x - margin &&
      sprite.x <= view.right + margin &&
      sprite.y >= view.y - margin &&
      sprite.y <= view.bottom + margin;
  }

  function punchExtend() {
    if (punchTimer <= 0 || PUNCH_MS <= 0) {
      return 0;
    }
    const t = 1 - punchTimer / PUNCH_MS;
    if (t < 0.35) {
      return t / 0.35;
    }
    return Math.max(0, 1 - (t - 0.35) / 0.65);
  }

  function punchOverlaps(rookie) {
    const sprite = rookie.sprite;
    const dx = (sprite.x - player.x) * punchFacing;
    const nearEdge = dx - ROOKIE_SIZE / 2;
    const farEdge = dx + ROOKIE_SIZE / 2;
    const near = PLAYER_SIZE / 2 - 6;
    const overlapsX = farEdge > near && nearEdge < PUNCH_RANGE;
    const overlapsY = Math.abs(sprite.y - player.y) < PUNCH_HIT_HALF_HEIGHT + ROOKIE_SIZE / 2;
    return overlapsX && overlapsY;
  }

  function startPunch() {
    punchTimer = PUNCH_MS;
    punchCooldown = PUNCH_COOLDOWN_MS;
    punchFacing = facing;
    for (let i = 0; i < rookies.length; i += 1) {
      const rookie = rookies[i];
      if (rookie.defeated) {
        continue;
      }
      if (punchOverlaps(rookie)) {
        hitRookie(rookie);
      }
    }
  }

  function hitRookie(rookie) {
    rookie.hits += 1;
    rookie.flash = ROOKIE_FLASH_MS;
    if (rookie.hits >= ROOKIE_HITS_TO_DEFEAT) {
      beginDefeat(rookie);
      return;
    }
    const away = rookie.sprite.x >= player.x ? 1 : -1;
    rookie.hitPush = ROOKIE_HIT_PUSH_MS;
    rookie.pushDir = away;
    rookie.sprite.setVelocityX(away * ROOKIE_HIT_KNOCKBACK);
  }

  function beginDefeat(rookie) {
    rookie.defeated = true;
    rookie.defeatTime = 0;
    rookie.hitPush = 0;
    rookie.feetY = rookie.sprite.body.bottom;
    rookie.sprite.setVelocity(0, 0);
    rookie.sprite.body.enable = false;
  }

  function updateDefeat(rookie, delta) {
    rookie.defeatTime += delta;
    const t = ROOKIE_DEFEAT_MS <= 0 ? 1 : Math.min(1, rookie.defeatTime / ROOKIE_DEFEAT_MS);
    const squash = 1 - t * 0.88;
    const widen = 1 + t * 0.4;
    const alpha = 1 - t;
    const sprite = rookie.sprite;
    sprite.setScale(widen, squash);
    sprite.y = rookie.feetY - (ROOKIE_SIZE / 2) * squash;
    sprite.setAlpha(alpha);
    if (t < 0.22) {
      sprite.setTintFill(ROOKIE_FLASH_COLOR);
    } else {
      sprite.clearTint();
    }
    const fistScaleY = Math.max(0.15, squash);
    rookie.left.setPosition(sprite.x - ROOKIE_FIST_OFFSET * widen, sprite.y);
    rookie.right.setPosition(sprite.x + ROOKIE_FIST_OFFSET * widen, sprite.y);
    rookie.left.setScale(widen, fistScaleY);
    rookie.right.setScale(widen, fistScaleY);
    rookie.left.setAlpha(alpha);
    rookie.right.setAlpha(alpha);
    if (t < 0.22) {
      rookie.left.setFillStyle(ROOKIE_FLASH_COLOR, 1);
      rookie.right.setFillStyle(ROOKIE_FLASH_COLOR, 1);
    } else {
      rookie.left.setFillStyle(0xd5dbe6, 1);
      rookie.right.setFillStyle(0xd5dbe6, 1);
    }
    rookie.shadow.setPosition(sprite.x, rookie.feetY + 3);
    rookie.shadow.setScale(widen, 1);
    rookie.shadow.setAlpha(0.35 * alpha);
    return t >= 1;
  }

  function destroyRookie(rookie) {
    rookie.sprite.destroy();
    rookie.left.destroy();
    rookie.right.destroy();
    rookie.shadow.destroy();
  }

  function paintRookieFlash(rookie) {
    if (rookie.flash > 0) {
      rookie.sprite.setTintFill(ROOKIE_FLASH_COLOR);
      rookie.left.setFillStyle(ROOKIE_FLASH_COLOR, 1);
      rookie.right.setFillStyle(ROOKIE_FLASH_COLOR, 1);
      return;
    }
    rookie.sprite.clearTint();
    rookie.left.setFillStyle(0xd5dbe6, 1);
    rookie.right.setFillStyle(0xd5dbe6, 1);
  }

  function updateRookie(rookie, delta) {
    const sprite = rookie.sprite;
    const grounded = rookieGrounded(sprite);
    if (rookie.turnLock > 0) {
      rookie.turnLock -= delta;
    }
    if (rookie.flash > 0) {
      rookie.flash = Math.max(0, rookie.flash - delta);
    }

    const margin = rookie.mode === "chase" ? ROOKIE_CHASE_MARGIN : 0;
    const sees = rookieInView(sprite, margin);
    rookie.mode = sees ? "chase" : "patrol";

    const speed = BASE_RUN_SPEED * (rookie.mode === "chase" ? ROOKIE_SPEED : ROOKIE_PATROL_SPEED);

    if (rookie.mode === "chase") {
      const dx = player.x - sprite.x;
      if (Math.abs(dx) > 4) {
        rookie.dir = dx > 0 ? 1 : -1;
      }
    }

    if (rookie.hitPush > 0) {
      rookie.hitPush -= delta;
      const dir = rookie.pushDir;
      const probeX = sprite.x + dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const edge = !grounded || !hasFooting(probeX, sprite.body.bottom) || blockedAhead(sprite, dir);
      if (edge || rookie.hitPush <= 0) {
        sprite.setVelocityX(0);
        rookie.hitPush = 0;
      } else {
        sprite.setVelocityX(dir * ROOKIE_HIT_KNOCKBACK);
      }
    } else if (!grounded) {
      // Stay put in the air so a Rookie cannot walk off its platform.
      sprite.setVelocityX(0);
    } else {
      const probeX = sprite.x + rookie.dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const edge = !hasFooting(probeX, sprite.body.bottom) || blockedAhead(sprite, rookie.dir);
      if (rookie.mode === "chase") {
        sprite.setVelocityX(edge ? 0 : rookie.dir * speed);
      } else if (edge) {
        if (rookie.turnLock <= 0) {
          rookie.dir *= -1;
          rookie.turnLock = 200;
        }
        sprite.setVelocityX(rookie.dir * speed);
      } else {
        sprite.setVelocityX(rookie.dir * speed);
      }
    }

    const moving = grounded && Math.abs(sprite.body.velocity.x) > 10;
    let bob = 0;
    if (moving) {
      rookie.runTime += delta;
      bob = Math.sin(rookie.runTime / 90) * 3;
    } else if (!grounded) {
      bob = -3;
    } else {
      rookie.runTime = 0;
    }

    const lean = rookie.dir * 2;
    rookie.left.setPosition(sprite.x - ROOKIE_FIST_OFFSET + lean, sprite.y + bob);
    rookie.right.setPosition(sprite.x + ROOKIE_FIST_OFFSET + lean, sprite.y - bob);
    rookie.shadow.setPosition(sprite.x, sprite.y + ROOKIE_SIZE / 2 + 3);
    rookie.shadow.setScale(grounded ? 1 : 0.55, grounded ? 1 : 0.7);
    rookie.shadow.setAlpha(grounded ? 0.4 : 0.16);
    paintRookieFlash(rookie);
  }

  function squaresTouch() {
    const pad = FIST_GAP + FIST_RADIUS + ROOKIE_FIST_GAP + ROOKIE_FIST_RADIUS;
    const halfW = (PLAYER_SIZE + ROOKIE_SIZE) / 2 + pad;
    const halfH = (PLAYER_SIZE + ROOKIE_SIZE) / 2;
    for (let i = 0; i < rookies.length; i += 1) {
      if (rookies[i].defeated) {
        continue;
      }
      const sprite = rookies[i].sprite;
      if (Math.abs(player.x - sprite.x) < halfW && Math.abs(player.y - sprite.y) < halfH) {
        return sprite.x;
      }
    }
    return null;
  }

  function hurt(fromX) {
    if (invincibleTimer > 0) {
      return;
    }
    health = Math.max(0, health - ROOKIE_DAMAGE);
    regenDelay = REGEN_DELAY_MS;
    updateHealthBar();
    if (health <= 0) {
      respawn();
      return;
    }
    invincibleTimer = INVINCIBLE_MS;
    flashTimer = INVINCIBLE_MS;
    const away = player.x < fromX ? -1 : 1;
    player.x += away * 8;
    player.setVelocity(away * KNOCKBACK_SPEED, KNOCKBACK_LIFT);
    knockbackTimer = KNOCKBACK_MS;
    coyoteTimer = 0;
    jumpIsRising = true;
  }

  function resetMotion() {
    knockbackTimer = 0;
    jumpIsRising = false;
    jumpBufferTimer = 0;
    coyoteTimer = COYOTE_TIME_MS;
    punchTimer = 0;
    punchCooldown = 0;
    player.setVelocity(0, 0);
  }

  function respawn() {
    health = MAX_HEALTH;
    regenDelay = 0;
    invincibleTimer = SPAWN_GRACE_MS;
    flashTimer = 0;
    player.setPosition(START_X, START_Y);
    player.setAlpha(1);
    leftFist.setAlpha(1);
    rightFist.setAlpha(1);
    resetMotion();
    updateHealthBar();
  }

  function applyFallGravity() {
    if (player.body.velocity.y > 0) {
      player.body.setGravityY(FALL_GRAVITY - GRAVITY);
    } else {
      player.body.setGravityY(0);
    }
  }

  function releaseStuckPointers(scene) {
    const pointers = scene.input.manager.pointers;
    const names = ["left", "right", "jump", "punch"];
    let changed = false;
    for (let i = 0; i < names.length; i += 1) {
      const id = heldPointers[names[i]];
      if (id === null) {
        continue;
      }
      let stillDown = false;
      for (let p = 0; p < pointers.length; p += 1) {
        const pointer = pointers[p];
        if (pointer && pointer.id === id && pointer.isDown) {
          stillDown = true;
        }
      }
      if (!stillDown) {
        heldPointers[names[i]] = null;
        changed = true;
      }
    }
    if (changed) {
      syncTouchHeld();
    }
  }

  function update(time, delta) {
    releaseStuckPointers(this);

    const runSpeed = BASE_RUN_SPEED * VERTIXE_SPEED;
    const left = cursors.left.isDown || keyA.isDown || touchLeftHeld;
    const right = cursors.right.isDown || keyD.isDown || touchRightHeld;

    if (left && !right) {
      facing = -1;
    } else if (right && !left) {
      facing = 1;
    }

    if (knockbackTimer > 0) {
      knockbackTimer -= delta;
    } else if (left && !right) {
      player.setVelocityX(-runSpeed);
    } else if (right && !left) {
      player.setVelocityX(runSpeed);
    } else {
      player.setVelocityX(0);
    }

    // Clear this before the ground check. Landing sets velocity.y to 0,
    // and the jump buffer still needs that landing frame to count.
    if (player.body.velocity.y >= 0) {
      jumpIsRising = false;
    }

    const grounded = onGround();

    // Coyote time: just walked off a ledge, but a jump still counts briefly.
    if (grounded) {
      coyoteTimer = COYOTE_TIME_MS;
    } else {
      coyoteTimer = Math.max(0, coyoteTimer - delta);
    }

    // Holding jump (key or button) keeps the buffer full, so he hops again
    // on each landing. Releasing starts the countdown, so a tap just before
    // landing still counts. He does not have to release between jumps.
    const jumpHeld = cursors.up.isDown || keyW.isDown || keySpace.isDown || touchJumpHeld;
    if (jumpHeld) {
      jumpBufferTimer = JUMP_BUFFER_MS;
    } else {
      jumpBufferTimer = Math.max(0, jumpBufferTimer - delta);
    }

    if (jumpBufferTimer > 0 && coyoteTimer > 0) {
      player.setVelocityY(JUMP_VELOCITY);
      jumpBufferTimer = 0;
      coyoteTimer = 0;
      jumpIsRising = true;
    }

    const punchPressed =
      Phaser.Input.Keyboard.JustDown(keyF) ||
      Phaser.Input.Keyboard.JustDown(keyShift) ||
      punchRequested;
    punchRequested = false;

    if (punchTimer > 0) {
      punchTimer = Math.max(0, punchTimer - delta);
    }
    if (punchCooldown > 0) {
      punchCooldown = Math.max(0, punchCooldown - delta);
    }
    if (punchPressed && punchCooldown <= 0) {
      startPunch();
    }

    let i = 0;
    while (i < rookies.length) {
      const rookie = rookies[i];
      if (rookie.defeated) {
        if (updateDefeat(rookie, delta)) {
          destroyRookie(rookie);
          rookies.splice(i, 1);
          continue;
        }
      } else {
        updateRookie(rookie, delta);
      }
      i += 1;
    }

    const hitX = squaresTouch();
    if (hitX !== null) {
      hurt(hitX);
    }

    applyFallGravity();

    if (player.y > WORLD_HEIGHT + PLAYER_SIZE) {
      player.setPosition(START_X, START_Y);
      resetMotion();
    }

    if (regenDelay > 0) {
      regenDelay = Math.max(0, regenDelay - delta);
    } else if (health > 0 && health < MAX_HEALTH) {
      heal(REGEN_PER_SECOND * delta / 1000);
    }

    if (invincibleTimer > 0) {
      invincibleTimer = Math.max(0, invincibleTimer - delta);
    }
    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - delta);
    }

    placeFists(delta, onGround());

    const blink = flashTimer > 0 && Math.floor(time / FLASH_MS) % 2 === 0;
    const alpha = blink ? 0.28 : 1;
    player.setAlpha(alpha);
    leftFist.setAlpha(alpha);
    rightFist.setAlpha(alpha);

    paintTouchButtons();
  }

  function placeFists(delta, grounded) {
    const moving = grounded && Math.abs(player.body.velocity.x) > 10;
    let bob = 0;

    if (moving) {
      runTime += delta;
      bob = Math.sin(runTime / 70) * 4;
    } else if (!grounded) {
      bob = -4;
    } else {
      runTime = 0;
    }

    const y = player.y;
    let leftX = player.x - FIST_OFFSET;
    let rightX = player.x + FIST_OFFSET;
    const extend = punchExtend();
    leftFist.setScale(1);
    rightFist.setScale(1);
    leftFist.setFillStyle(0xd5e2f2, 1);
    rightFist.setFillStyle(0xd5e2f2, 1);
    if (extend > 0) {
      if (punchFacing < 0) {
        leftX -= PUNCH_REACH * extend;
        leftFist.setScale(1 + 0.35 * extend);
        leftFist.setFillStyle(0xffffff, 1);
        leftFist.setDepth(9);
        rightFist.setDepth(7);
      } else {
        rightX += PUNCH_REACH * extend;
        rightFist.setScale(1 + 0.35 * extend);
        rightFist.setFillStyle(0xffffff, 1);
        rightFist.setDepth(9);
        leftFist.setDepth(7);
      }
    } else {
      leftFist.setDepth(7);
      rightFist.setDepth(7);
    }
    leftFist.setPosition(leftX, y + bob);
    rightFist.setPosition(rightX, y - bob);

    shadow.setPosition(player.x, player.y + PLAYER_SIZE / 2 + 3);
    shadow.setScale(grounded ? 1 : 0.55, grounded ? 1 : 0.7);
    shadow.setAlpha(grounded ? 0.4 : 0.16);
  }

  const config = {
    type: Phaser.AUTO,
    parent: "game",
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: "#090b10",
    banner: false,
    audio: { noAudio: true },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { y: GRAVITY },
        debug: SHOW_HITBOXES
      }
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: {
      create: create,
      update: update
    }
  };

  new Phaser.Game(config);
})();
