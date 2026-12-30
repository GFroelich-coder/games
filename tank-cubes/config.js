// Tank Cubes tuning constants. Change one number at a time, then reload.
(function () {
  "use strict";

  var TC = (window.TankCubes = window.TankCubes || {});

  TC.config = {
    TILE: 32,
    MAP_TILES_W: 57,
    MAP_TILES_H: 55,
    TANK_SIZE: 36,
    TANK_RADIUS: 13,
    // Home rooms are 8 interior tiles (256 px). Speed is set so a crossing takes about 3 s.
    ROOM_INTERIOR_PX: 256,
    ROOM_CROSS_SEC: 3,
    TANK_SPEED: 256 / 3,
    VIEW_NEIGHBORHOOD_TILES: 25,
    CAMERA_ZOOM_SCALE: 1.3,
    BULLET_SPEED: 300,
    BULLET_MAX_BOUNCES: 2,
    BULLET_STEP_PX: 4,
    BULLET_SIZE: 12,
    BULLET_RADIUS: 5,
    FIRE_COOLDOWN_MS: 280,
    START_AMMO: 10,
    MAX_AMMO: 20,
    PICKUP_AMMO: 5,
    PICKUP_COUNT: 4,
    PICKUP_RESPAWN_MS: 15000,
    PICKUP_RADIUS: 16,
    HOWTO_STORAGE_KEY: "tankCubesHowToHidden",
    MYSTERY_RESPAWN_MS: 10000,
    MYSTERY_RADIUS: 16,
    SPEED_BOOST_MS: 8000,
    SPEED_BOOST_MULT: 1.5,
    INVIS_MS: 8000,
    SPECIAL_AMMO_MS: 10000,
    FREEZE_MS: 3000,
    SEEK_MS: 2000,
    SEEK_TURN: 7.5,
    TRAP_LIFE_MS: 30000,
    TRAP_RADIUS: 14,
    HITS_TO_KNOCKOUT: 3,
    RESPAWN_MS: 2000,
    SHIELD_MS: 2000,
    HOME_ROOM_COUNT: 10,
    MIDDLE_ROOM_COUNT: 4,
    MIN_BOTS: 1,
    MAX_BOTS: 9,
    TIME_CHOICES_MIN: [3, 5, 10],
    DEFAULT_MINUTES: 3,
    STEP_HZ: 30,
    FONT: 'Outfit, "Avenir Next", "Segoe UI", sans-serif',
    DISPLAY_FONT: 'Unbounded, "Avenir Next", "Trebuchet MS", sans-serif',
    // Later modes stay named here so the setup screen can grow without a rewrite.
    MODE_TIMED: "timed",
    MODE_FIRST_TO: "first-to",
    MODE_TEAMS: "teams",
    MODE_LAST_STANDING: "last-standing",
    BOT_LEVELS: ["easy", "medium", "hard", "expert"]
  };
})();
