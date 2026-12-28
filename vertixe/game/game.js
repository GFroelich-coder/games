// VertiXe. Floor 1 is the lobby laboratory. Floor 2 is the factory.
// Floor 3 is the Power Core. Floor 4 is the Mutation Facility.
// Floor 5 is the Cube Citadel. Floor 6 is the Transformation Core.
// Each floor starts him with his fists.
// A file cabinet can hand him the Black Cube Gun. On Floor 2, another cabinet
// hands him the Gear Ratchet, which replaces the fist. On Floor 3 he finds the
// gun, the ratchet, and then the Plasma Gun, which replaces the cube gun.
// Gray Rookie Squares patrol and chase on their own platform.
// ROOKIES_CHANGE_LEVELS lets a later chapter hop them one level. It stays off.
// A kitten is hiding somewhere. A mini-boss waits in a room at the end of each floor.
// Open index.html to play. A title screen comes up first.
// Tuning numbers live in config.js. Change one number at a time, then reload.

(function () {
  "use strict";

  if (typeof Phaser === "undefined") {
    var miss = document.createElement("p");
    miss.className = "miss";
    miss.textContent = "The game library did not load. Check the connection and reload.";
    document.body.appendChild(miss);
    return;
  }

  // Shared modules. config, audio, textures, floors 4 through 6, the test hook, and title load first.
  const VX = window.VertiXe;
  if (!VX || !VX.config || !VX.audio || !VX.textures || !VX.fx || !VX.floor4 || !VX.floor5 || !VX.floor6 || !VX.title || !VX.siblings || !VX.coop || !VX.netCoop || !VX.cosmetics || typeof VX.installTestHook !== "function") {
    var missing = document.createElement("p");
    missing.className = "miss";
    missing.textContent = "The game files did not load. Reload the page.";
    document.body.appendChild(missing);
    return;
  }

  const C = VX.config;
  const VERTIXE_SPEED = C.VERTIXE_SPEED;
  const BASE_RUN_SPEED = C.BASE_RUN_SPEED;
  const GRAVITY = C.GRAVITY;
  const FALL_GRAVITY = C.FALL_GRAVITY;
  const JUMP_VELOCITY = C.JUMP_VELOCITY;
  const MAX_FALL_SPEED = C.MAX_FALL_SPEED;
  const COYOTE_TIME_MS = C.COYOTE_TIME_MS;
  const JUMP_BUFFER_MS = C.JUMP_BUFFER_MS;
  const SHOW_HITBOXES = C.SHOW_HITBOXES;
  const ROOKIE_SPEED = C.ROOKIE_SPEED;
  const ROOKIE_PATROL_SPEED = C.ROOKIE_PATROL_SPEED;
  const ROOKIE_CHASE_MARGIN = C.ROOKIE_CHASE_MARGIN;
  const LEDGE_LOOK = C.LEDGE_LOOK;
  const ROOKIE_STUCK_MS = C.ROOKIE_STUCK_MS;
  const ROOKIE_REACH_SLACK = C.ROOKIE_REACH_SLACK;
  const ROOKIE_JUMP_VELOCITY = C.ROOKIE_JUMP_VELOCITY;
  const ROOKIE_MAX_CLIMB = C.ROOKIE_MAX_CLIMB;
  const ROOKIE_JUMP_REACH = C.ROOKIE_JUMP_REACH;
  const ROOKIE_MAX_DROP = C.ROOKIE_MAX_DROP;
  const ROOKIE_HOP_LOCK_MS = C.ROOKIE_HOP_LOCK_MS;
  const ROOKIES_CHANGE_LEVELS = C.ROOKIES_CHANGE_LEVELS;
  const ROOKIE_RESPAWN_MS = C.ROOKIE_RESPAWN_MS;
  const ROOKIE_RESPAWN_CLEARANCE = C.ROOKIE_RESPAWN_CLEARANCE;
  let MAX_HEALTH = C.MAX_HEALTH;
  const ROOKIE_DAMAGE = C.ROOKIE_DAMAGE;
  const LOW_HEALTH_FRACTION = C.LOW_HEALTH_FRACTION;
  const REGEN_DELAY_MS = C.REGEN_DELAY_MS;
  const REGEN_PER_SECOND = C.REGEN_PER_SECOND;
  const INVINCIBLE_MS = C.INVINCIBLE_MS;
  const FLASH_MS = C.FLASH_MS;
  const SPAWN_GRACE_MS = C.SPAWN_GRACE_MS;
  const KNOCKBACK_SPEED = C.KNOCKBACK_SPEED;
  const KNOCKBACK_LIFT = C.KNOCKBACK_LIFT;
  const KNOCKBACK_MS = C.KNOCKBACK_MS;
  const PUNCH_MS = C.PUNCH_MS;
  const PUNCH_COOLDOWN_MS = C.PUNCH_COOLDOWN_MS;
  const PUNCH_REACH = C.PUNCH_REACH;
  const PUNCH_RANGE = C.PUNCH_RANGE;
  const PUNCH_HIT_HALF_HEIGHT = C.PUNCH_HIT_HALF_HEIGHT;
  const ROOKIE_MAX_HP = C.ROOKIE_MAX_HP;
  const PUNCH_DAMAGE = C.PUNCH_DAMAGE;
  const SHOT_DAMAGE = C.SHOT_DAMAGE;
  const ROOKIE_HIT_KNOCKBACK = C.ROOKIE_HIT_KNOCKBACK;
  const ROOKIE_HIT_PUSH_MS = C.ROOKIE_HIT_PUSH_MS;
  const ROOKIE_HIT_STUN_MS = C.ROOKIE_HIT_STUN_MS;
  const KNOCKBACK_MAX_STEP = C.KNOCKBACK_MAX_STEP;
  const ROOKIE_FLASH_MS = C.ROOKIE_FLASH_MS;
  const ROOKIE_FLASH_COLOR = C.ROOKIE_FLASH_COLOR;
  const ROOKIE_DEFEAT_MS = C.ROOKIE_DEFEAT_MS;
  const PLAYER_DAMAGE_COLOR = C.PLAYER_DAMAGE_COLOR;
  const ENEMY_DAMAGE_COLOR = C.ENEMY_DAMAGE_COLOR;
  const CABINET_W = C.CABINET_W;
  const CABINET_H = C.CABINET_H;
  const HEAL_CABINET_MIN = C.HEAL_CABINET_MIN;
  const HEAL_CABINET_MAX = C.HEAL_CABINET_MAX;
  const GUN_STARTING_AMMO = C.GUN_STARTING_AMMO;
  const RESPAWN_MIN_AMMO = C.RESPAWN_MIN_AMMO;
  const FIRE_COOLDOWN_MS = C.FIRE_COOLDOWN_MS;
  const CUBE_SIZE = C.CUBE_SIZE;
  const CUBE_SPEED = C.CUBE_SPEED;
  const CUBE_LIFE_MS = C.CUBE_LIFE_MS;
  const GUN_HELD_SCALE = C.GUN_HELD_SCALE;
  const GUN_POP_SCALE = C.GUN_POP_SCALE;
  const ROOKIE_AMMO_DROP_CHANCE = C.ROOKIE_AMMO_DROP_CHANCE;
  const ROOKIE_AMMO_DROP_AMOUNT = C.ROOKIE_AMMO_DROP_AMOUNT;
  const CH1_MAX_AMMO_PICKUP = C.CH1_MAX_AMMO_PICKUP;
  const AMMO_CABINET_AMOUNT = C.AMMO_CABINET_AMOUNT;
  const AMMO_PICKUP_SIZE = C.AMMO_PICKUP_SIZE;
  const KITTEN_BONUS = C.KITTEN_BONUS;
  const KITTEN_TALK_MS = C.KITTEN_TALK_MS;
  const KITTEN_RUN_SPEED = C.KITTEN_RUN_SPEED;
  const KITTEN_LINES = C.KITTEN_LINES;
  const FLOAT_TEXT_MS = C.FLOAT_TEXT_MS;
  const SOUND_VOLUME = C.SOUND_VOLUME;
  const MUSIC_VOLUME = C.MUSIC_VOLUME;
  const MUSIC_CROSSFADE_SEC = C.MUSIC_CROSSFADE_SEC;
  const TOUCH_CONTROLS_KEY = C.TOUCH_CONTROLS_KEY;
  const ROOKIE_SCORE = C.ROOKIE_SCORE;
  const BOSS_SCORE = C.BOSS_SCORE;
  const TIME_LIMIT_MS = C.TIME_LIMIT_MS;
  const TIME_BONUS_PER_SECOND = C.TIME_BONUS_PER_SECOND;
  const LEADERBOARD_KEY = C.LEADERBOARD_KEY;
  const LEADERBOARD_LATEST_KEY = C.LEADERBOARD_LATEST_KEY;
  const LEADERBOARD_LIMIT = C.LEADERBOARD_LIMIT;
  const VERTIXE_TOP3_LINES = C.VERTIXE_TOP3_LINES;
  const NAME_MAX_CHARS = C.NAME_MAX_CHARS;
  const MUSIC_KEY = C.MUSIC_KEY;
  const SFX_KEY = C.SFX_KEY;
  const TOUCH_BUTTON_SIZE = C.TOUCH_BUTTON_SIZE;
  const TOUCH_BUTTON_ALPHA = C.TOUCH_BUTTON_ALPHA;
  const TOUCH_BUTTON_PRESSED_ALPHA = C.TOUCH_BUTTON_PRESSED_ALPHA;
  const TOUCH_BUTTON_GAP = C.TOUCH_BUTTON_GAP;
  const TOUCH_MARGIN_X = C.TOUCH_MARGIN_X;
  const TOUCH_CLUSTER_X = C.TOUCH_CLUSTER_X;
  const TOUCH_BUTTON_Y = C.TOUCH_BUTTON_Y;
  const HEALTH_BAR_WIDTH = C.HEALTH_BAR_WIDTH;
  const HEALTH_BAR_HEIGHT = C.HEALTH_BAR_HEIGHT;
  const BOSS_BAR_X = C.BOSS_BAR_X;
  const BOSS_BAR_Y = C.BOSS_BAR_Y;
  const BOSS_BAR_W = C.BOSS_BAR_W;
  const BOSS_BAR_H = C.BOSS_BAR_H;
  const CORNER_Y = C.CORNER_Y;
  const PAUSE_X = C.PAUSE_X;
  const TOUCH_TOGGLE_X = C.TOUCH_TOGGLE_X;
  const MUSIC_X = C.MUSIC_X;
  const SPEAKER_X = C.SPEAKER_X;
  const BOSS_MAX_HP = C.BOSS_MAX_HP;
  const BOSS_STUCK_PUNCH_DAMAGE = C.BOSS_STUCK_PUNCH_DAMAGE;
  const BOSS_STUCK_SHOT_DAMAGE = C.BOSS_STUCK_SHOT_DAMAGE;
  const BOSS_STUCK_MAJOR_HITS = C.BOSS_STUCK_MAJOR_HITS;
  const BOSS_FREE_PUNCH_DAMAGE = C.BOSS_FREE_PUNCH_DAMAGE;
  const BOSS_FREE_SHOT_DAMAGE = C.BOSS_FREE_SHOT_DAMAGE;
  const BOSS_STUCK_MS = C.BOSS_STUCK_MS;
  const BOSS_TELEGRAPH_MS = C.BOSS_TELEGRAPH_MS;
  const BOSS_INTRO_MS = C.BOSS_INTRO_MS;
  const BOSS_RECOVER_MS = C.BOSS_RECOVER_MS;
  const BOSS_CHARGE_SPEED = C.BOSS_CHARGE_SPEED;
  const BOSS_W = C.BOSS_W;
  const BOSS_H = C.BOSS_H;
  const BOSS_CHARGE_DAMAGE = C.BOSS_CHARGE_DAMAGE;
  const BOSS_KNOCKBACK_SPEED = C.BOSS_KNOCKBACK_SPEED;
  const BOSS_KNOCKBACK_LIFT = C.BOSS_KNOCKBACK_LIFT;
  const BOSS_AMMO_DROP_MIN_MS = C.BOSS_AMMO_DROP_MIN_MS;
  const BOSS_AMMO_DROP_MAX_MS = C.BOSS_AMMO_DROP_MAX_MS;
  const BOSS_AMMO_DROP_AMOUNT = C.BOSS_AMMO_DROP_AMOUNT;
  const ARENA_WALL_THICK = C.ARENA_WALL_THICK;
  const ARENA_WALL_H = C.ARENA_WALL_H;
  const BOSS_FLASH_MS = C.BOSS_FLASH_MS;
  const BOSS_DEFEAT_TALK_MS = C.BOSS_DEFEAT_TALK_MS;
  const CUBE_TAUNT_MS = C.CUBE_TAUNT_MS;
  const CUBE_ESCAPE_SPEED = C.CUBE_ESCAPE_SPEED;
  const CUBE_ESCAPE_MS = C.CUBE_ESCAPE_MS;
  const BOSS_DEFEAT_LINES = C.BOSS_DEFEAT_LINES;
  const CUBE_TAUNT = C.CUBE_TAUNT;
  const BLOCKSTER_SIZE = C.BLOCKSTER_SIZE;
  const BLOCKSTER_TALK_MS = C.BLOCKSTER_TALK_MS;
  const BLOCKSTER_LINE = C.BLOCKSTER_LINE;
  const BLOCKSTER_RESCUED_TEXT = C.BLOCKSTER_RESCUED_TEXT;
  const CAGE_BREAK_MS = C.CAGE_BREAK_MS;
  const LIFT_AFTER_RESCUE_MS = C.LIFT_AFTER_RESCUE_MS;
  const CAGE_FEET_Y = C.CAGE_FEET_Y;
  const CHECKPOINT_HALF_W = C.CHECKPOINT_HALF_W;
  const CHECKPOINT_HALF_H = C.CHECKPOINT_HALF_H;
  const CHECKPOINT_SAFE_MS = C.CHECKPOINT_SAFE_MS;
  const CHECKPOINT_STANDOFF = C.CHECKPOINT_STANDOFF;
  const F2_MAX_HEALTH = C.F2_MAX_HEALTH;
  const UNLOCK_KEY = C.UNLOCK_KEY;
  const SPIKE_DAMAGE = C.SPIKE_DAMAGE;
  const SPIKE_TICK_MS = C.SPIKE_TICK_MS;
  const SPIKE_H = C.SPIKE_H;
  const LIFT_SQUASH_DAMAGE = C.LIFT_SQUASH_DAMAGE;
  const LIFT_SQUASH_COOLDOWN_MS = C.LIFT_SQUASH_COOLDOWN_MS;
  const RATCHET_FULL_MS = C.RATCHET_FULL_MS;
  const RATCHET_MIN_DAMAGE = C.RATCHET_MIN_DAMAGE;
  const RATCHET_FULL_DAMAGE = C.RATCHET_FULL_DAMAGE;
  const RATCHET_MIN_KNOCKBACK = C.RATCHET_MIN_KNOCKBACK;
  const RATCHET_FULL_KNOCKBACK = C.RATCHET_FULL_KNOCKBACK;
  const RATCHET_COOLDOWN_MS = C.RATCHET_COOLDOWN_MS;
  const RATCHET_BONUS_RANGE = C.RATCHET_BONUS_RANGE;
  const RATCHET_BONUS_REACH = C.RATCHET_BONUS_REACH;
  const F2_HEAL_MIN_PCT = C.F2_HEAL_MIN_PCT;
  const F2_HEAL_MAX_PCT = C.F2_HEAL_MAX_PCT;
  const GEAR_ROOKIE_SCORE = C.GEAR_ROOKIE_SCORE;
  const GEAR_ROOKIE_MIN_DAMAGE = C.GEAR_ROOKIE_MIN_DAMAGE;
  const GEAR_ROOKIE_MAX_DAMAGE = C.GEAR_ROOKIE_MAX_DAMAGE;
  const GEAR_ROOKIE_CHARGE_MS = C.GEAR_ROOKIE_CHARGE_MS;
  const GEAR_ROOKIE_MIN_MS = C.GEAR_ROOKIE_MIN_MS;
  const GEAR_ROOKIE_AGGRO = C.GEAR_ROOKIE_AGGRO;
  const GEAR_ROOKIE_HIT_RANGE = C.GEAR_ROOKIE_HIT_RANGE;
  const GEAR_ROOKIE_COOL_MS = C.GEAR_ROOKIE_COOL_MS;
  const GEAR_ROOKIE_SWING_MS = C.GEAR_ROOKIE_SWING_MS;
  const GEAR_DASH_SPEED = C.GEAR_DASH_SPEED;
  const GEAR_ROOKIE_DASH_PAUSE_MS = C.GEAR_ROOKIE_DASH_PAUSE_MS;
  const LEDGE_SHAKE_MS = C.LEDGE_SHAKE_MS;
  const JUNIOR_SCORE = C.JUNIOR_SCORE;
  const JUNIOR_DAMAGE = C.JUNIOR_DAMAGE;
  const JUNIOR_SPEED_MULT = C.JUNIOR_SPEED_MULT;
  const GEAR_BOSS_MAX_HP = C.GEAR_BOSS_MAX_HP;
  const GEAR_BOSS_SCORE = C.GEAR_BOSS_SCORE;
  const GEAR_BOSS_W = C.GEAR_BOSS_W;
  const GEAR_BOSS_H = C.GEAR_BOSS_H;
  const GEAR_BOSS_WINDUP_MS = C.GEAR_BOSS_WINDUP_MS;
  const GEAR_BOSS_RISE_MS = C.GEAR_BOSS_RISE_MS;
  const GEAR_BOSS_SLAM_MS = C.GEAR_BOSS_SLAM_MS;
  const GEAR_BOSS_RECOVER_MS = C.GEAR_BOSS_RECOVER_MS;
  const GEAR_BOSS_STUCK_MS = C.GEAR_BOSS_STUCK_MS;
  const GEAR_BOSS_JUMP_PX = C.GEAR_BOSS_JUMP_PX;
  const GEAR_BOSS_LAND_W = C.GEAR_BOSS_LAND_W;
  const GEAR_BOSS_SLAM_DAMAGE = C.GEAR_BOSS_SLAM_DAMAGE;
  const GEAR_BOSS_STUCK_PUNCH = C.GEAR_BOSS_STUCK_PUNCH;
  const GEAR_BOSS_STUCK_SHOT = C.GEAR_BOSS_STUCK_SHOT;
  const GEAR_BOSS_FREE_PUNCH = C.GEAR_BOSS_FREE_PUNCH;
  const GEAR_BOSS_FREE_SHOT = C.GEAR_BOSS_FREE_SHOT;
  const GEAR_BOSS_STUCK_HITS = C.GEAR_BOSS_STUCK_HITS;
  const EDGE_TALK_MS = C.EDGE_TALK_MS;
  const EDGE_SIZE = C.EDGE_SIZE;
  const EDGE_LINE = C.EDGE_LINE;
  const EDGE_RESCUED_TEXT = C.EDGE_RESCUED_TEXT;
  const GEAR_BOSS_LINES = C.GEAR_BOSS_LINES;
  const SWITCH_DEFS = C.SWITCH_DEFS;
  const SWITCH_WRONG_LINES = C.SWITCH_WRONG_LINES;
  const FACTORY_CAT_LINES = C.FACTORY_CAT_LINES;
  const F2_PHASE2_X = C.F2_PHASE2_X;
  const F2_PHASE3_X = C.F2_PHASE3_X;
  const F2_BOSS_CP_X = C.F2_BOSS_CP_X;
  const F2_BOSS_DOOR_X = C.F2_BOSS_DOOR_X;
  const F2_ARENA_SPAN = C.F2_ARENA_SPAN;
  const F2_SWITCH_X0 = C.F2_SWITCH_X0;
  const F2_SWITCH_GAP = C.F2_SWITCH_GAP;
  const F2_GATE_X = C.F2_GATE_X;
  const CLUE_X = C.CLUE_X;
  const F3_MAX_HEALTH = C.F3_MAX_HEALTH;
  const PLASMA_DAMAGE = C.PLASMA_DAMAGE;
  const PLASMA_COOLDOWN_MS = C.PLASMA_COOLDOWN_MS;
  const PLASMA_SPEED = C.PLASMA_SPEED;
  const PLASMA_LIFE_MS = C.PLASMA_LIFE_MS;
  const PLASMA_W = C.PLASMA_W;
  const PLASMA_H = C.PLASMA_H;
  const POWER_ROOKIE_SCORE = C.POWER_ROOKIE_SCORE;
  const POWER_TOUCH_DAMAGE = C.POWER_TOUCH_DAMAGE;
  const POWER_SIGHT = C.POWER_SIGHT;
  const POWER_SAFE = C.POWER_SAFE;
  const WHITE_CUBE_DAMAGE = C.WHITE_CUBE_DAMAGE;
  const WHITE_CUBE_SPEED = C.WHITE_CUBE_SPEED;
  const WHITE_CUBE_KNOCK = C.WHITE_CUBE_KNOCK;
  const WHITE_CUBE_LIFT = C.WHITE_CUBE_LIFT;
  const WHITE_CUBE_SIZE = C.WHITE_CUBE_SIZE;
  const POWER_SHOT_MIN_MS = C.POWER_SHOT_MIN_MS;
  const POWER_SHOT_MAX_MS = C.POWER_SHOT_MAX_MS;
  const PANEL_TICK_MS = C.PANEL_TICK_MS;
  const YELLOW_PANEL_DPS = C.YELLOW_PANEL_DPS;
  const COLOR_PANEL_DPS = C.COLOR_PANEL_DPS;
  const YELLOW_ON_MS = C.YELLOW_ON_MS;
  const YELLOW_OFF_MS = C.YELLOW_OFF_MS;
  const COIL_MAX_HP = C.COIL_MAX_HP;
  const COIL_SCORE = C.COIL_SCORE;
  const COIL_W = C.COIL_W;
  const COIL_H = C.COIL_H;
  const COIL_WARN_MS = C.COIL_WARN_MS;
  const COIL_ZAP_MS = C.COIL_ZAP_MS;
  const COIL_SWEEP_MS = C.COIL_SWEEP_MS;
  const COIL_GAP_MS = C.COIL_GAP_MS;
  const COIL_DROP_MS = C.COIL_DROP_MS;
  const COIL_REPAIR_MS = C.COIL_REPAIR_MS;
  const COIL_RISE_MS = C.COIL_RISE_MS;
  const COIL_LASER_W = C.COIL_LASER_W;
  const COIL_LASER_THICK = C.COIL_LASER_THICK;
  const COIL_YELLOW_DAMAGE = C.COIL_YELLOW_DAMAGE;
  const COIL_RED_DAMAGE = C.COIL_RED_DAMAGE;
  const COIL_LASER_GREEN = C.COIL_LASER_GREEN;
  const COIL_LASER_BLUE = C.COIL_LASER_BLUE;
  const COIL_FLOAT_LIFT = C.COIL_FLOAT_LIFT;
  const COIL_POGO_MS = C.COIL_POGO_MS;
  const QUADRA_TALK_MS = C.QUADRA_TALK_MS;
  const QUADRA_SIZE = C.QUADRA_SIZE;
  const QUADRA_RESCUED_TEXT = C.QUADRA_RESCUED_TEXT;
  const QUADRA_LINES = C.QUADRA_LINES;
  const COIL_BREAK_LINES = C.COIL_BREAK_LINES;
  const POWER_WRONG_LINES = C.POWER_WRONG_LINES;
  const HEN_HINT_EVERY = C.HEN_HINT_EVERY;
  const HEN_HINT_LINES = C.HEN_HINT_LINES;
  const CORE_CAT_LINES = C.CORE_CAT_LINES;
  const F3_PHASE2_X = C.F3_PHASE2_X;
  const F3_PHASE3_X = C.F3_PHASE3_X;
  const F3_BOSS_CP_X = C.F3_BOSS_CP_X;
  const F3_SWITCH_X0 = C.F3_SWITCH_X0;
  const F3_SWITCH_GAP = C.F3_SWITCH_GAP;
  const F3_LEVER_X = C.F3_LEVER_X;
  const F3_GATE_X = C.F3_GATE_X;
  const F3_BOSS_DOOR_X = C.F3_BOSS_DOOR_X;
  const F3_ARENA_SPAN = C.F3_ARENA_SPAN;
  const CORE_HINT = C.CORE_HINT;
  const VIEW_WIDTH = C.VIEW_WIDTH;
  const VIEW_HEIGHT = C.VIEW_HEIGHT;
  const WORLD_HEIGHT = C.WORLD_HEIGHT;
  const GROUND_TOP = C.GROUND_TOP;
  let PHASE2_X = C.PHASE2_X;
  let PHASE3_X = C.PHASE3_X;
  let BOSS_CP_X = C.BOSS_CP_X;
  let BOSS_DOOR_X = C.BOSS_DOOR_X;
  const BOSS_DOOR_W = C.BOSS_DOOR_W;
  let ARENA_LEFT = C.ARENA_LEFT;
  let ARENA_RIGHT = C.ARENA_RIGHT;
  let LIFT_X = C.LIFT_X;
  let WORLD_WIDTH = C.WORLD_WIDTH;
  const PLAYER_SIZE = C.PLAYER_SIZE;
  const FIST_RADIUS = C.FIST_RADIUS;
  const FIST_GAP = C.FIST_GAP;
  const FIST_OFFSET = C.FIST_OFFSET;
  const ROOKIE_SIZE = C.ROOKIE_SIZE;
  const ROOKIE_FIST_RADIUS = C.ROOKIE_FIST_RADIUS;
  const ROOKIE_FIST_GAP = C.ROOKIE_FIST_GAP;
  const ROOKIE_FIST_OFFSET = C.ROOKIE_FIST_OFFSET;
  const START_X = C.START_X;
  const START_Y = C.START_Y;
  const FONT = C.FONT;
  const HINT_BAR_HEIGHT = C.HINT_BAR_HEIGHT;
  const KEYBOARD_HINT = C.KEYBOARD_HINT;
  const FACTORY_HINT = C.FACTORY_HINT;
  const TOUCH_HINT = C.TOUCH_HINT;

  const textureFor = VX.textures.textureFor;
  const arrowTexture = VX.textures.arrowTexture;
  const makeGunIcon = VX.textures.makeGunIcon;
  const makeRookieTexture = VX.textures.makeRookieTexture;
  const makeGearRookieTexture = VX.textures.makeGearRookieTexture;
  const makePowerRookieTexture = VX.textures.makePowerRookieTexture;
  const makePowerJuniorTexture = VX.textures.makePowerJuniorTexture;
  const makePlasmaTexture = VX.textures.makePlasmaTexture;
  const makeJuniorTexture = VX.textures.makeJuniorTexture;
  const makeRatchetTexture = VX.textures.makeRatchetTexture;
  const makeEdgeTexture = VX.textures.makeEdgeTexture;
  const makeBlocksterTexture = VX.textures.makeBlocksterTexture;
  const makeProfessorTexture = VX.textures.makeProfessorTexture;
  const makeCabinetTextures = VX.textures.makeCabinetTextures;
  const makeShapeKitten = VX.textures.makeShapeKitten;
  const makeGearTexture = VX.textures.makeGearTexture;
  const makeQuadraTexture = VX.textures.makeQuadraTexture;
  const makePlayerTexture = VX.textures.makePlayerTexture;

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
  // Floor 1 has no parkour climb. Hen-Fish waits on open lobby ground.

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
  ];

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
    { x: 3300, platformTop: GROUND_TOP, kind: "upgrade" },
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

  // Hen-Fish hides on the lobby floor, on open ground between the last step and the atrium.
  let KITTEN_SPOT = { x: 4280, platformTop: GROUND_TOP };

  let CHECKPOINT_SPOTS = [
    { x: 160, platformTop: GROUND_TOP },
    { x: PHASE2_X, platformTop: GROUND_TOP },
    { x: PHASE3_X, platformTop: GROUND_TOP },
    { x: BOSS_CP_X, platformTop: GROUND_TOP, arena: true }
  ];

  // Captured once, while the lets still hold the lobby. applyFloor(1) puts them back.
  const F1_SOLIDS = SOLIDS;
  const F1_ROOKIES = ROOKIE_SPOTS;
  const F1_CABINETS = CABINETS;
  const F1_CHECKPOINTS = CHECKPOINT_SPOTS;
  const F1_KITTEN = KITTEN_SPOT;
  const F1_HANGING = [];
  const F1_GEARS = [];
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
  let f4Built = null;
  let f5Built = null;
  let f6Built = null;
  let floorHop = false;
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
  let hasOoze = false;
  let hasWave = false;
  let hasFlail = false;
  let hasRhombus = false;
  let playerUpgrade = null;
  let upgradeFrame = null;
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
      if (n >= 6) {
        return 6;
      }
      if (n >= 5) {
        return 5;
      }
      if (n >= 4) {
        return 4;
      }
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
    // Two climbs. The first starts on a shelf a gear lift already reaches.
    // The second climbs off the floor.
    const f2Climbs = [
      makeParkour(3280, 760, "a"),
      makeParkour(7120, GROUND_TOP, "d")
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
        { x: 2220, platformTop: GROUND_TOP, kind: "upgrade" },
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
        { x: F2_BOSS_CP_X, platformTop: GROUND_TOP, arena: true }
      ],
      // Two climbs. One kitten is chosen each run.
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
        { x: 2580, platformTop: GROUND_TOP, kind: "upgrade" },
        { x: 3100, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo },
        { x: 4580, platformTop: GROUND_TOP, kind: "heal" },
        { x: 6200, platformTop: GROUND_TOP, kind: "ammo", ammo: ammo },
        { x: 7400, platformTop: GROUND_TOP, kind: "plasma" },
        { x: 8800, platformTop: GROUND_TOP, kind: "heal" },
        { x: 10840, platformTop: GROUND_TOP, kind: "heal" },
        { x: 12440, platformTop: GROUND_TOP, kind: "heal" },
        { x: 13680, platformTop: GROUND_TOP, kind: "heal" },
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
        { x: F3_BOSS_CP_X, platformTop: GROUND_TOP, arena: true }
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
    activeFloor = id === 6 ? 6 : id === 5 ? 5 : id === 4 ? 4 : id === 3 ? 3 : id === 2 ? 2 : 1;
    if (activeFloor === 6) {
      const built = VX.floor6.build();
      f6Built = built;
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
      MAX_HEALTH = C.F6_MAX_HEALTH + siblingHpBonus();
      return;
    }
    if (activeFloor === 5) {
      const built = VX.floor5.build();
      f5Built = built;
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
      MAX_HEALTH = C.F5_MAX_HEALTH + siblingHpBonus();
      return;
    }
    if (activeFloor === 4) {
      const built = VX.floor4.build();
      f4Built = built;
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
      MAX_HEALTH = C.F4_MAX_HEALTH + siblingHpBonus();
      return;
    }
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
      MAX_HEALTH = F3_MAX_HEALTH + siblingHpBonus();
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
      MAX_HEALTH = F2_MAX_HEALTH + siblingHpBonus();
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
    MAX_HEALTH = F1_LAYOUT.maxHealth + siblingHpBonus();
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
  let playTapQueue = [];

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
  let magRounds = 0;
  let reloading = false;
  let reloadMs = 0;
  let reloadDuration = 0;
  let fireCooldown = 0;
  let gunIcon;
  let ammoText;
  let reloadBar;
  let reloadFill;

  let secretScore = 0;
  let rookiePoints = 0;
  let bossPoints = 0;
  let rookiesDefeated = 0;
  let bossDefeated = false;
  let timeLeftMs = TIME_LIMIT_MS;
  let runElapsedMs = 0;
  let scoreText = null;
  let totalScoreText = null;
  let siblingHudText = null;
  let climbCarry = 0;
  let timerText = null;
  let finalScore = 0;
  let finalElapsedMs = 0;
  let naming = false;
  let nameEntry = "";
  let nameSaved = false;
  let nameField = null;
  let namePrompt = null;
  let resultsBoardNodes = [];
  let resultsEndButtons = [];
  let resultsIndex = 0;
  let resultsPadOn = false;
  let kitten = null;

  let audioCtx = null;
  let muted = !readStoredFlag(SFX_KEY, true);
  let musicOn = readStoredFlag(MUSIC_KEY, true);
  let musicTrack = "level";
  let musicGraph = false;
  let musicMaster = null;
  let levelGain = null;
  let bossGain = null;
  let titleGain = null;
  let boardGain = null;
  let musicTimer = null;
  let noiseBuf = null;
  let resultsMusicWas = "level";
  const levelCursor = { time: 0, step: 0 };
  const bossCursor = { time: 0, step: 0 };
  const titleCursor = { time: 0, step: 0 };
  const boardCursor = { time: 0, step: 0 };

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

  function textureAlreadyQueued(scene, key) {
    if (scene.textures.exists(key)) {
      return true;
    }
    const scenes = scene.game && scene.game.scene ? scene.game.scene.scenes : [];
    for (let s = 0; s < scenes.length; s += 1) {
      const loader = scenes[s].load;
      if (!loader) {
        continue;
      }
      const buckets = [loader.list, loader.inflight, loader.queue];
      for (let b = 0; b < buckets.length; b += 1) {
        const bucket = buckets[b];
        const entries = bucket && (bucket.list || bucket.entries);
        if (!entries) {
          continue;
        }
        for (let i = 0; i < entries.length; i += 1) {
          if (entries[i] && entries[i].key === key) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function preload() {
    if (!textureAlreadyQueued(this, "hen-sit")) {
      this.load.image("hen-sit", "../assets/henfish-sitting.webp");
    }
    if (!textureAlreadyQueued(this, "hen-run")) {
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
    if (activeFloor === 4 && f4Built) {
      for (let i = 0; i < f4Built.kittens.length; i += 1) {
        spots.push(["kitten-spot", f4Built.kittens[i].x, f4Built.kittens[i].platformTop]);
      }
    }
    if (activeFloor === 5 && f5Built) {
      for (let i = 0; i < f5Built.kittens.length; i += 1) {
        spots.push(["kitten-spot", f5Built.kittens[i].x, f5Built.kittens[i].platformTop]);
      }
    }
    if (activeFloor === 6 && f6Built) {
      for (let i = 0; i < f6Built.kittens.length; i += 1) {
        spots.push(["kitten-spot", f6Built.kittens[i].x, f6Built.kittens[i].platformTop]);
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
    } else if (activeFloor === 1) {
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
    const hintCopy = activeFloor === 6 ? VX.floor6.HINT : activeFloor === 5 ? VX.floor5.HINT : activeFloor === 4 ? VX.floor4.HINT : activeFloor === 3 ? CORE_HINT : activeFloor === 2 ? FACTORY_HINT : KEYBOARD_HINT;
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
      arena: !!spec.arena,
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
      VX.fx.checkpoint(cp.lamp.scene, cp, true);
    }
  }

  function arenaCheckpoint() {
    for (let i = checkpoints.length - 1; i >= 0; i -= 1) {
      if (checkpoints[i].arena) {
        return checkpoints[i];
      }
    }
    return null;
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
    const p2 = VX.coop && VX.coop.partner ? VX.coop.partner() : null;
    for (let i = 0; i < checkpoints.length; i += 1) {
      const cp = checkpoints[i];
      const dx = Math.abs(player.x - cp.x);
      const feet = player.body.bottom;
      let inside = dx < CHECKPOINT_HALF_W && Math.abs(feet - cp.platformTop) < CHECKPOINT_HALF_H;
      if (!inside && p2 && p2.body) {
        inside = Math.abs(p2.x - cp.x) < CHECKPOINT_HALF_W && Math.abs(p2.body.bottom - cp.platformTop) < CHECKPOINT_HALF_H;
      }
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
    reloadBar = scene.add.rectangle(48, 90, 132, 6, 0x141820, 0.94);
    reloadBar.setOrigin(0, 0.5);
    reloadBar.setStrokeStyle(1, 0xffe08a, 0.95);
    reloadBar.setScrollFactor(0);
    reloadBar.setDepth(25);
    reloadBar.setVisible(false);
    reloadBar.setName("reload-bar");
    reloadFill = scene.add.rectangle(50, 90, 128, 3, 0xffe08a, 1);
    reloadFill.setOrigin(0, 0.5);
    reloadFill.setScrollFactor(0);
    reloadFill.setDepth(26);
    reloadFill.setVisible(false);
    reloadFill.setName("reload-bar-fill");
  }

  function carriesMag() {
    return !hasPlasma && (hasRhombus || hasWave || hasGun);
  }

  function magSize() {
    if (hasRhombus) {
      return C.RHOMBUS_MAG_SIZE;
    }
    if (hasWave) {
      return C.WAVE_MAG_SIZE;
    }
    if (hasGun) {
      return C.GUN_MAG_SIZE;
    }
    return 0;
  }

  function paintReloadBar() {
    if (!reloadBar || !reloadFill) {
      return;
    }
    const show = reloading && carriesMag();
    reloadBar.setVisible(show);
    reloadFill.setVisible(show);
    if (!show) {
      return;
    }
    const ratio = reloadDuration <= 0 ? 1 : 1 - reloadMs / reloadDuration;
    reloadFill.setScale(Math.max(0.001, Phaser.Math.Clamp(ratio, 0, 1)), 1);
  }

  function updateAmmoHud() {
    if (!ammoText) {
      return;
    }
    if (hasPlasma) {
      ammoText.setText("∞");
      ammoText.setColor("#ffe14a");
      paintReloadBar();
      return;
    }
    if (reloading && carriesMag()) {
      if (hasRhombus) {
        ammoText.setText("Mag " + magRounds + "/" + magSize() + " | Ammo " + shown(ammo) + "  Reloading...");
      } else {
        ammoText.setText("Reloading...");
      }
      ammoText.setColor("#ffe08a");
      paintReloadBar();
      return;
    }
    if (carriesMag()) {
      const size = magSize();
      ammoText.setText("Mag " + magRounds + "/" + size + " | Ammo " + shown(ammo));
      ammoText.setColor(ammo <= 0 ? "#ffb086" : "#f4f6fb");
      paintReloadBar();
      return;
    }
    ammoText.setText(shown(ammo));
    ammoText.setColor(ammo <= 0 ? "#ffb086" : "#f4f6fb");
    paintReloadBar();
  }

  function beginReload() {
    if (hasPlasma || !carriesMag() || reloading) {
      return;
    }
    if (ammo <= 0) {
      magRounds = 0;
      reloading = false;
      updateAmmoHud();
      return;
    }
    reloading = true;
    reloadDuration = hasRhombus ? C.RHOMBUS_RELOAD_MS : hasWave ? C.WAVE_RELOAD_MS : C.GUN_RELOAD_MS;
    reloadMs = reloadDuration;
    playSound("reload");
    updateAmmoHud();
  }

  function finishReload() {
    reloading = false;
    reloadMs = 0;
    magRounds = Math.min(magSize(), Math.max(0, ammo));
    playSound("reloadDone");
    updateAmmoHud();
  }

  function armLoaded() {
    reloading = false;
    reloadMs = 0;
    reloadDuration = 0;
    if (hasPlasma || !carriesMag()) {
      magRounds = 0;
    } else {
      magRounds = Math.min(magSize(), Math.max(0, ammo));
    }
    updateAmmoHud();
  }

  function tickWeaponClock(delta) {
    if (fireCooldown > 0) {
      fireCooldown = Math.max(0, fireCooldown - delta);
    }
    if (!reloading) {
      return;
    }
    reloadMs = Math.max(0, reloadMs - delta);
    paintReloadBar();
    if (reloadMs <= 0) {
      finishReload();
    }
  }

  function spendRound() {
    if (reloading || fireCooldown > 0) {
      return false;
    }
    if (ammo <= 0 || magRounds <= 0) {
      if (ammo > 0 && magRounds <= 0) {
        beginReload();
      }
      return false;
    }
    ammo -= 1;
    magRounds -= 1;
    fireCooldown = scaleTime(hasRhombus ? C.RHOMBUS_FIRE_MS : FIRE_COOLDOWN_MS);
    updateAmmoHud();
    if (magRounds <= 0 && ammo > 0) {
      beginReload();
    }
    return true;
  }

  function reloadIfEmpty() {
    if (carriesMag() && magRounds <= 0 && ammo > 0 && !reloading) {
      beginReload();
    }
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
    let n = Math.round(amount);
    if (n <= 0 || hasPlasma) {
      return 0;
    }
    ammo += n;
    if (carriesMag()) {
      updateAmmoHud();
    }
    return n;
  }

  function pickupAmmo(amount) {
    let n = Math.round(amount);
    if (VX.siblings) {
      n += VX.siblings.ammoBonus();
    }
    return addAmmo(n);
  }

  // One cabinet or ground cube. Never more than the chapter cap.
  function chapterPickupShots(amount) {
    const n = Math.round(amount);
    if (n <= 0) {
      return 0;
    }
    return Math.min(CH1_MAX_AMMO_PICKUP, n);
  }

  function upgradeSpec(floor) {
    if (floor === 2) {
      return { floor: 2, kind: "speed", color: 0xf5d90a, css: "#f5d90a", banner: "Yellow Speed!" };
    }
    if (floor === 3) {
      return { floor: 3, kind: "fire", color: 0x3cba6a, css: "#3cba6a", banner: "Green Reload!" };
    }
    if (floor === 4) {
      return { floor: 4, kind: "damage", color: 0xb06cff, css: "#b06cff", banner: "Purple Damage!" };
    }
    if (floor === 5) {
      return { floor: 5, kind: "gold", color: 0xffb000, css: "#ffb000", banner: "Gold Boost!" };
    }
    if (floor === 6) {
      return { floor: 6, kind: "white", color: 0xffffff, css: "#ffffff", banner: "White Boost!" };
    }
    return { floor: 1, kind: "armor", color: 0xe23b3b, css: "#e23b3b", banner: "Red Armor!" };
  }

  function upgradeSpeedMul() {
    if (!playerUpgrade) {
      return 1;
    }
    if (playerUpgrade.kind === "speed") {
      return C.UPGRADE_SPEED;
    }
    if (playerUpgrade.kind === "gold") {
      return C.UPGRADE_GOLD_SPEED;
    }
    if (playerUpgrade.kind === "white") {
      return C.UPGRADE_WHITE_SPEED;
    }
    return 1;
  }

  function upgradeDamageMul() {
    if (!playerUpgrade) {
      return 1;
    }
    if (playerUpgrade.kind === "damage") {
      return C.UPGRADE_DAMAGE;
    }
    if (playerUpgrade.kind === "gold") {
      return C.UPGRADE_GOLD_DAMAGE;
    }
    if (playerUpgrade.kind === "white") {
      return C.UPGRADE_WHITE_DAMAGE;
    }
    return 1;
  }

  function upgradeArmorMul() {
    if (!playerUpgrade) {
      return 1;
    }
    if (playerUpgrade.kind === "armor") {
      return C.UPGRADE_ARMOR;
    }
    if (playerUpgrade.kind === "gold") {
      return C.UPGRADE_GOLD_ARMOR;
    }
    if (playerUpgrade.kind === "white") {
      return C.UPGRADE_WHITE_ARMOR;
    }
    return 1;
  }

  function upgradeFireMul() {
    if (playerUpgrade && playerUpgrade.kind === "fire") {
      return C.UPGRADE_FIRE;
    }
    return 1;
  }

  function siblingHpBonus() {
    return VX.siblings ? VX.siblings.hpBonus() : 0;
  }

  function siblingSpeedMul() {
    return VX.siblings ? VX.siblings.speedMul() : 1;
  }

  function siblingJumpMul() {
    return VX.siblings ? VX.siblings.jumpMul() : 1;
  }

  function siblingFireMul() {
    return VX.siblings ? VX.siblings.fireMul() : 1;
  }

  function siblingPunchMul() {
    return VX.siblings ? VX.siblings.punchMul() : 1;
  }

  function siblingStompMul() {
    return VX.siblings ? VX.siblings.stompMul() : 1;
  }

  function jumpVelocity() {
    return JUMP_VELOCITY * siblingJumpMul();
  }

  function scaleTime(ms) {
    const mul = upgradeFireMul() * siblingFireMul();
    if (mul === 1) {
      return ms;
    }
    return Math.max(1, Math.round(ms * mul));
  }

  function scaleDamage(amount) {
    const mul = upgradeDamageMul();
    if (mul === 1) {
      return amount;
    }
    return Math.max(1, Math.round(amount * mul));
  }

  function scalePunch(amount) {
    return scaleDamage(Math.max(1, Math.round(amount * siblingPunchMul())));
  }

  function scaleStomp(amount) {
    return scaleDamage(Math.max(1, Math.round(amount * siblingStompMul())));
  }

  function scaleHurt(amount) {
    const mul = upgradeArmorMul();
    if (mul === 1) {
      return amount;
    }
    return Math.max(1, Math.round(amount * mul));
  }

  function playerRunSpeed() {
    return BASE_RUN_SPEED * VERTIXE_SPEED * upgradeSpeedMul() * siblingSpeedMul();
  }

  function grantUpgrade(scene, x, y) {
    const spec = upgradeSpec(activeFloor);
    playerUpgrade = spec;
    if (spec.kind === "armor") {
      MAX_HEALTH += C.UPGRADE_HP;
      health = Math.min(MAX_HEALTH, health + C.UPGRADE_HP);
      updateHealthBar();
    }
    if (upgradeFrame) {
      const thick = spec.kind === "white" ? 8 : 5;
      upgradeFrame.setStrokeStyle(thick, spec.color, 1);
      upgradeFrame.setVisible(true);
      upgradeFrame.setData("color", spec.color);
      upgradeFrame.setData("kind", spec.kind);
      upgradeFrame.setData("thick", thick);
    }
    floatText(scene, x, y, spec.banner, spec.css, 18);
    playSound("upgrade");
  }

  function grantGun(startAmmo) {
    if (hasPlasma) {
      return 0;
    }
    const first = !hasGun;
    hasGun = true;
    const gained = addAmmo(startAmmo);
    armLoaded();
    if (first) {
      showAmmoHud();
      applyTouchVisibility();
    }
    return gained;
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
    if (kind === "power-junior") {
      return C.POWER_JUNIOR_SCORE;
    }
    return ROOKIE_SCORE;
  }

  function rookieMoveSpeed(rookie) {
    const scale = rookie.kind === "junior" ? JUNIOR_SPEED_MULT : 1;
    const mode = rookie.mode === "chase" ? ROOKIE_SPEED : ROOKIE_PATROL_SPEED;
    let speed = BASE_RUN_SPEED * mode * scale;
    if (rookie.haste && rookie.haste > 1) {
      speed *= rookie.haste;
    }
    if (rookie.slowMs > 0) {
      speed *= C.OOZE_SLOW_FACTOR;
    }
    return speed;
  }

  function tickEnemySlow(rookie, delta) {
    if (!rookie.slowMs) {
      return;
    }
    rookie.slowMs = Math.max(0, rookie.slowMs - delta);
    if (!rookie.ooze) {
      return;
    }
    const sprite = rookie.sprite;
    const feet = sprite.body ? sprite.body.bottom : sprite.y + ROOKIE_SIZE / 2;
    rookie.ooze.setPosition(sprite.x, feet - 6);
    const now = sprite.scene && sprite.scene.time ? sprite.scene.time.now : 0;
    const pulse = 0.55 + 0.4 * Math.abs(Math.sin(now / 90));
    rookie.ooze.setVisible(rookie.slowMs > 0);
    rookie.ooze.setAlpha(rookie.slowMs > 0 ? pulse : 0);
  }

  function textureForRookie(kind) {
    if (kind === "gear") {
      return "gear-rookie";
    }
    if (kind === "junior") {
      return "junior";
    }
    if (kind === "power") {
      return "power-rookie";
    }
    if (kind === "power-junior") {
      return "power-junior";
    }
    return "rookie";
  }

  function spawnRookie(scene, solids, spot) {
    const kind = spot.kind || "rookie";
    const bossClone = !!spot.isBossClone;
    const texture = spot.texture || textureForRookie(kind);
    const spawnY = spot.platformTop - ROOKIE_SIZE / 2 - 6;
    const sprite = scene.physics.add.sprite(spot.x, spawnY, texture);
    sprite.setCollideWorldBounds(true);
    sprite.setBounce(0);
    sprite.setDrag(0, 0);
    sprite.setMaxVelocity(4000, MAX_FALL_SPEED);
    sprite.setDepth(6);
    sprite.setName("rookie");
    sprite.clearTint();
    sprite.setData("kind", kind);
    sprite.setData("isBossClone", bossClone);
    sprite.setData("points", bossClone ? C.CLONE_SCORE : enemyPointsFor(kind));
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
      hp: spot.hp || (bossClone ? C.CLONE_HP : (kind === "power-junior" ? C.POWER_JUNIOR_HP : ROOKIE_MAX_HP)),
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
      airGraceMs: 0,
      takeoffFeet: 0,
      state: "live",
      wait: 0,
      spawnX: spot.x,
      spawnY: spawnY,
      canRespawn: canRespawn,
      kind: kind,
      isBossClone: bossClone,
      points: bossClone ? C.CLONE_SCORE : enemyPointsFor(kind),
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
      shotWait: kind === "power" || kind === "power-junior" ? 400 : 0,
      slowMs: 0,
      ooze: null,
      haste: spot.haste || 1,
      damageMul: spot.damageMul || 1,
      scale: spot.scale || 1,
      miniName: spot.miniName || "",
      baseKind: spot.baseKind || kind,
      maxHp: spot.hp || (bossClone ? (spot.hp || C.CLONE_HP) : (kind === "power-junior" ? C.POWER_JUNIOR_HP : ROOKIE_MAX_HP))
    });
    const made = rookies[rookies.length - 1];
    if (kind === "gear" && !bossClone) {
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
    if (activeFloor === 5 || activeFloor === 6) {
      return;
    }
    if (activeFloor === 4) {
      VX.floor4.addCage(scene);
      applyRescueSwap(scene);
      return;
    }
    if (activeFloor === 3) {
      addQuadraCage(scene);
      applyRescueSwap(scene);
      return;
    }
    if (activeFloor === 2) {
      addEdgeCage(scene);
      applyRescueSwap(scene);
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
    applyRescueSwap(scene);
  }

  function rescueTexture(id) {
    if (id === "titan") {
      return "rhombo";
    }
    if (id === "vertixe" || id === "blockster" || id === "edge" || id === "quadra") {
      return id;
    }
    return "vertixe";
  }

  function applyRescueSwap(scene) {
    if (!blockster || !VX.siblings || !VX.siblings.rescuedSiblingForFloor) {
      return;
    }
    const rescued = VX.siblings.rescuedSiblingForFloor(activeFloor);
    if (!rescued) {
      return;
    }
    const normal = VX.siblings.floorRescueId(activeFloor);
    blockster.rescueId = rescued.id;
    blockster.rescueName = rescued.id === "titan" && rescued.id === normal ? "Rhombo" : rescued.name;
    if (rescued.id === normal) {
      return;
    }
    if (rescued.id === "vertixe") {
      makePlayerTexture(scene);
    } else if (rescued.id === "blockster") {
      makeBlocksterTexture(scene);
    } else if (rescued.id === "edge") {
      makeEdgeTexture(scene);
    } else if (rescued.id === "quadra") {
      makeQuadraTexture(scene);
    } else if (rescued.id === "titan" && VX.textures.makeRhomboTexture) {
      VX.textures.makeRhomboTexture(scene);
    }
    const key = rescueTexture(rescued.id);
    if (blockster.sprite && scene.textures.exists(key)) {
      blockster.sprite.setTexture(key);
      blockster.sprite.setName("rescued-" + rescued.id);
      if (rescued.id === "vertixe" && blockster.sprite.clearTint) {
        blockster.sprite.clearTint();
      }
    }
    if (blockster.left) {
      blockster.left.setFillStyle(rescued.fist, 1);
    }
    if (blockster.right) {
      blockster.right.setFillStyle(rescued.fist, 1);
    }
    blockster.line = VX.siblings.formatHeroText("Thanks, VertiXe! I knew you'd come.");
    blockster.rescuedText = rescued.name + " rescued!";
    blockster.rescuedColor = rescued.css;
    blockster.who = rescued.id === "titan" ? "rhombo" : rescued.id === "vertixe" ? "vertixe" : rescued.id;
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
    blockster.timer = blockster.who === "rhombo" ? VX.floor4.TALK_MS : blockster.who === "quadra" ? QUADRA_TALK_MS : blockster.who === "edge" ? EDGE_TALK_MS : BLOCKSTER_TALK_MS;
    blockster.talked = true;
    blockster.sprite.setDepth(8);
    blockster.left.setDepth(9);
    blockster.right.setDepth(9);
    scene.tweens.add({
      targets: blockster.sprite,
      x: blockster.freeX,
      duration: 260
    });
    const line = blockster.line || (blockster.who === "rhombo" ? blockster.line : blockster.who === "quadra" ? blockster.line : blockster.who === "edge" ? EDGE_LINE : BLOCKSTER_LINE);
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
        const banner = blockster.rescuedText || (blockster.who === "rhombo" ? VX.floor4.RESCUED_TEXT : blockster.who === "quadra" ? QUADRA_RESCUED_TEXT : blockster.who === "edge" ? EDGE_RESCUED_TEXT : blockster.who === "vertixe" ? "VertiXe rescued!" : BLOCKSTER_RESCUED_TEXT);
        const bannerColor = blockster.rescuedColor || (blockster.who === "rhombo" ? "#d7b3ff" : blockster.who === "quadra" ? "#3cba6a" : blockster.who === "edge" ? "#f5d90a" : blockster.who === "vertixe" ? "#f4f6fb" : "#ffd0c9");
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
    if (activeFloor === 5 && lift.label) {
      lift.label.setText("FLOOR 6");
    }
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
    VX.fx.bossHit(boss.root.scene);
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
    makeQuadraTexture(scene);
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
    if (activeFloor === 6) {
      VX.floor6.addBoss(scene);
      return;
    }
    if (activeFloor === 5) {
      VX.floor5.addBoss(scene);
      return;
    }
    if (activeFloor === 4) {
      VX.floor4.addBoss(scene);
      return;
    }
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
    const label = scene.add.text(BOSS_BAR_X, 14, activeFloor === 6 ? "ULTIMATE CUBE" : activeFloor === 5 ? "TITAN CRUSHER" : activeFloor === 4 ? "MUTANT PRIME" : activeFloor === 3 ? "TESLA COIL" : activeFloor === 2 ? "GEAR BOSS" : "ROOKIE CAPTAIN", {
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
    const bossHpShown = Math.round((activeFloor === 6 ? C.ULTIMATE_MAX_HP : activeFloor === 5 ? C.TITAN_MAX_HP : activeFloor === 4 ? C.PRIME_MAX_HP : activeFloor === 3 ? COIL_MAX_HP : activeFloor === 2 ? GEAR_BOSS_MAX_HP : BOSS_MAX_HP) * (VX.coop && VX.coop.active() ? 1.5 : 1));
    const text = scene.add.text(BOSS_BAR_X + BOSS_BAR_W + 10, BOSS_BAR_Y, shown(bossHpShown), {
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
    if (VX.coop && VX.coop.partner && VX.coop.partner()) {
      scene.physics.add.collider(VX.coop.partner(), doorBody);
    }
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
    let hit = false;
    if (boss && boss.kind === "ultimate") {
      hit = !!VX.floor6.damageUltimate(kind);
    } else if (boss && boss.kind === "titan") {
      hit = !!VX.floor5.damageTitan(kind);
    } else if (boss && boss.kind === "mutant") {
      hit = !!VX.floor4.damagePrime(kind);
    } else if (boss && boss.kind === "coil") {
      hit = false;
    } else if (boss && boss.kind === "gear") {
      hit = !!damageGearBoss(kind);
    } else if (!bossVulnerable()) {
      hit = false;
    } else {
      hit = true;
    let amount;
    if (boss.state === "stuck" && boss.stuckHits < BOSS_STUCK_MAJOR_HITS) {
      boss.stuckHits += 1;
      amount = kind === "shot" ? BOSS_STUCK_SHOT_DAMAGE : BOSS_STUCK_PUNCH_DAMAGE;
    } else if (kind === "shot") {
      amount = BOSS_FREE_SHOT_DAMAGE;
    } else {
      amount = BOSS_FREE_PUNCH_DAMAGE;
    }
    amount = kind === "shot" ? scaleDamage(amount) : scalePunch(amount);
    const before = boss.hp;
    const dealt = Math.min(before, amount);
    boss.hp = Math.max(0, before - dealt);
    showDamage(boss.root.scene, boss.x, boss.y - BOSS_H / 2 - 8, dealt, "enemy");
    boss.flash = BOSS_FLASH_MS;
    updateBossBar();
    if (boss.hp <= 0) {
      beginBossDefeat(boss.root.scene);
    }
    }
    if (hit) {
      VX.fx.bossHit(boss.root.scene);
    }
    return hit;
  }

  function beginBossDefeat(scene) {
    if (!boss || boss.beaten) {
      return;
    }
    if (boss.kind === "ultimate") {
      VX.floor6.beginDefeat(scene);
      return;
    }
    if (boss.kind === "titan") {
      VX.floor5.beginDefeat(scene);
      return;
    }
    if (boss.kind === "mutant") {
      VX.floor4.beginDefeat(scene);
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

  function paintGuestBoss() {
    if (!boss) {
      return;
    }
    const time = boss.root && boss.root.scene ? boss.root.scene.time.now : 0;
    if (boss.kind === "gear") {
      if (boss.marker) {
        boss.marker.setVisible(!!boss.markerOn);
        if (boss.markerOn) {
          boss.marker.setPosition(boss.targetX || boss.x, GROUND_TOP - 8);
        }
      }
      layoutGearBoss(time);
      updateBossBar();
      return;
    }
    if (boss.kind === "coil") {
      layoutCoil();
      paintArenaLaser();
      updateBossBar();
      return;
    }
    if (boss.kind === "ultimate" && VX.floor6 && VX.floor6.paintGuest) {
      VX.floor6.paintGuest(time);
      updateBossBar();
      return;
    }
    if (boss.kind === "titan" && VX.floor5 && VX.floor5.paintGuest) {
      VX.floor5.paintGuest(time);
      updateBossBar();
      return;
    }
    if (boss.kind === "mutant" && VX.floor4 && VX.floor4.paintGuest) {
      VX.floor4.paintGuest(time);
      updateBossBar();
      return;
    }
    layoutBoss();
    updateBossBar();
  }

  function applyGuestBoss(src, closed) {
    if (!boss || !src) {
      return;
    }
    const scene = player && player.scene;
    boss.x += (src.x - boss.x) * 0.4;
    boss.y += (src.y - boss.y) * 0.4;
    boss.hp = src.hp;
    if (typeof src.maxHp === "number" && src.maxHp > 0) {
      boss.maxHp = src.maxHp;
    }
    boss.state = src.state || boss.state;
    boss.started = !!src.started;
    boss.beaten = !!src.beaten;
    if (typeof src.dir === "number") {
      boss.dir = src.dir < 0 ? -1 : 1;
    }
    if (typeof src.phase === "number") {
      boss.phase = src.phase;
    }
    boss.shakeX = src.shakeX || 0;
    boss.wobble = src.wobble || 0;
    boss.flash = src.flash || 0;
    if (typeof src.targetX === "number") {
      boss.targetX = src.targetX;
    }
    if (typeof src.landings === "number") {
      boss.landings = src.landings;
    }
    boss.markerOn = !!src.marker;
    if (src.laserColor) {
      boss.laserColor = src.laserColor;
    }
    if (src.buttonColor) {
      boss.buttonColor = src.buttonColor;
    }
    if (typeof src.glow === "number") {
      boss.glow = src.glow;
    }
    if (typeof src.cracks === "number") {
      boss.cracks = src.cracks;
    }
    boss.invuln = !!src.invuln;
    if (typeof src.slamCount === "number") {
      boss.slamCount = src.slamCount;
    }
    if (src.professorFree && scene && boss.professor && !boss.professorFree) {
      popProfessor(scene);
    }
    if (boss.professorFree && boss.professor) {
      if (typeof src.professorX === "number") {
        boss.professor.x = src.professorX;
      }
      if (typeof src.professorY === "number") {
        boss.professor.y = src.professorY;
      }
    }
    if (scene) {
      if (closed && !doorClosed) {
        closeBossDoor(scene);
      } else if (!closed && doorClosed && !boss.started) {
        openBossDoor();
      }
    }
    if (boss.started && !boss.beaten) {
      showBossBar();
    } else if (!boss.started || boss.beaten) {
      hideBossBar();
    }
    paintGuestBoss();
  }

  function tryStartBoss(scene) {
    if (!boss || boss.started || boss.beaten) {
      return;
    }
    if ((activeFloor === 2 || activeFloor === 3 || activeFloor === 4 || activeFloor === 5) && !puzzleSolved) {
      return;
    }
    const doorLine = BOSS_DOOR_X + BOSS_DOOR_W + PLAYER_SIZE;
    const p2 = VX.coop && VX.coop.partner ? VX.coop.partner() : null;
    const p1Crossed = player.x > doorLine;
    const p2Crossed = !!(p2 && p2.x > doorLine);
    if (p1Crossed || p2Crossed) {
      if (VX.coop && VX.coop.active()) {
        const insideX = doorLine + 28;
        const standY = GROUND_TOP - PLAYER_SIZE / 2 - 2;
        if (p1Crossed && p2 && p2.x < BOSS_DOOR_X + 8) {
          p2.setPosition(insideX, standY);
          if (p2.body) {
            p2.body.reset(insideX, standY);
          }
        } else if (p2Crossed && player.x < BOSS_DOOR_X + 8) {
          player.setPosition(insideX + 28, standY);
          if (player.body) {
            player.body.reset(insideX + 28, standY);
          }
        }
      }
      boss.started = true;
      closeBossDoor(scene);
      const doorCp = arenaCheckpoint();
      if (doorCp) {
        activateCheckpoint(doorCp, false);
      } else if (checkpoints.length > 3) {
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
    amount = kind === "shot" ? scaleDamage(amount) : scalePunch(amount);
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
    VX.fx.slam(player && player.scene);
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
    if (boss.kind === "ultimate") {
      VX.floor6.updateBoss(scene, delta, time);
      return;
    }
    if (boss.kind === "titan") {
      VX.floor5.updateBoss(scene, delta, time);
      return;
    }
    if (boss.kind === "mutant") {
      VX.floor4.updateBoss(scene, delta, time);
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

  function runTotalScore() {
    return climbCarry + displayedScore();
  }

  function updateScoreHud() {
    if (scoreText) {
      scoreText.setText("LEVEL " + shown(displayedScore()));
    }
    if (totalScoreText) {
      totalScoreText.setText("TOTAL " + shown(runTotalScore()));
    }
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
    siblingHudText = scene.add.text(16, 96, VX.siblings ? VX.siblings.hudName() : "VertiXe", {
      fontFamily: FONT,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#d7e6ff",
      stroke: "#10141e",
      strokeThickness: 3
    });
    siblingHudText.setScrollFactor(0);
    siblingHudText.setDepth(25);
    siblingHudText.setName("hud-sibling");
    scoreText = scene.add.text(16, 114, "LEVEL 0", {
      fontFamily: FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 3
    });
    scoreText.setScrollFactor(0);
    scoreText.setDepth(25);
    scoreText.setName("hud-score");
    totalScoreText = scene.add.text(16, 134, "TOTAL 0", {
      fontFamily: FONT,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#ffe08a",
      stroke: "#10141e",
      strokeThickness: 3
    });
    totalScoreText.setScrollFactor(0);
    totalScoreText.setDepth(25);
    totalScoreText.setName("hud-total");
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
        const floor = row.floor === 6 ? 6 : row.floor === 5 ? 5 : row.floor === 4 ? 4 : row.floor === 3 ? 3 : row.floor === 2 ? 2 : 1;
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
      floor: activeFloor === 6 ? 6 : activeFloor === 5 ? 5 : activeFloor === 4 ? 4 : activeFloor === 3 ? 3 : activeFloor === 2 ? 2 : 1,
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
      const show = !!touchOn && (button.kind !== "fire" || hasGun || hasPlasma || hasWave || hasRhombus);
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
    if (VX.coop && VX.coop.active() && VX.coop.cameraMid) {
      const mid = VX.coop.cameraMid();
      if (mid && player) {
        scene.cameras.main.startFollow(player, true, 0.12, 0.12);
      }
    } else if (player) {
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
    VX.audio.unlockAudio();
  }

  function stopMusicLoop() {
    VX.audio.stopMusicLoop();
  }

  function ensureMusicGraph() {
    VX.audio.ensureMusicGraph();
  }

  function applyMusicGain() {
    VX.audio.applyMusicGain();
  }

  function applyMusicSetting(on) {
    VX.audio.applyMusicSetting(on);
  }

  function toggleMusic() {
    VX.audio.toggleMusic();
  }

  function setMusicTrack(which) {
    VX.audio.setMusicTrack(which);
  }

  function playSound(name) {
    VX.audio.playSound(name);
  }

  function musicPattern(which) {
    return VX.audio.musicPattern(which);
  }

  function floatText(scene, x, y, message, color, size) {
    if (!scene || !scene.add) {
      return null;
    }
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
    if (VX.siblings && VX.siblings.formatHeroText) {
      text = VX.siblings.formatHeroText(text);
    }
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
    hasOoze = false;
    hasWave = false;
    hasFlail = false;
    hasRhombus = false;
    playerUpgrade = null;
    upgradeFrame = null;
    hasRatchet = false;
    if (VX.floor4) {
      VX.floor4.reset();
    }
    if (VX.floor5) {
      VX.floor5.reset();
    }
    if (VX.floor6) {
      VX.floor6.reset();
    }
    if (!floorHop) {
      climbCarry = 0;
    }
    floorHop = false;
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
    magRounds = 0;
    reloading = false;
    reloadMs = 0;
    reloadDuration = 0;
    fireCooldown = 0;
    gunIcon = null;
    ammoText = null;
    reloadBar = null;
    reloadFill = null;
    secretScore = 0;
    rookiePoints = 0;
    bossPoints = 0;
    rookiesDefeated = 0;
    bossDefeated = false;
    timeLeftMs = TIME_LIMIT_MS;
    runElapsedMs = 0;
    scoreText = null;
    totalScoreText = null;
    siblingHudText = null;
    timerText = null;
    finalScore = 0;
    finalElapsedMs = 0;
    naming = false;
    nameEntry = "";
    nameSaved = false;
    nameField = null;
    namePrompt = null;
    resultsBoardNodes = [];
    resultsEndButtons = [];
    resultsIndex = 0;
    resultsPadOn = false;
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
    setMusicTrack("level");
    levelCursor.step = 0;
    bossCursor.step = 0;
    titleCursor.step = 0;
    boardCursor.step = 0;
    playTapQueue = [];
    VX.fx.reset();
    if (VX.coop) {
      VX.coop.reset();
    }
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
    VX.fx.prepare();
    resetPlayState();
    if (activeFloor === 3) {
      beginPowerPuzzle();
    } else if (activeFloor === 2) {
      beginGearPuzzle();
    }
    syncSettingsFromStorage();
    checkLevelSpots();
    if (activeFloor === 6) {
      VX.floor6.draw(scene);
    } else if (activeFloor === 5) {
      VX.floor5.draw(scene);
    } else if (activeFloor === 4) {
      VX.floor4.draw(scene);
    } else if (activeFloor === 3) {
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

    makePlayerTexture(scene);

    player = scene.physics.add.sprite(START_X, START_Y, "vertixe");
    player.setName("player");
    if (VX.progress && VX.progress.applySkin) {
      VX.progress.applySkin(player, null);
    }
    upgradeFrame = scene.add.rectangle(START_X, START_Y, PLAYER_SIZE, PLAYER_SIZE);
    upgradeFrame.setFillStyle(0x000000, 0);
    upgradeFrame.setStrokeStyle(5, 0xffffff, 0);
    upgradeFrame.setDepth(9);
    upgradeFrame.setVisible(false);
    upgradeFrame.setName("upgrade-frame");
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
    makePowerJuniorTexture(scene);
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
    if (activeFloor === 4) {
      addSpikes(scene);
      VX.floor4.spawn(scene);
    }
    if (activeFloor === 5) {
      addSpikes(scene);
      VX.floor5.spawn(scene);
    }
    if (activeFloor === 6) {
      addSpikes(scene);
      VX.floor6.spawn(scene);
    }
    scene.events.on("preupdate", moveGearPlatforms);
    addBlocksterCage(scene);
    addBoss(scene);
    if (VX.coop && VX.coop.active() && boss) {
      VX.coop.scaleBoss(boss);
    }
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
    if (VX.coop) {
      VX.coop.boot(scene);
    }
    if (VX.netCoop && VX.coop && (VX.coop.mode() === "host" || VX.coop.mode() === "join")) {
      VX.netCoop.onStatus = function (status) {
        if (status === "disconnected") {
          setTimeout(function () {
            if (VX.netCoop) {
              VX.netCoop.disconnect();
            }
            leaveToTitle(scene);
          }, 1500);
        }
      };
    }
    addSigns(scene);
    addHealthBar(scene);
    addAmmoHud(scene);
    addScoreHud(scene);
    addCornerButtons(scene);
    addTouchControls(scene);
    placeFists(0, true);
    if (VX.progress && VX.progress.applySkin) {
      VX.progress.applySkin(player, [leftFist, rightFist]);
    }
    scene.events.on("shutdown", stopMusicLoop);
    VX.fx.boot(scene);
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
    const ride = VX.movingPlatforms && VX.movingPlatforms.standingOnAny && VX.movingPlatforms.standingOnAny(player);
    const physicsDown = player.body.blocked.down || player.body.touching.down;
    if (!physicsDown && !mover && !ride) {
      return false;
    }
    if (mover || ride) {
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

  function spikesBetween(x0, x1) {
    if (!spikeStrips.length) {
      return false;
    }
    const from = Math.min(x0, x1);
    const to = Math.max(x0, x1);
    for (let i = 0; i < spikeStrips.length; i += 1) {
      const spike = spikeStrips[i];
      if (to > spike.x && from < spike.x + spike.w) {
        return true;
      }
    }
    return false;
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
    if (spikesBetween(x0, x1)) {
      return false;
    }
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
    if (!sprite || !sprite.body) {
      return false;
    }
    if (sprite.body.blocked.down || sprite.body.touching.down) {
      return true;
    }
    if (hasFooting(sprite.x, sprite.body.bottom)) {
      return true;
    }
    return footingAt(sprite.x, sprite.body.bottom);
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
    hasWave = false;
    hasRhombus = false;
    armLoaded();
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
    activePunchRange = PUNCH_RANGE + (hasFlail ? C.FLAIL_BONUS_RANGE : 0);
    swingRatio = 0;
    punchTimer = PUNCH_MS;
    punchCooldown = scaleTime(PUNCH_COOLDOWN_MS);
    punchFacing = facing;
    let punched = false;
    for (let i = 0; i < rookies.length; i += 1) {
      const rookie = rookies[i];
      if (rookie.state !== "live") {
        continue;
      }
      if (punchOverlapsBox(rookie.sprite.x, rookie.sprite.y, rookieHalf(rookie), rookieHalf(rookie))) {
        hitRookie(rookie, "punch");
        punched = true;
      }
    }
    if (boss && punchOverlapsBox(boss.x, boss.y, (boss.w || BOSS_W) / 2, (boss.h || BOSS_H) / 2)) {
      if (boss.kind === "ultimate") {
        boss.hitY = player.y;
      }
      if (damageBoss("punch")) {
        punched = true;
      }
    }
    for (let c = 0; c < cabinets.length; c += 1) {
      const cab = cabinets[c];
      if (VX.coop && VX.coop.active() ? VX.coop.skipOpenedCabinet(cab) : cab.getData("opened")) {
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
    if (hasFlail && player && activeFloor === 5 && VX.floor5.tryWall(player.scene)) {
      punched = true;
    }
    if (activeFloor === 6 && VX.floor6 && VX.floor6.tryRack && VX.floor6.tryRack()) {
      punched = true;
    }
    if (!punched) {
      playSound(hasFlail ? "zap" : "punch");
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
      if (punchOverlapsBox(rookie.sprite.x, rookie.sprite.y, rookieHalf(rookie), rookieHalf(rookie))) {
        hitRookie(rookie, "punch", damage, knock);
        punched = true;
      }
    }
    if (boss && punchOverlapsBox(boss.x, boss.y, (boss.w || BOSS_W) / 2, (boss.h || BOSS_H) / 2)) {
      if (boss.kind === "ultimate") {
        boss.hitY = player.y;
      }
      if (damageBoss("punch")) {
        punched = true;
      }
    }
    for (let c = 0; c < cabinets.length; c += 1) {
      const cab = cabinets[c];
      if (VX.coop && VX.coop.active() ? VX.coop.skipOpenedCabinet(cab) : cab.getData("opened")) {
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
    if (hasFlail && player && activeFloor === 5 && VX.floor5.tryWall(player.scene)) {
      punched = true;
    }
    if (activeFloor === 6 && VX.floor6 && VX.floor6.tryRack && VX.floor6.tryRack()) {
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
    if (VX.coop && VX.coop.active()) {
      if (VX.coop.skipOpenedCabinet(cab)) {
        return;
      }
      VX.coop.onP1Cabinet(cab);
    } else if (cab.getData("opened")) {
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
    } else if (kind === "ooze" || kind === "wave") {
      VX.floor4.grantCabinet(scene, kind, x, y);
    } else if (kind === "upgrade") {
      grantUpgrade(scene, x, y);
    } else if (kind === "flail" || kind === "rhombus") {
      VX.floor5.grantCabinet(scene, kind, x, y);
    } else if (kind === "mystery") {
      grantMysteryWeapon(scene, x, y);
    } else if (hasPlasma) {
      floatText(scene, x, y, "Plasma needs no ammo", "#ffe14a");
    } else {
      const gained = pickupAmmo(chapterPickupShots(cab.getData("ammo") || 0));
      if (gained > 0) {
        floatText(scene, x, y, "+" + shown(gained) + " ammo", "#f4f6fb");
        reloadIfEmpty();
      }
    }
  }

  function grantMysteryWeapon(scene, x, y) {
    const roster = [
      { id: "fists", label: "Fists" },
      { id: "ratchet", label: "Gear Ratchet" },
      { id: "ooze", label: "Ooze Gloves" },
      { id: "flail", label: "Electric Flail" },
      { id: "cube", label: "Black Cube Gun" },
      { id: "plasma", label: "Plasma Gun" },
      { id: "wave", label: "Wave Gun" },
      { id: "rhombus", label: "Black Rhombus Gun" }
    ];
    const pick = roster[Phaser.Math.Between(0, roster.length - 1)];
    if (pick.id === "ratchet") {
      grantRatchet();
    } else if (pick.id === "ooze") {
      hasOoze = true;
      hasFlail = false;
      VX.textures.makeOozeIcon(scene);
    } else if (pick.id === "flail") {
      hasFlail = true;
      hasOoze = false;
      if (VX.floor6 && VX.floor6.syncFlail) {
        VX.floor6.syncFlail(1);
      }
    } else if (pick.id === "cube") {
      grantGun(GUN_STARTING_AMMO);
    } else if (pick.id === "plasma") {
      grantPlasma();
    } else if (pick.id === "wave") {
      hasWave = true;
      hasGun = false;
      hasPlasma = false;
      hasRhombus = false;
      VX.textures.makeWaveIcon(scene);
      if (gunIcon) {
        gunIcon.setTexture("wave-icon");
      }
      addAmmo(C.WAVE_MAX_AMMO);
      armLoaded();
      showAmmoHud();
      applyTouchVisibility();
    } else if (pick.id === "rhombus") {
      hasRhombus = true;
      hasGun = false;
      hasWave = false;
      hasPlasma = false;
      VX.textures.makeRhombusGun(scene);
      VX.textures.makeRhombusBolt(scene);
      if (gunIcon) {
        gunIcon.setTexture("rhombus-gun");
      }
      addAmmo(C.RHOMBUS_START_AMMO);
      armLoaded();
      showAmmoHud();
      applyTouchVisibility();
    }
    playSound("pickup");
    floatText(scene, x, y, pick.label, "#fff3a0", 18);
    return pick;
  }

  function hitRookie(rookie, kind, amountOverride, knockOverride) {
    let amount = amountOverride == null ? (kind === "shot" ? SHOT_DAMAGE : PUNCH_DAMAGE) : amountOverride;
    if (kind === "punch" && hasFlail && amountOverride == null) {
      amount = C.FLAIL_DAMAGE;
    } else if (kind === "punch" && hasOoze && amountOverride == null) {
      amount = C.OOZE_DAMAGE;
    }
    if (kind === "stomp") {
      amount = scaleStomp(amountOverride == null ? PUNCH_DAMAGE : amountOverride);
    } else if (kind === "punch") {
      amount = scalePunch(amount);
    } else {
      amount = scaleDamage(amount);
    }
    const before = rookie.hp;
    const dealt = Math.min(before, amount);
    rookie.hp = Math.max(0, before - dealt);
    rookie.flash = ROOKIE_FLASH_MS;
    showDamage(rookie.sprite.scene, rookie.sprite.x, rookie.sprite.y - ROOKIE_SIZE / 2, dealt, "enemy");
    if (kind === "punch" && hasFlail) {
      VX.floor5.markZap(rookie);
      playSound("zap");
    }
    if (kind === "punch" && hasOoze) {
      VX.floor4.markSlow(rookie);
    }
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
    if (!(VX.coop && VX.coop.active() && VX.coop.addScore(gained))) {
      rookiePoints += gained;
    }
    rookiesDefeated += 1;
    updateScoreHud();
    VX.fx.defeat(rookie.sprite.scene);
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
    if (rookie.isBossClone) {
      VX.floor4.onCloneDown(rookie);
    } else {
      maybeDropAmmo(rookie);
    }
  }

  function maybeDropAmmo(rookie) {
    if (!hasGun && !hasRhombus && !hasWave) {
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
    if (rookie.ooze) {
      rookie.ooze.setVisible(false);
    }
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
    rookie.slowMs = 0;
    if (rookie.ooze) {
      rookie.ooze.setVisible(false);
    }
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
        const gained = pickupAmmo(pickup.amount);
        if (gained > 0) {
          reloadIfEmpty();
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
    if (ended || fireCooldown > 0 || reloading) {
      return;
    }
    const dir = facing < 0 ? -1 : 1;
    if (hasRhombus) {
      if (!spendRound()) {
        return;
      }
      VX.floor5.fireRhombus(scene);
      return;
    }
    if (hasWave) {
      if (!spendRound()) {
        return;
      }
      VX.floor4.fireWave(scene);
      return;
    }
    if (hasPlasma) {
      fireCooldown = scaleTime(PLASMA_COOLDOWN_MS);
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
      updateAmmoHud();
      return;
    }
    if (!hasGun || !spendRound()) {
      return;
    }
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
        if (solid.oneWay && activeFloor === 6) {
          continue;
        }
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
          if (shot.pierce && shot.hit && shot.hit[r]) {
            continue;
          }
          const sprite = rookies[r].sprite;
          const half = shot.rhombus ? C.RHOMBUS_W / 2 : shot.wave ? C.WAVE_W / 2 : shot.plasma ? PLASMA_W / 2 : CUBE_SIZE / 2;
          if (Math.abs(x - sprite.x) < ROOKIE_SIZE / 2 + half &&
              Math.abs(y - sprite.y) < ROOKIE_SIZE / 2 + half) {
            if (shot.damage) {
              hitRookie(rookies[r], "shot", shot.damage);
            } else {
              hitRookie(rookies[r], "shot");
            }
            if (shot.pierce) {
              if (!shot.hit) {
                shot.hit = {};
              }
              shot.hit[r] = true;
            } else {
              remove = true;
              break;
            }
          }
        }
      }
      if (!remove && !shot.foe && boss && !(shot.pierce && shot.hitBoss)) {
        const half = shot.rhombus ? C.RHOMBUS_W / 2 : shot.wave ? C.WAVE_W / 2 : CUBE_SIZE / 2;
        const hit = Math.abs(x - boss.x) < (boss.w || BOSS_W) / 2 + half &&
          Math.abs(y - boss.y) < (boss.h || BOSS_H) / 2 + half;
        if (hit) {
          if (boss.kind === "ultimate") {
            boss.hitY = y;
          }
          const landed = damageBoss("shot");
          if (shot.pierce) {
            if (landed) {
              shot.hitBoss = true;
            }
          } else if (landed) {
            remove = true;
          }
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
    const lines = activeFloor === 6 ? VX.floor6.CAT_LINES : activeFloor === 5 ? VX.floor5.CAT_LINES : activeFloor === 4 ? VX.floor4.CAT_LINES : activeFloor === 3 ? CORE_CAT_LINES : activeFloor === 2 ? FACTORY_CAT_LINES : KITTEN_LINES;
    let line = lines[Math.floor(Math.random() * lines.length)];
    if (VX.siblings && VX.siblings.formatHeroText) {
      line = VX.siblings.formatHeroText(line);
    }
    kitten.line = line;
    showKittenBubble(scene, line);
    secretScore += KITTEN_BONUS;
    updateScoreHud();
    floatText(scene, kitten.sprite.x + 52, kitten.sprite.y - 24, "+" + shown(KITTEN_BONUS), "#ffe08a", 14);
    playSound("kitten");
    beginPerchShake();
    // A perch shakes, then drops him with the ledge. On open ground there is
    // no ledge, so he talks and then dashes off the way he does after a find.
    if (!activePerch || activePerch.state !== "shake") {
      kitten.state = "talk";
      kitten.timer = KITTEN_TALK_MS;
    }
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
      if (activePerch && activePerch.state !== "firm" && activePerch.state !== "gone") {
        return;
      }
      kitten.timer += delta;
      if (kitten.timer >= KITTEN_TALK_MS) {
        beginKittenRun(scene);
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
    if (rookie.ooze) {
      rookie.ooze.destroy();
      rookie.ooze = null;
    }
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

  function gunEnemy(rookie) {
    return !!(rookie && (rookie.kind === "power" || rookie.kind === "power-junior"));
  }

  function turnFromSpikes(rookie, sprite) {
    const spikes = spikeAhead(sprite, rookie.dir);
    const cutOff = player && spikesBetween(sprite.x, player.x);
    if (!spikes && !cutOff) {
      return false;
    }
    rookie.gaveUp = true;
    rookie.gaveUpFeet = player && player.body ? player.body.bottom : sprite.body.bottom;
    rookie.mode = "patrol";
    rookie.stuckMs = 0;
    if (spikes || (player && (player.x - sprite.x) * rookie.dir > 0)) {
      rookie.dir = -rookie.dir;
    }
    rookie.turnLock = 220;
    sprite.setVelocityX(rookie.dir * BASE_RUN_SPEED * ROOKIE_PATROL_SPEED);
    return true;
  }

  function steerPowerRookie(rookie, delta) {
    const sprite = rookie.sprite;
    if (rookie.shotWait > 0) {
      rookie.shotWait -= delta;
    }
    const speed = BASE_RUN_SPEED * ROOKIE_PATROL_SPEED;
    if (spikeAhead(sprite, rookie.dir) || (player && spikesBetween(sprite.x, player.x) && (player.x - sprite.x) * rookie.dir > 0)) {
      turnFromSpikes(rookie, sprite);
      return;
    }
    if (!powerSeesPlayer(sprite) || (player && spikesBetween(sprite.x, player.x))) {
      rookie.mode = "patrol";
      if (powerEdge(sprite, rookie.dir)) {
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
      if (powerEdge(sprite, away) || spikeAhead(sprite, away)) {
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
    if (rookie.haste && rookie.haste > 1) {
      delta *= rookie.haste;
    }
    const sprite = rookie.sprite;
    tickEnemySlow(rookie, delta);
    if (sprite.y > GROUND_TOP + 90) {
      beginDefeat(rookie);
      return;
    }
    if (rookie.isBossClone) {
      VX.floor4.driveClone(rookie, delta);
      paintRookieFlash(rookie);
      syncRookieData(rookie);
      return;
    }
    if (holdRookieForSafety(rookie)) {
      parkHeldRookie(rookie);
      return;
    }
    const grounded = rookieGrounded(sprite);
    if (grounded) {
      rookie.airGraceMs = 0;
    }
    if (!rookie.dir) {
      rookie.dir = 1;
    }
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
        rookie.stun = Math.max(ROOKIE_HIT_STUN_MS, rookie.zapMs || 0);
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
      // Keep hop/air branches above. For a one-frame footing flicker, hold
      // the current vx briefly if the body is still over the platform.
      rookie.airGraceMs = (rookie.airGraceMs || 0) + delta;
      const dir = rookie.dir || 1;
      const behindX = sprite.x + dir * (ROOKIE_SIZE / 2 - 6);
      const stillOver = sprite.body && hasFooting(behindX, sprite.body.bottom);
      if (!(rookie.airGraceMs <= 80 && stillOver)) {
        sprite.setVelocityX(0);
      }
    } else if (rookie.kind === "power" || rookie.kind === "power-junior") {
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
      const spikes = spikeAhead(sprite, rookie.dir);
      const cutOff = player && spikesBetween(sprite.x, player.x);
      const edge = noFoot || wall || spikes;
      if (spikes || cutOff) {
        // Spikes split the path. Do not camp on the lip. Turn and patrol
        // the safe ground so VertiXe still has a landing after the jump.
        rookie.gaveUp = true;
        rookie.gaveUpFeet = player && player.body ? player.body.bottom : sprite.body.bottom;
        rookie.mode = "patrol";
        rookie.stuckMs = 0;
        if (spikes || (player && (player.x - sprite.x) * rookie.dir > 0)) {
          rookie.dir = -rookie.dir;
        }
        rookie.turnLock = 220;
        sprite.setVelocityX(rookie.dir * BASE_RUN_SPEED * ROOKIE_PATROL_SPEED);
      } else if (!edge) {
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
        // Stop at the ledge. Creep used to walk them off while stuckMs built.
        sprite.setVelocityX(0);
        rookie.stuckMs += delta;
        if (rookie.stuckMs >= 250) {
          rookie.gaveUp = true;
          rookie.gaveUpFeet = player && player.body ? player.body.bottom : sprite.body.bottom;
          rookie.mode = "patrol";
          rookie.stuckMs = 0;
          rookie.dir = -(rookie.dir || 1);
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
      const dir = rookie.dir || 1;
      const probeX = sprite.x + dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const edge = !hasFooting(probeX, sprite.body.bottom) || blockedAhead(sprite, dir) || spikeAhead(sprite, dir);
      const backX = sprite.x - dir * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const backEdge = !hasFooting(backX, sprite.body.bottom) || blockedAhead(sprite, -dir) || spikeAhead(sprite, -dir);
      if (edge && backEdge) {
        // Both sides blocked: keep the existing double-edge flip.
        rookie.dir = -dir;
        rookie.turnLock = 200;
        rookie.stuckMs = 0;
      } else if (edge) {
        // A one-sided ledge always turns, even while turnLock is running.
        rookie.dir = -dir;
        rookie.turnLock = 200;
      }
      const face = rookie.dir || 1;
      const faceX = sprite.x + face * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const faceEdge = !hasFooting(faceX, sprite.body.bottom) || blockedAhead(sprite, face) || spikeAhead(sprite, face);
      const backFaceX = sprite.x - face * (ROOKIE_SIZE / 2 + LEDGE_LOOK);
      const backFaceEdge = !hasFooting(backFaceX, sprite.body.bottom) || blockedAhead(sprite, -face) || spikeAhead(sprite, -face);
      if (faceEdge && !backFaceEdge) {
        sprite.setVelocityX(0);
      } else {
        sprite.setVelocityX(face * speed);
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
    const fistOff = ROOKIE_FIST_OFFSET * (rookie.scale || 1);
    rookie.left.setScale(1);
    rookie.right.setScale(1);
    rookie.left.setPosition(sprite.x - fistOff + lean, sprite.y + bob);
    rookie.right.setPosition(sprite.x + fistOff + lean, sprite.y - bob);
    rookie.shadow.setPosition(sprite.x, sprite.y + (sprite.displayHeight || ROOKIE_SIZE) / 2 + 3);
    rookie.shadow.setScale(grounded ? (rookie.scale || 1) : 0.55, grounded ? 1 : 0.7);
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
    const reach = GEAR_ROOKIE_HIT_RANGE * (rookie.scale || 1);
    return dx > -12 && dx < reach && dy < (PLAYER_SIZE + ROOKIE_SIZE * (rookie.scale || 1)) / 2;
  }

  function beginGearSwing(rookie) {
    rookie.attack = "swing";
    rookie.swingMs = GEAR_ROOKIE_SWING_MS;
    rookie.didHit = true;
    const dmg = Math.round(gearSwingDamage(rookie.chargeRatio) * (rookie.damageMul || 1));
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

  function rookieHalf(rookie) {
    return (ROOKIE_SIZE * (rookie.scale || 1)) / 2;
  }

  function squaresTouch() {
    const pad = FIST_GAP + FIST_RADIUS + ROOKIE_FIST_GAP + ROOKIE_FIST_RADIUS;
    for (let i = 0; i < rookies.length; i += 1) {
      if (rookies[i].state !== "live") {
        continue;
      }
      const sprite = rookies[i].sprite;
      const half = rookieHalf(rookies[i]);
      const halfW = (PLAYER_SIZE / 2) + half + pad;
      const halfH = (PLAYER_SIZE / 2) + half;
      const overlap = Math.abs(player.x - sprite.x) < halfW && Math.abs(player.y - sprite.y) < halfH;
      if (!overlap) {
        continue;
      }
      // A Gear Rookie's hit is the charged swing, not a bump.
      // Gun enemies fight with their gun only, even at close range.
      if (rookies[i].kind === "gear" || gunEnemy(rookies[i])) {
        continue;
      }
      if (rookies[i].safeHold || rookies[i].hitPush > 0 || rookies[i].stun > 0) {
        continue;
      }
      let damage = rookies[i].isBossClone ? C.CLONE_DAMAGE : rookies[i].kind === "junior" ? JUNIOR_DAMAGE : ROOKIE_DAMAGE;
      damage = Math.round(damage * (rookies[i].damageMul || 1));
      const fromAbove = !!(player.body && sprite.body && player.body.velocity.y > 40 && player.body.bottom <= sprite.body.top + 16);
      return { x: sprite.x, damage: damage, fromAbove: fromAbove };
    }
    return null;
  }

  function hurt(fromX, amount, force, knock) {
    if (route.active && route.god) {
      return false;
    }
    if (VX.coop && VX.coop.active()) {
      const who = VX.coop.hurtTarget(fromX);
      if (who === 2) {
        return VX.coop.hurtP2(fromX, amount);
      }
      if (who === 3) {
        VX.coop.hurtP2(fromX, amount);
      }
    }
    if ((!force && invincibleTimer > 0) || ended || health <= 0) {
      return false;
    }
    const taken = scaleHurt(amount);
    const before = health;
    health = Math.max(0, health - taken);
    const dealt = before - health;
    showDamage(player.scene, player.x, player.y - PLAYER_SIZE / 2, dealt, "player");
    VX.fx.hurt(amount);
    regenDelay = REGEN_DELAY_MS;
    regenBank = 0;
    updateHealthBar();
    playSound("hurt");
    if (health <= 0) {
      if (VX.coop && VX.coop.active() && VX.coop.onP1Fatal()) {
        return true;
      }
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
    if (boss && boss.started && !boss.beaten) {
      const doorCp = arenaCheckpoint();
      if (doorCp) {
        respawnX = doorCp.x;
        respawnTop = doorCp.platformTop;
        if (doorCp.index > activeCp) {
          activeCp = doorCp.index;
        }
      }
    }
    health = MAX_HEALTH;
    spikeTouching = false;
    spikeTickMs = 0;
    squashCooldown = 0;
    regenBank = 0;
    regenDelay = 0;
    if (hasGun && ammo <= 0) {
      ammo = RESPAWN_MIN_AMMO;
    }
    if (hasGun || hasWave) {
      armLoaded();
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
    if (activeFloor === 6 && VX.floor6Proving && VX.floor6Proving.onRespawn) {
      VX.floor6Proving.onRespawn();
    }
    VX.fx.death(player.scene);
    if (VX.coop && VX.coop.active()) {
      VX.coop.respawnP1Bubble();
      VX.coop.respawnP2();
    }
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
    button.setData("resultsAction", onDown);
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
    if (name !== "results-board-back") {
      resultsEndButtons.push(button);
    }
    return [button, text];
  }

  function activeResultsButtons() {
    if (resultsBoardNodes.length) {
      const board = [];
      for (let i = 0; i < resultsBoardNodes.length; i += 1) {
        const node = resultsBoardNodes[i];
        if (node && node.getData && node.getData("resultsAction") && node.scene) {
          board.push(node);
        }
      }
      return board;
    }
    const live = [];
    for (let i = 0; i < resultsEndButtons.length; i += 1) {
      const button = resultsEndButtons[i];
      if (button && button.scene && button.visible !== false) {
        live.push(button);
      }
    }
    live.sort(function (a, b) {
      if (Math.abs(a.y - b.y) > 8) {
        return a.y - b.y;
      }
      return a.x - b.x;
    });
    return live;
  }

  function paintOneResult(button, selected) {
    if (!button || !button.scene) {
      return;
    }
    button.setFillStyle(selected ? 0xfff6c2 : 0x8be9ff, 1);
    if (selected) {
      button.setStrokeStyle(5, 0x102028, 1);
    } else {
      button.setStrokeStyle(0, 0x8be9ff, 0);
    }
  }

  function paintResultsSelection() {
    const list = activeResultsButtons();
    if (resultsIndex >= list.length) {
      resultsIndex = 0;
    }
    for (let i = 0; i < resultsEndButtons.length; i += 1) {
      paintOneResult(resultsEndButtons[i], false);
    }
    for (let i = 0; i < resultsBoardNodes.length; i += 1) {
      const node = resultsBoardNodes[i];
      if (node && node.getData && node.getData("resultsAction")) {
        paintOneResult(node, false);
      }
    }
    if (!resultsPadOn) {
      return;
    }
    for (let i = 0; i < list.length; i += 1) {
      paintOneResult(list[i], i === resultsIndex);
    }
  }

  function moveResultsSelection(dir) {
    const list = activeResultsButtons();
    if (!list.length) {
      return;
    }
    resultsPadOn = true;
    resultsIndex = (resultsIndex + dir + list.length) % list.length;
    paintResultsSelection();
  }

  function activateResultsSelection() {
    const list = activeResultsButtons();
    const button = list[resultsIndex];
    const action = button && button.getData && button.getData("resultsAction");
    if (typeof action === "function") {
      action();
    }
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

  function addCheerInBand(scene, line, pin, cheer) {
    const maxW = cheer.maxWidth || 480;
    const bandTop = cheer.top;
    const bandH = Math.max(24, cheer.bottom - cheer.top);
    let size = cheer.fontSize || 14;
    let quote = null;
    let textH = 0;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (quote) {
        quote.destroy();
      }
      quote = scene.add.text(0, 0, line, {
        fontFamily: FONT,
        fontSize: size + "px",
        color: "#1c2230",
        align: "center",
        wordWrap: { width: Math.max(120, maxW - 28) }
      });
      textH = Math.ceil(quote.height);
      if (textH + 16 <= bandH || size <= 12) {
        break;
      }
      size -= 1;
    }
    const w = Math.min(maxW, Math.max(200, Math.ceil(quote.width + 28)));
    const h = Math.min(bandH, Math.max(28, textH + 16));
    const x = VIEW_WIDTH / 2;
    const y = bandTop + Math.max(0, Math.floor((bandH - h) / 2));
    const bubble = scene.add.rectangle(x, y + h / 2, w, h, 0xf7f8fb, 0.98);
    bubble.setStrokeStyle(3, 0x8be9ff, 1);
    bubble.setName("board-cheer");
    quote.setOrigin(0.5, 0);
    quote.setPosition(x, y + Math.max(4, Math.floor((h - textH) / 2)));
    quote.setName("board-cheer-line");
    pin(bubble);
    pin(quote);
    quote.setDepth(quote.depth + 1);
  }

  function addCheer(scene, left, top, count, line, pin, cheer) {
    if (cheer && typeof cheer.top === "number" && typeof cheer.bottom === "number") {
      addCheerInBand(scene, line, pin, cheer);
      return;
    }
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

  function addBoardRows(scene, left, top, depth, layout) {
    const nodes = [];
    const filter = layout && layout.floorFilter ? layout.floorFilter : 0;
    const board = readLeaderboard().filter(function (row) {
      return !filter || row.floor === filter;
    });
    const latest = readLatestMark();
    const rowStep = layout && layout.rowStep ? layout.rowStep : 24;
    const headerGap = layout && layout.headerGap ? layout.headerGap : 26;
    const rowFont = layout && layout.fontSize ? layout.fontSize : "16px";
    const rowH = layout && layout.rowH ? layout.rowH : 22;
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
      fontSize: rowFont,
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
      const y = top + headerGap + i * rowStep;
      const floorLabel = row.floor === 6 ? "Floor 6" : row.floor === 5 ? "Floor 5" : row.floor === 4 ? "Floor 4" : row.floor === 3 ? "Floor 3" : row.floor === 2 ? "Floor 2" : "Floor 1";
      const isLatest = !!(latest && row.id === latest.id);
      if (isLatest) {
        latestRank = i;
        const box = scene.add.rectangle(left - 8 + rowW / 2, y + rowH / 2, rowW, rowH);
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
        const icon = scene.add.image(left + rowW - 28, y + rowH / 2, "hen-sit");
        const iconH = rowH >= 22 ? 28 : Math.max(14, rowH - 2);
        icon.setDisplaySize(Math.round(iconH * 0.7), iconH);
        icon.setName("board-latest-icon");
        pin(icon);
      }
    }
    if (latest && latest.line && latestRank >= 0 && latestRank < 3) {
      addCheer(scene, left, top, board.length, latest.line, pin, layout && layout.cheer);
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
    const open = resultsBoardNodes.length > 0;
    for (let i = 0; i < resultsBoardNodes.length; i += 1) {
      const node = resultsBoardNodes[i];
      if (node && node.scene) {
        node.destroy();
      }
    }
    resultsBoardNodes = [];
    if (open) {
      setMusicTrack(resultsMusicWas || "level");
    }
    resultsIndex = 0;
    paintResultsSelection();
  }

  function openResultsBoard(scene) {
    if (resultsBoardNodes.length) {
      return;
    }
    resultsMusicWas = musicTrack === "boss" || musicTrack === "level" ? musicTrack : "level";
    setMusicTrack("leaderboard");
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
    resultsIndex = 0;
    if (resultsPadOn || (VX.gamepad && VX.gamepad.connected)) {
      resultsPadOn = true;
      paintResultsSelection();
    }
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
    resultsEndButtons = [];
    resultsIndex = 0;
    resultsPadOn = false;
    if (activeFloor === 1) {
      writeUnlocked(2);
    } else if (activeFloor === 2) {
      writeUnlocked(3);
    } else if (activeFloor === 3) {
      writeUnlocked(4);
    } else if (activeFloor === 4) {
      writeUnlocked(5);
    } else if (activeFloor === 5) {
      writeUnlocked(6);
    } else if (activeFloor === 6) {
      writeUnlocked(6);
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
    const title = scene.add.text(VIEW_WIDTH / 2, 32, activeFloor === 6 ? "Victory!" : activeFloor === 5 ? "Floor 5 Complete!" : activeFloor === 4 ? "Floor 4 Complete!" : activeFloor === 3 ? "Floor 3 Complete!" : activeFloor === 2 ? "Floor 2 Complete!" : "Floor 1 Complete!", {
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
      (blockster && blockster.rescuedText) || (activeFloor === 6 ? VX.floor6.RESCUED_TEXT : activeFloor === 5 ? VX.floor5.RESCUED_TEXT : activeFloor === 4 ? VX.floor4.RESCUED_TEXT : activeFloor === 3 ? QUADRA_RESCUED_TEXT : activeFloor === 2 ? EDGE_RESCUED_TEXT : BLOCKSTER_RESCUED_TEXT),
      {
        fontFamily: FONT,
        fontSize: "22px",
        fontStyle: "bold",
        color: activeFloor === 6 ? "#f4f6fb" : activeFloor === 5 ? "#ffb000" : activeFloor === 4 ? "#d7b3ff" : activeFloor === 3 ? "#3cba6a" : activeFloor === 2 ? "#f5d90a" : "#ffd0c9"
      }
    );
    rescued.setOrigin(0.5);
    rescued.setScrollFactor(0);
    rescued.setDepth(86);
    if (activeFloor === 6) {
      const found = secretScore > 0 ? 1 : 0;
      const henLine = scene.add.text(VIEW_WIDTH / 2, 102, "Hen-Fish found: " + found, {
        fontFamily: FONT,
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffe08a"
      });
      henLine.setOrigin(0.5);
      henLine.setScrollFactor(0);
      henLine.setDepth(86);
      henLine.setName("results-hen");
    }

    const clock = formatCountdown();
    const enemyLabel = activeFloor === 1 ? "Rookies" : "Enemies";
    const bossLabel = activeFloor === 6 ? "Ultimate Professor Cube" : activeFloor === 5 ? "Titan Crusher" : activeFloor === 4 ? "Mutant Prime" : activeFloor === 3 ? "Tesla Coil" : activeFloor === 2 ? "Gear Boss" : "Rookie Captain";
    const scoreY = activeFloor === 6 ? 112 : 100;
    addResultLine(scene, scoreY, enemyLabel, shown(rookiePoints), "results-rookies", false);
    addResultLine(scene, scoreY + 28, bossLabel, shown(bossPoints), "results-boss", false);
    addResultLine(scene, scoreY + 56, "Secret", shown(secretScore), "results-secret", false);
    addResultLine(scene, scoreY + 84, "Time bonus (" + clock + ")", shown(timeBonusPoints()), "results-time", false);
    addResultLine(scene, scoreY + 112, "Level Score", shown(finalScore), "results-total", true);
    const prevBest = VX.progress ? (VX.progress.floor(activeFloor).bestScore || 0) : 0;
    const savedTotal = VX.progress && VX.progress.totalScore ? VX.progress.totalScore() : 0;
    const shownTotal = savedTotal - prevBest + Math.max(prevBest, finalScore);
    addResultLine(scene, scoreY + 136, "Total Score", shown(Math.max(shownTotal, runTotalScore())), "results-run-total", true);
    if (VX.coop && VX.coop.active()) {
      VX.coop.paintResults(scene);
    }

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
    } else if (activeFloor === 3) {
      addResultsButton(scene, 140, buttonY, 220, "Continue to Floor 4", "continue-floor-4", 90, function () {
        continueToFloor4(scene);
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
    } else if (activeFloor === 4) {
      addResultsButton(scene, 140, buttonY, 220, "Continue to Floor 5", "continue-floor-5", 90, function () {
        continueToFloor5(scene);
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
    } else if (activeFloor === 5) {
      addResultsButton(scene, 140, buttonY, 220, "Continue to Floor 6", "continue-floor-6", 90, function () {
        continueToFloor6(scene);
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
    if (VX.gamepad && VX.gamepad.connected) {
      resultsPadOn = true;
      paintResultsSelection();
    }
    VX.fx.complete(scene);
  }

  function hopToFloor(scene, floor, unlock) {
    climbCarry += finalScore || displayedScore();
    floorHop = true;
    writeUnlocked(unlock);
    activeFloor = floor;
    stopMusicLoop();
    scene.scene.start("Play");
  }

  function continueToFloor2(scene) {
    hopToFloor(scene, 2, 2);
  }

  function continueToFloor3(scene) {
    hopToFloor(scene, 3, 3);
  }

  function continueToFloor4(scene) {
    hopToFloor(scene, 4, 4);
  }

  function continueToFloor5(scene) {
    hopToFloor(scene, 5, 5);
  }

  function continueToFloor6(scene) {
    if (floorHop) {
      return;
    }
    hopToFloor(scene, 6, 6);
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
    scene.registry.set("hasOoze", !!hasOoze);
    scene.registry.set("hasWave", !!hasWave);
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
    if (tap === "skip") {
      skipName();
      return;
    }
    if (ended) {
      if (tap === "up") {
        moveResultsSelection(-1);
      } else if (tap === "down") {
        moveResultsSelection(1);
      } else if (tap === "enter") {
        activateResultsSelection();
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

  function addSpikes(scene) {
    const rows = activeFloor === 6 && f6Built ? f6Built.spikes : activeFloor === 5 && f5Built ? f5Built.spikes : activeFloor === 4 && f4Built ? f4Built.spikes : activeFloor === 3 && f3Built ? f3Built.spikes : (activeFloor === 2 && f2Built ? f2Built.spikes : null);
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
      if (VX.coop && VX.coop.partner && VX.coop.partner()) {
        scene.physics.add.collider(VX.coop.partner(), block);
      }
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

  function playerCanRide(mover, rider) {
    const who = rider || player;
    if (!who || !who.body) {
      return false;
    }
    if (who.body.velocity.y < -30) {
      return false;
    }
    const feet = who.body.bottom;
    const left = mover.x - mover.w / 2;
    const right = mover.x + mover.w / 2;
    if (who.x < left + 10 || who.x > right - 4) {
      return false;
    }
    if (feet < mover.top - 24 || feet > mover.top + 36) {
      return false;
    }
    if (who.y > mover.top - 2) {
      return false;
    }
    return true;
  }

  // Runs before physics. The deck is one-way from above. While he stands
  // on it, he moves by the same amount the deck moves, so he rides up and
  // down without bouncing or falling through.
  function moveGearPlatforms(time) {
    if (VX.coop && VX.coop.guestView && VX.coop.guestView()) {
      return;
    }
    if (!movers.length || gamePaused || ended || !player || !player.body) {
      return;
    }
    let riding = null;
    let nextRidingTop = 0;
    const partner = VX.coop && VX.coop.partner ? VX.coop.partner() : null;
    let riding2 = null;
    let nextRidingTop2 = 0;
    if (partner && partner.body && !(VX.coop.p2Downed && VX.coop.p2Downed())) {
      partner.body.allowGravity = true;
    }
    for (let i = 0; i < movers.length; i += 1) {
      const mover = movers[i];
      const posed = gearTopAt(mover, time);
      mover.nextTop = posed.top;
      mover.nextTheta = posed.theta;
      if (!riding && playerCanRide(mover, player)) {
        riding = mover;
        nextRidingTop = posed.top;
      }
      if (!riding2 && partner && playerCanRide(mover, partner)) {
        riding2 = mover;
        nextRidingTop2 = posed.top;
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
    if (riding2 && partner && partner.body) {
      partner.y += nextRidingTop2 - (partner.y + PLAYER_SIZE / 2);
      partner.body.allowGravity = false;
      partner.body.velocity.y = 0;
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
    floatText(scene, gateX, GROUND_TOP - 180, activeFloor === 4 || activeFloor === 3 ? "Cell open!" : "Lock open!", "#ffe08a", 20);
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
    if (VX.gamepad) {
      VX.gamepad.poll(scene);
      VX.gamepad.pushPlayTaps(playTapQueue, {
        paused: gamePaused,
        ended: ended,
        naming: naming,
        boardOpen: resultsBoardNodes.length > 0
      });
    }
    if (VX.coop && VX.coop.active() && typeof VX.coop.p2StartEdge === "function") {
      if (VX.coop.p2StartEdge() && !ended && playTapQueue.indexOf("pause") < 0) {
        playTapQueue.push("pause");
      }
    }
    const taps = playTapQueue;
    playTapQueue = [];
    for (let i = 0; i < taps.length; i += 1) {
      applyPlayTap(scene, taps[i]);
    }
    ensureMusicGraph();
    if (ended) {
      if (VX.gamepad && VX.gamepad.connected) {
        resultsPadOn = true;
        paintResultsSelection();
      }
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
    const runSpeed = playerRunSpeed();
    const coopOn = !!(VX.coop && VX.coop.active());
    const guest = !!(coopOn && VX.coop.guestView());
    const p1Down = !!(coopOn && VX.coop.p1Downed());
    const pad = coopOn && VX.coop.p1Pad ? VX.coop.p1Pad() : (VX.gamepad && VX.gamepad.state);
    const left = scripted ? route.holdLeft : (!guest && !p1Down && (cursors.left.isDown || keyA.isDown || touchLeftHeld || !!(pad && pad.left)));
    const right = scripted ? route.holdRight : (!guest && !p1Down && (cursors.right.isDown || keyD.isDown || touchRightHeld || !!(pad && pad.right)));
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
      : (!guest && !p1Down && (Phaser.Input.Keyboard.JustDown(cursors.up) ||
        Phaser.Input.Keyboard.JustDown(keyW) ||
        Phaser.Input.Keyboard.JustDown(keySpace) ||
        jumpRequested ||
        !!(pad && pad.jumpEdge)));
    const jumpHeld = scripted
      ? !!route.jumpHeld
      : (!guest && !p1Down && (cursors.up.isDown || keyW.isDown || keySpace.isDown || touchJumpHeld || !!(pad && pad.jumpDown)));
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
    const heldHop = jumpHeld && justLanded && planted && !jumpIsRising && jumpsUsed === 0 && coyoteTimer > 0;
    if (bufferedHop || heldHop) {
      if (route.active && (route.phase === "air" || route.phase === "hold")) {
        route.jumpEvents = (route.jumpEvents || 0) + 1;
      }
      player.setVelocityY(jumpVelocity());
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
    const punchDown = scripted ? false : (!guest && !p1Down && (keyF.isDown || keyShift.isDown || heldPointers.punch !== null || !!(pad && pad.punchDown)));
    const punchPressed = scripted
      ? route.punchTap
      : (!guest && !p1Down && (Phaser.Input.Keyboard.JustDown(keyF) ||
        Phaser.Input.Keyboard.JustDown(keyShift) ||
        punchRequested ||
        !!(pad && pad.punchEdge)));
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
    tickWeaponClock(delta);
    if (!guest && !p1Down && (keyE.isDown || touchFireHeld || (pad && pad.fireDown))) {
      tryFire(scene);
    }
    if (!guest) {
      updateShots(delta);
      updateCheckpoints();
    }

    if (!guest) {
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
      if (hit.fromAbove) {
        hurt(hit.x, hit.damage, false, { speed: KNOCKBACK_SPEED, lift: 0 });
      } else {
        hurt(hit.x, hit.damage);
      }
    }
    updatePickups(time);
    updateSpikes(delta);
    updateHangingSpikes(delta);
    updatePanels(scene, delta);
    tickSquash(delta);
    updateKitten(scene, delta);
    updatePerch(scene, delta);
    if (activeFloor === 4) {
      VX.floor4.tick(scene, delta, time);
    }
    if (activeFloor === 5) {
      VX.floor5.tick(scene, delta, time);
    }
    if (activeFloor === 6) {
      VX.floor6.tick(scene, delta, time);
    }
    tryStartBoss(scene);
    updateBoss(scene, delta, time);
    updateBlockster(time, delta);
    }

    applyFallGravity();
    if (player.y > GROUND_TOP + 80) {
      if (!(VX.coop && VX.coop.active() && VX.coop.onP1Pit())) {
        respawnPlayer();
      }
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
    VX.fx.tick(scene, delta, time);
    if (VX.coop && VX.coop.active()) {
      VX.coop.tick(scene, delta, time);
    }
    if (heldGun) {
      heldGun.setAlpha(alpha);
    }
    paintTouchButtons();
    if (playerInLift() && activeFloor !== 6) {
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
    leftFist.setFillStyle(hasOoze ? 0x3cff7a : 0xd5e2f2, 1);
    rightFist.setFillStyle(hasOoze ? 0x3cff7a : 0xd5e2f2, 1);
    if (extend > 0) {
      const reach = (PUNCH_REACH + (hasRatchet ? RATCHET_BONUS_REACH * swingRatio : 0)) * extend;
      if (punchFacing < 0) {
        leftX -= reach;
        leftFist.setScale(1 + 0.35 * extend);
        leftFist.setFillStyle(hasOoze ? 0xd4ff6a : (hasRatchet ? 0xf0c14a : 0xffffff), 1);
        leftFist.setDepth(9);
        rightFist.setDepth(7);
      } else {
        rightX += reach;
        rightFist.setScale(1 + 0.35 * extend);
        rightFist.setFillStyle(hasOoze ? 0xd4ff6a : (hasRatchet ? 0xf0c14a : 0xffffff), 1);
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
    if ((hasGun || hasPlasma || hasWave || hasRhombus) && !punching && !ratchetCharging) {
      const frontLeft = facing < 0;
      leftFist.setVisible(!frontLeft);
      rightFist.setVisible(frontLeft);
      heldGun.setVisible(true);
      heldGun.setTexture(hasRhombus ? "rhombus-gun" : hasWave ? "wave-icon" : hasPlasma ? "plasma-icon" : "gun-icon");
      if (reloading || (hasPlasma && fireCooldown > 0)) {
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
    if (upgradeFrame) {
      upgradeFrame.setPosition(player.x, player.y);
      upgradeFrame.setVisible(!!playerUpgrade);
      upgradeFrame.setAlpha(player.alpha);
    }
    if (hasFlail && activeFloor === 5) {
      VX.floor5.syncFlail(punchExtend());
    }
    if (hasFlail && activeFloor === 6) {
      VX.floor6.syncFlail(punchExtend());
    }
    shadow.setPosition(player.x, player.y + PLAYER_SIZE / 2 + 3);
    shadow.setScale(grounded ? 1 : 0.55, grounded ? 1 : 0.7);
    shadow.setAlpha(grounded ? 0.4 : 0.16);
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
    const groundSpikes = activeFloor === 6 && f6Built ? (f6Built.spikes || []) : activeFloor === 3 && f3Built ? f3Built.spikes : activeFloor === 2 && f2Built ? f2Built.spikes : [];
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
      { kind: "cabinet", index: 10 },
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

  function buildTestApi() {
    const read = {
      ARENA_LEFT: function () { return ARENA_LEFT; },
      ARENA_RIGHT: function () { return ARENA_RIGHT; },
      BOSS_DOOR_X: function () { return BOSS_DOOR_X; },
      BOSS_MAX_HP: function () { return BOSS_MAX_HP; },
      CABINETS: function () { return CABINETS; },
      CHECKPOINT_SAFE_MS: function () { return CHECKPOINT_SAFE_MS; },
      CHECKPOINT_STANDOFF: function () { return CHECKPOINT_STANDOFF; },
      COIL_REPAIR_MS: function () { return COIL_REPAIR_MS; },
      F2_GATE_X: function () { return F2_GATE_X; },
      F2_MAX_HEALTH: function () { return F2_MAX_HEALTH; },
      GROUND_TOP: function () { return GROUND_TOP; },
      KITTEN_SPOT: function () { return KITTEN_SPOT; },
      LIFT_X: function () { return LIFT_X; },
      MAX_HEALTH: function () { return MAX_HEALTH; },
      MUSIC_CROSSFADE_SEC: function () { return MUSIC_CROSSFADE_SEC; },
      MUSIC_VOLUME: function () { return MUSIC_VOLUME; },
      PLAYER_SIZE: function () { return PLAYER_SIZE; },
      ROOKIES_CHANGE_LEVELS: function () { return ROOKIES_CHANGE_LEVELS; },
      ROOKIE_MAX_HP: function () { return ROOKIE_MAX_HP; },
      ROOKIE_SIZE: function () { return ROOKIE_SIZE; },
      VIEW_HEIGHT: function () { return VIEW_HEIGHT; },
      VIEW_WIDTH: function () { return VIEW_WIDTH; },
      WORLD_HEIGHT: function () { return WORLD_HEIGHT; },
      WORLD_WIDTH: function () { return WORLD_WIDTH; },
      activeFloor: function () { return activeFloor; },
      activePerch: function () { return activePerch; },
      ammo: function () { return ammo; },
      magRounds: function () { return magRounds; },
      reloading: function () { return reloading; },
      reloadMs: function () { return reloadMs; },
      ammoText: function () { return ammoText; },
      armLoaded: function () { return armLoaded; },
      tickWeaponClock: function () { return tickWeaponClock; },
      applyMusicGain: function () { return applyMusicGain; },
      arenaBeam: function () { return arenaBeam; },
      arenaEmitter: function () { return arenaEmitter; },
      arenaLaserRect: function () { return arenaLaserRect; },
      audioCtx: function () { return audioCtx; },
      auditActiveLevel: function () { return auditActiveLevel; },
      beginBossDefeat: function () { return beginBossDefeat; },
      beginDefeat: function () { return beginDefeat; },
      blockster: function () { return blockster; },
      boss: function () { return boss; },
      doorClosed: function () { return doorClosed; },
      bossBarVisible: function () { return !!(bossBar && bossBar.fill && bossBar.fill.visible); },
      bossDefeated: function () { return bossDefeated; },
      bossGain: function () { return bossGain; },
      bossPoints: function () { return bossPoints; },
      buildRouteGoals: function () { return buildRouteGoals; },
      cabinets: function () { return cabinets; },
      checkpointSafeMs: function () { return checkpointSafeMs; },
      checkpoints: function () { return checkpoints; },
      cleanName: function () { return cleanName; },
      clueCrates: function () { return clueCrates; },
      continueToFloor2: function () { return continueToFloor2; },
      continueToFloor3: function () { return continueToFloor3; },
      crateColors: function () { return crateColors; },
      damageBoss: function () { return damageBoss; },
      displayedScore: function () { return displayedScore; },
      ended: function () { return ended; },
      ensureMusicGraph: function () { return ensureMusicGraph; },
      f2Built: function () { return f2Built; },
      f3Built: function () { return f3Built; },
      facing: function () { return facing; },
      feetPlanted: function () { return feetPlanted; },
      solids: function () { return SOLIDS; },
      punchTimer: function () { return punchTimer; },
      finalElapsedMs: function () { return finalElapsedMs; },
      finalScore: function () { return finalScore; },
      fireCooldown: function () { return fireCooldown; },
      flashTimer: function () { return flashTimer; },
      gamePaused: function () { return gamePaused; },
      gearSwitches: function () { return gearSwitches; },
      grantRatchet: function () { return grantRatchet; },
      hasGun: function () { return hasGun; },
      hasPlasma: function () { return hasPlasma; },
      hasRatchet: function () { return hasRatchet; },
      health: function () { return health; },
      hideRookie: function () { return hideRookie; },
      hurt: function () { return hurt; },
      invincibleTimer: function () { return invincibleTimer; },
      jumpProfile: function () { return jumpProfile; },
      kitten: function () { return kitten; },
      leaveToTitle: function () { return leaveToTitle; },
      levelGain: function () { return levelGain; },
      lift: function () { return lift; },
      movers: function () { return movers; },
      musicMaster: function () { return musicMaster; },
      musicOn: function () { return musicOn; },
      musicPattern: function () { return musicPattern; },
      musicTrack: function () { return musicTrack; },
      muted: function () { return muted; },
      nameEntry: function () { return nameEntry; },
      nameSaved: function () { return nameSaved; },
      naming: function () { return naming; },
      onPlayKeyDown: function () { return onPlayKeyDown; },
      openCabinet: function () { return openCabinet; },
      openResultsBoard: function () { return openResultsBoard; },
      paintArenaLaser: function () { return paintArenaLaser; },
      paintLaserButton: function () { return paintLaserButton; },
      paintPanelButton: function () { return paintPanelButton; },
      paintPowerSwitch: function () { return paintPowerSwitch; },
      panelButton: function () { return panelButton; },
      panelContact: function () { return panelContact; },
      panelIsLive: function () { return panelIsLive; },
      panelMode: function () { return panelMode; },
      pauseGame: function () { return pauseGame; },
      perchById: function () { return perchById; },
      placeRouteKitten: function () { return placeRouteKitten; },
      player: function () { return player; },
      playerInLift: function () { return playerInLift; },
      pointsEarned: function () { return pointsEarned; },
      powerCombo: function () { return powerCombo; },
      powerRevealed: function () { return powerRevealed; },
      powerSwitches: function () { return powerSwitches; },
      powerWrongPulls: function () { return powerWrongPulls; },
      pullPowerLever: function () { return pullPowerLever; },
      puzzleGate: function () { return puzzleGate; },
      puzzleOrder: function () { return puzzleOrder; },
      puzzleProgress: function () { return puzzleProgress; },
      puzzleSolved: function () { return puzzleSolved; },
      readLeaderboard: function () { return readLeaderboard; },
      readUnlocked: function () { return readUnlocked; },
      resolveSwitch: function () { return resolveSwitch; },
      respawnPlayer: function () { return respawnPlayer; },
      respawnX: function () { return respawnX; },
      resumeGame: function () { return resumeGame; },
      rollFactoryHeal: function () { return rollFactoryHeal; },
      rookieMoveSpeed: function () { return rookieMoveSpeed; },
      rookiePoints: function () { return rookiePoints; },
      rookies: function () { return rookies; },
      rookiesDefeated: function () { return rookiesDefeated; },
      route: function () { return route; },
      routeReport: function () { return routeReport; },
      runElapsedMs: function () { return runElapsedMs; },
      scoreText: function () { return scoreText; },
      totalScoreText: function () { return totalScoreText; },
      siblingHudText: function () { return siblingHudText; },
      climbCarry: function () { return climbCarry; },
      grantMysteryWeapon: function () { return grantMysteryWeapon; },
      jumpVelocity: function () { return jumpVelocity; },
      secretScore: function () { return secretScore; },
      shots: function () { return shots; },
      showEnding: function () { return showEnding; },
      showTitleMode: function () { return VX.title.showTitleMode; },
      speech: function () { return speech; },
      spikeStrips: function () { return spikeStrips; },
      spawnRookie: function () { return spawnRookie; },
      solidsGroup: function () { return solidsGroup; },
      canReachPlayer: function () { return canReachPlayer; },
      spikesBetween: function () { return spikesBetween; },
      hitRookie: function () { return hitRookie; },
      damageBoss: function () { return damageBoss; },
      spikeTickMs: function () { return spikeTickMs; },
      spikeTouching: function () { return spikeTouching; },
      squaresTouch: function () { return squaresTouch; },
      squashCooldown: function () { return squashCooldown; },
      startKitten: function () { return startKitten; },
      startPunch: function () { return startPunch; },
      startRatchetSwing: function () { return startRatchetSwing; },
      updateShots: function () { return updateShots; },
      updateKitten: function () { return updateKitten; },
      updateRescue: function () { return updateRescue; },
      pickups: function () { return pickups; },
      hasOoze: function () { return hasOoze; },
      hasWave: function () { return hasWave; },
      hasFlail: function () { return hasFlail; },
      hasRhombus: function () { return hasRhombus; },
      playerUpgrade: function () { return playerUpgrade; },
      upgradeFrame: function () { return upgradeFrame; },
      playerRunSpeed: function () { return playerRunSpeed; },
      f4Built: function () { return f4Built; },
      f5Built: function () { return f5Built; },
      f6Built: function () { return f6Built; },
      continueToFloor4: function () { return continueToFloor4; },
      continueToFloor5: function () { return continueToFloor5; },
      continueToFloor6: function () { return continueToFloor6; },
      stopMusicLoop: function () { return stopMusicLoop; },
      submitName: function () { return submitName; },
      timeBonusPoints: function () { return timeBonusPoints; },
      timeLeftMs: function () { return timeLeftMs; },
      timerText: function () { return timerText; },
      titleGain: function () { return titleGain; },
      titleUi: function () { return VX.title.titleUi; },
      boardGain: function () { return boardGain; },
      touchFireHeld: function () { return touchFireHeld; },
      touchOn: function () { return touchOn; },
      tryFire: function () { return tryFire; },
      tryStartBoss: function () { return tryStartBoss; },
      unlockAudio: function () { return unlockAudio; },
      updateArenaLaser: function () { return updateArenaLaser; },
      updateBoss: function () { return updateBoss; },
      updateBossBar: function () { return updateBossBar; },
      updateHealthBar: function () { return updateHealthBar; },
      updateLiftCrush: function () { return updateLiftCrush; },
      updatePanels: function () { return updatePanels; },
      updateSpikes: function () { return updateSpikes; },
      updateTimerHud: function () { return updateTimerHud; },
      wasPlanted: function () { return wasPlanted; },
      wholeSecondsRemaining: function () { return wholeSecondsRemaining; },
      yellowPanelsLive: function () { return yellowPanelsLive; }
    };
    const write = {
      activeFloor: function (value) { activeFloor = value; },
      ammo: function (value) { ammo = value; },
      facing: function (value) { facing = value; },
      finalElapsedMs: function (value) { finalElapsedMs = value; },
      finalScore: function (value) { finalScore = value; },
      fireCooldown: function (value) { fireCooldown = value; },
      flashTimer: function (value) { flashTimer = value; },
      hasGun: function (value) { hasGun = value; },
      hasOoze: function (value) { hasOoze = value; },
      hasWave: function (value) { hasWave = value; },
      hasFlail: function (value) { hasFlail = value; },
      hasRhombus: function (value) { hasRhombus = value; },
      health: function (value) { health = value; },
      invincibleTimer: function (value) { invincibleTimer = value; },
      nameEntry: function (value) { nameEntry = value; },
      nameSaved: function (value) { nameSaved = value; },
      naming: function (value) { naming = value; },
      panelContact: function (value) { panelContact = value; },
      panelMode: function (value) { panelMode = value; },
      squashCooldown: function (value) { squashCooldown = value; },
      timeLeftMs: function (value) { timeLeftMs = value; },
      touchFireHeld: function (value) { touchFireHeld = value; },
      wasPlanted: function (value) { wasPlanted = value; }
    };
    const api = {};
    const names = Object.keys(read);
    for (let i = 0; i < names.length; i += 1) {
      const name = names[i];
      const desc = { enumerable: true, configurable: true, get: read[name] };
      if (write[name]) {
        desc.set = write[name];
      }
      Object.defineProperty(api, name, desc);
    }
    return api;
  }

  function installTestHook() {
    VX.installTestHook(buildTestApi());
  }

  const config = {
    type: Phaser.AUTO,
    parent: "game",
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: "#090b10",
    banner: false,
    audio: { noAudio: true },
    input: {
      gamepad: true
    },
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
        preload: function () {
          VX.title.preload.call(this);
        },
        create: function () {
          VX.title.create.call(this);
        },
        update: function (time, delta) {
          VX.title.update.call(this, time, delta);
        }
      },
      {
        key: "Play",
        preload: preload,
        create: create,
        update: update
      }
    ]
  };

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

  VX.floor4.install({
    get activeFloor() { return activeFloor; },
    get player() { return player; },
    get rookies() { return rookies; },
    get shots() { return shots; },
    get boss() { return boss; },
    set boss(value) { boss = value; },
    get blockster() { return blockster; },
    set blockster(value) { blockster = value; },
    get puzzleGate() { return puzzleGate; },
    set puzzleGate(value) { puzzleGate = value; },
    get puzzleSolved() { return puzzleSolved; },
    set puzzleSolved(value) { puzzleSolved = value; },
    get solidsGroup() { return solidsGroup; },
    get dynamicSolids() { return dynamicSolids; },
    get ammo() { return ammo; },
    set ammo(value) { ammo = value; },
    get hasWave() { return hasWave; },
    set hasWave(value) { hasWave = value; },
    get hasOoze() { return hasOoze; },
    set hasOoze(value) { hasOoze = value; },
    get hasGun() { return hasGun; },
    set hasGun(value) { hasGun = value; },
    get hasPlasma() { return hasPlasma; },
    set hasPlasma(value) { hasPlasma = value; },
    get fireCooldown() { return fireCooldown; },
    set fireCooldown(value) { fireCooldown = value; },
    get facing() { return facing; },
    get speech() { return speech; },
    get gunIcon() { return gunIcon; },
    playSound: playSound,
    floatText: floatText,
    showSpeech: showSpeech,
    clearSpeech: clearSpeech,
    showDamage: showDamage,
    addAmmo: addAmmo,
    armLoaded: armLoaded,
    showAmmoHud: showAmmoHud,
    updateAmmoHud: updateAmmoHud,
    applyTouchVisibility: applyTouchVisibility,
    spawnRookie: spawnRookie,
    spawnPickup: spawnPickup,
    breakCage: breakCage,
    popProfessor: popProfessor,
    showBossBar: showBossBar,
    hideBossBar: hideBossBar,
    updateBossBar: updateBossBar,
    updateRescue: updateRescue,
    setMusicTrack: setMusicTrack,
    openPuzzleGate: openPuzzleGate,
    textureFor: textureFor,
    awardBoss: function (points) {
      bossPoints += points;
      bossDefeated = true;
      updateScoreHud();
    },
    scaleDamage: scaleDamage,
    arenaLeft: function () { return ARENA_LEFT; },
    arenaRight: function () { return ARENA_RIGHT; }
  });

  VX.floor5.install({
    get activeFloor() { return activeFloor; },
    get player() { return player; },
    get rookies() { return rookies; },
    get shots() { return shots; },
    get boss() { return boss; },
    set boss(value) { boss = value; },
    get puzzleSolved() { return puzzleSolved; },
    set puzzleSolved(value) { puzzleSolved = value; },
    get solidsGroup() { return solidsGroup; },
    get dynamicSolids() { return dynamicSolids; },
    get ammo() { return ammo; },
    set ammo(value) { ammo = value; },
    get hasRhombus() { return hasRhombus; },
    set hasRhombus(value) { hasRhombus = value; },
    get hasFlail() { return hasFlail; },
    set hasFlail(value) { hasFlail = value; },
    get hasGun() { return hasGun; },
    set hasGun(value) { hasGun = value; },
    get hasWave() { return hasWave; },
    set hasWave(value) { hasWave = value; },
    get hasPlasma() { return hasPlasma; },
    set hasPlasma(value) { hasPlasma = value; },
    get facing() { return facing; },
    get punchFacing() { return punchFacing; },
    get speech() { return speech; },
    get gunIcon() { return gunIcon; },
    playSound: playSound,
    floatText: floatText,
    showSpeech: showSpeech,
    clearSpeech: clearSpeech,
    showDamage: showDamage,
    addAmmo: addAmmo,
    armLoaded: armLoaded,
    showAmmoHud: showAmmoHud,
    updateAmmoHud: updateAmmoHud,
    applyTouchVisibility: applyTouchVisibility,
    hurt: hurt,
    popProfessor: popProfessor,
    hideBossBar: hideBossBar,
    updateBossBar: updateBossBar,
    setMusicTrack: setMusicTrack,
    openLift: openLift,
    punchOverlaps: punchOverlapsBox,
    scaleDamage: scaleDamage,
    textureFor: textureFor,
    awardBoss: function (points) {
      bossPoints += points;
      bossDefeated = true;
      updateScoreHud();
    },
    arenaLeft: function () { return ARENA_LEFT; },
    arenaRight: function () { return ARENA_RIGHT; }
  });

  VX.floor6.install({
    get activeFloor() { return activeFloor; },
    get player() { return player; },
    get rookies() { return rookies; },
    get shots() { return shots; },
    get boss() { return boss; },
    set boss(value) { boss = value; },
    get solidsGroup() { return solidsGroup; },
    get dynamicSolids() { return dynamicSolids; },
    get ammo() { return ammo; },
    set ammo(value) { ammo = value; },
    get hasRhombus() { return hasRhombus; },
    set hasRhombus(value) { hasRhombus = value; },
    get hasFlail() { return hasFlail; },
    set hasFlail(value) { hasFlail = value; },
    get hasOoze() { return hasOoze; },
    set hasOoze(value) { hasOoze = value; },
    get hasGun() { return hasGun; },
    set hasGun(value) { hasGun = value; },
    get hasWave() { return hasWave; },
    set hasWave(value) { hasWave = value; },
    get hasPlasma() { return hasPlasma; },
    set hasPlasma(value) { hasPlasma = value; },
    get fireCooldown() { return fireCooldown; },
    set fireCooldown(value) { fireCooldown = value; },
    get facing() { return facing; },
    get punchFacing() { return punchFacing; },
    get speech() { return speech; },
    get gunIcon() { return gunIcon; },
    get playerUpgrade() { return playerUpgrade; },
    get upgradeFrame() { return upgradeFrame; },
    playSound: playSound,
    floatText: floatText,
    showSpeech: showSpeech,
    clearSpeech: clearSpeech,
    showDamage: showDamage,
    addAmmo: addAmmo,
    armLoaded: armLoaded,
    showAmmoHud: showAmmoHud,
    updateAmmoHud: updateAmmoHud,
    applyTouchVisibility: applyTouchVisibility,
    hurt: hurt,
    get paused() { return gamePaused; },
    get ended() { return ended; },
    spawnRookie: spawnRookie,
    hideBossBar: hideBossBar,
    updateBossBar: updateBossBar,
    showBossBar: showBossBar,
    setMusicTrack: setMusicTrack,
    showEnding: showEnding,
    punchOverlaps: punchOverlapsBox,
    scaleDamage: scaleDamage,
    textureFor: textureFor,
    awardBoss: function (points) {
      bossPoints += points;
      bossDefeated = true;
      updateScoreHud();
    },
    arenaLeft: function () { return ARENA_LEFT; },
    arenaRight: function () { return ARENA_RIGHT; }
  });

  VX.coop.install({
    get player() { return player; },
    get rookies() { return rookies; },
    get cabinets() { return cabinets; },
    get pickups() { return pickups; },
    get solidsGroup() { return solidsGroup; },
    get spikeStrips() { return spikeStrips; },
    get boss() { return boss; },
    get movers() { return movers; },
    get solids() { return SOLIDS; },
    get dynamicSolids() { return dynamicSolids; },
    maxHealth: function () { return MAX_HEALTH; },
    health: function () { return health; },
    setHealth: function (value) {
      health = value;
      updateHealthBar();
    },
    setInvincible: function (ms) {
      invincibleTimer = ms;
      flashTimer = ms;
    },
    p1Score: function () { return pointsEarned(); },
    floor: function () { return activeFloor; },
    playSound: playSound,
    floatText: floatText,
    hitRookie: hitRookie,
    damageBoss: damageBoss,
    respawnBoth: function () { respawnPlayer(); },
    leaveToTitle: leaveToTitle,
    startFloor: function (id) {
      activeFloor = id === 6 ? 6 : id === 5 ? 5 : id === 4 ? 4 : id === 3 ? 3 : id === 2 ? 2 : 1;
      if (VX.game) {
        VX.game.scene.start("Play");
        return;
      }
      const play = player && player.scene;
      if (play) {
        play.scene.start("Play");
      }
    },
    readP1Kit: function () {
      return {
        face: facing,
        punch: punchTimer,
        punchFace: punchFacing,
        gun: !!hasGun,
        plasma: !!hasPlasma,
        wave: !!hasWave,
        rhombus: !!hasRhombus,
        ratchet: !!hasRatchet,
        flail: !!hasFlail,
        ooze: !!hasOoze,
        ammo: ammo,
        alpha: player ? player.alpha : 1
      };
    },
    applyP1Kit: function (kit) {
      if (!kit) {
        return;
      }
      facing = kit.face < 0 ? -1 : 1;
      punchFacing = kit.punchFace < 0 ? -1 : 1;
      punchTimer = Math.max(0, kit.punch || 0);
      hasGun = !!kit.gun;
      hasPlasma = !!kit.plasma;
      hasWave = !!kit.wave;
      hasRhombus = !!kit.rhombus;
      hasRatchet = !!kit.ratchet;
      hasFlail = !!kit.flail;
      hasOoze = !!kit.ooze;
      ammo = Math.max(0, kit.ammo || 0);
      if (hasGun || hasPlasma || hasWave || hasRhombus) {
        showAmmoHud();
      }
      updateAmmoHud();
      if (player && typeof kit.alpha === "number") {
        player.setAlpha(kit.alpha);
      }
      if (VX.progress && VX.progress.applySkin && player) {
        VX.progress.applySkin(player, [leftFist, rightFist]);
      }
    },
    readWorld: function () {
      const rookieRows = [];
      for (let i = 0; i < rookies.length; i += 1) {
        const row = rookies[i];
        if (!row || !row.sprite) {
          continue;
        }
        rookieRows.push({
          x: row.sprite.x,
          y: row.sprite.y,
          hp: row.hp,
          state: row.state,
          face: row.sprite.flipX ? -1 : 1,
          kind: row.kind || "rookie",
          scale: row.scale || 1,
          clone: !!row.isBossClone,
          spawnX: row.spawnX,
          platformTop: row.sprite.y + ROOKIE_SIZE / 2 + 6
        });
      }
      const cabRows = [];
      for (let c = 0; c < cabinets.length; c += 1) {
        cabRows.push({
          x: cabinets[c].x,
          opened: !!cabinets[c].getData("opened"),
          kind: cabinets[c].getData("kind")
        });
      }
      const pickRows = [];
      for (let p = 0; p < pickups.length; p += 1) {
        if (pickups[p] && pickups[p].sprite) {
          pickRows.push({ x: pickups[p].sprite.x, y: pickups[p].sprite.y, amount: pickups[p].amount });
        }
      }
      const shotRows = [];
      for (let s = 0; s < shots.length; s += 1) {
        if (shots[s] && shots[s].sprite) {
          shotRows.push({ x: shots[s].sprite.x, y: shots[s].sprite.y });
        }
      }
      const lifts = [];
      for (let m = 0; m < movers.length; m += 1) {
        lifts.push({ x: movers[m].x, top: movers[m].top, w: movers[m].w });
      }
      return {
        rookies: rookieRows,
        boss: boss ? {
          x: boss.x,
          y: boss.y,
          hp: boss.hp,
          maxHp: boss.maxHp || 0,
          state: boss.state || "",
          started: !!boss.started,
          beaten: !!boss.beaten,
          dir: boss.dir || -1,
          phase: boss.phase || 0,
          shakeX: boss.shakeX || 0,
          wobble: boss.wobble || 0,
          flash: boss.flash || 0,
          kind: boss.kind || "",
          targetX: boss.targetX || 0,
          landings: boss.landings || 0,
          marker: !!(boss.marker && boss.marker.visible),
          laserColor: boss.laserColor || "",
          buttonColor: boss.buttonColor || "",
          professorFree: !!boss.professorFree,
          professorX: boss.professor ? boss.professor.x : 0,
          professorY: boss.professor ? boss.professor.y : 0,
          glow: boss.glow || 0,
          cracks: boss.cracks || 0,
          invuln: !!boss.invuln,
          slamCount: boss.slamCount || 0
        } : null,
        doorClosed: !!doorClosed,
        cabinets: cabRows,
        pickups: pickRows,
        shots: shotRows,
        platforms: VX.movingPlatforms && VX.movingPlatforms.list ? VX.movingPlatforms.list() : [],
        lifts: lifts,
        walls: VX.floor6Proving && VX.floor6Proving.snapshot ? VX.floor6Proving.snapshot().walls : [],
        floor4: activeFloor === 4 && VX.floor4 && VX.floor4.snapshot ? VX.floor4.snapshot() : null,
        floor5: activeFloor === 5 && VX.floor5 && VX.floor5.snapshot ? VX.floor5.snapshot() : null,
        floor6: activeFloor === 6 && VX.floor6 && VX.floor6.snapshot ? VX.floor6.snapshot() : null,
        ended: !!ended,
        cp: activeCp,
        score: pointsEarned()
      };
    },
    paintGuestBoss: function () {
      paintGuestBoss();
    },
    applyWorld: function (world) {
      if (!world) {
        return;
      }
      const list = world.rookies || [];
      const scene = player && player.scene;
      while (scene && rookies.length < list.length) {
        const extra = list[rookies.length] || {};
        spawnRookie(scene, solidsGroup, {
          x: extra.spawnX || extra.x || 0,
          platformTop: extra.platformTop || GROUND_TOP,
          kind: extra.kind || "rookie",
          isBossClone: !!extra.clone
        });
      }
      for (let i = 0; i < list.length && i < rookies.length; i += 1) {
        const src = list[i];
        const row = rookies[i];
        if (!src || !row || !row.sprite) {
          continue;
        }
        row.sprite.x += (src.x - row.sprite.x) * 0.45;
        row.sprite.y += (src.y - row.sprite.y) * 0.45;
        if (row.sprite.body) {
          row.sprite.body.reset(row.sprite.x, row.sprite.y);
        }
        row.hp = src.hp;
        row.state = src.state || row.state;
        row.sprite.setVisible(src.state === "live" || src.state === "down");
      }
      if (boss && world.boss) {
        applyGuestBoss(world.boss, world.doorClosed);
      }
      if (world.platforms && VX.movingPlatforms && VX.movingPlatforms.applyList) {
        VX.movingPlatforms.applyList(world.platforms);
      }
      if (world.lifts && movers.length) {
        for (let m = 0; m < movers.length && m < world.lifts.length; m += 1) {
          const lift = world.lifts[m];
          if (!lift) {
            continue;
          }
          movers[m].top = lift.top;
          movers[m].block.setPosition(movers[m].x, lift.top);
          if (movers[m].block.body) {
            movers[m].block.body.updateFromGameObject();
          }
          movers[m].lip.setPosition(movers[m].x, lift.top + 3);
        }
      }
      if (world.walls && VX.floor6Proving && VX.floor6Proving.applyWalls) {
        VX.floor6Proving.applyWalls(world.walls);
      }
      if (world.floor4 && VX.floor4 && VX.floor4.applyGuest) {
        VX.floor4.applyGuest(world.floor4);
      }
      if (world.floor5 && VX.floor5 && VX.floor5.applyGuest) {
        VX.floor5.applyGuest(world.floor5);
      }
      if (world.floor6 && VX.floor6 && VX.floor6.applyGuest) {
        VX.floor6.applyGuest(world.floor6);
      }
      const livePickups = world.pickups || [];
      for (let p = pickups.length - 1; p >= 0; p -= 1) {
        const item = pickups[p];
        if (!item || !item.sprite) {
          continue;
        }
        let found = false;
        for (let q = 0; q < livePickups.length; q += 1) {
          if (Math.abs(livePickups[q].x - item.sprite.x) < 8) {
            found = true;
            break;
          }
        }
        if (!found) {
          item.sprite.destroy();
          pickups.splice(p, 1);
        }
      }
      if (scene) {
        for (let q = 0; q < livePickups.length; q += 1) {
          let found = false;
          for (let p = 0; p < pickups.length; p += 1) {
            if (pickups[p] && pickups[p].sprite && Math.abs(livePickups[q].x - pickups[p].sprite.x) < 8) {
              found = true;
              break;
            }
          }
          if (!found) {
            const y = livePickups[q].y || (GROUND_TOP - AMMO_PICKUP_SIZE / 2 - 2);
            const sprite = scene.add.rectangle(livePickups[q].x, y, AMMO_PICKUP_SIZE, AMMO_PICKUP_SIZE, 0x141820);
            sprite.setStrokeStyle(2, 0x8be9ff);
            sprite.setDepth(7);
            sprite.setName("ammo-pickup");
            pickups.push({ sprite: sprite, amount: livePickups[q].amount || BOSS_AMMO_DROP_AMOUNT, baseY: y });
          }
        }
      }
      const cabSnap = world.cabinets || [];
      for (let c = 0; c < cabSnap.length; c += 1) {
        for (let k = 0; k < cabinets.length; k += 1) {
          if (Math.abs(cabinets[k].x - cabSnap[c].x) < 2 && cabSnap[c].opened && !cabinets[k].getData("opened")) {
            cabinets[k].setData("opened", true);
            cabinets[k].setTexture("cabinet-open");
          }
        }
      }
      if (typeof world.score === "number") {
        rookiePoints = Math.max(rookiePoints, 0);
      }
      if (world.ended && !ended && player && player.scene) {
        showEnding(player.scene);
      }
    },
    p2Sprite: function () {
      return VX.coop && VX.coop.partner ? VX.coop.partner() : null;
    }
  });

  VX.title.install({
    get activeFloor() { return activeFloor; },
    set activeFloor(value) { activeFloor = value; },
    get musicOn() { return musicOn; },
    get muted() { return muted; },
    get touchOn() { return touchOn; },
    readUnlocked: readUnlocked,
    unlockAudio: unlockAudio,
    ensureMusicGraph: ensureMusicGraph,
    setMusicTrack: setMusicTrack,
    playSound: playSound,
    applyMusicSetting: applyMusicSetting,
    applySfxSetting: applySfxSetting,
    applyTouchSetting: applyTouchSetting,
    syncSettingsFromStorage: syncSettingsFromStorage,
    ensureTouchSetting: ensureTouchSetting,
    addBoardRows: addBoardRows
  });

  VX.audio.install({
    get audioCtx() { return audioCtx; },
    set audioCtx(value) { audioCtx = value; },
    get muted() { return muted; },
    get musicOn() { return musicOn; },
    set musicOn(value) { musicOn = value; },
    get musicTrack() { return musicTrack; },
    set musicTrack(value) { musicTrack = value; },
    get musicGraph() { return musicGraph; },
    set musicGraph(value) { musicGraph = value; },
    get musicMaster() { return musicMaster; },
    set musicMaster(value) { musicMaster = value; },
    get levelGain() { return levelGain; },
    set levelGain(value) { levelGain = value; },
    get bossGain() { return bossGain; },
    set bossGain(value) { bossGain = value; },
    get musicTimer() { return musicTimer; },
    set musicTimer(value) { musicTimer = value; },
    get noiseBuf() { return noiseBuf; },
    set noiseBuf(value) { noiseBuf = value; },
    get levelCursor() { return levelCursor; },
    get bossCursor() { return bossCursor; },
    get titleGain() { return titleGain; },
    set titleGain(value) { titleGain = value; },
    get boardGain() { return boardGain; },
    set boardGain(value) { boardGain = value; },
    get titleCursor() { return titleCursor; },
    get boardCursor() { return boardCursor; },
    get gamePaused() { return gamePaused; },
    get activeFloor() { return activeFloor; },
    writeStoredFlag: writeStoredFlag,
    drawMusicIcon: drawMusicIcon
  });

  VX.fx.install({
    floor: function () { return activeFloor; },
    secret: function () { return secretScore; },
    elapsed: function () { return runElapsedMs; },
    score: function () { return finalScore || displayedScore(); },
    health: function () { return health; },
    maxHealth: function () { return MAX_HEALTH; },
    paused: function () { return gamePaused; },
    solids: function () { return SOLIDS; },
    scene: function () { return player && player.scene; },
    player: function () { return player; },
    fists: function () { return [leftFist, rightFist]; },
    facing: function () { return facing; }
  });

  installTestHook();
  const game = new Phaser.Game(config);
  VX.game = game;
  if (window.VertiXeTest) {
    window.VertiXeTest.game = game;
  }
})();
