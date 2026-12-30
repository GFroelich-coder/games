import puppeteer from "puppeteer-core";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const BASE = process.env.TC_SERVER || "http://127.0.0.1:8787";
const PAGE = "http://127.0.0.1:8080/tank-cubes/?test=1&server=http://127.0.0.1:8787";

function fail(msg) {
  console.error("FAIL", msg);
  process.exitCode = 1;
}

async function req(path, opts) {
  const res = await fetch(BASE + path, opts);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (err) {
    data = { raw: text };
  }
  return { res, data };
}

function loadNetConfig(location) {
  const sandbox = { location, URLSearchParams, history: { replaceState() {} } };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(new URL("../../tank-cubes/net-config.js", import.meta.url), "utf8"), sandbox);
  return sandbox.TankCubes.netConfig;
}

const localCfg = loadNetConfig({
  hostname: "127.0.0.1",
  search: "?server=http://evil.example",
  hash: "",
  origin: "http://127.0.0.1:8080",
  pathname: "/tank-cubes/",
  protocol: "http:",
  host: "127.0.0.1:8080"
});
if (localCfg.serverUrl() !== "http://evil.example") {
  fail("localhost should honor ?server=");
} else {
  console.log("ok localhost honors ?server=");
}

const liveCfg = loadNetConfig({
  hostname: "games.gfroanalytics.com",
  search: "?server=http://evil.example",
  hash: "",
  origin: "https://games.gfroanalytics.com",
  pathname: "/tank-cubes/",
  protocol: "https:",
  host: "games.gfroanalytics.com"
});
if (liveCfg.serverUrl() !== "https://tank-cubes-server.gfro-games.workers.dev") {
  fail("live host should ignore ?server=");
} else {
  console.log("ok ?server= ignored off localhost");
}
if (liveCfg.joinLink("ABC234") !== "https://games.gfroanalytics.com/tank-cubes/#join=ABC234") {
  fail("join link should be origin+path+#join only: " + liveCfg.joinLink("ABC234"));
} else {
  console.log("ok join link has no leftover query");
}

const created = await req("/rooms", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Hosty", test: true })
});
if (!created.data.code || !created.data.token) {
  fail("create failed " + JSON.stringify(created));
}

const lobbyAnon = await req("/rooms/" + created.data.code);
if (!lobbyAnon.data.seats || lobbyAnon.data.seats.some((s) => s.name)) {
  fail("lobby GET without token leaked names: " + JSON.stringify(lobbyAnon.data));
} else if (!lobbyAnon.data.seats[0] || typeof lobbyAnon.data.seats[0].colorIndex !== "number") {
  fail("lobby GET without token should still show colors");
} else {
  console.log("ok lobby GET without token has no names");
}

const lobbyAuth = await req("/rooms/" + created.data.code + "?token=" + encodeURIComponent(created.data.token));
if (!lobbyAuth.data.seats || !lobbyAuth.data.seats[0].name) {
  fail("lobby GET with token should include names");
} else {
  console.log("ok lobby GET with token has names");
}

function openWs(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timer = setTimeout(() => reject(new Error("ws timeout")), 4000);
    ws.addEventListener("open", () => {
      clearTimeout(timer);
      resolve(ws);
    });
    ws.addEventListener("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

const hostWs = await openWs(BASE.replace("http", "ws") + "/rooms/" + created.data.code + "/ws");
hostWs.send(JSON.stringify({ t: "auth", token: created.data.token }));
await new Promise((r) => setTimeout(r, 200));
hostWs.send(JSON.stringify({ t: "cfg", locked: true, minutes: 1, bots: 0, kidSafe: true, friendlyFire: false, mode: "timed" }));
await new Promise((r) => setTimeout(r, 200));

const lockedJoin = await req("/rooms/" + created.data.code + "/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Pat" })
});
if (lockedJoin.data.error !== "Can't join that room") {
  fail("locked room should reject new joins: " + JSON.stringify(lockedJoin));
} else {
  console.log("ok locked room rejects new joins");
}

