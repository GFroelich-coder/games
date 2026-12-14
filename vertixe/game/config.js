// VertiXe tuning constants and static data.
// Floor 1 defaults for the layout lets are copied into game.js, which applyFloor updates.
(function () {
  "use strict";

  var VertiXe = window.VertiXe = window.VertiXe || {};

  // ------------------------------------------------------------
  // Tuning knobs
  //
  // These numbers change how VertiXe, his punch, the gun, the Rookies,
  // the cabinets, the kitten, the boss, the music, and the buttons feel.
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
  const JUMP_VELOCITY = -616;

  // Fastest he is allowed to fall. Stops him dropping through thin floors.
  const MAX_FALL_SPEED = 780;

  // After his feet leave a ledge, a jump still counts for this many milliseconds.
  // Short on purpose: a second press in the air must not become another jump.
  const COYOTE_TIME_MS = 80;

  // If jump is pressed a little early, remember that press for this many milliseconds.
  // A tap is used once. Holding jump hops again each time he lands, at this same speed.
  const JUMP_BUFFER_MS = 110;

  // Draw the invisible collision boxes. Handy while moving platforms around.
  const SHOW_HITBOXES = false;

  // Rookie chase speed, on the same scale as VERTIXE_SPEED.
  // Was 0.75. Now 70% of that (0.75 * 0.7 = 0.525), so a chase is easier to outrun.
  const ROOKIE_SPEED = 0.525;

  // Rookie patrol speed, on that same scale. Was 0.4. Now 70% of that (0.28).
  const ROOKIE_PATROL_SPEED = 0.28;

  // How far past the screen a chasing Rookie still follows, in pixels.
  const ROOKIE_CHASE_MARGIN = 32;

  // How far ahead of its feet a Rookie looks for a ledge, in pixels.
  const LEDGE_LOOK = 8;

  // If a chasing Rookie cannot take a step toward VertiXe for this long,
  // it gives up and patrols until the path is open again.
  const ROOKIE_STUCK_MS = 1000;

  // How close, in pixels, their feet must be for a Rookie to decide it can walk over.
  const ROOKIE_REACH_SLACK = 20;

  // Upward speed when a Rookie hops onto the platform above it. Negative means up.
  // With GRAVITY at 1700 this rises about 120 pixels, enough for one step.
  const ROOKIE_JUMP_VELOCITY = -640;

  // Tallest rise a Rookie will jump, in pixels. One platform level, not a whole stair.
  const ROOKIE_MAX_CLIMB = 100;

  // How far ahead, in pixels, a ledge can be and still count as a hop it can land.
  const ROOKIE_JUMP_REACH = 96;

  // Deepest drop a Rookie will step off, in pixels. One level down, not a pit.
  const ROOKIE_MAX_DROP = 180;

  // After a hop or a drop, wait this long before another up-or-down chase move.
  const ROOKIE_HOP_LOCK_MS = 320;

  // Chapter 1 keeps every Rookie on its own platform.
  // false: chase along that platform while VertiXe is in view, and patrol if
  // it gets stuck at a ledge. It does not hop up or step off to follow him.
  // true: a later chapter can turn the one-level climb and the one-level drop back on.
  const ROOKIES_CHANGE_LEVELS = false;

  // After a Rookie is flattened, it comes back at its original spawn this many milliseconds later.
  // Was 10000. Fifteen seconds gives VertiXe a longer clear path.
  const ROOKIE_RESPAWN_MS = 15000;

  // Do not bring a Rookie back while VertiXe is this close to that spawn, in pixels.
  // The timer can finish first. The Rookie then waits until he walks away.
  const ROOKIE_RESPAWN_CLEARANCE = 150;

  // Hit points on Floor 1. The bar at the top of the screen shows this.
  // Floor 2 starts higher. game.js copies this, and applyFloor sets that copy before the level builds.
  let MAX_HEALTH = 100;

  // Lost when a Rookie Square touches VertiXe.
  const ROOKIE_DAMAGE = 20;

  // The bar turns warm when health is at or below this fraction of MAX_HEALTH.
  const LOW_HEALTH_FRACTION = 0.4;

  // Wait this long after a hit before health starts coming back.
  const REGEN_DELAY_MS = 2000;

  // Hit points restored per second, once the delay has passed.
  const REGEN_PER_SECOND = 1;

  // After a hit, he cannot be hurt again for this many milliseconds.
  const INVINCIBLE_MS = 1100;

  // How fast he blinks while that timer is running.
  const FLASH_MS = 80;

  // After a respawn, ignore hits for this long so he can get moving.
  const SPAWN_GRACE_MS = 800;

  // How fast a hit shoves VertiXe away, in pixels per second.
  const KNOCKBACK_SPEED = 340;

  // Upward shove on a hit. Negative means up.
  const KNOCKBACK_LIFT = -280;

  // How long left and right are ignored after a hit, so the shove can be seen.
  const KNOCKBACK_MS = 200;

  // How long the punching fist stays stretched out, in milliseconds.
  const PUNCH_MS = 160;

  // Minimum time from one punch to the next, in milliseconds.
  const PUNCH_COOLDOWN_MS = 340;

  // How many extra pixels the punching fist moves forward.
  const PUNCH_REACH = 20;

  // How far in front of VertiXe's center a punch can hit, in pixels.
  const PUNCH_RANGE = 56;

  // Vertical reach of a punch, measured up and down from his center, in pixels.
  const PUNCH_HIT_HALF_HEIGHT = 28;

  // A Rookie's hit points. Two shots or three punches flatten one.
  const ROOKIE_MAX_HP = 30;

  // Damage from one punch. 10 of 30, so three punches defeat a Rookie.
  const PUNCH_DAMAGE = 10;

  // Damage from one cube. 15 of 30, so two shots defeat a Rookie.
  // A shot is exactly 1.5 times a punch.
  const SHOT_DAMAGE = 15;

  // How fast a punch or a shot shoves a Rookie, in pixels per second.
  // Was 170. Twice the speed covers about twice the distance in the same time.
  const ROOKIE_HIT_KNOCKBACK = 340;

  // How long that shove lasts, in milliseconds. Kept at 130 so the extra
  // distance comes from the higher speed, not a longer slide.
  const ROOKIE_HIT_PUSH_MS = 130;

  // After the shove, the Rookie holds still. VertiXe can hit again
  // before it steps back in and deals contact damage.
  const ROOKIE_HIT_STUN_MS = 360;

  // Furthest a knockback may slide VertiXe in one frame, in pixels.
  // Short enough that a shove stops on a wall instead of popping through it.
  const KNOCKBACK_MAX_STEP = 12;

  // How long a punched Rookie stays bright, in milliseconds.
  const ROOKIE_FLASH_MS = 150;

  // Color of that flash.
  const ROOKIE_FLASH_COLOR = 0x8be9ff;

  // How long the flatten-and-fade takes, in milliseconds.
  const ROOKIE_DEFEAT_MS = 420;

  // Damage numbers on VertiXe. Warm, so they read as his hurt.
  const PLAYER_DAMAGE_COLOR = "#ff8d7a";

  // Damage numbers on Rookies and the boss. Gold, so they read as his hits.
  const ENEMY_DAMAGE_COLOR = "#ffe08a";

  // File cabinet size, in pixels. Punch one to open it. Each opens once.
  const CABINET_W = 40;
  const CABINET_H = 52;

  // A healing cabinet restores a random amount in this range, and never past MAX_HEALTH.
  const HEAL_CABINET_MIN = 5;
  const HEAL_CABINET_MAX = 60;

  // Shots the Black Cube Gun starts with when the cabinet gives it to him.
  // The gun's total ammo has no maximum. Cabinets and drops add on top of this.
  const GUN_STARTING_AMMO = 16;

  // If a respawn would leave the gun empty, fill it to at least this many shots.
  const RESPAWN_MIN_AMMO = 6;

  // How long VertiXe must wait between cube shots, in milliseconds.
  // Holding E (or the Fire button) keeps firing at this pace.
  // The Wave Gun uses this same pace. The Plasma Gun does not.
  const FIRE_COOLDOWN_MS = 240;

  // Black Cube Gun magazine. Sixteen shots, then an automatic reload.
  // Total ammo is separate and can climb past a full magazine.
  const GUN_MAG_SIZE = 16;
  const GUN_RELOAD_MS = 1000;

  // The cube itself. Speed is pixels per second. Life is how long it flies.
  // The projectile stays a small black cube. The gun he holds is the pistol icon.
  const CUBE_SIZE = 12;
  const CUBE_SPEED = 520;
  const CUBE_LIFE_MS = 650;

  // How big the held pistol is, compared with the HUD icon.
  const GUN_HELD_SCALE = 1.25;

  // How big the pistol looks as it pops out of the gun cabinet.
  const GUN_POP_SCALE = 1.8;

  // Chance, from 0 to 1, that a defeated Rookie drops ammo.
  // Was 0.5. 0.75 means most Rookies leave a cube, and some still don't.
  const ROOKIE_AMMO_DROP_CHANCE = 0.75;

  // Shots in one Rookie drop. Was 4. Stays under CH1_MAX_AMMO_PICKUP.
  const ROOKIE_AMMO_DROP_AMOUNT = 6;

  // Chapter 1: one ammo pickup never grants more than this many shots.
  // The gun cabinet's starting load is separate and is not a pickup.
  const CH1_MAX_AMMO_PICKUP = 10;

  // Shots in an ammo cabinet. Was 14. Now the chapter pickup cap.
  const AMMO_CABINET_AMOUNT = CH1_MAX_AMMO_PICKUP;

  // Size of that little ammo cube on the ground.
  const AMMO_PICKUP_SIZE = 14;

  // Secret points for finding the kitten. Added to secretScore one time.
  const KITTEN_BONUS = 500;

  // How long the kitten's speech bubble stays up, in milliseconds.
  const KITTEN_TALK_MS = 2100;

  // How fast the kitten runs off toward the lift, in pixels per second.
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

  // How long a floating "+23 HP" or damage number stays on screen, in milliseconds.
  const FLOAT_TEXT_MS = 800;

  // How loud the blips are, from 0 to 1. The M key mutes them without changing this.
  const SOUND_VOLUME = 0.2;

  // Music is quieter than the sound effects. 0.07 sits under SOUND_VOLUME.
  const MUSIC_VOLUME = 0.07;

  // How long a music change takes to blend, in seconds.
  const MUSIC_CROSSFADE_SEC = 0.45;

  // Title screen hero theme. The logo bounces once per beat.
  const TITLE_MUSIC_BPM = 138;

  // Leaderboard theme. Slower than the title theme.
  const LEADERBOARD_MUSIC_BPM = 84;

  // How long Hen-Fish stays after a hole click, in milliseconds, before he scurries off.
  const TITLE_HOLE_STAY_MS = 3000;

  // Funny lines for the title-screen hole. Hen-Fish says one at random.
  const TITLE_HOLE_LINES = [
    "I was trying to sleep!",
    "Hey! Watch the whiskers!",
    "Stop shaking my nap pit!",
    "Meow... five more minutes!",
    "Who keeps poking the hole?!"
  ];


  // Remember whether the on-screen touch buttons are shown. "on" or "off".
  const TOUCH_CONTROLS_KEY = "vertixe-touch-controls";

  // Points added when a Rookie Square is defeated. A respawned Rookie can score again.
  const ROOKIE_SCORE = 25;

  // Points added when the Rookie Captain is defeated.
  const BOSS_SCORE = 1000;

  // Countdown on the HUD, in milliseconds. Ten minutes.
  // The clock stops while the game is paused. At 0:00, play continues and the time bonus is zero.
  const TIME_LIMIT_MS = 10 * 60 * 1000;

  // On Floor 1 Complete, each whole second still showing on the clock is worth this many points.
  // The HUD and the bonus use the same second count, so the clock on screen is the clock that pays.
  const TIME_BONUS_PER_SECOND = 10;

  // Top scores on this device. Each row is a name, a total, a run time, and the date it was saved.
  const LEADERBOARD_KEY = "vertixe-leaderboard";
  // Which saved row is the run that just finished. The highlight uses it until the next save.
  const LEADERBOARD_LATEST_KEY = "vertixe-leaderboard-latest";
  const LEADERBOARD_LIMIT = 10;

  // VertiXe, when the score just saved is on the podium. One line, chosen once for that save.
  const VERTIXE_TOP3_LINES = [
    "Top 3! Professor Cube just rage-quit his own lab.",
    "Podium square! My corners have never been sharper.",
    "Even Hen-Fish is impressed... and he's never impressed.",
    "Leaderboard? More like LEADER-SQUARED.",
    "Somebody call my brothers. Actually, I'll just rescue them myself."
  ];

  // Initials or a short name. Letters and numbers only.
  const NAME_MAX_CHARS = 8;

  // "on" or "off". The title screen Settings and the in-game buttons share these.
  const MUSIC_KEY = "vertixe-music";
  const SFX_KEY = "vertixe-sfx";

  // On-screen buttons for tablets. Big enough for a kid's finger.
  const TOUCH_BUTTON_SIZE = 100;
  const TOUCH_BUTTON_ALPHA = 0.42;
  const TOUCH_BUTTON_PRESSED_ALPHA = 0.78;
  const TOUCH_BUTTON_GAP = 16;
  const TOUCH_MARGIN_X = 28;
  const TOUCH_CLUSTER_X = 16;
  const TOUCH_BUTTON_Y = 300;

  // Width and height of the health bar, in pixels.
  const HEALTH_BAR_WIDTH = 220;
  const HEALTH_BAR_HEIGHT = 20;

  // Boss bar across the top middle, clear of the health number and the pause button.
  const BOSS_BAR_X = 320;
  const BOSS_BAR_Y = 36;
  const BOSS_BAR_W = 380;
  const BOSS_BAR_H = 16;

  // Corner buttons, left to right: pause, touch controls, music, mute.
  const CORNER_Y = 28;
  const PAUSE_X = 796;
  const TOUCH_TOGGLE_X = 840;
  const MUSIC_X = 884;
  const SPEAKER_X = 928;

  // ------------------------------------------------------------
  // Rookie Captain
  //
  // A big robot Rookie. Professor Cube sits in the dome.
  // He shakes, charges, and slams a wall. Stuck hands take real damage.
  // Five solid punches in each stuck window, and about five windows, end the fight.
  // Stuck shots are 1.5 times a punch, so the gun finishes him in fewer windows.
  // ------------------------------------------------------------

  // Hit points. Five stuck windows of five big punches (24 each) empty this bar.
  const BOSS_MAX_HP = 600;

  // Big hits while his hands are stuck. A shot is exactly 1.5 times a punch.
  const BOSS_STUCK_PUNCH_DAMAGE = 24;
  const BOSS_STUCK_SHOT_DAMAGE = 36;

  // How many of those big hits land in one stuck window. Later hits in that window are small.
  const BOSS_STUCK_MAJOR_HITS = 5;

  // Little hits while he is charging, winding up, or pulling free.
  // A shot is about 1.5 times a punch. 3 * 1.5 is 4.5, which rounds to 5.
  const BOSS_FREE_PUNCH_DAMAGE = 3;
  const BOSS_FREE_SHOT_DAMAGE = 5;

  // How long the stuck hands last, in milliseconds.
  const BOSS_STUCK_MS = 2500;

  // Shake and flash before the charge, in milliseconds.
  const BOSS_TELEGRAPH_MS = 800;

  // Pause after the door shuts, before the first wind-up.
  const BOSS_INTRO_MS = 700;

  // How long he tugs his hands free after a stuck, before the next wind-up.
  const BOSS_RECOVER_MS = 450;

  // Charge speed, in pixels per second. The room is wide enough to jump him.
  const BOSS_CHARGE_SPEED = 420;

  // Body size. Short enough that a full jump clears him. Wide, so he reads as big.
  const BOSS_W = 120;
  const BOSS_H = 68;

  // Damage and shove when the charge clips VertiXe.
  const BOSS_CHARGE_DAMAGE = 22;
  const BOSS_KNOCKBACK_SPEED = 460;
  const BOSS_KNOCKBACK_LIFT = -340;

  // While the fight is running, an ammo cube lands on the arena floor
  // after a random wait between these two times, in milliseconds.
  // Drops stop once the Rookie Captain is defeated.
  const BOSS_AMMO_DROP_MIN_MS = 4500;
  const BOSS_AMMO_DROP_MAX_MS = 8000;

  // Shots in one of those boss-room cubes.
  const BOSS_AMMO_DROP_AMOUNT = 6;

  // How thick and tall the arena end walls are, in pixels.
  // Taller than a jump, and thicker than one knockback step, so VertiXe
  // stays on the arena side.
  const ARENA_WALL_THICK = 64;
  const ARENA_WALL_H = 280;

  // How long a hit flash lasts on the robot, in milliseconds.
  const BOSS_FLASH_MS = 90;

  // How long the robot's defeat line stays up.
  const BOSS_DEFEAT_TALK_MS = 1400;

  // How long Professor Cube's taunt stays up before he flies.
  const CUBE_TAUNT_MS = 1200;

  // How fast he rises off the screen, in pixels per second.
  const CUBE_ESCAPE_SPEED = 420;

  // How long he has to be rising before the cage breaks. Keeps the escape readable.
  const CUBE_ESCAPE_MS = 650;

  // Funny lines. The robot says one when it falls.
  const BOSS_DEFEAT_LINES = [
    "My warranty does NOT cover this!",
    "I need a nap, a wrench, and a better plan.",
    "Hands stuck. Pride stuck. Everything stuck."
  ];

  // Professor Cube, on his way out.
  const CUBE_TAUNT = "You haven't seen the last of me, VertiXe!";

  // Blockster, VertiXe's red brother. A tank: sturdy, blunt, and kind.
  const BLOCKSTER_SIZE = 42;
  const BLOCKSTER_TALK_MS = 1200;
  const BLOCKSTER_LINE = "Thanks, VertiXe. I was about to punch my way out anyway.";
  const BLOCKSTER_RESCUED_TEXT = "Blockster rescued!";

  // How long the bars take to fly off the cage, in milliseconds.
  const CAGE_BREAK_MS = 320;

  // After the rescued line appears, wait this long, then the lift opens.
  const LIFT_AFTER_RESCUE_MS = 420;

  // Feet of the cage ledge. High enough that a jump and the charge cannot touch it.
  const CAGE_FEET_Y = 842;

  // How wide a checkpoint's touch area is, so a running jump still trips it.
  const CHECKPOINT_HALF_W = 52;
  const CHECKPOINT_HALF_H = 160;

  // Only after VertiXe respawns at a checkpoint. Walking up to a lamp, or
  // passing one, does not freeze anyone. Enemies that could reach him during
  // this wait hold still. He sees them. They do not arrive yet.
  // A respawn timer that finishes in the wait also holds if that spawn could reach him.
  const CHECKPOINT_SAFE_MS = 5000;

  // On a respawn, enemies already standing on that lamp are slid this far aside
  // so he does not appear inside one. Patrols do not turn around for a lamp.
  const CHECKPOINT_STANDOFF = 280;

  // ------------------------------------------------------------
  // Floor 2, the factory
  //
  // A little longer than the lobby. Spikes, gear lifts, two new enemies,
  // the Gear Ratchet, and the Gear Boss. Weapons reset at the door.
  // ------------------------------------------------------------

  // Hit points at the start of Floor 2. Blockster's rescue raised the bar.
  const F2_MAX_HEALTH = 150;

  // Highest floor this device has reached. Floor 1 is always open.
  const UNLOCK_KEY = "vertixe-unlocked-floor";

  // Ground spikes. The first overlap hurts immediately. While he stays on
  // them, another tick lands each SPIKE_TICK_MS.
  const SPIKE_DAMAGE = 30;
  const SPIKE_TICK_MS = 1500;
  const SPIKE_H = 22;

  // A lift that pins VertiXe against the ground or a ceiling.
  // The cooldown is only for another squash. Other hits still land.
  const LIFT_SQUASH_DAMAGE = 15;
  const LIFT_SQUASH_COOLDOWN_MS = 1500;

  // Gear Ratchet. Hold the punch key to charge, release to swing.
  // Damage and knockback scale from the minimum up to the full-charge numbers.
  const RATCHET_FULL_MS = 700;
  const RATCHET_MIN_DAMAGE = 8;
  const RATCHET_FULL_DAMAGE = 25;
  const RATCHET_MIN_KNOCKBACK = 220;
  const RATCHET_FULL_KNOCKBACK = 760;
  const RATCHET_COOLDOWN_MS = 300;
  const RATCHET_BONUS_RANGE = 24;
  const RATCHET_BONUS_REACH = 18;

  // A healing cabinet on Floor 2 restores a whole percent in this range.
  const F2_HEAL_MIN_PCT = 25;
  const F2_HEAL_MAX_PCT = 60;

  // Gear Rookie. Same walk as a Rookie. The hit scales with its charge.
  const GEAR_ROOKIE_SCORE = 35;
  const GEAR_ROOKIE_MIN_DAMAGE = 16;
  const GEAR_ROOKIE_MAX_DAMAGE = 36;
  const GEAR_ROOKIE_CHARGE_MS = 1000;
  const GEAR_ROOKIE_MIN_MS = 280;
  const GEAR_ROOKIE_AGGRO = 130;
  const GEAR_ROOKIE_HIT_RANGE = 56;
  const GEAR_ROOKIE_COOL_MS = 640;
  const GEAR_ROOKIE_SWING_MS = 200;

  // The swing is a Gear Rookie's attack. He dashes forward for that swing,
  // then holds still this long before he walks again.
  const GEAR_DASH_SPEED = 440;
  const GEAR_ROOKIE_DASH_PAUSE_MS = 500;

  // Hen-Fish's ledge wobbles, then drops. The climb itself stays put.
  const LEDGE_SHAKE_MS = 1000;

  // Junior. A Rookie that is 10% faster, and a touch does this much damage.
  const JUNIOR_SCORE = 40;
  const JUNIOR_DAMAGE = 25;
  const JUNIOR_SPEED_MULT = 1.1;

  // Gear Boss. Part of Professor Cube's machine. Slams, then sticks every 3rd landing.
  const GEAR_BOSS_MAX_HP = 800;
  const GEAR_BOSS_SCORE = 1250;
  const GEAR_BOSS_W = 136;
  const GEAR_BOSS_H = 100;
  const GEAR_BOSS_WINDUP_MS = 720;
  const GEAR_BOSS_RISE_MS = 340;
  const GEAR_BOSS_SLAM_MS = 260;
  const GEAR_BOSS_RECOVER_MS = 420;
  const GEAR_BOSS_STUCK_MS = 2800;
  const GEAR_BOSS_JUMP_PX = 150;
  const GEAR_BOSS_LAND_W = 168;
  const GEAR_BOSS_SLAM_DAMAGE = 32;
  const GEAR_BOSS_STUCK_PUNCH = 40;
  const GEAR_BOSS_STUCK_SHOT = 60;
  const GEAR_BOSS_FREE_PUNCH = 4;
  const GEAR_BOSS_FREE_SHOT = 6;
  const GEAR_BOSS_STUCK_HITS = 5;

  // How long Edge's rescue line stays up. It is a longer joke than Blockster's.
  const EDGE_TALK_MS = 2200;
  const EDGE_SIZE = 40;

  const EDGE_LINE = "Thanks, bro! I was going square-crazy in there... wait, I'm already square.";
  const EDGE_RESCUED_TEXT = "Edge rescued!";

  const GEAR_BOSS_LINES = [
    "My gears... are grinding to a halt!",
    "Looks like I've been... out-geared.",
    "Cog-ratulations. You stripped my last nerve.",
    "Should've oiled my knees this morning.",
    "Professor Cube is gonna be SO torqued off."
  ];

  // Gear-lock switches. The order is shuffled once per Floor 2 run.
  const SWITCH_DEFS = [
    { id: "red", name: "RED", color: 0xe23d3d, css: "#e23d3d" },
    { id: "blue", name: "BLUE", color: 0x3d7fe2, css: "#3d7fe2" },
    { id: "green", name: "GREEN", color: 0x3cba6a, css: "#3cba6a" },
    { id: "yellow", name: "YELLOW", color: 0xf0c14a, css: "#f0c14a" }
  ];

  const SWITCH_WRONG_LINES = [
    "Wrong gear! Professor Cube is laughing at you... in binary.",
    "Bzzt! That switch says: nice try, square.",
    "Reset! Even the gears are confused."
  ];

  const FACTORY_CAT_LINES = [
    "This conveyor belt is my new nap spot.",
    "I knocked a gear off the shelf. On purpose.",
    "Is that a box? I must sit in it.",
    "Smells like oil. Needs more tuna.",
    "Meow-chanical engineer, reporting for duty."
  ];


  // Floor 2 is a little longer than the lobby, with the same four checkpoints.
  const F2_PHASE2_X = 4600;
  const F2_PHASE3_X = 10320;
  const F2_BOSS_CP_X = 15880;
  // The gear-lock room sits between the checkpoint and this door.
  const F2_BOSS_DOOR_X = 17040;
  const F2_ARENA_SPAN = 1140;
  // Four switches, left to right: red, blue, green, yellow. The gate is past them.
  const F2_SWITCH_X0 = 16170;
  const F2_SWITCH_GAP = 155;
  const F2_GATE_X = 16820;
  const CLUE_X = [1100, 3600, 8900, 16000];

  // ------------------------------------------------------------
  // Floor 3, the Power Core
  //
  // The tower's energy plant. VertiXe starts with his fists. Cabinets along
  // the path hand him the Black Cube Gun, the Gear Ratchet, then the Plasma
  // Gun. The Plasma Gun replaces the cube gun. It does not stack.
  // Quadra, his sister, is locked near the generators.
  // ------------------------------------------------------------

  // Hit points at the start of Floor 3. Edge's rescue raised the bar by the
  // same 50 Blockster's rescue added between Floor 1 and Floor 2.
  const F3_MAX_HEALTH = 200;

  // Plasma Gun. Unlimited yellow bolts. Two seconds between shots.
  // 60 is four cube-shots, so a Rookie falls in one hit.
  const PLASMA_DAMAGE = 60;
  const PLASMA_COOLDOWN_MS = 2000;
  const PLASMA_SPEED = 680;
  const PLASMA_LIFE_MS = 520;
  const PLASMA_W = 22;
  const PLASMA_H = 6;

  // Power Rookie. Same hit points as a Junior (ROOKIE_MAX_HP).
  // His White Cube Gun hits softer, shoves less, and flies slower than the
  // Black Cube Gun. After a shot, the next one waits 0.5 to 2 seconds.
  const POWER_ROOKIE_SCORE = 45;
  const POWER_TOUCH_DAMAGE = 16;
  const POWER_SIGHT = 340;
  const POWER_SAFE = 200;
  const WHITE_CUBE_DAMAGE = 8;
  const WHITE_CUBE_SPEED = 280;
  const WHITE_CUBE_KNOCK = 180;
  const WHITE_CUBE_LIFT = -120;
  const WHITE_CUBE_SIZE = 10;
  const POWER_SHOT_MIN_MS = 500;
  const POWER_SHOT_MAX_MS = 2000;

  // Electric floor panels. Damage is per second while he stands on a live one.
  const PANEL_TICK_MS = 1000;
  const YELLOW_PANEL_DPS = 10;
  const COLOR_PANEL_DPS = 50;
  const YELLOW_ON_MS = 1100;
  const YELLOW_OFF_MS = 1500;

  // Tesla coil. Three attacks, then a 3 second repair on the ground.
  // Weapons do nothing. A short laser sits low in the middle of the arena,
  // on the spot where the coil lands. It fires only when the button matches
  // its color, and the coil takes that hit only while it is down.
  // Green is 15, blue is 30. 150 health is five blue hits or ten green hits.
  const COIL_MAX_HP = 150;
  const COIL_SCORE = 1500;
  const COIL_W = 96;
  const COIL_H = 132;
  const COIL_WARN_MS = 820;
  const COIL_ZAP_MS = 220;
  // The red beam used to cross the arena in 640 ms. Twice that time is half the sweep speed.
  const COIL_SWEEP_MS = 1280;
  // Quiet time after a yellow zap or a red sweep finishes, before the next one starts.
  // Those two attacks never run together: one ends, this gap elapses, then the next begins.
  const COIL_GAP_MS = 1000;
  const COIL_DROP_MS = 460;
  const COIL_REPAIR_MS = 3000;
  const COIL_RISE_MS = 520;
  // One fixed beam. It does not sweep, and it does not move up or down.
  // Wide enough to cover the coil's landing footprint, and low on the floor.
  const COIL_LASER_W = 112;
  const COIL_LASER_THICK = 16;
  const COIL_YELLOW_DAMAGE = 15;
  const COIL_RED_DAMAGE = 25;
  const COIL_LASER_GREEN = 15;
  const COIL_LASER_BLUE = 30;
  const COIL_FLOAT_LIFT = 250;
  const COIL_POGO_MS = 1200;

  const QUADRA_TALK_MS = 2600;
  const QUADRA_SIZE = 40;
  const QUADRA_RESCUED_TEXT = "Quadra rescued!";
  const QUADRA_LINES = [
    "Took you long enough. I already alphabetized his weapons closet.",
    "VertiXe! I knew you'd come. Also, I knew you'd forget to reload.",
    "Professor Cube tried to make me evil. I made his coffee maker evil instead.",
    "Thanks for the rescue. Now hand me something that shoots.",
    "Four sides, zero quit. Let's go get the others."
  ];

  const COIL_BREAK_LINES = [
    "Who designed this?! Oh. Me. I designed this.",
    "Note to self: lightning plus metal chair equals ouch.",
    "This is fine. Everything is fine. Everything is ON FIRE, but fine.",
    "My hair! Wait, I'm a cube. I don't have hair. MY CORNERS!",
    "You haven't seen the last of me! Mostly because my pogo stick is broken."
  ];

  const POWER_WRONG_LINES = [
    "Nope! The toaster just filed a complaint.",
    "Bzzt. Quadra says that combo makes cold coffee.",
    "Wrong switches. The generators are booing.",
    "Try again. Even the sparks look embarrassed."
  ];

  // Hen-Fish helps only on this puzzle, and only after wrong lever pulls.
  // {n} is the switch number (1–3). {state} is ON or OFF.
  const HEN_HINT_EVERY = 3;
  const HEN_HINT_LINES = [
    "Psst. Hen-Fish here. Switch {n} wants to be {state}. Don't tell Professor Cube I helped.",
    "Meow. Translation: switch {n} goes {state}. You're welcome.",
    "I sat on switch {n} and it felt very {state}. Just saying."
  ];

  const CORE_CAT_LINES = [
    "This generator is warm. I live here now.",
    "The sparks tickle my whiskers.",
    "I unplugged nothing. On purpose.",
    "Battery box: five stars. Would nap again.",
    "Meow-lts of power."
  ];


  const F3_PHASE2_X = 4400;
  const F3_PHASE3_X = 10080;
  const F3_BOSS_CP_X = 15000;
  const F3_SWITCH_X0 = 15240;
  const F3_SWITCH_GAP = 170;
  const F3_LEVER_X = 15770;
  const F3_GATE_X = 15960;
  const F3_BOSS_DOOR_X = 16200;
  const F3_ARENA_SPAN = 1180;

  const CORE_HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Punch: Shift or F (opens cabinets)\nPlasma Gun: unlimited, 2 seconds per shot, no ammo     Pause: P or Esc     Mute: M     Music: N";

  // ------------------------------------------------------------
  // Floor 4, the Mutation Facility
  //
  // 250 HP is Quadra's rescue added to the Power Core's 200.
  // A bounce pad's launch speed is sqrt(2) times a normal jump, so the
  // hop is about twice as high (height grows with speed squared).
  // ------------------------------------------------------------

  const F4_MAX_HEALTH = 250;
  const OOZE_DAMAGE = 25;
  const OOZE_SLOW_MS = 3000;
  const OOZE_SLOW_FACTOR = 0.35;
  const WAVE_DAMAGE = 35;
  // Kept so older checks can still read it. Firing no longer waits this long
  // between shots. The magazine reload below replaced that pause.
  const WAVE_COOLDOWN_MS = 1200;
  // Shots the Wave Gun cabinet hands over. Pickups and clone drops stack past it.
  const WAVE_MAX_AMMO = 16;
  const WAVE_MAG_SIZE = 12;
  const WAVE_RELOAD_MS = 1000;
  const WAVE_SPEED = 480;
  const WAVE_LIFE_MS = 980;
  const WAVE_W = 36;
  const WAVE_H = 14;
  const CLONE_AMMO_DROP = 2;
  // Boss-wave clones use a familiar body and this small health pool.
  // 18 to 30 falls in one Wave Gun shot, or one to two Ooze punches.
  const CLONE_HP = 18;
  const CLONE_DAMAGE = 12;
  const CLONE_SCORE = 20;
  const PRIME_CLONE_KINDS = ["rookie", "junior", "gear", "power", "power-junior"];
  const CLONE_HP_FOR = {
    rookie: 18,
    junior: 20,
    gear: 24,
    power: 26,
    "power-junior": 30
  };
  const POWER_JUNIOR_HP = 60;
  const POWER_JUNIOR_SCORE = 55;
  const PRIME_MAX_HP = 300;
  const PRIME_SCORE = 1750;
  const PRIME_W = 132;
  const PRIME_H = 118;
  const PRIME_STUCK_MIN_MS = 2000;
  const PRIME_STUCK_MAX_MS = 4000;
  const PRIME_CLONE_MIN = 1;
  const PRIME_CLONE_MAX = 4;
  const BOUNCE_VELOCITY = -871;
  const DNA_KEY_TOTAL = 3;

  // ------------------------------------------------------------
  // Floor 5, the Cube Citadel
  //
  // 300 HP. Crushers hang over the hall. The Electric Flail and the
  // Black Rhombus Gun are in the cabinets. Titan Crusher waits past
  // a fortified wall that only the flail can break.
  // He hops to a new spot, telegraphs with floor cracks, then slams
  // a stepped steel wave. Every third slam sticks him. Hits always
  // land. Stuck hits deal double.
  // ------------------------------------------------------------

  const F5_MAX_HEALTH = 300;
  const FLAIL_DAMAGE = 35;
  const FLAIL_BONUS_RANGE = 42;
  const FLAIL_STUN_MS = 700;
  const RHOMBUS_DAMAGE = 28;
  const RHOMBUS_MAG_SIZE = 16;
  const RHOMBUS_RELOAD_MS = 1000;
  const RHOMBUS_FIRE_MS = 110;
  const RHOMBUS_SPEED = 760;
  const RHOMBUS_LIFE_MS = 460;
  const RHOMBUS_W = 22;
  const RHOMBUS_H = 10;
  const RHOMBUS_START_AMMO = 16;
  const TITAN_MAX_HP = 750;
  const TITAN_SCORE = 2000;
  const TITAN_W = 148;
  const TITAN_H = 92;
  const TITAN_GAP_MS = 1500;
  const TITAN_DAZE_MS = 3000;
  const TITAN_WARN_MS = 700;
  const TITAN_WARN_LIFT = 84;
  const TITAN_SLAM_MS = 280;
  const TITAN_HOP_MS = 760;
  const TITAN_HOP_H = 112;
  // Extra safe floor past the four-block wave, so a hop lands well inside the walls.
  const TITAN_HOP_MARGIN = 56;
  const TITAN_HOP_MIN_SEP = 160;
  const TITAN_STUCK_SINK = 16;
  const TITAN_KNOCK_UP = -560;
  const TITAN_WAVE_W = 52;
  const TITAN_WAVE_HEIGHTS = [100, 76, 52, 28];
  const TITAN_WAVE_STAGGER_MS = 180;
  const TITAN_WAVE_RISE_MS = 160;
  const TITAN_WAVE_HOLD_MS = 240;
  const TITAN_WAVE_SINK_MS = 180;
  const TITAN_SHOCK_MS = (TITAN_WAVE_HEIGHTS.length - 1) * TITAN_WAVE_STAGGER_MS + TITAN_WAVE_RISE_MS + TITAN_WAVE_HOLD_MS + TITAN_WAVE_SINK_MS;
  const TITAN_SHOCK_DAMAGE = 20;
  const CRUSHER_W = 84;
  const CRUSHER_H = 52;
  const CRUSHER_HANG = 168;
  const CRUSHER_DROP_SPEED = 120;
  const CRUSHER_RISE_SPEED = 80;
  const CRUSHER_WARN_MS = 420;
  const CRUSHER_REST_MS = 520;
  const CRUSHER_DAMAGE = 24;

  // One cabinet on each floor. The border lasts until the next floor.
  const UPGRADE_HP = 40;
  const UPGRADE_ARMOR = 0.75;
  const UPGRADE_SPEED = 1.45;
  const UPGRADE_FIRE = 0.55;
  const UPGRADE_DAMAGE = 1.5;
  const UPGRADE_GOLD_ARMOR = 0.85;
  const UPGRADE_GOLD_SPEED = 1.2;
  const UPGRADE_GOLD_DAMAGE = 1.25;
  const UPGRADE_WHITE_ARMOR = 0.8;
  const UPGRADE_WHITE_SPEED = 1.3;
  const UPGRADE_WHITE_DAMAGE = 1.35;

  // ------------------------------------------------------------
  // Floor 6, the Transformation Core
  //
  // A short night rooftop, then Ultimate Professor Cube.
  // 1,500 HP, three phases of 500. Hits land anywhere.
  // Lower coat is 1x, the chest is 1.5x, the goggles are 2x.
  // ------------------------------------------------------------

  const F6_MAX_HEALTH = 350;
  const ULTIMATE_MAX_HP = 1500;
  const ULTIMATE_SCORE = 3000;
  const ULTIMATE_W = 168;
  const ULTIMATE_H = 340;
  const ULTIMATE_COLOR_1 = 0x3aa0ff;
  const ULTIMATE_COLOR_2 = 0xb06cff;
  const ULTIMATE_COLOR_3 = 0xff3a3a;
  const ULTIMATE_INTRO_MS = 1600;
  const ULTIMATE_PHASE_MS = 1100;
  const ULTIMATE_GAP_1 = 2000;
  const ULTIMATE_GAP_2 = 1350;
  const ULTIMATE_GAP_3 = 720;
  const ULTIMATE_OVERLAP_MS = 420;
  const ULTIMATE_TELEGRAPH_MS = 640;
  const ULTIMATE_RAIN_MS = 900;
  const ULTIMATE_LASER_MS = 700;
  const ULTIMATE_ZAP_MS = 620;
  const ULTIMATE_CLAW_MS = 560;
  const ULTIMATE_SUMMON_MS = 480;
  const ULTIMATE_RAIN_DAMAGE = 16;
  const ULTIMATE_LASER_DAMAGE = 22;
  const ULTIMATE_ZAP_DAMAGE = 24;
  const ULTIMATE_CLAW_DAMAGE = 20;
  const ULTIMATE_SHRINK_MS = 1000;
  const ULTIMATE_RUN_MS = 1400;
  const ULTIMATE_TALK_MS = 1500;
  const ULTIMATE_SUN_MS = 1600;
  const ULTIMATE_BAND_TOP = 0.28;
  const ULTIMATE_BAND_MID = 0.5;

  // ------------------------------------------------------------
  // Level size
  //
  // The old lobby was 4480 pixels wide. This floor is about three times that,
  // in three phases, plus a boss room at the end. The camera follows VertiXe.
  // A full jump reaches about 112 pixels up. Keep a step under about 100.
  // ------------------------------------------------------------

  const VIEW_WIDTH = 960;
  const VIEW_HEIGHT = 540;
  const WORLD_HEIGHT = 1200;
  const GROUND_TOP = 1020;

  // Where each phase's checkpoint sits, and where the boss door is.
  // game.js copies these into lets. applyFloor writes those copies so a Floor 2 visit cannot leak into Floor 1.
  let PHASE2_X = 4700;
  let PHASE3_X = 9000;
  let BOSS_CP_X = 13300;
  let BOSS_DOOR_X = 13440;
  const BOSS_DOOR_W = 26;
  let ARENA_LEFT = BOSS_DOOR_X + BOSS_DOOR_W + 30;
  let ARENA_RIGHT = ARENA_LEFT + 1020;
  let LIFT_X = ARENA_RIGHT + 90;
  let WORLD_WIDTH = LIFT_X + 150;

  const PLAYER_SIZE = 36;
  const FIST_RADIUS = 6;
  const FIST_GAP = 3;
  const FIST_OFFSET = PLAYER_SIZE / 2 + FIST_GAP + FIST_RADIUS;

  const ROOKIE_SIZE = 34;
  const ROOKIE_FIST_RADIUS = 5;
  const ROOKIE_FIST_GAP = 2;
  const ROOKIE_FIST_OFFSET = ROOKIE_SIZE / 2 + ROOKIE_FIST_GAP + ROOKIE_FIST_RADIUS;

  const START_X = 160;
  const START_Y = GROUND_TOP - PLAYER_SIZE / 2;

  const FONT = 'Inter, "Liberation Sans", "DejaVu Sans", sans-serif';

  const HINT_BAR_HEIGHT = 58;

  const KEYBOARD_HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Punch: Shift or F (opens cabinets)\nFire: hold E     Black Cube Gun: 16 shots, then a 1s reload     Pause: P or Esc     Mute: M     Music: N";
  const FACTORY_HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Ratchet: hold F, release to swing\nFire: hold E     Black Cube Gun reloads after 16 shots (1s)     Pause: P or Esc     Mute: M     Music: N";
  const TOUCH_HINT = "Left, Right, Punch, Jump, Fire     Punch opens cabinets\nPause: P or Esc     Mute: M     Music: N     Touch controls (T)     Keys work too";


  VertiXe.config = {
    VERTIXE_SPEED: VERTIXE_SPEED,
    BASE_RUN_SPEED: BASE_RUN_SPEED,
    GRAVITY: GRAVITY,
    FALL_GRAVITY: FALL_GRAVITY,
    JUMP_VELOCITY: JUMP_VELOCITY,
    MAX_FALL_SPEED: MAX_FALL_SPEED,
    COYOTE_TIME_MS: COYOTE_TIME_MS,
    JUMP_BUFFER_MS: JUMP_BUFFER_MS,
    SHOW_HITBOXES: SHOW_HITBOXES,
    ROOKIE_SPEED: ROOKIE_SPEED,
    ROOKIE_PATROL_SPEED: ROOKIE_PATROL_SPEED,
    ROOKIE_CHASE_MARGIN: ROOKIE_CHASE_MARGIN,
    LEDGE_LOOK: LEDGE_LOOK,
    ROOKIE_STUCK_MS: ROOKIE_STUCK_MS,
    ROOKIE_REACH_SLACK: ROOKIE_REACH_SLACK,
    ROOKIE_JUMP_VELOCITY: ROOKIE_JUMP_VELOCITY,
    ROOKIE_MAX_CLIMB: ROOKIE_MAX_CLIMB,
    ROOKIE_JUMP_REACH: ROOKIE_JUMP_REACH,
    ROOKIE_MAX_DROP: ROOKIE_MAX_DROP,
    ROOKIE_HOP_LOCK_MS: ROOKIE_HOP_LOCK_MS,
    ROOKIES_CHANGE_LEVELS: ROOKIES_CHANGE_LEVELS,
    ROOKIE_RESPAWN_MS: ROOKIE_RESPAWN_MS,
    ROOKIE_RESPAWN_CLEARANCE: ROOKIE_RESPAWN_CLEARANCE,
    MAX_HEALTH: MAX_HEALTH,
    ROOKIE_DAMAGE: ROOKIE_DAMAGE,
    LOW_HEALTH_FRACTION: LOW_HEALTH_FRACTION,
    REGEN_DELAY_MS: REGEN_DELAY_MS,
    REGEN_PER_SECOND: REGEN_PER_SECOND,
    INVINCIBLE_MS: INVINCIBLE_MS,
    FLASH_MS: FLASH_MS,
    SPAWN_GRACE_MS: SPAWN_GRACE_MS,
    KNOCKBACK_SPEED: KNOCKBACK_SPEED,
    KNOCKBACK_LIFT: KNOCKBACK_LIFT,
    KNOCKBACK_MS: KNOCKBACK_MS,
    PUNCH_MS: PUNCH_MS,
    PUNCH_COOLDOWN_MS: PUNCH_COOLDOWN_MS,
    PUNCH_REACH: PUNCH_REACH,
    PUNCH_RANGE: PUNCH_RANGE,
    PUNCH_HIT_HALF_HEIGHT: PUNCH_HIT_HALF_HEIGHT,
    ROOKIE_MAX_HP: ROOKIE_MAX_HP,
    PUNCH_DAMAGE: PUNCH_DAMAGE,
    SHOT_DAMAGE: SHOT_DAMAGE,
    ROOKIE_HIT_KNOCKBACK: ROOKIE_HIT_KNOCKBACK,
    ROOKIE_HIT_PUSH_MS: ROOKIE_HIT_PUSH_MS,
    ROOKIE_HIT_STUN_MS: ROOKIE_HIT_STUN_MS,
    KNOCKBACK_MAX_STEP: KNOCKBACK_MAX_STEP,
    ROOKIE_FLASH_MS: ROOKIE_FLASH_MS,
    ROOKIE_FLASH_COLOR: ROOKIE_FLASH_COLOR,
    ROOKIE_DEFEAT_MS: ROOKIE_DEFEAT_MS,
    PLAYER_DAMAGE_COLOR: PLAYER_DAMAGE_COLOR,
    ENEMY_DAMAGE_COLOR: ENEMY_DAMAGE_COLOR,
    CABINET_W: CABINET_W,
    CABINET_H: CABINET_H,
    HEAL_CABINET_MIN: HEAL_CABINET_MIN,
    HEAL_CABINET_MAX: HEAL_CABINET_MAX,
    GUN_STARTING_AMMO: GUN_STARTING_AMMO,
    RESPAWN_MIN_AMMO: RESPAWN_MIN_AMMO,
    FIRE_COOLDOWN_MS: FIRE_COOLDOWN_MS,
    GUN_MAG_SIZE: GUN_MAG_SIZE,
    GUN_RELOAD_MS: GUN_RELOAD_MS,
    CUBE_SIZE: CUBE_SIZE,
    CUBE_SPEED: CUBE_SPEED,
    CUBE_LIFE_MS: CUBE_LIFE_MS,
    GUN_HELD_SCALE: GUN_HELD_SCALE,
    GUN_POP_SCALE: GUN_POP_SCALE,
    ROOKIE_AMMO_DROP_CHANCE: ROOKIE_AMMO_DROP_CHANCE,
    ROOKIE_AMMO_DROP_AMOUNT: ROOKIE_AMMO_DROP_AMOUNT,
    CH1_MAX_AMMO_PICKUP: CH1_MAX_AMMO_PICKUP,
    AMMO_CABINET_AMOUNT: AMMO_CABINET_AMOUNT,
    AMMO_PICKUP_SIZE: AMMO_PICKUP_SIZE,
    KITTEN_BONUS: KITTEN_BONUS,
    KITTEN_TALK_MS: KITTEN_TALK_MS,
    KITTEN_RUN_SPEED: KITTEN_RUN_SPEED,
    KITTEN_LINES: KITTEN_LINES,
    FLOAT_TEXT_MS: FLOAT_TEXT_MS,
    SOUND_VOLUME: SOUND_VOLUME,
    MUSIC_VOLUME: MUSIC_VOLUME,
    MUSIC_CROSSFADE_SEC: MUSIC_CROSSFADE_SEC,
    TITLE_MUSIC_BPM: TITLE_MUSIC_BPM,
    LEADERBOARD_MUSIC_BPM: LEADERBOARD_MUSIC_BPM,
    TITLE_HOLE_STAY_MS: TITLE_HOLE_STAY_MS,
    TITLE_HOLE_LINES: TITLE_HOLE_LINES,
    TOUCH_CONTROLS_KEY: TOUCH_CONTROLS_KEY,
    ROOKIE_SCORE: ROOKIE_SCORE,
    BOSS_SCORE: BOSS_SCORE,
    TIME_LIMIT_MS: TIME_LIMIT_MS,
    TIME_BONUS_PER_SECOND: TIME_BONUS_PER_SECOND,
    LEADERBOARD_KEY: LEADERBOARD_KEY,
    LEADERBOARD_LATEST_KEY: LEADERBOARD_LATEST_KEY,
    LEADERBOARD_LIMIT: LEADERBOARD_LIMIT,
    VERTIXE_TOP3_LINES: VERTIXE_TOP3_LINES,
    NAME_MAX_CHARS: NAME_MAX_CHARS,
    MUSIC_KEY: MUSIC_KEY,
    SFX_KEY: SFX_KEY,
    TOUCH_BUTTON_SIZE: TOUCH_BUTTON_SIZE,
    TOUCH_BUTTON_ALPHA: TOUCH_BUTTON_ALPHA,
    TOUCH_BUTTON_PRESSED_ALPHA: TOUCH_BUTTON_PRESSED_ALPHA,
    TOUCH_BUTTON_GAP: TOUCH_BUTTON_GAP,
    TOUCH_MARGIN_X: TOUCH_MARGIN_X,
    TOUCH_CLUSTER_X: TOUCH_CLUSTER_X,
    TOUCH_BUTTON_Y: TOUCH_BUTTON_Y,
    HEALTH_BAR_WIDTH: HEALTH_BAR_WIDTH,
    HEALTH_BAR_HEIGHT: HEALTH_BAR_HEIGHT,
    BOSS_BAR_X: BOSS_BAR_X,
    BOSS_BAR_Y: BOSS_BAR_Y,
    BOSS_BAR_W: BOSS_BAR_W,
    BOSS_BAR_H: BOSS_BAR_H,
    CORNER_Y: CORNER_Y,
    PAUSE_X: PAUSE_X,
    TOUCH_TOGGLE_X: TOUCH_TOGGLE_X,
    MUSIC_X: MUSIC_X,
    SPEAKER_X: SPEAKER_X,
    BOSS_MAX_HP: BOSS_MAX_HP,
    BOSS_STUCK_PUNCH_DAMAGE: BOSS_STUCK_PUNCH_DAMAGE,
    BOSS_STUCK_SHOT_DAMAGE: BOSS_STUCK_SHOT_DAMAGE,
    BOSS_STUCK_MAJOR_HITS: BOSS_STUCK_MAJOR_HITS,
    BOSS_FREE_PUNCH_DAMAGE: BOSS_FREE_PUNCH_DAMAGE,
    BOSS_FREE_SHOT_DAMAGE: BOSS_FREE_SHOT_DAMAGE,
    BOSS_STUCK_MS: BOSS_STUCK_MS,
    BOSS_TELEGRAPH_MS: BOSS_TELEGRAPH_MS,
    BOSS_INTRO_MS: BOSS_INTRO_MS,
    BOSS_RECOVER_MS: BOSS_RECOVER_MS,
    BOSS_CHARGE_SPEED: BOSS_CHARGE_SPEED,
    BOSS_W: BOSS_W,
    BOSS_H: BOSS_H,
    BOSS_CHARGE_DAMAGE: BOSS_CHARGE_DAMAGE,
    BOSS_KNOCKBACK_SPEED: BOSS_KNOCKBACK_SPEED,
    BOSS_KNOCKBACK_LIFT: BOSS_KNOCKBACK_LIFT,
    BOSS_AMMO_DROP_MIN_MS: BOSS_AMMO_DROP_MIN_MS,
    BOSS_AMMO_DROP_MAX_MS: BOSS_AMMO_DROP_MAX_MS,
    BOSS_AMMO_DROP_AMOUNT: BOSS_AMMO_DROP_AMOUNT,
    ARENA_WALL_THICK: ARENA_WALL_THICK,
    ARENA_WALL_H: ARENA_WALL_H,
    BOSS_FLASH_MS: BOSS_FLASH_MS,
    BOSS_DEFEAT_TALK_MS: BOSS_DEFEAT_TALK_MS,
    CUBE_TAUNT_MS: CUBE_TAUNT_MS,
    CUBE_ESCAPE_SPEED: CUBE_ESCAPE_SPEED,
    CUBE_ESCAPE_MS: CUBE_ESCAPE_MS,
    BOSS_DEFEAT_LINES: BOSS_DEFEAT_LINES,
    CUBE_TAUNT: CUBE_TAUNT,
    BLOCKSTER_SIZE: BLOCKSTER_SIZE,
    BLOCKSTER_TALK_MS: BLOCKSTER_TALK_MS,
    BLOCKSTER_LINE: BLOCKSTER_LINE,
    BLOCKSTER_RESCUED_TEXT: BLOCKSTER_RESCUED_TEXT,
    CAGE_BREAK_MS: CAGE_BREAK_MS,
    LIFT_AFTER_RESCUE_MS: LIFT_AFTER_RESCUE_MS,
    CAGE_FEET_Y: CAGE_FEET_Y,
    CHECKPOINT_HALF_W: CHECKPOINT_HALF_W,
    CHECKPOINT_HALF_H: CHECKPOINT_HALF_H,
    CHECKPOINT_SAFE_MS: CHECKPOINT_SAFE_MS,
    CHECKPOINT_STANDOFF: CHECKPOINT_STANDOFF,
    F2_MAX_HEALTH: F2_MAX_HEALTH,
    UNLOCK_KEY: UNLOCK_KEY,
    SPIKE_DAMAGE: SPIKE_DAMAGE,
    SPIKE_TICK_MS: SPIKE_TICK_MS,
    SPIKE_H: SPIKE_H,
    LIFT_SQUASH_DAMAGE: LIFT_SQUASH_DAMAGE,
    LIFT_SQUASH_COOLDOWN_MS: LIFT_SQUASH_COOLDOWN_MS,
    RATCHET_FULL_MS: RATCHET_FULL_MS,
    RATCHET_MIN_DAMAGE: RATCHET_MIN_DAMAGE,
    RATCHET_FULL_DAMAGE: RATCHET_FULL_DAMAGE,
    RATCHET_MIN_KNOCKBACK: RATCHET_MIN_KNOCKBACK,
    RATCHET_FULL_KNOCKBACK: RATCHET_FULL_KNOCKBACK,
    RATCHET_COOLDOWN_MS: RATCHET_COOLDOWN_MS,
    RATCHET_BONUS_RANGE: RATCHET_BONUS_RANGE,
    RATCHET_BONUS_REACH: RATCHET_BONUS_REACH,
    F2_HEAL_MIN_PCT: F2_HEAL_MIN_PCT,
    F2_HEAL_MAX_PCT: F2_HEAL_MAX_PCT,
    GEAR_ROOKIE_SCORE: GEAR_ROOKIE_SCORE,
    GEAR_ROOKIE_MIN_DAMAGE: GEAR_ROOKIE_MIN_DAMAGE,
    GEAR_ROOKIE_MAX_DAMAGE: GEAR_ROOKIE_MAX_DAMAGE,
    GEAR_ROOKIE_CHARGE_MS: GEAR_ROOKIE_CHARGE_MS,
    GEAR_ROOKIE_MIN_MS: GEAR_ROOKIE_MIN_MS,
    GEAR_ROOKIE_AGGRO: GEAR_ROOKIE_AGGRO,
    GEAR_ROOKIE_HIT_RANGE: GEAR_ROOKIE_HIT_RANGE,
    GEAR_ROOKIE_COOL_MS: GEAR_ROOKIE_COOL_MS,
    GEAR_ROOKIE_SWING_MS: GEAR_ROOKIE_SWING_MS,
    GEAR_DASH_SPEED: GEAR_DASH_SPEED,
    GEAR_ROOKIE_DASH_PAUSE_MS: GEAR_ROOKIE_DASH_PAUSE_MS,
    LEDGE_SHAKE_MS: LEDGE_SHAKE_MS,
    JUNIOR_SCORE: JUNIOR_SCORE,
    JUNIOR_DAMAGE: JUNIOR_DAMAGE,
    JUNIOR_SPEED_MULT: JUNIOR_SPEED_MULT,
    GEAR_BOSS_MAX_HP: GEAR_BOSS_MAX_HP,
    GEAR_BOSS_SCORE: GEAR_BOSS_SCORE,
    GEAR_BOSS_W: GEAR_BOSS_W,
    GEAR_BOSS_H: GEAR_BOSS_H,
    GEAR_BOSS_WINDUP_MS: GEAR_BOSS_WINDUP_MS,
    GEAR_BOSS_RISE_MS: GEAR_BOSS_RISE_MS,
    GEAR_BOSS_SLAM_MS: GEAR_BOSS_SLAM_MS,
    GEAR_BOSS_RECOVER_MS: GEAR_BOSS_RECOVER_MS,
    GEAR_BOSS_STUCK_MS: GEAR_BOSS_STUCK_MS,
    GEAR_BOSS_JUMP_PX: GEAR_BOSS_JUMP_PX,
    GEAR_BOSS_LAND_W: GEAR_BOSS_LAND_W,
    GEAR_BOSS_SLAM_DAMAGE: GEAR_BOSS_SLAM_DAMAGE,
    GEAR_BOSS_STUCK_PUNCH: GEAR_BOSS_STUCK_PUNCH,
    GEAR_BOSS_STUCK_SHOT: GEAR_BOSS_STUCK_SHOT,
    GEAR_BOSS_FREE_PUNCH: GEAR_BOSS_FREE_PUNCH,
    GEAR_BOSS_FREE_SHOT: GEAR_BOSS_FREE_SHOT,
    GEAR_BOSS_STUCK_HITS: GEAR_BOSS_STUCK_HITS,
    EDGE_TALK_MS: EDGE_TALK_MS,
    EDGE_SIZE: EDGE_SIZE,
    EDGE_LINE: EDGE_LINE,
    EDGE_RESCUED_TEXT: EDGE_RESCUED_TEXT,
    GEAR_BOSS_LINES: GEAR_BOSS_LINES,
    SWITCH_DEFS: SWITCH_DEFS,
    SWITCH_WRONG_LINES: SWITCH_WRONG_LINES,
    FACTORY_CAT_LINES: FACTORY_CAT_LINES,
    F2_PHASE2_X: F2_PHASE2_X,
    F2_PHASE3_X: F2_PHASE3_X,
    F2_BOSS_CP_X: F2_BOSS_CP_X,
    F2_BOSS_DOOR_X: F2_BOSS_DOOR_X,
    F2_ARENA_SPAN: F2_ARENA_SPAN,
    F2_SWITCH_X0: F2_SWITCH_X0,
    F2_SWITCH_GAP: F2_SWITCH_GAP,
    F2_GATE_X: F2_GATE_X,
    CLUE_X: CLUE_X,
    F3_MAX_HEALTH: F3_MAX_HEALTH,
    PLASMA_DAMAGE: PLASMA_DAMAGE,
    PLASMA_COOLDOWN_MS: PLASMA_COOLDOWN_MS,
    PLASMA_SPEED: PLASMA_SPEED,
    PLASMA_LIFE_MS: PLASMA_LIFE_MS,
    PLASMA_W: PLASMA_W,
    PLASMA_H: PLASMA_H,
    POWER_ROOKIE_SCORE: POWER_ROOKIE_SCORE,
    POWER_TOUCH_DAMAGE: POWER_TOUCH_DAMAGE,
    POWER_SIGHT: POWER_SIGHT,
    POWER_SAFE: POWER_SAFE,
    WHITE_CUBE_DAMAGE: WHITE_CUBE_DAMAGE,
    WHITE_CUBE_SPEED: WHITE_CUBE_SPEED,
    WHITE_CUBE_KNOCK: WHITE_CUBE_KNOCK,
    WHITE_CUBE_LIFT: WHITE_CUBE_LIFT,
    WHITE_CUBE_SIZE: WHITE_CUBE_SIZE,
    POWER_SHOT_MIN_MS: POWER_SHOT_MIN_MS,
    POWER_SHOT_MAX_MS: POWER_SHOT_MAX_MS,
    PANEL_TICK_MS: PANEL_TICK_MS,
    YELLOW_PANEL_DPS: YELLOW_PANEL_DPS,
    COLOR_PANEL_DPS: COLOR_PANEL_DPS,
    YELLOW_ON_MS: YELLOW_ON_MS,
    YELLOW_OFF_MS: YELLOW_OFF_MS,
    COIL_MAX_HP: COIL_MAX_HP,
    COIL_SCORE: COIL_SCORE,
    COIL_W: COIL_W,
    COIL_H: COIL_H,
    COIL_WARN_MS: COIL_WARN_MS,
    COIL_ZAP_MS: COIL_ZAP_MS,
    COIL_SWEEP_MS: COIL_SWEEP_MS,
    COIL_GAP_MS: COIL_GAP_MS,
    COIL_DROP_MS: COIL_DROP_MS,
    COIL_REPAIR_MS: COIL_REPAIR_MS,
    COIL_RISE_MS: COIL_RISE_MS,
    COIL_LASER_W: COIL_LASER_W,
    COIL_LASER_THICK: COIL_LASER_THICK,
    COIL_YELLOW_DAMAGE: COIL_YELLOW_DAMAGE,
    COIL_RED_DAMAGE: COIL_RED_DAMAGE,
    COIL_LASER_GREEN: COIL_LASER_GREEN,
    COIL_LASER_BLUE: COIL_LASER_BLUE,
    COIL_FLOAT_LIFT: COIL_FLOAT_LIFT,
    COIL_POGO_MS: COIL_POGO_MS,
    QUADRA_TALK_MS: QUADRA_TALK_MS,
    QUADRA_SIZE: QUADRA_SIZE,
    QUADRA_RESCUED_TEXT: QUADRA_RESCUED_TEXT,
    QUADRA_LINES: QUADRA_LINES,
    COIL_BREAK_LINES: COIL_BREAK_LINES,
    POWER_WRONG_LINES: POWER_WRONG_LINES,
    HEN_HINT_EVERY: HEN_HINT_EVERY,
    HEN_HINT_LINES: HEN_HINT_LINES,
    CORE_CAT_LINES: CORE_CAT_LINES,
    F3_PHASE2_X: F3_PHASE2_X,
    F3_PHASE3_X: F3_PHASE3_X,
    F3_BOSS_CP_X: F3_BOSS_CP_X,
    F3_SWITCH_X0: F3_SWITCH_X0,
    F3_SWITCH_GAP: F3_SWITCH_GAP,
    F3_LEVER_X: F3_LEVER_X,
    F3_GATE_X: F3_GATE_X,
    F3_BOSS_DOOR_X: F3_BOSS_DOOR_X,
    F3_ARENA_SPAN: F3_ARENA_SPAN,
    CORE_HINT: CORE_HINT,
    F4_MAX_HEALTH: F4_MAX_HEALTH,
    OOZE_DAMAGE: OOZE_DAMAGE,
    OOZE_SLOW_MS: OOZE_SLOW_MS,
    OOZE_SLOW_FACTOR: OOZE_SLOW_FACTOR,
    WAVE_DAMAGE: WAVE_DAMAGE,
    WAVE_COOLDOWN_MS: WAVE_COOLDOWN_MS,
    WAVE_MAX_AMMO: WAVE_MAX_AMMO,
    WAVE_MAG_SIZE: WAVE_MAG_SIZE,
    WAVE_RELOAD_MS: WAVE_RELOAD_MS,
    WAVE_SPEED: WAVE_SPEED,
    WAVE_LIFE_MS: WAVE_LIFE_MS,
    WAVE_W: WAVE_W,
    WAVE_H: WAVE_H,
    CLONE_AMMO_DROP: CLONE_AMMO_DROP,
    CLONE_HP: CLONE_HP,
    CLONE_DAMAGE: CLONE_DAMAGE,
    CLONE_SCORE: CLONE_SCORE,
    PRIME_CLONE_KINDS: PRIME_CLONE_KINDS,
    CLONE_HP_FOR: CLONE_HP_FOR,
    POWER_JUNIOR_HP: POWER_JUNIOR_HP,
    POWER_JUNIOR_SCORE: POWER_JUNIOR_SCORE,
    PRIME_MAX_HP: PRIME_MAX_HP,
    PRIME_SCORE: PRIME_SCORE,
    PRIME_W: PRIME_W,
    PRIME_H: PRIME_H,
    PRIME_STUCK_MIN_MS: PRIME_STUCK_MIN_MS,
    PRIME_STUCK_MAX_MS: PRIME_STUCK_MAX_MS,
    PRIME_CLONE_MIN: PRIME_CLONE_MIN,
    PRIME_CLONE_MAX: PRIME_CLONE_MAX,
    BOUNCE_VELOCITY: BOUNCE_VELOCITY,
    DNA_KEY_TOTAL: DNA_KEY_TOTAL,
    F5_MAX_HEALTH: F5_MAX_HEALTH,
    FLAIL_DAMAGE: FLAIL_DAMAGE,
    FLAIL_BONUS_RANGE: FLAIL_BONUS_RANGE,
    FLAIL_STUN_MS: FLAIL_STUN_MS,
    RHOMBUS_DAMAGE: RHOMBUS_DAMAGE,
    RHOMBUS_MAG_SIZE: RHOMBUS_MAG_SIZE,
    RHOMBUS_RELOAD_MS: RHOMBUS_RELOAD_MS,
    RHOMBUS_FIRE_MS: RHOMBUS_FIRE_MS,
    RHOMBUS_SPEED: RHOMBUS_SPEED,
    RHOMBUS_LIFE_MS: RHOMBUS_LIFE_MS,
    RHOMBUS_W: RHOMBUS_W,
    RHOMBUS_H: RHOMBUS_H,
    RHOMBUS_START_AMMO: RHOMBUS_START_AMMO,
    TITAN_MAX_HP: TITAN_MAX_HP,
    TITAN_SCORE: TITAN_SCORE,
    TITAN_W: TITAN_W,
    TITAN_H: TITAN_H,
    TITAN_GAP_MS: TITAN_GAP_MS,
    TITAN_DAZE_MS: TITAN_DAZE_MS,
    TITAN_WARN_MS: TITAN_WARN_MS,
    TITAN_WARN_LIFT: TITAN_WARN_LIFT,
    TITAN_SLAM_MS: TITAN_SLAM_MS,
    TITAN_HOP_MS: TITAN_HOP_MS,
    TITAN_HOP_H: TITAN_HOP_H,
    TITAN_HOP_MARGIN: TITAN_HOP_MARGIN,
    TITAN_HOP_MIN_SEP: TITAN_HOP_MIN_SEP,
    TITAN_STUCK_SINK: TITAN_STUCK_SINK,
    TITAN_KNOCK_UP: TITAN_KNOCK_UP,
    TITAN_WAVE_W: TITAN_WAVE_W,
    TITAN_WAVE_HEIGHTS: TITAN_WAVE_HEIGHTS,
    TITAN_WAVE_STAGGER_MS: TITAN_WAVE_STAGGER_MS,
    TITAN_WAVE_RISE_MS: TITAN_WAVE_RISE_MS,
    TITAN_WAVE_HOLD_MS: TITAN_WAVE_HOLD_MS,
    TITAN_WAVE_SINK_MS: TITAN_WAVE_SINK_MS,
    TITAN_SHOCK_MS: TITAN_SHOCK_MS,
    TITAN_SHOCK_DAMAGE: TITAN_SHOCK_DAMAGE,
    CRUSHER_W: CRUSHER_W,
    CRUSHER_H: CRUSHER_H,
    CRUSHER_HANG: CRUSHER_HANG,
    CRUSHER_DROP_SPEED: CRUSHER_DROP_SPEED,
    CRUSHER_RISE_SPEED: CRUSHER_RISE_SPEED,
    CRUSHER_WARN_MS: CRUSHER_WARN_MS,
    CRUSHER_REST_MS: CRUSHER_REST_MS,
    CRUSHER_DAMAGE: CRUSHER_DAMAGE,
    UPGRADE_HP: UPGRADE_HP,
    UPGRADE_ARMOR: UPGRADE_ARMOR,
    UPGRADE_SPEED: UPGRADE_SPEED,
    UPGRADE_FIRE: UPGRADE_FIRE,
    UPGRADE_DAMAGE: UPGRADE_DAMAGE,
    UPGRADE_GOLD_ARMOR: UPGRADE_GOLD_ARMOR,
    UPGRADE_GOLD_SPEED: UPGRADE_GOLD_SPEED,
    UPGRADE_GOLD_DAMAGE: UPGRADE_GOLD_DAMAGE,
    UPGRADE_WHITE_ARMOR: UPGRADE_WHITE_ARMOR,
    UPGRADE_WHITE_SPEED: UPGRADE_WHITE_SPEED,
    UPGRADE_WHITE_DAMAGE: UPGRADE_WHITE_DAMAGE,
    F6_MAX_HEALTH: F6_MAX_HEALTH,
    ULTIMATE_MAX_HP: ULTIMATE_MAX_HP,
    ULTIMATE_SCORE: ULTIMATE_SCORE,
    ULTIMATE_W: ULTIMATE_W,
    ULTIMATE_H: ULTIMATE_H,
    ULTIMATE_COLOR_1: ULTIMATE_COLOR_1,
    ULTIMATE_COLOR_2: ULTIMATE_COLOR_2,
    ULTIMATE_COLOR_3: ULTIMATE_COLOR_3,
    ULTIMATE_INTRO_MS: ULTIMATE_INTRO_MS,
    ULTIMATE_PHASE_MS: ULTIMATE_PHASE_MS,
    ULTIMATE_GAP_1: ULTIMATE_GAP_1,
    ULTIMATE_GAP_2: ULTIMATE_GAP_2,
    ULTIMATE_GAP_3: ULTIMATE_GAP_3,
    ULTIMATE_OVERLAP_MS: ULTIMATE_OVERLAP_MS,
    ULTIMATE_TELEGRAPH_MS: ULTIMATE_TELEGRAPH_MS,
    ULTIMATE_RAIN_MS: ULTIMATE_RAIN_MS,
    ULTIMATE_LASER_MS: ULTIMATE_LASER_MS,
    ULTIMATE_ZAP_MS: ULTIMATE_ZAP_MS,
    ULTIMATE_CLAW_MS: ULTIMATE_CLAW_MS,
    ULTIMATE_SUMMON_MS: ULTIMATE_SUMMON_MS,
    ULTIMATE_RAIN_DAMAGE: ULTIMATE_RAIN_DAMAGE,
    ULTIMATE_LASER_DAMAGE: ULTIMATE_LASER_DAMAGE,
    ULTIMATE_ZAP_DAMAGE: ULTIMATE_ZAP_DAMAGE,
    ULTIMATE_CLAW_DAMAGE: ULTIMATE_CLAW_DAMAGE,
    ULTIMATE_SHRINK_MS: ULTIMATE_SHRINK_MS,
    ULTIMATE_RUN_MS: ULTIMATE_RUN_MS,
    ULTIMATE_TALK_MS: ULTIMATE_TALK_MS,
    ULTIMATE_SUN_MS: ULTIMATE_SUN_MS,
    ULTIMATE_BAND_TOP: ULTIMATE_BAND_TOP,
    ULTIMATE_BAND_MID: ULTIMATE_BAND_MID,
    VIEW_WIDTH: VIEW_WIDTH,
    VIEW_HEIGHT: VIEW_HEIGHT,
    WORLD_HEIGHT: WORLD_HEIGHT,
    GROUND_TOP: GROUND_TOP,
    PHASE2_X: PHASE2_X,
    PHASE3_X: PHASE3_X,
    BOSS_CP_X: BOSS_CP_X,
    BOSS_DOOR_X: BOSS_DOOR_X,
    BOSS_DOOR_W: BOSS_DOOR_W,
    ARENA_LEFT: ARENA_LEFT,
    ARENA_RIGHT: ARENA_RIGHT,
    LIFT_X: LIFT_X,
    WORLD_WIDTH: WORLD_WIDTH,
    PLAYER_SIZE: PLAYER_SIZE,
    FIST_RADIUS: FIST_RADIUS,
    FIST_GAP: FIST_GAP,
    FIST_OFFSET: FIST_OFFSET,
    ROOKIE_SIZE: ROOKIE_SIZE,
    ROOKIE_FIST_RADIUS: ROOKIE_FIST_RADIUS,
    ROOKIE_FIST_GAP: ROOKIE_FIST_GAP,
    ROOKIE_FIST_OFFSET: ROOKIE_FIST_OFFSET,
    START_X: START_X,
    START_Y: START_Y,
    FONT: FONT,
    HINT_BAR_HEIGHT: HINT_BAR_HEIGHT,
    KEYBOARD_HINT: KEYBOARD_HINT,
    FACTORY_HINT: FACTORY_HINT,
    TOUCH_HINT: TOUCH_HINT
  };
})();
