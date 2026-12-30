import { TankCubes } from "../src/sim-bundle.js";

const fail = [];
function check(name, ok, detail) {
  if (!ok) fail.push(name + (detail ? ": " + detail : ""));
  else console.log("ok", name);
}

function world2() {
  const world = TankCubes.sim.createMatch({
    minutes: 3,
    seats: [
      { id: 0, name: "A", isPlayer: true, colorIndex: 0 },
      { id: 1, name: "B", colorIndex: 1 }
    ]
  });
  world.tanks[0].shieldMs = 0;
  world.tanks[1].shieldMs = 0;
  return world;
}

function step(world, inputs, seconds) {
  const dt = 1 / 30;
  const n = Math.max(1, Math.round((seconds || dt) * 30));
  let last = null;
  for (let i = 0; i < n; i += 1) {
    last = TankCubes.sim.step(world, inputs || {}, dt);
  }
  return last;
}

function fireOnce(world, tankId) {
  const tank = TankCubes.sim.tankById(world, tankId);
  tank.fireMs = 0;
  return TankCubes.sim.step(world, { [tankId]: { fire: true } }, 1 / 30);
}

{
  const world = world2();
  world.tanks[1].x = world.tanks[0].x + 400;
  fireOnce(world, 0);
  fireOnce(world, 0);
  const third = fireOnce(world, 0);
  check("third shot blocked", TankCubes.sim.volleysInFlight(world, 0) === 2 && third.blocked.indexOf(0) >= 0);
}

{
  const world = world2();
  const a = world.tanks[0];
  const b = world.tanks[1];
  b.x = a.x + 400;
  b.y = a.y;
  a.angle = 0;
  fireOnce(world, 0);
  fireOnce(world, 0);
  check("two volleys before hit", TankCubes.sim.volleysInFlight(world, 0) === 2);
  b.x = a.x + 48;
  step(world, {}, 0.4);
  check("slot frees on hit", TankCubes.sim.volleysInFlight(world, 0) < 2, "volleys " + TankCubes.sim.volleysInFlight(world, 0));
}

{
  const world = world2();
  const a = world.tanks[0];
  a.angle = 0;
  fireOnce(world, 0);
  check("shot in flight before wall", TankCubes.sim.volleysInFlight(world, 0) === 1);
  step(world, {}, 12);
  check("slot frees on wall expiry", TankCubes.sim.volleysInFlight(world, 0) === 0, "bullets " + world.bullets.length);
}

{
  const world = world2();
  const a = world.tanks[0];
  a.angle = Math.PI / 4;
  fireOnce(world, 0);
  step(world, {}, 12);
  check("slot frees on bounce-out", TankCubes.sim.volleysInFlight(world, 0) === 0, "bullets " + world.bullets.length);
}

{
  const world = world2();
  const a = world.tanks[0];
  a.specialMs = 5000;
  a.specialKind = "spread";
  fireOnce(world, 0);
  const spreadBullets = world.bullets.filter((b) => b.ownerId === 0).length;
  check("spread fires 3 cubes", spreadBullets === 3, "count " + spreadBullets);
  check("spread counts as 1 slot", TankCubes.sim.volleysInFlight(world, 0) === 1);
  fireOnce(world, 0);
  const third = fireOnce(world, 0);
  check("second spread fills cap", TankCubes.sim.volleysInFlight(world, 0) === 2);
  check("third spread blocked", third.blocked.indexOf(0) >= 0);
}

{
  const world = world2();
  fireOnce(world, 0);
  fireOnce(world, 0);
  world.tanks[0].stored = "mine";
  const trap = TankCubes.sim.usePower(world, world.tanks[0]);
  check("mines exempt from cap", !!trap && world.traps.length === 1 && TankCubes.sim.volleysInFlight(world, 0) === 2);
}

{
  const world = world2();
  const a = world.tanks[0];
  const b = world.tanks[1];
  b.x = a.x + 48;
  b.y = a.y;
  a.angle = 0;
  fireOnce(world, 0);
  step(world, {}, 0.3);
  check("hit starts stun", b.stunMs > 0, "stun " + b.stunMs);
  const x = b.x;
  const bullets = world.bullets.length;
  step(world, { 1: { moveX: 1, moveY: 0, fire: true } }, 0.5);
  check("stun blocks move", Math.abs(b.x - x) < 0.2, "dx " + (b.x - x));
  check("stun blocks fire", world.bullets.filter((bit) => bit.ownerId === 1).length === 0, "bullets " + world.bullets.length + " was " + bullets);
  step(world, {}, 0.6);
  check("stun ends after 1s", b.stunMs <= 0, "stun " + b.stunMs);
}

