import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const PAGE = "http://127.0.0.1:8080/tank-cubes/?test=1";
const SHOTS = "/opt/cursor/artifacts";
mkdirSync(SHOTS, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const fail = [];
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
await page.goto(PAGE, { waitUntil: "domcontentloaded", timeout: 45000 });
await page.waitForFunction(() => window.TankCubesTest && window.TankCubes, { timeout: 20000 });
await page.evaluate(() => {
  window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] });
  window.TankCubesTest.freezeBots(true);
  window.TankCubesTest.showTouch(true);
});
await sleep(200);
const state = await page.evaluate(() => {
  const snap = window.TankCubesTest.state();
  return {
    pickups: snap.pickups.length,
    mysteries: (snap.mysteries || []).length,
    pips: document.querySelectorAll("#cube-pips .cube-pip").length,
    ammoHud: !!document.getElementById("hud-ammo"),
    hint: !!document.getElementById("ammo-hint"),
    pop: window.TankCubesTest.pickupPop()
  };
});
if (state.pickups !== 0) fail.push("ammo pickups still spawn: " + state.pickups);
if (state.mysteries < 1) fail.push("? cubes missing");
if (state.pips !== 2) fail.push("cube pips missing");
if (state.ammoHud) fail.push("ammo count still in HUD");
if (state.hint) fail.push("out-of-ammo hint still present");
if (state.pop && state.pop.visible) fail.push("ammo popup still visible: " + JSON.stringify(state.pop));

await page.screenshot({ path: SHOTS + "/tank-cubes-pickups-phone.png" });
if (errors.length) fail.push("console: " + errors.join(" | "));
await browser.close();
if (fail.length) {
  console.error("AMMO ICONS FAIL", fail);
  process.exit(1);
}
console.log("ammo icon checks passed");
