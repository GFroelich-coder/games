import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const PAGE = "http://127.0.0.1:8080/tank-cubes/?server=http://127.0.0.1:8787";
const TEST_PAGE = PAGE + "&test=1";
const SHOTS = "/opt/cursor/artifacts";
mkdirSync(SHOTS, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function overlaps(a, b) {
  return a && b && a.width > 0 && b.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

async function open(browser, url, w, h) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 500 });
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  const start = Date.now();
  while (Date.now() - start < 30000) {
    const ready = await page.evaluate(() => !!(window.TankCubes && document.getElementById("menu")));
    if (ready) break;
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
  const first = await open(browser, PAGE, view.w, view.h);
  const prompt = await first.page.evaluate(() => ({
    practiceHidden: document.getElementById("practice").hidden,
    start: document.getElementById("practice-start") && !document.getElementById("practice-start").hidden,
    startText: (document.getElementById("practice-start") || {}).textContent || "",
    skip: (document.getElementById("practice-skip") || {}).textContent || "",
    menuHidden: document.getElementById("menu").hidden
  }));
  if (prompt.practiceHidden || !prompt.start || prompt.startText !== "Start practice" || prompt.skip !== "Skip practice") {
    fail.push(view.name + " first-visit prompt missing Start practice: " + JSON.stringify(prompt));
  }

  await first.page.click("#practice-skip");
  await sleep(150);
  const skipped = await first.page.evaluate(() => ({
    practiceHidden: document.getElementById("practice").hidden,
    menuHidden: document.getElementById("menu").hidden,
    hudHidden: document.getElementById("hud").hidden,
    playing: !!(window.TankCubesTest && window.TankCubesTest.state && window.TankCubesTest.state().playing)
  }));
  if (!skipped.practiceHidden || skipped.menuHidden || !skipped.hudHidden) {
    fail.push(view.name + " skip practice did not return to menu: " + JSON.stringify(skipped));
  }
  if (first.errors.length) fail.push(view.name + " first-visit console: " + first.errors.join(" | "));
  await first.page.close();

  const join = await open(browser, PAGE + "#join=ABC234", view.w, view.h);
  const joinState = await join.page.evaluate(() => {
    const joinPanel = document.getElementById("join-panel");
    const menu = document.getElementById("menu");
    const practice = document.getElementById("practice");
    const joinBox = joinPanel.getBoundingClientRect();
    const menuBox = menu.getBoundingClientRect();
    const style = getComputedStyle(joinPanel);
    return {
      joinHidden: joinPanel.hidden,
      practiceHidden: practice.hidden,
      menuHidden: menu.hidden,
      bg: style.backgroundColor,
      covers: joinBox.width >= window.innerWidth - 1 && joinBox.height >= window.innerHeight - 1,
      menuShows: !menu.hidden && menuBox.width > 0
    };
  });
  if (!joinState.joinHidden && joinState.practiceHidden && joinState.menuHidden && joinState.covers) {
    // ok
  } else {
    fail.push(view.name + " join link overlay failed: " + JSON.stringify(joinState));
  }
  if (join.errors.length) fail.push(view.name + " join console: " + join.errors.join(" | "));
  await join.page.close();

  const game = await open(browser, TEST_PAGE, view.w, view.h);
  await game.page.waitForFunction(() => window.TankCubesTest, { timeout: 15000 });
  await game.page.evaluate(() => window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] }));
  await sleep(250);

  const hud = await game.page.evaluate(() => {
    function rect(id) {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect() : null;
    }
    const kos = document.getElementById("hud-kos");
    return {
      kos: kos.textContent,
      kosSize: parseFloat(getComputedStyle(kos).fontSize),
      mapBtn: rect("minimap-toggle"),
      mapBtnDisplay: getComputedStyle(document.getElementById("minimap-toggle")).display,
      mini: rect("minimap-wrap"),
      pause: rect("pause-btn"),
      music: rect("music-toggle"),
      sfx: rect("sfx-toggle"),
      feed: rect("ko-feed"),
      hud: rect("hud"),
      game: rect("game"),
      pauseQuit: !!document.getElementById("pause-quit")
    };
  });
  if (hud.kosSize < 16 || !/\d/.test(hud.kos)) {
    fail.push(view.name + " HUD scoreboard failed: " + hud.kos);
  }
  if (view.name === "phone" && (hud.mapBtnDisplay === "none" || !hud.mapBtn || hud.mapBtn.width < 40)) {
    fail.push(view.name + " Map button missing from HUD");
  }
  if (view.name === "phone") {
    await game.page.click("#minimap-toggle");
    const shown = await game.page.evaluate(() => !document.getElementById("minimap-wrap").classList.contains("collapsed"));
    if (!shown) fail.push(view.name + " Map toggle did not show minimap");
    await game.page.click("#minimap-toggle");
  }
  if (view.name === "desktop") {
    if (overlaps(hud.mini, hud.pause) || overlaps(hud.mini, hud.music) || overlaps(hud.mini, hud.sfx)) {
      fail.push(view.name + " minimap covers HUD controls");
    }
  }
  const feedText = await game.page.evaluate(() => document.getElementById("ko-feed").textContent.trim());
  if (feedText && hud.feed && hud.game && hud.feed.top > hud.game.bottom) {
    fail.push(view.name + " knockout feed extends onto the map");
  }

  await game.page.evaluate(() => window.TankCubesTest.pause(true));
  const pauseUi = await game.page.evaluate(() => ({
    quit: document.getElementById("pause-quit") && document.getElementById("pause-quit").textContent,
    hidden: document.getElementById("pause-screen").hidden
  }));
  if (pauseUi.hidden || pauseUi.quit !== "Quit to Main Menu") {
    fail.push(view.name + " pause quit missing");
  }
  await game.page.click("#pause-quit");
  await sleep(150);
  const afterQuit = await game.page.evaluate(() => ({
    menu: !document.getElementById("menu").hidden,
    hud: document.getElementById("hud").hidden,
    playing: window.TankCubesTest.state().playing
  }));
  if (!afterQuit.menu || !afterQuit.hud || afterQuit.playing) {
    fail.push(view.name + " quit to menu failed: " + JSON.stringify(afterQuit));
  }

  await game.page.evaluate(() => window.TankCubes.polish.noteKnockout(
    { tanks: [{ id: 0, name: "You", colorName: "Red" }, { id: 1, name: "Bot 1", colorName: "Blue" }] },
    0,
    1
  ));
  await game.page.evaluate(() => window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] }));
  await sleep(150);
  const feedCleared = await game.page.evaluate(() => document.getElementById("ko-feed").textContent.trim());
  if (feedCleared) fail.push(view.name + " knockout feed carried over: " + feedCleared);

  await game.page.evaluate(() => window.TankCubesTest.startPractice());
  await sleep(250);
  const practice = await game.page.evaluate(() => {
    const state = window.TankCubesTest.state();
    return {
      on: window.TankCubesTest.polish().practice.on,
      tanks: state.tanks.length,
      target: state.tanks[1] && state.tanks[1].name,
      timer: document.getElementById("hud-timer").textContent,
      prompt: window.TankCubesTest.polish().practice.prompt,
      guide: !document.getElementById("practice-guide").hidden
    };
  });
  if (!practice.on || practice.tanks < 2 || practice.target !== "Target" || practice.timer !== "Practice") {
    fail.push(view.name + " practice target/timer failed: " + JSON.stringify(practice));
  }

  await game.page.evaluate(() => {
    const state = window.TankCubesTest.state();
    const me = state.tanks[0];
    const target = state.tanks[1];
    window.TankCubesTest.placeTank(0, state.tanks[0].x + 16, state.tanks[0].y);
    window.TankCubesTest.simulate(0.15);
    window.TankCubesTest.placeTank(0, target.x - 48, target.y);
    window.TankCubesTest.faceTank(0);
    window.TankCubesTest.fireTank(0);
    window.TankCubesTest.simulate(0.6);
  });
  await sleep(80);
  const afterShot = await game.page.evaluate(() => window.TankCubesTest.polish().practice);
  if (afterShot.step < 2 && afterShot.hits < 1) {
    const hits = await game.page.evaluate(() => window.TankCubesTest.state().tanks[1].hitsTaken);
    if (!hits) fail.push(view.name + " practice shot did not hit target, step " + afterShot.step);
  }

  await game.page.evaluate(() => {
    window.TankCubesTest.forcePrize(0, "mine");
  });
  await sleep(50);
  const stored = await game.page.evaluate(() => window.TankCubesTest.state().tanks[0].stored);
  if (stored !== "mine" && stored !== "decoy") {
    fail.push(view.name + " practice stored item missing: " + stored);
  }

  await game.page.evaluate(() => {
    window.TankCubes.polish.practiceState();
    const player = window.TankCubes.game.scene.keys.Play;
    void player;
  });
  await game.page.evaluate(() => {
    const api = window.TankCubesTest;
    api.forcePrize(0, "mine");
  });
  // Advance practice by using the stored item through the test hook if present.
  await game.page.evaluate(() => {
    if (window.TankCubesTest.usePower) window.TankCubesTest.usePower(0);
  });

  await game.page.evaluate(() => window.TankCubesTest.setTimer(0));
  await game.page.evaluate(() => window.TankCubesTest.simulate(0.2));
  const noWin = await game.page.evaluate(() => ({
    end: !document.getElementById("end-screen").hidden,
    winner: document.getElementById("winner-banner").textContent,
    practice: window.TankCubesTest.polish().practice.on
  }));
  if (noWin.end && /win/i.test(noWin.winner)) {
    fail.push(view.name + " practice showed a win on timeout");
  }

  await game.page.evaluate(() => {
    const skip = document.getElementById("practice-skip");
    if (skip) skip.click();
  });
  await sleep(150);
  const stopped = await game.page.evaluate(() => ({
    playing: window.TankCubesTest.state().playing,
    tanks: window.TankCubesTest.state().tanks.length,
    hud: document.getElementById("hud").hidden,
    practice: window.TankCubesTest.polish().practice.on,
    menu: !document.getElementById("menu").hidden
  }));
  if (stopped.playing || stopped.tanks || !stopped.hud || stopped.practice || !stopped.menu) {
    fail.push(view.name + " skip did not fully stop practice: " + JSON.stringify(stopped));
  }

  await game.page.evaluate(() => window.TankCubesTest.startPractice());
  await sleep(200);
  await game.page.evaluate(() => {
    window.TankCubes.polish.skipPractice();
  });

  await game.page.evaluate(() => window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] }));
  await sleep(200);
  await game.page.evaluate(() => window.TankCubesTest.setTimer(1));
  await game.page.evaluate(() => window.TankCubesTest.simulate(0.2));
  await sleep(200);
  const results = await game.page.evaluate(() => ({
    end: !document.getElementById("end-screen").hidden,
    art: !!document.getElementById("end-art"),
    winner: document.getElementById("winner-banner").textContent
  }));
  if (!results.end || !results.art) fail.push(view.name + " results screen missing art");
  await game.page.screenshot({ path: SHOTS + (view.name === "desktop" ? "/tank-cubes-results.png" : "/tank-cubes-results-phone.png") });

  if (view.name === "desktop") {
    await game.page.evaluate(() => {
      document.getElementById("end-screen").hidden = true;
      window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] });
    });
    await sleep(250);
    await game.page.screenshot({ path: SHOTS + "/tank-cubes-desktop.png" });
  } else {
    await game.page.evaluate(() => {
      document.getElementById("end-screen").hidden = true;
      window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] });
      window.TankCubesTest.showTouch(true);
    });
    await sleep(250);
    const phone = await game.page.evaluate(() => {
      const stick = document.getElementById("stick");
      const fire = document.getElementById("fire-btn").getBoundingClientRect();
      const power = document.getElementById("power-btn").getBoundingClientRect();
      const zone = document.getElementById("stick-zone").getBoundingClientRect();
      return {
        stickHidden: stick.hidden,
        fireW: fire.width,
        powerW: power.width,
        zoneW: zone.width,
        zoneH: zone.height
      };
    });
    if (!phone.stickHidden) fail.push("phone joystick should start hidden");
    if (phone.fireW > 76 || phone.powerW > 60) fail.push("phone fire/power not compact: " + JSON.stringify(phone));
    const zone = await game.page.evaluate(() => {
      const r = document.getElementById("stick-zone").getBoundingClientRect();
      return { x: r.left + 40, y: r.top + 40 };
    });
    await game.page.touchscreen.touchStart(zone.x, zone.y);
    await sleep(50);
    const anchored = await game.page.evaluate(() => {
      const stick = document.getElementById("stick");
      const r = stick.getBoundingClientRect();
      return { hidden: stick.hidden, x: r.left, y: r.top };
    });
    if (anchored.hidden) fail.push("floating joystick did not appear on touch");
    await game.page.touchscreen.touchEnd();
    await game.page.screenshot({ path: SHOTS + "/tank-cubes-phone.png" });
  }

  if (game.errors.length) fail.push(view.name + " game console: " + game.errors.join(" | "));
  await game.page.close();
}

