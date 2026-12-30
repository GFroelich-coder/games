import puppeteer from "puppeteer-core";

const PAGE = "http://127.0.0.1:8080/tank-cubes/?test=1&server=http://127.0.0.1:8787";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function openClient(browser) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(msg.text());
    }
  });
  await page.goto(PAGE, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForFunction(() => window.TankCubesTest && window.TankCubes, { timeout: 15000 });
  return { context, page, errors };
}

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});

const host = await openClient(browser);
const guest = await openClient(browser);

await host.page.evaluate(() => {
  document.getElementById("menu-host").click();
});
await host.page.evaluate(() => window.TankCubesTest.hostOnline("Hosty"));
await host.page.waitForFunction(() => {
  const online = window.TankCubesTest.online();
  return online && online.session && online.session.code;
}, { timeout: 10000 });
const hostSession = await host.page.evaluate(() => window.TankCubesTest.online().session);

await guest.page.evaluate((code) => window.TankCubesTest.joinOnline("Guest", code), hostSession.code);
await guest.page.waitForFunction(() => {
  const online = window.TankCubesTest.online();
  return online && online.lobby && online.lobby.seats && online.lobby.seats.length >= 2;
}, { timeout: 10000 });
await host.page.waitForFunction(() => {
  const online = window.TankCubesTest.online();
  return online && online.lobby && online.lobby.seats && online.lobby.seats.filter((s) => !s.isBot).length >= 2;
}, { timeout: 10000 });

const hostLobby = await host.page.evaluate(() => window.TankCubesTest.online().lobby);
const guestLobby = await guest.page.evaluate(() => window.TankCubesTest.online().lobby);
const colors = hostLobby.seats.filter((s) => !s.isBot).map((s) => s.colorIndex);

await host.page.evaluate(() => {
  window.TankCubesTest.setLobbyMinutes(1);
  window.TankCubesTest.setLobbyBots(2);
});
await sleep(300);
await host.page.evaluate(() => window.TankCubesTest.startOnline());

await host.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 10000 });
await guest.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 10000 });

const beforeHost = await host.page.evaluate(() => window.TankCubesTest.state());
const beforeGuest = await guest.page.evaluate(() => window.TankCubesTest.state());

await host.page.evaluate(() => window.TankCubesTest.sendMove(1, 0, false));
await guest.page.evaluate(() => window.TankCubesTest.sendMove(-1, 0, false));
await sleep(800);

const movedHost = await host.page.evaluate(() => window.TankCubesTest.state());
const movedGuest = await guest.page.evaluate(() => window.TankCubesTest.state());

const shot = await host.page.evaluate(() => {
  const state = window.TankCubesTest.state();
  const me = state.tanks.find((t) => t.isPlayer) || state.tanks[0];
  const other = state.tanks.find((t) => t.id !== me.id && !t.isBot);
  return { me, other, hits: other ? other.hitsLeft : null };
});

await host.page.evaluate((pair) => {
  window.TankCubesTest.debugPlace(pair.me.id, pair.me.x, pair.me.y);
  window.TankCubesTest.debugPlace(pair.other.id, pair.me.x + 70, pair.me.y);
  window.TankCubesTest.debugAim(pair.me.id, 0);
}, shot);
await sleep(250);
for (let i = 0; i < 10; i += 1) {
  await host.page.evaluate(() => window.TankCubesTest.sendMove(0, 0, true));
  await sleep(150);
}
await sleep(500);
const afterShotHost = await host.page.evaluate(() => window.TankCubesTest.state());
const afterShotGuest = await guest.page.evaluate(() => window.TankCubesTest.state());

await host.page.evaluate(() => window.TankCubesTest.debugTimer(700));
await sleep(1800);

const endHost = await host.page.evaluate(() => ({
  state: window.TankCubesTest.state(),
  stats: window.TankCubesTest.online().stats,
  winner: document.getElementById("winner-banner").textContent,
  endHidden: document.getElementById("end-screen").hidden
}));
const endGuest = await guest.page.evaluate(() => ({
  state: window.TankCubesTest.state(),
  stats: window.TankCubesTest.online().stats,
  winner: document.getElementById("winner-banner").textContent,
  endHidden: document.getElementById("end-screen").hidden
}));

await browser.close();

const fail = [];
if (colors.length !== 2 || colors[0] === colors[1]) {
  fail.push("lobby humans need distinct colors: " + JSON.stringify(colors));
}
if (!guestLobby.seats.some((s) => s.name === "Guest" || s.name.indexOf("Tank") >= 0)) {
  fail.push("guest missing from lobby");
}
const hostMoved = Math.abs((movedHost.tanks.find((t) => t.isPlayer) || movedHost.tanks[0]).x - (beforeHost.tanks.find((t) => t.isPlayer) || beforeHost.tanks[0]).x) > 4;
const guestSeesHost = movedGuest.tanks.find((t) => t.id === (beforeHost.tanks.find((t) => t.isPlayer) || beforeHost.tanks[0]).id);
const guestSeesHostMoved = guestSeesHost && Math.abs(guestSeesHost.x - (beforeGuest.tanks.find((t) => t.id === guestSeesHost.id) || guestSeesHost).x) > 4;
if (!hostMoved) {
  fail.push("host tank did not move from input");
}
if (!guestSeesHostMoved) {
  fail.push("guest did not see host tank move");
}

const guestAfter = afterShotGuest.tanks.find((t) => t.isPlayer) || afterShotGuest.tanks.find((t) => !t.isBot && t.id !== (afterShotHost.tanks.find((x) => x.isPlayer) || {}).id);
const hostAfter = afterShotHost.tanks.find((t) => t.isPlayer);
const guestOnHost = afterShotHost.tanks.find((t) => guestAfter && t.id === guestAfter.id);
const hitLanded =
  (guestAfter && shot.hits !== null && guestAfter.hitsLeft < shot.hits) ||
  (guestOnHost && shot.hits !== null && guestOnHost.hitsLeft < shot.hits) ||
  afterShotHost.tanks.some((t) => t.hitsLeft < 3) ||
  afterShotGuest.tanks.some((t) => t.hitsLeft < 3);
if (!hitLanded) {
  fail.push("no hit registered after host fire; host=" + JSON.stringify(afterShotHost.hits) + " guest=" + JSON.stringify(afterShotGuest.hits));
}

if (endHost.endHidden || endGuest.endHidden) {
  fail.push("end screen missing");
}
if (/You wins!/.test(endHost.winner) || /You wins!/.test(endGuest.winner)) {
  fail.push("winner text used You wins!");
}
if (!endHost.winner || !endGuest.winner) {
  fail.push("end screens missing winner text");
}
if (host.errors.length || guest.errors.length) {
  fail.push("console errors host=" + host.errors.join("|") + " guest=" + guest.errors.join("|"));
}

const report = {
  code: hostSession.code,
  colors,
  hostStats: endHost.stats,
  guestStats: endGuest.stats,
  winner: endHost.winner,
  hitLanded,
  hostMoved,
  guestSeesHostMoved
};

if (fail.length) {
  console.error("ONLINE FAIL", fail, report);
  process.exit(1);
}
console.log("online checks passed", JSON.stringify(report, null, 2));
