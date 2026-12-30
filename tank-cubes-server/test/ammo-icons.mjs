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
  window.TankCubesTest.setAmmo(0, 20);
  window.TankCubesTest.placePickupsNearPlayer();
});
await sleep(200);
await page.evaluate(() => {
  window.TankCubesTest.grabPickup(0);
  window.TankCubesTest.simulate(0.1);
});
await sleep(80);
const pop = await page.evaluate(() => window.TankCubesTest.pickupPop());
if (!pop.visible || pop.text !== "Ammo full!") {
  fail.push("ammo full popup missing: " + JSON.stringify(pop));
}
const left = await page.evaluate(() => window.TankCubesTest.state().pickups[0].active);
if (!left) fail.push("full-ammo pickup disappeared");

await page.evaluate(() => {
  window.TankCubesTest.placePickupsNearPlayer();
});
await sleep(150);
await page.screenshot({ path: SHOTS + "/tank-cubes-pickups-phone.png" });
if (errors.length) fail.push("console: " + errors.join(" | "));
await browser.close();
if (fail.length) {
  console.error("AMMO ICONS FAIL", fail);
  process.exit(1);
}
console.log("ammo icon checks passed");