{
  const pageWrap = await open(browser, TEST_PAGE, 1280, 800);
  await pageWrap.page.waitForFunction(() => window.TankCubesTest, { timeout: 15000 });
  await pageWrap.page.evaluate(() => window.TankCubesTest.startPractice());
  await sleep(200);
  await pageWrap.page.evaluate(() => {
    const state = window.TankCubesTest.state();
    window.TankCubesTest.placeTank(0, state.tanks[0].x + 16, state.tanks[0].y);
    window.TankCubesTest.simulate(0.25);
  });
  await pageWrap.page.evaluate(() => {
    const state = window.TankCubesTest.state();
    const target = state.tanks[1];
    window.TankCubesTest.placeTank(0, target.x - 48, target.y);
    window.TankCubesTest.faceTank(0);
    window.TankCubesTest.fireTank(0);
    window.TankCubesTest.simulate(0.6);
  });
  await pageWrap.page.evaluate(() => {
    window.TankCubesTest.forcePrize(0, "mine");
    window.TankCubesTest.simulate(0.1);
  });
  await pageWrap.page.evaluate(() => {
    window.TankCubesTest.usePower(0);
    window.TankCubesTest.simulate(0.15);
  });
  await sleep(150);
  const finished = await pageWrap.page.evaluate(() => ({
    hidden: document.getElementById("practice-finish").hidden,
    solo: document.getElementById("practice-solo").textContent,
    menu: document.getElementById("practice-menu-end").textContent,
    win: !document.getElementById("end-screen").hidden
  }));
  if (finished.hidden || finished.solo !== "Play Solo" || finished.menu !== "Main Menu" || finished.win) {
    fail.push("practice finish screen missing: " + JSON.stringify(finished));
  }
  await pageWrap.page.screenshot({ path: SHOTS + "/tank-cubes-practice.png" });
  if (pageWrap.errors.length) fail.push("practice finish console: " + pageWrap.errors.join(" | "));
  await pageWrap.page.close();
}

