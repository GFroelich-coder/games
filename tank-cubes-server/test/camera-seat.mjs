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
  return { context, page, errors };
}

function cameraCheck() {
  const session = window.TankCubesTest.online().session;
  const worldTanks = window.TankCubesTest.state().tanks;
  const me = worldTanks.find((t) => t.id === session.seat);
  const other = worldTanks.find((t) => t.id !== session.seat);
  const scene = window.TankCubes.game.scene.keys.Play;
  const cam = scene.cameras.main;
  const follow = cam._follow;
  const local = window.TankCubes.online.localTank();
  const midX = cam.worldView.x + cam.worldView.width / 2;
  const midY = cam.worldView.y + cam.worldView.height / 2;
  const distMe = me ? Math.hypot(me.x - midX, me.y - midY) : 9999;
  const distOther = other ? Math.hypot(other.x - midX, other.y - midY) : 0;
  const chip = document.querySelector("#hud-kos .ko-chip");
  return {
    seat: session.seat,
    followIsLocal: !!(follow && local && local.sprite && follow === local.sprite),
    localId: local && local.id,
    distMe,
    distOther,
    closerToSelf: distMe + 8 < distOther,
    mineChip: !!(chip && chip.classList.contains("mine")),
    hudAmmo: document.getElementById("hud-ammo").getAttribute("aria-label"),
    ammo: me && me.ammo
  };
}

const fail = [];
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});

const host = await open(browser, 1280, 800);
const guest = await open(browser, 412, 915);
await host.page.evaluate(() => window.TankCubesTest.hostOnline("Hosty"));
await host.page.waitForFunction(() => window.TankCubesTest.online().session.code, { timeout: 15000 });
const code = await host.page.evaluate(() => window.TankCubesTest.online().session.code);
await guest.page.evaluate((c) => window.TankCubesTest.joinOnline("Guest", c), code);
await host.page.waitForFunction(() => {
  const lobby = window.TankCubesTest.online().lobby;
  return lobby && lobby.seats.filter((s) => !s.isBot).length >= 2;
}, { timeout: 15000 });
await host.page.evaluate(() => {
  window.TankCubesTest.setLobbyMinutes(1);
  window.TankCubesTest.setLobbyBots(2);
});
await sleep(300);
await host.page.evaluate(() => window.TankCubesTest.startOnline());
await host.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 15000 });
await guest.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 15000 });
await sleep(500);

await guest.page.evaluate(() => window.dispatchEvent(new Event("resize")));
await sleep(200);

const hostCam = await host.page.evaluate(cameraCheck);
const guestCam = await guest.page.evaluate(cameraCheck);
if (!hostCam.followIsLocal || hostCam.localId !== hostCam.seat || !hostCam.closerToSelf || !hostCam.mineChip) {
  fail.push("host camera/HUD not local: " + JSON.stringify(hostCam));
}
if (!guestCam.followIsLocal || guestCam.localId !== guestCam.seat || !guestCam.closerToSelf || !guestCam.mineChip) {
  fail.push("guest camera/HUD not local: " + JSON.stringify(guestCam));
}
if (guestCam.seat === 0) fail.push("guest seat should not be host seat 0");

const chips = await guest.page.evaluate(() => {
  const row = document.getElementById("hud-kos").getBoundingClientRect();
  const menu = document.getElementById("hud-menu-btn").getBoundingClientRect();
  return { right: row.right, menuLeft: menu.left, text: document.getElementById("hud-kos").textContent };
});
if (chips.right > chips.menuLeft + 1) {
  fail.push("score chips overlap menu buttons: " + JSON.stringify(chips));
}

await guest.page.screenshot({ path: SHOTS + "/tank-cubes-guest-phone.png" });
if (host.errors.length || guest.errors.length) {
  fail.push("console: " + host.errors.concat(guest.errors).join(" | "));
}
await browser.close();
if (fail.length) {
  console.error("CAMERA SEAT FAIL", fail);
  process.exit(1);
}
console.log("camera seat checks passed", { hostCam, guestCam, chips });
