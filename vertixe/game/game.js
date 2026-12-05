// VertiXe. Floor 1 is the lobby laboratory. Floor 2 is the factory.
// Floor 3 is the Power Core. Each floor starts him with his fists.
// A file cabinet can hand him the Black Cube Gun. On Floor 2, another cabinet
// hands him the Gear Ratchet, which replaces the fist. On Floor 3 he finds the
// gun, the ratchet, and then the Plasma Gun, which replaces the cube gun.
// Gray Rookie Squares patrol and chase on their own platform.
// ROOKIES_CHANGE_LEVELS lets a later chapter hop them one level. It stays off.
// A kitten is hiding somewhere. A mini-boss waits in a room at the end of each floor.
// Open index.html to play. A title screen comes up first.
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
  // Floor 2 starts higher. applyFloor sets MAX_HEALTH before the level builds.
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
  const FIRE_COOLDOWN_MS = 240;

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

  // Beats per minute. The boss loop is faster.
  const LEVEL_BPM = 118;
  const BOSS_BPM = 156;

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

  // Funky robot groove. Rests on the melody, bass on the bounce.
  const F2_LEVEL_BPM = 104;
  const F2_LEVEL_MELODY = [
    0, 74, 0, 77, 74, 0, 81, 77,
    0, 79, 0, 76, 72, 0, 74, 0,
    0, 77, 81, 0, 84, 81, 0, 77,
    74, 0, 72, 74, 0, 77, 74, 0
  ];
  const F2_LEVEL_BASS = [
    38, 0, 38, 50, 38, 0, 45, 38,
    36, 0, 36, 48, 36, 0, 43, 36,
    41, 0, 41, 53, 41, 0, 45, 41,
    38, 0, 43, 38, 36, 0, 38, 43
  ];

  // Faster, heavier, still a tune. Hats stay on, same as the Floor 1 boss loop.
  const F2_BOSS_BPM = 176;
  const F2_BOSS_MELODY = [
    70, 0, 74, 77, 82, 77, 74, 70,
    68, 70, 74, 0, 77, 74, 70, 65,
    70, 74, 77, 82, 84, 82, 77, 74,
    70, 0, 65, 68, 70, 74, 70, 65
  ];
  const F2_BOSS_BASS = [
    34, 34, 46, 34, 34, 0, 41, 34,
    32, 32, 44, 32, 32, 0, 39, 32,
    34, 34, 46, 34, 41, 41, 34, 0,
    29, 29, 41, 34, 32, 0, 34, 34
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

  // Power Core loop. Buzzy lead, major arpeggios, upbeat. Not a scare.
  // The Tesla coil fight plays this same loop faster (F3_BOSS_BPM).
  const F3_LEVEL_BPM = 120;
  const F3_BOSS_BPM = 168;
  const F3_LEVEL_MELODY = [
    72, 76, 79, 84, 79, 76, 84, 88,
    77, 81, 84, 89, 84, 81, 77, 72,
    79, 83, 86, 91, 86, 83, 79, 74,
    72, 76, 79, 84, 88, 84, 79, 72
  ];
  const F3_LEVEL_BASS = [
    48, 0, 48, 55, 48, 0, 52, 48,
    41, 0, 41, 53, 41, 0, 48, 41,
    43, 0, 43, 55, 43, 0, 50, 43,
    48, 0, 52, 48, 55, 0, 48, 43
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

  const CORE_HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Punch: Shift or F (opens cabinets)\nFire: hold E     Plasma Gun waits 2 seconds     Pause: P or Esc     Mute: M     Music: N";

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
  // applyFloor writes these again so a Floor 2 visit cannot leak into Floor 1.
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

  const KEYBOARD_HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Punch: Shift or F (opens cabinets)\nFire: hold E     Pause: P or Esc     Mute: M     Music: N     Touch controls (T)";
  const FACTORY_HINT = "Move: Arrows or WASD     Jump: Up, W, Space     Ratchet: hold F, release to swing\nFire: hold E     Punch opens cabinets     Pause: P or Esc     Mute: M     Music: N";
  const TOUCH_HINT = "Left, Right, Punch, Jump, Fire     Punch opens cabinets\nPause: P or Esc     Mute: M     Music: N     Touch controls (T)     Keys work too";

  // Level music, eighth notes. 0 is a rest. Midi numbers, C major, upbeat.
  const LEVEL_MELODY = [
    76, 79, 81, 79, 72, 74, 76, 79,
    81, 84, 83, 81, 79, 76, 74, 72,
    76, 79, 81, 79, 77, 76, 74, 77,
    76, 72, 74, 76, 79, 77, 76, 74
  ];
  const LEVEL_BASS = [
    48, 0, 48, 0, 53, 0, 53, 0,
    55, 0, 55, 0, 48, 0, 43, 0,
    48, 0, 48, 0, 53, 0, 45, 0,
    55, 0, 43, 0, 48, 0, 48, 0
  ];

  // Boss music. Faster, A minor, still a tune and not a scare.
  const BOSS_MELODY = [
    69, 72, 76, 81, 79, 76, 72, 74,
    76, 79, 81, 84, 83, 81, 79, 76,
    69, 72, 76, 79, 77, 76, 74, 72,
    74, 76, 79, 76, 72, 69, 72, 76
  ];
  const BOSS_BASS = [
    45, 45, 0, 45, 40, 40, 0, 40,
    41, 41, 0, 41, 40, 40, 45, 0,
    45, 45, 0, 45, 43, 43, 40, 0,
    45, 45, 40, 40, 45, 0, 45, 0
  ];

  function ground(x, w, arena) {
    return {
      x: x,
      y: GROUND_TOP,
      w: w,
      h: WORLD_HEIGHT - GROUND_TOP,
      color: 0x2c3548,
      lip: 0x9aa8bc,
      arena: !!arena
    };
  }

  function step(x, top, w) {
    return {
      x: x,
      y: top,
      w: w,
      h: GROUND_TOP - top,
      color: 0x46526c,
      lip: 0xd5deea
    };
  }

  function shelf(x, top, w, color, lip) {
    return {
      x: x,
      y: top,
      w: w,
      h: 22,
      color: color == null ? 0x46526c : color,
      lip: lip == null ? 0xd5deea : lip,
      oneWay: true
    };
  }

  // Hen-Fish climbs. Four floating blocks, staggered, then a thin ledge.
  // Rises stay under a normal jump (about 106 pixels). The first block is
  // high enough that a walk on the floor below clears the hanging spikes.
  const PARKOUR_BLOCK_W = 96;
  const PARKOUR_BLOCK_H = 16;
  const PARKOUR_GAP = 30;
  const PARKOUR_LEDGE_W = 64;
  const PARKOUR_LEDGE_H = 12;
  const PARKOUR_SPIKE_H = 10;
  const PARKOUR_SPIKE_INSET = 16;
  const PARKOUR_FIRST_RISE = 80;
  const PARKOUR_RISE = 68;
  const PARKOUR_LEDGE_RISE = 64;

  function floatBlock(x, top, w, h, extra) {
    const block = {
      x: x,
      y: top,
      w: w,
      h: h,
      color: 0x46526c,
      lip: 0xd5deea
    };
    if (extra) {
      const keys = Object.keys(extra);
      for (let i = 0; i < keys.length; i += 1) {
        block[keys[i]] = extra[keys[i]];
      }
    }
    return block;
  }

  // originX is the left edge of the first block. floorTop is the deck he
  // jumps from (the ground, or a shelf a lift already reaches).
  function makeParkour(originX, floorTop, id) {
    const w = PARKOUR_BLOCK_W;
    const gap = PARKOUR_GAP;
    const right = originX + w + gap;
    let top = floorTop - PARKOUR_FIRST_RISE;
    const blocks = [];
    for (let i = 0; i < 4; i += 1) {
      if (i > 0) {
        top -= PARKOUR_RISE;
      }
      const x = i % 2 === 0 ? originX : right;
      blocks.push(floatBlock(x, top, w, PARKOUR_BLOCK_H, { climb: id, step: i }));
    }
    const ledgeTop = top - PARKOUR_LEDGE_RISE;
    const ledgeX = right + w + 18;
    const ledge = floatBlock(ledgeX, ledgeTop, PARKOUR_LEDGE_W, PARKOUR_LEDGE_H, {
      perch: true,
      perchId: id
    });
    const spikes = [];
    for (let i = 0; i < blocks.length; i += 1) {
      const b = blocks[i];
      spikes.push({
        id: id,
        x: b.x + PARKOUR_SPIKE_INSET,
        w: b.w - PARKOUR_SPIKE_INSET * 2,
        y: b.y + b.h,
        h: PARKOUR_SPIKE_H
      });
    }
    const gear = {
      id: id,
      x: originX + w + gap / 2,
      y: (blocks[1].y + blocks[2].y) / 2
    };
    const kittenX = ledgeX + PARKOUR_LEDGE_W / 2;
    const steps = [];
    for (let i = 0; i < blocks.length; i += 1) {
      steps.push({
        x: blocks[i].x + blocks[i].w / 2,
        top: blocks[i].y,
        half: blocks[i].w / 2
      });
    }
    steps.push({ x: kittenX, top: ledgeTop, half: PARKOUR_LEDGE_W / 2 });
    return {
      solids: blocks.concat([ledge]),
      spikes: spikes,
      gear: gear,
      kitten: {
        id: id,
        x: kittenX,
        platformTop: ledgeTop,
        floorTop: floorTop,
        launchX: originX - 64,
        steps: steps
      }
    };
  }

  // x and y are the top-left corner. Full steps reach the ground.
  // Thin shelves can be jumped through from below. arena floors are for the
  // boss room only: Rookies do not patrol them, so they stay out of that room.
  // Hen-Fish's climb sits over open lobby ground, left of the glass-atrium lamp.
  const F1_CLIMB = makeParkour(4500, GROUND_TOP, "f1");

  let SOLIDS = [
    // Phase 1, the lobby, through the phase-2 gate. Same steps as the old lab.
    ground(0, 5080),
    step(300, 936, 220),
    step(500, 848, 250),
    step(860, 948, 130),
    shelf(1020, 868, 220),
    step(1560, 932, 200),
    step(1740, 844, 250),
    shelf(2080, 860, 170),
    step(2360, 968, 64),
    step(2680, 930, 200),
    step(2860, 842, 240),
    shelf(3140, 754, 200),
    shelf(2920, 668, 150),
    step(3520, 936, 170),
    step(3670, 848, 230),
    step(3920, 960, 110),
    shelf(4040, 900, 200),

    // Phase 2, broken islands. Gaps are about 88 pixels, a running hop.
    ground(5168, 780),
    step(5360, 932, 180),
    shelf(5580, 844, 200),
    ground(6036, 764),
    step(6220, 948, 70),
    ground(6888, 800),
    step(7080, 932, 180),
    step(7240, 844, 230),
    shelf(7520, 756, 150),
    ground(7776, 904),
    shelf(8400, 940, 180),
    ground(8768, 644),

    // Phase 3, a required climb, then stepping stones over pits.
    ground(9532, 1080),
    step(9780, 928, 220),
    step(9980, 840, 280),
    shelf(10240, 752, 180),
    shelf(10430, 664, 160),
    shelf(10220, 576, 160),
    ground(10712, 240),
    ground(11048, 220),
    step(11364, 936, 186),
    step(11520, 868, 316),
    ground(11790, 1580),
    step(12180, 936, 160),
    step(12320, 848, 240),
    shelf(12620, 760, 160),

    // Boss room floor. Rookies ignore it.
    ground(13350, WORLD_WIDTH - 13350, true)
  ].concat(F1_CLIMB.solids);

  // Where each Rookie starts. It walks the platform under its feet.
  // Anything that starts in the boss room would not come back. None do.
  let ROOKIE_SPOTS = [
    { x: 400, platformTop: 936 },
    { x: 1130, platformTop: 868 },
    { x: 1890, platformTop: 844 },
    { x: 2160, platformTop: 860 },
    { x: 2160, platformTop: GROUND_TOP },
    { x: 3240, platformTop: 754 },
    { x: 4140, platformTop: 900 },
    // Was 4900, twenty pixels from the phase-2 lamp's old walk. Past the standoff now.
    { x: 5020, platformTop: GROUND_TOP },
    { x: 5300, platformTop: GROUND_TOP },
    { x: 5680, platformTop: 844 },
    { x: 6500, platformTop: GROUND_TOP },
    { x: 7000, platformTop: GROUND_TOP },
    { x: 7590, platformTop: 756 },
    { x: 8200, platformTop: GROUND_TOP },
    { x: 9320, platformTop: GROUND_TOP },
    { x: 9640, platformTop: GROUND_TOP },
    { x: 10500, platformTop: GROUND_TOP },
    { x: 10840, platformTop: GROUND_TOP },
    { x: 11740, platformTop: 868 },
    { x: 12020, platformTop: GROUND_TOP },
    { x: 12780, platformTop: GROUND_TOP },
    { x: 13020, platformTop: GROUND_TOP }
  ];

  // kind is "heal", "gun", or "ammo".
  // The gun cabinet is still early, on the second step.
  // Total ammo has no maximum. Each ammo pickup is capped by CH1_MAX_AMMO_PICKUP.
  let CABINETS = [
    { x: 180, platformTop: GROUND_TOP, kind: "heal" },
    { x: 640, platformTop: 848, kind: "gun" },
    { x: 1280, platformTop: GROUND_TOP, kind: "ammo", ammo: AMMO_CABINET_AMOUNT },
    { x: 2500, platformTop: GROUND_TOP, kind: "ammo", ammo: AMMO_CABINET_AMOUNT },
    { x: 1660, platformTop: 932, kind: "heal" },
    { x: 3010, platformTop: 842, kind: "heal" },
    { x: 3820, platformTop: 848, kind: "heal" },
    { x: 4360, platformTop: GROUND_TOP, kind: "heal" },
    { x: 5440, platformTop: 932, kind: "heal" },
    { x: 6600, platformTop: GROUND_TOP, kind: "ammo", ammo: AMMO_CABINET_AMOUNT },
    { x: 8300, platformTop: GROUND_TOP, kind: "ammo", ammo: AMMO_CABINET_AMOUNT },
    { x: 7380, platformTop: 844, kind: "heal" },
    { x: 8000, platformTop: GROUND_TOP, kind: "heal" },
    { x: 9200, platformTop: GROUND_TOP, kind: "heal" },
    { x: 9600, platformTop: GROUND_TOP, kind: "heal" },
    { x: 10100, platformTop: 840, kind: "heal" },
    { x: 12080, platformTop: GROUND_TOP, kind: "heal" },
    { x: 11140, platformTop: GROUND_TOP, kind: "ammo", ammo: AMMO_CABINET_AMOUNT },
    { x: 12480, platformTop: 848, kind: "ammo", ammo: AMMO_CABINET_AMOUNT },
    { x: 12920, platformTop: GROUND_TOP, kind: "heal" },
    { x: 13240, platformTop: GROUND_TOP, kind: "heal" }
  ];

  // Hen-Fish sits on the thin ledge at the top of his climb.
  let KITTEN_SPOT = F1_CLIMB.kitten;

  let CHECKPOINT_SPOTS = [
    { x: 160, platformTop: GROUND_TOP },
    { x: PHASE2_X, platformTop: GROUND_TOP },
    { x: PHASE3_X, platformTop: GROUND_TOP },
    { x: BOSS_CP_X, platformTop: GROUND_TOP }
  ];

  // Captured once, while the lets still hold the lobby. applyFloor(1) puts them back.
  const F1_SOLIDS = SOLIDS;
  const F1_ROOKIES = ROOKIE_SPOTS;
  const F1_CABINETS = CABINETS;
  const F1_CHECKPOINTS = CHECKPOINT_SPOTS;
  const F1_KITTEN = KITTEN_SPOT;
  const F1_HANGING = F1_CLIMB.spikes;
  const F1_GEARS = [F1_CLIMB.gear];
  const F1_LAYOUT = {
    phase2: PHASE2_X,
    phase3: PHASE3_X,
    bossCp: BOSS_CP_X,
    door: BOSS_DOOR_X,
    arenaSpan: ARENA_RIGHT - ARENA_LEFT,
    world: WORLD_WIDTH,
    maxHealth: MAX_HEALTH
  };

  let activeFloor = 1;
  let f2Built = null;
  let f3Built = null;
  let spikeStrips = [];
  let hangingSpecs = [];
  let climbGears = [];
  let perches = [];
  let activePerch = null;
  let spikeTouching = false;
  let spikeTickMs = 0;
  let hangingTouching = false;
  let movers = [];
  let squashCooldown = 0;
  let puzzleOrder = [];
  let crateColors = [];
  let puzzleProgress = 0;
  let puzzleSolved = false;
  let gearSwitches = [];
  let clueCrates = [];
  let puzzleGate = null;
  let hasRatchet = false;
  let ratchetCharging = false;
  let ratchetCharge = 0;
  let swingRatio = 0;
  let heldRatchet = null;
  let chargeMeter = null;
  let activePunchRange = PUNCH_RANGE;
  let hasPlasma = false;
  let panelMode = "green";
  let panelContact = false;
  let panelTickMs = 0;
  let panelGfx = null;
  let panelButton = null;
  let powerSwitches = [];
  let powerCombo = [true, false, true];
  let powerLever = null;
  let powerWrongPulls = 0;
  let powerRevealed = [];
  let laserButton = null;
  let arenaHousing = null;
  let arenaEmitter = null;
  let arenaGlow = null;
  let arenaBeam = null;

  function readUnlocked() {
    try {
      const n = parseInt(window.localStorage.getItem(UNLOCK_KEY), 10);
      if (n >= 3) {
        return 3;
      }
      if (n >= 2) {
        return 2;
      }
    } catch (err) {
      return 1;
    }
    return 1;
  }

  function writeUnlocked(n) {
    try {
      const next = Math.max(readUnlocked(), n);
      window.localStorage.setItem(UNLOCK_KEY, String(next));
    } catch (err) {
      // A private window can refuse storage. This visit still remembers the unlock.
    }
  }

  function buildFloor2() {
    if (f2Built) {
      return f2Built;
    }
    const arenaLeft = F2_BOSS_DOOR_X + BOSS_DOOR_W + 30;
    const arenaRight = arenaLeft + F2_ARENA_SPAN;
    const liftX = arenaRight + 90;
    const world = liftX + 150;
    const arenaGroundX = F2_BOSS_DOOR_X - 80;
    const ammo = { kind: "ammo", ammo: AMMO_CABINET_AMOUNT };
    // Beside the shelves the lifts already serve, plus one climb off the floor.
    const f2Climbs = [
      makeParkour(3280, 760, "a"),
      makeParkour(4480, 780, "b"),
      makeParkour(6700, 640, "c"),
      makeParkour(7120, GROUND_TOP, "d"),
      makeParkour(12060, 620, "e")
    ];
    const climbSolids = f2Climbs.reduce(function (list, climb) {
      return list.concat(climb.solids);
    }, []);
    f2Built = {
      phase2: F2_PHASE2_X,
      phase3: F2_PHASE3_X,
      bossCp: F2_BOSS_CP_X,
      door: F2_BOSS_DOOR_X,
      arenaLeft: arenaLeft,
      arenaRight: arenaRight,
      liftX: liftX,
      world: world,
      solids: [
        ground(0, 4900),
        step(480, 936, 220),
        step(660, 852, 240),
        step(1600, 940, 180),
        step(2500, 936, 200),
        shelf(3000, 760, 240),
        shelf(4240, 780, 200),

        ground(4988, 5000),
        step(5400, 936, 200),
        step(6200, 930, 180),
        shelf(6360, 640, 300),
        step(7600, 936, 220),
        // Was 168 tall, above a single jump. 92 is under the measured hop.
        step(8200, 928, 240),
        shelf(8720, 760, 180),
        step(9000, 936, 200),

        ground(10076, arenaGroundX - 10076 + 16),
        step(10800, 936, 200),
        step(11600, 930, 120),
        shelf(11820, 620, 200),
        step(12800, 936, 220),
        // Was 168 tall and blocked the shipping run. One jump clears 92.
        step(13600, 928, 260),
        step(15000, 936, 200),

        ground(arenaGroundX, world - arenaGroundX, true)
      ].concat(climbSolids),
      // Left to right. The 3rd is the gun. The 7th is the ratchet.
      // The gun used to sit inside the step at x=1600. It is on open ground now.
      // The other twelve split evenly: heal, ammo, heal, ammo...
      cabinets: [
        { x: 360, platformTop: GROUND_TOP, kind: "heal" },
        { x: 980, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo.ammo },
        { x: 1960, platformTop: GROUND_TOP, kind: "gun" },
        { x: 2400, platformTop: GROUND_TOP, kind: "heal" },
        { x: 3120, platformTop: 760, kind: "ammo", ammo: ammo.ammo },
        { x: 5800, platformTop: GROUND_TOP, kind: "heal" },
        { x: 7000, platformTop: GROUND_TOP, kind: "ratchet" },
        { x: 8600, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo.ammo },
        { x: 9400, platformTop: GROUND_TOP, kind: "heal" },
        { x: 11240, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo.ammo },
        { x: 11870, platformTop: 620, kind: "heal" },
        { x: 13220, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo.ammo },
        { x: 14200, platformTop: GROUND_TOP, kind: "heal" },
        { x: 15480, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo.ammo }
      ],
      rookies: [
        // Was 800, inside the step that covers x 660–900, so he spawned in the block.
        { x: 1100, platformTop: GROUND_TOP, kind: "gear" },
        { x: 760, platformTop: 852, kind: "junior" },
        { x: 1500, platformTop: GROUND_TOP, kind: "junior" },
        { x: 2300, platformTop: GROUND_TOP, kind: "gear" },
        { x: 2800, platformTop: GROUND_TOP, kind: "gear" },
        { x: 3300, platformTop: GROUND_TOP, kind: "junior" },
        { x: 4200, platformTop: GROUND_TOP, kind: "gear" },
        { x: 6100, platformTop: GROUND_TOP, kind: "junior" },
        { x: 6800, platformTop: GROUND_TOP, kind: "junior" },
        { x: 7500, platformTop: GROUND_TOP, kind: "gear" },
        { x: 8320, platformTop: 928, kind: "gear" },
        { x: 9700, platformTop: GROUND_TOP, kind: "gear" },
        { x: 10720, platformTop: GROUND_TOP, kind: "junior" },
        { x: 11400, platformTop: GROUND_TOP, kind: "gear" },
        { x: 12640, platformTop: GROUND_TOP, kind: "junior" },
        { x: 13120, platformTop: GROUND_TOP, kind: "gear" },
        { x: 14000, platformTop: GROUND_TOP, kind: "junior" },
        // Was 14920, behind the step before the boss lamp, so the lamp never saw him.
        { x: 15520, platformTop: GROUND_TOP, kind: "junior" }
      ],
      checkpoints: [
        { x: 200, platformTop: GROUND_TOP },
        { x: F2_PHASE2_X, platformTop: GROUND_TOP },
        { x: F2_PHASE3_X, platformTop: GROUND_TOP },
        { x: F2_BOSS_CP_X, platformTop: GROUND_TOP }
      ],
      // Five climbs. One kitten is chosen each run. Four start on a shelf
      // a gear lift already reaches, then zigzag up. The fourth is a ground climb.
      kittens: f2Climbs.map(function (climb) {
        return climb.kitten;
      }),
      hanging: f2Climbs.reduce(function (list, climb) {
        return list.concat(climb.spikes);
      }, []),
      gears: f2Climbs.map(function (climb) {
        return climb.gear;
      }),
      spikes: [
        // Each row is 30% shorter and still centered on its old spot.
        // Floor 1 has no spike rows. The 3rd Floor 2 row was already cut in #17.
        { x: 1295, w: 70 },
        { x: 2066.5, w: 77 },
        { x: 3820, w: 80 },
        { x: 5215, w: 70 },
        // Was 7819.5, half a pixel inside the step that ends at 7820.
        { x: 7848, w: 91 },
        // Was 9115, drawn inside the step at 9000. Now on open ground past it.
        { x: 9248, w: 70 },
        { x: 10536.5, w: 77 },
        { x: 12378, w: 84 },
        { x: 14655, w: 70 }
      ],
      // Each gear turns with the platform it drives.
      // low meets the floor so he can walk on. high meets the shelf.
      // The deck overlaps the shelf by about 70 pixels, then he steps off.
      lifts: [
        // Center sits clear of the shelf. The right end overlaps it by about 56px.
        { x: 2936, w: 240, low: GROUND_TOP, high: 760, period: 3200, phase: 0 },
        { x: 4176, w: 240, low: GROUND_TOP, high: 780, period: 3000, phase: 0.7 },
        { x: 6296, w: 240, low: GROUND_TOP, high: 640, period: 3600, phase: 1.4 },
        { x: 11840, w: 180, low: GROUND_TOP, high: 620, period: 3400, phase: 2.1 }
      ]
    };
    return f2Built;
  }

  function buildFloor3() {
    if (f3Built) {
      return f3Built;
    }
    const arenaLeft = F3_BOSS_DOOR_X + BOSS_DOOR_W + 30;
    const arenaRight = arenaLeft + F3_ARENA_SPAN;
    const liftX = arenaRight + 90;
    const world = liftX + 150;
    const arenaGroundX = F3_BOSS_DOOR_X - 80;
    const ammo = AMMO_CABINET_AMOUNT;
    const climb = makeParkour(11240, GROUND_TOP, "core");
    const deck = 0x24506a;
    const deckLip = 0x7dffe0;
    f3Built = {
      phase2: F3_PHASE2_X,
      phase3: F3_PHASE3_X,
      bossCp: F3_BOSS_CP_X,
      door: F3_BOSS_DOOR_X,
      arenaLeft: arenaLeft,
      arenaRight: arenaRight,
      liftX: liftX,
      world: world,
      solids: [
        ground(0, 4240),
        step(640, 928, 180),
        step(1200, 928, 200),
        shelf(1680, 928, 160),
        step(2300, 928, 200),
        shelf(3260, 928, 300),
        step(3720, 928, 180),

        ground(4320, 5600),
        step(4680, 928, 180),
        shelf(5460, 928, 200),
        step(6400, 928, 200),
        shelf(7000, 928, 180),
        shelf(8580, 928, 560),
        step(9480, 928, 160),

        ground(10000, arenaGroundX - 10000 + 16),
        step(10440, 928, 180),
        shelf(13480, 928, 300),
        step(14040, 928, 180),

        ground(arenaGroundX, world - arenaGroundX, true),
        shelf(arenaLeft + 170, GROUND_TOP - 88, 150, deck, deckLip),
        shelf(arenaLeft + 470, GROUND_TOP - 88, 160, deck, deckLip),
        shelf(arenaLeft + 800, GROUND_TOP - 88, 150, deck, deckLip)
      ].concat(climb.solids),
      cabinets: [
        { x: 240, platformTop: GROUND_TOP, kind: "heal" },
        { x: 520, platformTop: GROUND_TOP, kind: "gun" },
        { x: 900, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo },
        { x: 1600, platformTop: GROUND_TOP, kind: "ratchet" },
        { x: 2200, platformTop: GROUND_TOP, kind: "heal" },
        { x: 3100, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo },
        { x: 4580, platformTop: GROUND_TOP, kind: "heal" },
        { x: 6200, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo },
        { x: 7400, platformTop: GROUND_TOP, kind: "plasma" },
        { x: 8800, platformTop: GROUND_TOP, kind: "heal" },
        { x: 10840, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo },
        { x: 12440, platformTop: GROUND_TOP, kind: "heal" },
        { x: 13680, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo },
        { x: 14640, platformTop: GROUND_TOP, kind: "heal" }
      ],
      rookies: [
        { x: 2100, platformTop: GROUND_TOP, kind: "power" },
        { x: 1100, platformTop: GROUND_TOP, kind: "junior" },
        { x: 1900, platformTop: GROUND_TOP, kind: "power" },
        { x: 2750, platformTop: GROUND_TOP, kind: "gear" },
        { x: 3000, platformTop: GROUND_TOP, kind: "power" },
        { x: 3500, platformTop: GROUND_TOP, kind: "power" },
        { x: 5000, platformTop: GROUND_TOP, kind: "power" },
        { x: 6100, platformTop: GROUND_TOP, kind: "junior" },
        { x: 6800, platformTop: GROUND_TOP, kind: "power" },
        { x: 7600, platformTop: GROUND_TOP, kind: "power" },
        { x: 8400, platformTop: GROUND_TOP, kind: "gear" },
        { x: 9300, platformTop: GROUND_TOP, kind: "power" },
        { x: 10400, platformTop: GROUND_TOP, kind: "power" },
        { x: 10950, platformTop: GROUND_TOP, kind: "junior" },
        { x: 11880, platformTop: GROUND_TOP, kind: "power" },
        { x: 12320, platformTop: GROUND_TOP, kind: "gear" },
        { x: 13750, platformTop: GROUND_TOP, kind: "junior" },
        { x: 14550, platformTop: GROUND_TOP, kind: "power" }
      ],
      checkpoints: [
        { x: 200, platformTop: GROUND_TOP },
        { x: F3_PHASE2_X, platformTop: GROUND_TOP },
        { x: F3_PHASE3_X, platformTop: GROUND_TOP },
        { x: F3_BOSS_CP_X, platformTop: GROUND_TOP }
      ],
      // One spot is chosen each run. The climb reuses the Floor 1–2 parkour.
      // The other three sit on open ground, clear of panels and spikes.
      kittens: [
        { x: 1520, platformTop: GROUND_TOP, spot: "generator" },
        { x: 6650, platformTop: GROUND_TOP, spot: "battery" },
        { x: 10760, platformTop: GROUND_TOP, spot: "wire" },
        climb.kitten
      ],
      hanging: climb.spikes,
      gears: [climb.gear],
      spikes: [
        { x: 2050, w: 56 },
        { x: 4480, w: 56 },
        { x: 7100, w: 56 },
        { x: 11950, w: 50 }
      ],
      // Yellow pulses. Red is rare. Green and blue trade places from one button.
      // Every strip has a gap or a shelf, so both button colors can be walked.
      panels: [
        { x: 3320, w: 200, kind: "yellow", top: GROUND_TOP },
        { x: 5200, w: 110, kind: "green", top: GROUND_TOP },
        { x: 5400, w: 110, kind: "blue", top: GROUND_TOP },
        { x: 5620, w: 110, kind: "green", top: GROUND_TOP },
        { x: 5820, w: 110, kind: "blue", top: GROUND_TOP },
        { x: 8680, w: 60, kind: "red", top: GROUND_TOP },
        { x: 8980, w: 60, kind: "red", top: GROUND_TOP },
        { x: 12620, w: 110, kind: "green", top: GROUND_TOP },
        { x: 12840, w: 110, kind: "blue", top: GROUND_TOP },
        { x: 13060, w: 110, kind: "green", top: GROUND_TOP },
        { x: 13280, w: 110, kind: "blue", top: GROUND_TOP },
        { x: 13560, w: 160, kind: "yellow", top: GROUND_TOP }
      ],
      panelButton: { x: 4880 },
      decor: [
        { x: 1520, kind: "generator" },
        { x: 6650, kind: "battery" },
        { x: 10760, kind: "wire" }
      ]
    };
    return f3Built;
  }

  function applyFloor(id) {
    activeFloor = id === 3 ? 3 : id === 2 ? 2 : 1;
    if (activeFloor === 3) {
      const built = buildFloor3();
      PHASE2_X = built.phase2;
      PHASE3_X = built.phase3;
      BOSS_CP_X = built.bossCp;
      BOSS_DOOR_X = built.door;
      ARENA_LEFT = built.arenaLeft;
      ARENA_RIGHT = built.arenaRight;
      LIFT_X = built.liftX;
      WORLD_WIDTH = built.world;
      SOLIDS = built.solids;
      ROOKIE_SPOTS = built.rookies;
      CABINETS = built.cabinets;
      CHECKPOINT_SPOTS = built.checkpoints;
      const pick = Math.floor(Math.random() * built.kittens.length);
      KITTEN_SPOT = built.kittens[pick];
      hangingSpecs = built.hanging;
      climbGears = built.gears;
      MAX_HEALTH = F3_MAX_HEALTH;
      return;
    }
    if (activeFloor === 2) {
      const built = buildFloor2();
      PHASE2_X = built.phase2;
      PHASE3_X = built.phase3;
      BOSS_CP_X = built.bossCp;
      BOSS_DOOR_X = built.door;
      ARENA_LEFT = built.arenaLeft;
      ARENA_RIGHT = built.arenaRight;
      LIFT_X = built.liftX;
      WORLD_WIDTH = built.world;
      SOLIDS = built.solids;
      ROOKIE_SPOTS = built.rookies;
      CABINETS = built.cabinets;
      CHECKPOINT_SPOTS = built.checkpoints;
      const pick = Math.floor(Math.random() * built.kittens.length);
      KITTEN_SPOT = built.kittens[pick];
      hangingSpecs = built.hanging;
      climbGears = built.gears;
      MAX_HEALTH = F2_MAX_HEALTH;
      return;
    }
    PHASE2_X = F1_LAYOUT.phase2;
    PHASE3_X = F1_LAYOUT.phase3;
    BOSS_CP_X = F1_LAYOUT.bossCp;
    BOSS_DOOR_X = F1_LAYOUT.door;
    ARENA_LEFT = F1_LAYOUT.door + BOSS_DOOR_W + 30;
    ARENA_RIGHT = ARENA_LEFT + F1_LAYOUT.arenaSpan;
    LIFT_X = ARENA_RIGHT + 90;
    WORLD_WIDTH = F1_LAYOUT.world;
    SOLIDS = F1_SOLIDS;
    ROOKIE_SPOTS = F1_ROOKIES;
    CABINETS = F1_CABINETS;
    CHECKPOINT_SPOTS = F1_CHECKPOINTS;
    KITTEN_SPOT = F1_KITTEN;
    hangingSpecs = F1_HANGING;
    climbGears = F1_GEARS;
    MAX_HEALTH = F1_LAYOUT.maxHealth;
  }

  let player;
  let leftFist;
  let rightFist;
  let shadow;
  let heldGun;
  let cursors;
  let keyA;
  let keyD;
  let keyW;
  let keySpace;
  let keyF;
  let keyShift;
  let keyE;
  let keyM;
  let keyN;
  let keyT;
  let keyP;
  let keyEsc;
  let keyS;
  let keyEnter;
  let hintText;
  let gamePaused = false;
  let pauseIcon = null;
  let pauseNodes = null;
  let pauseIndex = 0;

  let coyoteTimer = COYOTE_TIME_MS;
  let jumpBufferTimer = 0;
  let jumpIsRising = false;
  // 0 on the ground. 1 after a jump, until his feet are planted again.
  let jumpsUsed = 0;
  let jumpRequested = false;
  // True once his feet have been on a floor. A fresh landing is the hop cue.
  let wasPlanted = true;

  // Scripted playthrough. Stays idle unless a test calls startRoute.
  const route = {
    active: false,
    god: false,
    holdLeft: false,
    holdRight: false,
    jumpTap: false,
    jumpHeld: false,
    punchTap: false,
    phase: "",
    done: false,
    fail: "",
    goals: [],
    goal: 0,
    timer: 0,
    tapped: 0,
    impulses: 0,
    watching: false,
    second: false,
    prevVy: 0,
    peak: 0,
    wasAir: false,
    airImpulses: 0,
    airSecond: false,
    airPeak: 0,
    holdImpulses: 0,
    bossDown: false,
    waitMs: 0,
    stillMs: 0,
    lastX: 0,
    rideRise: 0,
    rideGap: 0,
    rideBase: null,
    shotLift: false,
    kittenHits: [],
    trace: []
  };
  let runTime = 0;
  let facing = 1;
  let punchFacing = 1;
  let punchTimer = 0;
  let punchCooldown = 0;
  let punchRequested = false;

  let health = MAX_HEALTH;
  let regenDelay = 0;
  let regenBank = 0;
  let invincibleTimer = 0;
  let flashTimer = 0;
  let knockbackTimer = 0;

  let healthFill;
  let healthValueText;

  let rookies = [];
  let cabinets = [];
  let shots = [];
  let pickups = [];
  let checkpoints = [];
  let dynamicSolids = [];

  let hasGun = false;
  let ammo = 0;
  let fireCooldown = 0;
  let gunIcon;
  let ammoText;

  let secretScore = 0;
  let rookiePoints = 0;
  let bossPoints = 0;
  let rookiesDefeated = 0;
  let bossDefeated = false;
  let timeLeftMs = TIME_LIMIT_MS;
  let runElapsedMs = 0;
  let scoreText = null;
  let timerText = null;
  let finalScore = 0;
  let finalElapsedMs = 0;
  let naming = false;
  let nameEntry = "";
  let nameSaved = false;
  let nameField = null;
  let namePrompt = null;
  let resultsBoardNodes = [];
  let kitten = null;

  let audioCtx = null;
  let muted = !readStoredFlag(SFX_KEY, true);
  let musicOn = readStoredFlag(MUSIC_KEY, true);
  let musicTrack = "level";
  let musicGraph = false;
  let musicMaster = null;
  let levelGain = null;
  let bossGain = null;
  let musicTimer = null;
  let noiseBuf = null;
  const levelCursor = { time: 0, step: 0 };
  const bossCursor = { time: 0, step: 0 };

  let speakerIcon = null;
  let musicIcon = null;
  let touchIcon = null;

  let touchOn = null;
  let touchLeftHeld = false;
  let touchRightHeld = false;
  let touchJumpHeld = false;
  let touchFireHeld = false;
  let touchButtons = [];
  const heldPointers = { left: null, right: null, jump: null, punch: null, fire: null };

  let respawnX = START_X;
  let respawnTop = GROUND_TOP;
  let activeCp = 0;
  let checkpointSafeMs = 0;
  let safeCheckpoint = null;
  let checkpointTouch = -1;

  let boss = null;
  let blockster = null;
  let lift = null;
  let doorBody = null;
  let doorVisual = null;
  let doorClosed = false;
  let stuckLabel = null;
  let speech = null;
  let bossBar = null;
  let ended = false;
  let solidsGroup = null;

  function shown(n) {
    return String(Math.round(n));
  }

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
    if (!this.textures.exists("hen-sit")) {
      this.load.image("hen-sit", "../assets/henfish-sitting.webp");
    }
    if (!this.textures.exists("hen-run")) {
      this.load.image("hen-run", "../assets/henfish-pounce.webp");
    }
  }

  function drawLab(scene) {
    const wall = scene.add.graphics();
    wall.setDepth(0);
    wall.fillStyle(0x121722, 1);
    wall.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    wall.fillStyle(0x0c1018, 1);
    for (let x = 0; x < WORLD_WIDTH; x += 240) {
      wall.fillRect(x, 0, 12, GROUND_TOP);
    }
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
    wall.fillStyle(0x8be9ff, 0.2);
    wall.fillRect(34, 0, 2, GROUND_TOP);
    wall.fillRect(WORLD_WIDTH - 120, 0, 2, GROUND_TOP);
    wall.fillStyle(0x0c1018, 1);
    wall.fillRect(0, 0, 8, WORLD_HEIGHT);
    wall.fillRect(WORLD_WIDTH - 8, 0, 8, WORLD_HEIGHT);
  }

  function drawFactory(scene) {
    const wall = scene.add.graphics();
    wall.setDepth(0);
    wall.fillStyle(0x16191c, 1);
    wall.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    wall.fillStyle(0x23282e, 1);
    for (let x = 0; x < WORLD_WIDTH; x += 180) {
      wall.fillRect(x, 80, 28, GROUND_TOP - 80);
      wall.fillStyle(0xc47a2a, 0.85);
      wall.fillRect(x + 8, 80, 8, GROUND_TOP - 80);
      wall.fillStyle(0x23282e, 1);
    }
    wall.fillStyle(0xf0c14a, 0.9);
    wall.fillRect(0, GROUND_TOP - 36, WORLD_WIDTH, 10);
    wall.fillStyle(0x1a1e22, 1);
    for (let x = 0; x < WORLD_WIDTH; x += 28) {
      wall.fillRect(x, GROUND_TOP - 34, 14, 6);
    }
    for (let x = 120; x < WORLD_WIDTH; x += 420) {
      wall.fillStyle(0x3a4148, 0.55);
      wall.fillCircle(x, 280, 54);
      wall.fillStyle(0xf0c14a, 0.35);
      wall.fillCircle(x, 280, 18);
      wall.fillRect(x - 6, 210, 12, 140);
    }
    wall.fillStyle(0x101418, 1);
    wall.fillRect(0, 0, 8, WORLD_HEIGHT);
    wall.fillRect(WORLD_WIDTH - 8, 0, 8, WORLD_HEIGHT);
  }

  function drawCore(scene) {
    const wall = scene.add.graphics();
    wall.setDepth(0);
    wall.fillStyle(0x10161c, 1);
    wall.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    wall.fillStyle(0x1a2830, 1);
    for (let x = 40; x < WORLD_WIDTH; x += 220) {
      wall.fillRoundedRect(x, 70, 46, GROUND_TOP - 120, 8);
      wall.fillStyle(0xf5e27a, 0.9);
      wall.fillRect(x + 16, 90, 14, 28);
      wall.fillStyle(0x49e0c2, 0.85);
      wall.fillRect(x + 16, 130, 14, 18);
      wall.fillStyle(0x1a2830, 1);
      wall.fillRect(x + 8, GROUND_TOP - 70, 30, 10);
    }
    wall.fillStyle(0x49e0c2, 0.35);
    for (let x = 0; x < WORLD_WIDTH; x += 48) {
      wall.fillRect(x, GROUND_TOP - 18, 24, 4);
    }
    if (f3Built) {
      for (let i = 0; i < f3Built.decor.length; i += 1) {
        const decor = f3Built.decor[i];
        if (decor.kind === "generator") {
          wall.fillStyle(0x24343c, 1);
          wall.fillRoundedRect(decor.x - 34, GROUND_TOP - 78, 68, 78, 6);
          wall.fillStyle(0xf5c14a, 0.95);
          wall.fillRect(decor.x - 16, GROUND_TOP - 62, 32, 14);
          wall.fillStyle(0xfff1a8, 0.8);
          wall.fillCircle(decor.x, GROUND_TOP - 92, 8);
        } else if (decor.kind === "battery") {
          wall.fillStyle(0x1c2830, 1);
          wall.fillRoundedRect(decor.x - 28, GROUND_TOP - 46, 56, 46, 4);
          wall.fillStyle(0x49e07a, 1);
          wall.fillRect(decor.x - 18, GROUND_TOP - 34, 36, 22);
          wall.fillStyle(0xd7ffe8, 1);
          wall.fillRect(decor.x - 6, GROUND_TOP - 54, 12, 10);
        } else {
          wall.lineStyle(3, 0xf5e27a, 0.95);
          wall.beginPath();
          wall.moveTo(decor.x + 30, GROUND_TOP - 120);
          wall.lineTo(decor.x + 8, GROUND_TOP - 70);
          wall.lineTo(decor.x + 36, GROUND_TOP - 70);
          wall.lineTo(decor.x + 10, GROUND_TOP - 16);
          wall.strokePath();
          wall.fillStyle(0xfff6c2, 0.9);
          wall.fillCircle(decor.x + 18, GROUND_TOP - 78, 4);
        }
      }
    }
    wall.fillStyle(0x0c1014, 1);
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
    if (solid.oneWay) {
      block.body.checkCollision.left = false;
      block.body.checkCollision.right = false;
      block.body.checkCollision.down = false;
    }
    const lip = scene.add.rectangle(solid.x + solid.w / 2, solid.y + 3, solid.w, 6, solid.lip);
    lip.setDepth(2);
    if (solid.y < GROUND_TOP && !solid.perch) {
      const light = scene.add.rectangle(solid.x + 12, solid.y + 3, 10, 6, 0x8be9ff);
      light.setDepth(3);
    }
    if (solid.perch) {
      block.setData("perch", solid.perchId);
      perches.push({
        id: solid.perchId,
        block: block,
        lip: lip,
        x: solid.x,
        y: solid.y,
        w: solid.w,
        h: solid.h,
        state: "firm",
        timer: 0,
        drop: 0
      });
    }
    return block;
  }

  function platformUnder(x, top) {
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const s = SOLIDS[i];
      if (s.arena) {
        continue;
      }
      if (x >= s.x + 6 && x <= s.x + s.w - 6 && Math.abs(s.y - top) <= 1) {
        return true;
      }
    }
    return false;
  }

  function checkLevelSpots() {
    const spots = [];
    for (let i = 0; i < ROOKIE_SPOTS.length; i += 1) {
      spots.push(["rookie", ROOKIE_SPOTS[i].x, ROOKIE_SPOTS[i].platformTop]);
    }
    for (let i = 0; i < CABINETS.length; i += 1) {
      spots.push(["cabinet", CABINETS[i].x, CABINETS[i].platformTop]);
    }
    spots.push(["kitten", KITTEN_SPOT.x, KITTEN_SPOT.platformTop]);
    for (let i = 0; i < CHECKPOINT_SPOTS.length; i += 1) {
      spots.push(["checkpoint", CHECKPOINT_SPOTS[i].x, CHECKPOINT_SPOTS[i].platformTop]);
    }
    if (activeFloor === 2 && f2Built) {
      for (let i = 0; i < f2Built.kittens.length; i += 1) {
        spots.push(["kitten-spot", f2Built.kittens[i].x, f2Built.kittens[i].platformTop]);
      }
    }
    if (activeFloor === 3 && f3Built) {
      for (let i = 0; i < f3Built.kittens.length; i += 1) {
        spots.push(["kitten-spot", f3Built.kittens[i].x, f3Built.kittens[i].platformTop]);
      }
    }
    for (let i = 0; i < spots.length; i += 1) {
      if (!platformUnder(spots[i][1], spots[i][2])) {
        console.error("LEVEL spot is floating: " + spots[i][0] + " " + spots[i][1] + " " + spots[i][2]);
      }
    }
    for (let r = 0; r < ROOKIE_SPOTS.length; r += 1) {
      const spot = ROOKIE_SPOTS[r];
      for (let c = 0; c < CHECKPOINT_SPOTS.length; c += 1) {
        const cp = CHECKPOINT_SPOTS[c];
        if (Math.abs(spot.platformTop - cp.platformTop) > 1) {
          continue;
        }
        if (Math.abs(spot.x - cp.x) < CHECKPOINT_STANDOFF) {
          console.error("LEVEL rookie spawn is on a checkpoint: " + spot.x + " near " + cp.x);
        }
      }
    }
  }

  function addSign(scene, x, y, text) {
    const label = scene.add.text(x, y, text, {
      fontFamily: FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#8be9ff"
    });
    label.setDepth(4);
  }

  function addSigns(scene) {
    if (activeFloor === 2) {
      addSign(scene, 48, 790, "FACTORY FLOOR");
      const note = scene.add.text(48, 822, "Punch a cabinet. Hold F to charge the ratchet.", {
        fontFamily: FONT,
        fontSize: "16px",
        color: "#c9cfdb"
      });
      note.setDepth(4);
      addSign(scene, PHASE2_X + 280, 790, "ASSEMBLY LINE");
      addSign(scene, PHASE3_X - 20, 790, "SHIPPING");
      addSign(scene, BOSS_CP_X - 180, 790, "GEAR BAY");
      addSign(scene, CLUE_X[3] - 20, 820, "GEAR LOCK");
      addSign(scene, 6480, 860, "GEAR RATCHET");
    } else if (activeFloor === 3) {
      addSign(scene, 48, 790, "POWER CORE");
      const note = scene.add.text(48, 822, "Fists first. Punch cabinets for the gun, the ratchet, then the plasma gun.", {
        fontFamily: FONT,
        fontSize: "16px",
        color: "#c9cfdb"
      });
      note.setDepth(4);
      addSign(scene, PHASE2_X + 40, 790, "GENERATOR HALL");
      addSign(scene, 7240, 860, "PLASMA GUN");
      addSign(scene, PHASE3_X + 40, 790, "SPARK YARD");
      addSign(scene, F3_SWITCH_X0 - 40, 790, "QUADRA'S CELL");
      addSign(scene, 4840, 860, "PANEL BUTTON");
    } else {
      addSign(scene, 48, 790, "LOBBY LABORATORY");
      const note = scene.add.text(48, 822, "Punch a file cabinet", {
        fontFamily: FONT,
        fontSize: "16px",
        color: "#c9cfdb"
      });
      note.setDepth(4);
      addSign(scene, PHASE2_X + 240, 790, "GLASS ATRIUM");
      addSign(scene, PHASE3_X - 20, 790, "UPPER STACKS");
      addSign(scene, BOSS_CP_X - 160, 790, "TESTING BAY");
    }

    const bar = scene.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT - HINT_BAR_HEIGHT / 2, VIEW_WIDTH, HINT_BAR_HEIGHT, 0x090b10, 0.78);
    bar.setScrollFactor(0);
    bar.setDepth(20);
    const hintCopy = activeFloor === 3 ? CORE_HINT : activeFloor === 2 ? FACTORY_HINT : KEYBOARD_HINT;
    hintText = scene.add.text(16, VIEW_HEIGHT - HINT_BAR_HEIGHT + 8, hintCopy, {
      fontFamily: FONT,
      fontSize: "15px",
      color: "#f4f6fb",
      lineSpacing: 4
    });
    hintText.setScrollFactor(0);
    hintText.setDepth(21);
  }

  function addCheckpoint(scene, spec, index) {
    const x = spec.x;
    const top = spec.platformTop;
    const pole = scene.add.rectangle(x, top - 28, 8, 56, 0x2c3548);
    pole.setDepth(3);
    const lamp = scene.add.circle(x, top - 64, 10, 0x1c2230);
    lamp.setStrokeStyle(2, 0x5a6a80, 1);
    lamp.setDepth(4);
    lamp.setName("cp-" + index);
    const cp = {
      index: index,
      x: x,
      platformTop: top,
      lit: false,
      pole: pole,
      lamp: lamp
    };
    checkpoints.push(cp);
    return cp;
  }

  function paintCheckpoint(cp) {
    if (cp.lit) {
      cp.lamp.setFillStyle(0x8be9ff, 1);
      cp.lamp.setStrokeStyle(3, 0xd8fbff, 1);
      cp.pole.setFillStyle(0x8be9ff);
    } else {
      cp.lamp.setFillStyle(0x1c2230, 1);
      cp.lamp.setStrokeStyle(2, 0x5a6a80, 1);
      cp.pole.setFillStyle(0x2c3548);
    }
    cp.lamp.setData("lit", cp.lit);
  }

  function activateCheckpoint(cp, silent) {
    const first = !cp.lit;
    cp.lit = true;
    paintCheckpoint(cp);
    if (cp.index >= activeCp) {
      activeCp = cp.index;
      respawnX = cp.x;
      respawnTop = cp.platformTop;
    }
    if (first && !silent) {
      floatText(cp.lamp.scene, cp.x, cp.platformTop - 86, "Checkpoint!", "#d7f7ff", 16);
      playSound("checkpoint");
    }
  }

  function armCheckpointSafety(cp) {
    checkpointSafeMs = CHECKPOINT_SAFE_MS;
    safeCheckpoint = cp || safeCheckpoint;
    for (let i = 0; i < rookies.length; i += 1) {
      rookies[i].safeHold = false;
    }
    if (cp) {
      clearEnemiesFromCheckpoint(cp);
    }
  }

  function enemyFeet(rookie) {
    if (rookie.sprite && rookie.sprite.body) {
      return rookie.sprite.body.bottom;
    }
    return rookie.spawnY + ROOKIE_SIZE / 2 + 6;
  }

  function sameDeck(feet, top) {
    return Math.abs(feet - top) <= 36;
  }

  function enemyChaseSpeed(rookie) {
    const scale = rookie.kind === "junior" ? JUNIOR_SPEED_MULT : 1;
    return BASE_RUN_SPEED * ROOKIE_SPEED * scale;
  }

  function enemyHitReach(rookie) {
    if (rookie.kind === "gear") {
      return GEAR_ROOKIE_HIT_RANGE + 12;
    }
    const pad = FIST_GAP + FIST_RADIUS + ROOKIE_FIST_GAP + ROOKIE_FIST_RADIUS;
    return (PLAYER_SIZE + ROOKIE_SIZE) / 2 + pad + 12;
  }

  // How far this enemy could close before the safe wait ends, plus a hit.
  function enemyThreatRange(rookie, ms) {
    return enemyChaseSpeed(rookie) * (Math.max(0, ms) / 1000) + enemyHitReach(rookie);
  }

  function enemyOnSafeDeck(rookie) {
    const feet = enemyFeet(rookie);
    if (player && player.body && sameDeck(player.body.bottom, feet)) {
      return true;
    }
    if (safeCheckpoint && sameDeck(safeCheckpoint.platformTop, feet)) {
      return true;
    }
    return false;
  }

  function holdRookieForSafety(rookie) {
    if (checkpointSafeMs <= 0 || !player || !rookie.sprite || rookie.state !== "live") {
      rookie.safeHold = false;
      return false;
    }
    if (!enemyOnSafeDeck(rookie)) {
      rookie.safeHold = false;
      return false;
    }
    if (rookie.safeHold) {
      return true;
    }
    const dist = Math.abs(player.x - rookie.sprite.x);
    if (dist <= enemyThreatRange(rookie, checkpointSafeMs)) {
      rookie.safeHold = true;
      return true;
    }
    return false;
  }

  function spawnFeet(rookie) {
    return rookie.spawnY + ROOKIE_SIZE / 2 + 6;
  }

  // The respawn timer can hit zero during the wait. Do not bring the Rookie
  // back if that spawn is close enough to reach VertiXe before the wait ends.
  // Measure the whole wait, not the time left: appearing halfway through
  // still leaves him time to close the gap.
  function spawnBlockedBySafety(rookie) {
    if (checkpointSafeMs <= 0 || !player) {
      return false;
    }
    const feet = spawnFeet(rookie);
    const onDeck = (player.body && sameDeck(player.body.bottom, feet)) ||
      (safeCheckpoint && sameDeck(safeCheckpoint.platformTop, feet));
    if (!onDeck) {
      return false;
    }
    return Math.abs(player.x - rookie.spawnX) <= enemyThreatRange(rookie, CHECKPOINT_SAFE_MS);
  }

  function tooCloseToCheckpoint(x, feet) {
    for (let i = 0; i < checkpoints.length; i += 1) {
      const cp = checkpoints[i];
      if (!sameDeck(feet, cp.platformTop)) {
        continue;
      }
      if (Math.abs(x - cp.x) < CHECKPOINT_STANDOFF - 4) {
        return true;
      }
    }
    return false;
  }

  function placeRookieX(rookie, x) {
    const sprite = rookie.sprite;
    const y = sprite.y;
    sprite.setPosition(x, y);
    if (sprite.body) {
      sprite.body.reset(x, y);
      sprite.setVelocity(0, 0);
    }
  }

  function clearEnemiesFromCheckpoint(cp) {
    for (let i = 0; i < rookies.length; i += 1) {
      const rookie = rookies[i];
      if (rookie.state !== "live" || !rookie.sprite) {
        continue;
      }
      const feet = enemyFeet(rookie);
      if (!sameDeck(feet, cp.platformTop)) {
        continue;
      }
      if (Math.abs(rookie.sprite.x - cp.x) >= CHECKPOINT_STANDOFF) {
        continue;
      }
      const prefer = rookie.sprite.x >= cp.x ? 1 : -1;
      const dirs = [prefer, -prefer];
      let placed = false;
      for (let d = 0; d < dirs.length && !placed; d += 1) {
        for (let dist = CHECKPOINT_STANDOFF; dist <= CHECKPOINT_STANDOFF + 240; dist += 20) {
          const x = cp.x + dirs[d] * dist;
          if (!hasFooting(x, cp.platformTop) || tooCloseToCheckpoint(x, cp.platformTop)) {
            continue;
          }
          placeRookieX(rookie, x);
          placed = true;
          break;
        }
      }
      if (!placed) {
        rookie.safeHold = true;
      }
    }
  }

  function checkpointAtRespawn() {
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < checkpoints.length; i += 1) {
      const cp = checkpoints[i];
      const d = Math.abs(cp.x - respawnX) + Math.abs(cp.platformTop - respawnTop);
      if (d < bestD) {
        bestD = d;
        best = cp;
      }
    }
    return best;
  }

  function parkHeldRookie(rookie) {
    const sprite = rookie.sprite;
    sprite.setVelocityX(0);
    rookie.attack = "";
    rookie.chargeMs = 0;
    rookie.chargeRatio = 0;
    rookie.hitPush = 0;
    rookie.air = null;
    rookie.left.setScale(1);
    rookie.right.setScale(1);
    rookie.left.setPosition(sprite.x - ROOKIE_FIST_OFFSET, sprite.y);
    rookie.right.setPosition(sprite.x + ROOKIE_FIST_OFFSET, sprite.y);
    rookie.shadow.setPosition(sprite.x, sprite.y + ROOKIE_SIZE / 2 + 3);
    rookie.shadow.setScale(1, 1);
    rookie.shadow.setAlpha(0.4);
    paintRookieFlash(rookie);
    paintGearTelegraph(rookie);
    syncRookieData(rookie);
  }

  function updateCheckpoints() {
    if (!player || !player.body) {
      return;
    }
    let touched = -1;
    for (let i = 0; i < checkpoints.length; i += 1) {
      const cp = checkpoints[i];
      const dx = Math.abs(player.x - cp.x);
      const feet = player.body.bottom;
      const inside = dx < CHECKPOINT_HALF_W && Math.abs(feet - cp.platformTop) < CHECKPOINT_HALF_H;
      if (!inside) {
        continue;
      }
      if (!cp.lit || cp.index > activeCp) {
        activateCheckpoint(cp, false);
      }
      if (cp.index >= touched) {
        touched = cp.index;
      }
    }
    // Reaching a lamp lights it. The enemy hold waits for a respawn, not a visit.
    checkpointTouch = touched;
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
    healthValueText = scene.add.text(barX + HEALTH_BAR_WIDTH + 12, barY, shown(MAX_HEALTH), {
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
    ammoText = scene.add.text(48, 74, "0", {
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
    if (hasPlasma) {
      ammoText.setText("∞");
      ammoText.setColor("#ffe14a");
      return;
    }
    ammoText.setText(shown(ammo));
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
    healthValueText.setText(shown(health));
    healthValueText.setColor(low ? "#ffb086" : "#f4f6fb");
  }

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
    const n = Math.round(amount);
    if (n <= 0) {
      return 0;
    }
    ammo += n;
    if (hasGun) {
      updateAmmoHud();
    }
    return n;
  }

  // One cabinet or ground cube. Never more than the chapter cap.
  function chapterPickupShots(amount) {
    const n = Math.round(amount);
    if (n <= 0) {
      return 0;
    }
    return Math.min(CH1_MAX_AMMO_PICKUP, n);
  }

  function grantGun(startAmmo) {
    if (hasPlasma) {
      return 0;
    }
    const first = !hasGun;
    hasGun = true;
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
    g.fillStyle(0x9aa3b5, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0x5c6778, 1);
    g.fillRect(3, 3, s - 6, s - 6);
    g.fillStyle(0x2c3340, 1);
    g.fillRect(3, 3, s - 6, 8);
    g.fillStyle(0x8be9ff, 1);
    g.fillRect(8, s - 8, s - 16, 3);
    g.generateTexture("rookie", s, s);
    g.destroy();
  }

  function makeGearRookieTexture(scene) {
    if (scene.textures.exists("gear-rookie")) {
      return;
    }
    const s = ROOKIE_SIZE;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x6a7380, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0x3e4650, 1);
    g.fillRect(3, 3, s - 6, s - 6);
    g.fillStyle(0xf0c14a, 1);
    g.fillCircle(s / 2, s / 2 + 2, 8);
    g.fillStyle(0x2a2418, 1);
    g.fillCircle(s / 2, s / 2 + 2, 3);
    g.fillStyle(0xf0c14a, 1);
    g.fillRect(s / 2 - 2, 6, 4, 6);
    g.fillRect(s / 2 - 2, s - 12, 4, 6);
    g.generateTexture("gear-rookie", s, s);
    g.destroy();
  }

  function makePowerRookieTexture(scene) {
    if (scene.textures.exists("power-rookie")) {
      return;
    }
    const s = ROOKIE_SIZE;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x1a3c4a, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0x12303c, 1);
    g.fillRect(3, 3, s - 6, s - 6);
    g.fillStyle(0xf5e27a, 1);
    g.fillTriangle(s / 2, 6, s / 2 - 7, s / 2 + 1, s / 2 + 2, s / 2 - 1);
    g.fillTriangle(s / 2, s - 6, s / 2 + 7, s / 2 - 1, s / 2 - 2, s / 2 + 1);
    g.fillStyle(0xf7f8fb, 1);
    g.fillRect(s - 10, s / 2 - 3, 8, 6);
    g.fillStyle(0x8be9ff, 1);
    g.fillRect(4, s - 7, s - 14, 3);
    g.generateTexture("power-rookie", s, s);
    g.destroy();
  }

  function makePlasmaTexture(scene) {
    if (scene.textures.exists("plasma-icon")) {
      return;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf5e27a, 1);
    g.fillRoundedRect(1, 6, 20, 7, 2);
    g.fillRect(6, 12, 5, 6);
    g.fillStyle(0xfff6c2, 1);
    g.fillRect(14, 8, 8, 3);
    g.fillStyle(0x49e0c2, 1);
    g.fillRect(3, 8, 4, 3);
    g.generateTexture("plasma-icon", 24, 18);
    g.destroy();
  }

  function makeJuniorTexture(scene) {
    if (scene.textures.exists("junior")) {
      return;
    }
    const s = ROOKIE_SIZE;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x3d7ea3, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0x16384a, 1);
    g.fillRect(3, 3, s - 6, s - 6);
    g.fillStyle(0xb7ecff, 1);
    g.fillRect(6, 8, s - 12, 4);
    g.fillTriangle(8, s - 8, s / 2, s - 16, s - 8, s - 8);
    g.generateTexture("junior", s, s);
    g.destroy();
  }

  function makeRatchetTexture(scene) {
    if (scene.textures.exists("ratchet")) {
      return;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xd7dde6, 1);
    g.fillRoundedRect(2, 10, 28, 8, 2);
    g.fillStyle(0xf0c14a, 1);
    g.fillCircle(8, 14, 7);
    g.fillStyle(0x1c2230, 1);
    g.fillCircle(8, 14, 3);
    g.fillStyle(0xf0c14a, 1);
    g.fillRect(24, 8, 8, 12);
    g.generateTexture("ratchet", 34, 28);
    g.destroy();
  }

  function makeEdgeTexture(scene) {
    if (scene.textures.exists("edge")) {
      return;
    }
    const s = EDGE_SIZE;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x8a6a12, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0xf5d90a, 1);
    g.fillRect(4, 4, s - 8, s - 8);
    g.fillStyle(0xfff3a0, 1);
    g.fillRect(4, 4, s - 8, 6);
    g.fillStyle(0x6a5010, 1);
    g.fillRect(6, s - 12, s - 12, 4);
    g.generateTexture("edge", s, s);
    g.destroy();
  }

  function makeBlocksterTexture(scene) {
    if (scene.textures.exists("blockster")) {
      return;
    }
    const s = BLOCKSTER_SIZE;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x7a1418, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0xe23b3b, 1);
    g.fillRect(4, 4, s - 8, s - 8);
    g.fillStyle(0xff8d86, 1);
    g.fillRect(4, 4, s - 8, 7);
    g.fillStyle(0x6e1212, 1);
    g.fillRect(4, s - 14, s - 8, 8);
    g.fillStyle(0xffd0c9, 1);
    g.fillRect(8, s - 12, s - 16, 3);
    g.generateTexture("blockster", s, s);
    g.destroy();
  }

  function makeProfessorTexture(scene) {
    if (scene.textures.exists("professor")) {
      return;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xd8d0c4, 1);
    g.fillRect(2, 12, 22, 14);
    g.fillStyle(0x8d97a8, 1);
    g.fillRect(6, 2, 14, 14);
    g.fillStyle(0x16343a, 1);
    g.fillRect(7, 7, 12, 4);
    g.fillStyle(0x37d6c5, 1);
    g.fillRect(8, 8, 4, 2);
    g.fillRect(14, 8, 4, 2);
    g.generateTexture("professor", 26, 26);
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
      perchId: KITTEN_SPOT.id,
      bubble: null,
      label: null
    };
  }

  function enemyPointsFor(kind) {
    if (kind === "gear") {
      return GEAR_ROOKIE_SCORE;
    }
    if (kind === "junior") {
      return JUNIOR_SCORE;
    }
    if (kind === "power") {
      return POWER_ROOKIE_SCORE;
    }
    return ROOKIE_SCORE;
  }

  function rookieMoveSpeed(rookie) {
    const scale = rookie.kind === "junior" ? JUNIOR_SPEED_MULT : 1;
    const mode = rookie.mode === "chase" ? ROOKIE_SPEED : ROOKIE_PATROL_SPEED;
    return BASE_RUN_SPEED * mode * scale;
  }

  function spawnRookie(scene, solids, spot) {
    const kind = spot.kind || "rookie";
    const texture = kind === "gear" ? "gear-rookie" : kind === "junior" ? "junior" : kind === "power" ? "power-rookie" : "rookie";
    const spawnY = spot.platformTop - ROOKIE_SIZE / 2 - 6;
    const sprite = scene.physics.add.sprite(spot.x, spawnY, texture);
    sprite.setCollideWorldBounds(true);
    sprite.setBounce(0);
    sprite.setDrag(0, 0);
    sprite.setMaxVelocity(4000, MAX_FALL_SPEED);
    sprite.setDepth(6);
    sprite.setName("rookie");
    sprite.setData("kind", kind);
    sprite.setData("points", enemyPointsFor(kind));
    scene.physics.add.collider(sprite, solids);
    const shadowEllipse = scene.add.ellipse(spot.x, spot.platformTop, 24, 8, 0x000000, 0.35);
    shadowEllipse.setDepth(4);
    const left = scene.add.circle(0, 0, ROOKIE_FIST_RADIUS, 0xd5dbe6);
    const right = scene.add.circle(0, 0, ROOKIE_FIST_RADIUS, 0xd5dbe6);
    left.setStrokeStyle(2, 0x1c2230);
    right.setStrokeStyle(2, 0x1c2230);
    left.setDepth(5);
    right.setDepth(5);
    const canRespawn = spot.x < BOSS_DOOR_X && !spot.noRespawn;
    rookies.push({
      sprite: sprite,
      left: left,
      right: right,
      shadow: shadowEllipse,
      dir: 1,
      mode: "patrol",
      turnLock: 0,
      runTime: 0,
      hp: ROOKIE_MAX_HP,
      flash: 0,
      hitPush: 0,
      pushDir: 1,
      defeated: false,
      defeatTime: 0,
      feetY: 0,
      stuckMs: 0,
      gaveUp: false,
      gaveUpFeet: 0,
      stun: 0,
      air: null,
      airDir: 1,
      leftGround: false,
      hopLock: 0,
      takeoffFeet: 0,
      state: "live",
      wait: 0,
      spawnX: spot.x,
      spawnY: spawnY,
      canRespawn: canRespawn,
      kind: kind,
      points: enemyPointsFor(kind),
      attack: "",
      chargeMs: 0,
      chargeRatio: 0,
      swingMs: 0,
      coolMs: 0,
      dashPause: 0,
      didHit: false,
      lastSwingDamage: 0,
      knockSpeed: ROOKIE_HIT_KNOCKBACK,
      meterBack: null,
      meterFill: null,
      safeHold: false,
      shotWait: kind === "power" ? 400 : 0
    });
    const made = rookies[rookies.length - 1];
    if (kind === "gear") {
      const back = scene.add.rectangle(spot.x, spawnY, 28, 6, 0x1c2230);
      const fill = scene.add.rectangle(spot.x - 12, spawnY, 24, 4, 0xff6a3d);
      fill.setOrigin(0, 0.5);
      back.setDepth(12);
      fill.setDepth(13);
      back.setVisible(false);
      fill.setVisible(false);
      made.meterBack = back;
      made.meterFill = fill;
    }
  }

  function addEdgeCage(scene) {
    makeEdgeTexture(scene);
    const x = (ARENA_LEFT + ARENA_RIGHT) / 2;
    const feet = CAGE_FEET_Y;
    const ledge = scene.add.rectangle(x, feet - 8, 168, 16, 0x46526c);
    ledge.setDepth(2);
    const lip = scene.add.rectangle(x, feet - 16, 168, 6, 0xf5d90a);
    lip.setDepth(2);
    const back = scene.add.rectangle(x, feet - 46, 78, 70, 0x10141c, 0.92);
    back.setDepth(3);
    const sprite = scene.add.image(x, feet, "edge");
    sprite.setOrigin(0.5, 1);
    sprite.setDepth(4);
    sprite.setName("edge");
    const left = scene.add.circle(x - 24, feet - 20, 7, 0xfff3a0);
    const right = scene.add.circle(x + 24, feet - 20, 7, 0xfff3a0);
    left.setStrokeStyle(2, 0x6a5010);
    right.setStrokeStyle(2, 0x6a5010);
    left.setDepth(4);
    right.setDepth(4);
    const bars = [];
    const topBar = scene.add.rectangle(x, feet - 78, 84, 8, 0xf5d90a);
    topBar.setDepth(5);
    bars.push(topBar);
    for (let i = 0; i < 4; i += 1) {
      const bx = x - 30 + i * 20;
      const bar = scene.add.rectangle(bx, feet - 44, 6, 64, 0xf5d90a);
      bar.setDepth(5);
      bars.push(bar);
    }
    blockster = {
      x: x,
      baseY: feet,
      freeX: x + 46,
      sprite: sprite,
      left: left,
      right: right,
      bars: bars,
      ledge: ledge,
      state: "caged",
      cheerMs: 0,
      timer: 0,
      talked: false,
      who: "edge"
    };
  }

  function addBlocksterCage(scene) {
    if (activeFloor === 3) {
      addQuadraCage(scene);
      return;
    }
    if (activeFloor === 2) {
      addEdgeCage(scene);
      return;
    }
    makeBlocksterTexture(scene);
    const x = (ARENA_LEFT + ARENA_RIGHT) / 2;
    const feet = CAGE_FEET_Y;
    const ledge = scene.add.rectangle(x, feet - 8, 168, 16, 0x46526c);
    ledge.setDepth(2);
    const lip = scene.add.rectangle(x, feet - 16, 168, 6, 0xd5deea);
    lip.setDepth(2);
    const back = scene.add.rectangle(x, feet - 46, 78, 70, 0x10141c, 0.92);
    back.setDepth(3);
    const sprite = scene.add.image(x, feet, "blockster");
    sprite.setOrigin(0.5, 1);
    sprite.setDepth(4);
    sprite.setName("blockster");
    const left = scene.add.circle(x - 24, feet - 20, 7, 0xffd0c9);
    const right = scene.add.circle(x + 24, feet - 20, 7, 0xffd0c9);
    left.setStrokeStyle(2, 0x4a1014);
    right.setStrokeStyle(2, 0x4a1014);
    left.setDepth(4);
    right.setDepth(4);
    const bars = [];
    const topBar = scene.add.rectangle(x, feet - 78, 84, 8, 0xd5deea);
    topBar.setDepth(5);
    bars.push(topBar);
    for (let i = 0; i < 4; i += 1) {
      const bx = x - 30 + i * 20;
      const bar = scene.add.rectangle(bx, feet - 44, 6, 64, 0xd5deea);
      bar.setDepth(5);
      bars.push(bar);
    }
    blockster = {
      x: x,
      baseY: feet,
      freeX: x + 46,
      sprite: sprite,
      left: left,
      right: right,
      bars: bars,
      ledge: ledge,
      state: "caged",
      cheerMs: 0,
      timer: 0,
      talked: false
    };
  }

  function updateBlockster(time, delta) {
    if (!blockster) {
      return;
    }
    let bob = Math.sin(time / 320) * 1.4;
    if (blockster.cheerMs > 0 && blockster.state === "caged") {
      blockster.cheerMs -= delta;
      bob = Math.abs(Math.sin(time / 70)) * 8;
    }
    if (blockster.state === "caged") {
      blockster.sprite.y = blockster.baseY + bob;
      const pump = blockster.cheerMs > 0 ? -7 : 0;
      blockster.left.setPosition(blockster.x - 24, blockster.sprite.y - 22 + pump);
      blockster.right.setPosition(blockster.x + 24, blockster.sprite.y - 22 + pump);
    }
  }

  function breakCage(scene) {
    if (!blockster || blockster.state !== "caged") {
      return;
    }
    blockster.state = "break";
    blockster.timer = CAGE_BREAK_MS;
    playSound("break");
    for (let i = 0; i < blockster.bars.length; i += 1) {
      const bar = blockster.bars[i];
      const dir = bar.x < blockster.x ? -1 : 1;
      scene.tweens.add({
        targets: bar,
        x: bar.x + dir * 36,
        y: bar.y + 50,
        angle: dir * 40,
        alpha: 0,
        duration: CAGE_BREAK_MS,
        onComplete: function () {
          bar.setVisible(false);
        }
      });
    }
  }

  function finishCageBreak(scene) {
    blockster.state = "talk";
    blockster.timer = blockster.who === "quadra" ? QUADRA_TALK_MS : blockster.who === "edge" ? EDGE_TALK_MS : BLOCKSTER_TALK_MS;
    blockster.talked = true;
    blockster.sprite.setDepth(8);
    blockster.left.setDepth(9);
    blockster.right.setDepth(9);
    scene.tweens.add({
      targets: blockster.sprite,
      x: blockster.freeX,
      duration: 260
    });
    const line = blockster.who === "quadra" ? blockster.line : blockster.who === "edge" ? EDGE_LINE : BLOCKSTER_LINE;
    showSpeech(scene, blockster.freeX + 150, blockster.baseY - 36, line, "mid");
    playSound("rescue");
  }

  function updateRescue(scene, delta) {
    if (!blockster) {
      return;
    }
    if (blockster.state === "break") {
      blockster.timer -= delta;
      if (blockster.timer <= 0) {
        finishCageBreak(scene);
      }
      return;
    }
    if (blockster.state === "talk") {
      blockster.sprite.y = blockster.baseY;
      const x = blockster.sprite.x;
      blockster.left.setPosition(x - 26, blockster.sprite.y - 18);
      blockster.right.setPosition(x + 26, blockster.sprite.y - 18);
      if (speech) {
        speech.x = x + 150;
        speech.y = blockster.baseY - 36;
      }
      blockster.timer -= delta;
      if (blockster.timer <= 0) {
        clearSpeech();
        const banner = blockster.who === "quadra" ? QUADRA_RESCUED_TEXT : blockster.who === "edge" ? EDGE_RESCUED_TEXT : BLOCKSTER_RESCUED_TEXT;
        const bannerColor = blockster.who === "quadra" ? "#3cba6a" : blockster.who === "edge" ? "#f5d90a" : "#ffd0c9";
        floatText(scene, x, blockster.baseY - 70, banner, bannerColor, 18);
        blockster.state = "banner";
        blockster.timer = LIFT_AFTER_RESCUE_MS;
      }
      return;
    }
    if (blockster.state === "banner") {
      blockster.timer -= delta;
      if (blockster.timer <= 0) {
        openLift();
        playSound("lift");
        blockster.state = "free";
        if (boss) {
          boss.state = "wait";
        }
      }
    }
  }

  function addLift(scene) {
    const g = scene.add.graphics();
    g.setDepth(3);
    g.setName("lift");
    const label = scene.add.text(LIFT_X + 29, GROUND_TOP - 144, "LIFT", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#8be9ff"
    });
    label.setOrigin(0.5, 1);
    label.setDepth(4);
    lift = { g: g, label: label, open: false };
    drawLift();
  }

  function drawLift() {
    if (!lift) {
      return;
    }
    const g = lift.g;
    const x = LIFT_X;
    const doorH = 128;
    const doorW = 58;
    g.clear();
    g.fillStyle(lift.open ? 0x12343a : 0x0c1018, 1);
    g.fillRect(x, GROUND_TOP - doorH, doorW, doorH);
    g.lineStyle(3, 0x8be9ff, lift.open ? 1 : 0.45);
    g.strokeRect(x, GROUND_TOP - doorH, doorW, doorH);
    if (!lift.open) {
      g.lineStyle(2, 0x8be9ff, 0.35);
      g.lineBetween(x + doorW / 2, GROUND_TOP - doorH, x + doorW / 2, GROUND_TOP);
    }
    lift.g.setData("open", lift.open);
  }

  function openLift() {
    if (!lift) {
      return;
    }
    lift.open = true;
    drawLift();
    openBossDoor();
    openArenaExit();
  }

  function playerInLift() {
    if (!lift || !lift.open || ended || !player.body) {
      return false;
    }
    const doorW = 58;
    const doorH = 128;
    const cx = LIFT_X + doorW / 2;
    return Math.abs(player.x - cx) < doorW / 2 + 12 &&
      player.body.bottom > GROUND_TOP - doorH &&
      player.body.bottom < GROUND_TOP + 12;
  }

  function addGearBoss(scene) {
    makeProfessorTexture(scene);
    const homeX = (ARENA_LEFT + ARENA_RIGHT) / 2;
    const baseY = GROUND_TOP - GEAR_BOSS_H / 2;
    const root = scene.add.container(homeX, baseY);
    root.setDepth(10);
    root.setName("boss");
    const tread = scene.add.rectangle(0, GEAR_BOSS_H / 2 - 10, GEAR_BOSS_W + 16, 18, 0x1c2230);
    const body = scene.add.rectangle(0, 0, GEAR_BOSS_W, GEAR_BOSS_H - 20, 0x5c656f);
    body.setStrokeStyle(4, 0x2c3340);
    const stripe = scene.add.rectangle(0, 8, GEAR_BOSS_W - 24, 8, 0xf0c14a);
    const gearL = scene.add.image(-GEAR_BOSS_W / 2 + 8, -6, "gear");
    const gearR = scene.add.image(GEAR_BOSS_W / 2 - 8, -6, "gear");
    gearL.setScale(0.7);
    gearR.setScale(0.7);
    const dome = scene.add.circle(0, -GEAR_BOSS_H / 2 + 10, 26, 0x102028, 0.95);
    dome.setStrokeStyle(3, 0xf0c14a, 0.95);
    const professor = scene.add.image(0, -GEAR_BOSS_H / 2 + 6, "professor");
    root.add([tread, body, stripe, gearL, gearR, dome, professor]);
    stuckLabel = scene.add.text(homeX, baseY - GEAR_BOSS_H, "STUCK!", {
      fontFamily: FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 4
    });
    stuckLabel.setOrigin(0.5, 1);
    stuckLabel.setDepth(12);
    stuckLabel.setVisible(false);
    const shadowEllipse = scene.add.ellipse(homeX, GROUND_TOP, 100, 16, 0x000000, 0.35);
    shadowEllipse.setDepth(4);
    const marker = scene.add.rectangle(homeX, GROUND_TOP - 8, GEAR_BOSS_LAND_W, 18, 0xd64545, 0.85);
    marker.setStrokeStyle(3, 0xffe08a, 0.95);
    marker.setDepth(5);
    marker.setVisible(false);
    marker.setName("landing-indicator");
    marker.setData("active", false);
    boss = {
      kind: "gear",
      root: root,
      body: body,
      professor: professor,
      gearL: gearL,
      gearR: gearR,
      sparks: [],
      shadow: shadowEllipse,
      marker: marker,
      x: homeX,
      y: baseY,
      homeX: homeX,
      baseY: baseY,
      riseY: baseY - GEAR_BOSS_JUMP_PX,
      targetX: homeX,
      w: GEAR_BOSS_W,
      h: GEAR_BOSS_H,
      dir: -1,
      state: "asleep",
      hp: GEAR_BOSS_MAX_HP,
      maxHp: GEAR_BOSS_MAX_HP,
      stuckMs: GEAR_BOSS_STUCK_MS,
      timer: 0,
      started: false,
      beaten: false,
      shakeX: 0,
      wobble: 0,
      flash: 0,
      stuckHits: 0,
      hitPlayer: false,
      cheered: false,
      professorFree: false,
      ammoTimer: 0,
      landings: 0
    };
    const plateL = scene.add.rectangle(ARENA_LEFT - 8, GROUND_TOP - 70, 18, 150, 0x2c3548);
    const plateR = scene.add.rectangle(ARENA_RIGHT + 8, GROUND_TOP - 70, 18, 150, 0x3a2a2a);
    plateL.setDepth(2);
    plateR.setDepth(2);
    plateL.setStrokeStyle(2, 0xf0c14a, 0.45);
    plateR.setStrokeStyle(2, 0xffb086, 0.45);
    addArenaWall(scene);
  }

  function yellowPanelsLive(now) {
    const cycle = YELLOW_ON_MS + YELLOW_OFF_MS;
    return (now % cycle) < YELLOW_ON_MS;
  }

  function panelIsLive(panel, now) {
    if (panel.kind === "red") {
      return true;
    }
    if (panel.kind === "yellow") {
      return yellowPanelsLive(now);
    }
    if (panel.kind === "green") {
      return panelMode === "green";
    }
    if (panel.kind === "blue") {
      return panelMode === "blue";
    }
    return false;
  }

  function panelDamageAmount(panel) {
    if (panel.kind === "yellow") {
      return YELLOW_PANEL_DPS;
    }
    if (panel.kind === "red") {
      return Math.round(MAX_HEALTH / 2);
    }
    return COLOR_PANEL_DPS;
  }

  function paintPanelButton() {
    if (!panelButton) {
      return;
    }
    const liveGreen = panelMode === "green";
    panelButton.lamp.setFillStyle(liveGreen ? 0x3cba6a : 0x3d7fe2, 1);
    panelButton.word.setText(liveGreen ? "GREEN LIVE" : "BLUE LIVE");
    panelButton.word.setColor(liveGreen ? "#b6f3c8" : "#b7d4ff");
    panelButton.root.setData("mode", panelMode);
  }

  function addCorePanels(scene) {
    if (!f3Built) {
      return;
    }
    panelMode = "green";
    panelGfx = scene.add.graphics();
    panelGfx.setDepth(3);
    panelGfx.setName("panels");
    const x = f3Built.panelButton.x;
    const root = scene.add.container(x, GROUND_TOP - 78);
    root.setDepth(6);
    root.setName("panel-button");
    const plate = scene.add.rectangle(0, 0, 36, 48, 0x1a242c);
    plate.setStrokeStyle(3, 0xd5deea, 1);
    const lamp = scene.add.circle(0, -6, 12, 0x3cba6a, 1);
    lamp.setStrokeStyle(3, 0xf4f6fb, 1);
    const word = scene.add.text(0, 36, "GREEN LIVE", {
      fontFamily: FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#b6f3c8"
    });
    word.setOrigin(0.5, 0);
    root.add([plate, lamp]);
    scene.add.existing(word);
    word.setPosition(x, GROUND_TOP - 78 + 28);
    word.setDepth(7);
    panelButton = { x: x, root: root, lamp: lamp, word: word };
    paintPanelButton();
    paintPanels(scene.time.now);
  }

  function paintPanels(now) {
    if (!panelGfx || !f3Built) {
      return;
    }
    const g = panelGfx;
    g.clear();
    const rows = f3Built.panels;
    for (let i = 0; i < rows.length; i += 1) {
      const panel = rows[i];
      const live = panelIsLive(panel, now);
      let color = 0xf5e27a;
      if (panel.kind === "red") {
        color = 0xe23d3d;
      } else if (panel.kind === "green") {
        color = 0x3cba6a;
      } else if (panel.kind === "blue") {
        color = 0x3d7fe2;
      }
      if (!live) {
        g.fillStyle(0x14181e, 0.92);
        g.fillRect(panel.x, panel.top - 8, panel.w, 8);
        g.lineStyle(2, color, 0.45);
        g.strokeRect(panel.x + 1, panel.top - 8, panel.w - 2, 8);
        continue;
      }
      const pulse = 0.75 + Math.sin(now / 90 + i) * 0.25;
      g.fillStyle(color, 0.35 * pulse);
      g.fillRect(panel.x - 4, panel.top - 16, panel.w + 8, 18);
      g.fillStyle(color, 0.95);
      g.fillRect(panel.x, panel.top - 10, panel.w, 10);
      g.fillStyle(0xfff6c2, 0.85);
      g.fillRect(panel.x + 4, panel.top - 7, Math.max(8, panel.w - 8), 3);
    }
  }

  function panelUnderPlayer(now) {
    if (!player || !player.body || !f3Built) {
      return null;
    }
    const feet = player.body.bottom;
    const left = player.x - PLAYER_SIZE / 2 + 4;
    const right = player.x + PLAYER_SIZE / 2 - 4;
    const rows = f3Built.panels;
    for (let i = 0; i < rows.length; i += 1) {
      const panel = rows[i];
      if (!panelIsLive(panel, now)) {
        continue;
      }
      if (right <= panel.x || left >= panel.x + panel.w) {
        continue;
      }
      if (feet >= panel.top - 14 && feet <= panel.top + 10) {
        return panel;
      }
    }
    return null;
  }

  function updatePanels(scene, delta) {
    if (activeFloor !== 3 || !f3Built || ended) {
      return;
    }
    const now = scene.time.now;
    paintPanels(now);
    const panel = panelUnderPlayer(now);
    if (!panel) {
      panelContact = false;
      panelTickMs = 0;
      return;
    }
    if (!panelContact) {
      panelContact = true;
      panelTickMs = PANEL_TICK_MS;
      hurt(player.x, panelDamageAmount(panel), true);
      return;
    }
    panelTickMs -= delta;
    if (panelTickMs <= 0) {
      panelTickMs += PANEL_TICK_MS;
      hurt(player.x, panelDamageAmount(panel), true);
    }
  }

  function beginPowerPuzzle() {
    powerCombo = [];
    do {
      powerCombo = [Math.random() < 0.5, Math.random() < 0.5, Math.random() < 0.5];
    } while (!powerCombo[0] && !powerCombo[1] && !powerCombo[2]);
    puzzleSolved = false;
    puzzleProgress = 0;
    powerWrongPulls = 0;
    powerRevealed = [];
  }

  function paintPowerSwitch(sw) {
    sw.lamp.setFillStyle(sw.on ? 0xfff1a8 : 0x2a2418, 1);
    sw.lamp.setAlpha(sw.on ? 1 : 0.85);
    sw.word.setText(sw.on ? "ON" : "OFF");
    sw.word.setColor(sw.on ? "#ffe14a" : "#8b93a3");
    sw.root.setData("on", sw.on);
  }

  function addPowerPuzzle(scene) {
    powerSwitches = [];
    for (let i = 0; i < 3; i += 1) {
      const x = F3_SWITCH_X0 + i * F3_SWITCH_GAP;
      const root = scene.add.container(x, GROUND_TOP - 36);
      root.setDepth(6);
      root.setName("power-switch");
      const plate = scene.add.rectangle(0, 0, 44, 52, 0x1a242c);
      plate.setStrokeStyle(3, 0x49e0c2, 0.9);
      const lamp = scene.add.circle(0, -8, 10, 0x2a2418, 1);
      lamp.setStrokeStyle(2, 0xf5e27a, 0.8);
      const num = scene.add.text(0, -30, String(i + 1), {
        fontFamily: FONT,
        fontSize: "16px",
        fontStyle: "bold",
        color: "#f4f6fb"
      });
      num.setOrigin(0.5, 1);
      root.add([plate, lamp, num]);
      const word = scene.add.text(x, GROUND_TOP - 8, "OFF", {
        fontFamily: FONT,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#8b93a3"
      });
      word.setOrigin(0.5, 0);
      word.setDepth(7);
      const sw = { index: i, x: x, on: false, root: root, lamp: lamp, word: word };
      paintPowerSwitch(sw);
      powerSwitches.push(sw);
    }
    const lever = scene.add.container(F3_LEVER_X, GROUND_TOP - 40);
    lever.setDepth(6);
    lever.setName("power-lever");
    const base = scene.add.rectangle(0, 16, 28, 16, 0x3a4654);
    const arm = scene.add.rectangle(0, -8, 8, 36, 0xf0c14a);
    const knob = scene.add.circle(0, -24, 8, 0xffe14a);
    const label = scene.add.text(0, -48, "TRY", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffe14a"
    });
    label.setOrigin(0.5, 1);
    lever.add([base, arm, knob, label]);
    powerLever = { x: F3_LEVER_X, root: lever };
    addCellGate(scene);
  }

  function addCellGate(scene) {
    const w = 34;
    const h = 240;
    const x = F3_GATE_X;
    const y = GROUND_TOP - h;
    const visual = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x10241c);
    visual.setStrokeStyle(4, 0x3cba6a, 0.95);
    visual.setDepth(6);
    visual.setName("cell-gate");
    const bar = scene.add.rectangle(x + w / 2, y + 28, w - 8, 12, 0x3cba6a);
    bar.setDepth(7);
    const label = scene.add.text(x + w / 2, y + h / 2, "CELL", {
      fontFamily: FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#b6f3c8"
    });
    label.setOrigin(0.5);
    label.setDepth(7);
    const body = solidsGroup.create(x + w / 2, y + h / 2, textureFor(scene, 0x10241c));
    body.setDisplaySize(w, h);
    body.refreshBody();
    body.setVisible(false);
    scene.physics.add.collider(player, body);
    const record = { x: x, y: y, w: w, h: h, gate: true };
    dynamicSolids.push(record);
    puzzleGate = {
      x: x,
      y: y,
      w: w,
      h: h,
      visual: visual,
      bar: bar,
      label: label,
      body: body,
      record: record,
      open: false
    };
  }

  function comboMatches() {
    if (powerSwitches.length < 3) {
      return false;
    }
    for (let i = 0; i < 3; i += 1) {
      if (!!powerSwitches[i].on !== !!powerCombo[i]) {
        return false;
      }
    }
    return true;
  }

  function togglePowerSwitch(sw) {
    if (!sw || puzzleSolved) {
      return;
    }
    sw.on = !sw.on;
    paintPowerSwitch(sw);
    playSound("switch");
  }

  function henHintLine(index) {
    const n = String(index + 1);
    const state = powerCombo[index] ? "ON" : "OFF";
    const template = HEN_HINT_LINES[Math.floor(Math.random() * HEN_HINT_LINES.length)];
    return template.split("{n}").join(n).split("{state}").join(state);
  }

  function nextHintSwitch() {
    const open = [];
    for (let i = 0; i < 3; i += 1) {
      if (powerRevealed.indexOf(i) < 0) {
        open.push(i);
      }
    }
    if (!open.length) {
      return -1;
    }
    return open[Math.floor(Math.random() * open.length)];
  }

  function pullPowerLever(scene) {
    if (!powerLever || puzzleSolved) {
      return;
    }
    if (comboMatches()) {
      openPuzzleGate(scene);
      return;
    }
    playSound("buzz");
    powerWrongPulls += 1;
    if (powerWrongPulls % HEN_HINT_EVERY === 0) {
      const index = nextHintSwitch();
      if (index >= 0) {
        powerRevealed.push(index);
        showHenHint(scene, powerLever.x, GROUND_TOP - 96, henHintLine(index));
        return;
      }
    }
    const line = POWER_WRONG_LINES[Math.floor(Math.random() * POWER_WRONG_LINES.length)];
    showSpeech(scene, powerLever.x, GROUND_TOP - 90, line, "above");
  }

  function punchCoreGadgets() {
    if (activeFloor !== 3 || !player) {
      return false;
    }
    const scene = player.scene;
    if (!puzzleSolved) {
      for (let i = 0; i < powerSwitches.length; i += 1) {
        const sw = powerSwitches[i];
        if (punchOverlapsBox(sw.x, GROUND_TOP - 36, 28, 32)) {
          togglePowerSwitch(sw);
          return true;
        }
      }
      if (powerLever && punchOverlapsBox(powerLever.x, GROUND_TOP - 40, 24, 40)) {
        pullPowerLever(scene);
        return true;
      }
    }
    if (panelButton && punchOverlapsBox(panelButton.x, GROUND_TOP - 78, 24, 30)) {
      panelMode = panelMode === "green" ? "blue" : "green";
      paintPanelButton();
      playSound("switch");
      return true;
    }
    if (laserButton && boss && !boss.beaten &&
        punchOverlapsBox(laserButton.x, GROUND_TOP - 46, 26, 30)) {
      boss.buttonColor = boss.buttonColor === "green" ? "blue" : "green";
      paintLaserButton();
      paintArenaLaser();
      playSound("switch");
      return true;
    }
    return false;
  }

  function paintLaserButton() {
    if (!laserButton || !boss) {
      return;
    }
    const blue = boss.buttonColor === "blue";
    laserButton.lamp.setFillStyle(blue ? 0x3d7fe2 : 0x3cba6a, 1);
    laserButton.word.setText(blue ? "BLUE 30" : "GREEN 15");
    laserButton.word.setColor(blue ? "#b7d4ff" : "#b6f3c8");
  }

  function arenaZones() {
    const span = ARENA_RIGHT - ARENA_LEFT;
    const w = span / 5;
    const zones = [];
    for (let i = 0; i < 5; i += 1) {
      zones.push({ x: ARENA_LEFT + i * w, w: w });
    }
    return zones;
  }

  function coilAttackTop() {
    // Above the head of someone standing on the arena shelves.
    return GROUND_TOP - 88 - PLAYER_SIZE - 8;
  }

  function playerInCoilAttackReach() {
    if (!player || !player.body) {
      return false;
    }
    if (player.x < ARENA_LEFT + 8 || player.x > ARENA_RIGHT - 8) {
      return false;
    }
    const head = player.y - PLAYER_SIZE / 2;
    const feet = player.body.bottom;
    return feet > coilAttackTop() && head < GROUND_TOP + 8;
  }

  function applyCoilDamage(amount) {
    if (!boss || boss.kind !== "coil" || boss.beaten || !boss.started) {
      return false;
    }
    if (boss.state !== "repair" || !boss.onGround) {
      return false;
    }
    const before = boss.hp;
    const dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    boss.flash = BOSS_FLASH_MS;
    showDamage(boss.root.scene, boss.x, boss.y - COIL_H / 2, dealt, "enemy");
    updateBossBar();
    if (boss.hp <= 0) {
      beginBossDefeat(boss.root.scene);
    }
    return true;
  }

  function arenaLaserRect() {
    return {
      x: (ARENA_LEFT + ARENA_RIGHT) / 2,
      y: GROUND_TOP - 26,
      w: COIL_LASER_W,
      h: COIL_LASER_THICK
    };
  }

  function coilLaserTint(color) {
    return color === "blue" ? 0x3d7fe2 : 0x3cba6a;
  }

  function arenaLaserArmed() {
    return !!(boss && boss.kind === "coil" && !boss.beaten && boss.buttonColor === boss.laserColor);
  }

  function bandsOverlap(top, bottom, left, right, bandTop, bandBottom, bandLeft, bandRight) {
    return right > bandLeft && left < bandRight && bottom > bandTop && top < bandBottom;
  }

  function paintArenaLaser() {
    if (!boss || !arenaEmitter) {
      return;
    }
    const tint = coilLaserTint(boss.laserColor);
    const armed = arenaLaserArmed();
    arenaEmitter.setFillStyle(tint, armed ? 1 : 0.4);
    if (arenaHousing) {
      arenaHousing.setStrokeStyle(3, tint, armed ? 1 : 0.7);
    }
    if (arenaGlow) {
      arenaGlow.setFillStyle(tint, 0.28);
      arenaGlow.setVisible(armed);
    }
    if (arenaBeam) {
      arenaBeam.setFillStyle(tint, 0.95);
      arenaBeam.setStrokeStyle(2, boss.laserColor === "blue" ? 0xd7e6ff : 0xf3fff4, 0.95);
      arenaBeam.setVisible(armed);
    }
  }

  function addArenaLaser(scene) {
    const rect = arenaLaserRect();
    const tint = 0x3cba6a;
    arenaHousing = scene.add.rectangle(rect.x, rect.y, 30, 24, 0x141c24, 1);
    arenaHousing.setStrokeStyle(3, tint, 0.7);
    arenaHousing.setDepth(8);
    arenaHousing.setName("arena-laser-housing");
    arenaEmitter = scene.add.circle(rect.x, rect.y, 8, tint, 0.4);
    arenaEmitter.setDepth(9);
    arenaEmitter.setName("arena-laser-emitter");
    arenaGlow = scene.add.rectangle(rect.x, rect.y, rect.w, rect.h + 10, tint, 0.28);
    arenaGlow.setDepth(11);
    arenaGlow.setName("arena-laser-glow");
    arenaGlow.setVisible(false);
    arenaBeam = scene.add.rectangle(rect.x, rect.y, rect.w, rect.h, tint, 0.95);
    arenaBeam.setStrokeStyle(2, 0xf3fff4, 0.95);
    arenaBeam.setDepth(12);
    arenaBeam.setName("arena-laser");
    arenaBeam.setVisible(false);
  }

  // The beam stays put. It is drawn, and it deals damage, only while the
  // button color matches the laser color. The coil takes one hit per repair.
  function updateArenaLaser() {
    applyArenaLaserHits();
    if (boss && boss.repairEnding && !boss.beaten && boss.state === "repair") {
      finishCoilRepair();
    }
    paintArenaLaser();
  }

  function applyArenaLaserHits() {
    if (!boss || boss.kind !== "coil" || boss.beaten || !arenaLaserArmed()) {
      if (boss) {
        boss.laserOnPlayer = false;
      }
      return;
    }
    const rect = arenaLaserRect();
    const bandTop = rect.y - rect.h / 2;
    const bandBottom = rect.y + rect.h / 2;
    const bandLeft = rect.x - rect.w / 2;
    const bandRight = rect.x + rect.w / 2;
    const damage = boss.laserColor === "blue" ? COIL_LASER_BLUE : COIL_LASER_GREEN;
    let playerHit = false;
    if (player && player.body) {
      const body = player.body;
      playerHit = bandsOverlap(body.top, body.bottom, body.left, body.right, bandTop, bandBottom, bandLeft, bandRight);
    }
    if (playerHit) {
      if (!boss.laserOnPlayer) {
        boss.laserOnPlayer = true;
        hurt(player.x, damage, false);
      }
    } else {
      boss.laserOnPlayer = false;
    }
    if (boss.state !== "repair" || !boss.onGround || boss.laserStruck) {
      return;
    }
    const bossHit = bandsOverlap(
      boss.y - COIL_H / 2,
      boss.y + COIL_H / 2,
      boss.x - COIL_W / 2,
      boss.x + COIL_W / 2,
      bandTop,
      bandBottom,
      bandLeft,
      bandRight
    );
    if (bossHit) {
      boss.laserStruck = true;
      applyCoilDamage(damage);
    }
  }

  function finishCoilRepair() {
    boss.repairEnding = false;
    boss.laserColor = boss.laserColor === "green" ? "blue" : "green";
    boss.state = "rise";
    boss.timer = COIL_RISE_MS;
    boss.dropFrom = boss.y;
    boss.onGround = false;
  }

  function pickCoilAttack() {
    boss.attack = Math.random() < 0.5 ? "yellow" : "red";
    boss.attacksLeft -= 1;
    boss.hitPlayer = false;
    if (boss.attack === "yellow") {
      const flags = [false, false, false, false, false];
      let n = 0;
      while (n < 3) {
        const i = Math.floor(Math.random() * 5);
        if (!flags[i]) {
          flags[i] = true;
          n += 1;
        }
      }
      boss.zoneFlags = flags;
      boss.state = "yellow-warn";
    } else {
      boss.sweepFromLeft = Math.random() < 0.5;
      boss.sweepT = 0;
      boss.state = "red-warn";
    }
    boss.timer = COIL_WARN_MS;
    playSound("telegraph");
  }

  function paintCoilWarnings(scene) {
    if (!boss || !boss.warnGfx) {
      return;
    }
    const g = boss.warnGfx;
    g.clear();
    const attackTop = coilAttackTop();
    if (boss.state === "yellow-warn" || boss.state === "yellow-zap") {
      const zones = arenaZones();
      for (let i = 0; i < zones.length; i += 1) {
        if (!boss.zoneFlags[i]) {
          continue;
        }
        const hot = boss.state === "yellow-zap";
        g.fillStyle(hot ? 0xfff6c2 : 0xf5e27a, hot ? 0.55 : 0.22);
        g.fillRect(zones[i].x + 8, attackTop, zones[i].w - 16, GROUND_TOP - attackTop);
        g.fillStyle(hot ? 0xfff6c2 : 0xf5e27a, hot ? 0.9 : 0.4);
        g.fillRect(zones[i].x + 6, GROUND_TOP - 14, zones[i].w - 12, 12);
        g.lineStyle(2, 0xffe14a, 0.95);
        g.strokeRect(zones[i].x + 8, attackTop, zones[i].w - 16, GROUND_TOP - attackTop);
      }
    } else if (boss.state === "red-warn" || boss.state === "red-sweep") {
      const bottom = GROUND_TOP - 6;
      if (boss.state === "red-warn") {
        g.lineStyle(3, 0xe23d3d, 0.45);
        g.lineBetween(ARENA_LEFT + 8, attackTop, ARENA_RIGHT - 8, attackTop);
        g.lineBetween(ARENA_LEFT + 8, GROUND_TOP - 28, ARENA_RIGHT - 8, GROUND_TOP - 28);
        const edge = boss.sweepFromLeft ? ARENA_LEFT + 8 : ARENA_RIGHT - 8;
        g.lineStyle(6, 0xe23d3d, 0.4);
        g.lineBetween(edge, attackTop, edge, bottom);
      } else {
        const t = boss.sweepT;
        const x = boss.sweepFromLeft
          ? ARENA_LEFT + 8 + (ARENA_RIGHT - ARENA_LEFT - 16) * t
          : ARENA_RIGHT - 8 - (ARENA_RIGHT - ARENA_LEFT - 16) * t;
        g.lineStyle(8, 0xe23d3d, 0.95);
        g.lineBetween(x, attackTop, x, bottom);
      }
    }
  }

  function yellowZapHits() {
    if (!playerInCoilAttackReach() || !boss.zoneFlags) {
      return false;
    }
    const zones = arenaZones();
    for (let i = 0; i < zones.length; i += 1) {
      if (!boss.zoneFlags[i]) {
        continue;
      }
      if (player.x >= zones[i].x && player.x <= zones[i].x + zones[i].w) {
        return true;
      }
    }
    return false;
  }

  function redSweepHits() {
    if (!playerInCoilAttackReach()) {
      return false;
    }
    const t = boss.sweepT;
    const x = boss.sweepFromLeft
      ? ARENA_LEFT + 8 + (ARENA_RIGHT - ARENA_LEFT - 16) * t
      : ARENA_RIGHT - 8 - (ARENA_RIGHT - ARENA_LEFT - 16) * t;
    return Math.abs(player.x - x) < 22;
  }

  function layoutCoil() {
    boss.root.x = boss.x + (boss.shakeX || 0);
    boss.root.y = boss.y;
    if (boss.shadow) {
      boss.shadow.setPosition(boss.x, GROUND_TOP);
      const lift = Math.max(0, (boss.floatY - boss.y) / COIL_FLOAT_LIFT);
      boss.shadow.setAlpha(0.15 + 0.25 * (1 - lift));
      boss.shadow.setScale(1.1 - lift * 0.35, 1);
    }
    if (boss.sparks) {
      for (let i = 0; i < boss.sparks.length; i += 1) {
        const spark = boss.sparks[i];
        const wobble = Math.sin(boss.root.scene.time.now / 40 + i) * 10;
        spark.setPosition(wobble, -20 + i * 16);
        spark.setAlpha(boss.onGround || boss.state === "repair" ? 1 : 0.45);
      }
    }
  }

  function addCoilBoss(scene) {
    makeProfessorTexture(scene);
    const homeX = (ARENA_LEFT + ARENA_RIGHT) / 2;
    const floatY = GROUND_TOP - COIL_FLOAT_LIFT;
    const root = scene.add.container(homeX, floatY);
    root.setDepth(10);
    root.setName("boss");
    const mast = scene.add.rectangle(0, 10, 28, COIL_H - 36, 0x24343c);
    mast.setStrokeStyle(3, 0x49e0c2, 0.8);
    const ringA = scene.add.rectangle(0, -20, 70, 10, 0xf5e27a);
    const ringB = scene.add.rectangle(0, 8, 58, 8, 0x49e0c2);
    const base = scene.add.rectangle(0, COIL_H / 2 - 16, COIL_W, 22, 0x1a242c);
    base.setStrokeStyle(3, 0xf5e27a, 0.9);
    const dome = scene.add.circle(0, -COIL_H / 2 + 28, 24, 0x102028, 0.95);
    dome.setStrokeStyle(3, 0xf5e27a, 0.95);
    const professor = scene.add.image(0, -COIL_H / 2 + 24, "professor");
    const sparks = [];
    for (let i = 0; i < 3; i += 1) {
      const spark = scene.add.circle(0, 0, 3, i % 2 ? 0xffe14a : 0x8be9ff, 0.95);
      sparks.push(spark);
    }
    root.add([base, mast, ringA, ringB, dome, professor].concat(sparks));
    const shadowEllipse = scene.add.ellipse(homeX, GROUND_TOP, 90, 16, 0x000000, 0.28);
    shadowEllipse.setDepth(4);
    const warn = scene.add.graphics();
    warn.setDepth(5);
    warn.setName("coil-warning");
    const lx = ARENA_LEFT + 78;
    const lroot = scene.add.container(lx, GROUND_TOP - 46);
    lroot.setDepth(6);
    lroot.setName("laser-button");
    const plate = scene.add.rectangle(0, 0, 40, 36, 0x1a242c);
    plate.setStrokeStyle(3, 0xf4f6fb, 0.9);
    const lamp = scene.add.circle(0, -2, 10, 0x3cba6a, 1);
    lroot.add([plate, lamp]);
    const word = scene.add.text(lx, GROUND_TOP - 16, "GREEN 15", {
      fontFamily: FONT,
      fontSize: "12px",
      fontStyle: "bold",
      color: "#b6f3c8"
    });
    word.setOrigin(0.5, 0);
    word.setDepth(7);
    laserButton = { x: lx, root: lroot, lamp: lamp, word: word };
    addArenaLaser(scene);
    boss = {
      kind: "coil",
      root: root,
      body: mast,
      professor: professor,
      sparks: sparks,
      shadow: shadowEllipse,
      warnGfx: warn,
      x: homeX,
      y: floatY,
      homeX: homeX,
      floatY: floatY,
      groundY: GROUND_TOP - 58,
      w: COIL_W,
      h: COIL_H,
      state: "asleep",
      hp: COIL_MAX_HP,
      maxHp: COIL_MAX_HP,
      timer: 0,
      started: false,
      beaten: false,
      shakeX: 0,
      flash: 0,
      attacksLeft: 3,
      attack: "",
      zoneFlags: [false, false, false, false, false],
      laserColor: "green",
      buttonColor: "green",
      laserStruck: false,
      laserOnPlayer: false,
      repairEnding: false,
      onGround: false,
      sweepFromLeft: true,
      sweepT: 0,
      hitPlayer: false,
      dropFrom: floatY,
      professorFree: false,
      cheered: false
    };
    paintLaserButton();
    paintArenaLaser();
  }

  function updateCoilBoss(scene, delta, time) {
    if (!boss) {
      return;
    }
    if (boss.flash > 0) {
      boss.flash = Math.max(0, boss.flash - delta);
    }
    if (boss.state === "asleep" || boss.state === "wait") {
      boss.y = boss.floatY + Math.sin(time / 280) * 6;
      boss.onGround = false;
      if (boss.warnGfx) {
        boss.warnGfx.clear();
      }
      layoutCoil();
      updateArenaLaser();
      return;
    }
    if (boss.state === "intro") {
      boss.timer -= delta;
      boss.y = boss.floatY;
      if (boss.timer <= 0) {
        boss.attacksLeft = 3;
        pickCoilAttack();
      }
    } else if (boss.state === "yellow-warn") {
      boss.timer -= delta;
      boss.shakeX = Math.sin(time / 30) * 4;
      if (boss.timer <= 0) {
        boss.state = "yellow-zap";
        boss.timer = COIL_ZAP_MS;
        boss.hitPlayer = false;
        if (yellowZapHits()) {
          boss.hitPlayer = true;
          hurt(boss.x, COIL_YELLOW_DAMAGE, false);
        }
      }
    } else if (boss.state === "yellow-zap") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        finishCoilAttack();
      }
    } else if (boss.state === "red-warn") {
      boss.timer -= delta;
      boss.shakeX = Math.sin(time / 24) * 3;
      if (boss.timer <= 0) {
        boss.state = "red-sweep";
        boss.timer = COIL_SWEEP_MS;
        boss.sweepT = 0;
        boss.hitPlayer = false;
      }
    } else if (boss.state === "red-sweep") {
      boss.timer -= delta;
      boss.sweepT = 1 - Math.max(0, boss.timer) / COIL_SWEEP_MS;
      if (!boss.hitPlayer && redSweepHits()) {
        boss.hitPlayer = true;
        hurt(player.x, COIL_RED_DAMAGE, false);
      }
      if (boss.timer <= 0) {
        finishCoilAttack();
      }
    } else if (boss.state === "gap") {
      boss.timer -= delta;
      boss.shakeX = 0;
      if (boss.timer <= 0) {
        pickCoilAttack();
      }
    } else if (boss.state === "drop") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / COIL_DROP_MS;
      boss.y = boss.dropFrom + (boss.groundY - boss.dropFrom) * t;
      if (boss.timer <= 0) {
        boss.y = boss.groundY;
        boss.onGround = true;
        boss.state = "repair";
        boss.timer = COIL_REPAIR_MS;
        boss.laserStruck = false;
        boss.repairEnding = false;
        playSound("stuck");
      }
    } else if (boss.state === "repair") {
      boss.timer -= delta;
      boss.y = boss.groundY + Math.sin(time / 40) * 2;
      boss.onGround = true;
      if (boss.timer <= 0 && !boss.beaten) {
        boss.repairEnding = true;
      }
    } else if (boss.state === "rise") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / COIL_RISE_MS;
      boss.y = boss.groundY + (boss.floatY - boss.groundY) * t;
      if (boss.timer <= 0) {
        boss.y = boss.floatY;
        boss.onGround = false;
        boss.attacksLeft = 3;
        pickCoilAttack();
      }
    } else if (boss.state === "down") {
      boss.timer -= delta;
      boss.y = boss.groundY;
      if (boss.timer <= 0) {
        beginPogoEscape(scene);
      }
    } else if (boss.state === "pogo") {
      boss.timer += delta;
      if (boss.professorFree) {
        const hop = Math.abs(Math.sin(boss.timer / 70)) * 18;
        boss.professor.y -= 150 * delta / 1000;
        boss.professor.y -= hop * 0.02;
        if (boss.pogo) {
          boss.pogo.setPosition(boss.professor.x, boss.professor.y + 16);
        }
        if (Math.floor(boss.timer / 120) !== Math.floor((boss.timer - delta) / 120)) {
          const zap = scene.add.circle(boss.professor.x + (Math.random() - 0.5) * 16, boss.professor.y + 10, 4, 0xffe14a, 0.95);
          zap.setDepth(13);
          scene.tweens.add({
            targets: zap,
            alpha: 0,
            y: zap.y - 20,
            duration: 180,
            onComplete: function () {
              zap.destroy();
            }
          });
        }
      }
      if (boss.timer >= COIL_POGO_MS) {
        boss.state = "rescue";
        breakCage(scene);
      }
    } else if (boss.state === "rescue" || boss.state === "banner") {
      updateRescue(scene, delta);
    }
    paintCoilWarnings(scene);
    if (boss.state !== "pogo" && boss.state !== "rescue" && boss.state !== "banner") {
      layoutCoil();
    }
    updateArenaLaser();
  }

  function finishCoilAttack() {
    boss.shakeX = 0;
    if (boss.warnGfx) {
      boss.warnGfx.clear();
    }
    if (boss.attacksLeft > 0) {
      boss.state = "gap";
      boss.timer = COIL_GAP_MS;
      return;
    }
    boss.state = "drop";
    boss.timer = COIL_DROP_MS;
    boss.dropFrom = boss.y;
  }

  function beginPogoEscape(scene) {
    boss.state = "pogo";
    boss.timer = 0;
    popProfessor(scene);
    clearSpeech();
    const stick = scene.add.rectangle(boss.professor.x, boss.professor.y + 16, 6, 28, 0xd7dde6);
    stick.setDepth(12);
    const foot = scene.add.rectangle(boss.professor.x, boss.professor.y + 30, 16, 6, 0xf5e27a);
    foot.setDepth(12);
    boss.pogo = stick;
    boss.pogoFoot = foot;
    playSound("escape");
  }

  function addQuadraCage(scene) {
    const x = (ARENA_LEFT + ARENA_RIGHT) / 2 + 180;
    const feet = CAGE_FEET_Y;
    const ledge = scene.add.rectangle(x, feet - 8, 168, 16, 0x1d3a32);
    ledge.setDepth(2);
    const lip = scene.add.rectangle(x, feet - 16, 168, 6, 0x3cba6a);
    lip.setDepth(2);
    const back = scene.add.rectangle(x, feet - 46, 78, 70, 0x10141c, 0.92);
    back.setDepth(3);
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    const s = QUADRA_SIZE;
    g.fillStyle(0x14683a, 1);
    g.fillRect(0, 0, s, s);
    g.fillStyle(0x3cba6a, 1);
    g.fillRect(4, 4, s - 8, s - 8);
    g.fillStyle(0xc8f8dc, 1);
    g.fillRect(4, 4, s - 8, 6);
    g.fillStyle(0x0e3d24, 1);
    g.fillRect(6, s - 12, s - 12, 4);
    if (!scene.textures.exists("quadra")) {
      g.generateTexture("quadra", s, s);
    }
    g.destroy();
    const sprite = scene.add.image(x, feet, "quadra");
    sprite.setOrigin(0.5, 1);
    sprite.setDepth(4);
    sprite.setName("quadra");
    const left = scene.add.circle(x - 24, feet - 20, 7, 0xc8f8dc);
    const right = scene.add.circle(x + 24, feet - 20, 7, 0xc8f8dc);
    left.setStrokeStyle(2, 0x0e3d24);
    right.setStrokeStyle(2, 0x0e3d24);
    left.setDepth(4);
    right.setDepth(4);
    const bars = [];
    const topBar = scene.add.rectangle(x, feet - 78, 84, 8, 0x3cba6a);
    topBar.setDepth(5);
    bars.push(topBar);
    for (let i = 0; i < 4; i += 1) {
      const bx = x - 30 + i * 20;
      const bar = scene.add.rectangle(bx, feet - 44, 6, 64, 0x3cba6a);
      bar.setDepth(5);
      bars.push(bar);
    }
    const line = QUADRA_LINES[Math.floor(Math.random() * QUADRA_LINES.length)];
    blockster = {
      x: x,
      baseY: feet,
      freeX: x + 46,
      sprite: sprite,
      left: left,
      right: right,
      bars: bars,
      ledge: ledge,
      state: "caged",
      cheerMs: 0,
      timer: 0,
      talked: false,
      who: "quadra",
      line: line
    };
  }

  function addBoss(scene) {
    if (activeFloor === 3) {
      addCoilBoss(scene);
      return;
    }
    if (activeFloor === 2) {
      makeGearTexture(scene);
      addGearBoss(scene);
      return;
    }
    makeProfessorTexture(scene);
    const homeX = (ARENA_LEFT + ARENA_RIGHT) / 2;
    const y = GROUND_TOP - BOSS_H / 2;
    const root = scene.add.container(homeX, y);
    root.setDepth(10);
    root.setName("boss");
    const tread = scene.add.rectangle(0, BOSS_H / 2 - 8, BOSS_W + 8, 16, 0x1c2230);
    const body = scene.add.rectangle(0, 4, BOSS_W, BOSS_H - 16, 0x6d7686);
    body.setStrokeStyle(4, 0x2c3340);
    const stripe = scene.add.rectangle(0, BOSS_H / 2 - 20, BOSS_W - 28, 6, 0x8be9ff);
    const dome = scene.add.circle(0, -BOSS_H / 2 + 6, 24, 0x102028, 0.95);
    dome.setStrokeStyle(3, 0x8be9ff, 0.9);
    const professor = scene.add.image(0, -BOSS_H / 2 + 2, "professor");
    const left = scene.add.circle(-BOSS_W / 2 - 10, 6, 14, 0xd5dbe6);
    const right = scene.add.circle(BOSS_W / 2 + 10, 6, 14, 0xd5dbe6);
    left.setStrokeStyle(3, 0x1c2230);
    right.setStrokeStyle(3, 0x1c2230);
    root.add([tread, body, stripe, dome, professor, left, right]);
    const sparks = [];
    for (let i = 0; i < 5; i += 1) {
      const spark = scene.add.rectangle(0, 0, 6, 3, 0xffe08a);
      spark.setVisible(false);
      spark.setDepth(11);
      sparks.push(spark);
    }
    stuckLabel = scene.add.text(homeX, y - BOSS_H, "STUCK!", {
      fontFamily: FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 4
    });
    stuckLabel.setOrigin(0.5, 1);
    stuckLabel.setDepth(12);
    stuckLabel.setVisible(false);
    const shadowEllipse = scene.add.ellipse(homeX, GROUND_TOP, 80, 14, 0x000000, 0.35);
    shadowEllipse.setDepth(4);
    boss = {
      root: root,
      body: body,
      professor: professor,
      left: left,
      right: right,
      sparks: sparks,
      shadow: shadowEllipse,
      x: homeX,
      y: y,
      homeX: homeX,
      w: BOSS_W,
      h: BOSS_H,
      maxHp: BOSS_MAX_HP,
      dir: -1,
      state: "asleep",
      hp: BOSS_MAX_HP,
      timer: 0,
      started: false,
      beaten: false,
      shakeX: 0,
      wobble: 0,
      flash: 0,
      stuckHits: 0,
      hitPlayer: false,
      cheered: false,
      professorFree: false,
      ammoTimer: 0
    };
    const plateL = scene.add.rectangle(ARENA_LEFT - 8, GROUND_TOP - 70, 18, 150, 0x2c3548);
    const plateR = scene.add.rectangle(ARENA_RIGHT + 8, GROUND_TOP - 70, 18, 150, 0x3a2a2a);
    plateL.setDepth(2);
    plateR.setDepth(2);
    plateL.setStrokeStyle(2, 0x8be9ff, 0.4);
    plateR.setStrokeStyle(2, 0xffb086, 0.45);
    addArenaWall(scene);
  }

  let rightWallBody = null;
  let rightWallVisual = null;

  function addArenaWall(scene) {
    const w = ARENA_WALL_THICK;
    const h = ARENA_WALL_H;
    const x = ARENA_RIGHT;
    const y = GROUND_TOP - h;
    rightWallVisual = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x2c3548);
    rightWallVisual.setDepth(2);
    rightWallVisual.setStrokeStyle(3, 0xffb086, 0.55);
    const lip = scene.add.rectangle(x + 3, y + h / 2, 6, h, 0xd5deea);
    lip.setDepth(3);
    rightWallVisual.lip = lip;
    rightWallBody = solidsGroup.create(x + w / 2, y + h / 2, textureFor(scene, 0x2c3548));
    rightWallBody.setDisplaySize(w, h);
    rightWallBody.refreshBody();
    rightWallBody.setVisible(false);
    dynamicSolids.push({
      x: x,
      y: y,
      w: w,
      h: h,
      arenaWall: "right"
    });
  }

  function openArenaExit() {
    if (rightWallBody) {
      rightWallBody.destroy();
      rightWallBody = null;
    }
    if (rightWallVisual) {
      if (rightWallVisual.lip) {
        rightWallVisual.lip.destroy();
      }
      rightWallVisual.destroy();
      rightWallVisual = null;
    }
    for (let i = dynamicSolids.length - 1; i >= 0; i -= 1) {
      if (dynamicSolids[i].arenaWall === "right") {
        dynamicSolids.splice(i, 1);
      }
    }
  }

  function layoutBoss() {
    if (!boss) {
      return;
    }
    boss.root.x = boss.x + boss.shakeX;
    boss.root.y = boss.y;
    boss.root.angle = boss.wobble;
    const lead = boss.dir < 0 ? boss.left : boss.right;
    const trail = boss.dir < 0 ? boss.right : boss.left;
    const stuck = boss.state === "stuck";
    lead.x = boss.dir * (BOSS_W / 2 + (stuck ? 22 : 10));
    trail.x = -boss.dir * (BOSS_W / 2 + 10);
    lead.y = stuck ? 10 : 6;
    trail.y = 6;
    boss.shadow.setPosition(boss.x, GROUND_TOP);
    if (stuckLabel) {
      stuckLabel.setPosition(boss.x, boss.y - BOSS_H / 2 - 18);
      stuckLabel.setVisible(stuck);
    }
    for (let i = 0; i < boss.sparks.length; i += 1) {
      const spark = boss.sparks[i];
      spark.setVisible(stuck);
      if (stuck) {
        const jx = Math.sin(performance.now() / 40 + i) * 10;
        const jy = Math.cos(performance.now() / 55 + i * 2) * 12;
        spark.setPosition(boss.x + boss.dir * (BOSS_W / 2 + 26) + jx, boss.y + jy);
      }
    }
    if (boss.flash > 0) {
      boss.body.setFillStyle(0xf4f6fb);
    } else if (stuck) {
      boss.body.setFillStyle(0xffb086);
    } else {
      boss.body.setFillStyle(0x6d7686);
    }
    boss.root.setData("state", boss.state);
    boss.root.setData("hp", Math.max(0, Math.round(boss.hp)));
  }

  function addBossBar(scene) {
    const label = scene.add.text(BOSS_BAR_X, 14, activeFloor === 3 ? "TESLA COIL" : activeFloor === 2 ? "GEAR BOSS" : "ROOKIE CAPTAIN", {
      fontFamily: FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#ffb086"
    });
    label.setScrollFactor(0);
    label.setDepth(26);
    const back = scene.add.rectangle(BOSS_BAR_X + BOSS_BAR_W / 2, BOSS_BAR_Y, BOSS_BAR_W, BOSS_BAR_H, 0x141820, 0.94);
    back.setStrokeStyle(3, 0xffb086, 0.9);
    back.setScrollFactor(0);
    back.setDepth(26);
    const fill = scene.add.rectangle(BOSS_BAR_X + 3, BOSS_BAR_Y, BOSS_BAR_W - 6, BOSS_BAR_H - 6, 0xff8d7a);
    fill.setOrigin(0, 0.5);
    fill.setScrollFactor(0);
    fill.setDepth(27);
    const text = scene.add.text(BOSS_BAR_X + BOSS_BAR_W + 10, BOSS_BAR_Y, shown(activeFloor === 3 ? COIL_MAX_HP : activeFloor === 2 ? GEAR_BOSS_MAX_HP : BOSS_MAX_HP), {
      fontFamily: FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0, 0.5);
    text.setScrollFactor(0);
    text.setDepth(27);
    bossBar = { label: label, back: back, fill: fill, text: text, inner: BOSS_BAR_W - 6 };
    setBossBarVisible(false);
  }

  function setBossBarVisible(on) {
    if (!bossBar) {
      return;
    }
    bossBar.label.setVisible(on);
    bossBar.back.setVisible(on);
    bossBar.fill.setVisible(on);
    bossBar.text.setVisible(on);
  }

  function updateBossBar() {
    if (!bossBar || !boss) {
      return;
    }
    const ratio = Phaser.Math.Clamp(boss.hp / (boss.maxHp || BOSS_MAX_HP), 0, 1);
    bossBar.fill.setScale(Math.max(ratio, 0.001), 1);
    bossBar.text.setText(shown(Math.max(0, boss.hp)));
  }

  function showBossBar() {
    setBossBarVisible(true);
    updateBossBar();
  }

  function hideBossBar() {
    setBossBarVisible(false);
  }

  function closeBossDoor(scene) {
    if (doorClosed) {
      return;
    }
    doorClosed = true;
    const w = BOSS_DOOR_W;
    const h = 210;
    const x = BOSS_DOOR_X;
    const y = GROUND_TOP - h;
    doorVisual = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x10141c);
    doorVisual.setStrokeStyle(3, 0x8be9ff, 0.9);
    doorVisual.setDepth(6);
    doorVisual.setName("boss-door");
    doorBody = solidsGroup.create(x + w / 2, y + h / 2, textureFor(scene, 0x10141c));
    doorBody.setDisplaySize(w, h);
    doorBody.refreshBody();
    doorBody.setVisible(false);
    scene.physics.add.collider(player, doorBody);
    for (let i = 0; i < rookies.length; i += 1) {
      scene.physics.add.collider(rookies[i].sprite, doorBody);
    }
    dynamicSolids.push({ x: x, y: y, w: w, h: h, door: true, arenaWall: "left" });
  }

  function openBossDoor() {
    doorClosed = false;
    dynamicSolids.length = 0;
    if (doorBody) {
      doorBody.destroy();
      doorBody = null;
    }
    if (doorVisual) {
      doorVisual.destroy();
      doorVisual = null;
    }
  }

  function bossVulnerable() {
    if (!boss || !boss.started || boss.beaten) {
      return false;
    }
    return boss.state === "intro" || boss.state === "telegraph" ||
      boss.state === "charge" || boss.state === "stuck" || boss.state === "recover";
  }

  function damageBoss(kind) {
    if (boss && boss.kind === "coil") {
      return false;
    }
    if (boss && boss.kind === "gear") {
      return damageGearBoss(kind);
    }
    if (!bossVulnerable()) {
      return false;
    }
    let amount;
    if (boss.state === "stuck" && boss.stuckHits < BOSS_STUCK_MAJOR_HITS) {
      boss.stuckHits += 1;
      amount = kind === "shot" ? BOSS_STUCK_SHOT_DAMAGE : BOSS_STUCK_PUNCH_DAMAGE;
    } else if (kind === "shot") {
      amount = BOSS_FREE_SHOT_DAMAGE;
    } else {
      amount = BOSS_FREE_PUNCH_DAMAGE;
    }
    const before = boss.hp;
    const dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    showDamage(boss.root.scene, boss.x, boss.y - BOSS_H / 2 - 8, dealt, "enemy");
    boss.flash = BOSS_FLASH_MS;
    updateBossBar();
    if (boss.hp <= 0) {
      beginBossDefeat(boss.root.scene);
    }
    return true;
  }

  function beginBossDefeat(scene) {
    if (!boss || boss.beaten) {
      return;
    }
    boss.beaten = true;
    boss.state = "down";
    boss.timer = BOSS_DEFEAT_TALK_MS;
    boss.shakeX = 0;
    boss.wobble = 0;
    boss.flash = 0;
    if (stuckLabel) {
      stuckLabel.setVisible(false);
    }
    hideBossBar();
    setMusicTrack("level");
    const award = boss.kind === "coil" ? COIL_SCORE : boss.kind === "gear" ? GEAR_BOSS_SCORE : BOSS_SCORE;
    const lines = boss.kind === "coil" ? COIL_BREAK_LINES : boss.kind === "gear" ? GEAR_BOSS_LINES : BOSS_DEFEAT_LINES;
    bossPoints += award;
    bossDefeated = true;
    updateScoreHud();
    floatText(scene, boss.x, boss.y - (boss.h || BOSS_H), "+" + shown(award), ENEMY_DAMAGE_COLOR, 20);
    playSound("bossDown");
    const line = lines[Math.floor(Math.random() * lines.length)];
    boss.lastLine = line;
    showSpeech(scene, boss.x, boss.y - (boss.h || BOSS_H) / 2 - 16, line, "above");
  }

  function popProfessor(scene) {
    if (!boss || boss.professorFree) {
      return;
    }
    const localX = boss.professor.x;
    const localY = boss.professor.y;
    const wx = boss.root.x + localX;
    const wy = boss.root.y + localY;
    boss.root.remove(boss.professor);
    boss.professor.setPosition(wx, wy);
    scene.add.existing(boss.professor);
    boss.professor.setDepth(12);
    boss.professorFree = true;
  }

  function beginCubeTaunt(scene) {
    boss.state = "taunt";
    boss.timer = CUBE_TAUNT_MS;
    popProfessor(scene);
    boss.professor.y -= 28;
    showSpeech(scene, boss.professor.x, boss.professor.y - 8, CUBE_TAUNT, "above");
    playSound("escape");
  }

  function beginCubeEscape() {
    clearSpeech();
    boss.state = "escape";
    boss.timer = 0;
  }

  function bossHitsPlayer() {
    if (!player || !player.body) {
      return false;
    }
    // The damage box stays on the arena side of both end walls.
    const inset = 2;
    const boxLeft = Math.max(boss.x - BOSS_W / 2 + inset, ARENA_LEFT);
    const boxRight = Math.min(boss.x + BOSS_W / 2 - inset, ARENA_RIGHT);
    if (boxRight <= boxLeft) {
      return false;
    }
    const boxTop = boss.y - BOSS_H / 2 + 4;
    const boxBottom = boss.y + BOSS_H / 2 - 4;
    const pLeft = player.x - PLAYER_SIZE / 2;
    const pRight = player.x + PLAYER_SIZE / 2;
    const pTop = player.y - PLAYER_SIZE / 2;
    const pBottom = player.y + PLAYER_SIZE / 2;
    if (pRight <= boxLeft || pLeft >= boxRight || pBottom <= boxTop || pTop >= boxBottom) {
      return false;
    }
    // A body on the far side of a wall, or inside one, is out of reach.
    if (pLeft < ARENA_LEFT - 1 || pRight > ARENA_RIGHT + 1) {
      return false;
    }
    if (segmentHitsBlocking(player.x, player.y, boss.x, boss.y)) {
      return false;
    }
    return true;
  }

  function clampBossToArena() {
    const minX = ARENA_LEFT + BOSS_W / 2;
    const maxX = ARENA_RIGHT - BOSS_W / 2;
    if (boss.x < minX) {
      boss.x = minX;
    }
    if (boss.x > maxX) {
      boss.x = maxX;
    }
  }

  function enterBossStuck() {
    boss.state = "stuck";
    boss.timer = boss.stuckMs || BOSS_STUCK_MS;
    boss.stuckHits = 0;
    boss.shakeX = 0;
    playSound("stuck");
  }

  function tryStartBoss(scene) {
    if (!boss || boss.started || boss.beaten) {
      return;
    }
    if ((activeFloor === 2 || activeFloor === 3) && !puzzleSolved) {
      return;
    }
    if (player.x > BOSS_DOOR_X + BOSS_DOOR_W + PLAYER_SIZE) {
      boss.started = true;
      closeBossDoor(scene);
      if (checkpoints.length > 3) {
        activateCheckpoint(checkpoints[3], false);
      }
      setMusicTrack("boss");
      boss.hp = boss.maxHp || BOSS_MAX_HP;
      showBossBar();
      boss.state = "intro";
      boss.timer = BOSS_INTRO_MS;
      boss.ammoTimer = rollBossAmmoWait();
    }
  }

  function abortBossFight() {
    openBossDoor();
    if (!boss) {
      return;
    }
    boss.started = false;
    boss.beaten = false;
    boss.state = "asleep";
    boss.hp = boss.maxHp || BOSS_MAX_HP;
    boss.landings = 0;
    if (boss.marker) {
      boss.marker.setVisible(false);
      boss.marker.setData("active", false);
    }
    boss.x = boss.homeX;
    boss.dir = -1;
    boss.shakeX = 0;
    boss.wobble = 0;
    boss.stuckHits = 0;
    boss.hitPlayer = false;
    boss.flash = 0;
    boss.timer = 0;
    if (boss.root) {
      boss.root.angle = 0;
    }
    hideBossBar();
    clearSpeech();
    if (stuckLabel) {
      stuckLabel.setVisible(false);
    }
    setMusicTrack("level");
  }

  function damageGearBoss(kind) {
    if (!boss || !boss.started || boss.beaten) {
      return false;
    }
    const open = boss.state === "windup" || boss.state === "rise" || boss.state === "slam" ||
      boss.state === "stuck" || boss.state === "recover" || boss.state === "intro";
    if (!open) {
      return false;
    }
    let amount;
    if (boss.state === "stuck" && boss.stuckHits < GEAR_BOSS_STUCK_HITS) {
      boss.stuckHits += 1;
      amount = kind === "shot" ? GEAR_BOSS_STUCK_SHOT : GEAR_BOSS_STUCK_PUNCH;
    } else if (kind === "shot") {
      amount = GEAR_BOSS_FREE_SHOT;
    } else {
      amount = GEAR_BOSS_FREE_PUNCH;
    }
    const before = boss.hp;
    const dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    showDamage(boss.root.scene, boss.x, boss.y - GEAR_BOSS_H / 2 - 8, dealt, "enemy");
    boss.flash = BOSS_FLASH_MS;
    updateBossBar();
    if (boss.hp <= 0) {
      beginBossDefeat(boss.root.scene);
    }
    return true;
  }

  function showGearMarker(on) {
    if (!boss || !boss.marker) {
      return;
    }
    boss.marker.setVisible(on);
    boss.marker.setData("active", !!on);
    if (on) {
      boss.marker.setPosition(boss.targetX, GROUND_TOP - 8);
    }
  }

  function pickGearLanding() {
    const half = GEAR_BOSS_LAND_W / 2 + 8;
    const minX = ARENA_LEFT + half;
    const maxX = ARENA_RIGHT - half;
    let x = player && player.x ? player.x : boss.homeX;
    if (x < minX) {
      x = minX;
    }
    if (x > maxX) {
      x = maxX;
    }
    boss.targetX = x;
  }

  function beginGearWindup() {
    pickGearLanding();
    boss.state = "windup";
    boss.timer = GEAR_BOSS_WINDUP_MS;
    boss.hitPlayer = false;
    boss.y = boss.baseY;
    showGearMarker(true);
    playSound("telegraph");
  }

  function landGearBoss() {
    boss.x = boss.targetX;
    boss.y = boss.baseY;
    showGearMarker(false);
    boss.landings += 1;
    playSound("slam");
    const half = GEAR_BOSS_LAND_W / 2;
    const inZone = player && player.body &&
      Math.abs(player.x - boss.targetX) < half + PLAYER_SIZE / 2 - 8 &&
      player.body.bottom > GROUND_TOP - 36;
    if (inZone) {
      if (hurt(boss.x, GEAR_BOSS_SLAM_DAMAGE)) {
        return;
      }
    }
    if (boss.landings % 3 === 0) {
      enterBossStuck();
      return;
    }
    boss.state = "recover";
    boss.timer = GEAR_BOSS_RECOVER_MS;
  }

  function layoutGearBoss(time) {
    boss.root.x = boss.x + boss.shakeX;
    boss.root.y = boss.y;
    boss.root.angle = boss.wobble;
    if (boss.gearL) {
      boss.gearL.angle = (time / 8) % 360;
      boss.gearR.angle = -boss.gearL.angle;
    }
    boss.shadow.setPosition(boss.x, GROUND_TOP);
    boss.shadow.setAlpha(boss.state === "rise" || boss.state === "slam" ? 0.2 : 0.35);
    if (stuckLabel) {
      stuckLabel.setPosition(boss.x, boss.y - GEAR_BOSS_H / 2 - 18);
      stuckLabel.setVisible(boss.state === "stuck");
    }
    if (boss.marker && boss.marker.visible) {
      const pulse = 0.55 + Math.abs(Math.sin(time / 90)) * 0.4;
      boss.marker.setAlpha(pulse);
      boss.marker.setPosition(boss.targetX, GROUND_TOP - 8);
    }
    if (boss.flash > 0) {
      boss.body.setFillStyle(0xf4f6fb);
    } else if (boss.state === "stuck") {
      boss.body.setFillStyle(0xffb086);
    } else {
      boss.body.setFillStyle(0x5c656f);
    }
    boss.root.setData("state", boss.state);
    boss.root.setData("hp", Math.max(0, Math.round(boss.hp)));
    boss.root.setData("landings", boss.landings);
  }

  function updateGearBoss(scene, delta, time) {
    if (boss.flash > 0) {
      boss.flash = Math.max(0, boss.flash - delta);
    }
    if (boss.state === "asleep" || boss.state === "wait") {
      boss.shakeX = 0;
      boss.wobble = 0;
      showGearMarker(false);
      layoutGearBoss(time);
      return;
    }
    if (boss.state === "intro") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        beginGearWindup();
      }
    } else if (boss.state === "windup") {
      boss.timer -= delta;
      boss.shakeX = Math.sin(time / 20) * 6;
      boss.y = boss.baseY;
      if (boss.timer <= 0) {
        boss.state = "rise";
        boss.timer = GEAR_BOSS_RISE_MS;
        boss.shakeX = 0;
      }
    } else if (boss.state === "rise") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / GEAR_BOSS_RISE_MS;
      boss.y = boss.baseY + (boss.riseY - boss.baseY) * Math.min(1, t);
      boss.x += (boss.targetX - boss.x) * Math.min(1, delta / 140);
      if (boss.timer <= 0) {
        boss.state = "slam";
        boss.timer = GEAR_BOSS_SLAM_MS;
      }
    } else if (boss.state === "slam") {
      boss.timer -= delta;
      const t = 1 - Math.max(0, boss.timer) / GEAR_BOSS_SLAM_MS;
      boss.y = boss.riseY + (boss.baseY - boss.riseY) * Math.min(1, t);
      boss.x += (boss.targetX - boss.x) * Math.min(1, delta / 70);
      if (boss.timer <= 0) {
        landGearBoss();
      }
    } else if (boss.state === "stuck") {
      boss.timer -= delta;
      boss.wobble = Math.sin(time / 28) * 5;
      boss.y = boss.baseY;
      if (boss.timer <= 0) {
        boss.state = "recover";
        boss.timer = GEAR_BOSS_RECOVER_MS;
        boss.wobble = 0;
      }
    } else if (boss.state === "recover") {
      boss.timer -= delta;
      boss.y = boss.baseY;
      if (boss.timer <= 0) {
        beginGearWindup();
      }
    } else if (boss.state === "down") {
      boss.timer -= delta;
      boss.wobble = Math.sin(time / 80) * 1.5;
      if (boss.timer <= 0) {
        beginCubeTaunt(scene);
      }
    } else if (boss.state === "taunt") {
      boss.timer -= delta;
      if (speech && boss.professorFree) {
        speech.x = boss.professor.x;
        speech.y = boss.professor.y - 8;
      }
      if (boss.timer <= 0) {
        beginCubeEscape();
      }
    } else if (boss.state === "escape") {
      boss.timer += delta;
      if (boss.professorFree) {
        boss.professor.y -= CUBE_ESCAPE_SPEED * delta / 1000;
      }
      if (boss.timer >= CUBE_ESCAPE_MS) {
        boss.state = "rescue";
        breakCage(scene);
      }
    } else if (boss.state === "rescue" || boss.state === "banner") {
      updateRescue(scene, delta);
    }
    if (boss.started && !boss.beaten) {
      updateBossAmmo(scene, delta);
    }
    layoutGearBoss(time);
  }

  function updateBoss(scene, delta, time) {
    if (!boss) {
      return;
    }
    if (boss.kind === "gear") {
      updateGearBoss(scene, delta, time);
      return;
    }
    if (boss.kind === "coil") {
      updateCoilBoss(scene, delta, time);
      return;
    }
    if (boss.flash > 0) {
      boss.flash = Math.max(0, boss.flash - delta);
    }
    if (boss.state === "asleep" || boss.state === "wait") {
      boss.shakeX = 0;
      boss.wobble = 0;
      layoutBoss();
      return;
    }
    if (boss.state === "intro") {
      boss.timer -= delta;
      if (boss.timer <= 0) {
        beginTelegraph();
      }
    } else if (boss.state === "telegraph") {
      boss.timer -= delta;
      boss.shakeX = Math.sin(time / 18) * 7;
      const dx = player.x - boss.x;
      if (Math.abs(dx) > 8) {
        boss.dir = dx < 0 ? -1 : 1;
      }
      if (boss.timer <= 0) {
        boss.state = "charge";
        boss.shakeX = 0;
        boss.hitPlayer = false;
      }
    } else if (boss.state === "charge") {
      boss.x += boss.dir * BOSS_CHARGE_SPEED * delta / 1000;
      // Stop on the wall surface before the hit check, so a long frame
      // cannot carry the body through the wall and hurt VertiXe there.
      clampBossToArena();
      const front = boss.x + boss.dir * (BOSS_W / 2);
      const hitWall = boss.dir < 0 ? front <= ARENA_LEFT + 0.5 : front >= ARENA_RIGHT - 0.5;
      if (!boss.hitPlayer && bossHitsPlayer()) {
        boss.hitPlayer = true;
        if (hurt(boss.x, BOSS_CHARGE_DAMAGE)) {
          return;
        }
      }
      if (hitWall) {
        clampBossToArena();
        enterBossStuck();
      }
    } else if (boss.state === "stuck") {
      boss.timer -= delta;
      boss.wobble = Math.sin(time / 28) * 5;
      if (!boss.cheered) {
        boss.cheered = true;
        if (blockster && blockster.state === "caged") {
          blockster.cheerMs = 900;
        }
      }
      if (boss.timer <= 0) {
        boss.state = "recover";
        boss.timer = BOSS_RECOVER_MS;
        boss.wobble = 0;
        boss.cheered = false;
      }
    } else if (boss.state === "recover") {
      boss.timer -= delta;
      boss.wobble = Math.sin(time / 40) * 2;
      if (boss.timer <= 0) {
        beginTelegraph();
      }
    } else if (boss.state === "down") {
      boss.timer -= delta;
      boss.wobble = Math.sin(time / 80) * 1.5;
      if (boss.timer <= 0) {
        beginCubeTaunt(scene);
      }
    } else if (boss.state === "taunt") {
      boss.timer -= delta;
      if (speech && boss.professorFree) {
        speech.x = boss.professor.x;
        speech.y = boss.professor.y - 8;
      }
      if (boss.timer <= 0) {
        beginCubeEscape();
      }
    } else if (boss.state === "escape") {
      boss.timer += delta;
      if (boss.professorFree) {
        boss.professor.y -= CUBE_ESCAPE_SPEED * delta / 1000;
      }
      if (boss.timer >= CUBE_ESCAPE_MS) {
        boss.state = "rescue";
        breakCage(scene);
      }
    } else if (boss.state === "rescue" || boss.state === "banner") {
      updateRescue(scene, delta);
    }
    updateBossAmmo(scene, delta);
    layoutBoss();
  }

  function rollBossAmmoWait() {
    return Phaser.Math.Between(BOSS_AMMO_DROP_MIN_MS, BOSS_AMMO_DROP_MAX_MS);
  }

  function updateBossAmmo(scene, delta) {
    if (!boss || !boss.started || boss.beaten) {
      return;
    }
    boss.ammoTimer -= delta;
    if (boss.ammoTimer > 0) {
      return;
    }
    dropBossAmmo(scene);
    boss.ammoTimer = rollBossAmmoWait();
  }

  function dropBossAmmo(scene) {
    const margin = PLAYER_SIZE + 10;
    const left = ARENA_LEFT + margin;
    const right = ARENA_RIGHT - margin;
    if (right <= left) {
      return;
    }
    const feet = GROUND_TOP;
    const pad = BOSS_W / 2 + 36;
    for (let n = 0; n < 12; n += 1) {
      const x = left + Math.random() * (right - left);
      if (Math.abs(x - boss.x) < pad) {
        continue;
      }
      const hoverY = feet - AMMO_PICKUP_SIZE;
      if (pointInBlocking(x, hoverY) || pointInBlocking(x, feet - 8)) {
        continue;
      }
      spawnPickup(scene, x, feet, BOSS_AMMO_DROP_AMOUNT);
      return;
    }
  }

  function beginTelegraph() {
    boss.state = "telegraph";
    boss.timer = BOSS_TELEGRAPH_MS;
    boss.wobble = 0;
    boss.cheered = false;
    playSound("telegraph");
    if (boss.root) {
      floatText(boss.root.scene, boss.x, boss.y - BOSS_H / 2 - 24, "!", "#ffb086", 22);
    }
  }

  function deviceHasTouch(scene) {
    const input = scene.sys.game.device.input;
    if (input && input.touch) {
      return true;
    }
    return typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
  }

  function readStoredFlag(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      if (value === "on") {
        return true;
      }
      if (value === "off") {
        return false;
      }
    } catch (err) {
      return fallback;
    }
    return fallback;
  }

  function writeStoredFlag(key, on) {
    try {
      window.localStorage.setItem(key, on ? "on" : "off");
    } catch (err) {
      // A private window can refuse storage. The switch still works for this visit.
    }
  }

  function syncSettingsFromStorage() {
    musicOn = readStoredFlag(MUSIC_KEY, musicOn);
    muted = !readStoredFlag(SFX_KEY, !muted);
    const pref = readTouchPref();
    if (pref === "on" || pref === "off") {
      touchOn = pref === "on";
    }
  }

  function wholeSecondsRemaining() {
    if (timeLeftMs <= 0) {
      return 0;
    }
    return Math.ceil(timeLeftMs / 1000);
  }

  function formatClock(ms) {
    const whole = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(whole / 60);
    const seconds = whole % 60;
    const mm = minutes < 10 ? "0" + minutes : String(minutes);
    const ss = seconds < 10 ? "0" + seconds : String(seconds);
    return mm + ":" + ss;
  }

  function formatCountdown() {
    return formatClock(wholeSecondsRemaining() * 1000);
  }

  function pointsEarned() {
    return rookiePoints + bossPoints + secretScore;
  }

  function timeBonusPoints() {
    return wholeSecondsRemaining() * TIME_BONUS_PER_SECOND;
  }

  function displayedScore() {
    if (ended) {
      return pointsEarned() + timeBonusPoints();
    }
    return pointsEarned();
  }

  function updateScoreHud() {
    if (!scoreText) {
      return;
    }
    scoreText.setText("SCORE " + shown(displayedScore()));
  }

  function updateTimerHud() {
    if (!timerText) {
      return;
    }
    timerText.setText(formatCountdown());
    if (timeLeftMs <= 0) {
      timerText.setColor("#ff8d7a");
    } else if (wholeSecondsRemaining() <= 60) {
      timerText.setColor("#ffb086");
    } else {
      timerText.setColor("#f4f6fb");
    }
  }

  function addScoreHud(scene) {
    scoreText = scene.add.text(16, 100, "SCORE 0", {
      fontFamily: FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 3
    });
    scoreText.setScrollFactor(0);
    scoreText.setDepth(25);
    scoreText.setName("hud-score");
    timerText = scene.add.text(VIEW_WIDTH - 16, 58, formatCountdown(), {
      fontFamily: FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 4
    });
    timerText.setOrigin(1, 0);
    timerText.setScrollFactor(0);
    timerText.setDepth(25);
    timerText.setName("hud-timer");
    updateScoreHud();
    updateTimerHud();
  }

  function cleanName(raw) {
    return String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, NAME_MAX_CHARS);
  }

  function validBoardRow(row) {
    return !!row &&
      typeof row.name === "string" &&
      /^[A-Z0-9]{1,8}$/.test(row.name) &&
      typeof row.score === "number" &&
      isFinite(row.score) &&
      typeof row.timeMs === "number" &&
      isFinite(row.timeMs);
  }

  function sortBoard(rows) {
    return rows.slice().sort(function (a, b) {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (a.timeMs !== b.timeMs) {
        return a.timeMs - b.timeMs;
      }
      return (a.at || 0) - (b.at || 0);
    });
  }

  function cleanScoreDate(value) {
    if (typeof value !== "string") {
      return "";
    }
    return /^\d{2}\/\d{2}\/\d{2}$/.test(value) ? value : "";
  }

  function scoreDateNow() {
    const d = new Date();
    const pad = function (n) {
      return (n < 10 ? "0" : "") + n;
    };
    return pad(d.getMonth() + 1) + "/" + pad(d.getDate()) + "/" + pad(d.getFullYear() % 100);
  }

  function readLatestMark() {
    try {
      const raw = window.localStorage.getItem(LEADERBOARD_LATEST_KEY);
      if (!raw) {
        return null;
      }
      const data = JSON.parse(raw);
      if (!data || typeof data.id !== "number" || !isFinite(data.id)) {
        return null;
      }
      return {
        id: data.id,
        line: typeof data.line === "string" ? data.line : ""
      };
    } catch (err) {
      return null;
    }
  }

  function writeLatestMark(id, line) {
    try {
      window.localStorage.setItem(LEADERBOARD_LATEST_KEY, JSON.stringify({
        id: id,
        line: line || ""
      }));
    } catch (err) {
      // Storage can be blocked. The score row is still on the board.
    }
  }

  function readLeaderboard() {
    try {
      const raw = window.localStorage.getItem(LEADERBOARD_KEY);
      if (!raw) {
        return [];
      }
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) {
        return [];
      }
      const clean = [];
      for (let i = 0; i < data.length; i += 1) {
        const row = data[i];
        if (!validBoardRow(row)) {
          continue;
        }
        const floor = row.floor === 2 ? 2 : 1;
        const at = typeof row.at === "number" && isFinite(row.at) ? row.at : 0;
        const id = typeof row.id === "number" && isFinite(row.id) ? row.id : at;
        clean.push({
          name: row.name,
          score: Math.round(row.score),
          timeMs: Math.max(0, Math.round(row.timeMs)),
          at: at,
          id: id,
          floor: floor,
          date: cleanScoreDate(row.date)
        });
      }
      return sortBoard(clean).slice(0, LEADERBOARD_LIMIT);
    } catch (err) {
      return [];
    }
  }

  function writeLeaderboard(rows) {
    try {
      window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(rows.slice(0, LEADERBOARD_LIMIT)));
    } catch (err) {
      // Storage can be full or blocked. The results screen still shows the score.
    }
  }

  function scoreMakesBoard(score) {
    const board = readLeaderboard();
    if (board.length < LEADERBOARD_LIMIT) {
      return true;
    }
    return score > board[board.length - 1].score;
  }

  function insertScore(name, score, timeMs) {
    const clean = cleanName(name);
    if (!clean) {
      return readLeaderboard();
    }
    const board = readLeaderboard();
    let id = Date.now();
    let taken = true;
    while (taken) {
      taken = false;
      for (let i = 0; i < board.length; i += 1) {
        if (board[i].id === id) {
          taken = true;
          id += 1;
        }
      }
    }
    board.push({
      name: clean,
      score: Math.round(score),
      timeMs: Math.max(0, Math.round(timeMs)),
      at: id,
      id: id,
      floor: activeFloor === 3 ? 3 : activeFloor === 2 ? 2 : 1,
      date: scoreDateNow()
    });
    const next = sortBoard(board).slice(0, LEADERBOARD_LIMIT);
    writeLeaderboard(next);
    let line = "";
    let rank = -1;
    for (let i = 0; i < next.length; i += 1) {
      if (next[i].id === id) {
        rank = i;
      }
    }
    if (rank >= 0 && rank < 3) {
      line = VERTIXE_TOP3_LINES[Math.floor(Math.random() * VERTIXE_TOP3_LINES.length)];
    }
    writeLatestMark(id, line);
    return next;
  }

  function readTouchPref() {
    try {
      const value = window.localStorage.getItem(TOUCH_CONTROLS_KEY);
      if (value === "on" || value === "off") {
        return value;
      }
    } catch (err) {
      return null;
    }
    return null;
  }

  function writeTouchPref(on) {
    try {
      window.localStorage.setItem(TOUCH_CONTROLS_KEY, on ? "on" : "off");
    } catch (err) {
      // A private window can refuse storage. The button still works for this visit.
    }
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
      const show = !!touchOn && (button.kind !== "fire" || hasGun || hasPlasma);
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
      drawTouchIcon();
      return;
    }
    touchOn = on;
    applyTouchVisibility();
    drawTouchIcon();
    if (hintText) {
      hintText.setText(on ? TOUCH_HINT : KEYBOARD_HINT);
    }
  }

  function applyTouchSetting(on) {
    const next = !!on;
    writeTouchPref(next);
    if (touchButtons.length > 0) {
      setTouchVisible(next);
    } else {
      touchOn = next;
    }
  }

  function toggleTouchControls() {
    applyTouchSetting(!touchOn);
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
    circle.setName("touch-" + kind);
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
      if (gamePaused || ended) {
        return;
      }
      if (!pointer.wasTouch && pointer.button !== 0) {
        return;
      }
      heldPointers[kind] = pointer.id;
      syncTouchHeld();
      if (kind === "punch") {
        punchRequested = true;
      }
      if (kind === "jump") {
        jumpRequested = true;
      }
    });
    touchButtons.push({ circle: circle, icon: icon, kind: kind, x: x, y: y, shown: false });
  }

  function addTouchControls(scene) {
    const radius = TOUCH_BUTTON_SIZE / 2;
    const y = TOUCH_BUTTON_Y;
    const leftX = TOUCH_CLUSTER_X + radius;
    const rightX = leftX + TOUCH_BUTTON_SIZE + TOUCH_BUTTON_GAP;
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
    scene.input.on("pointerdown", function () {
      unlockAudio();
    });
    const pref = readTouchPref();
    if (pref === "on") {
      setTouchVisible(true);
    } else if (pref === "off") {
      setTouchVisible(false);
    } else {
      setTouchVisible(deviceHasTouch(scene));
    }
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

  function drawMusicIcon() {
    if (!musicIcon) {
      return;
    }
    const g = musicIcon;
    g.clear();
    g.fillStyle(musicOn ? 0xf4f6fb : 0x9aa3b5, 1);
    g.fillEllipse(-6, 2, 10, 8);
    g.fillRect(2, -11, 2, 16);
    g.fillRect(2, -11, 8, 3);
    if (!musicOn) {
      g.lineStyle(3, 0xffb086, 1);
      g.lineBetween(-8, -8, 10, 10);
    }
  }

  function drawPauseIcon() {
    if (!pauseIcon) {
      return;
    }
    const g = pauseIcon;
    g.clear();
    g.fillStyle(gamePaused ? 0x8be9ff : 0xf4f6fb, 1);
    g.fillRect(-7, -8, 4, 16);
    g.fillRect(3, -8, 4, 16);
  }

  function drawTouchIcon() {
    if (!touchIcon) {
      return;
    }
    const g = touchIcon;
    g.clear();
    g.fillStyle(touchOn ? 0xf4f6fb : 0x9aa3b5, 1);
    g.fillRoundedRect(-11, -6, 22, 14, 4);
    g.fillRect(-8, -1, 7, 2);
    g.fillRect(-6, -4, 2, 8);
    g.fillCircle(4, -2, 1.7);
    g.fillCircle(8, 2, 1.7);
    if (!touchOn) {
      g.lineStyle(3, 0xffb086, 1);
      g.lineBetween(-9, -8, 10, 9);
    }
  }

  function applySfxSetting(on) {
    muted = !on;
    writeStoredFlag(SFX_KEY, !muted);
    drawSpeakerIcon();
  }

  function toggleMute() {
    applySfxSetting(muted);
  }

  function addCornerButton(scene, x, y, name, onDown) {
    const zone = scene.add.circle(x, y, 18, 0x10141c, 0.72);
    zone.setStrokeStyle(2, 0xf4f6fb, 0.75);
    zone.setScrollFactor(0);
    // Above the pause overlay so mute, music, touch, and pause still receive clicks.
    zone.setDepth(72);
    zone.setInteractive({ useHandCursor: true });
    zone.setName(name);
    zone.on("pointerdown", function (pointer) {
      if (!pointer.wasTouch && pointer.button !== 0) {
        return;
      }
      unlockAudio();
      onDown();
    });
    const icon = scene.add.graphics();
    icon.setPosition(x, y);
    icon.setScrollFactor(0);
    icon.setDepth(73);
    return icon;
  }

  function addCornerButtons(scene) {
    pauseIcon = addCornerButton(scene, PAUSE_X, CORNER_Y, "pause-toggle", function () {
      togglePause(scene);
    });
    drawPauseIcon();
    speakerIcon = addCornerButton(scene, SPEAKER_X, CORNER_Y, "mute-toggle", toggleMute);
    drawSpeakerIcon();
    musicIcon = addCornerButton(scene, MUSIC_X, CORNER_Y, "music-toggle", toggleMusic);
    drawMusicIcon();
    touchIcon = addCornerButton(scene, TOUCH_TOGGLE_X, CORNER_Y, "touch-toggle", toggleTouchControls);
    drawTouchIcon();
  }

  function handButton(button) {
    const w = button.width;
    const h = button.height;
    button.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, w, h),
      Phaser.Geom.Rectangle.Contains
    );
    if (button.input) {
      button.input.cursor = "pointer";
    }
  }

  function setHitLive(node, on, hand) {
    if (!node.input) {
      if (hand && node.type === "Rectangle") {
        handButton(node);
      } else if (hand) {
        node.setInteractive({ useHandCursor: true });
      } else {
        node.setInteractive();
      }
    }
    node.setVisible(on);
    node.input.enabled = !!on;
  }

  function setPauseNodeLive(node, on) {
    if (!node.getData("pauseInput")) {
      node.setVisible(on);
      return;
    }
    setHitLive(node, on, !!node.getData("pauseHand"));
  }

  function buildPauseOverlay(scene) {
    if (pauseNodes) {
      return;
    }
    const nodes = [];
    const dim = scene.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_WIDTH, VIEW_HEIGHT, 0x07090e, 0.72);
    dim.setScrollFactor(0);
    dim.setDepth(48);
    dim.setName("pause-dim");
    dim.setData("pauseInput", true);
    nodes.push(dim);
    const title = scene.add.text(VIEW_WIDTH / 2, 118, "PAUSED", {
      fontFamily: FONT,
      fontSize: "48px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 6
    });
    title.setOrigin(0.5);
    title.setScrollFactor(0);
    title.setDepth(58);
    title.setName("pause-title");
    nodes.push(title);
    function addChoice(y, width, label, name, onDown) {
      const button = scene.add.rectangle(VIEW_WIDTH / 2, y, width, 56, 0x8be9ff, 1);
      button.setScrollFactor(0);
      button.setDepth(60);
      button.setName(name);
      button.setData("pauseInput", true);
      button.setData("pauseHand", true);
      button.on("pointerdown", function (pointer) {
        if (!gamePaused) {
          return;
        }
        if (!pointer.wasTouch && pointer.button !== 0) {
          return;
        }
        onDown();
      });
      const text = scene.add.text(VIEW_WIDTH / 2, y, label, {
        fontFamily: FONT,
        fontSize: "22px",
        fontStyle: "bold",
        color: "#102028"
      });
      text.setOrigin(0.5);
      text.setScrollFactor(0);
      text.setDepth(61);
      text.setName(name + "-label");
      text.setData("choice", name);
      nodes.push(button, text);
    }
    addChoice(214, 240, "Resume", "pause-resume", function () {
      resumeGame(scene);
    });
    addChoice(286, 460, "Restart from checkpoint", "pause-restart", function () {
      restartFromCheckpoint(scene);
    });
    addChoice(358, 280, "Quit to Title", "pause-quit", function () {
      leaveToTitle(scene);
    });
    const hint = scene.add.text(VIEW_WIDTH / 2, 430, "Up and Down to move. Enter to choose. Esc resumes.", {
      fontFamily: FONT,
      fontSize: "16px",
      color: "#c9d4e4"
    });
    hint.setOrigin(0.5);
    hint.setScrollFactor(0);
    hint.setDepth(58);
    hint.setName("pause-hint");
    nodes.push(hint);
    pauseNodes = nodes;
    for (let i = 0; i < nodes.length; i += 1) {
      setPauseNodeLive(nodes[i], false);
    }
  }

  function setPauseOverlay(scene, on) {
    buildPauseOverlay(scene);
    for (let i = 0; i < pauseNodes.length; i += 1) {
      setPauseNodeLive(pauseNodes[i], on);
    }
  }

  function pauseGame(scene) {
    if (gamePaused || ended) {
      return;
    }
    gamePaused = true;
    jumpBufferTimer = 0;
    punchRequested = false;
    scene.physics.pause();
    scene.tweens.pauseAll();
    scene.time.paused = true;
    scene.cameras.main.stopFollow();
    applyMusicGain();
    pauseIndex = 0;
    setPauseOverlay(scene, true);
    paintPauseSelection();
    drawPauseIcon();
  }

  function resumeGame(scene) {
    if (!gamePaused) {
      return;
    }
    gamePaused = false;
    setPauseOverlay(scene, false);
    scene.time.paused = false;
    scene.tweens.resumeAll();
    scene.physics.resume();
    if (player) {
      scene.cameras.main.startFollow(player, true, 0.12, 0.12);
    }
    applyMusicGain();
    drawPauseIcon();
  }

  function togglePause(scene) {
    if (ended) {
      return;
    }
    if (gamePaused) {
      resumeGame(scene);
    } else {
      pauseGame(scene);
    }
  }

  function restartFromCheckpoint(scene) {
    if (!gamePaused) {
      return;
    }
    resumeGame(scene);
    respawnPlayer();
  }

  function leaveToTitle(scene) {
    stopMusicLoop();
    scene.scene.start("Title");
  }

  function restartPlay(scene) {
    stopMusicLoop();
    scene.scene.restart();
  }

  function paintPauseSelection() {
    if (!pauseNodes) {
      return;
    }
    const names = ["pause-resume", "pause-restart", "pause-quit"];
    for (let i = 0; i < pauseNodes.length; i += 1) {
      const node = pauseNodes[i];
      const index = names.indexOf(node.name);
      if (index >= 0) {
        const selected = index === pauseIndex;
        node.setFillStyle(selected ? 0x8be9ff : 0x16323a, 1);
        node.setStrokeStyle(selected ? 4 : 2, selected ? 0xf4f6fb : 0x8be9ff, 1);
      }
      if (typeof node.setColor === "function") {
        const choice = node.getData("choice");
        const labelIndex = names.indexOf(choice);
        if (labelIndex >= 0) {
          node.setColor(labelIndex === pauseIndex ? "#102028" : "#f4f6fb");
        }
      }
    }
  }

  function movePauseSelection(dir) {
    pauseIndex = (pauseIndex + dir + 3) % 3;
    paintPauseSelection();
  }

  function activatePauseSelection(scene) {
    if (pauseIndex === 0) {
      resumeGame(scene);
    } else if (pauseIndex === 1) {
      restartFromCheckpoint(scene);
    } else {
      leaveToTitle(scene);
    }
  }

  function swallowPausedInputs() {
    const just = Phaser.Input.Keyboard.JustDown;
    just(keyF);
    just(keyShift);
    just(keyE);
    just(keySpace);
    just(keyW);
    just(keyA);
    just(keyD);
    just(cursors.up);
    just(cursors.down);
    just(cursors.left);
    just(cursors.right);
    punchRequested = false;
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

  function midiHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function playMusicNote(midi, when, dur, dest, type, peak) {
    if (!midi || !audioCtx || !dest || !musicOn) {
      return;
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiHz(midi), when);
    const top = Math.max(0.0002, peak);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(top, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.06, dur));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.03);
  }

  function ensureNoise() {
    if (noiseBuf || !audioCtx) {
      return;
    }
    const len = Math.floor(audioCtx.sampleRate * 0.04);
    noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  function playHat(when, dest) {
    if (!musicOn || !audioCtx) {
      return;
    }
    ensureNoise();
    if (!noiseBuf) {
      return;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.08, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(when);
    src.stop(when + 0.05);
  }

  // Two detuned saws plus a short octave blip. Power Core only.
  function playBuzzLead(midi, when, dur, dest, peak) {
    if (!midi || !audioCtx || !dest || !musicOn) {
      return;
    }
    const voices = [
      { cents: -7, mul: 1, hold: dur },
      { cents: 9, mul: 0.5, hold: dur * 0.85 }
    ];
    for (let v = 0; v < voices.length; v += 1) {
      const voice = voices[v];
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      const hz = midiHz(midi) * Math.pow(2, voice.cents / 1200);
      osc.frequency.setValueAtTime(hz, when);
      const top = Math.max(0.0002, peak * voice.mul);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(top, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.05, voice.hold));
      osc.connect(gain);
      gain.connect(dest);
      osc.start(when);
      osc.stop(when + voice.hold + 0.03);
    }
    const zap = audioCtx.createOscillator();
    const zapGain = audioCtx.createGain();
    zap.type = "square";
    zap.frequency.setValueAtTime(midiHz(midi + 12), when);
    zap.frequency.exponentialRampToValueAtTime(Math.max(1, midiHz(midi)), when + 0.045);
    const zapTop = Math.max(0.0002, peak * 0.35);
    zapGain.gain.setValueAtTime(0.0001, when);
    zapGain.gain.exponentialRampToValueAtTime(zapTop, when + 0.004);
    zapGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    zap.connect(zapGain);
    zapGain.connect(dest);
    zap.start(when);
    zap.stop(when + 0.06);
  }

  function schedulePattern(pattern, cursor, dest, hats) {
    const eighth = 60 / pattern.bpm / 2;
    if (cursor.time < audioCtx.currentTime - 0.05) {
      cursor.time = audioCtx.currentTime;
    }
    const horizon = audioCtx.currentTime + 0.28;
    let guard = 0;
    while (cursor.time < horizon && guard < 8) {
      guard += 1;
      const i = cursor.step % pattern.melody.length;
      const when = cursor.time;
      if (pattern.buzz) {
        playBuzzLead(pattern.melody[i], when, eighth * 0.42, dest, pattern.melodyPeak || 0.12);
      } else {
        playMusicNote(pattern.melody[i], when, eighth * 0.9, dest, "square", pattern.melodyPeak || 0.2);
      }
      if (pattern.bass[i]) {
        playMusicNote(pattern.bass[i], when, eighth * 0.95, dest, pattern.bassType || "triangle", pattern.bassPeak || 0.24);
        if (pattern.bounce) {
          playMusicNote(pattern.bass[i] + 12, when, eighth * 0.42, dest, "square", 0.07);
        }
      }
      if (hats && i % 2 === 1) {
        playHat(when, dest);
      }
      cursor.time += eighth;
      cursor.step += 1;
    }
  }

  function powerCorePattern(bpm) {
    return {
      bpm: bpm,
      melody: F3_LEVEL_MELODY,
      bass: F3_LEVEL_BASS,
      bassPeak: 0.32,
      bounce: true,
      hats: true,
      buzz: true,
      melodyPeak: 0.12
    };
  }

  function musicPattern(which) {
    const boss = which === "boss";
    if (activeFloor === 3) {
      return powerCorePattern(boss ? F3_BOSS_BPM : F3_LEVEL_BPM);
    }
    if (activeFloor === 2) {
      if (boss) {
        return { bpm: F2_BOSS_BPM, melody: F2_BOSS_MELODY, bass: F2_BOSS_BASS, bassPeak: 0.38, hats: true };
      }
      return { bpm: F2_LEVEL_BPM, melody: F2_LEVEL_MELODY, bass: F2_LEVEL_BASS, bassPeak: 0.34, bounce: true, hats: true };
    }
    if (boss) {
      return { bpm: BOSS_BPM, melody: BOSS_MELODY, bass: BOSS_BASS, hats: true };
    }
    return { bpm: LEVEL_BPM, melody: LEVEL_MELODY, bass: LEVEL_BASS };
  }

  function scheduleMusic() {
    if (!audioCtx || !musicGraph || gamePaused) {
      return;
    }
    const levelPat = musicPattern("level");
    const bossPat = musicPattern("boss");
    schedulePattern(levelPat, levelCursor, levelGain, !!levelPat.hats);
    schedulePattern(bossPat, bossCursor, bossGain, bossPat.hats !== false);
  }

  function stopMusicLoop() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
    if (audioCtx && musicMaster) {
      const now = audioCtx.currentTime;
      musicMaster.gain.cancelScheduledValues(now);
      musicMaster.gain.setValueAtTime(0, now);
    }
  }

  function ensureMusicGraph() {
    if (!audioCtx) {
      return;
    }
    if (!musicGraph) {
      musicGraph = true;
      musicMaster = audioCtx.createGain();
      musicMaster.gain.value = 0;
      musicMaster.connect(audioCtx.destination);
      levelGain = audioCtx.createGain();
      bossGain = audioCtx.createGain();
      levelGain.gain.value = musicTrack === "boss" ? 0 : 1;
      bossGain.gain.value = musicTrack === "boss" ? 1 : 0;
      levelGain.connect(musicMaster);
      bossGain.connect(musicMaster);
    }
    if (!musicTimer) {
      const now = audioCtx.currentTime + 0.06;
      levelCursor.time = now;
      bossCursor.time = now;
      levelCursor.step = 0;
      bossCursor.step = 0;
      musicTimer = window.setInterval(scheduleMusic, 70);
      scheduleMusic();
      applyMusicGain();
    }
  }

  function applyMusicGain() {
    if (!audioCtx || !musicMaster) {
      return;
    }
    const now = audioCtx.currentTime;
    const target = musicOn && !gamePaused ? MUSIC_VOLUME : 0;
    musicMaster.gain.cancelScheduledValues(now);
    musicMaster.gain.setValueAtTime(musicMaster.gain.value, now);
    // A pause cuts the loop immediately. Turning music on or off still blends.
    if (gamePaused) {
      musicMaster.gain.setValueAtTime(0, now);
      return;
    }
    musicMaster.gain.linearRampToValueAtTime(target, now + 0.12);
  }

  function applyMusicSetting(on) {
    musicOn = !!on;
    writeStoredFlag(MUSIC_KEY, musicOn);
    drawMusicIcon();
    applyMusicGain();
  }

  function toggleMusic() {
    applyMusicSetting(!musicOn);
  }

  function setMusicTrack(which) {
    musicTrack = which === "boss" ? "boss" : "level";
    if (!audioCtx || !levelGain || !bossGain) {
      return;
    }
    const now = audioCtx.currentTime;
    const t = now + MUSIC_CROSSFADE_SEC;
    levelGain.gain.cancelScheduledValues(now);
    bossGain.gain.cancelScheduledValues(now);
    levelGain.gain.setValueAtTime(levelGain.gain.value, now);
    bossGain.gain.setValueAtTime(bossGain.gain.value, now);
    levelGain.gain.linearRampToValueAtTime(musicTrack === "level" ? 1 : 0, t);
    bossGain.gain.linearRampToValueAtTime(musicTrack === "boss" ? 1 : 0, t);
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
    } else if (name === "checkpoint") {
      tone({ type: "square", from: 523, to: 523, dur: 0.08, vol: v * 0.4 });
      tone({ type: "square", from: 659, to: 659, dur: 0.08, vol: v * 0.4, delay: 0.08 });
      tone({ type: "square", from: 784, to: 784, dur: 0.12, vol: v * 0.45, delay: 0.16 });
    } else if (name === "telegraph") {
      tone({ type: "square", from: 220, to: 180, dur: 0.12, vol: v * 0.35 });
    } else if (name === "stuck") {
      tone({ type: "square", from: 90, to: 40, dur: 0.18, vol: v * 0.65 });
      tone({ type: "square", from: 180, to: 70, dur: 0.1, vol: v * 0.35, delay: 0.06 });
    } else if (name === "bossDown") {
      tone({ type: "square", from: 330, to: 90, dur: 0.28, vol: v * 0.55 });
      tone({ type: "square", from: 220, to: 60, dur: 0.22, vol: v * 0.4, delay: 0.12 });
    } else if (name === "escape") {
      tone({ type: "square", from: 440, to: 880, dur: 0.18, vol: v * 0.4 });
    } else if (name === "break") {
      tone({ type: "square", from: 180, to: 70, dur: 0.12, vol: v * 0.5 });
      tone({ type: "square", from: 90, to: 40, dur: 0.16, vol: v * 0.4, delay: 0.05 });
    } else if (name === "rescue") {
      tone({ type: "sine", from: 523, to: 523, dur: 0.1, vol: v * 0.45 });
      tone({ type: "sine", from: 659, to: 659, dur: 0.1, vol: v * 0.45, delay: 0.08 });
      tone({ type: "sine", from: 784, to: 784, dur: 0.14, vol: v * 0.4, delay: 0.16 });
    } else if (name === "lift") {
      tone({ type: "sine", from: 392, to: 523, dur: 0.16, vol: v * 0.45 });
    } else if (name === "slam") {
      tone({ type: "square", from: 90, to: 40, dur: 0.14, vol: v * 0.7 });
      tone({ type: "sawtooth", from: 140, to: 50, dur: 0.1, vol: v * 0.35, delay: 0.02 });
    } else if (name === "switch") {
      tone({ type: "square", from: 520, to: 780, dur: 0.09, vol: v * 0.5 });
    } else if (name === "buzz") {
      tone({ type: "sawtooth", from: 150, to: 70, dur: 0.14, vol: v * 0.4 });
    } else if (name === "solved") {
      tone({ type: "square", from: 523, to: 523, dur: 0.09, vol: v * 0.45 });
      tone({ type: "square", from: 659, to: 659, dur: 0.09, vol: v * 0.45, delay: 0.08 });
      tone({ type: "square", from: 784, to: 784, dur: 0.1, vol: v * 0.5, delay: 0.16 });
      tone({ type: "square", from: 1046, to: 1046, dur: 0.16, vol: v * 0.45, delay: 0.26 });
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

  function showDamage(scene, x, y, amount, who) {
    const n = Math.round(amount);
    if (n <= 0) {
      return;
    }
    const color = who === "player" ? PLAYER_DAMAGE_COLOR : ENEMY_DAMAGE_COLOR;
    floatText(scene, x, y - 28, String(n), color, 18);
  }

  function clearSpeech() {
    if (!speech) {
      return;
    }
    speech.destroy();
    speech = null;
  }

  function showSpeech(scene, x, y, text, mode) {
    clearSpeech();
    const label = scene.add.text(0, 0, text, {
      fontFamily: FONT,
      fontSize: "15px",
      color: "#1c2230",
      align: "center",
      wordWrap: { width: 220 }
    });
    const w = Math.ceil(label.width + 20);
    const h = Math.ceil(label.height + 14);
    const root = scene.add.container(x, y);
    const g = scene.add.graphics();
    g.fillStyle(0xf7f8fb, 0.97);
    if (mode === "mid") {
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
      label.setOrigin(0.5);
    } else {
      g.fillRoundedRect(-w / 2, -h, w, h, 8);
      g.fillTriangle(-6, 0, 6, 0, 0, 8);
      label.setOrigin(0.5, 1);
      label.setPosition(0, -7);
    }
    root.add(g);
    root.add(label);
    root.setDepth(32);
    root.setData("line", text);
    speech = root;
  }

  function showHenHint(scene, x, y, text) {
    clearSpeech();
    const iconKey = scene.textures.exists("hen-sit")
      ? "hen-sit"
      : (scene.textures.exists("kitten-sit") ? "kitten-sit" : "");
    const label = scene.add.text(0, 0, text, {
      fontFamily: FONT,
      fontSize: "15px",
      color: "#1c2230",
      align: "left",
      wordWrap: { width: 230 }
    });
    const pad = 10;
    const gap = 8;
    const iconW = iconKey === "hen-sit" ? 22 : (iconKey ? 28 : 0);
    const iconH = iconKey === "hen-sit" ? 34 : (iconKey ? 30 : 0);
    const w = Math.ceil(pad + iconW + (iconKey ? gap : 0) + label.width + pad);
    const h = Math.ceil(Math.max(iconH, label.height) + pad * 2);
    const root = scene.add.container(x, y);
    const g = scene.add.graphics();
    g.fillStyle(0xf7f8fb, 0.97);
    g.fillRoundedRect(-w / 2, -h, w, h, 8);
    g.fillTriangle(-6, 0, 6, 0, 0, 8);
    root.add(g);
    const midY = -h / 2;
    if (iconKey) {
      const icon = scene.add.image(-w / 2 + pad + iconW / 2, midY, iconKey);
      icon.setDisplaySize(iconW, iconH);
      icon.setName("hen-hint-icon");
      root.add(icon);
      label.setOrigin(0, 0.5);
      label.setPosition(-w / 2 + pad + iconW + gap, midY);
    } else {
      label.setOrigin(0.5, 0.5);
      label.setPosition(0, midY);
    }
    root.add(label);
    root.setDepth(32);
    root.setData("line", text);
    root.setData("hen", true);
    root.setData("icon", iconKey);
    speech = root;
  }

  function resetPlayState() {
    player = null;
    leftFist = null;
    rightFist = null;
    shadow = null;
    heldGun = null;
    heldRatchet = null;
    chargeMeter = null;
    cursors = null;
    keyA = null;
    keyD = null;
    keyW = null;
    keySpace = null;
    keyF = null;
    keyShift = null;
    keyE = null;
    keyM = null;
    keyN = null;
    keyT = null;
    keyP = null;
    keyEsc = null;
    keyS = null;
    keyEnter = null;
    hintText = null;
    gamePaused = false;
    pauseIcon = null;
    pauseNodes = null;
    pauseIndex = 0;
    coyoteTimer = COYOTE_TIME_MS;
    jumpBufferTimer = 0;
    jumpIsRising = false;
    jumpsUsed = 0;
    jumpRequested = false;
    wasPlanted = true;
    runTime = 0;
    facing = 1;
    punchFacing = 1;
    punchTimer = 0;
    punchCooldown = 0;
    punchRequested = false;
    health = MAX_HEALTH;
    regenDelay = 0;
    regenBank = 0;
    invincibleTimer = 0;
    flashTimer = 0;
    knockbackTimer = 0;
    healthFill = null;
    healthValueText = null;
    rookies = [];
    cabinets = [];
    shots = [];
    pickups = [];
    checkpoints = [];
    dynamicSolids = [];
    spikeStrips = [];
    spikeTouching = false;
    spikeTickMs = 0;
    hangingTouching = false;
    perches = [];
    activePerch = null;
    movers = [];
    squashCooldown = 0;
    puzzleOrder = [];
    crateColors = [];
    puzzleProgress = 0;
    puzzleSolved = false;
    gearSwitches = [];
    clueCrates = [];
    puzzleGate = null;
    hasGun = false;
    hasPlasma = false;
    hasRatchet = false;
    panelMode = "green";
    panelContact = false;
    panelTickMs = 0;
    panelGfx = null;
    panelButton = null;
    powerSwitches = [];
    powerLever = null;
    powerWrongPulls = 0;
    powerRevealed = [];
    laserButton = null;
    arenaHousing = null;
    arenaEmitter = null;
    arenaGlow = null;
    arenaBeam = null;
    ratchetCharging = false;
    ratchetCharge = 0;
    swingRatio = 0;
    activePunchRange = PUNCH_RANGE;
    ammo = 0;
    fireCooldown = 0;
    gunIcon = null;
    ammoText = null;
    secretScore = 0;
    rookiePoints = 0;
    bossPoints = 0;
    rookiesDefeated = 0;
    bossDefeated = false;
    timeLeftMs = TIME_LIMIT_MS;
    runElapsedMs = 0;
    scoreText = null;
    timerText = null;
    finalScore = 0;
    finalElapsedMs = 0;
    naming = false;
    nameEntry = "";
    nameSaved = false;
    nameField = null;
    namePrompt = null;
    resultsBoardNodes = [];
    kitten = null;
    speakerIcon = null;
    musicIcon = null;
    touchIcon = null;
    touchButtons = [];
    touchLeftHeld = false;
    touchRightHeld = false;
    touchJumpHeld = false;
    touchFireHeld = false;
    heldPointers.left = null;
    heldPointers.right = null;
    heldPointers.jump = null;
    heldPointers.punch = null;
    heldPointers.fire = null;
    respawnX = START_X;
    respawnTop = GROUND_TOP;
    activeCp = 0;
    checkpointSafeMs = 0;
    safeCheckpoint = null;
    checkpointTouch = -1;
    boss = null;
    blockster = null;
    lift = null;
    doorBody = null;
    doorVisual = null;
    doorClosed = false;
    stuckLabel = null;
    speech = null;
    bossBar = null;
    ended = false;
    solidsGroup = null;
    musicTrack = "level";
    levelCursor.step = 0;
    bossCursor.step = 0;
    playTapQueue = [];
  }

  function onPlayKeyDown(event) {
    unlockAudio();
    const key = event.key || "";
    if (!naming) {
      if (event.repeat) {
        return;
      }
      if (key === "m" || key === "M") {
        playTapQueue.push("mute");
      } else if (key === "n" || key === "N") {
        playTapQueue.push("music");
      } else if (key === "t" || key === "T") {
        playTapQueue.push("touch");
      } else if (key === "p" || key === "P") {
        if (!ended) {
          playTapQueue.push("pause");
        }
      } else if (key === "Escape") {
        playTapQueue.push(ended ? "back" : "pause");
      } else if (gamePaused && (key === "ArrowUp" || key === "w" || key === "W")) {
        playTapQueue.push("up");
      } else if (gamePaused && (key === "ArrowDown" || key === "s" || key === "S")) {
        playTapQueue.push("down");
      } else if (gamePaused && key === "Enter") {
        playTapQueue.push("enter");
      }
      return;
    }
    if (key === "Backspace") {
      event.preventDefault();
      nameEntry = nameEntry.slice(0, -1);
      refreshNameEntry();
      return;
    }
    if (key === "Enter") {
      event.preventDefault();
      submitName();
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      skipName();
      return;
    }
    if (nameEntry.length >= NAME_MAX_CHARS) {
      return;
    }
    if (/^[a-zA-Z0-9]$/.test(key)) {
      event.preventDefault();
      nameEntry += key.toUpperCase();
      refreshNameEntry();
    }
  }

  function create() {
    const scene = this;
    applyFloor(activeFloor);
    resetPlayState();
    if (activeFloor === 3) {
      beginPowerPuzzle();
    } else if (activeFloor === 2) {
      beginGearPuzzle();
    }
    syncSettingsFromStorage();
    checkLevelSpots();
    if (activeFloor === 3) {
      drawCore(scene);
    } else if (activeFloor === 2) {
      drawFactory(scene);
    } else {
      drawLab(scene);
    }
    scene.physics.world.setBounds(0, -400, WORLD_WIDTH, WORLD_HEIGHT + 900);
    scene.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    const solids = scene.physics.add.staticGroup();
    solidsGroup = solids;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      addSolid(scene, solids, SOLIDS[i]);
    }
    makeGunIcon(scene);
    makeCabinetTextures(scene);
    for (let i = 0; i < CABINETS.length; i += 1) {
      spawnCabinet(scene, CABINETS[i]);
    }
    for (let i = 0; i < CHECKPOINT_SPOTS.length; i += 1) {
      addCheckpoint(scene, CHECKPOINT_SPOTS[i], i);
    }
    activateCheckpoint(checkpoints[0], true);

    const body = scene.make.graphics({ x: 0, y: 0, add: false });
    body.fillStyle(0xf4f6fb, 1);
    body.fillRect(0, 0, PLAYER_SIZE, PLAYER_SIZE);
    body.generateTexture("vertixe", PLAYER_SIZE, PLAYER_SIZE);
    body.destroy();

    player = scene.physics.add.sprite(START_X, START_Y, "vertixe");
    player.setName("player");
    player.setCollideWorldBounds(true);
    player.setMaxVelocity(4000, MAX_FALL_SPEED);
    player.setBounce(0);
    player.setDrag(0, 0);
    player.setDepth(8);
    scene.physics.add.collider(player, solids);
    shadow = scene.add.ellipse(START_X, GROUND_TOP, 26, 8, 0x000000, 0.35);
    shadow.setDepth(4);
    leftFist = scene.add.circle(0, 0, FIST_RADIUS, 0xd5e2f2);
    rightFist = scene.add.circle(0, 0, FIST_RADIUS, 0xd5e2f2);
    leftFist.setStrokeStyle(2, 0x10141e);
    rightFist.setStrokeStyle(2, 0x10141e);
    leftFist.setDepth(7);
    rightFist.setDepth(7);
    heldGun = scene.add.image(0, 0, "gun-icon");
    heldGun.setScale(GUN_HELD_SCALE);
    heldGun.setDepth(9);
    heldGun.setVisible(false);
    makeRatchetTexture(scene);
    heldRatchet = scene.add.image(0, 0, "ratchet");
    heldRatchet.setDepth(10);
    heldRatchet.setVisible(false);
    const meterBack = scene.add.rectangle(0, 0, 48, 8, 0x141820, 0.94);
    meterBack.setStrokeStyle(2, 0xf0c14a, 0.9);
    meterBack.setDepth(14);
    meterBack.setVisible(false);
    meterBack.setName("charge-meter");
    const meterFill = scene.add.rectangle(0, 0, 44, 4, 0xf0c14a, 1);
    meterFill.setOrigin(0, 0.5);
    meterFill.setDepth(15);
    meterFill.setVisible(false);
    chargeMeter = { back: meterBack, fill: meterFill };

    makeRookieTexture(scene);
    makeGearRookieTexture(scene);
    makeJuniorTexture(scene);
    makePowerRookieTexture(scene);
    makePlasmaTexture(scene);
    for (let i = 0; i < ROOKIE_SPOTS.length; i += 1) {
      spawnRookie(scene, solids, ROOKIE_SPOTS[i]);
    }
    addKitten(scene);
    addHangingSpikes(scene);
    addClimbGears(scene);
    if (activeFloor === 2) {
      addSpikes(scene);
      addGearLifts(scene);
      addGearPuzzle(scene);
    }
    if (activeFloor === 3) {
      addSpikes(scene);
      addCorePanels(scene);
      addPowerPuzzle(scene);
    }
    scene.events.on("preupdate", moveGearPlatforms);
    addBlocksterCage(scene);
    addBoss(scene);
    addLift(scene);
    addBossBar(scene);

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
    keyN = scene.input.keyboard.addKey(codes.N);
    keyT = scene.input.keyboard.addKey(codes.T);
    keyP = scene.input.keyboard.addKey(codes.P);
    keyEsc = scene.input.keyboard.addKey(codes.ESC);
    keyS = scene.input.keyboard.addKey(codes.S);
    keyEnter = scene.input.keyboard.addKey(codes.ENTER);
    scene.input.keyboard.addCapture([
      codes.UP, codes.DOWN, codes.LEFT, codes.RIGHT,
      codes.SPACE, codes.W, codes.A, codes.S, codes.D,
      codes.F, codes.E, codes.M, codes.N, codes.T, codes.P, codes.ESC, codes.SHIFT,
      codes.ENTER
    ]);
    scene.input.keyboard.on("keydown", onPlayKeyDown);
    scene.cameras.main.startFollow(player, true, 0.12, 0.12);
    addSigns(scene);
    addHealthBar(scene);
    addAmmoHud(scene);
    addScoreHud(scene);
    addCornerButtons(scene);
    addTouchControls(scene);
    placeFists(0, true);
    scene.events.on("shutdown", stopMusicLoop);
  }

  function onGround() {
    return feetPlanted();
  }

  // A moving deck he is actually standing on. Rising through it does not count.
  function moverUnderFeet() {
    if (!player || !player.body || !movers.length) {
      return null;
    }
    if (player.body.velocity.y < -30) {
      return null;
    }
    const feet = player.body.bottom;
    for (let i = 0; i < movers.length; i += 1) {
      const mover = movers[i];
      const top = mover.top;
      const left = mover.x - mover.w / 2;
      const right = mover.x + mover.w / 2;
      if (player.x < left + 10 || player.x > right - 4) {
        continue;
      }
      if (feet < top - 24 || feet > top + 36) {
        continue;
      }
      if (player.y > top - 2) {
        continue;
      }
      return mover;
    }
    return null;
  }

  // True when his feet rest on a real top edge, not the side of a wall.
  function staticSurfaceUnderFeet() {
    if (!player || !player.body) {
      return false;
    }
    const body = player.body;
    const feet = body.bottom;
    const left = body.left + 8;
    const right = body.right - 8;
    if (right <= left) {
      return false;
    }
    const lists = [SOLIDS, dynamicSolids];
    for (let n = 0; n < lists.length; n += 1) {
      const list = lists[n];
      for (let i = 0; i < list.length; i += 1) {
        const solid = list[i];
        if (feet < solid.y - 8 || feet > solid.y + 12) {
          continue;
        }
        if (player.y > solid.y - 2) {
          continue;
        }
        if (right > solid.x && left < solid.x + solid.w) {
          return true;
        }
      }
    }
    return false;
  }

  function feetPlanted() {
    if (!player || !player.body) {
      return false;
    }
    if (player.body.velocity.y < -30) {
      return false;
    }
    const mover = moverUnderFeet();
    const physicsDown = player.body.blocked.down || player.body.touching.down;
    if (!physicsDown && !mover) {
      return false;
    }
    if (mover) {
      return true;
    }
    return staticSurfaceUnderFeet();
  }

  function hasFooting(x, feet) {
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (solid.arena) {
        continue;
      }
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
      if (solid.arena) {
        continue;
      }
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
    const lists = [SOLIDS, dynamicSolids];
    for (let n = 0; n < lists.length; n += 1) {
      const list = lists[n];
      for (let i = 0; i < list.length; i += 1) {
        const solid = list[i];
        if (solid.arena || solid.oneWay) {
          continue;
        }
        if (x < solid.x || x > solid.x + solid.w) {
          continue;
        }
        if (solid.y < feet - 8 && y > solid.y && y < solid.y + solid.h) {
          return true;
        }
      }
    }
    return false;
  }

  function blockingSolids() {
    const list = [];
    for (let i = 0; i < SOLIDS.length; i += 1) {
      if (!SOLIDS[i].oneWay) {
        list.push(SOLIDS[i]);
      }
    }
    for (let i = 0; i < dynamicSolids.length; i += 1) {
      list.push(dynamicSolids[i]);
    }
    return list;
  }

  function overlapsSolid(cx, cy, halfW, halfH, solid) {
    return cx + halfW > solid.x && cx - halfW < solid.x + solid.w &&
      cy + halfH > solid.y && cy - halfH < solid.y + solid.h;
  }

  function pointInBlocking(x, y) {
    const solids = blockingSolids();
    for (let i = 0; i < solids.length; i += 1) {
      const solid = solids[i];
      if (x > solid.x && x < solid.x + solid.w && y > solid.y && y < solid.y + solid.h) {
        return true;
      }
    }
    return false;
  }

  function segmentHitsBlocking(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.ceil(dist / 10));
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      if (pointInBlocking(x, y)) {
        return true;
      }
    }
    return false;
  }

  function slideX(cx, cy, targetX, halfW, halfH) {
    if (Math.abs(targetX - cx) < 0.5) {
      return cx;
    }
    const dir = targetX > cx ? 1 : -1;
    const dist = Math.abs(targetX - cx);
    const step = 4;
    let x = cx;
    // Inset the top and the feet so standing on a floor is not "inside" it.
    // Ten pixels keeps a resting overlap off the torso, and a real wall still hits.
    const torsoH = Math.max(4, halfH - 10);
    const solids = blockingSolids();
    for (let t = step; t <= dist + step; t += step) {
      const nx = cx + dir * Math.min(t, dist);
      if (nx - halfW < 2) {
        return halfW + 2;
      }
      if (nx + halfW > WORLD_WIDTH - 2) {
        return WORLD_WIDTH - halfW - 2;
      }
      let hit = false;
      for (let i = 0; i < solids.length; i += 1) {
        if (overlapsSolid(nx, cy, halfW, torsoH, solids[i])) {
          hit = true;
          break;
        }
      }
      if (hit) {
        return x;
      }
      x = nx;
    }
    return x;
  }

  function setPlayerX(x) {
    player.x = x;
    if (player.body) {
      player.body.position.x = x - PLAYER_SIZE / 2;
    }
  }

  function setPlayerY(y) {
    player.y = y;
    if (player.body) {
      player.body.position.y = y - PLAYER_SIZE / 2;
    }
  }

  function ejectPlayerFromSolids() {
    if (!player || !player.body) {
      return;
    }
    const half = PLAYER_SIZE / 2;
    const solids = blockingSolids();
    for (let pass = 0; pass < 4; pass += 1) {
      let solid = null;
      let axis = "";
      let pen = 0;
      for (let i = 0; i < solids.length; i += 1) {
        const candidate = solids[i];
        if (!overlapsSolid(player.x, player.y, half - 0.5, half - 0.5, candidate)) {
          continue;
        }
        const leftPen = player.x + half - candidate.x;
        const rightPen = candidate.x + candidate.w - (player.x - half);
        const topPen = player.y + half - candidate.y;
        const botPen = candidate.y + candidate.h - (player.y - half);
        let nextAxis = "left";
        let nextPen = leftPen;
        if (rightPen < nextPen) {
          nextAxis = "right";
          nextPen = rightPen;
        }
        if (topPen < nextPen) {
          nextAxis = "top";
          nextPen = topPen;
        }
        if (botPen < nextPen) {
          nextAxis = "bottom";
          nextPen = botPen;
        }
        if (candidate.arenaWall === "left" || candidate.door) {
          nextAxis = "right";
          nextPen = rightPen;
        } else if (candidate.arenaWall === "right") {
          nextAxis = "left";
          nextPen = leftPen;
        } else if (knockbackTimer > 0 && (nextAxis === "left" || nextAxis === "right")) {
          const vx = player.body.velocity.x;
          if (vx > 30) {
            nextAxis = "left";
          } else if (vx < -30) {
            nextAxis = "right";
          }
        }
        if (nextPen < 4) {
          continue;
        }
        solid = candidate;
        axis = nextAxis;
        pen = nextPen;
        break;
      }
      if (!solid) {
        return;
      }
      if (axis === "left") {
        setPlayerX(solid.x - half - 0.5);
      } else if (axis === "right") {
        setPlayerX(solid.x + solid.w + half + 0.5);
      } else if (axis === "top") {
        setPlayerY(solid.y - half - 0.5);
      } else {
        setPlayerY(solid.y + solid.h + half + 0.5);
      }
      if (player.body && (axis === "left" || axis === "right")) {
        const vx = player.body.velocity.x;
        if ((axis === "left" && vx > 0) || (axis === "right" && vx < 0)) {
          player.setVelocityX(0);
        }
      }
      if (pen < 0) {
        return;
      }
    }
  }

  function capPlayerKnockback(delta) {
    if (knockbackTimer <= 0 || !player || !player.body) {
      return;
    }
    const dt = Math.max(delta, 16) / 1000;
    const vx = player.body.velocity.x;
    const maxV = KNOCKBACK_MAX_STEP / dt;
    let use = vx;
    if (Math.abs(use) > maxV) {
      use = Math.sign(use || 1) * maxV;
    }
    const dest = player.x + use * dt;
    const safe = slideX(player.x, player.y, dest, PLAYER_SIZE / 2 - 1, PLAYER_SIZE / 2 - 1);
    const allowed = (safe - player.x) / dt;
    if (Math.abs(allowed) + 8 < Math.abs(use)) {
      player.setVelocityX(allowed);
    } else if (use !== vx) {
      player.setVelocityX(use);
    }
  }

  function keepPlayerInArena() {
    if (!boss || !boss.started || boss.beaten || !doorClosed || !player || !player.body) {
      return;
    }
    const half = PLAYER_SIZE / 2;
    const minX = ARENA_LEFT + half;
    const maxX = ARENA_RIGHT - half;
    if (player.x < minX) {
      setPlayerX(minX);
      if (player.body.velocity.x < 0) {
        player.setVelocityX(0);
      }
    } else if (player.x > maxX) {
      setPlayerX(maxX);
      if (player.body.velocity.x > 0) {
        player.setVelocityX(0);
      }
    }
  }

  function recoverPlayerWalls(delta, capKnock) {
    ejectPlayerFromSolids();
    keepPlayerInArena();
    if (capKnock) {
      capPlayerKnockback(delta);
    }
  }

  function tryHopOverhead(rookie, sprite) {
    if (rookie.hopLock > 0 || rookie.air) {
      return false;
    }
    if (!player || !player.body || !sprite.body) {
      return false;
    }
    if (sprite.body.bottom - player.body.bottom <= ROOKIE_REACH_SLACK) {
      return false;
    }
    if (!losToPlayer(sprite)) {
      return false;
    }
    const climb = findClimbPlatform(sprite);
    if (!climb || !climb.above) {
      return false;
    }
    const head = sprite.y - ROOKIE_SIZE / 2;
    if (!columnClear(sprite.x, head, climb.solid.y + 4, climb.solid)) {
      return false;
    }
    startRookieJump(rookie, sprite, climb);
    return true;
  }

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

  function footingSolid(x, feet) {
    let best = null;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (solid.arena) {
        continue;
      }
      if (x <= solid.x + 1 || x >= solid.x + solid.w - 1) {
        continue;
      }
      if (solid.y < feet - 18 || solid.y > feet + 14) {
        continue;
      }
      if (!best || solid.y < best.y) {
        best = solid;
      }
    }
    return best;
  }

  function rayPointBlocked(x, y, ignoreA, ignoreB) {
    const lists = [SOLIDS, dynamicSolids];
    for (let n = 0; n < lists.length; n += 1) {
      const list = lists[n];
      for (let i = 0; i < list.length; i += 1) {
        const solid = list[i];
        if (solid === ignoreA || solid === ignoreB || solid.arena) {
          continue;
        }
        if (x > solid.x + 2 && x < solid.x + solid.w - 2 &&
            y > solid.y + 2 && y < solid.y + solid.h - 2) {
          return true;
        }
      }
    }
    return false;
  }

  function losToPlayer(sprite) {
    if (!player || !player.body || !sprite.body) {
      return false;
    }
    const x0 = sprite.x;
    const y0 = sprite.y;
    const x1 = player.x;
    const y1 = player.y;
    const ignoreA = footingSolid(sprite.x, sprite.body.bottom);
    const ignoreB = footingSolid(player.x, player.body.bottom);
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.ceil(dist / 14));
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      if (rayPointBlocked(x, y, ignoreA, ignoreB)) {
        return false;
      }
    }
    return true;
  }

  function findClimbPlatform(sprite) {
    const feet = sprite.body.bottom;
    const dir = player.x >= sprite.x ? 1 : -1;
    let best = null;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (solid.arena) {
        continue;
      }
      const rise = feet - solid.y;
      if (rise <= ROOKIE_REACH_SLACK || rise > ROOKIE_MAX_CLIMB) {
        continue;
      }
      const above = sprite.x > solid.x + 4 && sprite.x < solid.x + solid.w - 4;
      let edgeDist = 0;
      if (sprite.x < solid.x) {
        edgeDist = solid.x - sprite.x;
      } else if (sprite.x > solid.x + solid.w) {
        edgeDist = sprite.x - (solid.x + solid.w);
      }
      if (!above && edgeDist > ROOKIE_JUMP_REACH) {
        continue;
      }
      const center = solid.x + solid.w / 2;
      const ahead = (center - sprite.x) * dir;
      if (!above && ahead < -8) {
        continue;
      }
      if (!best || rise < best.rise) {
        best = { solid: solid, rise: rise, above: above, edgeDist: edgeDist };
      }
    }
    return best;
  }

  function columnClear(x, yTop, yBot, ignore) {
    const top = Math.min(yTop, yBot);
    const bot = Math.max(yTop, yBot);
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (solid === ignore || solid.arena || solid.oneWay) {
        continue;
      }
      if (x <= solid.x + 2 || x >= solid.x + solid.w - 2) {
        continue;
      }
      if (solid.y < bot - 2 && solid.y + solid.h > top + 2) {
        return false;
      }
    }
    return true;
  }

  function findDropPlatform(sprite) {
    const feet = sprite.body.bottom;
    const dir = sprite.x <= player.x ? 1 : -1;
    const probe = sprite.x + dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK + 16);
    let best = null;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (solid.arena) {
        continue;
      }
      if (probe < solid.x + 4 || probe > solid.x + solid.w - 4) {
        continue;
      }
      const drop = solid.y - feet;
      if (drop <= ROOKIE_REACH_SLACK || drop > ROOKIE_MAX_DROP) {
        continue;
      }
      if (!best || drop < best.drop) {
        best = { solid: solid, drop: drop };
      }
    }
    return best;
  }

  function startRookieJump(rookie, sprite, climb) {
    const center = climb.solid.x + climb.solid.w / 2;
    rookie.dir = center >= sprite.x ? 1 : -1;
    rookie.air = "jump";
    rookie.airDir = rookie.dir;
    rookie.leftGround = false;
    rookie.takeoffFeet = sprite.body.bottom;
    sprite.setVelocityY(ROOKIE_JUMP_VELOCITY);
    sprite.setVelocityX(rookie.airDir * BASE_RUN_SPEED * ROOKIE_SPEED);
  }

  function tryVertical(rookie, sprite, ledge) {
    if (rookie.hopLock > 0 || rookie.air) {
      return false;
    }
    if (!player || !player.body || !sprite.body) {
      return false;
    }
    if (!losToPlayer(sprite)) {
      return false;
    }
    const feet = sprite.body.bottom;
    const pFeet = player.body.bottom;
    if (feet - pFeet > ROOKIE_REACH_SLACK) {
      const climb = findClimbPlatform(sprite);
      if (!climb) {
        return false;
      }
      const head = sprite.y - ROOKIE_SIZE / 2;
      if (!columnClear(sprite.x, head, climb.solid.y + 4, climb.solid)) {
        return false;
      }
      if (!(climb.above || climb.edgeDist <= ROOKIE_JUMP_REACH)) {
        return false;
      }
      startRookieJump(rookie, sprite, climb);
      return true;
    }
    if (ledge && pFeet - feet > ROOKIE_REACH_SLACK) {
      const drop = findDropPlatform(sprite);
      if (!drop) {
        return false;
      }
      rookie.air = "drop";
      rookie.airDir = rookie.dir;
      rookie.leftGround = false;
      rookie.takeoffFeet = sprite.body.bottom;
      sprite.setVelocityX(rookie.airDir * BASE_RUN_SPEED * ROOKIE_SPEED);
      return true;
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

  // Ground spike rows are walls. Look past the feet so a patrol turns
  // before the body walks onto the points. Hanging climb spikes are up
  // in the air, and these enemies stay on the floor.
  function spikeAhead(sprite, dir) {
    if (!sprite || !sprite.body || !spikeStrips.length) {
      return false;
    }
    const feet = sprite.body.bottom;
    if (Math.abs(feet - GROUND_TOP) > 36) {
      return false;
    }
    const lead = sprite.x + dir * (ROOKIE_SIZE / 2 + 2);
    const look = sprite.x + dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK + 8);
    const from = Math.min(lead, look);
    const to = Math.max(lead, look);
    for (let i = 0; i < spikeStrips.length; i += 1) {
      const spike = spikeStrips[i];
      if (to > spike.x && from < spike.x + spike.w) {
        return true;
      }
    }
    return false;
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
    const overlapsX = farEdge > near && nearEdge < activePunchRange;
    const overlapsY = Math.abs(cy - player.y) < PUNCH_HIT_HALF_HEIGHT + halfH;
    return overlapsX && overlapsY;
  }

  function rollFactoryHeal() {
    const pct = Phaser.Math.Between(F2_HEAL_MIN_PCT, F2_HEAL_MAX_PCT);
    return Math.max(1, Math.round(MAX_HEALTH * pct / 100));
  }

  function ratchetDamageFor(ratio) {
    const t = Math.max(0, Math.min(1, ratio));
    if (t >= 1) {
      return RATCHET_FULL_DAMAGE;
    }
    return Math.round(RATCHET_MIN_DAMAGE + (RATCHET_FULL_DAMAGE - RATCHET_MIN_DAMAGE) * t);
  }

  function ratchetKnockFor(ratio) {
    const t = Math.max(0, Math.min(1, ratio));
    return RATCHET_MIN_KNOCKBACK + (RATCHET_FULL_KNOCKBACK - RATCHET_MIN_KNOCKBACK) * t;
  }

  function grantPlasma() {
    hasPlasma = true;
    hasGun = false;
    if (gunIcon) {
      gunIcon.setTexture("plasma-icon");
    }
    showAmmoHud();
    applyTouchVisibility();
    playSound("pickup");
  }

  function grantRatchet() {
    hasRatchet = true;
    if (chargeMeter) {
      chargeMeter.back.setVisible(true);
      chargeMeter.fill.setVisible(true);
    }
    playSound("pickup");
  }

  function startPunch() {
    activePunchRange = PUNCH_RANGE;
    swingRatio = 0;
    punchTimer = PUNCH_MS;
    punchCooldown = PUNCH_COOLDOWN_MS;
    punchFacing = facing;
    let punched = false;
    for (let i = 0; i < rookies.length; i += 1) {
      const rookie = rookies[i];
      if (rookie.state !== "live") {
        continue;
      }
      if (punchOverlapsBox(rookie.sprite.x, rookie.sprite.y, ROOKIE_SIZE / 2, ROOKIE_SIZE / 2)) {
        hitRookie(rookie, "punch");
        punched = true;
      }
    }
    if (boss && punchOverlapsBox(boss.x, boss.y, (boss.w || BOSS_W) / 2, (boss.h || BOSS_H) / 2)) {
      if (damageBoss("punch")) {
        punched = true;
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
    if (punchSwitches()) {
      punched = true;
    }
    if (punchCoreGadgets()) {
      punched = true;
    }
    if (!punched) {
      playSound("punch");
    }
  }

  function startRatchetSwing(ratio) {
    const t = Math.max(0, Math.min(1, ratio));
    swingRatio = t;
    activePunchRange = PUNCH_RANGE + RATCHET_BONUS_RANGE * t;
    punchTimer = PUNCH_MS + 40;
    punchCooldown = RATCHET_COOLDOWN_MS;
    punchFacing = facing;
    const damage = ratchetDamageFor(t);
    const knock = ratchetKnockFor(t);
    let punched = false;
    for (let i = 0; i < rookies.length; i += 1) {
      const rookie = rookies[i];
      if (rookie.state !== "live") {
        continue;
      }
      if (punchOverlapsBox(rookie.sprite.x, rookie.sprite.y, ROOKIE_SIZE / 2, ROOKIE_SIZE / 2)) {
        hitRookie(rookie, "punch", damage, knock);
        punched = true;
      }
    }
    if (boss && punchOverlapsBox(boss.x, boss.y, (boss.w || BOSS_W) / 2, (boss.h || BOSS_H) / 2)) {
      if (damageBoss("punch")) {
        punched = true;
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
    if (punchSwitches()) {
      punched = true;
    }
    if (punchCoreGadgets()) {
      punched = true;
    }
    if (!punched) {
      playSound("punch");
    }
  }

  function updateRatchet(punchDown, delta) {
    if (punchTimer > 0) {
      return;
    }
    if (punchDown && punchCooldown <= 0) {
      if (!ratchetCharging) {
        ratchetCharging = true;
        ratchetCharge = 0;
      }
      ratchetCharge = Math.min(RATCHET_FULL_MS, ratchetCharge + delta);
      return;
    }
    if (ratchetCharging) {
      const ratio = RATCHET_FULL_MS <= 0 ? 1 : ratchetCharge / RATCHET_FULL_MS;
      ratchetCharging = false;
      ratchetCharge = 0;
      startRatchetSwing(ratio);
    }
  }

  function popGunFromCabinet(scene, cab) {
    const pop = scene.add.image(cab.x, cab.y - 24, "gun-icon");
    pop.setScale(GUN_POP_SCALE);
    pop.setDepth(12);
    scene.tweens.add({
      targets: pop,
      y: cab.y - CABINET_H - 36,
      alpha: 0,
      duration: 680,
      onComplete: function () {
        pop.destroy();
      }
    });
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
      const roll = activeFloor === 1 ? Phaser.Math.Between(HEAL_CABINET_MIN, HEAL_CABINET_MAX) : rollFactoryHeal();
      const gained = heal(roll);
      floatText(scene, x, y, gained > 0 ? "+" + shown(gained) + " HP" : "HP full", "#b6f3c8");
    } else if (kind === "gun") {
      if (hasPlasma) {
        floatText(scene, x, y, "Plasma Gun stays", "#ffe14a");
      } else {
        popGunFromCabinet(scene, cab);
        const gained = grantGun(GUN_STARTING_AMMO);
        floatText(scene, x, y, "Black Cube Gun", "#8be9ff");
        if (gained > 0) {
          floatText(scene, x, y - 22, "+" + shown(gained) + " ammo", "#f4f6fb");
        }
      }
    } else if (kind === "ratchet") {
      grantRatchet();
      floatText(scene, x, y, "Gear Ratchet", "#f0c14a");
    } else if (kind === "plasma") {
      grantPlasma();
      floatText(scene, x, y, "Plasma Gun", "#ffe14a");
    } else {
      const gained = addAmmo(chapterPickupShots(cab.getData("ammo") || 0));
      if (gained > 0) {
        floatText(scene, x, y, "+" + shown(gained) + " ammo", "#f4f6fb");
      }
    }
  }

  function hitRookie(rookie, kind, amountOverride, knockOverride) {
    const amount = amountOverride == null ? (kind === "shot" ? SHOT_DAMAGE : PUNCH_DAMAGE) : amountOverride;
    const before = rookie.hp;
    const dealt = Math.min(before, amount);
    rookie.hp = Math.max(0, before - dealt);
    rookie.flash = ROOKIE_FLASH_MS;
    showDamage(rookie.sprite.scene, rookie.sprite.x, rookie.sprite.y - ROOKIE_SIZE / 2, dealt, "enemy");
    if (rookie.hp <= 0) {
      beginDefeat(rookie);
      playSound("defeat");
      return;
    }
    if (kind === "punch") {
      playSound("punch");
    }
    const away = rookie.sprite.x >= player.x ? 1 : -1;
    const kb = knockOverride == null ? ROOKIE_HIT_KNOCKBACK : knockOverride;
    rookie.knockSpeed = kb;
    rookie.hitPush = ROOKIE_HIT_PUSH_MS;
    rookie.pushDir = away;
    rookie.attack = "";
    rookie.chargeMs = 0;
    rookie.sprite.setVelocityX(away * kb);
  }

  function beginDefeat(rookie) {
    if (rookie.state !== "live") {
      return;
    }
    rookie.defeated = true;
    rookie.state = "down";
    rookie.defeatTime = 0;
    const gained = rookie.points || ROOKIE_SCORE;
    rookiePoints += gained;
    rookiesDefeated += 1;
    updateScoreHud();
    floatText(
      rookie.sprite.scene,
      rookie.sprite.x,
      rookie.sprite.y - ROOKIE_SIZE,
      "+" + shown(gained),
      ENEMY_DAMAGE_COLOR,
      16
    );
    rookie.hitPush = 0;
    rookie.feetY = rookie.sprite.body ? rookie.sprite.body.bottom : rookie.sprite.y + ROOKIE_SIZE / 2;
    rookie.sprite.setVelocity(0, 0);
    if (rookie.sprite.body) {
      rookie.sprite.body.enable = false;
    }
    syncRookieData(rookie);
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

  function hideRookie(rookie) {
    rookie.state = "wait";
    rookie.wait = ROOKIE_RESPAWN_MS;
    rookie.sprite.setVisible(false);
    rookie.left.setVisible(false);
    rookie.right.setVisible(false);
    rookie.shadow.setVisible(false);
    if (rookie.meterBack) {
      rookie.meterBack.setVisible(false);
      rookie.meterFill.setVisible(false);
    }
    if (rookie.sprite.body) {
      rookie.sprite.body.enable = false;
    }
    syncRookieData(rookie);
  }

  function reviveRookie(rookie) {
    rookie.hp = ROOKIE_MAX_HP;
    rookie.defeated = false;
    rookie.state = "live";
    rookie.flash = 0;
    rookie.hitPush = 0;
    rookie.stuckMs = 0;
    rookie.gaveUp = false;
    rookie.gaveUpFeet = 0;
    rookie.stun = 0;
    rookie.air = null;
    rookie.airDir = 1;
    rookie.leftGround = false;
    rookie.hopLock = 0;
    rookie.takeoffFeet = 0;
    rookie.mode = "patrol";
    rookie.dir = 1;
    rookie.defeatTime = 0;
    rookie.attack = "";
    rookie.chargeMs = 0;
    rookie.chargeRatio = 0;
    rookie.swingMs = 0;
    rookie.coolMs = 0;
    rookie.dashPause = 0;
    rookie.didHit = false;
    rookie.knockSpeed = ROOKIE_HIT_KNOCKBACK;
    rookie.safeHold = false;
    const sprite = rookie.sprite;
    sprite.setPosition(rookie.spawnX, rookie.spawnY);
    sprite.setVisible(true);
    sprite.setAlpha(1);
    sprite.setScale(1);
    sprite.clearTint();
    if (sprite.body) {
      sprite.body.enable = true;
      sprite.body.reset(rookie.spawnX, rookie.spawnY);
    }
    sprite.setVelocity(0, 0);
    rookie.left.setVisible(true);
    rookie.right.setVisible(true);
    rookie.left.setAlpha(1);
    rookie.right.setAlpha(1);
    rookie.left.setScale(1);
    rookie.right.setScale(1);
    rookie.left.setFillStyle(0xd5dbe6, 1);
    rookie.right.setFillStyle(0xd5dbe6, 1);
    rookie.shadow.setVisible(true);
    rookie.shadow.setAlpha(0.35);
    rookie.shadow.setScale(1);
    syncRookieData(rookie);
  }

  function playerNearSpawn(rookie) {
    const dx = player.x - rookie.spawnX;
    const dy = player.y - rookie.spawnY;
    return dx * dx + dy * dy < ROOKIE_RESPAWN_CLEARANCE * ROOKIE_RESPAWN_CLEARANCE;
  }

  function spawnPickup(scene, x, feetY, amount) {
    const shots = chapterPickupShots(amount);
    if (shots <= 0) {
      return;
    }
    const y = feetY - AMMO_PICKUP_SIZE / 2 - 2;
    const sprite = scene.add.rectangle(x, y, AMMO_PICKUP_SIZE, AMMO_PICKUP_SIZE, 0x141820);
    sprite.setStrokeStyle(2, 0x8be9ff);
    sprite.setDepth(7);
    sprite.setName("ammo-pickup");
    pickups.push({ sprite: sprite, amount: shots, baseY: y });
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
          floatText(pickup.sprite.scene, pickup.sprite.x, pickup.sprite.y - 16, "+" + shown(gained) + " ammo", "#f4f6fb");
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
    if (ended || fireCooldown > 0) {
      return;
    }
    const dir = facing < 0 ? -1 : 1;
    if (hasPlasma) {
      fireCooldown = PLASMA_COOLDOWN_MS;
      const x = player.x + dir * (PLAYER_SIZE / 2 + PLASMA_W);
      const bolt = scene.add.rectangle(x, player.y, PLASMA_W, PLASMA_H, 0xffe14a);
      bolt.setStrokeStyle(1, 0xfff6c2);
      bolt.setDepth(9);
      bolt.setName("plasma-shot");
      shots.push({
        sprite: bolt,
        vx: dir * PLASMA_SPEED,
        life: PLASMA_LIFE_MS,
        damage: PLASMA_DAMAGE,
        plasma: true
      });
      playSound("shot");
      return;
    }
    if (!hasGun || ammo <= 0) {
      return;
    }
    fireCooldown = FIRE_COOLDOWN_MS;
    ammo -= 1;
    updateAmmoHud();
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
    const lists = [SOLIDS, dynamicSolids];
    for (let n = 0; n < lists.length; n += 1) {
      const list = lists[n];
      for (let i = 0; i < list.length; i += 1) {
        const solid = list[i];
        if (x + half > solid.x && x - half < solid.x + solid.w &&
            y + half > solid.y && y - half < solid.y + solid.h) {
          return true;
        }
      }
    }
    return false;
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
      if (!remove && shot.foe) {
        const half = WHITE_CUBE_SIZE / 2;
        if (player && player.body &&
            Math.abs(x - player.x) < PLAYER_SIZE / 2 + half &&
            Math.abs(y - player.y) < PLAYER_SIZE / 2 + half) {
          hurt(x, shot.damage, false, { speed: shot.knock, lift: shot.lift });
          remove = true;
        }
      }
      if (!remove && !shot.foe) {
        for (let r = 0; r < rookies.length; r += 1) {
          if (rookies[r].state !== "live") {
            continue;
          }
          const sprite = rookies[r].sprite;
          const half = shot.plasma ? PLASMA_W / 2 : CUBE_SIZE / 2;
          if (Math.abs(x - sprite.x) < ROOKIE_SIZE / 2 + half &&
              Math.abs(y - sprite.y) < ROOKIE_SIZE / 2 + half) {
            if (shot.damage) {
              hitRookie(rookies[r], "shot", shot.damage);
            } else {
              hitRookie(rookies[r], "shot");
            }
            remove = true;
            break;
          }
        }
      }
      if (!remove && !shot.foe && boss) {
        const half = CUBE_SIZE / 2;
        const hit = Math.abs(x - boss.x) < (boss.w || BOSS_W) / 2 + half &&
          Math.abs(y - boss.y) < (boss.h || BOSS_H) / 2 + half;
        if (hit && damageBoss("shot")) {
          remove = true;
        }
      }
      if (!remove && shotHitsSwitch(x, y)) {
        remove = true;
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
    kitten.state = "found";
    kitten.timer = 0;
    kitten.sprite.y = kitten.baseY;
    const lines = activeFloor === 3 ? CORE_CAT_LINES : activeFloor === 2 ? FACTORY_CAT_LINES : KITTEN_LINES;
    const line = lines[Math.floor(Math.random() * lines.length)];
    kitten.line = line;
    showKittenBubble(scene, line);
    secretScore += KITTEN_BONUS;
    updateScoreHud();
    floatText(scene, kitten.sprite.x + 52, kitten.sprite.y - 24, "+" + shown(KITTEN_BONUS), "#ffe08a", 14);
    playSound("kitten");
    beginPerchShake();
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
    if (kitten.state === "found") {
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
    if (rookie.meterBack) {
      rookie.meterBack.destroy();
      rookie.meterFill.destroy();
      rookie.meterBack = null;
      rookie.meterFill = null;
    }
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

  function panelAhead(sprite, dir) {
    if (!sprite || !sprite.body || activeFloor !== 3 || !f3Built) {
      return false;
    }
    const feet = sprite.body.bottom;
    const lead = sprite.x + dir * (ROOKIE_SIZE / 2 + 2);
    const look = sprite.x + dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK + 10);
    const from = Math.min(lead, look);
    const to = Math.max(lead, look);
    const rows = f3Built.panels;
    for (let i = 0; i < rows.length; i += 1) {
      const panel = rows[i];
      if (Math.abs(feet - panel.top) > 36) {
        continue;
      }
      if (to > panel.x && from < panel.x + panel.w) {
        return true;
      }
    }
    return false;
  }

  function powerEdge(sprite, dir) {
    const probeX = sprite.x + dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
    return !hasFooting(probeX, sprite.body.bottom) || blockedAhead(sprite, dir) ||
      spikeAhead(sprite, dir) || panelAhead(sprite, dir);
  }

  function powerSeesPlayer(sprite) {
    if (!player || !player.body || !sprite.body) {
      return false;
    }
    const dist = Math.abs(player.x - sprite.x);
    if (dist > POWER_SIGHT) {
      return false;
    }
    if (Math.abs(player.body.bottom - sprite.body.bottom) > 56) {
      return false;
    }
    return losToPlayer(sprite);
  }

  function fireWhiteCube(rookie) {
    const scene = rookie.sprite.scene;
    const dir = player && player.x < rookie.sprite.x ? -1 : 1;
    rookie.dir = dir;
    const x = rookie.sprite.x + dir * (ROOKIE_SIZE / 2 + WHITE_CUBE_SIZE);
    const cube = scene.add.rectangle(x, rookie.sprite.y, WHITE_CUBE_SIZE, WHITE_CUBE_SIZE, 0xf7f8fb);
    cube.setStrokeStyle(2, 0x8be9ff);
    cube.setDepth(9);
    cube.setName("white-cube");
    shots.push({
      sprite: cube,
      vx: dir * WHITE_CUBE_SPEED,
      life: 1100,
      foe: true,
      damage: WHITE_CUBE_DAMAGE,
      knock: WHITE_CUBE_KNOCK,
      lift: WHITE_CUBE_LIFT
    });
    rookie.shotWait = POWER_SHOT_MIN_MS + Math.random() * (POWER_SHOT_MAX_MS - POWER_SHOT_MIN_MS);
    playSound("shot");
  }

  function steerPowerRookie(rookie, delta) {
    const sprite = rookie.sprite;
    if (rookie.shotWait > 0) {
      rookie.shotWait -= delta;
    }
    const speed = BASE_RUN_SPEED * ROOKIE_PATROL_SPEED;
    if (!powerSeesPlayer(sprite)) {
      rookie.mode = "patrol";
      if (powerEdge(sprite, rookie.dir) && rookie.turnLock <= 0) {
        rookie.dir *= -1;
        rookie.turnLock = 200;
      }
      sprite.setVelocityX(rookie.dir * speed);
      return;
    }
    const dx = player.x - sprite.x;
    const dist = Math.abs(dx);
    const face = dx >= 0 ? 1 : -1;
    rookie.mode = "aim";
    if (dist < POWER_SAFE) {
      const away = -face;
      if (powerEdge(sprite, away)) {
        rookie.dir = face;
        sprite.setVelocityX(0);
        rookie.mode = "aim";
        if (rookie.shotWait <= 0) {
          fireWhiteCube(rookie);
        }
      } else {
        rookie.dir = away;
        rookie.mode = "retreat";
        sprite.setVelocityX(away * speed);
      }
      return;
    }
    rookie.dir = face;
    sprite.setVelocityX(0);
    if (rookie.shotWait <= 0) {
      fireWhiteCube(rookie);
    }
  }

  function updateRookie(rookie, delta) {
    const sprite = rookie.sprite;
    if (sprite.y > GROUND_TOP + 90) {
      beginDefeat(rookie);
      return;
    }
    if (holdRookieForSafety(rookie)) {
      parkHeldRookie(rookie);
      return;
    }
    const grounded = rookieGrounded(sprite);
    if (rookie.turnLock > 0) {
      rookie.turnLock -= delta;
    }
    if (rookie.flash > 0) {
      rookie.flash = Math.max(0, rookie.flash - delta);
    }
    const margin = rookie.mode === "chase" ? ROOKIE_CHASE_MARGIN : 0;
    const sees = rookieInView(sprite, margin);
    const levelChanged = ROOKIES_CHANGE_LEVELS && rookie.gaveUp && player && player.body &&
      Math.abs(player.body.bottom - rookie.gaveUpFeet) > ROOKIE_REACH_SLACK + 8;
    if (!sees) {
      rookie.gaveUp = false;
      rookie.stuckMs = 0;
      rookie.mode = "patrol";
    } else if (rookie.gaveUp && !canReachPlayer(sprite) && !levelChanged) {
      rookie.mode = "patrol";
    } else {
      rookie.gaveUp = false;
      rookie.mode = "chase";
    }
    if (rookie.hopLock > 0) {
      rookie.hopLock = Math.max(0, rookie.hopLock - delta);
    }
    const speed = rookieMoveSpeed(rookie);
    if (rookie.mode === "chase" && rookie.hitPush <= 0 && rookie.stun <= 0 && rookie.air !== "jump") {
      const dx = player.x - sprite.x;
      if (Math.abs(dx) > 4) {
        rookie.dir = dx > 0 ? 1 : -1;
      }
    }
    let gearHeld = false;
    if (rookie.kind === "gear") {
      gearHeld = holdGearAttack(rookie, delta, grounded);
    }
    if (rookie.kind === "gear" && rookie.attack === "swing") {
      const dir = rookie.dir || 1;
      const probeX = sprite.x + dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const blocked = blockedAhead(sprite, dir) || spikeAhead(sprite, dir) ||
        (grounded && sprite.body && !hasFooting(probeX, sprite.body.bottom));
      sprite.setVelocityX(blocked ? 0 : dir * GEAR_DASH_SPEED);
      rookie.stuckMs = 0;
    } else if (gearHeld) {
      sprite.setVelocityX(0);
      rookie.stuckMs = 0;
    } else if (rookie.hitPush > 0) {
      rookie.hitPush -= delta;
      rookie.air = null;
      rookie.leftGround = false;
      const dir = rookie.pushDir;
      const dt = Math.max(delta, 16) / 1000;
      const shove = rookie.knockSpeed || ROOKIE_HIT_KNOCKBACK;
      const move = shove * dt;
      const probeX = sprite.x + dir * (ROOKIE_SIZE / 2 + Math.max(LEDGE_LOOK, move));
      const worldX = sprite.x + dir * move;
      const offWorld = worldX < ROOKIE_SIZE || worldX > WORLD_WIDTH - ROOKIE_SIZE;
      const noFoot = grounded && !hasFooting(probeX, sprite.body.bottom);
      const safeX = slideX(sprite.x, sprite.y, sprite.x + dir * move, ROOKIE_SIZE / 2 - 1, ROOKIE_SIZE / 2);
      const hitWall = Math.abs(sprite.x + dir * move - safeX) > 1;
      if (!grounded || noFoot || offWorld || hitWall || rookie.hitPush <= 0) {
        sprite.setVelocityX(0);
        rookie.hitPush = 0;
        rookie.stun = ROOKIE_HIT_STUN_MS;
      } else {
        sprite.setVelocityX(dir * shove);
      }
      rookie.stuckMs = 0;
    } else if (rookie.stun > 0) {
      rookie.stun = Math.max(0, rookie.stun - delta);
      rookie.air = null;
      sprite.setVelocityX(0);
      rookie.stuckMs = 0;
    } else if (rookie.air && !grounded) {
      rookie.leftGround = true;
      sprite.setVelocityX(rookie.airDir * speed);
    } else if (rookie.air && grounded && !rookie.leftGround) {
      sprite.setVelocityX(rookie.airDir * speed);
    } else if (!grounded) {
      sprite.setVelocityX(0);
    } else if (rookie.kind === "power") {
      steerPowerRookie(rookie, delta);
    } else if (rookie.mode === "chase") {
      if (rookie.air && rookie.leftGround) {
        const gained = Math.abs(sprite.body.bottom - rookie.takeoffFeet) > ROOKIE_REACH_SLACK;
        rookie.air = null;
        rookie.leftGround = false;
        rookie.hopLock = ROOKIE_HOP_LOCK_MS;
        if (gained) {
          rookie.stuckMs = 0;
        }
      }
      const probeX = sprite.x + rookie.dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const noFoot = !hasFooting(probeX, sprite.body.bottom);
      const wall = blockedAhead(sprite, rookie.dir);
      const edge = noFoot || wall || spikeAhead(sprite, rookie.dir);
      if (!edge) {
        if (ROOKIES_CHANGE_LEVELS && tryHopOverhead(rookie, sprite)) {
          // Hopping onto the platform directly above. One level only.
        } else {
          rookie.stuckMs = 0;
          sprite.setVelocityX(rookie.dir * speed);
        }
      } else if (ROOKIES_CHANGE_LEVELS && tryVertical(rookie, sprite, noFoot)) {
        // Leave stuckMs alone. A hop that does not reach a new level
        // still counts toward giving up and patrolling.
      } else {
        sprite.setVelocityX(0);
        rookie.stuckMs += delta;
        if (rookie.stuckMs >= ROOKIE_STUCK_MS) {
          rookie.gaveUp = true;
          rookie.gaveUpFeet = player && player.body ? player.body.bottom : sprite.body.bottom;
          rookie.mode = "patrol";
          rookie.stuckMs = 0;
          rookie.dir = -rookie.dir;
          rookie.turnLock = 220;
          sprite.setVelocityX(rookie.dir * BASE_RUN_SPEED * ROOKIE_PATROL_SPEED);
        }
      }
    } else {
      if (rookie.air && rookie.leftGround) {
        rookie.air = null;
        rookie.leftGround = false;
        rookie.hopLock = ROOKIE_HOP_LOCK_MS;
      }
      const probeX = sprite.x + rookie.dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const edge = !hasFooting(probeX, sprite.body.bottom) || blockedAhead(sprite, rookie.dir) || spikeAhead(sprite, rookie.dir);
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
    rookie.left.setScale(1);
    rookie.right.setScale(1);
    rookie.left.setPosition(sprite.x - ROOKIE_FIST_OFFSET + lean, sprite.y + bob);
    rookie.right.setPosition(sprite.x + ROOKIE_FIST_OFFSET + lean, sprite.y - bob);
    rookie.shadow.setPosition(sprite.x, sprite.y + ROOKIE_SIZE / 2 + 3);
    rookie.shadow.setScale(grounded ? 1 : 0.55, grounded ? 1 : 0.7);
    rookie.shadow.setAlpha(grounded ? 0.4 : 0.16);
    paintRookieFlash(rookie);
    paintGearTelegraph(rookie);
    syncRookieData(rookie);
  }

  function gearSwingDamage(ratio) {
    const t = Math.max(0, Math.min(1, ratio));
    return Math.round(GEAR_ROOKIE_MIN_DAMAGE + (GEAR_ROOKIE_MAX_DAMAGE - GEAR_ROOKIE_MIN_DAMAGE) * t);
  }

  function gearHitsPlayer(rookie) {
    if (!player) {
      return false;
    }
    const dx = (player.x - rookie.sprite.x) * rookie.dir;
    const dy = Math.abs(player.y - rookie.sprite.y);
    return dx > -12 && dx < GEAR_ROOKIE_HIT_RANGE && dy < (PLAYER_SIZE + ROOKIE_SIZE) / 2;
  }

  function beginGearSwing(rookie) {
    rookie.attack = "swing";
    rookie.swingMs = GEAR_ROOKIE_SWING_MS;
    rookie.didHit = true;
    const dmg = gearSwingDamage(rookie.chargeRatio);
    rookie.lastSwingDamage = dmg;
    if (gearHitsPlayer(rookie)) {
      hurt(rookie.sprite.x, dmg);
    }
    playSound("punch");
  }

  // True while a Gear Rookie should stand still and telegraph or swing.
  function holdGearAttack(rookie, delta, grounded) {
    const sprite = rookie.sprite;
    if (rookie.hitPush > 0 || rookie.stun > 0) {
      if (rookie.attack === "charge") {
        rookie.attack = "";
        rookie.chargeMs = 0;
        rookie.chargeRatio = 0;
      }
      return false;
    }
    if (rookie.attack === "swing") {
      rookie.swingMs -= delta;
      const lead = rookie.dir < 0 ? rookie.left : rookie.right;
      lead.setScale(1.35);
      if (rookie.swingMs <= 0) {
        rookie.attack = "dashPause";
        rookie.dashPause = GEAR_ROOKIE_DASH_PAUSE_MS;
      }
      return true;
    }
    if (rookie.attack === "dashPause") {
      rookie.dashPause -= delta;
      if (rookie.dashPause <= 0) {
        rookie.attack = "cool";
        rookie.coolMs = GEAR_ROOKIE_COOL_MS;
        rookie.dashPause = 0;
      }
      return true;
    }
    if (rookie.attack === "cool") {
      rookie.coolMs -= delta;
      if (rookie.coolMs <= 0) {
        rookie.attack = "";
      }
      return false;
    }
    if (!grounded || !player || !player.body || !sprite.body) {
      rookie.attack = "";
      return false;
    }
    const dx = player.x - sprite.x;
    const dist = Math.abs(dx);
    const same = Math.abs(player.body.bottom - sprite.body.bottom) < 48;
    if (rookie.attack === "charge") {
      rookie.dir = dx >= 0 ? 1 : -1;
      rookie.chargeMs += delta;
      rookie.chargeRatio = Math.min(1, rookie.chargeMs / GEAR_ROOKIE_CHARGE_MS);
      const facingHit = dx * rookie.dir > -8;
      const inHit = dist < GEAR_ROOKIE_HIT_RANGE && same && facingHit;
      const full = rookie.chargeMs >= GEAR_ROOKIE_CHARGE_MS;
      const ready = rookie.chargeMs >= GEAR_ROOKIE_MIN_MS;
      if (!same || dist > GEAR_ROOKIE_AGGRO * 1.45) {
        rookie.attack = "";
        rookie.chargeMs = 0;
        rookie.chargeRatio = 0;
        return false;
      }
      if (full || (inHit && ready)) {
        beginGearSwing(rookie);
      }
      return true;
    }
    if (same && dist < GEAR_ROOKIE_AGGRO && rookie.mode === "chase") {
      rookie.attack = "charge";
      rookie.chargeMs = 0;
      rookie.chargeRatio = 0;
      rookie.didHit = false;
      rookie.dir = dx >= 0 ? 1 : -1;
      return true;
    }
    return false;
  }

  function paintGearTelegraph(rookie) {
    if (!rookie.meterBack || rookie.state !== "live") {
      return;
    }
    const charging = rookie.attack === "charge";
    rookie.meterBack.setVisible(charging);
    rookie.meterFill.setVisible(charging);
    if (!charging) {
      return;
    }
    const ratio = rookie.chargeRatio || 0;
    const y = rookie.sprite.y - ROOKIE_SIZE / 2 - 12;
    rookie.meterBack.setPosition(rookie.sprite.x, y);
    rookie.meterFill.setPosition(rookie.sprite.x - 12, y);
    rookie.meterFill.setScale(Math.max(0.001, ratio), 1);
    const warm = Phaser.Display.Color.GetColor(
      255,
      Math.round(210 - 160 * ratio),
      Math.round(90 - 70 * ratio)
    );
    const lead = rookie.dir < 0 ? rookie.left : rookie.right;
    lead.setFillStyle(warm, 1);
    lead.setScale(1 + ratio * 1.15);
    if (ratio > 0.2) {
      rookie.sprite.setTint(warm);
    }
  }

  function syncRookieData(rookie) {
    rookie.sprite.setData("state", rookie.state);
    rookie.sprite.setData("hp", Math.round(rookie.hp));
    rookie.sprite.setData("spawnX", rookie.spawnX);
    rookie.sprite.setData("visible", rookie.sprite.visible);
    rookie.sprite.setData("mode", rookie.mode);
    rookie.sprite.setData("air", rookie.air || "");
  }

  function squaresTouch() {
    const pad = FIST_GAP + FIST_RADIUS + ROOKIE_FIST_GAP + ROOKIE_FIST_RADIUS;
    const halfW = (PLAYER_SIZE + ROOKIE_SIZE) / 2 + pad;
    const halfH = (PLAYER_SIZE + ROOKIE_SIZE) / 2;
    for (let i = 0; i < rookies.length; i += 1) {
      if (rookies[i].state !== "live") {
        continue;
      }
      // A Gear Rookie's hit is the charged swing, not a bump.
      if (rookies[i].kind === "gear") {
        continue;
      }
      if (rookies[i].safeHold || rookies[i].hitPush > 0 || rookies[i].stun > 0) {
        continue;
      }
      const sprite = rookies[i].sprite;
      if (Math.abs(player.x - sprite.x) < halfW && Math.abs(player.y - sprite.y) < halfH) {
        const damage = rookies[i].kind === "junior" ? JUNIOR_DAMAGE : rookies[i].kind === "power" ? POWER_TOUCH_DAMAGE : ROOKIE_DAMAGE;
        return { x: sprite.x, damage: damage };
      }
    }
    return null;
  }

  function hurt(fromX, amount, force, knock) {
    if (route.active && route.god) {
      return false;
    }
    if ((!force && invincibleTimer > 0) || ended || health <= 0) {
      return false;
    }
    const before = health;
    health = Math.max(0, health - amount);
    const dealt = before - health;
    showDamage(player.scene, player.x, player.y - PLAYER_SIZE / 2, dealt, "player");
    regenDelay = REGEN_DELAY_MS;
    regenBank = 0;
    updateHealthBar();
    playSound("hurt");
    if (health <= 0) {
      respawnPlayer();
      return true;
    }
    invincibleTimer = INVINCIBLE_MS;
    flashTimer = INVINCIBLE_MS;
    const away = player.x < fromX ? -1 : 1;
    const nudged = slideX(player.x, player.y, player.x + away * 8, PLAYER_SIZE / 2 - 1, PLAYER_SIZE / 2);
    if (Math.abs(nudged - player.x) > 0.5) {
      setPlayerX(nudged);
    }
    const shove = knock ? knock.speed : (amount >= BOSS_CHARGE_DAMAGE ? BOSS_KNOCKBACK_SPEED : KNOCKBACK_SPEED);
    const lift = knock ? knock.lift : (amount >= BOSS_CHARGE_DAMAGE ? BOSS_KNOCKBACK_LIFT : KNOCKBACK_LIFT);
    player.setVelocity(away * shove, lift);
    knockbackTimer = KNOCKBACK_MS;
    coyoteTimer = 0;
    jumpsUsed = 1;
    jumpIsRising = true;
    return false;
  }

  function resetMotion() {
    knockbackTimer = 0;
    jumpIsRising = false;
    jumpBufferTimer = 0;
    jumpsUsed = 0;
    jumpRequested = false;
    wasPlanted = false;
    coyoteTimer = COYOTE_TIME_MS;
    punchTimer = 0;
    punchCooldown = 0;
    player.setVelocity(0, 0);
  }

  function respawnPlayer() {
    health = MAX_HEALTH;
    spikeTouching = false;
    spikeTickMs = 0;
    squashCooldown = 0;
    regenBank = 0;
    regenDelay = 0;
    if (hasGun && ammo <= 0) {
      ammo = RESPAWN_MIN_AMMO;
    }
    invincibleTimer = SPAWN_GRACE_MS;
    flashTimer = 0;
    const spawnX = respawnX;
    const spawnY = respawnTop - PLAYER_SIZE / 2 - 6;
    player.setPosition(spawnX, spawnY);
    if (player.body) {
      player.body.reset(spawnX, spawnY);
    }
    player.setAlpha(1);
    leftFist.setAlpha(1);
    rightFist.setAlpha(1);
    if (heldGun) {
      heldGun.setAlpha(1);
    }
    resetMotion();
    updateHealthBar();
    updateAmmoHud();
    armCheckpointSafety(checkpointAtRespawn());
    if (boss && boss.started && !boss.beaten) {
      abortBossFight();
    }
  }

  function applyFallGravity() {
    if (!player.body) {
      return;
    }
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

  function addResultsButton(scene, x, y, w, label, name, depth, onDown) {
    const button = scene.add.rectangle(x, y, w, 44, 0x8be9ff, 1);
    button.setScrollFactor(0);
    button.setDepth(depth);
    handButton(button);
    button.setName(name);
    button.on("pointerdown", function (pointer) {
      if (!pointer.wasTouch && pointer.button !== 0) {
        return;
      }
      onDown();
    });
    const text = scene.add.text(x, y, label, {
      fontFamily: FONT,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#102028"
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(depth + 1);
    text.setName(name + "-label");
    return [button, text];
  }

  function addResultLine(scene, y, label, value, name, strong) {
    const left = scene.add.text(VIEW_WIDTH / 2 - 230, y, label, {
      fontFamily: FONT,
      fontSize: strong ? "24px" : "20px",
      fontStyle: strong ? "bold" : "normal",
      color: strong ? "#f4f6fb" : "#c9d4e4"
    });
    left.setScrollFactor(0);
    left.setDepth(86);
    left.setName(name);
    const right = scene.add.text(VIEW_WIDTH / 2 + 230, y, value, {
      fontFamily: FONT,
      fontSize: strong ? "24px" : "20px",
      fontStyle: "bold",
      color: "#ffe08a"
    });
    right.setOrigin(1, 0);
    right.setScrollFactor(0);
    right.setDepth(86);
    right.setName(name + "-value");
    return [left, right];
  }

  function addCheer(scene, left, top, count, line, pin) {
    const quote = scene.add.text(0, 0, line, {
      fontFamily: FONT,
      fontSize: "15px",
      color: "#1c2230",
      align: "center",
      wordWrap: { width: 600 }
    });
    const w = Math.max(280, Math.ceil(quote.width + 28));
    const h = Math.ceil(quote.height + 16);
    const below = top + 26 + (count - 1) * 24 + 28;
    let y = below;
    let tailUp = true;
    if (below + h > 458) {
      y = Math.max(86, top - h - 10);
      tailUp = false;
    }
    const x = VIEW_WIDTH / 2;
    const bubble = scene.add.graphics();
    bubble.fillStyle(0xf7f8fb, 0.98);
    bubble.fillRoundedRect(x - w / 2, y, w, h, 10);
    bubble.lineStyle(3, 0x8be9ff, 1);
    bubble.strokeRoundedRect(x - w / 2, y, w, h, 10);
    bubble.fillStyle(0xf7f8fb, 0.98);
    if (tailUp) {
      bubble.fillTriangle(x - 8, y, x + 8, y, x, y - 8);
    } else {
      bubble.fillTriangle(x - 8, y + h, x + 8, y + h, x, y + h + 8);
    }
    bubble.setName("board-cheer");
    quote.setOrigin(0.5, 0);
    quote.setPosition(x, y + 8);
    quote.setName("board-cheer-line");
    pin(bubble);
    pin(quote);
    // The bubble is created after the words, so it would paint over them.
    quote.setDepth(quote.depth + 1);
  }

  function addBoardRows(scene, left, top, depth) {
    const nodes = [];
    const board = readLeaderboard();
    const latest = readLatestMark();
    const colFloor = 142;
    const colScore = 236;
    const colTime = 326;
    const colDate = 418;
    const rowW = 568;
    const header = {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#8be9ff"
    };
    const style = {
      fontFamily: FONT,
      fontSize: "16px",
      color: "#f4f6fb"
    };
    function pin(node) {
      node.setScrollFactor(0);
      node.setDepth(depth);
      nodes.push(node);
      return node;
    }
    if (!board.length) {
      pin(scene.add.text(left, top, "No scores yet.", style)).setName("board-empty");
      return nodes;
    }
    pin(scene.add.text(left, top, "Name", header)).setName("board-header-name");
    pin(scene.add.text(left + colFloor, top, "Floor", header)).setName("board-header-floor");
    pin(scene.add.text(left + colScore, top, "Score", header)).setName("board-header-score");
    pin(scene.add.text(left + colTime, top, "Time", header)).setName("board-header-time");
    pin(scene.add.text(left + colDate, top, "Date", header)).setName("board-header-date");
    let latestRank = -1;
    for (let i = 0; i < board.length; i += 1) {
      const row = board[i];
      const y = top + 26 + i * 24;
      const floorLabel = row.floor === 3 ? "Floor 3" : row.floor === 2 ? "Floor 2" : "Floor 1";
      const isLatest = !!(latest && row.id === latest.id);
      if (isLatest) {
        latestRank = i;
        const box = scene.add.rectangle(left - 8 + rowW / 2, y + 8, rowW, 22);
        box.setFillStyle(0xf0c14a, 0.14);
        box.setStrokeStyle(3, 0xf0c14a, 1);
        box.setName("board-latest");
        pin(box);
      }
      pin(scene.add.text(left, y, (i + 1) + ". " + row.name, style)).setName("board-name-" + i);
      pin(scene.add.text(left + colFloor, y, floorLabel, style)).setName("board-floor-" + i);
      pin(scene.add.text(left + colScore, y, shown(row.score), style)).setName("board-score-" + i);
      pin(scene.add.text(left + colTime, y, formatClock(row.timeMs), style)).setName("board-time-" + i);
      pin(scene.add.text(left + colDate, y, row.date || "-", style)).setName("board-date-" + i);
      if (isLatest && scene.textures.exists("hen-sit")) {
        const icon = scene.add.image(left + rowW - 28, y + 8, "hen-sit");
        icon.setDisplaySize(20, 28);
        icon.setName("board-latest-icon");
        pin(icon);
      }
    }
    if (latest && latest.line && latestRank >= 0 && latestRank < 3) {
      addCheer(scene, left, top, board.length, latest.line, pin);
    }
    return nodes;
  }

  function refreshNameEntry() {
    if (!nameField) {
      return;
    }
    if (nameEntry.length) {
      nameField.setText(nameEntry);
      nameField.setColor("#f4f6fb");
    } else {
      nameField.setText("________");
      nameField.setColor("#9aa3b5");
    }
  }

  function submitName() {
    if (!naming || nameSaved) {
      return;
    }
    const clean = cleanName(nameEntry);
    if (!clean) {
      if (namePrompt) {
        namePrompt.setText("Use letters and numbers, up to 8.");
      }
      return;
    }
    insertScore(clean, finalScore, finalElapsedMs);
    nameSaved = true;
    naming = false;
    nameEntry = clean;
    refreshNameEntry();
    if (namePrompt) {
      namePrompt.setText("Saved to this device.");
    }
  }

  function skipName() {
    if (!naming) {
      return;
    }
    naming = false;
    if (namePrompt) {
      namePrompt.setText("Not saved.");
    }
  }

  function closeResultsBoard() {
    for (let i = 0; i < resultsBoardNodes.length; i += 1) {
      const node = resultsBoardNodes[i];
      if (node && node.scene) {
        node.destroy();
      }
    }
    resultsBoardNodes = [];
  }

  function openResultsBoard(scene) {
    if (resultsBoardNodes.length) {
      return;
    }
    const dim = scene.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_WIDTH, VIEW_HEIGHT, 0x07090e, 1);
    dim.setScrollFactor(0);
    dim.setDepth(100);
    dim.setInteractive();
    dim.setName("results-board");
    const heading = scene.add.text(VIEW_WIDTH / 2, 46, "Leaderboard", {
      fontFamily: FONT,
      fontSize: "32px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    heading.setOrigin(0.5);
    heading.setScrollFactor(0);
    heading.setDepth(104);
    const rows = addBoardRows(scene, 220, 84, 104);
    const back = addResultsButton(scene, VIEW_WIDTH / 2, 490, 180, "Back", "results-board-back", 106, closeResultsBoard);
    resultsBoardNodes = [dim, heading].concat(rows, back);
  }

  function pressNameKey(ch) {
    if (!naming || nameSaved) {
      return;
    }
    if (ch === "DEL") {
      nameEntry = nameEntry.slice(0, -1);
    } else if (nameEntry.length < NAME_MAX_CHARS) {
      nameEntry += ch;
    }
    refreshNameEntry();
  }

  function addNameKey(scene, x, y, label) {
    const wide = label.length > 1;
    const button = scene.add.rectangle(x, y, wide ? 88 : 32, 30, 0x141820, 1);
    button.setStrokeStyle(2, 0x8be9ff, 0.85);
    button.setScrollFactor(0);
    button.setDepth(90);
    handButton(button);
    button.setName("name-key-" + label);
    button.on("pointerdown", function (pointer) {
      if (!pointer.wasTouch && pointer.button !== 0) {
        return;
      }
      pressNameKey(label === "Del" ? "DEL" : label);
    });
    const text = scene.add.text(x, y, label, {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(91);
    return [button, text];
  }

  function showEnding(scene) {
    if (ended) {
      return;
    }
    ended = true;
    if (activeFloor === 1) {
      writeUnlocked(2);
    } else if (activeFloor === 2) {
      writeUnlocked(3);
    }
    finalScore = pointsEarned() + timeBonusPoints();
    finalElapsedMs = runElapsedMs;
    updateScoreHud();
    if (player) {
      player.setVelocity(0, 0);
      if (player.body) {
        player.body.enable = false;
      }
    }
    naming = scoreMakesBoard(finalScore);
    nameEntry = "";
    nameSaved = false;
    if (hintText) {
      hintText.setVisible(false);
    }

    const dim = scene.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_WIDTH, VIEW_HEIGHT, 0x07090e, 1);
    dim.setScrollFactor(0);
    dim.setDepth(80);
    dim.setInteractive();
    dim.setName("results-dim");
    const title = scene.add.text(VIEW_WIDTH / 2, 32, activeFloor === 3 ? "Floor 3 Complete!" : activeFloor === 2 ? "Floor 2 Complete!" : "Floor 1 Complete!", {
      fontFamily: FONT,
      fontSize: "34px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 6
    });
    title.setOrigin(0.5);
    title.setScrollFactor(0);
    title.setDepth(86);
    title.setName("results-title");
    const rescued = scene.add.text(
      VIEW_WIDTH / 2,
      72,
      activeFloor === 3 ? QUADRA_RESCUED_TEXT : activeFloor === 2 ? EDGE_RESCUED_TEXT : BLOCKSTER_RESCUED_TEXT,
      {
        fontFamily: FONT,
        fontSize: "22px",
        fontStyle: "bold",
        color: activeFloor === 3 ? "#3cba6a" : activeFloor === 2 ? "#f5d90a" : "#ffd0c9"
      }
    );
    rescued.setOrigin(0.5);
    rescued.setScrollFactor(0);
    rescued.setDepth(86);

    const clock = formatCountdown();
    const enemyLabel = activeFloor === 1 ? "Rookies" : "Enemies";
    const bossLabel = activeFloor === 3 ? "Tesla Coil" : activeFloor === 2 ? "Gear Boss" : "Rookie Captain";
    addResultLine(scene, 108, enemyLabel, shown(rookiePoints), "results-rookies", false);
    addResultLine(scene, 136, bossLabel, shown(bossPoints), "results-boss", false);
    addResultLine(scene, 164, "Secret", shown(secretScore), "results-secret", false);
    addResultLine(scene, 192, "Time bonus (" + clock + ")", shown(timeBonusPoints()), "results-time", false);
    addResultLine(scene, 228, "Total", shown(finalScore), "results-total", true);

    if (naming) {
      namePrompt = scene.add.text(VIEW_WIDTH / 2, 264, "Top 10. Enter a name or initials.", {
        fontFamily: FONT,
        fontSize: "16px",
        color: "#c9d4e4"
      });
      namePrompt.setOrigin(0.5);
      namePrompt.setScrollFactor(0);
      namePrompt.setDepth(86);
      namePrompt.setName("results-prompt");
      const box = scene.add.rectangle(VIEW_WIDTH / 2 - 20, 298, 240, 40, 0x141820, 1);
      box.setStrokeStyle(2, 0x8be9ff, 1);
      box.setScrollFactor(0);
      box.setDepth(86);
      nameField = scene.add.text(VIEW_WIDTH / 2 - 20, 298, "________", {
        fontFamily: FONT,
        fontSize: "24px",
        fontStyle: "bold",
        color: "#9aa3b5"
      });
      nameField.setOrigin(0.5);
      nameField.setScrollFactor(0);
      nameField.setDepth(87);
      nameField.setName("results-name");
      addNameKey(scene, VIEW_WIDTH / 2 + 150, 298, "Del");
      const alphabet = ["ABCDEFGHIJKL", "MNOPQRSTUVWX", "YZ0123456789"];
      for (let r = 0; r < alphabet.length; r += 1) {
        const row = alphabet[r];
        const step = 36;
        const rowWidth = row.length * step;
        const start = VIEW_WIDTH / 2 - rowWidth / 2 + step / 2;
        for (let c = 0; c < row.length; c += 1) {
          addNameKey(scene, start + c * step, 342 + r * 36, row.charAt(c));
        }
      }
      addResultsButton(scene, 400, 456, 140, "Save", "results-save", 90, submitName);
      addResultsButton(scene, 560, 456, 140, "Skip", "results-skip", 90, skipName);
    }

    const buttonY = naming ? 508 : 400;
    if (activeFloor === 1) {
      addResultsButton(scene, 140, buttonY, 220, "Continue to Floor 2", "continue-floor-2", 90, function () {
        continueToFloor2(scene);
      });
      addResultsButton(scene, 390, buttonY, 150, "Play again", "play-again", 90, function () {
        restartPlay(scene);
      });
      addResultsButton(scene, 590, buttonY, 170, "Leaderboard", "results-board-open", 90, function () {
        openResultsBoard(scene);
      });
      addResultsButton(scene, 800, buttonY, 130, "Title", "results-title-button", 90, function () {
        leaveToTitle(scene);
      });
    } else if (activeFloor === 2) {
      addResultsButton(scene, 140, buttonY, 220, "Continue to Floor 3", "continue-floor-3", 90, function () {
        continueToFloor3(scene);
      });
      addResultsButton(scene, 390, buttonY, 150, "Play again", "play-again", 90, function () {
        restartPlay(scene);
      });
      addResultsButton(scene, 590, buttonY, 170, "Leaderboard", "results-board-open", 90, function () {
        openResultsBoard(scene);
      });
      addResultsButton(scene, 800, buttonY, 130, "Title", "results-title-button", 90, function () {
        leaveToTitle(scene);
      });
    } else {
      addResultsButton(scene, 250, buttonY, 180, "Play again", "play-again", 90, function () {
        restartPlay(scene);
      });
      addResultsButton(scene, 480, buttonY, 200, "Leaderboard", "results-board-open", 90, function () {
        openResultsBoard(scene);
      });
      addResultsButton(scene, 710, buttonY, 160, "Title", "results-title-button", 90, function () {
        leaveToTitle(scene);
      });
    }
  }

  function continueToFloor2(scene) {
    writeUnlocked(2);
    activeFloor = 2;
    stopMusicLoop();
    scene.scene.start("Play");
  }

  function continueToFloor3(scene) {
    writeUnlocked(3);
    activeFloor = 3;
    stopMusicLoop();
    scene.scene.start("Play");
  }

  function publishState(scene) {
    scene.registry.set("touchOn", !!touchOn);
    scene.registry.set("musicOn", !!musicOn);
    scene.registry.set("muted", !!muted);
    scene.registry.set("ammo", Math.round(ammo));
    scene.registry.set("health", Math.round(health));
    scene.registry.set("hasGun", !!hasGun);
    scene.registry.set("hasPlasma", !!hasPlasma);
    scene.registry.set("hasRatchet", !!hasRatchet);
    scene.registry.set("floor", activeFloor);
    scene.registry.set("maxHealth", MAX_HEALTH);
    scene.registry.set("cp", activeCp);
    scene.registry.set("score", Math.round(displayedScore()));
    scene.registry.set("secret", Math.round(secretScore));
    scene.registry.set("rookieScore", Math.round(rookiePoints));
    scene.registry.set("bossScore", Math.round(bossPoints));
    scene.registry.set("rookiesDefeated", rookiesDefeated);
    scene.registry.set("bossDefeated", !!bossDefeated);
    scene.registry.set("timeLeftMs", Math.max(0, Math.round(timeLeftMs)));
    scene.registry.set("timeBonus", timeBonusPoints());
    scene.registry.set("elapsedMs", Math.round(runElapsedMs));
    scene.registry.set("ended", !!ended);
    scene.registry.set("bossState", boss ? boss.state : "");
    scene.registry.set("bossHp", boss ? Math.max(0, Math.round(boss.hp)) : 0);
    scene.registry.set("blockster", blockster ? blockster.state : "");
    scene.registry.set("liftOpen", !!(lift && lift.open));
    scene.registry.set("doorClosed", !!doorClosed);
    scene.registry.set("respawnX", respawnX);
    scene.registry.set("paused", !!gamePaused);
  }

  function applyPlayTap(scene, tap) {
    if (tap === "mute") {
      if (!naming) {
        toggleMute();
      }
      return;
    }
    if (tap === "music") {
      if (!naming) {
        toggleMusic();
      }
      return;
    }
    if (tap === "touch") {
      if (!naming) {
        toggleTouchControls();
      }
      return;
    }
    if (tap === "pause") {
      if (!ended) {
        togglePause(scene);
      }
      return;
    }
    if (tap === "back") {
      if (ended && !naming && resultsBoardNodes.length) {
        closeResultsBoard();
      }
      return;
    }
    if (!gamePaused) {
      return;
    }
    if (tap === "up") {
      movePauseSelection(-1);
    } else if (tap === "down") {
      movePauseSelection(1);
    } else if (tap === "enter") {
      activatePauseSelection(scene);
    }
  }

  function spikeUnderPlayer() {
    if (!player || !player.body || !spikeStrips.length) {
      return null;
    }
    const feet = player.body.bottom;
    if (feet < GROUND_TOP - SPIKE_H - 6) {
      return null;
    }
    const left = player.x - PLAYER_SIZE / 2 + 4;
    const right = player.x + PLAYER_SIZE / 2 - 4;
    for (let i = 0; i < spikeStrips.length; i += 1) {
      const spike = spikeStrips[i];
      const onX = right > spike.x && left < spike.x + spike.w;
      const onY = feet >= GROUND_TOP - SPIKE_H - 2 && feet <= GROUND_TOP + 10;
      if (onX && onY) {
        return spike;
      }
    }
    return null;
  }

  function updateSpikes(delta) {
    if (!player || !player.body || ended) {
      return;
    }
    const spike = spikeUnderPlayer();
    if (!spike) {
      spikeTouching = false;
      spikeTickMs = 0;
      return;
    }
    if (!spikeTouching) {
      spikeTouching = true;
      spikeTickMs = SPIKE_TICK_MS;
      hurt(player.x + (facing || 1) * 8, SPIKE_DAMAGE, true);
      return;
    }
    spikeTickMs -= delta;
    if (spikeTickMs <= 0) {
      spikeTickMs += SPIKE_TICK_MS;
      if (spikeTickMs <= 0) {
        spikeTickMs = SPIKE_TICK_MS;
      }
      hurt(player.x + (facing || 1) * 8, SPIKE_DAMAGE, true);
    }
  }

  function makeGearTexture(scene) {
    if (scene.textures.exists("gear")) {
      return;
    }
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf0c14a, 1);
    g.fillCircle(24, 24, 14);
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8;
      const cx = 24 + Math.cos(a) * 16;
      const cy = 24 + Math.sin(a) * 16;
      g.fillRect(cx - 4, cy - 4, 8, 8);
    }
    g.fillStyle(0x2a2418, 1);
    g.fillCircle(24, 24, 5);
    g.generateTexture("gear", 48, 48);
    g.destroy();
  }

  function addSpikes(scene) {
    const rows = activeFloor === 3 && f3Built ? f3Built.spikes : (f2Built ? f2Built.spikes : null);
    if (!rows) {
      return;
    }
    spikeStrips = [];
    const g = scene.add.graphics();
    g.setDepth(3);
    g.setName("spikes");
    for (let i = 0; i < rows.length; i += 1) {
      const spike = rows[i];
      spikeStrips.push({ x: spike.x, w: spike.w });
      g.fillStyle(0xb7c0cc, 1);
      for (let x = spike.x; x < spike.x + spike.w - 4; x += 14) {
        g.fillTriangle(x, GROUND_TOP, x + 7, GROUND_TOP - SPIKE_H, x + 14, GROUND_TOP);
      }
      g.fillStyle(0xd64545, 1);
      g.fillRect(spike.x, GROUND_TOP - 4, spike.w, 4);
    }
  }

  function addHangingSpikes(scene) {
    if (!hangingSpecs.length) {
      return;
    }
    const g = scene.add.graphics();
    g.setDepth(3);
    g.setName("hanging-spikes");
    for (let i = 0; i < hangingSpecs.length; i += 1) {
      const spike = hangingSpecs[i];
      g.fillStyle(0xb7c0cc, 1);
      for (let x = spike.x; x < spike.x + spike.w - 8; x += 12) {
        g.fillTriangle(x, spike.y, x + 6, spike.y + spike.h, x + 12, spike.y);
      }
      g.fillStyle(0xd64545, 1);
      g.fillRect(spike.x, spike.y, spike.w, 3);
    }
  }

  function addClimbGears(scene) {
    if (!climbGears.length) {
      return;
    }
    makeGearTexture(scene);
    for (let i = 0; i < climbGears.length; i += 1) {
      const spec = climbGears[i];
      const gear = scene.add.image(spec.x, spec.y, "gear");
      gear.setDepth(1);
      gear.setAlpha(0.55);
      gear.setScale(1.35);
      gear.setTint(0xf0c14a);
      gear.setName("climb-gear");
      gear.setData("id", spec.id);
    }
  }

  function hangingSpikeHit() {
    if (!player || !player.body || !hangingSpecs.length) {
      return null;
    }
    const head = player.y - PLAYER_SIZE / 2;
    const feet = player.body.bottom;
    const left = player.x - PLAYER_SIZE / 2 + 4;
    const right = player.x + PLAYER_SIZE / 2 - 4;
    for (let i = 0; i < hangingSpecs.length; i += 1) {
      const spike = hangingSpecs[i];
      const tip = spike.y + spike.h;
      if (right <= spike.x || left >= spike.x + spike.w) {
        continue;
      }
      // Standing on the block above puts his feet over the root. A hit from
      // below puts his head in the points while his feet are still under them.
      if (feet <= spike.y + 2) {
        continue;
      }
      if (head < tip && feet > spike.y) {
        return spike;
      }
    }
    return null;
  }

  function updateHangingSpikes(delta) {
    if (!player || !player.body || ended) {
      return;
    }
    const spike = hangingSpikeHit();
    if (!spike) {
      hangingTouching = false;
      return;
    }
    if (hangingTouching) {
      return;
    }
    hangingTouching = true;
    hurt(player.x, SPIKE_DAMAGE, true);
  }

  function perchById(id) {
    for (let i = 0; i < perches.length; i += 1) {
      if (perches[i].id === id) {
        return perches[i];
      }
    }
    return null;
  }

  function movePerch(perch, x, top) {
    const cx = x + perch.w / 2;
    const cy = top + perch.h / 2;
    perch.block.setPosition(cx, cy);
    if (perch.block.body) {
      perch.block.body.reset(cx, cy);
      perch.block.refreshBody();
    }
    perch.lip.setPosition(cx, top + 3);
    perch.x = x;
    perch.y = top;
  }

  function beginPerchShake() {
    if (!kitten) {
      return;
    }
    activePerch = perchById(kitten.perchId);
    if (!activePerch || activePerch.state !== "firm") {
      return;
    }
    activePerch.state = "shake";
    activePerch.timer = LEDGE_SHAKE_MS;
    activePerch.baseX = activePerch.x;
    activePerch.baseY = activePerch.y;
  }

  function updatePerch(scene, delta) {
    const perch = activePerch;
    if (!perch || perch.state === "firm" || perch.state === "gone") {
      return;
    }
    if (perch.state === "shake") {
      perch.timer -= delta;
      const wobble = Math.sin(scene.time.now / 28) * 5;
      movePerch(perch, perch.baseX + wobble, perch.baseY);
      if (kitten && kitten.sprite && kitten.state !== "gone") {
        kitten.sprite.x = perch.baseX + perch.w / 2 + wobble;
        kitten.baseY = perch.baseY;
        if (kitten.shadow) {
          kitten.shadow.x = kitten.sprite.x;
        }
      }
      if (perch.timer <= 0) {
        perch.state = "fall";
        perch.drop = 0;
        clearKittenBubble();
        if (perch.block.body) {
          perch.block.body.enable = false;
        }
        perch.block.setDepth(4);
      }
      return;
    }
    perch.drop = Math.min(MAX_FALL_SPEED, perch.drop + GRAVITY * delta / 1000);
    const next = perch.y + perch.drop * delta / 1000;
    movePerch(perch, perch.baseX + 18, next);
    perch.block.angle = Math.min(28, perch.block.angle + delta * 0.05);
    perch.block.setAlpha(Math.max(0, 1 - (next - perch.baseY) / 420));
    perch.lip.setAlpha(perch.block.alpha);
    if (kitten && kitten.sprite && kitten.state !== "gone") {
      kitten.sprite.x = perch.x + perch.w / 2;
      kitten.sprite.y = perch.y;
      kitten.baseY = perch.y;
      kitten.sprite.setAlpha(perch.block.alpha);
      if (kitten.shadow) {
        kitten.shadow.setAlpha(0.2 * perch.block.alpha);
      }
    }
    if (next > GROUND_TOP + 80) {
      perch.state = "gone";
      perch.block.setVisible(false);
      perch.lip.setVisible(false);
      if (kitten && kitten.state !== "gone") {
        destroyKitten();
      }
    }
  }

  function addGearLifts(scene) {
    if (!f2Built) {
      return;
    }
    makeGearTexture(scene);
    for (let i = 0; i < f2Built.lifts.length; i += 1) {
      const spec = f2Built.lifts[i];
      const h = 18;
      const mid = (spec.low + spec.high) / 2;
      const amp = (spec.low - spec.high) / 2;
      const preview = {
        mid: mid,
        amp: amp,
        period: spec.period,
        phase: spec.phase || 0
      };
      const startTop = gearTopAt(preview, 0).top;
      // A rectangle's body matches its width and height. A scaled image
      // multiplied the deck into a slab thousands of pixels wide.
      // Origin on the top edge, so the sprite y is the surface he stands on
      // and the body lines up with that surface.
      const block = scene.add.rectangle(spec.x, startTop, spec.w, h, 0x4e5a48);
      block.setOrigin(0.5, 0);
      scene.physics.add.existing(block);
      block.body.setSize(spec.w, h, true);
      block.body.setAllowGravity(false);
      block.body.setImmovable(true);
      block.body.pushable = false;
      // Kinematic: physics must not integrate or write the sprite back.
      // A moving body that overlaps the floor was dragged off its path.
      block.body.moves = false;
      block.body.setVelocity(0, 0);
      block.body.checkCollision.down = false;
      block.body.checkCollision.left = false;
      block.body.checkCollision.right = false;
      block.body.updateFromGameObject();
      block.setDepth(2);
      block.setName("gear-lift");
      block.setData("lift", i);
      scene.physics.add.collider(player, block);
      const lip = scene.add.rectangle(spec.x, startTop + 3, spec.w, 5, 0xf0c14a);
      lip.setDepth(3);
      const gear = scene.add.image(spec.x - spec.w / 2 - 28, mid, "gear");
      gear.setDepth(3);
      gear.setName("drive-gear");
      movers.push({
        block: block,
        lip: lip,
        gear: gear,
        x: spec.x,
        w: spec.w,
        h: h,
        mid: mid,
        amp: amp,
        period: spec.period,
        phase: spec.phase || 0,
        top: startTop,
        prevTop: startTop
      });
    }
  }

  // How long a gear deck rests at the top of its travel, so a step-off is possible.
  const GEAR_DWELL_MS = 1100;

  // Rise from the floor, rest at the shelf, then fall back.
  // A full sine ends in the middle of the shaft. Parking the dwell on
  // sin(-1) teleported the deck from that middle up to the shelf, and the
  // shipping deck's shelf sits above the camera, so the platform vanished.
  function gearTopAt(mover, time) {
    const rise = mover.period * 0.5;
    const fall = mover.period * 0.5;
    const cycle = rise + GEAR_DWELL_MS + fall;
    let t = (time + (mover.phase || 0) * cycle) % cycle;
    if (t < 0) {
      t += cycle;
    }
    const low = mover.mid + mover.amp;
    const high = mover.mid - mover.amp;
    let along;
    if (t < rise) {
      const u = t / rise;
      along = (1 - Math.cos(u * Math.PI)) * 0.5;
    } else if (t < rise + GEAR_DWELL_MS) {
      along = 1;
    } else {
      const u = (t - rise - GEAR_DWELL_MS) / fall;
      along = 1 - (1 - Math.cos(u * Math.PI)) * 0.5;
    }
    return {
      theta: along * Math.PI,
      top: low + (high - low) * along
    };
  }

  function playerCanRide(mover) {
    if (!player || !player.body) {
      return false;
    }
    if (player.body.velocity.y < -30) {
      return false;
    }
    const feet = player.body.bottom;
    const left = mover.x - mover.w / 2;
    const right = mover.x + mover.w / 2;
    if (player.x < left + 10 || player.x > right - 4) {
      return false;
    }
    if (feet < mover.top - 24 || feet > mover.top + 36) {
      return false;
    }
    if (player.y > mover.top - 2) {
      return false;
    }
    return true;
  }

  // Runs before physics. The deck is one-way from above. While he stands
  // on it, he moves by the same amount the deck moves, so he rides up and
  // down without bouncing or falling through.
  function moveGearPlatforms(time) {
    if (!movers.length || gamePaused || ended || !player || !player.body) {
      return;
    }
    let riding = null;
    let nextRidingTop = 0;
    for (let i = 0; i < movers.length; i += 1) {
      const mover = movers[i];
      const posed = gearTopAt(mover, time);
      mover.nextTop = posed.top;
      mover.nextTheta = posed.theta;
      if (!riding && playerCanRide(mover)) {
        riding = mover;
        nextRidingTop = posed.top;
      }
    }
    if (riding) {
      // Glue his feet to the deck. Adding only the delta left a gap when a
      // collision nudged him, and the next frame kept that gap.
      player.y += nextRidingTop - (player.y + PLAYER_SIZE / 2);
      player.body.allowGravity = false;
      player.body.velocity.y = 0;
    } else {
      player.body.allowGravity = true;
    }
    for (let i = 0; i < movers.length; i += 1) {
      const mover = movers[i];
      const top = mover.nextTop;
      mover.block.setPosition(mover.x, top);
      mover.block.setVisible(true);
      mover.block.setActive(true);
      if (mover.block.body) {
        mover.block.body.enable = true;
        mover.block.body.updateFromGameObject();
      }
      mover.lip.setPosition(mover.x, top + 3);
      mover.lip.setVisible(true);
      mover.gear.setPosition(mover.x - mover.w / 2 - 28, mover.mid);
      mover.gear.setVisible(true);
      mover.gear.angle = (time / mover.period) * 360;
      mover.prevTop = mover.top;
      mover.top = top;
    }
  }

  function liftCrushes(mover) {
    if (!player || !player.body) {
      return null;
    }
    const left = mover.x - mover.w / 2 + 8;
    const right = mover.x + mover.w / 2 - 8;
    if (player.x < left || player.x > right) {
      return null;
    }
    const feet = player.body.bottom;
    const head = player.y - PLAYER_SIZE / 2;
    const liftTop = mover.top;
    const liftBottom = mover.top + mover.h;
    const dropping = mover.top > mover.prevTop + 0.05;
    const rising = mover.top < mover.prevTop - 0.05;
    const standingOn = head < liftTop - 4 && feet <= liftTop + 10;
    if (standingOn && rising) {
      const solids = blockingSolids();
      for (let i = 0; i < solids.length; i += 1) {
        const solid = solids[i];
        if (solid.oneWay || solid.gate) {
          continue;
        }
        if (player.x < solid.x + 6 || player.x > solid.x + solid.w - 6) {
          continue;
        }
        const underside = solid.y + solid.h;
        const gap = underside - liftTop;
        if (gap >= PLAYER_SIZE - 2 || gap < 8) {
          continue;
        }
        if (head > underside - 8 && head < underside + 10) {
          return "ceiling";
        }
      }
    }
    if (standingOn || !dropping) {
      return null;
    }
    if (!staticSurfaceUnderFeet()) {
      return null;
    }
    if (feet <= liftTop + 2 || head >= liftBottom - 1) {
      return null;
    }
    if (liftBottom - head < 10) {
      return null;
    }
    return "ground";
  }

  function ejectFromLift(mover) {
    const margin = PLAYER_SIZE / 2 + 10;
    const rightEdge = mover.x + mover.w / 2 + margin;
    const leftEdge = mover.x - mover.w / 2 - margin;
    const preferRight = player.x >= mover.x;
    let dest = preferRight ? rightEdge : leftEdge;
    const alt = preferRight ? leftEdge : rightEdge;
    if (pointInBlocking(dest, player.y - 4)) {
      dest = alt;
    }
    setPlayerX(dest);
    const outward = dest >= mover.x ? 1 : -1;
    player.body.allowGravity = true;
    player.setVelocity(outward * 220, -260);
    jumpsUsed = 1;
    jumpIsRising = true;
    coyoteTimer = 0;
  }

  function updateLiftCrush() {
    if (!movers.length || !player || !player.body || ended) {
      return;
    }
    if (route.active && route.god) {
      return;
    }
    for (let i = 0; i < movers.length; i += 1) {
      const mover = movers[i];
      const pinned = liftCrushes(mover);
      if (!pinned) {
        continue;
      }
      if (squashCooldown <= 0) {
        const before = health;
        health = Math.max(0, health - LIFT_SQUASH_DAMAGE);
        const dealt = before - health;
        showDamage(player.scene, player.x, player.y - PLAYER_SIZE / 2, dealt, "player");
        regenDelay = REGEN_DELAY_MS;
        regenBank = 0;
        updateHealthBar();
        playSound("hurt");
        squashCooldown = LIFT_SQUASH_COOLDOWN_MS;
        flashTimer = Math.max(flashTimer, 280);
        if (health <= 0) {
          respawnPlayer();
          return;
        }
      }
      ejectFromLift(mover);
      return;
    }
  }

  function shuffleIds(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function switchDef(id) {
    for (let i = 0; i < SWITCH_DEFS.length; i += 1) {
      if (SWITCH_DEFS[i].id === id) {
        return SWITCH_DEFS[i];
      }
    }
    return SWITCH_DEFS[0];
  }

  function beginGearPuzzle() {
    const ids = ["red", "blue", "green", "yellow"];
    puzzleOrder = shuffleIds(ids);
    crateColors = shuffleIds(ids);
    puzzleProgress = 0;
    puzzleSolved = false;
  }

  // Lowest solid top at this x, so a poster hangs on open wall above it.
  function posterLimit(x) {
    let limit = GROUND_TOP;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (x < solid.x + 8 || x > solid.x + solid.w - 8) {
        continue;
      }
      if (solid.y < limit) {
        limit = solid.y;
      }
    }
    return limit;
  }

  function addClueCrates(scene) {
    clueCrates = [];
    for (let i = 0; i < CLUE_X.length; i += 1) {
      const def = switchDef(crateColors[i]);
      const n = puzzleOrder.indexOf(def.id) + 1;
      const x = CLUE_X[i];
      const paperW = 78;
      const paperH = 104;
      const bottom = posterLimit(x) - 28;
      const y = bottom - paperH / 2;
      const tilt = i % 2 === 0 ? -2.5 : 2;
      const root = scene.add.container(x, y);
      root.setDepth(1);
      root.setAngle(tilt);
      root.setName("clue-poster");
      const shadow = scene.add.rectangle(5, 6, paperW, paperH, 0x05070c, 0.28);
      const paper = scene.add.rectangle(0, 0, paperW, paperH, 0xf7f1e4, 1);
      const tapeL = scene.add.rectangle(-22, -paperH / 2 + 2, 18, 10, 0xf4f6fb, 0.55);
      const tapeR = scene.add.rectangle(22, -paperH / 2 + 2, 18, 10, 0xf4f6fb, 0.55);
      tapeL.setAngle(-8);
      tapeR.setAngle(8);
      const stripe = scene.add.rectangle(0, -paperH / 2 + 22, paperW - 16, 8, def.color);
      const num = scene.add.text(0, -8, String(n), {
        fontFamily: FONT,
        fontSize: "36px",
        fontStyle: "bold",
        color: def.css
      });
      num.setOrigin(0.5);
      const word = scene.add.text(0, 22, def.name, {
        fontFamily: FONT,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#2a241c"
      });
      word.setOrigin(0.5);
      root.add([shadow, paper, tapeL, tapeR, stripe, num, word]);
      root.setData("color", def.id);
      root.setData("n", n);
      root.setData("label", def.name + " " + n);
      root.setData("solid", false);
      clueCrates.push(root);
    }
  }

  function addPuzzleGate(scene) {
    const w = 34;
    const h = 240;
    const x = F2_GATE_X;
    const y = GROUND_TOP - h;
    const visual = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x1a120c);
    visual.setStrokeStyle(4, 0xf0c14a, 0.95);
    visual.setDepth(6);
    visual.setName("puzzle-gate");
    const bar = scene.add.rectangle(x + w / 2, y + 28, w - 8, 12, 0xe23d3d);
    bar.setDepth(7);
    const label = scene.add.text(x + w / 2, y + h / 2, "LOCK", {
      fontFamily: FONT,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#f0c14a"
    });
    label.setOrigin(0.5);
    label.setDepth(7);
    const body = solidsGroup.create(x + w / 2, y + h / 2, textureFor(scene, 0x1a120c));
    body.setDisplaySize(w, h);
    body.refreshBody();
    body.setVisible(false);
    scene.physics.add.collider(player, body);
    const record = { x: x, y: y, w: w, h: h, gate: true };
    dynamicSolids.push(record);
    puzzleGate = {
      visual: visual,
      bar: bar,
      label: label,
      body: body,
      record: record,
      open: false
    };
  }

  function addGearSwitches(scene) {
    makeGearTexture(scene);
    gearSwitches = [];
    for (let i = 0; i < SWITCH_DEFS.length; i += 1) {
      const def = SWITCH_DEFS[i];
      const x = F2_SWITCH_X0 + i * F2_SWITCH_GAP;
      const gear = scene.add.image(x, GROUND_TOP - 28, "gear");
      gear.setTint(def.color);
      gear.setAlpha(0.45);
      gear.setDepth(5);
      gear.setName("gear-switch");
      gear.setData("color", def.id);
      const word = scene.add.text(x, GROUND_TOP - 58, def.name, {
        fontFamily: FONT,
        fontSize: "13px",
        fontStyle: "bold",
        color: def.css,
        stroke: "#10141e",
        strokeThickness: 3
      });
      word.setOrigin(0.5, 1);
      word.setDepth(6);
      const bulb = scene.add.circle(x, GROUND_TOP - 6, 6, def.color, 0.35);
      bulb.setStrokeStyle(2, 0x1a120c);
      bulb.setDepth(6);
      gearSwitches.push({
        id: def.id,
        color: def.color,
        css: def.css,
        name: def.name,
        x: x,
        gear: gear,
        word: word,
        bulb: bulb,
        lit: false
      });
    }
  }

  function addGearPuzzle(scene) {
    addClueCrates(scene);
    addGearSwitches(scene);
    addPuzzleGate(scene);
  }

  function lightSwitch(sw) {
    sw.lit = true;
    sw.gear.setAlpha(1);
    sw.gear.setScale(1.15);
    sw.gear.setData("lit", true);
    sw.bulb.setFillStyle(0xfff6d0, 1);
  }

  function dimSwitch(sw) {
    sw.lit = false;
    sw.gear.setAlpha(0.45);
    sw.gear.setScale(1);
    sw.gear.setData("lit", false);
    sw.bulb.setFillStyle(sw.color, 0.35);
  }

  function openPuzzleGate(scene) {
    if (!puzzleGate || puzzleGate.open) {
      puzzleSolved = true;
      return;
    }
    puzzleGate.open = true;
    puzzleSolved = true;
    if (puzzleGate.body) {
      puzzleGate.body.destroy();
      puzzleGate.body = null;
    }
    for (let i = dynamicSolids.length - 1; i >= 0; i -= 1) {
      if (dynamicSolids[i].gate) {
        dynamicSolids.splice(i, 1);
      }
    }
    playSound("solved");
    if (activeFloor === 3) {
      clearSpeech();
    }
    const gateX = puzzleGate.x == null ? F2_GATE_X + 16 : puzzleGate.x + puzzleGate.w / 2;
    floatText(scene, gateX, GROUND_TOP - 180, activeFloor === 3 ? "Cell open!" : "Lock open!", "#ffe08a", 20);
    const bits = [puzzleGate.visual, puzzleGate.bar, puzzleGate.label];
    scene.tweens.add({
      targets: bits,
      y: "-=280",
      alpha: 0,
      duration: 520,
      onComplete: function () {
        for (let i = 0; i < bits.length; i += 1) {
          if (bits[i]) {
            bits[i].setVisible(false);
          }
        }
      }
    });
    for (let i = 0; i < 8; i += 1) {
      const spark = scene.add.circle(gateX, GROUND_TOP - 48 - i * 6, 4, i % 2 ? 0xf0c14a : 0x8be9ff, 0.95);
      spark.setDepth(12);
      scene.tweens.add({
        targets: spark,
        y: spark.y - 90,
        x: spark.x + (i - 3.5) * 14,
        alpha: 0,
        duration: 560,
        onComplete: function () {
          spark.destroy();
        }
      });
    }
  }

  function resolveSwitch(sw) {
    if (!sw || sw.lit || puzzleSolved) {
      return;
    }
    const expect = puzzleOrder[puzzleProgress];
    if (sw.id === expect) {
      lightSwitch(sw);
      puzzleProgress += 1;
      playSound("switch");
      if (puzzleProgress >= puzzleOrder.length) {
        openPuzzleGate(sw.gear.scene);
      }
      return;
    }
    for (let i = 0; i < gearSwitches.length; i += 1) {
      dimSwitch(gearSwitches[i]);
    }
    puzzleProgress = 0;
    playSound("buzz");
    const line = SWITCH_WRONG_LINES[Math.floor(Math.random() * SWITCH_WRONG_LINES.length)];
    showSpeech(sw.gear.scene, sw.x, GROUND_TOP - 78, line, "above");
  }

  function punchSwitches() {
    if (activeFloor !== 2 || puzzleSolved || !gearSwitches.length) {
      return false;
    }
    for (let i = 0; i < gearSwitches.length; i += 1) {
      const sw = gearSwitches[i];
      if (punchOverlapsBox(sw.x, GROUND_TOP - 28, 26, 28)) {
        resolveSwitch(sw);
        return true;
      }
    }
    return false;
  }

  function shotHitsSwitch(x, y) {
    if (activeFloor !== 2 || puzzleSolved || !gearSwitches.length) {
      return false;
    }
    for (let i = 0; i < gearSwitches.length; i += 1) {
      const sw = gearSwitches[i];
      if (Math.abs(x - sw.x) < 32 && Math.abs(y - (GROUND_TOP - 28)) < 32) {
        resolveSwitch(sw);
        return true;
      }
    }
    return false;
  }

  function tickSquash(delta) {
    if (squashCooldown > 0) {
      squashCooldown = Math.max(0, squashCooldown - delta);
    }
    updateLiftCrush();
  }

  function layoutChargeMeter() {
    if (!chargeMeter) {
      return;
    }
    const show = !!hasRatchet && !ended;
    chargeMeter.back.setVisible(show);
    chargeMeter.fill.setVisible(show);
    if (!show || !player) {
      return;
    }
    const ratio = ratchetCharging ? Math.max(0, Math.min(1, ratchetCharge / RATCHET_FULL_MS)) : 0;
    const x = player.x;
    const y = player.y - PLAYER_SIZE / 2 - 18;
    chargeMeter.back.setPosition(x, y);
    chargeMeter.fill.setPosition(x - 22, y);
    chargeMeter.fill.setScale(Math.max(ratio, 0.001), 1);
    chargeMeter.fill.setFillStyle(ratio >= 0.999 ? 0xffe08a : 0xf0c14a, 1);
  }

  function update(time, delta) {
    const scene = this;
    releaseStuckPointers(scene);
    const taps = playTapQueue;
    playTapQueue = [];
    for (let i = 0; i < taps.length; i += 1) {
      applyPlayTap(scene, taps[i]);
    }
    ensureMusicGraph();
    if (ended) {
      publishState(scene);
      return;
    }
    if (gamePaused) {
      swallowPausedInputs();
      paintTouchButtons();
      publishState(scene);
      return;
    }
    runElapsedMs += delta;
    if (timeLeftMs > 0) {
      timeLeftMs = Math.max(0, timeLeftMs - delta);
    }
    updateTimerHud();
    recoverPlayerWalls(delta, false);

    if (route.active) {
      driveRoute(scene, delta);
    }
    const scripted = route.active;
    const runSpeed = BASE_RUN_SPEED * VERTIXE_SPEED;
    const left = scripted ? route.holdLeft : (cursors.left.isDown || keyA.isDown || touchLeftHeld);
    const right = scripted ? route.holdRight : (cursors.right.isDown || keyD.isDown || touchRightHeld);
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
    if (player.body.velocity.y >= 0) {
      jumpIsRising = false;
    }
    const planted = feetPlanted();
    const justLanded = planted && !wasPlanted;
    wasPlanted = planted;
    if (planted) {
      coyoteTimer = COYOTE_TIME_MS;
      jumpsUsed = 0;
      jumpIsRising = false;
    } else {
      coyoteTimer = Math.max(0, coyoteTimer - delta);
    }
    const jumpPressed = scripted
      ? route.jumpTap
      : (Phaser.Input.Keyboard.JustDown(cursors.up) ||
        Phaser.Input.Keyboard.JustDown(keyW) ||
        Phaser.Input.Keyboard.JustDown(keySpace) ||
        jumpRequested);
    const jumpHeld = scripted
      ? !!route.jumpHeld
      : (cursors.up.isDown || keyW.isDown || keySpace.isDown || touchJumpHeld);
    jumpRequested = false;
    if (scripted) {
      route.jumpTap = false;
    }
    // A tap is remembered briefly, and only once. Holding does not refill it,
    // so a flicker of "ground" in the air cannot spend a second jump.
    // A button that is still down hops again on a real landing, same velocity.
    if (jumpPressed) {
      jumpBufferTimer = JUMP_BUFFER_MS;
    } else {
      jumpBufferTimer = Math.max(0, jumpBufferTimer - delta);
    }
    const bufferedHop = jumpBufferTimer > 0 && jumpsUsed === 0 && coyoteTimer > 0;
    const heldHop = jumpHeld && justLanded && jumpsUsed === 0 && !bufferedHop;
    if (bufferedHop || heldHop) {
      if (route.active && (route.phase === "air" || route.phase === "hold")) {
        route.jumpEvents = (route.jumpEvents || 0) + 1;
      }
      player.setVelocityY(JUMP_VELOCITY);
      if (player.body) {
        player.body.allowGravity = true;
      }
      jumpBufferTimer = 0;
      coyoteTimer = 0;
      jumpsUsed = 1;
      jumpIsRising = true;
      wasPlanted = false;
      playSound("jump");
    }
    const punchDown = scripted ? false : (keyF.isDown || keyShift.isDown || heldPointers.punch !== null);
    const punchPressed = scripted
      ? route.punchTap
      : (Phaser.Input.Keyboard.JustDown(keyF) ||
        Phaser.Input.Keyboard.JustDown(keyShift) ||
        punchRequested);
    punchRequested = false;
    if (scripted) {
      route.punchTap = false;
    }
    if (punchTimer > 0) {
      punchTimer = Math.max(0, punchTimer - delta);
    }
    if (punchCooldown > 0) {
      punchCooldown = Math.max(0, punchCooldown - delta);
    }
    if (hasRatchet) {
      if (scripted && punchPressed && punchCooldown <= 0 && punchTimer <= 0) {
        startRatchetSwing(0);
      } else {
        updateRatchet(punchDown, delta);
      }
    } else if (punchPressed && punchCooldown <= 0) {
      startPunch();
    }
    if (fireCooldown > 0) {
      fireCooldown = Math.max(0, fireCooldown - delta);
    }
    if (keyE.isDown || touchFireHeld) {
      tryFire(scene);
    }
    updateShots(delta);
    updateCheckpoints();

    let i = 0;
    while (i < rookies.length) {
      const rookie = rookies[i];
      if (rookie.state === "down") {
        if (updateDefeat(rookie, delta)) {
          if (rookie.canRespawn) {
            hideRookie(rookie);
          } else {
            destroyRookie(rookie);
            rookies.splice(i, 1);
            continue;
          }
        }
      } else if (rookie.state === "wait") {
        if (rookie.wait > 0) {
          rookie.wait -= delta;
        }
        if (rookie.wait <= 0 && !playerNearSpawn(rookie) && !spawnBlockedBySafety(rookie)) {
          reviveRookie(rookie);
        }
      } else {
        updateRookie(rookie, delta);
      }
      i += 1;
    }

    const hit = squaresTouch();
    if (hit) {
      hurt(hit.x, hit.damage);
    }
    updatePickups(time);
    updateSpikes(delta);
    updateHangingSpikes(delta);
    updatePanels(scene, delta);
    tickSquash(delta);
    updateKitten(scene, delta);
    updatePerch(scene, delta);
    tryStartBoss(scene);
    updateBoss(scene, delta, time);
    updateBlockster(time, delta);

    applyFallGravity();
    if (player.y > GROUND_TOP + 80) {
      respawnPlayer();
    }
    if (regenDelay > 0) {
      regenDelay = Math.max(0, regenDelay - delta);
    } else if (health > 0 && health < MAX_HEALTH) {
      regenBank += REGEN_PER_SECOND * delta / 1000;
      if (regenBank >= 1) {
        const whole = Math.floor(regenBank);
        regenBank -= whole;
        heal(whole);
      }
    }
    if (invincibleTimer > 0) {
      invincibleTimer = Math.max(0, invincibleTimer - delta);
    }
    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - delta);
    }
    placeFists(delta, onGround());
    layoutChargeMeter();
    const blink = flashTimer > 0 && Math.floor(time / FLASH_MS) % 2 === 0;
    const alpha = blink ? 0.28 : 1;
    player.setAlpha(alpha);
    leftFist.setAlpha(alpha);
    rightFist.setAlpha(alpha);
    if (heldGun) {
      heldGun.setAlpha(alpha);
    }
    paintTouchButtons();
    if (playerInLift()) {
      showEnding(scene);
    }
    recoverPlayerWalls(delta, true);
    if (checkpointSafeMs > 0) {
      checkpointSafeMs = Math.max(0, checkpointSafeMs - delta);
    }
    publishState(scene);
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
      const reach = (PUNCH_REACH + (hasRatchet ? RATCHET_BONUS_REACH * swingRatio : 0)) * extend;
      if (punchFacing < 0) {
        leftX -= reach;
        leftFist.setScale(1 + 0.35 * extend);
        leftFist.setFillStyle(hasRatchet ? 0xf0c14a : 0xffffff, 1);
        leftFist.setDepth(9);
        rightFist.setDepth(7);
      } else {
        rightX += reach;
        rightFist.setScale(1 + 0.35 * extend);
        rightFist.setFillStyle(hasRatchet ? 0xf0c14a : 0xffffff, 1);
        rightFist.setDepth(9);
        leftFist.setDepth(7);
      }
    } else {
      leftFist.setDepth(7);
      rightFist.setDepth(7);
    }
    leftFist.setPosition(leftX, y + bob);
    rightFist.setPosition(rightX, y - bob);
    const punching = punchTimer > 0;
    if ((hasGun || hasPlasma) && !punching && !ratchetCharging) {
      const frontLeft = facing < 0;
      leftFist.setVisible(!frontLeft);
      rightFist.setVisible(frontLeft);
      heldGun.setVisible(true);
      heldGun.setTexture(hasPlasma ? "plasma-icon" : "gun-icon");
      if (hasPlasma && fireCooldown > 0) {
        heldGun.setTint(0x6a6240);
      } else {
        heldGun.clearTint();
      }
      heldGun.setFlipX(frontLeft);
      if (frontLeft) {
        heldGun.setPosition(leftX, y + bob);
      } else {
        heldGun.setPosition(rightX, y - bob);
      }
    } else {
      leftFist.setVisible(true);
      rightFist.setVisible(true);
      if (heldGun) {
        heldGun.setVisible(false);
      }
    }
    if (heldRatchet) {
      const showRatchet = hasRatchet && (ratchetCharging || punching);
      heldRatchet.setVisible(showRatchet);
      if (showRatchet) {
        const dir = punching ? punchFacing : facing;
        const grow = ratchetCharging ? ratchetCharge / RATCHET_FULL_MS : swingRatio;
        heldRatchet.setScale(1 + grow * 0.85);
        heldRatchet.setFlipX(dir < 0);
        heldRatchet.setPosition(dir < 0 ? leftX : rightX, y);
        heldRatchet.setDepth(10);
      }
    }
    shadow.setPosition(player.x, player.y + PLAYER_SIZE / 2 + 3);
    shadow.setScale(grounded ? 1 : 0.55, grounded ? 1 : 0.7);
    shadow.setAlpha(grounded ? 0.4 : 0.16);
  }

  const HOW_TO_PLAY_TEXT = [
    "Move: Arrow keys, or A and D",
    "Jump: Up, W, or Space. Tap once. Hold to hop again each landing.",
    "Punch: Shift or F. A punch also opens file cabinets.",
    "Gear Ratchet (Floor 2): hold F to charge, release to swing.",
    "Fire the Black Cube Gun: hold E",
    "Plasma Gun (Floor 3): unlimited yellow bolts, 2 seconds apart.",
    "Pause: P or Esc",
    "Mute sound effects: M",
    "Music on or off: N",
    "Show or hide touch controls: T",
    "Touch screen: Left, Right, Punch, Jump, and Fire."
  ].join("\n");

  let titleUi = null;
  let titleTaps = [];
  let playTapQueue = [];

  function drawTitleBackdrop(scene) {
    const g = scene.add.graphics();
    g.setDepth(0);
    g.fillStyle(0x121722, 1);
    g.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    g.fillStyle(0x0c1018, 1);
    for (let x = 0; x < VIEW_WIDTH; x += 240) {
      g.fillRect(x, 0, 12, VIEW_HEIGHT);
    }
    g.fillStyle(0x8be9ff, 0.16);
    g.fillRect(0, VIEW_HEIGHT - 8, VIEW_WIDTH, 8);
  }

  function addWordmark(scene, y) {
    const size = "68px";
    function part(text, color) {
      return scene.add.text(0, y, text, {
        fontFamily: FONT,
        fontSize: size,
        fontStyle: "bold",
        color: color,
        stroke: "#10141e",
        strokeThickness: 8
      });
    }
    const verti = part("Verti", "#f4f6fb");
    const xMark = part("X", "#8be9ff");
    const e = part("e", "#f4f6fb");
    const width = verti.width + xMark.width + e.width;
    const start = VIEW_WIDTH / 2 - width / 2;
    verti.setPosition(start, y);
    xMark.setPosition(start + verti.width, y);
    e.setPosition(start + verti.width + xMark.width, y);
    verti.setDepth(2);
    xMark.setDepth(2);
    e.setDepth(2);
    verti.setName("title-verti");
    xMark.setName("title-x");
    e.setName("title-e");
    const sub = scene.add.text(VIEW_WIDTH / 2, y + 78, "Escape from the Cube Conspiracy", {
      fontFamily: FONT,
      fontSize: "26px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 4
    });
    sub.setOrigin(0.5, 0);
    sub.setDepth(2);
    sub.setName("title-sub");
    return [verti, xMark, e, sub];
  }

  function preloadTitle() {
    const scene = this;
    drawTitleBackdrop(scene);
    scene.titleWordmark = addWordmark(scene, 36);
    const barW = 400;
    const barY = 430;
    const left = VIEW_WIDTH / 2 - barW / 2;
    const back = scene.add.rectangle(VIEW_WIDTH / 2, barY, barW + 16, 22, 0x141820, 1);
    back.setStrokeStyle(3, 0xd5deea, 0.95);
    back.setDepth(6);
    back.setName("load-bar-back");
    const fill = scene.add.rectangle(left, barY, 8, 12, 0x8be9ff, 1);
    fill.setOrigin(0, 0.5);
    fill.setDepth(7);
    fill.setName("load-bar-fill");
    const label = scene.add.text(VIEW_WIDTH / 2, barY + 28, "Loading 0%", {
      fontFamily: FONT,
      fontSize: "16px",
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

  function setMenuNode(node, on) {
    if (!node || !node.setVisible) {
      return;
    }
    if (!node.getData || !node.getData("menuHit")) {
      node.setVisible(on);
      return;
    }
    setHitLive(node, on, true);
  }

  function setMenuGroup(nodes, on) {
    if (!nodes) {
      return;
    }
    for (let i = 0; i < nodes.length; i += 1) {
      setMenuNode(nodes[i], on);
    }
  }

  function paintTitleSelection() {
    if (!titleUi) {
      return;
    }
    const choices = titleUi.choices || [];
    for (let i = 0; i < choices.length; i += 1) {
      const choice = choices[i];
      const selected = i === titleUi.index;
      if (choice.kind === "locked") {
        choice.button.setFillStyle(0x141820, 1);
        choice.button.setStrokeStyle(selected ? 4 : 2, 0x5a6578, 1);
        choice.text.setColor("#8b93a3");
        continue;
      }
      choice.button.setFillStyle(selected ? 0x8be9ff : 0x141820, 1);
      choice.button.setStrokeStyle(selected ? 4 : 2, selected ? 0xf4f6fb : 0x8be9ff, 1);
      choice.text.setColor(selected ? "#102028" : "#f4f6fb");
    }
  }

  function makeChoiceButton(scene, x, y, w, h, label, name) {
    const button = scene.add.rectangle(x, y, w, h, 0x141820, 1);
    button.setStrokeStyle(2, 0x8be9ff, 1);
    button.setDepth(8);
    button.setName(name);
    button.setData("menuHit", true);
    button.setData("menuHand", true);
    const text = scene.add.text(x, y, label, {
      fontFamily: FONT,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#f4f6fb"
    });
    text.setOrigin(0.5);
    text.setDepth(9);
    text.setName(name + "-label");
    return { button: button, text: text };
  }

  function wireChoice(scene, choice, index, listName) {
    choice.button.on("pointerover", function () {
      if (!titleUi || titleUi.listName !== listName) {
        return;
      }
      titleUi.index = index;
      paintTitleSelection();
    });
    // Release, not press. Hiding the button on press swallows the mouse-up
    // and the next click never lands.
    choice.button.on("pointerup", function (pointer) {
      if (!choice.button.visible || !titleUi || titleUi.listName !== listName) {
        return;
      }
      if (!pointer.wasTouch && pointer.button !== 0) {
        return;
      }
      titleUi.index = index;
      paintTitleSelection();
      activateTitleChoice(scene);
    });
  }

  function refreshLevelButtons() {
    if (!titleUi || !titleUi.levelChoices || titleUi.levelChoices.length < 2) {
      return;
    }
    const unlocked = readUnlocked();
    const floor2 = titleUi.levelChoices[1];
    const open2 = unlocked >= 2;
    floor2.kind = open2 ? "floor" : "locked";
    floor2.floorId = 2;
    floor2.text.setText(open2 ? "Floor 2: Factory" : "Floor 2: Factory (Locked)");
    if (titleUi.levelChoices.length >= 4) {
      const floor3 = titleUi.levelChoices[2];
      const open3 = unlocked >= 3;
      floor3.kind = open3 ? "floor" : "locked";
      floor3.floorId = 3;
      floor3.text.setText(open3 ? "Floor 3: Power Core" : "Floor 3: Power Core (Locked)");
    }
    if (titleUi.levelNodes && titleUi.levelNodes[1] && titleUi.levelNodes[1].setText) {
      const note = unlocked >= 3 ? "Choose a floor." : unlocked >= 2 ? "Beat Floor 2 to unlock the Power Core." : "Beat Floor 1 to unlock the Factory.";
      titleUi.levelNodes[1].setText(note);
    }
  }

  function refreshSettingsText() {
    const rows = titleUi.settingChoices;
    rows[0].text.setText("Music: " + (musicOn ? "On" : "Off"));
    rows[1].text.setText("Sound effects: " + (!muted ? "On" : "Off"));
    rows[2].text.setText("Touch controls: " + (touchOn ? "On" : "Off"));
  }

  function clearTitleBoardRows() {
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
    setMenuGroup(titleUi.wordmark, menu);
    setMenuGroup(titleUi.menuNodes, menu);
    setMenuGroup(titleUi.howNodes, mode === "how");
    setMenuGroup(titleUi.levelNodes, mode === "levels");
    setMenuGroup(titleUi.settingsNodes, mode === "settings");
    setMenuGroup(titleUi.creditsNodes, mode === "credits");
    setMenuGroup(titleUi.boardChrome, mode === "board");
    if (mode === "board") {
      clearTitleBoardRows();
      titleUi.boardRows = addBoardRows(scene, 250, 150, 8);
    } else {
      clearTitleBoardRows();
    }
    if (mode === "menu") {
      titleUi.choices = titleUi.menuChoices;
      titleUi.listName = "menu";
    } else if (mode === "levels") {
      refreshLevelButtons();
      titleUi.choices = titleUi.levelChoices;
      titleUi.listName = "levels";
    } else if (mode === "settings") {
      refreshSettingsText();
      titleUi.choices = titleUi.settingChoices;
      titleUi.listName = "settings";
    } else if (mode === "how") {
      titleUi.choices = titleUi.howChoices;
      titleUi.listName = "how";
    } else if (mode === "credits") {
      titleUi.choices = titleUi.creditChoices;
      titleUi.listName = "credits";
    } else {
      titleUi.choices = titleUi.boardChoices;
      titleUi.listName = "board";
    }
    paintTitleSelection();
  }

  function activateTitleChoice(scene) {
    const choice = titleUi.choices[titleUi.index];
    if (!choice) {
      return;
    }
    if (choice.kind === "start") {
      activeFloor = 1;
      unlockAudio();
      scene.scene.start("Play");
      return;
    }
    if (choice.kind === "floor") {
      if (choice.floorId > readUnlocked()) {
        return;
      }
      activeFloor = choice.floorId;
      unlockAudio();
      scene.scene.start("Play");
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
    if (choice.kind === "back") {
      showTitleMode(scene, "menu");
    }
  }

  function panelHeading(scene, label, name) {
    const text = scene.add.text(VIEW_WIDTH / 2, 48, label, {
      fontFamily: FONT,
      fontSize: "36px",
      fontStyle: "bold",
      color: "#f4f6fb",
      stroke: "#10141e",
      strokeThickness: 5
    });
    text.setOrigin(0.5);
    text.setDepth(8);
    text.setName(name);
    return text;
  }

  function panelBody(scene, y, copy, name) {
    const text = scene.add.text(VIEW_WIDTH / 2, y, copy, {
      fontFamily: FONT,
      fontSize: "20px",
      color: "#f4f6fb",
      align: "center",
      lineSpacing: 8
    });
    text.setOrigin(0.5, 0);
    text.setDepth(8);
    text.setName(name);
    return text;
  }

  function ensureTouchSetting(scene) {
    if (touchOn !== null) {
      return;
    }
    const pref = readTouchPref();
    if (pref === "on" || pref === "off") {
      touchOn = pref === "on";
    } else {
      touchOn = deviceHasTouch(scene);
    }
  }

  function createTitle() {
    const scene = this;
    syncSettingsFromStorage();
    ensureTouchSetting(scene);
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

    titleUi = {
      mode: "menu",
      index: 0,
      listName: "menu",
      choices: [],
      wordmark: scene.titleWordmark || [],
      menuNodes: [],
      menuChoices: [],
      howNodes: [],
      howChoices: [],
      levelNodes: [],
      levelChoices: [],
      settingsNodes: [],
      settingChoices: [],
      creditsNodes: [],
      creditChoices: [],
      boardChrome: [],
      boardChoices: [],
      boardRows: []
    };
    scene.titleUi = titleUi;

    const codes = Phaser.Input.Keyboard.KeyCodes;
    scene.titleKeys = {
      up: scene.input.keyboard.addKey(codes.UP),
      down: scene.input.keyboard.addKey(codes.DOWN),
      left: scene.input.keyboard.addKey(codes.LEFT),
      right: scene.input.keyboard.addKey(codes.RIGHT),
      w: scene.input.keyboard.addKey(codes.W),
      a: scene.input.keyboard.addKey(codes.A),
      s: scene.input.keyboard.addKey(codes.S),
      d: scene.input.keyboard.addKey(codes.D),
      enter: scene.input.keyboard.addKey(codes.ENTER),
      space: scene.input.keyboard.addKey(codes.SPACE),
      esc: scene.input.keyboard.addKey(codes.ESC)
    };
    scene.input.keyboard.addCapture([
      codes.UP, codes.DOWN, codes.LEFT, codes.RIGHT,
      codes.W, codes.A, codes.S, codes.D,
      codes.SPACE, codes.ENTER, codes.ESC
    ]);
    titleTaps = [];
    scene.input.keyboard.on("keydown", onTitleKeyDown);
    scene.input.on("pointerdown", unlockAudio);

    const menuSpecs = [
      { id: "menu-start", label: "Start", kind: "start" },
      { id: "menu-levels", label: "Level Select", kind: "mode", mode: "levels" },
      { id: "menu-how", label: "How to Play", kind: "mode", mode: "how" },
      { id: "menu-settings", label: "Settings", kind: "mode", mode: "settings" },
      { id: "menu-board", label: "Leaderboard", kind: "mode", mode: "board" },
      { id: "menu-credits", label: "Credits", kind: "mode", mode: "credits" }
    ];
    for (let i = 0; i < menuSpecs.length; i += 1) {
      const spec = menuSpecs[i];
      const y = 176 + i * 50;
      const choice = makeChoiceButton(scene, VIEW_WIDTH / 2, y, 320, 46, spec.label, spec.id);
      choice.kind = spec.kind;
      choice.mode = spec.mode;
      wireChoice(scene, choice, i, "menu");
      titleUi.menuChoices.push(choice);
      titleUi.menuNodes.push(choice.button, choice.text);
    }
    const hint = scene.add.text(VIEW_WIDTH / 2, 500, "Arrow keys or W and S to move. Enter or click to choose.", {
      fontFamily: FONT,
      fontSize: "16px",
      color: "#c9d4e4"
    });
    hint.setOrigin(0.5);
    hint.setDepth(8);
    hint.setName("menu-hint");
    titleUi.menuNodes.push(hint);

    const howHeading = panelHeading(scene, "How to Play", "how-heading");
    const howBody = panelBody(scene, 110, HOW_TO_PLAY_TEXT, "how-body");
    const howBack = makeChoiceButton(scene, VIEW_WIDTH / 2, 470, 200, 48, "Back", "back-how");
    howBack.kind = "back";
    wireChoice(scene, howBack, 0, "how");
    titleUi.howChoices = [howBack];
    titleUi.howNodes = [howHeading, howBody, howBack.button, howBack.text];

    const levelHeading = panelHeading(scene, "Level Select", "levels-heading");
    const levelNote = panelBody(scene, 118, "Beat a floor to unlock the next one.", "levels-note");
    const floor1 = makeChoiceButton(scene, VIEW_WIDTH / 2, 220, 460, 56, "Floor 1: Lobby Laboratory", "level-floor-1");
    floor1.kind = "floor";
    floor1.floorId = 1;
    wireChoice(scene, floor1, 0, "levels");
    const floor2 = makeChoiceButton(scene, VIEW_WIDTH / 2, 292, 460, 52, "Floor 2: Factory (Locked)", "level-floor-2");
    floor2.kind = "locked";
    floor2.floorId = 2;
    wireChoice(scene, floor2, 1, "levels");
    const floor3 = makeChoiceButton(scene, VIEW_WIDTH / 2, 356, 460, 52, "Floor 3: Power Core (Locked)", "level-floor-3");
    floor3.kind = "locked";
    floor3.floorId = 3;
    wireChoice(scene, floor3, 2, "levels");
    const levelBack = makeChoiceButton(scene, VIEW_WIDTH / 2, 440, 200, 48, "Back", "back-levels");
    levelBack.kind = "back";
    wireChoice(scene, levelBack, 3, "levels");
    titleUi.levelChoices = [floor1, floor2, floor3, levelBack];
    titleUi.levelNodes = [
      levelHeading, levelNote,
      floor1.button, floor1.text,
      floor2.button, floor2.text,
      floor3.button, floor3.text,
      levelBack.button, levelBack.text
    ];
    refreshLevelButtons();

    const settingsHeading = panelHeading(scene, "Settings", "settings-heading");
    const settingSpecs = [
      {
        id: "setting-music",
        label: "Music: On",
        toggle: function () {
          applyMusicSetting(!musicOn);
        }
      },
      {
        id: "setting-sfx",
        label: "Sound effects: On",
        toggle: function () {
          applySfxSetting(muted);
        }
      },
      {
        id: "setting-touch",
        label: "Touch controls: On",
        toggle: function () {
          applyTouchSetting(!touchOn);
        }
      }
    ];
    const settingNodes = [settingsHeading];
    for (let i = 0; i < settingSpecs.length; i += 1) {
      const spec = settingSpecs[i];
      const choice = makeChoiceButton(scene, VIEW_WIDTH / 2, 170 + i * 72, 520, 56, spec.label, spec.id + "-button");
      choice.kind = "toggle";
      choice.toggle = spec.toggle;
      choice.text.setName(spec.id);
      wireChoice(scene, choice, i, "settings");
      titleUi.settingChoices.push(choice);
      settingNodes.push(choice.button, choice.text);
    }
    const settingsBack = makeChoiceButton(scene, VIEW_WIDTH / 2, 430, 200, 48, "Back", "back-settings");
    settingsBack.kind = "back";
    wireChoice(scene, settingsBack, settingSpecs.length, "settings");
    titleUi.settingChoices.push(settingsBack);
    settingNodes.push(settingsBack.button, settingsBack.text);
    titleUi.settingsNodes = settingNodes;
    refreshSettingsText();

    const creditsHeading = panelHeading(scene, "Credits", "credits-heading");
    const creditsBody = panelBody(
      scene,
      160,
      "Game design by the VertiXe Team\n\nBuilt with Phaser",
      "credits-body"
    );
    const creditsBack = makeChoiceButton(scene, VIEW_WIDTH / 2, 360, 200, 48, "Back", "back-credits");
    creditsBack.kind = "back";
    wireChoice(scene, creditsBack, 0, "credits");
    titleUi.creditChoices = [creditsBack];
    titleUi.creditsNodes = [creditsHeading, creditsBody, creditsBack.button, creditsBack.text];
    if (scene.textures.exists("hen-sit")) {
      const cameo = scene.add.image(860, 450, "hen-sit");
      cameo.setDisplaySize(70, 104);
      cameo.setDepth(8);
      cameo.setName("credits-kitten");
      cameo.setData("menuHit", true);
      cameo.setData("menuHand", true);
      cameo.on("pointerover", function () {
        if (scene.textures.exists("hen-run")) {
          cameo.setTexture("hen-run");
          cameo.setDisplaySize(110, 70);
        }
      });
      cameo.on("pointerout", function () {
        cameo.setTexture("hen-sit");
        cameo.setDisplaySize(70, 104);
      });
      titleUi.creditsNodes.push(cameo);
    }

    const boardHeading = panelHeading(scene, "Leaderboard", "board-heading");
    const boardBack = makeChoiceButton(scene, VIEW_WIDTH / 2, 490, 200, 48, "Back", "back-board");
    boardBack.kind = "back";
    wireChoice(scene, boardBack, 0, "board");
    titleUi.boardChoices = [boardBack];
    titleUi.boardChrome = [boardHeading, boardBack.button, boardBack.text];

    showTitleMode(scene, "menu");
  }

  function onTitleKeyDown(event) {
    unlockAudio();
    if (!titleUi || event.repeat) {
      return;
    }
    const key = event.key || "";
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
      titleTaps.push("back");
    }
  }

  function applyTitleTap(scene, tap) {
    if (!titleUi) {
      return;
    }
    if (tap === "back") {
      if (titleUi.mode !== "menu") {
        showTitleMode(scene, "menu");
      }
      return;
    }
    const count = titleUi.choices.length;
    if (!count) {
      return;
    }
    if (tap === "up") {
      titleUi.index = (titleUi.index - 1 + count) % count;
      paintTitleSelection();
      return;
    }
    if (tap === "down") {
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
    if (tap === "go") {
      activateTitleChoice(scene);
    }
  }

  function updateTitle() {
    const scene = this;
    if (!titleUi) {
      return;
    }
    const taps = titleTaps;
    titleTaps = [];
    for (let i = 0; i < taps.length; i += 1) {
      applyTitleTap(scene, taps[i]);
    }
  }

  // Headless checks open the game with ?test=1. Players do not see this.
  function jumpProfile() {
    const dt = 1 / 60;
    const speed = BASE_RUN_SPEED * VERTIXE_SPEED;
    let vy = JUMP_VELOCITY;
    let y = 0;
    let x = 0;
    let bodyG = 0;
    let peak = 0;
    let t = 0;
    const samples = [];
    for (let i = 0; i < 180; i += 1) {
      vy += (GRAVITY + bodyG) * dt;
      if (vy > MAX_FALL_SPEED) {
        vy = MAX_FALL_SPEED;
      }
      if (vy < -4000) {
        vy = -4000;
      }
      y += vy * dt;
      x += speed * dt;
      t += dt;
      const h = -y;
      if (h > peak) {
        peak = h;
      }
      samples.push(h);
      bodyG = vy > 0 ? FALL_GRAVITY - GRAVITY : 0;
      if (i > 3 && y >= 0) {
        break;
      }
    }
    return {
      height: peak,
      airMs: t * 1000,
      runDistance: x,
      samples: samples,
      dt: dt,
      maxRise: peak - 6,
      maxGap: x - 18
    };
  }

  function timeToClear(profile, height) {
    if (height > profile.maxRise) {
      return null;
    }
    for (let i = 0; i < profile.samples.length; i += 1) {
      if (profile.samples[i] >= height) {
        return (i + 1) * profile.dt;
      }
    }
    return null;
  }

  function subtractIntervals(intervals, cut0, cut1) {
    const next = [];
    for (let i = 0; i < intervals.length; i += 1) {
      const a = intervals[i][0];
      const b = intervals[i][1];
      if (cut1 <= a || cut0 >= b) {
        next.push([a, b]);
        continue;
      }
      if (cut0 > a) {
        next.push([a, Math.min(cut0, b)]);
      }
      if (cut1 < b) {
        next.push([Math.max(cut1, a), b]);
      }
    }
    return next;
  }

  function walkableSegments() {
    const segs = [];
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      let intervals = [[solid.x, solid.x + solid.w]];
      for (let j = 0; j < SOLIDS.length; j += 1) {
        if (i === j) {
          continue;
        }
        const other = SOLIDS[j];
        if (!(other.y < solid.y - 1 && other.y + other.h >= solid.y - 0.5)) {
          continue;
        }
        intervals = subtractIntervals(intervals, other.x, other.x + other.w);
      }
      for (let k = 0; k < intervals.length; k += 1) {
        const a = intervals[k][0];
        const b = intervals[k][1];
        if (b - a >= 30) {
          segs.push({ x0: a, x1: b, top: solid.y });
        }
      }
    }
    return segs;
  }

  function segmentsTouch(a, b, profile) {
    const rise = a.top - b.top;
    if (rise > profile.maxRise) {
      return false;
    }
    const gapRight = b.x0 - a.x1;
    const gapLeft = a.x0 - b.x1;
    if (gapRight <= 8 && gapLeft <= 8) {
      if (rise > 8 && a.x1 - a.x0 < 36) {
        return false;
      }
      return true;
    }
    const gap = gapRight > 0 ? gapRight : gapLeft;
    return gap <= profile.maxGap && rise <= profile.maxRise;
  }

  function reachSegments(profile) {
    const segs = walkableSegments();
    const reach = [];
    for (let i = 0; i < segs.length; i += 1) {
      reach.push(false);
    }
    const queue = [];
    for (let i = 0; i < segs.length; i += 1) {
      const seg = segs[i];
      if (Math.abs(seg.top - GROUND_TOP) <= 4 && seg.x0 <= START_X && seg.x1 >= START_X) {
        reach[i] = true;
        queue.push(i);
      }
    }
    let guard = 0;
    while (queue.length && guard < 4000) {
      guard += 1;
      const i = queue.pop();
      for (let j = 0; j < segs.length; j += 1) {
        if (reach[j]) {
          continue;
        }
        if (segmentsTouch(segs[i], segs[j], profile)) {
          reach[j] = true;
          queue.push(j);
        }
      }
      if (!queue.length && activeFloor === 2 && f2Built) {
        for (let n = 0; n < f2Built.lifts.length; n += 1) {
          const lift = f2Built.lifts[n];
          const lx0 = lift.x - lift.w / 2;
          const lx1 = lift.x + lift.w / 2;
          let lowOk = false;
          for (let s = 0; s < segs.length; s += 1) {
            if (!reach[s] || Math.abs(segs[s].top - lift.low) > 16) {
              continue;
            }
            const overlap = Math.min(segs[s].x1, lx1) - Math.max(segs[s].x0, lx0);
            if (overlap >= 24) {
              lowOk = true;
            }
          }
          if (!lowOk) {
            continue;
          }
          for (let s = 0; s < segs.length; s += 1) {
            if (reach[s] || Math.abs(segs[s].top - lift.high) > 16) {
              continue;
            }
            const overlap = Math.min(segs[s].x1, lx1) - Math.max(segs[s].x0, lx0);
            if (overlap >= 36) {
              reach[s] = true;
              queue.push(s);
            }
          }
        }
      }
    }
    return { segs: segs, reach: reach };
  }

  function standClear(x, top) {
    const left = x - PLAYER_SIZE / 2 + 2;
    const right = x + PLAYER_SIZE / 2 - 2;
    const head = top - PLAYER_SIZE + 4;
    const foot = top - 2;
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (right <= solid.x || left >= solid.x + solid.w) {
        continue;
      }
      if (foot <= solid.y || head >= solid.y + solid.h) {
        continue;
      }
      return false;
    }
    return true;
  }

  function spotReachable(map, x, top) {
    for (let i = 0; i < map.segs.length; i += 1) {
      if (!map.reach[i]) {
        continue;
      }
      const seg = map.segs[i];
      if (Math.abs(seg.top - top) > 6) {
        continue;
      }
      if (x > seg.x0 + 12 && x < seg.x1 - 12) {
        return true;
      }
    }
    return false;
  }

  function cabinetReachable(map, cab) {
    const spots = [cab.x - 40, cab.x + 40, cab.x - 28, cab.x + 28];
    for (let s = 0; s < spots.length; s += 1) {
      const x = spots[s];
      if (!standClear(x, cab.platformTop)) {
        continue;
      }
      for (let i = 0; i < map.segs.length; i += 1) {
        if (!map.reach[i]) {
          continue;
        }
        const seg = map.segs[i];
        if (Math.abs(seg.top - cab.platformTop) > 6) {
          continue;
        }
        if (x > seg.x0 + 8 && x < seg.x1 - 8) {
          return true;
        }
      }
    }
    return false;
  }

  function rectsOverlap(a, b) {
    const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return x > 1 && y > 1;
  }

  function placementOverlaps() {
    const problems = [];
    const groundSpikes = activeFloor === 3 && f3Built ? f3Built.spikes : activeFloor === 2 && f2Built ? f2Built.spikes : [];
    for (let i = 0; i < CABINETS.length; i += 1) {
      const cab = CABINETS[i];
      const box = {
        x: cab.x - CABINET_W / 2,
        y: cab.platformTop - CABINET_H,
        w: CABINET_W,
        h: CABINET_H
      };
      for (let s = 0; s < SOLIDS.length; s += 1) {
        const solid = SOLIDS[s];
        if (Math.abs(solid.y - cab.platformTop) <= 1 && cab.x > solid.x && cab.x < solid.x + solid.w) {
          continue;
        }
        if (rectsOverlap(box, solid)) {
          problems.push("cabinet " + (i + 1) + " (" + cab.kind + ") overlaps a solid at " + solid.x + "," + solid.y);
        }
      }
      for (let g = 0; g < groundSpikes.length; g += 1) {
        const spike = groundSpikes[g];
        const spikeBox = { x: spike.x, y: GROUND_TOP - SPIKE_H, w: spike.w, h: SPIKE_H + 8 };
        if (rectsOverlap(box, spikeBox)) {
          problems.push("cabinet " + (i + 1) + " sits in a spike row at " + spike.x);
        }
      }
      for (let h = 0; h < hangingSpecs.length; h += 1) {
        const spike = hangingSpecs[h];
        if (rectsOverlap(box, spike)) {
          problems.push("cabinet " + (i + 1) + " overlaps hanging spikes");
        }
      }
    }
    for (let g = 0; g < groundSpikes.length; g += 1) {
      const spike = groundSpikes[g];
      const spikeBox = { x: spike.x, y: GROUND_TOP - SPIKE_H, w: spike.w, h: SPIKE_H };
      for (let s = 0; s < SOLIDS.length; s += 1) {
        const solid = SOLIDS[s];
        if (solid.y >= GROUND_TOP - 1) {
          continue;
        }
        if (rectsOverlap(spikeBox, solid)) {
          problems.push("spike row at " + spike.x + " overlaps a solid at " + solid.x + "," + solid.y);
        }
      }
    }
    const spots = activeFloor === 3 && f3Built ? f3Built.kittens : activeFloor === 2 && f2Built ? f2Built.kittens : [KITTEN_SPOT];
    for (let i = 0; i < spots.length; i += 1) {
      const spot = spots[i];
      const box = { x: spot.x - 22, y: spot.platformTop - 66, w: 44, h: 66 };
      for (let s = 0; s < SOLIDS.length; s += 1) {
        const solid = SOLIDS[s];
        if (solid.perch && Math.abs(solid.y - spot.platformTop) <= 1) {
          continue;
        }
        if (rectsOverlap(box, solid)) {
          problems.push("kitten " + (i + 1) + " overlaps a solid at " + solid.x + "," + solid.y);
        }
      }
      for (let g = 0; g < groundSpikes.length; g += 1) {
        const spike = groundSpikes[g];
        const spikeBox = { x: spike.x, y: GROUND_TOP - SPIKE_H, w: spike.w, h: SPIKE_H };
        if (rectsOverlap(box, spikeBox)) {
          problems.push("kitten " + (i + 1) + " sits in a spike row");
        }
      }
    }
    return problems;
  }

  function auditActiveLevel() {
    const profile = jumpProfile();
    const map = reachSegments(profile);
    const problems = [];
    let door = false;
    for (let i = 0; i < map.segs.length; i += 1) {
      if (!map.reach[i]) {
        continue;
      }
      const seg = map.segs[i];
      if (Math.abs(seg.top - GROUND_TOP) <= 8 && seg.x0 <= BOSS_DOOR_X && seg.x1 >= BOSS_DOOR_X) {
        door = true;
      }
    }
    if (!door) {
      problems.push("required path does not reach the boss door at " + BOSS_DOOR_X);
    }
    const cabinets = [];
    if (activeFloor === 2 || activeFloor === 3) {
      for (let i = 0; i < CABINETS.length; i += 1) {
        const cab = CABINETS[i];
        const ok = cabinetReachable(map, cab);
        cabinets.push({
          index: i + 1,
          kind: cab.kind,
          x: cab.x,
          top: cab.platformTop,
          ok: ok
        });
        if (!ok) {
          problems.push("cabinet " + (i + 1) + " (" + cab.kind + ") at " + cab.x + " is not punchable");
        }
      }
    }
    const kittenList = activeFloor === 3 && f3Built ? f3Built.kittens : activeFloor === 2 && f2Built ? f2Built.kittens : [KITTEN_SPOT];
    const kittens = [];
    for (let i = 0; i < kittenList.length; i += 1) {
      const spot = kittenList[i];
      const ok = spotReachable(map, spot.x, spot.platformTop);
      kittens.push({ index: i + 1, x: spot.x, top: spot.platformTop, ok: ok, id: spot.id || "" });
      if (!ok) {
        problems.push("kitten spot " + (i + 1) + " at " + spot.x + " y=" + spot.platformTop + " is unreachable");
      }
    }
    for (let i = 0; i < ROOKIE_SPOTS.length; i += 1) {
      const spot = ROOKIE_SPOTS[i];
      if (!spotReachable(map, spot.x, spot.platformTop)) {
        problems.push("enemy " + (i + 1) + " (" + (spot.kind || "rookie") + ") at " + spot.x + " y=" + spot.platformTop + " is unreachable");
      }
    }
    const overlaps = placementOverlaps();
    for (let i = 0; i < overlaps.length; i += 1) {
      problems.push(overlaps[i]);
    }
    const decks = [];
    for (let i = 0; i < movers.length; i += 1) {
      const body = movers[i].block.body;
      const deck = {
        w: Math.round(body.width),
        h: Math.round(body.height),
        expectW: f2Built.lifts[i].w,
        topDelta: Math.round((body.top - movers[i].top) * 10) / 10
      };
      decks.push(deck);
      if (Math.abs(deck.w - deck.expectW) > 4 || deck.h > 24 || deck.h < 12) {
        problems.push("gear deck " + i + " body is " + deck.w + "x" + deck.h + ", expected about " + deck.expectW + "x18");
      }
      if (Math.abs(deck.topDelta) > 3) {
        problems.push("gear deck " + i + " surface is " + deck.topDelta + "px off its body");
      }
    }
    return {
      floor: activeFloor,
      height: Math.round(profile.height * 10) / 10,
      airMs: Math.round(profile.airMs),
      runDistance: Math.round(profile.runDistance * 10) / 10,
      maxRise: Math.round(profile.maxRise * 10) / 10,
      maxGap: Math.round(profile.maxGap * 10) / 10,
      door: door,
      cabinets: cabinets,
      kittens: kittens,
      decks: decks,
      problems: problems
    };
  }

  function buildRouteGoals() {
    if (activeFloor === 3) {
      return [
        { kind: "cabinet", index: 1 },
        { kind: "cabinet", index: 3 },
        { kind: "cabinet", index: 8 },
        { kind: "boss" }
      ];
    }
    if (activeFloor !== 2) {
      return [{ kind: "boss" }];
    }
    return [
      { kind: "cabinet", index: 2 },
      { kind: "cabinet", index: 4 },
      { kind: "kitten", index: 0 },
      { kind: "kitten", index: 1 },
      { kind: "cabinet", index: 6 },
      { kind: "kitten", index: 2 },
      { kind: "kitten", index: 3 },
      { kind: "cabinet", index: 10 },
      { kind: "kitten", index: 4 },
      { kind: "boss" }
    ];
  }

  function placeRouteKitten(index) {
    if (!f2Built || !kitten || !kitten.sprite) {
      return;
    }
    const spot = f2Built.kittens[index];
    kitten.state = "sit";
    kitten.timer = 0;
    kitten.perchId = spot.id;
    kitten.baseY = spot.platformTop;
    kitten.sprite.setVisible(true);
    kitten.sprite.setAlpha(1);
    kitten.sprite.setPosition(spot.x, spot.platformTop);
    if (kitten.shadow) {
      kitten.shadow.setVisible(true);
      kitten.shadow.setAlpha(0.35);
      kitten.shadow.setPosition(spot.x, spot.platformTop + 2);
    }
  }

  function supportAtX(x, feet) {
    for (let i = 0; i < SOLIDS.length; i += 1) {
      const solid = SOLIDS[i];
      if (x <= solid.x + 1 || x >= solid.x + solid.w - 1) {
        continue;
      }
      if (Math.abs(solid.y - feet) <= 14) {
        return true;
      }
      if (feet > solid.y + 4 && feet < solid.y + solid.h) {
        return true;
      }
    }
    return false;
  }

  function nearestWall(sign, profile) {
    const feet = player.body.bottom;
    const lead = sign > 0 ? player.body.right : player.body.left;
    let best = null;
    const lists = [SOLIDS, dynamicSolids];
    for (let n = 0; n < lists.length; n += 1) {
      const list = lists[n];
      for (let i = 0; i < list.length; i += 1) {
        const solid = list[i];
        if (solid.oneWay) {
          continue;
        }
        const face = sign > 0 ? solid.x : solid.x + solid.w;
        const gap = sign > 0 ? face - lead : lead - face;
        if (gap < -2 || gap > 150) {
          continue;
        }
        const wallH = feet - solid.y;
        if (wallH < 12 || solid.y + solid.h < feet - 6) {
          continue;
        }
        const t = timeToClear(profile, wallH);
        if (t === null) {
          continue;
        }
        const target = BASE_RUN_SPEED * VERTIXE_SPEED * t + 12;
        if (!best || gap < best.gap) {
          best = { gap: gap, target: target, wallH: wallH };
        }
      }
    }
    return best;
  }

  function gapAhead(sign) {
    const feet = player.body.bottom;
    const lead = sign > 0 ? player.body.right : player.body.left;
    let lip = null;
    for (let d = 0; d <= 180; d += 4) {
      if (!supportAtX(lead + sign * d, feet)) {
        lip = d;
        break;
      }
    }
    if (lip === null) {
      return null;
    }
    let span = 0;
    for (let d = lip; d <= 240; d += 4) {
      if (supportAtX(lead + sign * d, feet)) {
        break;
      }
      span = d - lip;
    }
    return { lip: lip, span: span };
  }

  function spikeSoon() {
    if (!player || !player.body || player.body.bottom < GROUND_TOP - 28) {
      return false;
    }
    const lead = player.body.right;
    for (let i = 0; i < spikeStrips.length; i += 1) {
      const dist = spikeStrips[i].x - lead;
      if (dist < 22 && dist > -6) {
        return true;
      }
    }
    return false;
  }

  function considerJump(sign) {
    if (!route.profile || jumpsUsed > 0 || !feetPlanted()) {
      return;
    }
    const wall = nearestWall(sign, route.profile);
    if (wall && wall.gap <= wall.target + 6 && wall.gap >= wall.target - 12) {
      route.jumpTap = true;
      return;
    }
    if (wall && wall.gap >= 0 && wall.gap < wall.target - 12) {
      if (sign > 0) {
        route.holdLeft = true;
        route.holdRight = false;
      } else {
        route.holdRight = true;
        route.holdLeft = false;
      }
      return;
    }
    if (moverUnderFeet()) {
      return;
    }
    if (spikeSoon()) {
      route.jumpTap = true;
      return;
    }
    if (activeFloor === 1 && feetPlanted()) {
      const lead = sign > 0 ? player.body.right : player.body.left;
      const edges = [5080, 5948, 6800, 7688, 8680, 9412, 10612, 10952, 11268];
      for (let i = 0; i < edges.length; i += 1) {
        const dist = sign > 0 ? edges[i] - lead : lead - edges[i];
        if (dist < 18 && dist > -6) {
          route.jumpTap = true;
          return;
        }
      }
    }
    if (activeFloor === 1) {
      return;
    }
    const gap = gapAhead(sign);
    if (gap && supportAtX(player.x, player.body.bottom)) {
      const late = gap.span > 100 ? 12 : 28;
      if (gap.lip <= late) {
        route.jumpTap = true;
      }
    }
  }

  function steer(x) {
    route.holdLeft = false;
    route.holdRight = false;
    if (player.x < x - 5) {
      route.holdRight = true;
    } else if (player.x > x + 5) {
      route.holdLeft = true;
    }
  }

  function goalSpec(goal) {
    if (goal.kind === "cabinet") {
      const cab = CABINETS[goal.index];
      return { x: cab.x - 36, top: cab.platformTop, punch: goal.index };
    }
    if (goal.kind === "kitten") {
      const spot = f2Built.kittens[goal.index];
      return { x: spot.x, top: spot.platformTop, punch: null, kitten: goal.index };
    }
    return { x: ARENA_LEFT + 100, top: GROUND_TOP, punch: null };
  }

  function liftMoverFor(top, x) {
    if (!f2Built) {
      return null;
    }
    let best = -1;
    let bestD = 1e9;
    for (let i = 0; i < f2Built.lifts.length; i += 1) {
      const lift = f2Built.lifts[i];
      if (Math.abs(lift.high - top) > 24) {
        continue;
      }
      const d = Math.abs(lift.x - x);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best < 0 ? null : movers[best];
  }

  function climbToward(target) {
    const feet = player.body.bottom;
    const rise = feet - target.top;
    const dx = target.x - player.x;
    const half = target.half || 40;
    const over = Math.abs(dx) <= half - 4;
    // Over the deck and high enough to drop onto it. Releasing stops him
    // in the air, so a full jump does not carry him past a thin ledge.
    if (over && rise < 14) {
      route.holdLeft = false;
      route.holdRight = false;
      return;
    }
    const dir = dx >= 0 ? 1 : -1;
    const edge = target.x - dir * half;
    const gap = dir * (edge - player.x);
    // Under the deck already. Step back, then jump at the lip.
    if (rise > 22 && gap < 36 && feetPlanted()) {
      if (dir > 0) {
        route.holdLeft = true;
        route.holdRight = false;
      } else {
        route.holdRight = true;
        route.holdLeft = false;
      }
      return;
    }
    steer(target.x);
    if (!feetPlanted() || rise < 18) {
      return;
    }
    if (gap > 46 && gap < 84) {
      route.jumpTap = true;
    }
  }

  function nextClimbTarget(spot) {
    const feet = player.body.bottom;
    if (spot.floorTop < GROUND_TOP - 40 && feet > spot.floorTop + 36) {
      return { lift: true, top: spot.floorTop, x: spot.launchX };
    }
    const steps = spot.steps || [];
    let best = null;
    for (let i = 0; i < steps.length; i += 1) {
      const step = steps[i];
      const onIt = Math.abs(feet - step.top) < 22 && Math.abs(player.x - step.x) <= (step.half || 40);
      if (onIt) {
        continue;
      }
      if (step.top > feet - 14) {
        continue;
      }
      if (!best || step.top > best.top) {
        best = step;
      }
    }
    if (best) {
      return { lift: false, x: best.x, top: best.top, half: best.half };
    }
    return null;
  }

  function noteRouteJump() {
    const vy = player.body.velocity.y;
    const air = player.body.bottom < GROUND_TOP - 24;
    if (route.watching && route.prevVy - vy > 250) {
      route.second = true;
    }
    if (route.prevVy > -180 && vy < -500) {
      route.impulses += 1;
      route.watching = true;
    }
    if (air) {
      route.wasAir = true;
      route.peak = Math.max(route.peak, GROUND_TOP - player.body.bottom);
    }
    route.prevVy = vy;
  }

  function failRoute(why) {
    route.fail = why;
    route.done = true;
    route.active = false;
  }

  function driveRoute(scene, delta) {
    if (!player || !player.body || route.done) {
      return;
    }
    if (route.phase === "probe") {
      return;
    }
    noteRouteJump();
    route.timer += delta;
    if (route.jumpLock > 0) {
      route.jumpLock = Math.max(0, route.jumpLock - delta);
    }
    if (route.phase === "perch") {
      route.holdLeft = false;
      route.holdRight = false;
      const fell = (activePerch && activePerch.state === "gone") || (kitten && kitten.state === "gone");
      if (fell && route.timer > 400) {
        route.done = true;
        route.active = false;
        route.phase = "done";
      } else if (route.timer > 6000) {
        failRoute("ledge did not fall");
      }
      return;
    }
    if (route.phase === "air") {
      route.holdLeft = false;
      route.holdRight = false;
      if (route.timer > 120 && route.tapped === 0) {
        route.jumpTap = true;
        route.tapped = 1;
      }
      if (route.timer > 260 && route.tapped === 1) {
        route.jumpTap = true;
        route.tapped = 2;
      }
      if (route.tapped >= 1 && route.wasAir && feetPlanted() && route.timer > 700) {
        route.airImpulses = route.impulses;
        route.airSecond = route.second;
        route.airPeak = route.peak;
        route.airJumps = route.jumpEvents || 0;
        route.jumpEvents = 0;
        route.phase = "hold";
        route.timer = 0;
        route.tapped = 0;
        route.impulses = 0;
        route.watching = false;
        route.second = false;
        route.wasAir = false;
        route.peak = 0;
        route.jumpHeld = true;
      } else if (route.timer > 2500) {
        failRoute("jump test did not land");
      }
      return;
    }
    if (route.phase === "hold") {
      route.holdLeft = false;
      route.holdRight = false;
      route.jumpHeld = true;
      if (route.timer > 100 && route.tapped === 0) {
        route.jumpTap = true;
        route.tapped = 1;
      }
      if (route.tapped === 1 && route.wasAir && feetPlanted() && route.timer > 1000) {
        route.holdImpulses = route.impulses;
        route.holdJumps = route.jumpEvents || 0;
        route.jumpHeld = false;
        route.phase = "run";
        route.timer = 0;
        route.stillMs = 0;
        route.lastX = player.x;
        if (route.goals[0] && route.goals[0].kind === "kitten") {
          placeRouteKitten(route.goals[0].index);
        }
      } else if (route.timer > 2500) {
        failRoute("held jump did not land");
      }
      return;
    }
    const ridingNow = moverUnderFeet();
    if (ridingNow) {
      if (route.rideBase === null) {
        route.rideBase = ridingNow.top;
      }
      route.rideRise = Math.max(route.rideRise, route.rideBase - ridingNow.top);
      route.highWater = route.highWater == null ? ridingNow.top : Math.min(route.highWater, ridingNow.top);
      route.rideGap = Math.max(route.rideGap, Math.abs(player.body.bottom - ridingNow.top));
      if (route.rideRise > 80) {
        route.rideGapLate = Math.max(route.rideGapLate || 0, Math.abs(player.body.bottom - ridingNow.top));
        if (!route.rideSample) {
          route.rideSample = {
            feet: Math.round(player.body.bottom * 10) / 10,
            sprite: Math.round((player.y + PLAYER_SIZE / 2) * 10) / 10,
            deck: Math.round(ridingNow.top * 10) / 10,
            deckBody: Math.round(ridingNow.block.body.top * 10) / 10,
            bodyH: player.body.height,
            originY: player.displayOriginY
          };
        }
      }
      if (route.rideRise > 60) {
        route.shotLift = true;
      }
    } else if (route.rideRise < 30) {
      route.rideBase = null;
    }
    if (route.timer - (route.tracedAt || 0) > 500) {
      route.tracedAt = route.timer;
      route.trace.push(Math.round(player.x));
      if (route.trace.length > 40) {
        route.trace.shift();
      }
    }
    const goal = route.goals[route.goal];
    if (!goal) {
      failRoute("no goal");
      return;
    }
    const movedX = Math.abs(player.x - route.lastX) >= 1.2;
    const movedY = Math.abs(player.y - (route.lastY || player.y)) >= 1.2;
    if (!movedX && !movedY && Math.abs(player.body.velocity.y) < 30) {
      route.stillMs += delta;
    } else {
      route.stillMs = 0;
      route.lastX = player.x;
      route.lastY = player.y;
    }
    if (route.stillMs > 14000) {
      failRoute("stuck at " + Math.round(player.x) + " goal " + goal.kind + " " + (goal.index == null ? "" : goal.index));
      return;
    }
    if (goal.kind === "boss") {
      if (activeFloor === 3 && !puzzleSolved) {
        let target = null;
        for (let s = 0; s < powerSwitches.length; s += 1) {
          if (!!powerSwitches[s].on !== !!powerCombo[s]) {
            target = powerSwitches[s];
            break;
          }
        }
        if (!target) {
          target = { x: powerLever ? powerLever.x : F3_LEVER_X, lever: true };
        }
        steer(target.x);
        const close = Math.abs(player.x - target.x) < 36 &&
          (feetPlanted() || Math.abs(player.body.velocity.y) < 40);
        if (close) {
          route.holdLeft = false;
          route.holdRight = false;
          facing = player.x <= target.x ? 1 : -1;
          if (punchTimer <= 0 && punchCooldown <= 0) {
            route.punchTap = true;
          }
          return;
        }
        considerJump(route.holdLeft ? -1 : 1);
        return;
      }
      if (activeFloor === 2 && !puzzleSolved) {
        const expect = puzzleOrder[puzzleProgress] || puzzleOrder[0];
        let sw = null;
        for (let s = 0; s < gearSwitches.length; s += 1) {
          if (gearSwitches[s].id === expect) {
            sw = gearSwitches[s];
          }
        }
        if (!sw) {
          failRoute("missing gear switch");
          return;
        }
        steer(sw.x);
        const close = Math.abs(player.x - sw.x) < 36 &&
          (feetPlanted() || Math.abs(player.body.velocity.y) < 40);
        if (close) {
          route.holdLeft = false;
          route.holdRight = false;
          facing = player.x <= sw.x ? 1 : -1;
          if (punchTimer <= 0 && punchCooldown <= 0) {
            route.punchTap = true;
          }
          return;
        }
        considerJump(route.holdLeft ? -1 : 1);
        return;
      }
      if (!route.bossDown) {
        steer(ARENA_LEFT + 80);
        considerJump(route.holdLeft ? -1 : 1);
        if (player.x > BOSS_DOOR_X + BOSS_DOOR_W + PLAYER_SIZE) {
          beginBossDefeat(scene);
          route.bossDown = true;
          route.waitMs = 0;
          route.holdLeft = false;
          route.holdRight = false;
        }
        return;
      }
      if (!lift || !lift.open) {
        route.holdLeft = false;
        route.holdRight = false;
        route.waitMs += delta;
        if (route.waitMs > 15000) {
          failRoute("lift never opened");
        }
        return;
      }
      steer(LIFT_X + 29);
      considerJump(route.holdLeft ? -1 : 1);
      return;
    }
    if (goal.kind === "kitten") {
      const spot = activeFloor === 2 && f2Built ? f2Built.kittens[goal.index] : KITTEN_SPOT;
      const onLedge = Math.abs(player.body.bottom - spot.platformTop) < 26 &&
        Math.abs(player.x - spot.x) < 26 &&
        (feetPlanted() || Math.abs(player.body.velocity.y) < 80);
      if (onLedge) {
        route.kittenHits.push({
          index: (goal.index || 0) + 1,
          x: Math.round(player.x),
          top: Math.round(player.body.bottom)
        });
        route.holdLeft = false;
        route.holdRight = false;
        if (route.goals.length === 1) {
          route.phase = "perch";
          route.timer = 0;
          return;
        }
        route.goal += 1;
        route.stillMs = 0;
        route.exitLift = false;
        const next = route.goals[route.goal];
        if (next && next.kind === "kitten") {
          placeRouteKitten(next.index);
        }
        return;
      }
      const step = nextClimbTarget(spot);
      if (step && step.lift) {
        const deck = liftMoverFor(step.top, step.x);
        if (deck) {
          const high = deck.mid - deck.amp;
          const atTop = deck.top - high < 10;
          const riding = playerCanRide(deck);
          if (player.body.bottom > GROUND_TOP - 36) {
            route.exitLift = false;
          }
          if (riding && atTop) {
            route.exitLift = true;
          }
          steer(route.exitLift ? step.x : deck.x);
          if (!riding && !route.exitLift) {
            considerJump(route.holdLeft ? -1 : 1);
          }
          return;
        }
      }
      if (step) {
        climbToward(step);
        return;
      }
    }
    const spec = goalSpec(goal);
    const onDeck = Math.abs(player.body.bottom - spec.top) < 40;
    if (onDeck && Math.abs(player.x - spec.x) < 28 && (feetPlanted() || Math.abs(player.body.velocity.y) < 60)) {
      route.holdLeft = false;
      route.holdRight = false;
      if (spec.punch != null) {
        const cab = cabinets[spec.punch];
        if (cab && !cab.getData("opened")) {
          facing = player.x <= cab.x ? 1 : -1;
          if (punchTimer <= 0 && punchCooldown <= 0) {
            route.punchTap = true;
          }
          return;
        }
      }
      if (spec.kitten != null) {
        route.kittenHits.push({
          index: spec.kitten + 1,
          x: Math.round(player.x),
          top: Math.round(player.body.bottom)
        });
      }
      route.punchWait = false;
      route.exitLift = false;
      route.goal += 1;
      route.stillMs = 0;
      const next = route.goals[route.goal];
      if (next && next.kind === "kitten") {
        placeRouteKitten(next.index);
      }
      return;
    }
    const needsLift = spec.top < GROUND_TOP - 40;
    const deck = needsLift ? liftMoverFor(spec.top, spec.x) : null;
    if (deck && !onDeck) {
      const high = deck.mid - deck.amp;
      const atTop = deck.top - high < 10;
      const riding = playerCanRide(deck);
      if (player.body.bottom > GROUND_TOP - 36) {
        route.exitLift = false;
      }
      if (riding && atTop) {
        route.exitLift = true;
      }
      steer(route.exitLift ? spec.x : deck.x);
      if (!riding && !route.exitLift) {
        considerJump(route.holdLeft ? -1 : 1);
      }
      return;
    }
    steer(spec.x);
    considerJump(route.holdLeft ? -1 : 1);
  }

  function routeReport() {
    let title = "";
    const scene = player && player.scene;
    if (scene) {
      const node = scene.children.getByName("results-title");
      title = node && node.text ? node.text : "";
    }
    return {
      phase: route.phase,
      done: !!(route.done || ended),
      fail: route.fail,
      ended: ended,
      title: title,
      floor: activeFloor,
      airImpulses: route.airImpulses,
      airSecond: route.airSecond,
      airPeak: Math.round(route.airPeak * 10) / 10,
      airJumps: route.airJumps || 0,
      holdJumps: route.holdJumps || 0,
      holdImpulses: route.holdImpulses,
      hasGun: hasGun,
      ammo: ammo,
      hasRatchet: hasRatchet,
      rideRise: Math.round(route.rideRise),
      highWater: route.highWater == null ? null : Math.round(route.highWater),
      rideGap: Math.round(route.rideGap * 10) / 10,
      rideGapLate: Math.round((route.rideGapLate || 0) * 10) / 10,
      rideSample: route.rideSample || null,
      kittens: route.kittenHits,
      bossDown: route.bossDown,
      liftOpen: !!(lift && lift.open),
      x: player ? Math.round(player.x) : 0,
      vx: player && player.body ? Math.round(player.body.velocity.x) : 0,
      vy: player && player.body ? Math.round(player.body.velocity.y) : 0,
      goal: route.goal,
      shotLift: route.shotLift,
      trace: route.trace.slice(),
      puzzleOrder: puzzleOrder.slice(),
      puzzleProgress: puzzleProgress,
      puzzleSolved: puzzleSolved
    };
  }

  function installTestHook() {
    let enabled = false;
    try {
      enabled = new URLSearchParams(window.location.search).get("test") === "1";
    } catch (err) {
      enabled = false;
    }
    if (!enabled) {
      return;
    }
    window.VertiXeTest = {
      awardRookie: function () {
        for (let i = 0; i < rookies.length; i += 1) {
          if (rookies[i].state === "live") {
            beginDefeat(rookies[i]);
            return true;
          }
        }
        return false;
      },
      awardBoss: function () {
        beginBossDefeat(this.game.scene.getScene("Play"));
        return bossDefeated;
      },
      awardSecret: function () {
        startKitten(this.game.scene.getScene("Play"));
        return secretScore;
      },
      setTimeLeft: function (ms) {
        timeLeftMs = Math.max(0, Number(ms) || 0);
        updateTimerHud();
        return timeLeftMs;
      },
      pause: function () {
        pauseGame(this.game.scene.getScene("Play"));
      },
      resume: function () {
        resumeGame(this.game.scene.getScene("Play"));
      },
      finish: function () {
        showEnding(this.game.scene.getScene("Play"));
      },
      state: function () {
        return {
          score: pointsEarned(),
          total: displayedScore(),
          rookiePoints: rookiePoints,
          bossPoints: bossPoints,
          secret: secretScore,
          rookiesDefeated: rookiesDefeated,
          bossDefeated: bossDefeated,
          timeLeftMs: timeLeftMs,
          secondsLeft: wholeSecondsRemaining(),
          timeBonus: timeBonusPoints(),
          elapsedMs: runElapsedMs,
          paused: gamePaused,
          ended: ended,
          naming: naming,
          nameEntry: nameEntry,
          nameSaved: nameSaved,
          musicOn: musicOn,
          muted: muted,
          touchOn: touchOn,
          hud: scoreText ? scoreText.text : "",
          timer: timerText ? timerText.text : "",
          finalScore: finalScore,
          floor: activeFloor,
          maxHealth: MAX_HEALTH,
          health: health,
          hasGun: hasGun,
          hasPlasma: hasPlasma,
          hasRatchet: hasRatchet,
          ammo: ammo,
          panelMode: panelMode,
          laserColor: boss && boss.laserColor ? boss.laserColor : "",
          buttonColor: boss && boss.buttonColor ? boss.buttonColor : "",
          unlocked: readUnlocked(),
          worldWidth: WORLD_WIDTH,
          checkpoints: checkpoints.length,
          kittenLine: kitten && kitten.line ? kitten.line : "",
          bossLine: boss && boss.lastLine ? boss.lastLine : "",
          bossState: boss ? boss.state : "",
          bossLandings: boss && boss.landings ? boss.landings : 0,
          marker: !!(boss && boss.marker && boss.marker.visible),
          edge: blockster ? blockster.state : "",
          liftOpen: !!(lift && lift.open)
        };
      },
      startFloor: function (id) {
        activeFloor = id === 3 ? 3 : id === 2 ? 2 : 1;
        const running = this.game.scene.getScene("Play");
        if (running && running.scene.isActive()) {
          stopMusicLoop();
        }
        this.game.scene.start("Play");
      },
      goTitle: function () {
        const scene = this.game.scene.getScene("Play");
        if (scene && scene.scene.isActive()) {
          leaveToTitle(scene);
          return;
        }
        this.game.scene.start("Title");
      },
      openLevels: function () {
        const scene = this.game.scene.getScene("Title");
        if (scene) {
          showTitleMode(scene, "levels");
        }
      },
      levelLabel: function () {
        if (!titleUi || !titleUi.levelChoices || !titleUi.levelChoices[1]) {
          return "";
        }
        return titleUi.levelChoices[1].text.text;
      },
      cabinets: function () {
        return cabinets.map(function (cab) {
          return { kind: cab.getData("kind"), x: Math.round(cab.x), opened: !!cab.getData("opened") };
        });
      },
      openCabinetAt: function (index) {
        const cab = cabinets[index];
        if (!cab) {
          return null;
        }
        const before = health;
        openCabinet(cab);
        return {
          kind: cab.getData("kind"),
          hasGun: hasGun,
          hasPlasma: hasPlasma,
          hasRatchet: hasRatchet,
          ammo: ammo,
          health: health,
          gained: health - before
        };
      },
      setHealth: function (n) {
        health = Math.max(0, Math.min(MAX_HEALTH, Math.round(n)));
        updateHealthBar();
        return health;
      },
      rollHeal: function () {
        return rollFactoryHeal();
      },
      giveRatchet: function () {
        grantRatchet();
        return hasRatchet;
      },
      swingRatchet: function (ratio) {
        let target = null;
        for (let i = 0; i < rookies.length; i += 1) {
          if (rookies[i].state === "live" && rookies[i].hp >= ROOKIE_MAX_HP) {
            target = rookies[i];
            break;
          }
        }
        if (!target) {
          for (let i = 0; i < rookies.length; i += 1) {
            if (rookies[i].state === "live") {
              target = rookies[i];
              break;
            }
          }
        }
        if (!target) {
          return null;
        }
        const before = target.hp;
        facing = 1;
        const x = target.sprite.x - 30;
        const y = target.sprite.y;
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
        }
        invincibleTimer = 0;
        startRatchetSwing(ratio);
        return {
          before: before,
          after: target.hp,
          dealt: before - target.hp,
          knock: target.knockSpeed
        };
      },
      spikeProbe: function (delta, on) {
        const scene = this.game.scene.getScene("Play");
        if (!scene || !spikeStrips.length) {
          return null;
        }
        if (on) {
          const spike = spikeStrips[0];
          const x = spike.x + Math.min(20, spike.w / 2);
          const y = GROUND_TOP - PLAYER_SIZE / 2 - 1;
          player.setPosition(x, y);
          if (player.body) {
            player.body.reset(x, y);
          }
        } else {
          player.setPosition(200, GROUND_TOP - 400);
          if (player.body) {
            player.body.reset(200, GROUND_TOP - 400);
          }
        }
        invincibleTimer = 0;
        const before = health;
        updateSpikes(delta);
        return { before: before, health: health, dealt: before - health, touching: spikeTouching, tick: spikeTickMs };
      },
      juniorHit: function () {
        let junior = null;
        for (let i = 0; i < rookies.length; i += 1) {
          if (rookies[i].kind === "junior" && rookies[i].state === "live") {
            junior = rookies[i];
            break;
          }
        }
        if (!junior) {
          return null;
        }
        const x = junior.sprite.x;
        const y = junior.sprite.y;
        player.setPosition(x, y);
        invincibleTimer = 0;
        junior.hitPush = 0;
        junior.stun = 0;
        const hit = squaresTouch();
        const before = health;
        if (hit) {
          hurt(hit.x, hit.damage);
        }
        return { damage: hit ? hit.damage : 0, dealt: before - health, health: health };
      },
      speedRatio: function () {
        let junior = null;
        let gear = null;
        for (let i = 0; i < rookies.length; i += 1) {
          if (!junior && rookies[i].kind === "junior") {
            junior = rookies[i];
          }
          if (!gear && rookies[i].kind === "gear") {
            gear = rookies[i];
          }
        }
        if (!junior || !gear) {
          return null;
        }
        junior.mode = "patrol";
        gear.mode = "patrol";
        return {
          junior: rookieMoveSpeed(junior),
          gear: rookieMoveSpeed(gear),
          ratio: rookieMoveSpeed(junior) / rookieMoveSpeed(gear),
          levels: ROOKIES_CHANGE_LEVELS
        };
      },
      defeatKind: function (kind) {
        for (let i = 0; i < rookies.length; i += 1) {
          if (rookies[i].state === "live" && rookies[i].kind === kind) {
            const pts = rookies[i].points;
            beginDefeat(rookies[i]);
            return pts;
          }
        }
        return 0;
      },
      bossProbe: function () {
        if (!boss) {
          return null;
        }
        return {
          state: boss.state,
          hp: boss.hp,
          maxHp: boss.maxHp || BOSS_MAX_HP,
          landings: boss.landings || 0,
          marker: !!(boss.marker && boss.marker.visible),
          y: Math.round(boss.y),
          line: boss.lastLine || "",
          kind: boss.kind || "captain",
          attack: boss.attack || "",
          zoneFlags: boss.zoneFlags ? boss.zoneFlags.slice() : [],
          sweepT: boss.sweepT || 0,
          laser: boss.laserColor || "",
          button: boss.buttonColor || "",
          arenaLeft: ARENA_LEFT,
          arenaRight: ARENA_RIGHT
        };
      },
      beginBoss: function () {
        const scene = this.game.scene.getScene("Play");
        const x = ARENA_LEFT + 120;
        const y = GROUND_TOP - PLAYER_SIZE / 2 - 8;
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
        }
        tryStartBoss(scene);
        return this.bossProbe();
      },
      stepBoss: function (ms) {
        const scene = this.game.scene.getScene("Play");
        updateBoss(scene, ms, scene.time.now || 0);
        return this.bossProbe();
      },
      rescueProbe: function () {
        return {
          edge: blockster ? blockster.state : "",
          who: blockster ? blockster.who || "blockster" : "",
          line: speech && speech.getData ? speech.getData("line") : "",
          liftOpen: !!(lift && lift.open),
          cageName: blockster && blockster.sprite ? blockster.sprite.name : ""
        };
      },
      stepRescue: function (ms) {
        const scene = this.game.scene.getScene("Play");
        updateBoss(scene, ms, scene.time.now || 0);
        return this.rescueProbe();
      },
      place: function (x, feet) {
        const y = (feet == null ? GROUND_TOP : feet) - PLAYER_SIZE / 2 - 2;
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
          player.body.setVelocity(0, 0);
        }
        return { x: player.x, bottom: player.body ? player.body.bottom : 0 };
      },
      standInLift: function () {
        if (!lift) {
          return false;
        }
        const x = LIFT_X + 29;
        const y = GROUND_TOP - PLAYER_SIZE / 2 - 4;
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
          player.body.enable = true;
        }
        return playerInLift();
      },
      completeIfInLift: function () {
        const scene = this.game.scene.getScene("Play");
        if (playerInLift()) {
          showEnding(scene);
        }
        return ended;
      },
      continueFloor2: function () {
        const scene = this.game.scene.getScene("Play");
        continueToFloor2(scene);
      },
      puzzle: function () {
        const crates = [];
        for (let i = 0; i < clueCrates.length; i += 1) {
          crates.push({
            x: Math.round(clueCrates[i].x),
            color: clueCrates[i].getData("color"),
            n: clueCrates[i].getData("n"),
            label: clueCrates[i].getData("label"),
            name: clueCrates[i].name,
            solid: clueCrates[i].getData("solid") === true,
            y: Math.round(clueCrates[i].y)
          });
        }
        const switches = [];
        for (let i = 0; i < gearSwitches.length; i += 1) {
          switches.push({
            id: gearSwitches[i].id,
            x: gearSwitches[i].x,
            lit: gearSwitches[i].lit
          });
        }
        const line = speech && speech.getData ? speech.getData("line") : "";
        return {
          order: puzzleOrder.slice(),
          colors: crateColors.slice(),
          progress: puzzleProgress,
          solved: puzzleSolved,
          gate: !!(puzzleGate && puzzleGate.open),
          line: line,
          crates: crates,
          switches: switches
        };
      },
      layout: function () {
        const spikes = spikeStrips.map(function (spike) {
          return { x: spike.x, w: spike.w };
        });
        return {
          spikes: spikes,
          door: BOSS_DOOR_X,
          gate: F2_GATE_X,
          cabinets: CABINETS.length,
          kittens: f2Built ? f2Built.kittens.length : 0
        };
      },
      lifts: function () {
        const view = player && player.scene ? player.scene.cameras.main.worldView : null;
        return movers.map(function (mover, index) {
          const body = mover.block.body;
          const onScreen = !view || (
            mover.x + mover.w / 2 > view.x &&
            mover.x - mover.w / 2 < view.right &&
            mover.top + mover.h > view.y &&
            mover.top < view.bottom
          );
          return {
            index: index,
            x: Math.round(mover.x * 10) / 10,
            top: Math.round(mover.top * 10) / 10,
            prevTop: Math.round(mover.prevTop * 10) / 10,
            sprite: Math.round(mover.block.y * 10) / 10,
            bodyTop: body ? Math.round(body.top * 10) / 10 : null,
            visible: mover.block.visible && mover.lip.visible && mover.gear.visible,
            active: mover.block.active,
            enabled: body ? body.enable : false,
            onScreen: onScreen
          };
        });
      },
      strikeSwitch: function (id) {
        let sw = null;
        for (let i = 0; i < gearSwitches.length; i += 1) {
          if (gearSwitches[i].id === id) {
            sw = gearSwitches[i];
          }
        }
        if (sw) {
          resolveSwitch(sw);
        }
        return this.puzzle();
      },
      lookAt: function (x, feet) {
        const scene = player && player.scene;
        if (!scene) {
          return false;
        }
        const cam = scene.cameras.main;
        cam.stopFollow();
        cam.scrollX = Math.max(0, x - VIEW_WIDTH / 2);
        const maxY = Math.max(0, WORLD_HEIGHT - VIEW_HEIGHT);
        if (feet == null) {
          cam.scrollY = maxY;
        } else {
          cam.scrollY = Math.max(0, Math.min(maxY, feet - VIEW_HEIGHT * 0.72));
        }
        return { scrollX: cam.scrollX, scrollY: cam.scrollY };
      },
      climbs: function () {
        const list = activeFloor === 2 && f2Built ? f2Built.kittens : [KITTEN_SPOT];
        return list.map(function (spot, index) {
          return {
            index: index,
            id: spot.id,
            x: spot.x,
            top: spot.platformTop,
            floorTop: spot.floorTop,
            launchX: spot.launchX,
            steps: spot.steps
          };
        });
      },
      startClimb: function (index) {
        const list = activeFloor === 2 && f2Built ? f2Built.kittens : [KITTEN_SPOT];
        const spot = list[index] || list[0];
        if (activeFloor === 2) {
          placeRouteKitten(index);
        }
        route.active = true;
        route.god = false;
        route.done = false;
        route.fail = "";
        route.phase = "run";
        route.timer = 0;
        route.tapped = 0;
        route.impulses = 0;
        route.jumpEvents = 0;
        route.jumpHeld = false;
        route.jumpTap = false;
        route.punchTap = false;
        route.exitLift = false;
        route.bossDown = false;
        route.stillMs = 0;
        route.lastX = player ? player.x : 0;
        route.kittenHits = [];
        route.trace = [];
        route.goals = [{ kind: "kitten", index: index || 0 }];
        route.goal = 0;
        route.profile = jumpProfile();
        invincibleTimer = 600000;
        const x = spot.launchX;
        const launchY = spot.floorTop;
        const y = launchY - PLAYER_SIZE / 2 - 4;
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
          player.body.enable = true;
          player.setVelocity(0, 0);
        }
        wasPlanted = false;
        health = MAX_HEALTH;
        updateHealthBar();
        return { id: spot.id, x: x, top: launchY };
      },
      perchState: function () {
        const perch = activePerch || (kitten ? perchById(kitten.perchId) : null);
        return {
          kitten: kitten ? kitten.state : "",
          secret: secretScore,
          health: health,
          perch: perch ? perch.state : "",
          perchY: perch ? Math.round(perch.y) : null,
          line: kitten && kitten.line ? kitten.line : ""
        };
      },
      hopOnto: function (fromX, fromTop, toX, toTop, half) {
        const dir = toX >= fromX ? 1 : -1;
        const edge = toX - dir * (half || 40);
        const stand = edge - dir * 56;
        const y = fromTop - PLAYER_SIZE / 2 - 3;
        player.setPosition(stand, y);
        if (player.body) {
          player.body.reset(stand, y);
          player.body.enable = true;
          player.setVelocity(0, 0);
        }
        wasPlanted = false;
        invincibleTimer = 600000;
        route.active = true;
        route.god = false;
        route.phase = "probe";
        route.jumpHeld = false;
        route.jumpTap = false;
        route.holdLeft = false;
        route.holdRight = false;
        route.done = false;
        const before = health;
        const dt = 1000 / 60;
        if (!route._slept) {
          this.game.loop.sleep();
          route._slept = true;
          route._time = route._time || 0;
        }
        let landed = false;
        for (let i = 0; i < 90; i += 1) {
          if (i === 8) {
            route.jumpTap = true;
            route.holdRight = dir > 0;
            route.holdLeft = dir < 0;
          }
          const feet = player.body ? player.body.bottom : 0;
          const over = Math.abs(player.x - toX) <= (half || 40) - 2;
          if (over && feet < toTop + 8) {
            route.holdLeft = false;
            route.holdRight = false;
          }
          route._time += dt;
          this.game.step(route._time, dt);
          const nowFeet = player.body ? player.body.bottom : 0;
          const nowOver = Math.abs(player.x - toX) <= (half || 40) - 2;
          const planted = player.body && (player.body.blocked.down || player.body.touching.down);
          if (i > 10 && nowOver && planted && Math.abs(nowFeet - toTop) < 16 && player.body.velocity.y > -40) {
            landed = true;
            break;
          }
        }
        route.holdLeft = false;
        route.holdRight = false;
        route.active = false;
        return {
          landed: landed,
          health: health,
          dealt: before - health,
          x: Math.round(player.x),
          feet: player.body ? Math.round(player.body.bottom) : 0,
          from: Math.round(stand)
        };
      },
      climbRoute: function (index) {
        const list = activeFloor === 2 && f2Built ? f2Built.kittens : [KITTEN_SPOT];
        const spot = list[index] || list[0];
        if (activeFloor === 2 && f2Built) {
          placeRouteKitten(index);
        }
        health = MAX_HEALTH;
        updateHealthBar();
        let fromX = spot.launchX;
        let fromTop = spot.floorTop;
        const hops = [];
        for (let i = 0; i < spot.steps.length; i += 1) {
          const step = spot.steps[i];
          const hop = this.hopOnto(fromX, fromTop, step.x, step.top, step.half);
          hops.push({ i: i, landed: hop.landed, dealt: hop.dealt, x: hop.x, feet: hop.feet, top: step.top });
          if (!hop.landed || hop.dealt > 0) {
            return { ok: false, id: spot.id, hops: hops, health: health };
          }
          fromX = step.x;
          fromTop = step.top;
        }
        const end = this.finishPerch(160);
        const fell = end.perch === "gone" || end.kitten === "gone";
        return {
          ok: fell && end.secret >= 500 && end.health === MAX_HEALTH,
          id: spot.id,
          hops: hops,
          end: end
        };
      },
      finishPerch: function (frames) {
        route.active = false;
        route.phase = "";
        const dt = 1000 / 60;
        const n = frames || 120;
        if (!route._slept) {
          this.game.loop.sleep();
          route._slept = true;
          route._time = route._time || 0;
        }
        for (let i = 0; i < n; i += 1) {
          route._time += dt;
          this.game.step(route._time, dt);
        }
        return this.perchState();
      },
      holdJump: function (ms) {
        route.active = true;
        route.god = true;
        route.phase = "probe";
        route.jumpHeld = true;
        route.jumpTap = false;
        route.holdLeft = false;
        route.holdRight = false;
        route.done = false;
        const peaks = [];
        let hops = 0;
        let peak = 0;
        let air = false;
        const frames = Math.max(1, Math.round(ms / (1000 / 60)));
        const dt = 1000 / 60;
        if (!route._slept) {
          this.game.loop.sleep();
          route._slept = true;
          route._time = route._time || 0;
        }
        for (let i = 0; i < frames; i += 1) {
          route.jumpHeld = true;
          if (i === 2) {
            route.jumpTap = true;
          }
          const vy = player.body ? player.body.velocity.y : 0;
          route._time += dt;
          this.game.step(route._time, dt);
          if (player.body && player.body.velocity.y < -500 && vy > -200) {
            hops += 1;
            if (air) {
              peaks.push(Math.round(peak * 10) / 10);
            }
            peak = 0;
            air = true;
          }
          if (player.body && player.body.bottom < GROUND_TOP - 8) {
            peak = Math.max(peak, GROUND_TOP - player.body.bottom);
            air = true;
          }
        }
        if (air && peak > 20) {
          peaks.push(Math.round(peak * 10) / 10);
        }
        route.jumpHeld = false;
        route.active = false;
        return { hops: hops, peaks: peaks };
      },
      nudgeEnemy: function (kind, x, dir, groundOnly) {
        for (let i = 0; i < rookies.length; i += 1) {
          const rookie = rookies[i];
          if (rookie.state !== "live") {
            continue;
          }
          if (kind && rookie.kind !== kind) {
            continue;
          }
          const deck = rookie.spawnY + ROOKIE_SIZE / 2 + 6;
          if (groundOnly && Math.abs(deck - GROUND_TOP) > 8) {
            continue;
          }
          const y = groundOnly ? GROUND_TOP - ROOKIE_SIZE / 2 - 6 : rookie.spawnY;
          rookie.sprite.setPosition(x, y);
          if (rookie.sprite.body) {
            rookie.sprite.body.reset(x, y);
            rookie.sprite.body.enable = true;
            rookie.sprite.setVelocity(0, 0);
          }
          rookie.dir = dir < 0 ? -1 : 1;
          rookie.mode = "patrol";
          rookie.attack = "";
          rookie.dashPause = 0;
          rookie.stun = 0;
          rookie.hitPush = 0;
          rookie.safeHold = false;
          return { index: i, x: x, kind: rookie.kind, feet: rookie.sprite.body ? rookie.sprite.body.bottom : 0 };
        }
        return null;
      },
      attackMove: function (kind) {
        route.active = true;
        route.god = true;
        route.phase = "probe";
        route.holdRight = true;
        route.holdLeft = false;
        route.jumpHeld = false;
        route.jumpTap = false;
        route.punchTap = false;
        route.done = false;
        hasGun = true;
        ammo = Math.max(ammo, 8);
        if (kind === "ratchet") {
          grantRatchet();
        }
        const samples = [];
        const dt = 1000 / 60;
        if (!route._slept) {
          this.game.loop.sleep();
          route._slept = true;
          route._time = route._time || 0;
        }
        for (let i = 0; i < 40; i += 1) {
          if (i === 4) {
            if (kind === "fire") {
              touchFireHeld = true;
            } else {
              route.punchTap = true;
            }
          }
          if (i === 8 && kind === "ratchet") {
            route.punchTap = false;
          }
          route._time += dt;
          this.game.step(route._time, dt);
          samples.push(player.body ? Math.round(player.body.velocity.x) : 0);
        }
        touchFireHeld = false;
        route.holdRight = false;
        route.active = false;
        const stalled = samples.filter(function (v) { return v < 40; }).length;
        return { kind: kind, samples: samples, stalled: stalled, hasRatchet: hasRatchet };
      },
      tick: function (frames) {
        const dt = 1000 / 60;
        const n = Math.max(1, frames || 1);
        if (!route._slept) {
          this.game.loop.sleep();
          route._slept = true;
          route._time = route._time || 0;
        }
        for (let i = 0; i < n; i += 1) {
          route._time += dt;
          this.game.step(route._time, dt);
        }
        return route._time;
      },
      respawnNow: function () {
        respawnPlayer();
        return { x: player.x, health: health, order: puzzleOrder.slice(), progress: puzzleProgress, solved: puzzleSolved };
      },
      forceCrush: function () {
        const mover = movers[0];
        if (!mover) {
          return null;
        }
        mover.prevTop = 988;
        mover.top = 996;
        mover.block.setPosition(mover.x, mover.top);
        if (mover.block.body) {
          mover.block.body.updateFromGameObject();
        }
        const x = mover.x;
        const y = GROUND_TOP - PLAYER_SIZE / 2 - 1;
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
          player.body.velocity.set(0, 0);
        }
        health = F2_MAX_HEALTH;
        squashCooldown = 0;
        invincibleTimer = 0;
        updateHealthBar();
        updateLiftCrush();
        const first = { health: health, x: Math.round(player.x), cooldown: squashCooldown };
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
          player.body.velocity.set(0, 0);
        }
        updateLiftCrush();
        return {
          first: first,
          second: { health: health, x: Math.round(player.x), cooldown: squashCooldown },
          liftX: mover.x,
          half: mover.w / 2
        };
      },
      textNamed: function (name) {
        const scene = this.game.scene.getScene("Play") || this.game.scene.getScene("Title");
        if (!scene) {
          return "";
        }
        const node = scene.children.getByName(name);
        return node && node.text ? node.text : "";
      },
      audit: function () {
        return auditActiveLevel();
      },
      bootFloor: function (id) {
        route.active = false;
        this.startFloor(id);
        if (!route._slept) {
          this.game.loop.sleep();
          route._slept = true;
          route._time = 0;
        }
        const dt = 1000 / 60;
        for (let i = 0; i < 40 && !player; i += 1) {
          route._time += dt;
          this.game.step(route._time, dt);
        }
        return !!player;
      },
      startRoute: function () {
        route.active = true;
        route.god = true;
        route.done = false;
        route.fail = "";
        route.phase = "air";
        route.timer = 0;
        route.tapped = 0;
        route.impulses = 0;
        route.watching = false;
        route.second = false;
        route.prevVy = 0;
        route.peak = 0;
        route.wasAir = false;
        route.airImpulses = 0;
        route.airSecond = false;
        route.airPeak = 0;
        route.jumpEvents = 0;
        route.jumpLock = 0;
        route.exitLift = false;
        route.holdImpulses = 0;
        route.jumpHeld = false;
        route.jumpTap = false;
        route.punchTap = false;
        route.punchWait = false;
        route.bossDown = false;
        route.waitMs = 0;
        route.stillMs = 0;
        route.lastX = player ? player.x : 0;
        route.rideRise = 0;
        route.rideGap = 0;
        route.rideGapLate = 0;
        route.rideBase = null;
        route.shotLift = false;
        route._shotNoted = false;
        route.kittenHits = [];
        route.trace = [];
        route.goals = buildRouteGoals();
        route.goal = 0;
        route.profile = jumpProfile();
        return true;
      },
      advance: function (frames) {
        const dt = 1000 / 60;
        const n = Math.max(1, frames || 1);
        if (!route._slept) {
          this.game.loop.sleep();
          route._slept = true;
          route._time = route._time || 0;
        }
        for (let i = 0; i < n; i += 1) {
          route._time += dt;
          this.game.step(route._time, dt);
          if (route.shotLift && !route._shotNoted) {
            route._shotNoted = true;
            return { pause: "lift", report: routeReport() };
          }
          if (route.done || ended) {
            route.done = true;
            route.active = false;
            return { pause: "done", report: routeReport() };
          }
        }
        return { pause: "", report: routeReport() };
      },
      clearGrace: function () {
        invincibleTimer = 0;
        flashTimer = 0;
        return invincibleTimer;
      },
      noteScore: function (score, ms) {
        finalScore = Math.max(0, Math.round(score || 0));
        finalElapsedMs = Math.max(0, Math.round(ms || 0));
        return finalScore;
      },
      saveName: function (name) {
        nameEntry = cleanName(name);
        if (!nameEntry) {
          return [];
        }
        naming = true;
        nameSaved = false;
        submitName();
        return readLeaderboard();
      },
      openResultsBoard: function () {
        const scene = this.game.scene.getScene("Play");
        if (scene) {
          openResultsBoard(scene);
        }
        return true;
      },
      openTitleBoard: function () {
        const scene = this.game.scene.getScene("Title");
        if (scene) {
          showTitleMode(scene, "board");
        }
        return true;
      },
      defeatNear: function (x) {
        let best = null;
        let bestD = 1e9;
        for (let i = 0; i < rookies.length; i += 1) {
          const rookie = rookies[i];
          if (rookie.state !== "live") {
            continue;
          }
          const d = Math.abs(rookie.spawnX - x);
          if (d < bestD) {
            bestD = d;
            best = rookie;
          }
        }
        if (!best) {
          return null;
        }
        beginDefeat(best);
        hideRookie(best);
        return { spawnX: best.spawnX, kind: best.kind, wait: best.wait };
      },
      setWait: function (ms) {
        const n = Math.max(0, Number(ms) || 0);
        let count = 0;
        for (let i = 0; i < rookies.length; i += 1) {
          if (rookies[i].state === "wait") {
            rookies[i].wait = n;
            count += 1;
          }
        }
        return count;
      },
      safety: function () {
        const view = player && player.scene ? player.scene.cameras.main.worldView : null;
        const enemies = [];
        for (let i = 0; i < rookies.length; i += 1) {
          const rookie = rookies[i];
          const sx = rookie.sprite ? rookie.sprite.x : rookie.spawnX;
          const sy = rookie.sprite ? rookie.sprite.y : rookie.spawnY;
          const onScreen = !!(view && sx >= view.x && sx <= view.right && sy >= view.y && sy <= view.bottom);
          enemies.push({
            x: Math.round(sx),
            y: Math.round(sy),
            spawnX: rookie.spawnX,
            state: rookie.state,
            kind: rookie.kind,
            held: !!rookie.safeHold,
            wait: Math.round(rookie.wait || 0),
            visible: !!(rookie.sprite && rookie.sprite.visible),
            onScreen: onScreen,
            dist: player ? Math.round(Math.abs(player.x - sx)) : 0,
            feet: rookie.sprite && rookie.sprite.body ? Math.round(rookie.sprite.body.bottom) : 0,
            mode: rookie.mode || "",
            attack: rookie.attack || "",
            dir: rookie.dir || 1,
            vx: rookie.sprite && rookie.sprite.body ? Math.round(rookie.sprite.body.velocity.x) : 0,
            dashPause: Math.round(rookie.dashPause || 0),
            blockedL: !!(rookie.sprite && rookie.sprite.body && rookie.sprite.body.blocked.left),
            blockedR: !!(rookie.sprite && rookie.sprite.body && rookie.sprite.body.blocked.right)
          });
        }
        const cps = [];
        for (let c = 0; c < checkpoints.length; c += 1) {
          cps.push({
            index: checkpoints[c].index,
            x: checkpoints[c].x,
            top: checkpoints[c].platformTop
          });
        }
        return {
          safeMs: Math.round(checkpointSafeMs),
          health: health,
          maxHealth: MAX_HEALTH,
          playerX: player ? Math.round(player.x) : 0,
          respawnX: respawnX,
          checkpoints: cps,
          enemies: enemies,
          spikes: spikeStrips.map(function (spike) {
            return { x: spike.x, w: spike.w, center: spike.x + spike.w / 2 };
          }),
          standoff: CHECKPOINT_STANDOFF,
          safeConstant: CHECKPOINT_SAFE_MS
        };
      },
      continueFloor3: function () {
        const scene = this.game.scene.getScene("Play");
        continueToFloor3(scene);
      },
      powerProbe: function () {
        const list = [];
        for (let i = 0; i < rookies.length; i += 1) {
          const rookie = rookies[i];
          if (rookie.kind !== "power") {
            continue;
          }
          list.push({
            x: Math.round(rookie.sprite.x),
            mode: rookie.mode,
            hp: rookie.hp,
            wait: Math.round(rookie.shotWait || 0),
            dir: rookie.dir
          });
        }
        const foeShots = shots.filter(function (shot) {
          return !!shot.foe;
        });
        const foe = foeShots[0];
        return {
          count: list.length,
          foes: foeShots.length,
          foeDamage: foe ? foe.damage : 0,
          foeSpeed: foe ? Math.abs(foe.vx) : 0,
          foeKnock: foe ? foe.knock : 0,
          sample: list[0] || null
        };
      },
      stepPower: function (frames) {
        this.tick(frames || 1);
        return this.powerProbe();
      },
      panelState: function () {
        const now = player && player.scene ? player.scene.time.now : 0;
        const rows = f3Built ? f3Built.panels.map(function (panel) {
          return { x: panel.x, w: panel.w, kind: panel.kind, live: panelIsLive(panel, now) };
        }) : [];
        return { mode: panelMode, rows: rows, yellowOn: yellowPanelsLive(now) };
      },
      togglePanelButton: function () {
        if (!panelButton) {
          return this.panelState();
        }
        panelMode = panelMode === "green" ? "blue" : "green";
        paintPanelButton();
        return this.panelState();
      },
      standOnPanel: function (kind) {
        if (!f3Built) {
          return null;
        }
        const now = player.scene.time.now;
        let panel = null;
        for (let i = 0; i < f3Built.panels.length; i += 1) {
          if (f3Built.panels[i].kind === kind && panelIsLive(f3Built.panels[i], now)) {
            panel = f3Built.panels[i];
            break;
          }
        }
        if (!panel) {
          for (let i = 0; i < f3Built.panels.length; i += 1) {
            if (f3Built.panels[i].kind === kind) {
              panel = f3Built.panels[i];
              break;
            }
          }
        }
        if (!panel) {
          return null;
        }
        const x = panel.x + panel.w / 2;
        const y = panel.top - PLAYER_SIZE / 2 - 1;
        player.setPosition(x, y);
        if (player.body) {
          player.body.reset(x, y);
        }
        invincibleTimer = 0;
        panelContact = false;
        health = MAX_HEALTH;
        updateHealthBar();
        const before = health;
        updatePanels(player.scene, 16);
        return { kind: kind, before: before, health: health, dealt: before - health, live: panelIsLive(panel, player.scene.time.now) };
      },
      corePuzzle: function () {
        const switches = powerSwitches.map(function (sw) {
          return { on: !!sw.on, x: sw.x };
        });
        const line = speech && speech.getData ? speech.getData("line") : "";
        let icon = false;
        if (speech && speech.list) {
          for (let i = 0; i < speech.list.length; i += 1) {
            if (speech.list[i].name === "hen-hint-icon") {
              icon = true;
            }
          }
        }
        return {
          combo: powerCombo.slice(),
          switches: switches,
          solved: puzzleSolved,
          gate: !!(puzzleGate && puzzleGate.open),
          line: line,
          wrongPulls: powerWrongPulls,
          revealed: powerRevealed.slice(),
          hen: !!(speech && speech.getData && speech.getData("hen")),
          icon: icon,
          iconKey: speech && speech.getData ? (speech.getData("icon") || "") : ""
        };
      },
      setPowerSwitch: function (index, on) {
        const sw = powerSwitches[index];
        if (sw) {
          sw.on = !!on;
          paintPowerSwitch(sw);
        }
        return this.corePuzzle();
      },
      pullLever: function () {
        pullPowerLever(player.scene);
        return this.corePuzzle();
      },
      weaponOnBoss: function () {
        if (!boss) {
          return null;
        }
        const before = boss.hp;
        const scene = player.scene;
        facing = 1;
        player.setPosition(boss.x - 40, boss.y);
        damageBoss("punch");
        damageBoss("shot");
        tryFire(scene);
        return { before: before, after: boss.hp, kind: boss.kind, state: boss.state };
      },
      chargeLaser: function () {
        if (!boss || boss.kind !== "coil") {
          return null;
        }
        const before = boss.hp;
        boss.started = true;
        boss.beaten = false;
        boss.onGround = true;
        boss.state = "repair";
        boss.y = boss.groundY;
        boss.laserStruck = false;
        boss.repairEnding = false;
        boss.timer = COIL_REPAIR_MS;
        updateArenaLaser();
        return {
          before: before,
          after: boss.hp,
          dealt: before - boss.hp,
          color: boss.laserColor,
          button: boss.buttonColor,
          state: boss.state,
          beaten: boss.beaten
        };
      },
      setLaser: function (color) {
        if (boss) {
          boss.laserColor = color === "blue" ? "blue" : "green";
          paintArenaLaser();
        }
        return boss ? boss.laserColor : "";
      },
      setLaserButton: function (color) {
        if (boss) {
          boss.buttonColor = color === "blue" ? "blue" : "green";
          paintLaserButton();
          paintArenaLaser();
        }
        return boss ? boss.buttonColor : "";
      },
      setBossHp: function (n) {
        if (!boss) {
          return 0;
        }
        boss.hp = Math.max(0, n);
        updateBossBar();
        return boss.hp;
      },
      fire: function () {
        tryFire(player.scene);
        return shots.map(function (shot) {
          return { name: shot.sprite ? shot.sprite.name : "", foe: !!shot.foe, damage: shot.damage || 0, life: shot.life };
        });
      },
      cooldown: function () {
        return fireCooldown;
      },
      laserWhileUp: function () {
        if (!boss) {
          return null;
        }
        const before = boss.hp;
        boss.started = true;
        boss.onGround = false;
        boss.state = "intro";
        boss.y = boss.floatY;
        boss.laserStruck = false;
        boss.repairEnding = false;
        updateArenaLaser();
        return { before: before, after: boss.hp, state: boss.state };
      },
      freshBeam: function () {
        if (boss) {
          boss.laserOnPlayer = false;
        }
        return true;
      },
      laserProbe: function () {
        const rect = arenaLaserRect();
        return {
          x: arenaBeam ? Math.round(arenaBeam.x * 10) / 10 : rect.x,
          y: arenaBeam ? Math.round(arenaBeam.y * 10) / 10 : rect.y,
          w: arenaBeam ? arenaBeam.width : rect.w,
          alive: !!(arenaBeam && arenaBeam.visible),
          emitter: !!arenaEmitter,
          emitterAlpha: arenaEmitter ? Math.round(arenaEmitter.fillAlpha * 100) / 100 : 0,
          color: boss && boss.laserColor ? boss.laserColor : "",
          button: boss && boss.buttonColor ? boss.buttonColor : "",
          hp: boss ? boss.hp : 0,
          beaten: !!(boss && boss.beaten),
          state: boss ? boss.state : "",
          onGround: !!(boss && boss.onGround),
          health: health,
          ground: GROUND_TOP,
          homeX: boss ? boss.homeX : rect.x
        };
      },
      parkCoil: function (state, color) {
        if (!boss || boss.kind !== "coil") {
          return null;
        }
        boss.started = true;
        boss.beaten = false;
        boss.state = state || "intro";
        boss.timer = boss.state === "repair" ? COIL_REPAIR_MS : 60000;
        boss.onGround = boss.state === "repair";
        boss.y = boss.onGround ? boss.groundY : boss.floatY;
        boss.laserStruck = false;
        boss.laserOnPlayer = false;
        boss.repairEnding = false;
        if (color) {
          boss.laserColor = color === "blue" ? "blue" : "green";
        }
        paintArenaLaser();
        return this.laserProbe();
      },
      musicProbe: function () {
        function head(notes) {
          const out = [];
          const n = Math.min(8, notes.length);
          for (let i = 0; i < n; i += 1) {
            out.push(notes[i]);
          }
          return out;
        }
        const level = musicPattern("level");
        const bossPat = musicPattern("boss");
        return {
          floor: activeFloor,
          track: musicTrack,
          musicOn: musicOn,
          muted: muted,
          levelBpm: level.bpm,
          bossBpm: bossPat.bpm,
          buzz: !!level.buzz,
          bossBuzz: !!bossPat.buzz,
          sameNotes: level.melody === bossPat.melody && level.bass === bossPat.bass,
          levelHead: head(level.melody),
          bossHead: head(bossPat.melody),
          levelBass: head(level.bass),
          bossBass: head(bossPat.bass),
          crossfade: MUSIC_CROSSFADE_SEC,
          volume: MUSIC_VOLUME,
          levelGain: levelGain ? Math.round(levelGain.gain.value * 1000) / 1000 : null,
          bossGain: bossGain ? Math.round(bossGain.gain.value * 1000) / 1000 : null,
          master: musicMaster ? Math.round(musicMaster.gain.value * 1000) / 1000 : null,
          audio: audioCtx ? audioCtx.state : "none"
        };
      },
      wakeAudio: function () {
        unlockAudio();
        ensureMusicGraph();
        applyMusicGain();
        return this.musicProbe();
      },
      key: function (key) {
        onPlayKeyDown({ key: key, repeat: false, preventDefault: function () {} });
        return true;
      },
      god: function (on) {
        route.god = !!on;
        return route.god;
      },
      kittenSpots: function () {
        const list = f3Built ? f3Built.kittens : [];
        return list.map(function (spot) {
          return { x: spot.x, top: spot.platformTop, id: spot.id || "", spot: spot.spot || "" };
        });
      },
      boardNodes: function () {
        const scenes = [this.game.scene.getScene("Play"), this.game.scene.getScene("Title")];
        const out = [];
        for (let s = 0; s < scenes.length; s += 1) {
          const scene = scenes[s];
          if (!scene || !scene.scene.isActive()) {
            continue;
          }
          const kids = scene.children.list;
          for (let i = 0; i < kids.length; i += 1) {
            const node = kids[i];
            if (!node.name || String(node.name).indexOf("board-") !== 0) {
              continue;
            }
            out.push({
              name: node.name,
              text: node.text || "",
              visible: node.visible !== false
            });
          }
        }
        return out;
      }
    };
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
    scene: [
      {
        key: "Title",
        preload: preloadTitle,
        create: createTitle,
        update: updateTitle
      },
      {
        key: "Play",
        preload: preload,
        create: create,
        update: update
      }
    ]
  };

  installTestHook();
  const game = new Phaser.Game(config);
  if (window.VertiXeTest) {
    window.VertiXeTest.game = game;
  }
})();