{
  const host = await open(browser, TEST_PAGE, 1280, 800);
  const guest = await open(browser, TEST_PAGE, 1280, 800);
  await host.page.waitForFunction(() => window.TankCubesTest, { timeout: 15000 });
  await guest.page.waitForFunction(() => window.TankCubesTest, { timeout: 15000 });
  await host.page.evaluate(() => window.TankCubesTest.hostOnline("Hosty"));
  await host.page.waitForFunction(() => window.TankCubesTest.online().session.code, { timeout: 10000 });
  const session = await host.page.evaluate(() => window.TankCubesTest.online().session);
  const lobbyUi = await host.page.evaluate(() => ({
    leave: document.getElementById("lobby-leave") && document.getElementById("lobby-leave").textContent,
    copy: document.getElementById("lobby-copy") && document.getElementById("lobby-copy").textContent,
    link: window.TankCubes.netConfig.joinLink(window.TankCubesTest.online().session.code)
  }));
  if (lobbyUi.leave !== "Leave room" || lobbyUi.copy !== "Copy invite link") {
    fail.push("lobby missing Leave/Copy: " + JSON.stringify(lobbyUi));
  }
  if (!/#join=[A-Z0-9]{6}$/.test(lobbyUi.link) || lobbyUi.link.indexOf("?") >= 0) {
    fail.push("invite link not built from scratch: " + lobbyUi.link);
  }
  await host.page.evaluate(() => window.TankCubesTest.setLobbyBots(1));
  await sleep(150);
  const levels = await host.page.evaluate(() => {
    const opts = Array.from(document.querySelectorAll("#lobby-bot-levels option"));
    return opts.map((o) => ({ value: o.value, disabled: o.disabled, text: o.textContent }));
  });
  const blocked = levels.filter((o) => o.value !== "easy");
  if (!blocked.length || blocked.some((o) => !o.disabled || !/coming soon/i.test(o.text))) {
    fail.push("lobby bot levels not marked coming soon: " + JSON.stringify(levels));
  }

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

  const emoji = await host.page.evaluate(() => ({
    toggle: !document.getElementById("emoji-toggle").hidden,
    bar: document.getElementById("emoji-bar").hidden,
    barBox: document.getElementById("emoji-bar").getBoundingClientRect(),
    hud: document.getElementById("hud").getBoundingClientRect(),
    game: document.getElementById("game").getBoundingClientRect()
  }));
  if (!emoji.toggle) fail.push("emoji button missing online");
  await host.page.click("#emoji-toggle");
  const picker = await host.page.evaluate(() => {
    const bar = document.getElementById("emoji-bar").getBoundingClientRect();
    const game = document.getElementById("game").getBoundingClientRect();
    return { hidden: document.getElementById("emoji-bar").hidden, h: bar.height, w: bar.width, gameH: game.height };
  });
  if (picker.hidden) fail.push("emoji picker did not open");
  if (picker.h > 160 || picker.w > 320) fail.push("emoji picker is not compact");

  const guestSeat = await guest.page.evaluate(() => window.TankCubesTest.online().session.seat);
  await host.page.evaluate((seat) => window.TankCubesTest.kickOnline(seat), guestSeat);
  await host.page.waitForFunction((seat) => {
    const tank = window.TankCubesTest.state().tanks.find((t) => t.id === seat);
    return tank && tank.isBot && !tank.reconnecting;
  }, { timeout: 4000 }, guestSeat).catch(() => {});
  const hostSees = await host.page.evaluate((seat) => {
    const tank = window.TankCubesTest.state().tanks.find((t) => t.id === seat);
    const hud = document.getElementById("hud-kos").textContent;
    return { tank: tank, hud: hud };
  }, guestSeat);
  if (!hostSees.tank || hostSees.tank.reconnecting || /reconnecting/i.test(hostSees.hud)) {
    fail.push("removed player still reconnecting: " + JSON.stringify(hostSees));
  }
  if (hostSees.tank && !hostSees.tank.isBot && !/bot/i.test(hostSees.hud) && !/^Bot /.test(hostSees.tank.name || "")) {
    fail.push("removed seat not labeled as bot: " + JSON.stringify(hostSees));
  }
  await sleep(200);
  const guestMsg = await guest.page.evaluate(() => ({
    menu: !document.getElementById("menu").hidden,
    status: (document.getElementById("menu-status") || {}).textContent || ""
  }));
  if (guestMsg.status !== "The host removed you from this room.") {
    fail.push("removed guest message missing: " + JSON.stringify(guestMsg));
  }
  if (host.errors.length || guest.errors.length) {
    fail.push("two-client console: " + host.errors.concat(guest.errors).join(" | "));
  }
  await host.page.close();
  await guest.page.close();
}

await browser.close();
if (fail.length) {
  console.error("ROUND2 FAIL", fail);
  process.exit(1);
}
console.log("round2 checks passed");