hostWs.send(JSON.stringify({ t: "cfg", locked: false, minutes: 1, bots: 0, kidSafe: true, friendlyFire: false, mode: "timed" }));
await new Promise((r) => setTimeout(r, 150));
const joined = await req("/rooms/" + created.data.code + "/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Guest" })
});
const reclaim = await req("/rooms/" + created.data.code + "/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Guest", token: joined.data.token })
});
if (!reclaim.data.token) {
  fail("reclaim with token failed");
}

hostWs.send(JSON.stringify({ t: "cfg", locked: true, minutes: 1, bots: 0, kidSafe: true, friendlyFire: false, mode: "timed" }));
await new Promise((r) => setTimeout(r, 150));
const reclaimLocked = await req("/rooms/" + created.data.code + "/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Guest", token: joined.data.token })
});
if (!reclaimLocked.data.token) {
  fail("locked room should still allow token reclaim");
} else {
  console.log("ok locked room allows reclaim");
}

hostWs.send(JSON.stringify({ t: "kick", seat: joined.data.seat }));
await new Promise((r) => setTimeout(r, 200));
const kicked = await req("/rooms/" + created.data.code + "/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Guest", token: joined.data.token })
});
if (kicked.data.token) {
  fail("removed player rejoined with old token");
} else if (kicked.data.error !== "Can't join that room") {
  fail("removed player should get generic join error: " + JSON.stringify(kicked));
} else {
  console.log("ok removed player cannot rejoin with old token");
}

let closed = false;
hostWs.addEventListener("close", () => {
  closed = true;
});
for (let i = 0; i < 50; i += 1) {
  hostWs.send(JSON.stringify({ t: "ping", n: i }));
}
await new Promise((r) => setTimeout(r, 400));
if (!closed) {
  fail("message budget did not close a flooding socket");
} else {
  console.log("ok message budget");
}

const leakRoom = await req("/rooms", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Hosty", test: true })
});
const leakHost = await openWs(BASE.replace("http", "ws") + "/rooms/" + leakRoom.data.code + "/ws");
leakHost.send(JSON.stringify({ t: "auth", token: leakRoom.data.token }));
await new Promise((r) => setTimeout(r, 200));
const leakGuestJoin = await req("/rooms/" + leakRoom.data.code + "/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Guest" })
});
const leakGuest = await openWs(BASE.replace("http", "ws") + "/rooms/" + leakRoom.data.code + "/ws");
leakGuest.send(JSON.stringify({ t: "auth", token: leakGuestJoin.data.token }));
await new Promise((r) => setTimeout(r, 200));
const tokenless = await openWs(BASE.replace("http", "ws") + "/rooms/" + leakRoom.data.code + "/ws");
const tokenlessMsgs = [];
const removedMsgs = [];
tokenless.addEventListener("message", (ev) => tokenlessMsgs.push(JSON.parse(ev.data).t));
leakGuest.addEventListener("message", (ev) => removedMsgs.push(JSON.parse(ev.data).t));
leakHost.send(JSON.stringify({ t: "cfg", minutes: 1, bots: 0, kidSafe: true, friendlyFire: false, mode: "timed" }));
await new Promise((r) => setTimeout(r, 200));
leakHost.send(JSON.stringify({ t: "kick", seat: leakGuestJoin.data.seat }));
await new Promise((r) => setTimeout(r, 200));
removedMsgs.length = 0;
leakHost.send(JSON.stringify({ t: "cfg", locked: false, minutes: 1, bots: 0, kidSafe: true, friendlyFire: false, mode: "timed" }));
await new Promise((r) => setTimeout(r, 150));
leakHost.send(JSON.stringify({ t: "start" }));
await new Promise((r) => setTimeout(r, 400));
const interesting = (t) => t === "lobby" || t === "start" || t === "snap" || t === "hello";
const leaked = tokenlessMsgs.filter(interesting).concat(removedMsgs.filter(interesting));
if (leaked.length) {
  fail("tokenless or removed socket received room messages: " + leaked.join(","));
} else {
  console.log("ok tokenless and removed sockets receive no lobby/start/snap");
}
tokenless.close();
leakGuest.close();
leakHost.close();

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});

