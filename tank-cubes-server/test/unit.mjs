// Token hashing and room-code checks against wrangler dev.
const BASE = process.env.TC_SERVER || "http://127.0.0.1:8787";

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

const bad = await req("/rooms/!!!!!!/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Pat" })
});
if (bad.res.status !== 404 || bad.data.error !== "Can't join that room") {
  fail("invalid room code should return the generic join error: " + JSON.stringify(bad));
} else {
  console.log("ok invalid room code");
}

const missing = await req("/rooms/ZZZZZZ/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Pat" })
});
if (missing.res.status !== 404 || missing.data.error !== "Can't join that room") {
  fail("unknown room should return the generic join error: " + JSON.stringify(missing));
} else {
  console.log("ok unknown room");
}

const created = await req("/rooms", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Hosty", test: true })
});
if (!created.data.code || !created.data.token) {
  fail("create room failed: " + JSON.stringify(created));
} else {
  console.log("ok create", created.data.code);
}

const debug = await req("/rooms/" + created.data.code + "/debug");
if (!debug.data.seats || !debug.data.seats[0] || !debug.data.seats[0].tokenHash) {
  fail("debug seat hash missing: " + JSON.stringify(debug));
} else if (debug.data.seats[0].tokenHash === created.data.token) {
  fail("seat token stored in the clear");
} else if (!/^[0-9a-f]{64}$/.test(debug.data.seats[0].tokenHash)) {
  fail("seat token hash is not sha-256 hex");
} else {
  console.log("ok hashed seat token");
}

const joined = await req("/rooms/" + created.data.code + "/join", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Guest" })
});
if (!joined.data.token || joined.data.seat === created.data.seat) {
  fail("join failed: " + JSON.stringify(joined));
}

const wsUrl =
  BASE.replace("http", "ws") +
  "/rooms/" +
  created.data.code +
  "/ws?token=" +
  encodeURIComponent(joined.data.token);
const hostWsUrl =
  BASE.replace("http", "ws") +
  "/rooms/" +
  created.data.code +
  "/ws?token=" +
  encodeURIComponent(created.data.token);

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

try {
  const guest = await openWs(wsUrl);
  const host = await openWs(hostWsUrl);
  let guestSawStart = false;
  guest.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.t === "start") {
      guestSawStart = true;
    }
  });
  guest.send(JSON.stringify({ t: "start" }));
  await new Promise((r) => setTimeout(r, 350));
  if (guestSawStart) {
    fail("guest token started the match");
  } else {
    console.log("ok guest token cannot start match");
  }
  host.send(JSON.stringify({ t: "cfg", minutes: 1, bots: 0, levels: [], kidSafe: false, friendlyFire: false, mode: "timed" }));
  host.send(JSON.stringify({ t: "start" }));
  await new Promise((r) => setTimeout(r, 250));
  if (!guestSawStart) {
    fail("host token did not start the match");
  } else {
    console.log("ok host token starts match");
  }
  guest.close();
  host.close();
} catch (err) {
  fail("websocket setup: " + err.message);
}

const forgedRejected = await new Promise((resolve) => {
  const ws = new WebSocket(
    BASE.replace("http", "ws") +
      "/rooms/" +
      created.data.code +
      "/ws?token=deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef"
  );
  const timer = setTimeout(() => {
    try {
      ws.close();
    } catch (err) {}
    resolve(false);
  }, 2500);
  ws.addEventListener("open", () => {
    clearTimeout(timer);
    ws.close();
    resolve(false);
  });
  ws.addEventListener("error", () => {
    clearTimeout(timer);
    resolve(true);
  });
  ws.addEventListener("close", () => {
    clearTimeout(timer);
    resolve(true);
  });
});
if (!forgedRejected) {
  fail("forged token opened a websocket");
} else {
  console.log("ok forged token rejected");
}

if (!process.exitCode) {
  console.log("unit checks passed");
}