{
  const world = world2();
  const a = world.tanks[0];
  const b = world.tanks[1];
  b.powerShield = true;
  b.x = a.x + 48;
  b.y = a.y;
  a.angle = 0;
  fireOnce(world, 0);
  step(world, {}, 0.3);
  check("shield block causes no stun", !b.powerShield && !(b.stunMs > 0), "stun " + b.stunMs + " shield " + b.powerShield);
}

{
  const world = world2();
  const a = world.tanks[0];
  const b = world.tanks[1];
  a.specialMs = 5000;
  a.specialKind = "freeze";
  b.x = a.x + 48;
  b.y = a.y;
  a.angle = 0;
  fireOnce(world, 0);
  step(world, {}, 0.3);
  check("freeze waits during stun", b.stunMs > 0 && !(b.freezeMs > 0) && b.pendingFreezeMs > 0, "stun " + b.stunMs + " freeze " + b.freezeMs);
  step(world, {}, 1.05);
  check("freeze slow starts after stun", b.stunMs <= 0 && b.freezeMs > 0, "stun " + b.stunMs + " freeze " + b.freezeMs);
}

{
  const world = world2();
  const a = world.tanks[0];
  const b = world.tanks[1];
  b.x = a.x + 48;
  b.y = a.y;
  a.angle = 0;
  let booms = 0;
  for (let hit = 0; hit < 3; hit += 1) {
    b.stunMs = 0;
    b.shieldMs = 0;
    const ev = fireOnce(world, 0);
    const after = step(world, {}, 0.35);
    booms += (ev.explosions || []).length + (after.explosions || []).length;
    step(world, {}, 0.3);
  }
  check("explosion event once per knockout", booms === 1, "booms " + booms + " alive " + b.alive);
  const again = step(world, {}, 0.2);
  check("explosion not repeated", (again.explosions || []).length === 0);
}

{
  const world = TankCubes.sim.createMatch({
    minutes: 3,
    mapId: "space",
    seats: [
      { id: 0, name: "A", isPlayer: true, colorIndex: 0 },
      { id: 1, name: "B", colorIndex: 1 }
    ]
  });
  world.tanks[0].shieldMs = 0;
  world.tanks[1].shieldMs = 0;
  const a = world.tanks[0];
  world.tanks[1].x = a.x + 500;
  a.angle = 0;
  fireOnce(world, 0);
  a.x += 40;
  a.y += 40;
  let maxBounces = 0;
  for (let i = 0; i < 85; i += 1) {
    TankCubes.sim.step(world, {}, 1 / 30);
    const bullet = world.bullets.find((b) => b.ownerId === 0);
    if (bullet) {
      maxBounces = Math.max(maxBounces, bullet.bounces);
    }
  }
  check("bullet still alive before 3s", world.bullets.some((b) => b.ownerId === 0), "bullets " + world.bullets.length);
  check("bullet can bounce past 4 times", maxBounces > 4, "max " + maxBounces);
  step(world, {}, 0.3);
  check("bullet expires after 3s", world.bullets.filter((b) => b.ownerId === 0).length === 0, "bullets " + world.bullets.length);
}

{
  const world = world2();
  check("no ammo pickups", world.pickups.length === 0);
  fireOnce(world, 0);
  fireOnce(world, 0);
  check("unlimited ammo still caps 2 in flight", TankCubes.sim.volleysInFlight(world, 0) === 2);
  const third = fireOnce(world, 0);
  check("third shot still blocked", third.blocked.indexOf(0) >= 0);
}

{
  const world = world2();
  const a = world.tanks[0];
  const b = world.tanks[1];
  b.x = a.x + 48;
  b.y = a.y;
  a.angle = 0;
  fireOnce(world, 0);
  step(world, {}, 0.3);
  check("hit ends cube early", world.bullets.length === 0, "bullets " + world.bullets.length);
}

if (fail.length) {
  console.error("SIM RULES FAIL", fail);
  process.exit(1);
}
console.log("sim rules checks passed");
