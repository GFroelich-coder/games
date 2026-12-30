// Tank Cubes online rooms. One SQLite Durable Object per 6-character code.
import { TankCubes } from "./sim-bundle.js";

const CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
const ALLOWED_HOSTS = {
  "games.gfroanalytics.com": true
};
const CREATE_WINDOW_MS = 10 * 60 * 1000;
const CREATE_MAX = 12;
const JOIN_WINDOW_MS = 60 * 1000;
const JOIN_MAX = 30;
const createHits = new Map();
const joinHits = new Map();
const PING_MS = 15000;
const STALE_MS = 30000;
const EMOJI_GAP_MS = 2000;
const MSG_BUDGET = 40;
const CANT_JOIN = "Can't join that room";

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: corsHeaders(origin, { "content-type": "application/json; charset=utf-8" })
  });
}

function corsHeaders(origin, extra) {
  const headers = Object.assign(
    {
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type",
      vary: "Origin"
    },
    extra || {}
  );
  if (origin && originAllowed(origin)) {
    headers["access-control-allow-origin"] = origin;
  }
  return headers;
}

function originAllowed(origin) {
  if (!origin) {
    return false;
  }
  try {
    const url = new URL(origin);
    if (ALLOWED_HOSTS[url.hostname]) {
      return url.protocol === "https:";
    }
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      return url.protocol === "http:" || url.protocol === "https:";
    }
    return false;
  } catch (err) {
    return false;
  }
}

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "local";
}

function rateWindow(map, ip, windowMs, max) {
  const now = Date.now();
  const row = map.get(ip) || [];
  const recent = row.filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    map.set(ip, recent);
    return false;
  }
  recent.push(now);
  map.set(ip, recent);
  return true;
}

function rateCreate(ip) {
  return rateWindow(createHits, ip, CREATE_WINDOW_MS, CREATE_MAX);
}

function rateJoin(ip) {
  return rateWindow(joinHits, ip, JOIN_WINDOW_MS, JOIN_MAX);
}

async function rateLimitOk(env, ip, kind) {
  if (env && env.IP_LIMIT && typeof env.IP_LIMIT.limit === "function") {
    try {
      const result = await env.IP_LIMIT.limit({ key: kind + ":" + ip });
      if (result && result.success === false) {
        return false;
      }
    } catch (err) {
      // Fall through to the in-memory window if the binding is unavailable.
    }
  }
  if (kind === "create") {
    return rateCreate(ip);
  }
  return rateJoin(ip);
}

function randomCode() {
  const alphabet = TankCubes.config.ROOM_CODE_ALPHABET;
  const limit = 248; // 8 * 31, so bytes 248-255 are rejected.
  let out = "";
  while (out.length < 6) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length && out.length < 6; i += 1) {
      if (bytes[i] >= limit) {
        continue;
      }
      out += alphabet[bytes[i] % alphabet.length];
    }
  }
  return out;
}

function requestHost(request) {
  try {
    return new URL(request.url).hostname;
  } catch (err) {
    return "";
  }
}

function isLocalRequest(request) {
  const host = requestHost(request);
  return host === "localhost" || host === "127.0.0.1";
}

function bearerToken(request) {
  const header = request.headers.get("Authorization") || "";
  if (header.toLowerCase().indexOf("bearer ") === 0) {
    return header.slice(7).trim();
  }
  try {
    return new URL(request.url).searchParams.get("token") || "";
  } catch (err) {
    return "";
  }
}

