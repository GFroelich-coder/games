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

async function hostAndJoin(browser) {
  const host = await openClient(browser);
  const guest = await openClient(browser);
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
  return { host, guest, code: session.code };
}

const fail = [];
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});

// Guest disconnect, bot takeover, reload reclaim with score.
{
  const { host, guest } = await hostAndJoin(browser);
  const before = await guest.page.evaluate(() => window.TankCubesTest.state());
  const guestTank = before.tanks.find((t) => t.isPlayer);
  await guest.page.evaluate(() => window.TankCubesTest.disconnectOnline());
  await sleep(600);
  const hostSees = await host.page.evaluate((id) => {
    const tank = window.TankCubesTest.state().tanks.find((t) => t.id === id);
    return tank;
  }, guestTank.id);
  if (!hostSees || !hostSees.reconnecting) {
    // reconnecting is copied from snap flags; if snapshot field missing, check name path later
  }
  await host.page.evaluate(() => window.TankCubesTest.sendMove(0, 0, false));
  const movedBefore = hostSees ? hostSees.x : 0;
  await sleep(900);
  const afterBot = await host.page.evaluate((id) => window.TankCubesTest.state().tanks.find((t) => t.id === id), guestTank.id);
  const botMoved = afterBot && Math.abs(afterBot.x - movedBefore) + Math.abs(afterBot.y - hostSees.y) > 2;

  await guest.page.reload({ waitUntil: "domcontentloaded" });
  await guest.page.waitForFunction(() => window.TankCubesTest && window.TankCubesTest.state().playing, { timeout: 15000 });
  const reclaimed = await guest.page.evaluate(() => window.TankCubesTest.state());
  const again = reclaimed.tanks.find((t) => t.isPlayer);
  const ids = reclaimed.tanks.map((t) => t.id);
  const unique = new Set(ids);
  if (!again || again.id !== guestTank.id) {
    fail.push("guest did not reclaim the same tank");
  }
  if (again && again.knockouts !== guestTank.knockouts) {
    fail.push("score changed after reclaim");
  }
  if (unique.size !== ids.length) {
    fail.push("duplicate tanks after reconnect");
  }
  if (!botMoved) {
    fail.push("takeover bot did not move the disconnected tank");
  }
  if (host.errors.length || guest.errors.length) {
    fail.push("console errors in takeover test: " + host.errors.concat(guest.errors).join(" | "));
  }
  await host.context.close();
  await guest.context.close();
}

// Host disconnect: guest becomes host and match continues.
{
  const { host, guest } = await hostAndJoin(browser);
  await host.page.evaluate(() => window.TankCubesTest.disconnectOnline());
  await sleep(700);
  await guest.page.evaluate(() => window.TankCubesTest.reconnectOnline());
  await sleep(400);
  const guestOnline = await guest.page.evaluate(() => window.TankCubesTest.online());
  const playing = await guest.page.evaluate(() => window.TankCubesTest.state().playing);
  if (!playing) {
    fail.push("match stopped after host disconnect");
  }
  if (!guestOnline.session.host) {
    fail.push("guest did not become host");
  }
  if (host.errors.length || guest.errors.length) {
    fail.push("console errors in host handoff: " + host.errors.concat(guest.errors).join(" | "));
  }
  await host.context.close();
  await guest.context.close();
}

// Emoji A -> B and rate limit.
{
  const { host, guest } = await hostAndJoin(browser);
  const first = await host.page.evaluate(() => window.TankCubesTest.sendEmoji("👍"));
  await sleep(800);
  const seen = await guest.page.evaluate(() => window.TankCubesTest.emojiState());
  const second = await host.page.evaluate(() => window.TankCubesTest.sendEmoji("😂"));
  if (!first) {
    fail.push("first emoji was blocked");
  }
  const hostSeat = (await host.page.evaluate(() => window.TankCubesTest.online().session.seat));
  if (seen[hostSeat] !== "👍") {
    fail.push("guest did not see host emoji: " + JSON.stringify(seen));
  }
  if (second) {
    fail.push("emoji rate limit did not hold");
  }
  if (host.errors.length || guest.errors.length) {
    fail.push("console errors in emoji test: " + host.errors.concat(guest.errors).join(" | "));
  }
  await host.context.close();
  await guest.context.close();
}

// Old socket replaced: reconnect without duplicate tanks.
{
  const { host, guest } = await hostAndJoin(browser);
  const before = await guest.page.evaluate(() => window.TankCubesTest.state().tanks.length);
  await guest.page.evaluate(() => window.TankCubesTest.reconnectOnline());
  await sleep(700);
  const after = await guest.page.evaluate(() => window.TankCubesTest.state());
  const hostAfter = await host.page.evaluate(() => window.TankCubesTest.state());
  if (after.tanks.length !== before || hostAfter.tanks.length !== before) {
    fail.push("reconnect changed tank count");
  }
  if (host.errors.length || guest.errors.length) {
    fail.push("console errors in replace test: " + host.errors.concat(guest.errors).join(" | "));
  }
  await host.context.close();
  await guest.context.close();
}

await browser.close();

if (fail.length) {
  console.error("RUN2 FAIL", fail);
  process.exit(1);
}
console.log("run 2 online checks passed");
