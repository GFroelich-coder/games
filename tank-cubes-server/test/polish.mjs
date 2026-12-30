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
  await page.setViewport({ width: w, height: h });
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(PAGE, { waitUntil: "domcontentloaded", timeout: 45000 });
  const start = Date.now();
  while (Date.now() - start < 30000) {
    if (await page.evaluate(() => !!(window.TankCubesTest && window.TankCubes))) break;
    await sleep(200);
  }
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
  const menu = await page.evaluate(() => ({
    practice: !!document.getElementById("practice-menu"),
    sfx: document.getElementById("menu-sfx") && document.getElementById("menu-sfx").textContent,
    music: document.getElementById("menu-music") && document.getElementById("menu-music").textContent,
    bg: !!document.getElementById("menu-bg")
  }));
  if (!menu.practice || !menu.sfx || !menu.music || !menu.bg) {
    fail.push(view.name + " menu missing polish controls");
  }

  await page.evaluate(() => {
    window.TankCubes.audio.setSfxMuted(true);
    window.TankCubes.audio.setMusicMuted(true);
  });
  const stored = await page.evaluate(() => window.localStorage.getItem("tankCubesAudio.v1"));
  if (!stored || stored.indexOf("true") < 0) {
    fail.push(view.name + " audio prefs not stored");
  }

  await page.evaluate(() => window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] }));
  await sleep(250);
  const hud = await page.evaluate(() => {
    const bar = document.getElementById("hud-timer");
    const game = document.getElementById("game").getBoundingClientRect();
    const hudBox = document.getElementById("hud").getBoundingClientRect();
    const mini = document.getElementById("minimap-wrap").getBoundingClientRect();
    const style = getComputedStyle(bar);
    return {
      font: parseFloat(style.fontSize),
      gameTop: game.top,
      hudBottom: hudBox.bottom,
      miniTop: mini.top,
      miniVisible: !document.getElementById("minimap-wrap").classList.contains("collapsed") || viewPhone(),
      pause: !!document.getElementById("pause-btn"),
      status: !!document.getElementById("hud-status")
    };
    function viewPhone() {
      return window.innerWidth < 900;
    }
  });
  if (hud.font < 16) fail.push(view.name + " HUD text smaller than 16px");
  const landscape = await page.evaluate(() => window.innerWidth > window.innerHeight && window.innerHeight < 520);
  if (!landscape && hud.gameTop + 1 < hud.hudBottom) fail.push(view.name + " HUD overlaps play area");
  const overlap = await page.evaluate(() => {
    function box(id) {
      const el = document.getElementById(id);
      if (!el || el.hidden) return null;
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
    }
    function hits(a, b) {
      return a && b && a.w > 0 && b.w > 0 && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    }
    const mini = box("minimap-wrap");
    return {
      pause: hits(mini, box("pause-btn")),
      music: hits(mini, box("music-toggle")),
      sfx: hits(mini, box("sfx-toggle")),
      kos: document.getElementById("hud-kos").textContent,
      kosSize: parseFloat(getComputedStyle(document.getElementById("hud-kos")).fontSize)
    };
  });
  if (view.name === "desktop" && (overlap.pause || overlap.music || overlap.sfx)) {
    fail.push(view.name + " minimap covers a HUD control");
  }
  if (overlap.kosSize < 16) fail.push(view.name + " scoreboard smaller than 16px");
  if (!/\d/.test(overlap.kos) || overlap.kos.indexOf("Knockouts:") === 0) {
    fail.push(view.name + " scoreboard should pair names with scores: " + overlap.kos);
  }

  await page.evaluate(() => {
    window.TankCubesTest.setAmmo(0, 0);
    window.TankCubesTest.forcePrize(0, "speed");
    window.TankCubesTest.forcePrize(0, "mine");
  });
  await sleep(100);
  const status = await page.evaluate(() => ({
    hint: !document.getElementById("ammo-hint").hidden,
    html: document.getElementById("hud-status").textContent,
    power: document.getElementById("power-btn").textContent
  }));
  if (!status.hint) fail.push(view.name + " ammo hint missing");
  if (status.html.indexOf("Speed") < 0 || status.power !== "Mine") {
    fail.push(view.name + " power status missing: " + status.html + " / " + status.power);
  }

  await page.evaluate(() => window.TankCubesTest.pause(true));
  const paused = await page.evaluate(() => window.TankCubesTest.polish().paused);
  if (!paused) fail.push(view.name + " pause failed");
  await page.evaluate(() => window.TankCubesTest.pause(false));

  await page.evaluate(() => window.TankCubesTest.forceHit(0, 1));
  await sleep(50);
  // forceHit may not emit feed; fire a knockout through polish by forcing 3 hits
  await page.evaluate(() => {
    window.TankCubesTest.forceHit(0, 1);
    window.TankCubesTest.forceHit(0, 1);
  });

  await page.evaluate(() => {
    const state = window.TankCubesTest.state();
    window.TankCubes.polish.noteKnockout(
      { tanks: state.tanks },
      state.tanks[0].id,
      state.tanks[1] ? state.tanks[1].id : state.tanks[0].id
    );
  });
  const feed = await page.evaluate(() => document.getElementById("ko-feed").textContent);
  if (!/knocked out/.test(feed) || /killed/i.test(feed)) {
    fail.push(view.name + " knockout feed missing: " + feed);
  }

  await page.evaluate(() => window.TankCubesTest.startPractice());
  const practice = await page.evaluate(() => window.TankCubesTest.polish().practice);
  if (!practice.on) fail.push(view.name + " practice did not start");

  if (errors.length) fail.push(view.name + " console: " + errors.join(" | "));
  await page.screenshot({ path: SHOTS + "/tank-cubes-" + view.name + ".png" });
  await page.close();
}

await browser.close();
if (fail.length) {
  console.error("POLISH FAIL", fail);
  process.exit(1);
}
console.log("polish checks passed");
