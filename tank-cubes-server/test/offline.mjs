import puppeteer from "puppeteer-core";

const url = "http://127.0.0.1:8080/tank-cubes/?test=1";
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));
page.on("console", (msg) => {
  if (msg.type() === "error") {
    errors.push(msg.text());
  }
});
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForFunction(() => window.TankCubesTest && window.TankCubes, { timeout: 15000 });
const started = await page.evaluate(() => window.TankCubesTest.start({ bots: 3, minutes: 3, levels: ["easy", "easy", "easy"] }));
const after = await page.evaluate(() => window.TankCubesTest.simulate(1));
const vis = await page.evaluate(() => window.TankCubesTest.visibility());
const bounce = await page.evaluate(() => {
  window.TankCubesTest.freezeBots(true);
  window.TankCubesTest.clearBullets();
  const face = window.TankCubesTest.wallFace("vertical");
  if (!face) {
    return { skipped: true };
  }
  window.TankCubesTest.fireProbe(face.x - 20 * face.dir, face.y, face.dir, 0, "regular");
  return window.TankCubesTest.simulateBullets(0.4);
});
await browser.close();

const fail = [];
if (!started || !started.playing || started.tanks.length !== 4) {
  fail.push("solo start should spawn player + 3 bots");
}
if (!after || after.timer >= 180000) {
  fail.push("simulate should advance the timer");
}
if (!vis || vis.tanks.length !== 4) {
  fail.push("visibility snapshot missing tanks");
}
if (errors.length) {
  fail.push("console errors: " + errors.join(" | "));
}
if (fail.length) {
  console.error("OFFLINE FAIL", fail);
  process.exit(1);
}
console.log("offline solo checks passed", {
  tanks: started.tanks.length,
  timer: after.timer,
  bounceBullets: bounce && bounce.bullets ? bounce.bullets.length : bounce
});