function cleanCode(raw) {
  return String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

async function readJson(request) {
  try {
    return await request.json();
  } catch (err) {
    return {};
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      if (origin && !originAllowed(origin)) {
        return new Response("Origin not allowed", { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const url = new URL(request.url);
    if (url.protocol === "http:" && !isLocalRequest(request)) {
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/health") {
      return json({ ok: true }, 200, origin);
    }

    if (origin && !originAllowed(origin) && request.headers.get("Upgrade") !== "websocket") {
      return json({ error: "This game server only talks to the Tank Cubes site." }, 403, origin);
    }

    if (url.pathname === "/rooms" && request.method === "POST") {
      if (!(await rateLimitOk(env, clientIp(request), "create"))) {
        return json({ error: "Too many rooms from this network. Wait a few minutes and try again." }, 429, origin);
      }
      const body = await readJson(request);
      const checked = TankCubes.names.validate(body.name);
      if (!checked.ok) {
        return json({ error: checked.error }, 400, origin);
      }
      let code = "";
      let stub = null;
      for (let attempt = 0; attempt < 8; attempt += 1) {
        code = randomCode();
        stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const init = await stub.fetch("https://room/init", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ code: code, name: checked.name, test: !!body.test })
        });
        if (init.status === 201) {
          const data = await init.json();
          return json(data, 200, origin);
        }
      }
      return json({ error: "Could not make a room right now. Try again." }, 503, origin);
    }

    const roomMatch = url.pathname.match(/^\/rooms\/([^/]+)(?:\/(join|ws|debug))?$/);
    if (!roomMatch) {
      return json({ error: "Not found." }, 404, origin);
    }
    const code = cleanCode(decodeURIComponent(roomMatch[1]));
    if (!CODE_RE.test(code)) {
      return json({ error: CANT_JOIN }, 404, origin);
    }
    const action = roomMatch[2] || "";
    const stub = env.ROOMS.get(env.ROOMS.idFromName(code));

    if (action === "ws") {
      if (request.headers.get("Upgrade") !== "websocket") {
        return json({ error: "Expected a WebSocket connection." }, 426, origin);
      }
      const wsOrigin = request.headers.get("Origin") || "";
      if (!wsOrigin && !isLocalRequest(request)) {
        return new Response("Origin required", { status: 403 });
      }
      if (wsOrigin && !originAllowed(wsOrigin)) {
        return new Response("Origin not allowed", { status: 403 });
      }
      if (!(await rateLimitOk(env, clientIp(request), "ws"))) {
        return json({ error: CANT_JOIN }, 429, origin);
      }
      return stub.fetch(request);
    }

    if (action === "join" && request.method === "POST") {
      if (!(await rateLimitOk(env, clientIp(request), "join"))) {
        return json({ error: CANT_JOIN }, 429, origin);
      }
      const body = await readJson(request);
      const res = await stub.fetch("https://room/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) {
        return json({ error: data.error && /name|kinder|letters/i.test(data.error) ? data.error : CANT_JOIN }, res.status === 400 ? 400 : 404, origin);
      }
      return json(data, res.status, origin);
    }

    if (action === "debug" && request.method === "GET") {
      if (String(env.ALLOW_DEBUG) !== "1") {
        return json({ error: "Not found." }, 404, origin);
      }
      const res = await stub.fetch("https://room/debug");
      const data = await res.json();
      return json(data, res.status, origin);
    }

    if (!action && request.method === "GET") {
      if (!(await rateLimitOk(env, clientIp(request), "lobby"))) {
        return json({ error: CANT_JOIN }, 429, origin);
      }
      const token = bearerToken(request);
      const res = await stub.fetch("https://room/lobby?token=" + encodeURIComponent(token));
      const data = await res.json();
      return json(data, res.status, origin);
    }

    return json({ error: "Not found." }, 404, origin);
  }
};

function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  return crypto.subtle.digest("SHA-256", data).then((buf) => {
    const bytes = new Uint8Array(buf);
    let hex = "";
    for (let i = 0; i < bytes.length; i += 1) {
      hex += bytes[i].toString(16).padStart(2, "0");
    }
    return hex;
  });
}

function randomToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

function defaultSettings(test) {
  return {
    mode: "timed",
    minutes: 3,
    bots: 0,
    levels: [],
    kidSafe: true,
    locked: false,
    friendlyFire: false,
    allowTestMinute: !!test,
    mapId: "classic",
    playMapId: "classic"
  };
}

