// VertiXe lobby test.
// A white square with two fists. He can run, jump, punch, and — once he finds it —
// fire the Black Cube Gun. Gray Rookie Squares patrol, chase, and pace again if they
// get stuck. File cabinets open when he punches them. A kitten is hiding somewhere.
// Open index.html to play.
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
  // These numbers change how VertiXe, his punch, the gun, the Rookies,
  // the cabinets, the kitten, and the buttons feel.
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
  // Height grows with speed times speed. This is about 30% higher than the
  // old -540 hop, because -540 * sqrt(1.3) is about -616.
  // Gravity stays the same, so the hop is taller and still snappy.
  const JUMP_VELOCITY = -616;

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

  // If a chasing Rookie cannot take a step toward VertiXe for this long,
  // it gives up and patrols back and forth until the path is open again.
  // 1000 is one second. Bigger means it stares at the ledge longer.
  const ROOKIE_STUCK_MS = 1000;

  // How close, in pixels, their feet must be for a Rookie to decide it can
  // walk over to VertiXe. A step taller than this is "I can't reach him."
  const ROOKIE_REACH_SLACK = 20;

  // Hit points. The bar at the top of the screen shows this.
  const MAX_HEALTH = 100;

  // Lost when a Rookie Square touches VertiXe.
  const ROOKIE_DAMAGE = 20;

  // The bar turns warm when health is at or below this fraction of MAX_HEALTH.
  const LOW_HEALTH_FRACTION = 0.4;

  // Wait this long after a hit before health starts coming back.
  const REGEN_DELAY_MS = 2000;

  // Hit points restored per second, once the delay has passed.
  // 1 is a slow refill. A healing cabinet calls heal() for a bigger burst.
  const REGEN_PER_SECOND = 1;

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
  // Tall enough for a Rookie or a file cabinet on the same floor.
  const PUNCH_HIT_HALF_HEIGHT = 28;

  // Punches and cube shots share this count. Three of either flattens a Rookie.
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

  // File cabinet size, in pixels. Punch one to open it. Each opens once.
  const CABINET_W = 40;
  const CABINET_H = 52;

  // A healing cabinet restores a random amount in this range, and never past MAX_HEALTH.
  const HEAL_CABINET_MIN = 5;
  const HEAL_CABINET_MAX = 60;

  // Shots the Black Cube Gun can hold. The HUD shows ammo / MAX_AMMO.
  const MAX_AMMO = 16;

  // How long VertiXe must wait between cube shots, in milliseconds.
  // Holding E (or the Fire button) keeps firing at this pace.
  // 240 is quick, but the clip still runs out if he sprays.
  const FIRE_COOLDOWN_MS = 240;

  // The cube itself. Speed is pixels per second. Life is how long it flies.
  const CUBE_SIZE = 12;
  const CUBE_SPEED = 520;
  const CUBE_LIFE_MS = 650;

  // Chance, from 0 to 1, that a defeated Rookie drops ammo.
  // 0.5 means half of them. 1 would be every Rookie. 0 would be none.
  // Drops start only after VertiXe has the gun.
  const ROOKIE_AMMO_DROP_CHANCE = 0.5;

  // Shots in one drop. Picking it up will not go past MAX_AMMO.
  const ROOKIE_AMMO_DROP_AMOUNT = 4;

  // Size of that little ammo cube on the ground.
  const AMMO_PICKUP_SIZE = 14;

  // Secret points for finding the kitten. Added to secretScore one time.
  const KITTEN_BONUS = 500;

  // How long the kitten's speech bubble stays up, in milliseconds.
  // Long enough for a short sentence.
  const KITTEN_TALK_MS = 2100;

  // How fast the kitten runs off toward the lift, in pixels per second.
  // Faster than VertiXe, so it actually gets away.
  const KITTEN_RUN_SPEED = 420;

  // Silly lines. The kitten says one at random. Keep them kind.
  const KITTEN_LINES = [
    "I'd like a treat.",
    "Is that a laser pointer?",
    "I knocked your cup off the table. You're welcome.",
    "This shelf is mine. You may visit.",
    "I was napping. Five more minutes.",
    "Follow the lift. I'll get there first."
  ];

  // How long a floating "+23 HP" stays on screen, in milliseconds.
  const FLOAT_TEXT_MS = 800;

  // How loud the blips are. 0 is silent. 0.2 is a quiet game. 1 is very loud.
  // The M key and the speaker button can mute without changing this.
  const SOUND_VOLUME = 0.2;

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
  //
  // The view is the screen. The world is bigger, and the camera follows VertiXe.
  // A full jump reaches about 112 pixels up. Keep a step under about 100.
  // ------------------------------------------------------------

  const VIEW_WIDTH = 960;
  const VIEW_HEIGHT = 540;
  const WORLD_WIDTH = 4480;
  const WORLD_HEIGHT = 1200;

  // Top of the floor. Smaller y is higher on the screen.
  const GROUND_TOP = 1020;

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

  const HINT_BAR_HEIGHT = 58;

  // x and y are the top-left corner. h runs down toward the floor.
  // Full blocks reach the ground and must be jumped. Thin oneWay shelves
  // can be jumped through from below, and Rookies will not leave them.
  const SOLIDS = [
    { x: 0, y: GROUND_TOP, w: WORLD_WIDTH, h: WORLD_HEIGHT - GROUND_TOP, color: 0x2c3548, lip: 0x9aa8bc },

    // First two steps. The gun cabinet sits on the higher one. Rises: 84, then 88.
    { x: 300, y: 936, w: 220, h: GROUND_TOP - 936, color: 0x46526c, lip: 0xd5deea },
    { x: 540, y: 848, w: 210, h: GROUND_TOP - 848, color: 0x46526c, lip: 0xd5deea },

    // A low step (72) and a shelf a Rookie cannot climb down from.
    { x: 860, y: 948, w: 130, h: GROUND_TOP - 948, color: 0x46526c, lip: 0xd5deea },
    { x: 1020, y: 868, w: 220, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true },

    // Middle stairs. Rises: 88, then 88. The side shelf is a separate ledge.
    { x: 1560, y: 932, w: 200, h: GROUND_TOP - 932, color: 0x46526c, lip: 0xd5deea },
    { x: 1800, y: 844, w: 190, h: GROUND_TOP - 844, color: 0x46526c, lip: 0xd5deea },
    { x: 2080, y: 860, w: 170, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true },

    // Short pillar. VertiXe hops it. A Rookie on the ground cannot.
    { x: 2360, y: 968, w: 64, h: GROUND_TOP - 968, color: 0x46526c, lip: 0xd5deea },

    // Taller climb. The first rise is 90, which the old shorter hop could not clear. Then 88, then 88.
    { x: 2680, y: 930, w: 200, h: GROUND_TOP - 930, color: 0x46526c, lip: 0xd5deea },
    { x: 2920, y: 842, w: 180, h: GROUND_TOP - 842, color: 0x46526c, lip: 0xd5deea },
    { x: 3140, y: 754, w: 200, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true },

    // Quiet shelf up and back from that high ledge. Easy to walk past.
    { x: 2920, y: 668, w: 150, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true },

    // Last stairs, then a high ledge with one more Rookie.
    { x: 3520, y: 936, w: 170, h: GROUND_TOP - 936, color: 0x46526c, lip: 0xd5deea },
    { x: 3740, y: 848, w: 160, h: GROUND_TOP - 848, color: 0x46526c, lip: 0xd5deea },
    { x: 3920, y: 960, w: 110, h: GROUND_TOP - 960, color: 0x46526c, lip: 0xd5deea },
    { x: 4040, y: 900, w: 200, h: 22, color: 0x46526c, lip: 0xd5deea, oneWay: true }
  ];

  // Where each Rookie starts. It walks the platform under its feet.
  // platformTop uses the same top y as the floors in SOLIDS.
  const ROOKIE_SPOTS = [
    { x: 400, platformTop: 936 },
    { x: 1130, platformTop: 868 },
    { x: 1890, platformTop: 844 },
    { x: 2160, platformTop: 860 },
    { x: 2160, platformTop: GROUND_TOP },
    { x: 3240, platformTop: 754 },
    { x: 4140, platformTop: 900 }
  ];

  // kind is "heal", "gun", or "ammo".
  // Heal cabinets pick a random number from HEAL_CABINET_MIN to HEAL_CABINET_MAX.
  // ammo is how many shots a gun or ammo cabinet adds, and it will not pass MAX_AMMO.
  // The gun is early, up the first steps. Ammo is a little later, on the ground.
  const CABINETS = [
    { x: 180, platformTop: GROUND_TOP, kind: "heal" },
    { x: 640, platformTop: 848, kind: "gun", ammo: 8 },
    { x: 1280, platformTop: GROUND_TOP, kind: "ammo", ammo: 8 },
    { x: 1660, platformTop: 932, kind: "heal" },
    { x: 3010, platformTop: 842, kind: "heal" },
    { x: 3820, platformTop: 848, kind: "heal" }
  ];

  // Where the kitten sits. x is the center. platformTop is the shelf it stands on.
  const KITTEN_SPOT = { x: 2990, platformTop: 668 };

  const KEYBOARD_HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Punch: Shift or F (opens cabinets)\nFire: hold E     Mute: M";
  const TOUCH_HINT = "Left, Right, Punch, Jump, Fire     Punch opens cabinets     Mute: M\nKeys work too: Arrows or WASD, Shift or F, hold E";

  let player;
  let leftFist;
  let rightFist;
  let shadow;
  let gunBadge;
  let cursors;
  let keyA;
  let keyD;
  let keyW;
  let keySpace;
  let keyF;
  let keyShift;
  let keyE;
  let keyM;
  let hintText;

  let coyoteTimer = COYOTE_TIME_MS;
  let jumpBufferTimer = 0;
  // True while a jump is still going up, so one press cannot become two jumps in the same hop.
  let jumpIsRising = false;
  let runTime = 0;
  // 1 faces right, -1 faces left. A punch and a shot use the direction he is already facing.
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
  let cabinets = [];
  let shots = [];
  let pickups = [];

  let hasGun = false;
  let ammo = 0;
  let fireCooldown = 0;
  let gunIcon;
  let ammoText;

  // Secret points. The kitten adds KITTEN_BONUS once.
  let secretScore = 0;
  let kitten = null;

  let audioCtx = null;
  let muted = false;
  let speakerIcon = null;

  let touchOn = null;
  let touchLeftHeld = false;
  let touchRightHeld = false;
  let touchJumpHeld = false;
  let touchFireHeld = false;
  let touchButtons = [];
  const heldPointers = { left: null, right: null, jump: null, punch: null, fire: null };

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

  function preload() {
    this.load.image("hen-sit", "../assets/henfish-sitting.webp");
    this.load.image("hen-run", "../assets/henfish-pounce.webp");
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
    const cols = Math.ceil(WORLD_WIDTH / 38);
    const rows = Math.ceil(GROUND_TOP / 54);
    for (let col = 0; col < cols; col += 1) {
      for (let row = 0; row < rows; row += 1) {
        const x = 26 + col * 38;
        const y = 26 + row * 54;
        if (x > WORLD_WIDTH - 24 || y > GROUND_TOP - 30) {
          continue;
        }
        const lit = (col * 5 + row * 3) % 13 === 0;
        wall.fillStyle(lit ? 0x8be9ff : 0xd5deea, lit ? 0.42 : 0.13);
        wall.fillRect(x, y, 12, 18);
      }
    }

    // Pale vertical lights, like lift shafts.
    wall.fillStyle(0x8be9ff, 0.2);
    wall.fillRect(34, 0, 2, GROUND_TOP);
    wall.fillRect(WORLD_WIDTH - 120, 0, 2, GROUND_TOP);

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

  function addLiftDoor(scene) {
    const x = WORLD_WIDTH - 86;
    const doorH = 128;
    const doorW = 58;
    const g = scene.add.graphics();
    g.setDepth(3);
    g.fillStyle(0x0c1018, 1);
    g.fillRect(x, GROUND_TOP - doorH, doorW, doorH);
    g.lineStyle(3, 0x8be9ff, 0.85);
    g.strokeRect(x, GROUND_TOP - doorH, doorW, doorH);
    g.lineStyle(2, 0x8be9ff, 0.45);
    g.lineBetween(x + doorW / 2, GROUND_TOP - doorH, x + doorW / 2, GROUND_TOP);
    const label = scene.add.text(x + doorW / 2, GROUND_TOP - doorH - 16, "LIFT", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#8be9ff"
    });
    label.setOrigin(0.5, 1);
    label.setDepth(4);
  }

  function addSigns(scene) {
    // Placed in the starting view. The camera sits low because the lab is tall.
    const title = scene.add.text(48, 790, "LOBBY LABORATORY", {
      fontFamily: FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#8be9ff"
    });
    title.setDepth(4);

    const note = scene.add.text(48, 822, "Punch a file cabinet", {
      fontFamily: FONT,
      fontSize: "16px",
      color: "#c9cfdb"
    });
    note.setDepth(4);

    const bar = scene.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT - HINT_BAR_HEIGHT / 2, VIEW_WIDTH, HINT_BAR_HEIGHT, 0x090b10, 0.78);
    bar.setScrollFactor(0);
    bar.setDepth(20);

    hintText = scene.add.text(16, VIEW_HEIGHT - HINT_BAR_HEIGHT + 8, KEYBOARD_HINT, {
      fontFamily: FONT,
      fontSize: "15px",
      color: "#f4f6fb",
      lineSpacing: 4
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

  function makeGunIcon(scene) {
    if (scene.textures.exists("gun-icon")) {
      return;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    // Light metal, so the little gun shows up on the dark bar.
    g.fillStyle(0xd5deea, 1);
    g.fillRect(1, 5, 20, 6);
    g.fillRect(5, 10, 5, 7);
    g.fillStyle(0x141820, 1);
    g.fillRect(15, 7, 4, 2);
    g.fillStyle(0x8be9ff, 1);
    g.fillRect(3, 7, 3, 2);
    g.generateTexture("gun-icon", 24, 18);
    g.destroy();
  }

  function addAmmoHud(scene) {
    makeGunIcon(scene);
    gunIcon = scene.add.image(16, 74, "gun-icon");
    gunIcon.setOrigin(0, 0.5);
    gunIcon.setScrollFactor(0);
    gunIcon.setDepth(25);
    gunIcon.setVisible(false);

    ammoText = scene.add.text(48, 74, "0 / " + MAX_AMMO, {
      fontFamily: FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    ammoText.setOrigin(0, 0.5);
    ammoText.setScrollFactor(0);
    ammoText.setDepth(25);
    ammoText.setVisible(false);
  }

  function updateAmmoHud() {
    if (!ammoText) {
      return;
    }
    ammoText.setText(ammo + " / " + MAX_AMMO);
    ammoText.setColor(ammo <= 0 ? "#ffb086" : "#f4f6fb");
  }

  function showAmmoHud() {
    if (gunIcon) {
      gunIcon.setVisible(true);
    }
    if (ammoText) {
      ammoText.setVisible(true);
    }
    updateAmmoHud();
  }

  function updateHealthBar() {
    const ratio = Phaser.Math.Clamp(health / MAX_HEALTH, 0, 1);
    const low = ratio <= LOW_HEALTH_FRACTION;
    healthFill.setScale(Math.max(ratio, 0.001), 1);
    healthFill.setFillStyle(low ? 0xffb086 : 0x8be9ff, 1);
    healthValueText.setText(String(Math.round(health)));
    healthValueText.setColor(low ? "#ffb086" : "#f4f6fb");
  }

  // Refill hook. Passive regen uses this. Cabinets call it with a bigger amount.
  // Returns how many points were actually added (0 if he was already full).
  function heal(amount) {
    if (health <= 0 || amount <= 0) {
      return 0;
    }
    const before = health;
    health = Math.min(MAX_HEALTH, health + amount);
    updateHealthBar();
    return health - before;
  }

  function addAmmo(amount) {
    if (amount <= 0) {
      return 0;
    }
    const before = ammo;
    ammo = Math.min(MAX_AMMO, ammo + amount);
    if (hasGun) {
      updateAmmoHud();
    }
    return ammo - before;
  }

  function grantGun(startAmmo) {
    const first = !hasGun;
    hasGun = true;
    if (gunBadge) {
      gunBadge.setVisible(true);
    }
    if (first) {
      showAmmoHud();
      applyTouchVisibility();
    }
    return addAmmo(startAmmo);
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

  function makeCabinetTextures(scene) {
    if (scene.textures.exists("cabinet")) {
      return;
    }
    const w = CABINET_W;
    const h = CABINET_H;
    const closed = scene.make.graphics({ x: 0, y: 0, add: false });
    paintCabinet(closed, 0, w, h, false);
    closed.generateTexture("cabinet", w, h);
    closed.destroy();

    // Extra space above the body so the open drawer can show a sheet of paper.
    const opened = scene.make.graphics({ x: 0, y: 0, add: false });
    paintCabinet(opened, 14, w, h, true);
    opened.generateTexture("cabinet-open", w, h + 14);
    opened.destroy();
  }

  function paintCabinet(g, topPad, w, h, open) {
    const y0 = topPad;
    g.fillStyle(0x3c4658, 1);
    g.fillRect(0, y0, w, h);
    g.fillStyle(0x6e788c, 1);
    g.fillRect(2, y0 + 2, w - 4, h - 6);
    g.fillStyle(0xd5deea, 1);
    g.fillRect(2, y0 + 2, w - 4, 4);

    const drawerTop = y0 + 10;
    const dh = 12;
    for (let i = 0; i < 3; i += 1) {
      const y = drawerTop + i * (dh + 2);
      const pull = open && i === 0 ? -8 : 0;
      if (open && i === 0) {
        g.fillStyle(0x1c2230, 1);
        g.fillRect(6, y, w - 12, dh);
      }
      g.fillStyle(i === 1 ? 0x8d98ab : 0x9aa6b8, 1);
      g.fillRect(5, y + pull, w - 10, dh);
      g.fillStyle(0x2c3548, 1);
      g.fillRect(5, y + pull, w - 10, 1);
      g.fillStyle(0x8be9ff, 1);
      g.fillRect(w / 2 - 5, y + pull + 5, 10, 3);
    }

    if (open) {
      // Paper above the cabinet, coming out of the top drawer.
      g.fillStyle(0xf4f6fb, 1);
      g.fillRect(10, 1, 16, 16);
      g.fillStyle(0x8be9ff, 1);
      g.fillRect(12, 5, 10, 2);
      g.fillRect(12, 9, 7, 2);
    }

    g.fillStyle(0x1c2230, 1);
    g.fillRect(4, y0 + h - 4, 6, 4);
    g.fillRect(w - 10, y0 + h - 4, 6, 4);
  }

  function spawnCabinet(scene, spec) {
    const sprite = scene.add.image(spec.x, spec.platformTop, "cabinet");
    // Bottom of the picture sits on the platform, so an open cabinet can grow upward.
    sprite.setOrigin(0.5, 1);
    sprite.setDepth(5);
    sprite.setName("cabinet");
    sprite.setData("kind", spec.kind);
    sprite.setData("ammo", spec.ammo || 0);
    sprite.setData("opened", false);
    cabinets.push(sprite);
  }

  function makeShapeKitten(scene) {
    if (scene.textures.exists("kitten-sit")) {
      return;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf4f6fb, 1);
    g.fillRoundedRect(8, 22, 28, 22, 8);
    g.fillCircle(14, 40, 5);
    g.fillCircle(30, 40, 5);
    g.fillStyle(0x1c2230, 1);
    g.fillCircle(22, 16, 12);
    g.fillTriangle(10, 10, 16, 2, 18, 14);
    g.fillTriangle(26, 14, 28, 2, 34, 10);
    g.fillStyle(0xf2b6c6, 1);
    g.fillTriangle(12, 10, 16, 5, 17, 12);
    g.fillTriangle(27, 12, 28, 5, 32, 10);
    g.fillStyle(0x37d67a, 1);
    g.fillCircle(18, 16, 2);
    g.fillCircle(26, 16, 2);
    g.fillStyle(0xf4a6b8, 1);
    g.fillCircle(22, 20, 1.5);
    g.generateTexture("kitten-sit", 44, 48);
    g.destroy();
  }

  function addKitten(scene) {
    makeShapeKitten(scene);
    const x = KITTEN_SPOT.x;
    const y = KITTEN_SPOT.platformTop;
    const key = scene.textures.exists("hen-sit") ? "hen-sit" : "kitten-sit";
    const sprite = scene.add.image(x, y, key);
    sprite.setOrigin(0.5, 1);
    sprite.setName("kitten");
    sprite.setDepth(8);
    if (key === "hen-sit") {
      sprite.setDisplaySize(44, 66);
    } else {
      sprite.setDisplaySize(44, 48);
    }
    const shadowEllipse = scene.add.ellipse(x, y + 2, 26, 8, 0x000000, 0.35);
    shadowEllipse.setDepth(4);
    kitten = {
      sprite: sprite,
      shadow: shadowEllipse,
      state: "sit",
      timer: 0,
      baseY: y,
      bubble: null,
      label: null
    };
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
      feetY: 0,
      stuckMs: 0,
      gaveUp: false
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
    touchFireHeld = heldPointers.fire !== null;
  }

  function releasePointer(id) {
    let changed = false;
    const names = ["left", "right", "jump", "punch", "fire"];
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
      if (!button.shown) {
        continue;
      }
      const held = heldPointers[button.kind] !== null;
      button.circle.setFillStyle(0x10141c, held ? TOUCH_BUTTON_PRESSED_ALPHA : TOUCH_BUTTON_ALPHA);
      button.circle.setStrokeStyle(4, 0xf4f6fb, held ? 0.95 : 0.55);
      button.icon.setAlpha(held ? 1 : 0.92);
    }
  }

  function applyTouchVisibility() {
    for (let i = 0; i < touchButtons.length; i += 1) {
      const button = touchButtons[i];
      const show = !!touchOn && (button.kind !== "fire" || hasGun);
      if (button.shown === show) {
        continue;
      }
      button.shown = show;
      button.circle.setVisible(show);
      button.icon.setVisible(show);
      if (show) {
        button.circle.setInteractive();
      } else {
        button.circle.disableInteractive();
        heldPointers[button.kind] = null;
      }
    }
    syncTouchHeld();
  }

  function setTouchVisible(on) {
    if (touchOn === on) {
      return;
    }
    touchOn = on;
    applyTouchVisibility();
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
    if (kind === "jump" || kind === "punch" || kind === "fire") {
      const label = kind === "jump" ? "JUMP" : kind === "punch" ? "PUNCH" : "FIRE";
      icon = scene.add.text(x, y, label, {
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

    touchButtons.push({ circle: circle, icon: icon, kind: kind, x: x, y: y, shown: false });
  }

  function addTouchControls(scene) {
    const radius = TOUCH_BUTTON_SIZE / 2;
    const y = TOUCH_BUTTON_Y;
    const leftX = TOUCH_CLUSTER_X + radius;
    const rightX = leftX + TOUCH_BUTTON_SIZE + TOUCH_BUTTON_GAP;
    // Outer right slot is Jump. Punch sits in the slot just to its left.
    // Fire sits above Punch, so the Punch-then-Jump row stays easy to hit.
    const jumpX = VIEW_WIDTH - TOUCH_MARGIN_X - radius;
    const punchX = jumpX - TOUCH_BUTTON_SIZE - TOUCH_BUTTON_GAP;
    const fireX = punchX;
    const fireY = y - TOUCH_BUTTON_SIZE - TOUCH_BUTTON_GAP;

    makeTouchButton(scene, leftX, y, "left");
    makeTouchButton(scene, rightX, y, "right");
    makeTouchButton(scene, punchX, y, "punch");
    makeTouchButton(scene, jumpX, y, "jump");
    makeTouchButton(scene, fireX, fireY, "fire");

    scene.input.addPointer(4);
    scene.input.mouse.disableContextMenu();
    scene.input.on("pointerup", function (pointer) {
      releasePointer(pointer.id);
    });
    scene.input.on("pointerupoutside", function (pointer) {
      releasePointer(pointer.id);
    });
    scene.input.on("pointerdown", function (pointer) {
      unlockAudio();
      if (pointer.wasTouch) {
        setTouchVisible(true);
      }
    });

    setTouchVisible(deviceHasTouch(scene));
  }

  function drawSpeakerIcon() {
    if (!speakerIcon) {
      return;
    }
    const g = speakerIcon;
    g.clear();
    g.fillStyle(0xf4f6fb, 1);
    g.fillRect(-11, -4, 6, 8);
    g.fillTriangle(-5, -4, -5, 4, 5, 8);
    g.fillTriangle(-5, -4, 5, -8, 5, 8);
    if (!muted) {
      g.lineStyle(2, 0xf4f6fb, 1);
      g.beginPath();
      g.arc(4, 0, 7, -0.9, 0.9, false);
      g.strokePath();
      g.beginPath();
      g.arc(4, 0, 11, -0.8, 0.8, false);
      g.strokePath();
    } else {
      g.lineStyle(3, 0xffb086, 1);
      g.lineBetween(0, -8, 12, 8);
    }
  }

  function toggleMute() {
    muted = !muted;
    drawSpeakerIcon();
  }

  function addMuteButton(scene) {
    const x = VIEW_WIDTH - 32;
    const y = 28;
    const zone = scene.add.circle(x, y, 18, 0x10141c, 0.72);
    zone.setStrokeStyle(2, 0xf4f6fb, 0.75);
    zone.setScrollFactor(0);
    zone.setDepth(42);
    zone.setInteractive({ useHandCursor: true });
    zone.on("pointerdown", function (pointer) {
      if (!pointer.wasTouch && pointer.button !== 0) {
        return;
      }
      unlockAudio();
      toggleMute();
    });

    speakerIcon = scene.add.graphics();
    speakerIcon.setPosition(x, y);
    speakerIcon.setScrollFactor(0);
    speakerIcon.setDepth(43);
    drawSpeakerIcon();
  }

  function unlockAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      return;
    }
    if (!audioCtx) {
      try {
        audioCtx = new AC();
      } catch (err) {
        audioCtx = null;
        return;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function tone(opts) {
    if (muted || !audioCtx) {
      return;
    }
    try {
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const t0 = audioCtx.currentTime + (opts.delay || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = opts.type || "square";
      const from = Math.max(1, opts.from);
      osc.frequency.setValueAtTime(from, t0);
      if (opts.to && opts.to !== opts.from) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.to), t0 + opts.dur);
      }
      const peak = Math.max(0.0002, opts.vol);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + opts.dur + 0.03);
    } catch (err) {
      // A browser can refuse a blip. The game keeps going.
    }
  }

  function playSound(name) {
    const v = SOUND_VOLUME;
    if (name === "jump") {
      tone({ type: "square", from: 300, to: 540, dur: 0.1, vol: v * 0.55 });
    } else if (name === "punch") {
      tone({ type: "square", from: 150, to: 60, dur: 0.09, vol: v * 0.7 });
    } else if (name === "shot") {
      tone({ type: "square", from: 880, to: 210, dur: 0.05, vol: v * 0.45 });
    } else if (name === "defeat") {
      tone({ type: "square", from: 420, to: 90, dur: 0.26, vol: v * 0.6 });
    } else if (name === "cabinet") {
      tone({ type: "sine", from: 523, to: 523, dur: 0.08, vol: v * 0.5 });
      tone({ type: "sine", from: 784, to: 784, dur: 0.12, vol: v * 0.5, delay: 0.07 });
    } else if (name === "pickup") {
      tone({ type: "sine", from: 660, to: 990, dur: 0.12, vol: v * 0.55 });
    } else if (name === "hurt") {
      tone({ type: "sawtooth", from: 180, to: 50, dur: 0.16, vol: v * 0.4 });
    } else if (name === "kitten") {
      tone({ type: "sine", from: 523, to: 523, dur: 0.1, vol: v * 0.45 });
      tone({ type: "sine", from: 659, to: 659, dur: 0.1, vol: v * 0.45, delay: 0.09 });
      tone({ type: "sine", from: 784, to: 784, dur: 0.12, vol: v * 0.45, delay: 0.18 });
      tone({ type: "sine", from: 1046, to: 1046, dur: 0.16, vol: v * 0.4, delay: 0.28 });
    }
  }

  function floatText(scene, x, y, message, color, size) {
    const t = scene.add.text(x, y, message, {
      fontFamily: FONT,
      fontSize: (size || 16) + "px",
      fontStyle: "bold",
      color: color || "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 4
    });
    t.setOrigin(0.5);
    t.setDepth(30);
    scene.tweens.add({
      targets: t,
      y: y - 36,
      alpha: 0,
      duration: FLOAT_TEXT_MS,
      onComplete: function () {
        t.destroy();
      }
    });
    return t;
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

    makeCabinetTextures(scene);
    for (let i = 0; i < CABINETS.length; i += 1) {
      spawnCabinet(scene, CABINETS[i]);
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

    // A tiny cube on his front, shown once the cabinet gives him the gun.
    gunBadge = scene.add.rectangle(0, 0, 8, 8, 0x141820);
    gunBadge.setStrokeStyle(1, 0xd5deea);
    gunBadge.setDepth(9);
    gunBadge.setVisible(false);

    makeRookieTexture(scene);
    for (let i = 0; i < ROOKIE_SPOTS.length; i += 1) {
      spawnRookie(scene, solids, ROOKIE_SPOTS[i]);
    }

    addKitten(scene);
    addLiftDoor(scene);

    cursors = scene.input.keyboard.createCursorKeys();
    const codes = Phaser.Input.Keyboard.KeyCodes;
    keyA = scene.input.keyboard.addKey(codes.A);
    keyD = scene.input.keyboard.addKey(codes.D);
    keyW = scene.input.keyboard.addKey(codes.W);
    keySpace = scene.input.keyboard.addKey(codes.SPACE);
    keyF = scene.input.keyboard.addKey(codes.F);
    keyShift = scene.input.keyboard.addKey(codes.SHIFT);
    keyE = scene.input.keyboard.addKey(codes.E);
    keyM = scene.input.keyboard.addKey(codes.M);
    // S and Down are captured so the page does not scroll. W, Up, and Space jump.
    scene.input.keyboard.addCapture([
      codes.UP, codes.DOWN, codes.LEFT, codes.RIGHT,
      codes.SPACE, codes.W, codes.A, codes.S, codes.D,
      codes.F, codes.E, codes.M, codes.SHIFT
    ]);
    scene.input.keyboard.on("keydown", unlockAudio);

    scene.cameras.main.startFollow(player, true, 0.12, 0.12);
    addSigns(scene);
    addHealthBar(scene);
    addAmmoHud(scene);
    addMuteButton(scene);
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

  function footingAt(x, feet) {
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (x < solid.x - 4 || x > solid.x + solid.w + 4) {
        continue;
      }
      if (Math.abs(feet - solid.y) <= 16) {
        return true;
      }
    }
    return false;
  }

  function wallAt(x, feet) {
    const y = feet - ROOKIE_SIZE * 0.55;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (x < solid.x || x > solid.x + solid.w) {
        continue;
      }
      if (solid.y < feet - 8 && y > solid.y && y < solid.y + solid.h) {
        return true;
      }
    }
    return false;
  }

  // True when VertiXe is on the same floor and nothing blocks the walk between them.
  function canReachPlayer(sprite) {
    if (!player || !player.body) {
      return false;
    }
    if (Math.abs(player.body.bottom - sprite.body.bottom) > ROOKIE_REACH_SLACK) {
      return false;
    }
    const x0 = sprite.x;
    const x1 = player.x;
    const dist = Math.abs(x1 - x0);
    if (dist < 8) {
      return true;
    }
    const steps = Math.ceil(dist / 20);
    const feet = sprite.body.bottom;
    for (let i = 1; i <= steps; i += 1) {
      const x = x0 + (x1 - x0) * (i / steps);
      if (!footingAt(x, feet) || wallAt(x, feet)) {
        return false;
      }
    }
    return true;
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

  function punchOverlapsBox(cx, cy, halfW, halfH) {
    const dx = (cx - player.x) * punchFacing;
    const nearEdge = dx - halfW;
    const farEdge = dx + halfW;
    const near = PLAYER_SIZE / 2 - 6;
    const overlapsX = farEdge > near && nearEdge < PUNCH_RANGE;
    const overlapsY = Math.abs(cy - player.y) < PUNCH_HIT_HALF_HEIGHT + halfH;
    return overlapsX && overlapsY;
  }

  function punchOverlaps(rookie) {
    const sprite = rookie.sprite;
    return punchOverlapsBox(sprite.x, sprite.y, ROOKIE_SIZE / 2, ROOKIE_SIZE / 2);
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
        hitRookie(rookie, "punch");
      }
    }
    for (let c = 0; c < cabinets.length; c += 1) {
      const cab = cabinets[c];
      if (cab.getData("opened")) {
        continue;
      }
      if (punchOverlapsBox(cab.x, cab.y - CABINET_H / 2, CABINET_W / 2, CABINET_H / 2)) {
        openCabinet(cab);
      }
    }
  }

  function openCabinet(cab) {
    if (cab.getData("opened")) {
      return;
    }
    cab.setData("opened", true);
    cab.setTexture("cabinet-open");
    playSound("cabinet");
    const scene = cab.scene;
    const kind = cab.getData("kind");
    const x = cab.x;
    const y = cab.y - CABINET_H - 10;
    if (kind === "heal") {
      const roll = Phaser.Math.Between(HEAL_CABINET_MIN, HEAL_CABINET_MAX);
      const gained = heal(roll);
      floatText(scene, x, y, gained > 0 ? "+" + gained + " HP" : "HP full", "#b6f3c8");
    } else if (kind === "gun") {
      const gained = grantGun(cab.getData("ammo") || 0);
      floatText(scene, x, y, "Black Cube Gun", "#8be9ff");
      if (gained > 0) {
        floatText(scene, x, y - 22, "+" + gained + " ammo", "#f4f6fb");
      }
    } else {
      const gained = addAmmo(cab.getData("ammo") || 0);
      floatText(scene, x, y, gained > 0 ? "+" + gained + " ammo" : "Ammo full", "#f4f6fb");
    }
  }

  function hitRookie(rookie, kind) {
    rookie.hits += 1;
    rookie.flash = ROOKIE_FLASH_MS;
    if (rookie.hits >= ROOKIE_HITS_TO_DEFEAT) {
      beginDefeat(rookie);
      playSound("defeat");
      return;
    }
    if (kind === "punch") {
      playSound("punch");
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
    maybeDropAmmo(rookie);
  }

  function maybeDropAmmo(rookie) {
    if (!hasGun) {
      return;
    }
    if (Math.random() >= ROOKIE_AMMO_DROP_CHANCE) {
      return;
    }
    spawnPickup(rookie.sprite.scene, rookie.sprite.x, rookie.feetY, ROOKIE_AMMO_DROP_AMOUNT);
  }

  function spawnPickup(scene, x, feetY, amount) {
    const y = feetY - AMMO_PICKUP_SIZE / 2 - 2;
    const sprite = scene.add.rectangle(x, y, AMMO_PICKUP_SIZE, AMMO_PICKUP_SIZE, 0x141820);
    sprite.setStrokeStyle(2, 0x8be9ff);
    sprite.setDepth(7);
    sprite.setName("ammo-pickup");
    pickups.push({ sprite: sprite, amount: amount, baseY: y });
  }

  function updatePickups(time) {
    let i = 0;
    while (i < pickups.length) {
      const pickup = pickups[i];
      pickup.sprite.y = pickup.baseY + Math.sin(time / 180 + i) * 3;
      const reachX = (PLAYER_SIZE + AMMO_PICKUP_SIZE) / 2;
      const reachY = (PLAYER_SIZE + AMMO_PICKUP_SIZE) / 2 + 6;
      const close = Math.abs(player.x - pickup.sprite.x) < reachX &&
        Math.abs(player.y - pickup.sprite.y) < reachY;
      if (close) {
        const gained = addAmmo(pickup.amount);
        if (gained > 0) {
          floatText(pickup.sprite.scene, pickup.sprite.x, pickup.sprite.y - 16, "+" + gained + " ammo", "#f4f6fb");
          playSound("pickup");
          pickup.sprite.destroy();
          pickups.splice(i, 1);
          continue;
        }
      }
      i += 1;
    }
  }

  function tryFire(scene) {
    // Nothing happens with no gun, or with an empty gun.
    if (!hasGun || ammo <= 0 || fireCooldown > 0) {
      return;
    }
    fireCooldown = FIRE_COOLDOWN_MS;
    ammo -= 1;
    updateAmmoHud();
    const dir = facing < 0 ? -1 : 1;
    const x = player.x + dir * (PLAYER_SIZE / 2 + CUBE_SIZE);
    const cube = scene.add.rectangle(x, player.y, CUBE_SIZE, CUBE_SIZE, 0x101218);
    cube.setStrokeStyle(1, 0xd5deea);
    cube.setDepth(9);
    cube.setName("cube-shot");
    shots.push({ sprite: cube, vx: dir * CUBE_SPEED, life: CUBE_LIFE_MS });
    playSound("shot");
  }

  function shotInsideSolid(x, y) {
    const half = CUBE_SIZE / 2;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (x + half > solid.x && x - half < solid.x + solid.w &&
          y + half > solid.y && y - half < solid.y + solid.h) {
        return true;
      }
    }
    return false;
  }

  function shotHitsRookie(shot, rookie) {
    const sprite = rookie.sprite;
    const half = CUBE_SIZE / 2;
    return Math.abs(shot.x - sprite.x) < ROOKIE_SIZE / 2 + half &&
      Math.abs(shot.y - sprite.y) < ROOKIE_SIZE / 2 + half;
  }

  function updateShots(delta) {
    let i = 0;
    while (i < shots.length) {
      const shot = shots[i];
      shot.life -= delta;
      shot.sprite.x += shot.vx * delta / 1000;
      const x = shot.sprite.x;
      const y = shot.sprite.y;
      let remove = shot.life <= 0 || x < -30 || x > WORLD_WIDTH + 30 || y < -30 || y > WORLD_HEIGHT + 30;
      if (!remove && shotInsideSolid(x, y)) {
        remove = true;
      }
      if (!remove) {
        for (let r = 0; r < rookies.length; r += 1) {
          if (rookies[r].defeated) {
            continue;
          }
          if (shotHitsRookie(shot.sprite, rookies[r])) {
            hitRookie(rookies[r], "shot");
            remove = true;
            break;
          }
        }
      }
      if (remove) {
        shot.sprite.destroy();
        shots.splice(i, 1);
        continue;
      }
      i += 1;
    }
  }

  function clearKittenBubble() {
    if (!kitten) {
      return;
    }
    if (kitten.bubble) {
      kitten.bubble.destroy();
      kitten.bubble = null;
    }
    if (kitten.label) {
      kitten.label.destroy();
      kitten.label = null;
    }
  }

  function showKittenBubble(scene, text) {
    clearKittenBubble();
    const label = scene.add.text(0, 0, text, {
      fontFamily: FONT,
      fontSize: "15px",
      color: "#1c2230",
      align: "center",
      wordWrap: { width: 220 }
    });
    const w = Math.ceil(label.width + 20);
    const h = Math.ceil(label.height + 14);
    const bx = kitten.sprite.x;
    const top = kitten.sprite.y - kitten.sprite.displayHeight - 14 - h;
    const bubble = scene.add.graphics();
    bubble.fillStyle(0xf7f8fb, 0.97);
    bubble.fillRoundedRect(bx - w / 2, top, w, h, 8);
    bubble.fillTriangle(bx - 6, top + h, bx + 6, top + h, bx, top + h + 8);
    bubble.setDepth(31);
    label.setOrigin(0.5, 0);
    label.setPosition(bx, top + 7);
    label.setDepth(32);
    kitten.bubble = bubble;
    kitten.label = label;
  }

  function startKitten(scene) {
    if (!kitten || kitten.state !== "sit") {
      return;
    }
    kitten.state = "talk";
    kitten.timer = KITTEN_TALK_MS;
    kitten.sprite.y = kitten.baseY;
    const line = KITTEN_LINES[Math.floor(Math.random() * KITTEN_LINES.length)];
    showKittenBubble(scene, line);
    secretScore += KITTEN_BONUS;
    // Beside the bubble, so the bonus does not cover the words.
    floatText(scene, kitten.sprite.x + 52, kitten.sprite.y - 24, "+" + KITTEN_BONUS, "#ffe08a", 14);
    playSound("kitten");
  }

  function beginKittenRun(scene) {
    clearKittenBubble();
    kitten.state = "run";
    kitten.timer = 0;
    if (scene.textures.exists("hen-run")) {
      kitten.sprite.setTexture("hen-run");
      kitten.sprite.setDisplaySize(72, 46);
    }
    kitten.sprite.setOrigin(0.5, 1);
    kitten.sprite.setFlipX(false);
  }

  function kittenTouchesPlayer() {
    const sprite = kitten.sprite;
    const halfW = Math.max(18, sprite.displayWidth * 0.35);
    const halfH = Math.max(18, sprite.displayHeight * 0.45);
    const centerY = sprite.y - sprite.displayHeight * 0.45;
    return Math.abs(player.x - sprite.x) < PLAYER_SIZE / 2 + halfW + 8 &&
      Math.abs(player.y - centerY) < PLAYER_SIZE / 2 + halfH + 8;
  }

  function destroyKitten() {
    clearKittenBubble();
    if (kitten.sprite) {
      kitten.sprite.destroy();
      kitten.sprite = null;
    }
    if (kitten.shadow) {
      kitten.shadow.destroy();
      kitten.shadow = null;
    }
    kitten.state = "gone";
  }

  function updateKitten(scene, delta) {
    if (!kitten || kitten.state === "gone") {
      return;
    }
    if (kitten.state === "sit") {
      const bob = Math.sin(scene.time.now / 280) * 1.5;
      kitten.sprite.y = kitten.baseY + bob;
      if (kitten.shadow) {
        kitten.shadow.setPosition(kitten.sprite.x, kitten.baseY + 2);
      }
      if (kittenTouchesPlayer()) {
        startKitten(scene);
      }
      return;
    }
    if (kitten.state === "talk") {
      kitten.sprite.y = kitten.baseY;
      kitten.timer -= delta;
      if (kitten.timer <= 0) {
        beginKittenRun(scene);
      }
      return;
    }
    kitten.timer += delta;
    kitten.sprite.x += KITTEN_RUN_SPEED * delta / 1000;
    const hop = Math.abs(Math.sin(kitten.timer / 70)) * 8;
    kitten.sprite.y = kitten.baseY - hop;
    if (kitten.shadow) {
      kitten.shadow.setPosition(kitten.sprite.x, kitten.baseY + 2);
      kitten.shadow.setAlpha(0.25);
    }
    const view = scene.cameras.main.worldView;
    if (kitten.sprite.x > view.right - 10) {
      const over = kitten.sprite.x - (view.right - 10);
      kitten.sprite.setAlpha(Math.max(0, 1 - over / 70));
    }
    if (kitten.timer > 5000 || kitten.sprite.x > view.right + 80 || kitten.sprite.x > WORLD_WIDTH + 20) {
      destroyKitten();
    }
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

    if (!sees) {
      rookie.gaveUp = false;
      rookie.stuckMs = 0;
      rookie.mode = "patrol";
    } else if (rookie.gaveUp && !canReachPlayer(sprite)) {
      rookie.mode = "patrol";
    } else {
      rookie.gaveUp = false;
      rookie.mode = "chase";
    }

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
      rookie.stuckMs = 0;
    } else if (!grounded) {
      // Stay put in the air so a Rookie cannot walk off its platform.
      sprite.setVelocityX(0);
    } else if (rookie.mode === "chase") {
      const probeX = sprite.x + rookie.dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const edge = !hasFooting(probeX, sprite.body.bottom) || blockedAhead(sprite, rookie.dir);
      if (edge) {
        sprite.setVelocityX(0);
        rookie.stuckMs += delta;
        if (rookie.stuckMs >= ROOKIE_STUCK_MS) {
          rookie.gaveUp = true;
          rookie.mode = "patrol";
          rookie.stuckMs = 0;
          rookie.dir = -rookie.dir;
          rookie.turnLock = 220;
          sprite.setVelocityX(rookie.dir * BASE_RUN_SPEED * ROOKIE_PATROL_SPEED);
        }
      } else {
        rookie.stuckMs = 0;
        sprite.setVelocityX(rookie.dir * speed);
      }
    } else {
      const probeX = sprite.x + rookie.dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const edge = !hasFooting(probeX, sprite.body.bottom) || blockedAhead(sprite, rookie.dir);
      if (edge && rookie.turnLock <= 0) {
        rookie.dir *= -1;
        rookie.turnLock = 200;
      }
      sprite.setVelocityX(rookie.dir * speed);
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
    playSound("hurt");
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
    if (gunBadge) {
      gunBadge.setAlpha(1);
    }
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
    const names = ["left", "right", "jump", "punch", "fire"];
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
    const scene = this;
    releaseStuckPointers(scene);

    if (Phaser.Input.Keyboard.JustDown(keyM)) {
      toggleMute();
    }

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
      playSound("jump");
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

    if (fireCooldown > 0) {
      fireCooldown = Math.max(0, fireCooldown - delta);
    }
    if (keyE.isDown || touchFireHeld) {
      tryFire(scene);
    }

    updateShots(delta);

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

    updatePickups(time);
    updateKitten(scene, delta);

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
    if (gunBadge && hasGun) {
      gunBadge.setAlpha(alpha);
    }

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

    if (gunBadge) {
      const dir = facing < 0 ? -1 : 1;
      gunBadge.setPosition(player.x + dir * (PLAYER_SIZE / 2 + 5), player.y - 2);
      gunBadge.setVisible(hasGun);
    }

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
      preload: preload,
      create: create,
      update: update
    }
  };

  new Phaser.Game(config);
})();
