// VertiXe movement test.
// A plain white square with two fists. He can run, fall, and jump.
// Open index.html to play. Change one number at a time, then reload.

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
  // These numbers change how VertiXe moves.
  // Try one change at a time, then reload the page.
  // ------------------------------------------------------------

  // VertiXe's speed, compared with other characters later.
  // 1.0 is medium and easy to steer. A faster square, like Edge, would be higher.
  const VERTIXE_SPEED = 1.0;

  // Pixels per second when VERTIXE_SPEED is 1.0.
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
  const JUMP_BUFFER_MS = 110;

  // Draw the invisible collision boxes. Handy while moving platforms around.
  const SHOW_HITBOXES = false;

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

  const START_X = 78;
  const START_Y = GROUND_TOP - PLAYER_SIZE / 2;

  const FONT = 'Inter, "Liberation Sans", "DejaVu Sans", sans-serif';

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

  let player;
  let leftFist;
  let rightFist;
  let shadow;
  let cursors;
  let keyA;
  let keyD;
  let keyW;
  let keySpace;

  let coyoteTimer = COYOTE_TIME_MS;
  let jumpBufferTimer = 0;
  // True while a jump is still going up, so one press cannot become two jumps.
  let jumpIsRising = false;
  let runTime = 0;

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

    const note = scene.add.text(48, 94, "Movement test", {
      fontFamily: FONT,
      fontSize: "16px",
      color: "#c9cfdb"
    });
    note.setDepth(4);

    const bar = scene.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT - 22, VIEW_WIDTH, 44, 0x090b10, 0.78);
    bar.setScrollFactor(0);
    bar.setDepth(20);

    const hint = scene.add.text(
      20,
      VIEW_HEIGHT - 32,
      "Move: Left, Right, or A and D          Jump: Up, W, or Space",
      {
        fontFamily: FONT,
        fontSize: "16px",
        color: "#f4f6fb"
      }
    );
    hint.setScrollFactor(0);
    hint.setDepth(21);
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
    player.setDepth(6);

    scene.physics.add.collider(player, solids);

    shadow = scene.add.ellipse(START_X, GROUND_TOP, 26, 8, 0x000000, 0.35);
    shadow.setDepth(4);

    // Fists are circles on either side. No face.
    leftFist = scene.add.circle(0, 0, FIST_RADIUS, 0xd5e2f2);
    rightFist = scene.add.circle(0, 0, FIST_RADIUS, 0xd5e2f2);
    leftFist.setStrokeStyle(2, 0x10141e);
    rightFist.setStrokeStyle(2, 0x10141e);
    leftFist.setDepth(5);
    rightFist.setDepth(5);

    cursors = scene.input.keyboard.createCursorKeys();
    const codes = Phaser.Input.Keyboard.KeyCodes;
    keyA = scene.input.keyboard.addKey(codes.A);
    keyD = scene.input.keyboard.addKey(codes.D);
    keyW = scene.input.keyboard.addKey(codes.W);
    keySpace = scene.input.keyboard.addKey(codes.SPACE);
    scene.input.keyboard.addCapture([
      codes.UP, codes.DOWN, codes.LEFT, codes.RIGHT,
      codes.SPACE, codes.W, codes.A, codes.D
    ]);

    scene.cameras.main.startFollow(player, true, 0.12, 0.12);
    addSigns(scene);
    placeFists(0, true);
  }

  function onGround() {
    const feet = player.body.blocked.down || player.body.touching.down;
    // Right after a jump the feet can still be touching for a moment.
    return feet && !jumpIsRising;
  }

function update(time, delta) {
    const runSpeed = BASE_RUN_SPEED * VERTIXE_SPEED;
    const left = cursors.left.isDown || keyA.isDown;
    const right = cursors.right.isDown || keyD.isDown;

    if (left && !right) {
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

    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(cursors.up) ||
      Phaser.Input.Keyboard.JustDown(keyW) ||
      Phaser.Input.Keyboard.JustDown(keySpace);

    // Jump buffer: an early press is remembered until the feet land.
    if (jumpPressed) {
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

    // Quicker fall than rise, so the jump does not float.
    if (player.body.velocity.y > 0) {
      player.body.setGravityY(FALL_GRAVITY - GRAVITY);
    } else {
      player.body.setGravityY(0);
    }

    if (player.y > WORLD_HEIGHT + PLAYER_SIZE) {
      player.setPosition(START_X, START_Y);
      player.setVelocity(0, 0);
      jumpIsRising = false;
    }

    placeFists(delta, onGround());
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
    leftFist.setPosition(player.x - FIST_OFFSET, y + bob);
    rightFist.setPosition(player.x + FIST_OFFSET, y - bob);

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