async function openPage(url) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  const started = Date.now();
  let ready = false;
  while (Date.now() - started < 30000) {
    ready = await page.evaluate(() => !!(window.TankCubesTest && window.TankCubes));
    if (ready) {
      break;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!ready) {
    throw new Error("page did not boot: " + JSON.stringify({ errors }));
  }
  return { context, page, errors };
}

const solo = await openPage(PAGE);
await solo.page.evaluate(() => window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"] }));
await solo.page.evaluate(() => {
  window.TankCubesTest.setTimer(0);
  window.TankCubesTest.simulate(0.1);
});
const soloEnd = await solo.page.evaluate(() => ({
  hidden: document.getElementById("end-screen").hidden,
  winner: document.getElementById("winner-banner").textContent,
  menu: !!document.getElementById("menu-end-btn")
}));
if (soloEnd.hidden || !soloEnd.menu) {
  fail("solo end screen missing Main Menu");
}
if (/You wins!/.test(soloEnd.winner)) {
  fail("winner text still says You wins!");
}
await solo.page.click("#menu-end-btn");
const soloMenu = await solo.page.evaluate(() => !document.getElementById("menu").hidden);
if (!soloMenu) {
  fail("solo Main Menu did not return to the menu");
} else {
  console.log("ok solo Main Menu", soloEnd.winner);
}

const host = await openPage(PAGE);
const guest = await openPage(PAGE);
await host.page.evaluate(() => window.TankCubesTest.hostOnline("Hosty"));
await host.page.waitForFunction(() => window.TankCubesTest.online().session.code, { timeout: 15000 });
const session = await host.page.evaluate(() => window.TankCubesTest.online().session);
await guest.page.evaluate((code) => window.TankCubesTest.joinOnline("Guest", code), session.code);
await host.page.waitForFunction(() => window.TankCubesTest.online().lobby.seats.filter((s) => !s.isBot).length >= 2, { timeout: 15000 });
await host.page.evaluate(() => {
  window.TankCubesTest.setLobbyMinutes(1);
  window.TankCubesTest.startOnline();
});
await host.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 15000 });
await guest.page.waitForFunction(() => window.TankCubesTest.state().playing, { timeout: 15000 });
await host.page.evaluate(() => window.TankCubesTest.debugTimer(200));
await host.page.waitForFunction(() => !document.getElementById("end-screen").hidden, { timeout: 10000 });
await guest.page.waitForFunction(() => !document.getElementById("end-screen").hidden, { timeout: 10000 });
const onlineWinner = await host.page.evaluate(() => document.getElementById("winner-banner").textContent);
if (/You wins!/.test(onlineWinner)) {
  fail("online winner text still says You wins!");
}
await guest.page.evaluate(() => document.getElementById("menu-end-btn").click());
const guestMenu = await guest.page.evaluate(() => !document.getElementById("menu").hidden);
if (!guestMenu) {
  fail("online guest Main Menu failed");
}
await host.page.evaluate(() => document.getElementById("rematch-btn").click());
await host.page.waitForFunction(() => !document.getElementById("lobby-panel").hidden, { timeout: 10000 });
console.log("ok online Main Menu and host rematch lobby", onlineWinner);

if (solo.errors.length || host.errors.length || guest.errors.length) {
  fail("console errors: " + solo.errors.concat(host.errors, guest.errors).join(" | "));
}

await browser.close();

if (!process.exitCode) {
  console.log("security and end-screen checks passed");
}
