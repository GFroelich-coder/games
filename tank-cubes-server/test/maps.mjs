import { TankCubes } from "../src/sim-bundle.js";

const fail = [];
function check(name, ok, detail) {
  if (!ok) fail.push(name + (detail ? ": " + detail : ""));
  else console.log("ok", name);
}

function seats(n) {
  const list = [];
  for (let i = 0; i < n; i += 1) {
    list.push({
      id: i,
      name: i === 0 ? "You" : "Bot " + i,
      isPlayer: i === 0,
      isBot: i > 0,
      botLevel: "easy",
      colorIndex: i
    });
  }
  return list;
}

function tileOf(map, x, y) {
  return {
    tx: Math.floor(x / TankCubes.config.TILE),
    ty: Math.floor(y / TankCubes.config.TILE)
  };
}

function onFloor(map, x, y) {
  const t = tileOf(map, x, y);
  return map.grid[t.ty] && map.grid[t.ty][t.tx] === TankCubes.map.FLOOR;
}

function reachableSet(map, x, y) {
  const t = tileOf(map, x, y);
  return TankCubes.map.reachableFrom(map, t.tx, t.ty);
}

function checkMatch(mapId, count) {
  const world = TankCubes.sim.createMatch({
    minutes: 3,
    mapId: mapId,
    seats: seats(count)
  });
  const map = world.map;
  check(mapId + " " + count + " map id", world.mapId === mapId && map.id === mapId);
  check(mapId + " " + count + " tank count", world.tanks.length === count);
  check(mapId + " " + count + " home count", map.homeRooms.length >= 10, String(map.homeRooms.length));

  const reach = reachableSet(map, world.tanks[0].x, world.tanks[0].y);
  const floors = TankCubes.map.floorCount(map);
  check(
    mapId + " " + count + " flood fill",
    reach.count === floors && floors > 0,
    "reached " + reach.count + " of " + floors
  );

  for (let i = 0; i < world.tanks.length; i += 1) {
    const tank = world.tanks[i];
    const open = onFloor(map, tank.x, tank.y) && !TankCubes.map.circleHitsSolid(map, tank.x, tank.y, TankCubes.config.TANK_RADIUS);
    check(mapId + " " + count + " spawn " + i + " open", open, tank.x + "," + tank.y);
    check(mapId + " " + count + " spawn shield " + i, tank.shieldMs === TankCubes.config.SHIELD_MS);
    const spot = reachableSet(map, tank.x, tank.y);
    check(mapId + " " + count + " spawn " + i + " connected", spot.count === floors);
  }

  check(mapId + " " + count + " ammo pickups", world.pickups.length === TankCubes.config.PICKUP_COUNT);
  for (let i = 0; i < world.pickups.length; i += 1) {
    const item = world.pickups[i];
    const t = tileOf(map, item.x, item.y);
    const key = t.tx + "," + t.ty;
    check(
      mapId + " " + count + " pickup " + i,
      onFloor(map, item.x, item.y) &&
        !TankCubes.map.circleHitsSolid(map, item.x, item.y, TankCubes.config.PICKUP_RADIUS) &&
        !!reach.seen[key]
    );
  }

  const wantMystery = Math.ceil(count / 2);
  check(mapId + " " + count + " mystery count", world.mysteries.length === wantMystery, String(world.mysteries.length));
  for (let i = 0; i < world.mysteries.length; i += 1) {
    const item = world.mysteries[i];
    const t = tileOf(map, item.x, item.y);
    check(
      mapId + " " + count + " mystery " + i,
      onFloor(map, item.x, item.y) && !!reach.seen[t.tx + "," + t.ty]
    );
  }

  return world;
}

function bounceCheck(mapId) {
  const world = TankCubes.sim.createMatch({
    minutes: 3,
    mapId: mapId,
    seats: seats(2)
  });
  world.tanks[0].shieldMs = 0;
  world.tanks[1].shieldMs = 0;
  const map = world.map;
  let face = null;
  for (let y = 1; y < map.h - 1 && !face; y += 1) {
    for (let x = 1; x < map.w - 1; x += 1) {
      if (map.grid[y][x] === TankCubes.map.FLOOR && map.grid[y][x + 1] !== TankCubes.map.FLOOR) {
        face = {
          x: (x + 1) * TankCubes.config.TILE - 20,
          y: (y + 0.5) * TankCubes.config.TILE,
          dir: 1
        };
        break;
      }
    }
  }
  check(mapId + " bounce wall found", !!face);
  if (!face) {
    return;
  }
  world.tanks[0].x = face.x - 24;
  world.tanks[0].y = face.y;
  world.tanks[0].angle = 0;
  world.tanks[0].fireMs = 0;
  TankCubes.sim.step(world, { 0: { fire: true } }, 1 / 30);
  let bounced = false;
  for (let i = 0; i < 20; i += 1) {
    TankCubes.sim.step(world, {}, 1 / 30);
    if (world.bullets.some((b) => b.bounces >= 1 && b.alive)) {
      bounced = true;
      break;
    }
  }
  check(mapId + " bullet bounce", bounced);
}

function botMatch(mapId) {
  const world = TankCubes.sim.createMatch({
    minutes: 3,
    mapId: mapId,
    seats: seats(4)
  });
  let err = null;
  try {
    for (let i = 0; i < 8 * 30; i += 1) {
      TankCubes.sim.step(world, { 0: { moveX: 1, moveY: 0 } }, 1 / 30);
    }
  } catch (e) {
    err = e;
  }
  check(mapId + " bot match", !err && world.tick > 0 && world.tanks.length === 4, err ? String(err) : "");
}

check("allowlist classic", TankCubes.maps.validMap("classic"));
check("allowlist random choice", TankCubes.maps.validChoice("random"));
check("reject unknown map", !TankCubes.maps.validChoice("lava") && TankCubes.maps.resolve("lava") === "classic");
check("random resolves to a map", TankCubes.maps.validMap(TankCubes.maps.resolve("random", () => 0.2)));

const ids = TankCubes.maps.IDS;
for (let i = 0; i < ids.length; i += 1) {
  const id = ids[i];
  checkMatch(id, 2);
  checkMatch(id, 10);
  bounceCheck(id);
  botMatch(id);
}

if (fail.length) {
  console.error("MAPS FAIL");
  for (const line of fail) console.error(" -", line);
  process.exit(1);
}
console.log("map checks passed", ids.length);
