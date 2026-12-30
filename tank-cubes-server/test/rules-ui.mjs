import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const PAGE = "http://127.0.0.1:8080/tank-cubes/?test=1&server=http://127.0.0.1:8787";
const SHOTS = "/opt/cursor/artifacts";
mkdirSync(SHOTS, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function open(browser, w, h) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 500 });
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(PAGE, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForFunction(() => window.TankCubesTest && window.TankCubes, { timeout: 20000 });
  return { page, errors, context };
}

const fail = [];
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});

for (const view of [
  { name: "desktop", w: 1280, h: 800 },
  { name: "phone", w: 412, h: 915 }
]) {
  const { page, errors } = await open(browser, view.w, view.h);
  await page.evaluate(() => {
    window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] });
    window.TankCubesTest.freezeBots(true);
    window.TankCubesTest.simulate(2.2);
  });
  await sleep(200);
  const howto = await page.evaluate(() => document.getElementById("how-to").textContent);
  if (!/2 cubes in flight/.test(howto)) fail.push(view.name + " how to play missing cube limit");

  await page.evaluate(() => {
    window.TankCubesTest.fireTank(0);
  });
  await page.evaluate(() => window.TankCubesTest.simulate(0.3));
  await page.evaluate(() => window.TankCubesTest.fireTank(0));
  await sleep(80);
  const pips = await page.evaluate(() => ({
    html: document.getElementById("cube-pips") && document.getElementById("cube-pips").outerHTML,
    spent: document.querySelectorAll("#cube-pips .cube-pip.spent").length,
    volleys: window.TankCubesTest.state().tanks[0].volleys
  }));
  if (!pips.html || pips.spent < 1) fail.push(view.name + " cube pips missing: " + JSON.stringify(pips));
  if (view.name === "desktop") {
    await page.screenshot({ path: SHOTS + "/tank-cubes-pips.png" });
  }

  await page.evaluate(() => {
    const state = window.TankCubesTest.state();
    const me = state.tanks[0];
    const other = state.tanks[1];
    window.TankCubesTest.placeTank(1, me.x + 48, me.y);
    window.TankCubesTest.faceTank(0);
    window.TankCubesTest.fireTank(0);
    for (let i = 0; i < 20; i += 1) {
      window.TankCubesTest.simulate(0.05);
      if (window.TankCubesTest.state().tanks[1].hitsTaken > 0) break;
    }
    void other;
  });
  await sleep(20);
  const flash = await page.evaluate(() => {
    const tank = window.TankCubesTest.state().tanks[1];
    return { stun: tank.stunMs, flash: tank.flashMs, hits: tank.hitsTaken };
  });
  if (!(flash.hits > 0) || !(flash.stun > 0 || flash.flash > 0)) {
    fail.push(view.name + " hit flash/stun missing: " + JSON.stringify(flash));
  }
  if (view.name === "desktop") {
    await page.screenshot({ path: SHOTS + "/tank-cubes-hit.png" });
  }

  await page.evaluate(() => {
    const me = window.TankCubesTest.state().tanks[0];
    window.TankCubesTest.placeTank(1, me.x + 48, me.y);
    for (let hit = 0; hit < 3; hit += 1) {
      const victim = window.TankCubesTest.state().tanks[1];
      victim; 
      window.TankCubesTest.simulate(1.05);
      window.TankCubesTest.placeTank(1, window.TankCubesTest.state().tanks[0].x + 48, window.TankCubesTest.state().tanks[0].y);
      window.TankCubesTest.faceTank(0);
      window.TankCubesTest.fireTank(0);
      for (let i = 0; i < 20; i += 1) {
        window.TankCubesTest.simulate(0.05);
        const now = window.TankCubesTest.state().tanks[1];
        if (!now.alive || now.hitsTaken > hit) break;
      }
    }
  });
  await sleep(40);
  const boom = await page.evaluate(() => {
    const tank = window.TankCubesTest.state().tanks[1];
    return { alive: tank.alive, kos: tank.timesKnockedOut };
  });
  if (boom.alive) fail.push(view.name + " knockout did not drop tank");
  if (view.name === "desktop") {
    await page.screenshot({ path: SHOTS + "/tank-cubes-boom.png" });
  }

  await page.evaluate(() => {
    window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] });
    window.TankCubesTest.setTimer(1);
    window.TankCubesTest.simulate(0.2);
  });
  await sleep(200);
  const tie = await page.evaluate(() => ({
    banner: document.getElementById("winner-banner").textContent,
    end: !document.getElementById("end-screen").hidden
  }));
  if (!tie.end || tie.banner !== "It's a tie!") fail.push(view.name + " tie screen: " + JSON.stringify(tie));
  if (view.name === "desktop") {
    await sleep(250);
    await page.screenshot({ path: SHOTS + "/tank-cubes-tie.png" });
  }

  if (errors.length) fail.push(view.name + " console: " + errors.join(" | "));
  await page.close();
}

{
  const host = await open(browser, 1280, 800);
  const guest = await open(browser, 1280, 800);
  await host.page.evaluate(() => window.TankCubesTest.hostOnline("Hosty"));
  await host.page.waitForFunction(() => window.TankCubesTest.online().session.code, { timeout: 10000 });
  const session = await host.page.evaluate(() => window.TankCubesTest.online().session);
  await guest.page.evaluate((code) => window.TankCubesTest.joinOnline("Guest", code), session.code);
  await host.page.waitForFunction(() => {
    const lobby = window.TankCubesTest.online().lobby;
    return lobby && lobby.seats.filter((s) => !s.isBot).length >= 2;
  }, { timeout: 10000 });
  await host.page.evaluate(() => {
    window.TankCubesTest.setLobbyMinutes(1);
    window.TankCubesTest.setLobbyBots(0);
  });
  await sleep(250);
  await host.page.evaluate(() => window.TankCubesTest.startOnline());
  await host.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 10000 });
  await guest.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 10000 });
  await host.page.evaluate(() => window.TankCubesTest.sendMove(0, 0, true));
  await sleep(400);
  const online = await host.page.evaluate(() => ({
    pips: !!document.getElementById("cube-pips"),
    playing: window.TankCubesTest.state().playing
  }));
  if (!online.playing || !online.pips) fail.push("two-client match missing pips");
  if (host.errors.length || guest.errors.length) {
    fail.push("two-client console: " + host.errors.concat(guest.errors).join(" | "));
  }
  await host.page.close();
  await guest.page.close();
}

await browser.close();
if (fail.length) {
  console.error("RULES UI FAIL", fail);
  process.exit(1);
}
console.log("rules ui checks passed");
