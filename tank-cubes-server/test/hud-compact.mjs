import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const PAGE = "http://127.0.0.1:8080/tank-cubes/?test=1";
const SHOTS = "/opt/cursor/artifacts";
mkdirSync(SHOTS, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function overlaps(a, b) {
  return a && b && a.width > 0 && b.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

async function open(browser, w, h) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: w, height: h, isMobile: w < 1000 && h < 1000, hasTouch: w < 1000 });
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

const views = [
  { name: "portrait", w: 412, h: 915, shot: "tank-cubes-hud-portrait.png", phone: true },
  { name: "landscape", w: 915, h: 412, shot: "tank-cubes-hud-landscape.png", phone: true },
  { name: "desktop", w: 1280, h: 800, shot: "tank-cubes-hud-desktop.png", phone: false }
];

for (const view of views) {
  const { page, errors } = await open(browser, view.w, view.h);
  await page.evaluate(() => {
    window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] });
    window.TankCubesTest.freezeBots(true);
    if (window.innerWidth < 1000) window.TankCubesTest.showTouch(true);
  });
  await sleep(300);

  const hud = await page.evaluate(() => {
    const bar = document.querySelector(".hud-top").getBoundingClientRect();
    const text = document.getElementById("hud").innerText;
    const scene = window.TankCubes.game.scene.keys.Play;
    const cam = scene.cameras.main;
    const canvas = document.querySelector("#game canvas").getBoundingClientRect();
    const player = window.TankCubesTest.state().tanks.find((t) => t.isPlayer);
    const sx = canvas.left + (player.x - cam.worldView.x) * cam.zoom;
    const sy = canvas.top + (player.y - cam.worldView.y) * cam.zoom;
    const r = 16;
    function rect(id) {
      const el = document.getElementById(id);
      if (!el || el.hidden) return null;
      const b = el.getBoundingClientRect();
      return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
    }
    const tankBox = { left: sx - r, top: sy - r, right: sx + r, bottom: sy + r, width: r * 2, height: r * 2 };
    return {
      barH: bar.height,
      text,
      hearts: document.getElementById("hud-hits").textContent,
      pips: document.querySelectorAll("#cube-pips .cube-pip").length,
      ammoGone: !document.getElementById("hud-ammo"),
      chips: document.querySelectorAll("#hud-kos .ko-chip").length,
      mineFirst: document.querySelector("#hud-kos .ko-chip") && document.querySelector("#hud-kos .ko-chip").classList.contains("mine"),
      tankBox,
      bar: { left: bar.left, top: bar.top, right: bar.right, bottom: bar.bottom, width: bar.width, height: bar.height },
      fire: rect("fire-btn"),
      power: rect("power-btn"),
      menuBtn: rect("hud-menu-btn"),
      mapBtn: rect("minimap-toggle"),
      mini: rect("minimap-wrap")
    };
  });

  if (view.phone && hud.barH > 56) fail.push(view.name + " HUD taller than 56px: " + hud.barH);
  if (/Hits left/.test(hud.text) || /\(bot\)/.test(hud.text)) {
    fail.push(view.name + " HUD still has old wording: " + hud.text);
  }
  if (!/[♥♡]/.test(hud.hearts)) fail.push(view.name + " hearts missing");
  if (hud.pips !== 2) fail.push(view.name + " cube pips missing");
  if (!hud.ammoGone) fail.push(view.name + " ammo count still shown");
  if (hud.chips < 2 || !hud.mineFirst) fail.push(view.name + " score chips not sorted");
  if (overlaps(hud.tankBox, hud.bar)) fail.push(view.name + " tank covered by HUD");
  if (view.phone && (overlaps(hud.tankBox, hud.fire) || overlaps(hud.tankBox, hud.power))) {
    fail.push(view.name + " tank covered by controls");
  }
  if (view.name === "desktop" && hud.mini && hud.menuBtn && overlaps(hud.mini, hud.menuBtn)) {
    fail.push("desktop minimap covers menu button");
  }

  await page.click("#hud-menu-btn");
  const opened = await page.evaluate(() => !document.getElementById("hud-menu").hidden);
  if (!opened) fail.push(view.name + " menu did not open");

  const soundBefore = await page.evaluate(() => window.TankCubes.audio.sfxMuted());
  await page.click("#sfx-toggle");
  const soundAfter = await page.evaluate(() => window.TankCubes.audio.sfxMuted());
  if (soundBefore === soundAfter) fail.push(view.name + " menu did not toggle sound");

  const musicBefore = await page.evaluate(() => window.TankCubes.audio.musicMuted());
  await page.click("#music-toggle");
  const musicAfter = await page.evaluate(() => window.TankCubes.audio.musicMuted());
  if (musicBefore === musicAfter) fail.push(view.name + " menu did not toggle music");

  await page.click("#pause-btn");
  const paused = await page.evaluate(() => window.TankCubesTest.polish().paused);
  if (!paused) fail.push(view.name + " menu did not pause");
  await page.evaluate(() => window.TankCubesTest.pause(false));

  await page.evaluate(() => {
    document.getElementById("hud-menu").hidden = true;
  });
  await page.screenshot({ path: SHOTS + "/" + view.shot });
  if (errors.length) fail.push(view.name + " console: " + errors.join(" | "));
  await page.close();
}

await browser.close();
if (fail.length) {
  console.error("HUD COMPACT FAIL", fail);
  process.exit(1);
}
console.log("hud compact checks passed");