export class TankRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.world = null;
    this.tickTimer = null;
    this.lastSnap = 0;
    this.inputWindow = new Map();
    this.emojiAt = new Map();
    this.lastStaleCheck = 0;
    this.sqlReady = false;
  }

  ensureSql() {
    if (this.sqlReady) {
      return;
    }
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS seats (
        seat INTEGER PRIMARY KEY,
        token_hash TEXT,
        name TEXT,
        color INTEGER,
        is_bot INTEGER,
        bot_level TEXT,
        connected INTEGER
      );
    `);
    try {
      this.ctx.storage.sql.exec("ALTER TABLE seats ADD COLUMN connected_at INTEGER");
    } catch (err) {
      // Column already exists on rooms created after run 2.
    }
    try {
      this.ctx.storage.sql.exec("ALTER TABLE seats ADD COLUMN last_beat INTEGER");
    } catch (err) {
      // Column already exists on rooms created after run 2.
    }
    try {
      this.ctx.storage.sql.exec("ALTER TABLE seats ADD COLUMN joined_at INTEGER");
    } catch (err) {
      // Column already exists after the security pass.
    }
    this.sqlReady = true;
  }

  getMeta(key) {
    this.ensureSql();
    const rows = this.ctx.storage.sql.exec("SELECT v FROM meta WHERE k = ?", key).toArray();
    return rows.length ? rows[0].v : null;
  }

  setMeta(key, value) {
    this.ensureSql();
    this.ctx.storage.sql.exec(
      "INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v",
      key,
      String(value)
    );
  }

  loadRoom() {
    const raw = this.getMeta("room");
    return raw ? JSON.parse(raw) : null;
  }

  saveRoom(room) {
    this.setMeta("room", JSON.stringify(room));
  }

  listSeats() {
    this.ensureSql();
    return this.ctx.storage.sql.exec("SELECT * FROM seats ORDER BY seat ASC").toArray();
  }

  touch(room) {
    room.lastActive = Date.now();
    this.saveRoom(room);
    this.scheduleCleanup(room);
  }

  async scheduleCleanup(room) {
    const now = Date.now();
    let when = now + TankCubes.config.IDLE_DELETE_MS;
    if (room.phase === "ended" && room.endedAt) {
      when = Math.min(when, room.endedAt + TankCubes.config.END_DELETE_MS);
    }
    const humansOnline = this.listSeats().some((row) => !row.is_bot && row.connected);
    if (humansOnline && room.phase !== "ended") {
      when = Math.min(when, now + PING_MS);
    }
    const sockets = this.ctx.getWebSockets();
    for (let i = 0; i < sockets.length; i += 1) {
      const att = sockets[i].deserializeAttachment() || {};
      if (!att.authed) {
        when = Math.min(when, now + 5000);
        break;
      }
    }
    await this.ctx.storage.setAlarm(when);
  }

  lobbyPayload(room, opts) {
    const hideNames = !!(opts && opts.hideNames);
    const seats = this.listSeats().map((row) => ({
      seat: row.seat,
      name: hideNames
        ? undefined
        : room.settings.kidSafe
          ? TankCubes.names.colorTankName(TankCubes.palette.tanks[row.color].name)
          : row.name,
      colorIndex: row.color,
      colorName: TankCubes.palette.tanks[row.color].name,
      isBot: !!row.is_bot,
      botLevel: row.bot_level,
      connected: !!row.connected,
      takeover: !row.is_bot && !row.connected && room.phase === "playing",
      host: row.seat === room.hostSeat
    }));
    return {
      code: room.code,
      phase: room.phase,
      hostSeat: room.hostSeat,
      settings: {
        mode: room.settings.mode,
        minutes: room.settings.minutes,
        bots: room.settings.bots,
        levels: room.settings.levels,
        kidSafe: !!room.settings.kidSafe,
        friendlyFire: !!room.settings.friendlyFire,
        locked: !!room.settings.locked,
        allowTestMinute: !!room.settings.allowTestMinute,
        mapId: TankCubes.maps.validChoice(room.settings.mapId) ? room.settings.mapId : "classic",
        playMapId: TankCubes.maps.validMap(room.settings.playMapId) ? room.settings.playMapId : "classic"
      },
      seats: seats,
      humans: this.humanCount()
    };
  }

  async seatForToken(token) {
    if (!token) {
      return null;
    }
    const hash = await sha256Hex(String(token));
    const seats = this.listSeats();
    for (let i = 0; i < seats.length; i += 1) {
      if (seats[i].token_hash && seats[i].token_hash === hash) {
        return seats[i];
      }
    }
    return null;
  }

  socketAuthed(ws) {
    const att = ws.deserializeAttachment() || {};
    if (!att.authed || typeof att.seat !== "number" || !att.hash) {
      return false;
    }
    const seats = this.listSeats();
    for (let i = 0; i < seats.length; i += 1) {
      if (seats[i].seat === att.seat && seats[i].token_hash && seats[i].token_hash === att.hash) {
        return true;
      }
    }
    return false;
  }

  sendSafe(ws, text) {
    if (!this.socketAuthed(ws)) {
      return;
    }
    try {
      ws.send(text);
    } catch (err) {
      // A closing socket can throw. The close handler will clean up.
    }
  }

  broadcast(obj) {
    const text = JSON.stringify(obj);
    const sockets = this.ctx.getWebSockets();
    for (let i = 0; i < sockets.length; i += 1) {
      this.sendSafe(sockets[i], text);
    }
  }

  sendLobby(room) {
    this.broadcast({ t: "lobby", lobby: this.lobbyPayload(room) });
  }

  nextColor(used) {
    for (let i = 0; i < TankCubes.palette.tanks.length; i += 1) {
      if (!used[i]) {
        return i;
      }
    }
    return 0;
  }

  usedColors() {
    const used = {};
    const seats = this.listSeats();
    for (let i = 0; i < seats.length; i += 1) {
      used[seats[i].color] = true;
    }
    return used;
  }

  humanCount() {
    return this.listSeats().filter((row) => !row.is_bot && row.token_hash).length;
  }

  async addHuman(name) {
    const seats = this.listSeats();
    if (this.humanCount() >= TankCubes.config.MAX_HUMANS) {
      return { error: "This room already has 10 players.", status: 409 };
    }
    if (seats.length >= TankCubes.config.MAX_TANKS && this.humanCount() >= TankCubes.config.MAX_TANKS) {
      return { error: "This room is full.", status: 409 };
    }
    const token = randomToken();
    const hash = await sha256Hex(token);
    const room = this.loadRoom();
    if (!room || room.settings.locked) {
      return { error: CANT_JOIN, status: 404 };
    }
    if (this.humanCount() >= TankCubes.config.MAX_HUMANS) {
      return { error: CANT_JOIN, status: 404 };
    }
    const color = this.nextColor(this.usedColors());
    const seat = this.listSeats().length ? Math.max.apply(null, this.listSeats().map((s) => s.seat)) + 1 : 0;
    this.ctx.storage.sql.exec(
      "INSERT INTO seats (seat, token_hash, name, color, is_bot, bot_level, connected, joined_at) VALUES (?, ?, ?, ?, 0, NULL, 0, ?)",
      seat,
      hash,
      name,
      color,
      Date.now()
    );
    return { token: token, seat: seat, hash: hash };
  }

  rebuildBots(room) {
    this.ensureSql();
    this.ctx.storage.sql.exec("DELETE FROM seats WHERE is_bot = 1");
    const humans = this.humanCount();
    const maxBots = Math.max(0, TankCubes.config.MAX_TANKS - humans);
    let bots = Math.max(0, Math.min(maxBots, Number(room.settings.bots) || 0));
    room.settings.bots = bots;
    const levels = room.settings.levels || [];
    const used = this.usedColors();
    let seat = this.listSeats().reduce((m, row) => Math.max(m, row.seat), -1) + 1;
    for (let i = 0; i < bots; i += 1) {
      const color = this.nextColor(used);
      used[color] = true;
      const level = levels[i] || "easy";
      this.ctx.storage.sql.exec(
        "INSERT INTO seats (seat, token_hash, name, color, is_bot, bot_level, connected) VALUES (?, NULL, ?, ?, 1, ?, 1)",
        seat,
        "Bot " + (i + 1),
        color,
        level
      );
      seat += 1;
    }
    this.saveRoom(room);
  }

  async fetch(request) {
    this.ensureSql();
    const url = new URL(request.url);

    if (url.pathname === "/init" && request.method === "POST") {
      if (this.loadRoom()) {
        return new Response(JSON.stringify({ error: "taken" }), { status: 409 });
      }
      const body = await request.json();
      const room = {
        code: body.code,
        phase: "lobby",
        hostSeat: 0,
        settings: defaultSettings(body.test),
        createdAt: Date.now(),
        lastActive: Date.now(),
        endedAt: 0,
        endSnapshot: null
      };
      this.saveRoom(room);
      const added = await this.addHuman(body.name);
      this.rebuildBots(room);
      await this.scheduleCleanup(room);
      return new Response(
        JSON.stringify({
          code: room.code,
          token: added.token,
          seat: added.seat,
          host: true,
          lobby: this.lobbyPayload(room)
        }),
        { status: 201, headers: { "content-type": "application/json" } }
      );
    }

    const room = this.loadRoom();
    if (!room) {
      return new Response(JSON.stringify({ error: CANT_JOIN }), {
        status: 404,
        headers: { "content-type": "application/json" }
      });
    }

    if (url.pathname === "/lobby") {
      const token = url.searchParams.get("token") || "";
      const seatRow = await this.seatForToken(token);
      return new Response(JSON.stringify(this.lobbyPayload(room, { hideNames: !seatRow })), {
        status: 200,
        headers: { "content-type": "application/json" }
      });
    }

    if (url.pathname === "/debug") {
      const seats = this.listSeats().map((row) => ({
        seat: row.seat,
        name: row.name,
        tokenHash: row.token_hash,
        isBot: !!row.is_bot
      }));
      return new Response(JSON.stringify({ code: room.code, phase: room.phase, seats: seats }), {
        status: 200,
        headers: { "content-type": "application/json" }
      });
    }

    if (url.pathname === "/join" && request.method === "POST") {
      const body = await request.json();
      if (body.token) {
        const seatRow = await this.seatForToken(body.token);
        if (seatRow) {
          return new Response(
            JSON.stringify({
              code: room.code,
              token: body.token,
              seat: seatRow.seat,
              host: seatRow.seat === room.hostSeat,
              lobby: this.lobbyPayload(room),
              phase: room.phase
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          );
        }
      }
      if (room.settings.locked || room.phase !== "lobby") {
        return new Response(JSON.stringify({ error: CANT_JOIN }), {
          status: 404,
          headers: { "content-type": "application/json" }
        });
      }
      const checked = TankCubes.names.validate(body.name);
      if (!checked.ok) {
        return new Response(JSON.stringify({ error: checked.error }), {
          status: 400,
          headers: { "content-type": "application/json" }
        });
      }
      const added = await this.addHuman(checked.name);
      const latest = this.loadRoom();
      if (added.error || !latest || latest.settings.locked) {
        if (added.seat != null && added.token) {
          this.ctx.storage.sql.exec("DELETE FROM seats WHERE seat = ?", added.seat);
        }
        return new Response(JSON.stringify({ error: CANT_JOIN }), {
          status: 404,
          headers: { "content-type": "application/json" }
        });
      }
      this.rebuildBots(room);
      this.touch(room);
      this.sendLobby(room);
      return new Response(
        JSON.stringify({
          code: room.code,
          token: added.token,
          seat: added.seat,
          host: false,
          lobby: this.lobbyPayload(room)
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }

    if (request.headers.get("Upgrade") === "websocket") {
      const token = url.searchParams.get("token") || "";
      const seatRow = token ? await this.seatForToken(token) : null;
      if (token && !seatRow) {
        return new Response(JSON.stringify({ error: "That seat token is not valid for this room." }), {
          status: 403,
          headers: { "content-type": "application/json" }
        });
      }
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.ctx.acceptWebSocket(server);
      const now = Date.now();
      if (seatRow) {
        const hash = await sha256Hex(token);
        server.serializeAttachment({
          seat: seatRow.seat,
          hash: hash,
          lastBeat: now,
          connectedAt: seatRow.connected_at || now,
          authed: true,
          budget: []
        });
        await this.bindSeatSocket(server, seatRow, room);
      } else {
        server.serializeAttachment({
          authed: false,
          lastBeat: now,
          authBy: now + 5000,
          budget: []
        });
      }
      if (!seatRow) {
        return new Response(null, { status: 101, webSocket: client });
      }
      if (room.phase === "playing" && this.world) {
        server.send(
          JSON.stringify({
            t: "start",
            lobby: this.lobbyPayload(this.loadRoom()),
            snap: TankCubes.sim.compactSnapshot(this.world),
            reclaim: true
          })
        );
      } else if (room.phase === "ended" && room.endSnapshot) {
        server.send(JSON.stringify({ t: "end", snap: room.endSnapshot, lobby: this.lobbyPayload(room) }));
      } else {
        server.send(JSON.stringify({ t: "hello", lobby: this.lobbyPayload(this.loadRoom()), seat: seatRow.seat }));
      }
      await this.scheduleCleanup(this.loadRoom());
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response(JSON.stringify({ error: "Not found." }), {
      status: 404,
      headers: { "content-type": "application/json" }
    });
  }

  async bindSeatSocket(server, seatRow, room) {
    const now = Date.now();
    this.replaceSeatSockets(seatRow.seat, server);
    this.ctx.storage.sql.exec(
      "UPDATE seats SET connected = 1, connected_at = COALESCE(connected_at, ?), last_beat = ? WHERE seat = ?",
      now,
      now,
      seatRow.seat
    );
    this.reclaimTank(seatRow.seat);
    this.touch(room);
    this.sendLobby(room);
  }

  takeBudget(ws, att) {
    const now = Date.now();
    const recent = (att.budget || []).filter((t) => now - t < 1000);
    if (recent.length >= MSG_BUDGET) {
      att.budget = recent;
      ws.serializeAttachment(att);
      return false;
    }
    recent.push(now);
    att.budget = recent;
    ws.serializeAttachment(att);
    return true;
  }

  removePlayer(room, targetSeat) {
    const seats = this.listSeats();
    let target = null;
    for (let i = 0; i < seats.length; i += 1) {
      if (seats[i].seat === targetSeat && !seats[i].is_bot) {
        target = seats[i];
        break;
      }
    }
    if (!target) {
      return;
    }
    const sockets = this.socketsForSeat(targetSeat);
    for (let i = 0; i < sockets.length; i += 1) {
      try {
        sockets[i].send(JSON.stringify({ t: "kicked" }));
        sockets[i].close(4003, "removed");
      } catch (err) {
        // Ignore close races.
      }
    }
    this.ctx.storage.sql.exec("UPDATE seats SET token_hash = NULL, connected = 0 WHERE seat = ?", targetSeat);
    room.settings.locked = true;
    if (!room.lockedAt) {
      room.lockedAt = Date.now();
    }
    this.saveRoom(room);
    if (room.phase === "lobby") {
      this.ctx.storage.sql.exec("DELETE FROM seats WHERE seat = ?", targetSeat);
      this.rebuildBots(room);
    } else if (room.phase === "playing") {
      this.convertSeatToBot(targetSeat);
    }
    const next = this.loadRoom();
    this.sendLobby(next);
    if (next && next.phase === "playing" && this.world) {
      this.broadcast({ t: "snap", snap: TankCubes.sim.compactSnapshot(this.world) });
    }
  }

  convertSeatToBot(targetSeat) {
    const row = this.listSeats().find((seat) => seat.seat === targetSeat);
    const color = row ? row.color : 0;
    const botName = "Bot " + (targetSeat + 1);
    this.ctx.storage.sql.exec(
      "UPDATE seats SET is_bot = 1, bot_level = ?, connected = 1, token_hash = NULL, name = ? WHERE seat = ?",
      "easy",
      botName,
      targetSeat
    );
    const tank = this.tankForSeat(targetSeat);
    if (tank) {
      tank.isBot = true;
      tank.botLevel = "easy";
      tank.takeover = false;
      tank.reconnecting = false;
      tank.name = botName;
      tank.colorIndex = typeof tank.colorIndex === "number" ? tank.colorIndex : color;
    }
  }

  returnToLobby(room) {
    this.stopTicker();
    this.world = null;
    room.phase = "lobby";
    room.endedAt = 0;
    room.endSnapshot = null;
    this.saveRoom(room);
    this.sendLobby(room);
  }

  seatFor(ws) {
    const att = ws.deserializeAttachment() || {};
    return att.seat;
  }

  async hashFor(ws) {
    const att = ws.deserializeAttachment() || {};
    return att.hash;
  }

  rateInput(ws) {
    const now = Date.now();
    const key = String(this.seatFor(ws));
    const row = this.inputWindow.get(key) || [];
    const recent = row.filter((t) => now - t < 1000);
    if (recent.length >= 30) {
      this.inputWindow.set(key, recent);
      return false;
    }
    recent.push(now);
    this.inputWindow.set(key, recent);
    return true;
  }

  socketsForSeat(seat) {
    return this.ctx.getWebSockets().filter((ws) => this.seatFor(ws) === seat);
  }

  replaceSeatSockets(seat, keep) {
    const sockets = this.socketsForSeat(seat);
    for (let i = 0; i < sockets.length; i += 1) {
      if (sockets[i] !== keep) {
        try {
          sockets[i].close(4000, "replaced");
        } catch (err) {
          // The old socket may already be gone.
        }
      }
    }
  }

  tankForSeat(seat) {
    if (!this.world) {
      return null;
    }
    return TankCubes.sim.tankById(this.world, seat);
  }

  reclaimTank(seat) {
    const tank = this.tankForSeat(seat);
    if (!tank) {
      return;
    }
    tank.takeover = false;
    tank.reconnecting = false;
    if (!tank.isBot) {
      tank.botLevel = null;
    }
  }

  takeoverTank(seat) {
    const tank = this.tankForSeat(seat);
    if (!tank || tank.isBot) {
      return;
    }
    tank.takeover = true;
    tank.reconnecting = true;
    tank.botLevel = tank.botLevel || "easy";
  }

  markSeatDown(seat) {
    this.ensureSql();
    this.ctx.storage.sql.exec("UPDATE seats SET connected = 0 WHERE seat = ?", seat);
    const room = this.loadRoom();
    if (room && room.phase === "playing") {
      this.takeoverTank(seat);
    }
    if (room) {
      this.maybeHandoffHost(room, seat);
    }
  }

  longestConnectedHuman(exceptSeat) {
    const room = this.loadRoom() || {};
    const lockedAt = room.lockedAt || 0;
    const seats = this.listSeats().filter((row) => {
      if (row.is_bot || !row.connected || row.seat === exceptSeat) {
        return false;
      }
      if (lockedAt && (row.joined_at || 0) > lockedAt) {
        return false;
      }
      return true;
    });
    seats.sort((a, b) => (a.joined_at || a.connected_at || 0) - (b.joined_at || b.connected_at || 0));
    return seats[0] || null;
  }

  maybeHandoffHost(room, staleSeat) {
    if (room.hostSeat !== staleSeat) {
      this.saveRoom(room);
      this.sendLobby(room);
      return;
    }
    const next = this.longestConnectedHuman(staleSeat);
    if (next) {
      room.hostSeat = next.seat;
    }
    this.saveRoom(room);
    this.sendLobby(room);
    this.broadcast({ t: "host", hostSeat: room.hostSeat, lobby: this.lobbyPayload(room) });
  }

  checkStaleSockets() {
    const now = Date.now();
    const sockets = this.ctx.getWebSockets();
    for (let i = 0; i < sockets.length; i += 1) {
      const ws = sockets[i];
      const att = ws.deserializeAttachment() || {};
      if (!att.authed && att.authBy && now > att.authBy) {
        try {
          ws.close(4003, "auth timeout");
        } catch (err) {
          // Ignore close races.
        }
        continue;
      }
      const last = att.lastBeat || 0;
      if (last && now - last > STALE_MS) {
        try {
          ws.close(4001, "stale");
        } catch (err) {
          // Close races are handled by webSocketClose.
        }
        if (typeof att.seat === "number" && this.socketsForSeat(att.seat).length <= 1) {
          this.markSeatDown(att.seat);
        }
      }
    }
  }

  startMatch(room) {
    const choice = TankCubes.maps.validChoice(room.settings.mapId) ? room.settings.mapId : "classic";
    room.settings.mapId = choice;
    room.settings.playMapId = TankCubes.maps.resolve(choice);
    const seats = this.listSeats().map((row) => ({
      id: row.seat,
      seat: row.seat,
      name: room.settings.kidSafe
        ? TankCubes.names.colorTankName(TankCubes.palette.tanks[row.color].name)
        : row.name,
      isBot: !!row.is_bot,
      isPlayer: false,
      botLevel: row.bot_level || "easy",
      colorIndex: row.color
    }));
    this.world = TankCubes.sim.createMatch({
      minutes: room.settings.minutes,
      allowTestMinute: !!room.settings.allowTestMinute,
      seats: seats,
      friendlyFire: !!room.settings.friendlyFire,
      kidSafe: !!room.settings.kidSafe,
      mapId: room.settings.playMapId || room.settings.mapId || "classic"
    });
    const liveSeats = this.listSeats();
    for (let i = 0; i < liveSeats.length; i += 1) {
      if (!liveSeats[i].is_bot && !liveSeats[i].connected) {
        this.takeoverTank(liveSeats[i].seat);
      }
    }
    room.phase = "playing";
    room.endSnapshot = null;
    this.saveRoom(room);
    this.broadcast({
      t: "start",
      lobby: this.lobbyPayload(room),
      snap: TankCubes.sim.compactSnapshot(this.world)
    });
    this.startTicker();
  }

  startTicker() {
    if (this.tickTimer) {
      return;
    }
    const dt = 1 / TankCubes.config.NET_TICK_HZ;
    const snapEvery = 1000 / TankCubes.config.NET_SNAPSHOT_HZ;
    this.tickTimer = setInterval(() => {
      this.onTick(dt, snapEvery);
    }, 1000 / TankCubes.config.NET_TICK_HZ);
  }

  stopTicker() {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  onTick(dt, snapEvery) {
    const room = this.loadRoom();
    if (!room || room.phase !== "playing" || !this.world) {
      this.stopTicker();
      return;
    }
    TankCubes.sim.step(this.world, null, dt);
    const now = Date.now();
    if (!this.lastStaleCheck || now - this.lastStaleCheck >= 1000) {
      this.lastStaleCheck = now;
      this.checkStaleSockets();
    }
    if (now - this.lastSnap >= snapEvery) {
      this.lastSnap = now;
      this.broadcast({ t: "snap", snap: TankCubes.sim.compactSnapshot(this.world) });
    }
    if (this.world.mode.ended) {
      room.phase = "ended";
      room.endedAt = Date.now();
      room.endSnapshot = TankCubes.sim.compactSnapshot(this.world);
      this.saveRoom(room);
      this.broadcast({ t: "end", snap: room.endSnapshot, lobby: this.lobbyPayload(room) });
      this.stopTicker();
      this.scheduleCleanup(room);
    }
  }

  async webSocketMessage(ws, message) {
    const room = this.loadRoom();
    if (!room) {
      ws.close(1011, "Room gone");
      return;
    }
    const att = ws.deserializeAttachment() || {};
    if (!this.takeBudget(ws, att)) {
      try {
        ws.close(4008, "budget");
      } catch (err) {
        // Ignore close races.
      }
      return;
    }
    if (typeof message !== "string" || message.length > 400) {
      return;
    }
    let msg;
    try {
      msg = JSON.parse(message);
    } catch (err) {
      return;
    }

    if (msg.t === "auth") {
      const seatRow = await this.seatForToken(msg.token);
      if (!seatRow) {
        ws.send(JSON.stringify({ t: "err", error: "That seat token cannot control this tank." }));
        ws.close(4003, "auth");
        return;
      }
      const hash = await sha256Hex(String(msg.token));
      ws.serializeAttachment({
        seat: seatRow.seat,
        hash: hash,
        lastBeat: Date.now(),
        connectedAt: seatRow.connected_at || Date.now(),
        authed: true,
        budget: att.budget || []
      });
      await this.bindSeatSocket(ws, seatRow, room);
      if (room.phase === "playing" && this.world) {
        ws.send(
          JSON.stringify({
            t: "start",
            lobby: this.lobbyPayload(this.loadRoom()),
            snap: TankCubes.sim.compactSnapshot(this.world),
            reclaim: true
          })
        );
      } else if (room.phase === "ended" && room.endSnapshot) {
        ws.send(JSON.stringify({ t: "end", snap: room.endSnapshot, lobby: this.lobbyPayload(room) }));
      } else {
        ws.send(JSON.stringify({ t: "hello", lobby: this.lobbyPayload(this.loadRoom()), seat: seatRow.seat }));
      }
      return;
    }

    const seat = this.seatFor(ws);
    const hash = await this.hashFor(ws);
    const seats = this.listSeats();
    let row = null;
    for (let i = 0; i < seats.length; i += 1) {
      if (seats[i].seat === seat) {
        row = seats[i];
        break;
      }
    }
    if (!att.authed || !row || row.token_hash !== hash) {
      ws.send(JSON.stringify({ t: "err", error: "That seat token cannot control this tank." }));
      return;
    }

    if (msg.t === "cfg" && seat === room.hostSeat && room.phase === "lobby") {
      const settings = room.settings;
      if (msg.minutes === 1 && settings.allowTestMinute) {
        settings.minutes = 1;
      } else if ([3, 5, 10].indexOf(Number(msg.minutes)) >= 0) {
        settings.minutes = Number(msg.minutes);
      }
      if (typeof msg.bots === "number") {
        const humans = this.humanCount();
        const maxBots = Math.max(0, TankCubes.config.MAX_TANKS - humans);
        settings.bots = Math.max(0, Math.min(maxBots, Math.floor(msg.bots)));
      }
      if (typeof msg.locked === "boolean") {
        settings.locked = msg.locked;
        if (msg.locked && !room.lockedAt) {
          room.lockedAt = Date.now();
        }
        if (!msg.locked) {
          room.lockedAt = 0;
        }
      }
      if (Array.isArray(msg.levels)) {
        settings.levels = msg.levels.map((lv) =>
          TankCubes.config.BOT_LEVELS.indexOf(lv) >= 0 ? lv : "easy"
        );
      }
      if (typeof msg.kidSafe === "boolean") {
        settings.kidSafe = msg.kidSafe;
      }
      if (typeof msg.friendlyFire === "boolean") {
        settings.friendlyFire = msg.friendlyFire;
      }
      if (typeof msg.mapId === "string" && TankCubes.maps.validChoice(msg.mapId)) {
        settings.mapId = msg.mapId;
      }
      if (msg.mode === "timed" || msg.mode === "first-to" || msg.mode === "teams" || msg.mode === "last-standing") {
        settings.mode = msg.mode === "timed" ? "timed" : settings.mode;
      }
      room.settings = settings;
      this.rebuildBots(room);
      this.touch(room);
      this.sendLobby(room);
      return;
    }

    if (msg.t === "start" && seat === room.hostSeat && room.phase === "lobby") {
      if (this.humanCount() < 1) {
        return;
      }
      this.startMatch(room);
      this.touch(room);
      return;
    }

    if (msg.t === "i" && room.phase === "playing" && this.world) {
      if (!this.rateInput(ws)) {
        return;
      }
      TankCubes.sim.setInput(this.world, seat, {
        moveX: msg.x,
        moveY: msg.y,
        fire: !!msg.f,
        usePower: !!msg.p
      });
      room.lastActive = Date.now();
      return;
    }

    if (msg.t === "ping") {
      att.lastBeat = Date.now();
      ws.serializeAttachment(att);
      ws.send(JSON.stringify({ t: "pong", n: msg.n || 0 }));
      return;
    }

    if (msg.t === "kick" && seat === room.hostSeat && typeof msg.seat === "number" && msg.seat !== seat) {
      this.removePlayer(room, msg.seat);
      return;
    }

    if (msg.t === "lobby" && seat === room.hostSeat && (room.phase === "ended" || room.phase === "playing")) {
      this.returnToLobby(room);
      return;
    }

    if (msg.t === "e") {
      const emoji = String(msg.e || "");
      const allowed = TankCubes.config.EMOJIS || [];
      if (allowed.indexOf(emoji) < 0) {
        return;
      }
      const now = Date.now();
      const last = this.emojiAt ? this.emojiAt.get(seat) || 0 : 0;
      if (now - last < EMOJI_GAP_MS) {
        ws.send(JSON.stringify({ t: "err", error: "Wait a moment before another reaction." }));
        return;
      }
      if (!this.emojiAt) {
        this.emojiAt = new Map();
      }
      this.emojiAt.set(seat, now);
      this.broadcast({ t: "e", seat: seat, e: emoji });
      return;
    }

    if (msg.t === "dbg" && String(this.env.ALLOW_DEBUG) === "1" && this.world) {
      if (msg.op === "place" && typeof msg.id === "number") {
        const tank = TankCubes.sim.tankById(this.world, msg.id);
        if (tank) {
          tank.x = Number(msg.x) || tank.x;
          tank.y = Number(msg.y) || tank.y;
          tank.alive = true;
          tank.shieldMs = 0;
        }
      }
      if (msg.op === "timer") {
        this.world.mode.remainingMs = Math.max(0, Number(msg.ms) || 0);
      }
      if (msg.op === "aim" && typeof msg.id === "number") {
        const tank = TankCubes.sim.tankById(this.world, msg.id);
        if (tank) {
          tank.angle = Number(msg.angle) || 0;
          tank.fireMs = 0;
        }
      }
    }
  }

  async webSocketClose(ws, code, reason) {
    const seat = this.seatFor(ws);
    const remaining = typeof seat === "number" ? this.socketsForSeat(seat).filter((other) => other !== ws) : [];
    if (typeof seat === "number" && remaining.length === 0) {
      this.markSeatDown(seat);
    } else if (this.loadRoom()) {
      this.sendLobby(this.loadRoom());
    }
    if (code >= 1000 && code < 5000 && [1004, 1005, 1006, 1015, 4000, 4001].indexOf(code) < 0) {
      try {
        ws.close(code, reason);
      } catch (err) {
        // Already closed.
      }
    }
  }

  async alarm() {
    this.ensureSql();
    const room = this.loadRoom();
    if (!room) {
      return;
    }
    const now = Date.now();
    const idle = now - (room.lastActive || room.createdAt) >= TankCubes.config.IDLE_DELETE_MS;
    const endedOld =
      room.phase === "ended" && room.endedAt && now - room.endedAt >= TankCubes.config.END_DELETE_MS;
    if (idle || endedOld) {
      this.stopTicker();
      const sockets = this.ctx.getWebSockets();
      for (let i = 0; i < sockets.length; i += 1) {
        try {
          sockets[i].close(1000, "Room closed");
        } catch (err) {
          // Ignore close races.
        }
      }
      await this.ctx.storage.deleteAll();
      this.sqlReady = false;
      return;
    }
    if (room.phase === "playing" && this.world && !this.world.mode.ended) {
      this.startTicker();
    }
    this.checkStaleSockets();
    await this.scheduleCleanup(room);
  }
}
