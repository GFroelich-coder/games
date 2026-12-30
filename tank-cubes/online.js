// Online lobby + match client. Talks to tank-cubes-server over WebSocket.
(function () {
  "use strict";

  var TC = window.TankCubes;
  if (!TC || !TC.netConfig || !TC.names || !TC.qr) {
    throw new Error("Load net-config, names, and qr before online.js.");
  }

  var C = TC.config;
  var api = null;
  var ws = null;
  var active = false;
  var role = "";
  var code = "";
  var token = "";
  var seat = -1;
  var host = false;
  var lobby = null;
  var lastSnap = null;
  var prevSnap = null;
  var snapAt = 0;
  var lastSent = { x: 0, y: 0, f: 0, p: 0, at: 0 };
  var stats = { out: 0, in: 0, startedAt: 0 };
  var predicted = null;
  var localName = "";
  var statusText = "";
  var pingTimer = null;
  var reconnectTimer = null;
  var reconnectTries = 0;
  var intentionalClose = false;
  var lastEmojiAt = 0;
  var lastBlockedAt = 0;
  var snapBuf = [];
  var seenEmoji = {};
  var onlineMatch = false;

  function $(id) {
    return document.getElementById(id);
  }

  function storageKey(room) {
    return "tankCubesSeat:" + room;
  }

  function saveToken(room, value) {
    try {
      window.sessionStorage.setItem(storageKey(room), value);
      window.sessionStorage.setItem("tankCubesLastRoom", room);
    } catch (err) {
      // Private mode can block storage.
    }
  }

  function lastRoom() {
    try {
      return window.sessionStorage.getItem("tankCubesLastRoom") || "";
    } catch (err) {
      return "";
    }
  }

  function loadToken(room) {
    try {
      return window.sessionStorage.getItem(storageKey(room)) || "";
    } catch (err) {
      return "";
    }
  }

  function setStatus(text) {
    statusText = text || "";
    var ids = ["online-status", "online-status-join"];
    var i;
    for (i = 0; i < ids.length; i += 1) {
      var el = $(ids[i]);
      if (el) {
        el.textContent = statusText;
      }
    }
  }

  function showPanel(id, on) {
    var panels = ["menu", "setup", "host-panel", "join-panel", "lobby-panel", "how-to", "end-screen"];
    var i;
    if (id) {
      for (i = 0; i < panels.length; i += 1) {
        var el = $(panels[i]);
        if (el) {
          el.hidden = panels[i] !== id;
        }
      }
    } else {
      for (i = 0; i < panels.length; i += 1) {
        if ($(panels[i]) && panels[i] !== "setup") {
          $(panels[i]).hidden = true;
        }
      }
    }
    if (TC.fullscreen && TC.fullscreen.syncButtons) {
      TC.fullscreen.syncButtons();
    }
  }

  function joinUrl(room) {
    return TC.netConfig.joinLink(room);
  }

  function serverHttp() {
    return TC.netConfig.serverUrl();
  }

  async function post(path, body) {
    var res = await fetch(serverHttp() + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body || {})
    });
    var data = {};
    try {
      data = await res.json();
    } catch (err) {
      data = { error: "The game server sent a reply we could not read." };
    }
    if (!res.ok) {
      throw new Error(data.error || "Could not reach the game server.");
    }
    return data;
  }

  function stopPing() {
    if (pingTimer) {
      window.clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function startPing() {
    stopPing();
    pingTimer = window.setInterval(function () {
      send({ t: "ping", n: Date.now() });
    }, C.PING_MS || 15000);
  }

  function scheduleReconnect() {
    if (intentionalClose || !code || !token) {
      return;
    }
    if (reconnectTimer) {
      return;
    }
    reconnectTries += 1;
    setStatus("Reconnecting…");
    reconnectTimer = window.setTimeout(function () {
      reconnectTimer = null;
      reclaimSeat();
    }, Math.min(4000, 400 * reconnectTries));
  }

  async function reclaimSeat() {
    if (!code || !token) {
      return;
    }
    try {
      var data = await post("/rooms/" + code + "/join", { name: localName || "Tank", token: token });
      seat = Number(data.seat);
      host = !!data.host;
      lobby = data.lobby;
      connectSocket();
    } catch (err) {
      scheduleReconnect();
    }
  }

  function connectSocket() {
    intentionalClose = false;
    if (ws) {
      try {
        ws.close();
      } catch (err) {
        // Ignore a stale socket.
      }
    }
    var url = TC.netConfig.wsUrl("/rooms/" + code + "/ws");
    ws = new WebSocket(url);
    ws.addEventListener("open", function (ev) {
      if (ev.target !== ws) {
        return;
      }
      reconnectTries = 0;
      setStatus("Connected.");
      send({ t: "auth", token: token });
      startPing();
      send({ t: "ping", n: Date.now() });
    });
    ws.addEventListener("message", function (ev) {
      if (ev.target !== ws) {
        return;
      }
      stats.in += 1;
      var msg;
      try {
        msg = JSON.parse(ev.data);
      } catch (err) {
        return;
      }
      onMessage(msg);
    });
    ws.addEventListener("close", function (ev) {
      if (ev.target !== ws) {
        return;
      }
      stopPing();
      setStatus("Disconnected from the room.");
      scheduleReconnect();
    });
    ws.addEventListener("error", function (ev) {
      if (ev.target !== ws) {
        return;
      }
      setStatus("Could not keep the online connection.");
    });
  }

  function send(obj) {
    if (!ws || ws.readyState !== 1) {
      return;
    }
    ws.send(JSON.stringify(obj));
    stats.out += 1;
  }

  function onMessage(msg) {
    if (msg.t === "lobby" || msg.t === "hello" || msg.t === "host") {
      lobby = msg.lobby || lobby;
      if (lobby) {
        host = lobby.hostSeat === seat;
      }
      if (lobby && lobby.phase === "lobby") {
        active = false;
        if (api && api.setPlaying) {
          api.setPlaying(false);
        }
        TC.hud.showEnd(false);
        TC.hud.showHud(false);
        renderLobby();
      } else if (!active) {
        renderLobby();
      } else {
        renderMatchHost();
      }
      return;
    }
    if (msg.t === "start") {
      lobby = msg.lobby || lobby;
      if (lobby) {
        host = lobby.hostSeat === seat;
      }
      beginMatch(msg.snap);
      renderMatchHost();
      return;
    }
    if (msg.t === "e") {
      showEmoji(msg.seat, msg.e);
      return;
    }
    if (msg.t === "pong") {
      return;
    }
    if (msg.t === "snap") {
      prevSnap = lastSnap;
      lastSnap = msg.snap;
      snapAt = performance.now();
      snapBuf.push({ at: snapAt, snap: msg.snap });
      if (snapBuf.length > 10) {
        snapBuf.shift();
      }
      return;
    }
    if (msg.t === "end") {
      prevSnap = lastSnap;
      lastSnap = msg.snap;
      finishFromSnap(msg.snap, msg.lobby);
      return;
    }
    if (msg.t === "kicked") {
      setStatus("The host removed you from this room.");
      leaveToMenu();
      TC.hud.showEnd(false);
      TC.hud.showHud(false);
      TC.hud.showMenu(true);
      var menuStatus = $("menu-status");
      if (menuStatus) {
        menuStatus.hidden = false;
        menuStatus.textContent = "The host removed you from this room.";
      }
      return;
    }
    if (msg.t === "err") {
      setStatus(msg.error || "The server refused that action.");
    }
  }

  function leaveToMenu() {
    intentionalClose = true;
    stopPing();
    if (ws) {
      try {
        ws.close();
      } catch (err) {
        // Ignore close races.
      }
    }
    active = false;
    onlineMatch = false;
    code = "";
    token = "";
    seat = -1;
    host = false;
    lobby = null;
    var emojiToggle = $("emoji-toggle");
    if (emojiToggle) {
      emojiToggle.hidden = true;
    }
    var emojiBar = $("emoji-bar");
    if (emojiBar) {
      emojiBar.hidden = true;
    }
    if (api && api.setPlaying) {
      api.setPlaying(false);
    }
  }

  function renderMatchHost() {
    var box = $("match-host");
    if (!box) {
      return;
    }
    box.innerHTML = "";
    if (!host || !lobby || !active) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    var i;
    for (i = 0; i < lobby.seats.length; i += 1) {
      var s = lobby.seats[i];
      if (s.isBot || s.seat === seat) {
        continue;
      }
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "primary";
      btn.textContent = "Remove " + (s.name || s.colorName || "player");
      btn.setAttribute("data-kick", String(s.seat));
      box.appendChild(btn);
    }
  }

  function fillHostBotRows(count) {
    var wrap = $("lobby-bot-levels");
    if (!wrap) {
      return;
    }
    wrap.innerHTML = "";
    var i;
    for (i = 0; i < count; i += 1) {
      var row = document.createElement("label");
      row.className = "bot-row";
      row.innerHTML =
        "<span>Bot " +
        (i + 1) +
        '</span><select data-lobby-bot="' +
        i +
        '"><option value="easy" selected>Easy</option>' +
        '<option value="medium" disabled>Medium (Coming soon)</option>' +
        '<option value="hard" disabled>Hard (Coming soon)</option>' +
        '<option value="expert" disabled>Expert (Coming soon)</option></select>';
      wrap.appendChild(row);
    }
  }

  function renderLobby() {
    if (!lobby) {
      return;
    }
    showPanel("lobby-panel", true);
    $("lobby-code").textContent = lobby.code;
    $("lobby-link").textContent = joinUrl(lobby.code);
    var canvas = $("lobby-qr");
    if (canvas) {
      TC.qr.draw(canvas, joinUrl(lobby.code), 4);
    }
    var list = $("lobby-seats");
    list.innerHTML = "";
    var i;
    for (i = 0; i < lobby.seats.length; i += 1) {
      var s = lobby.seats[i];
      var li = document.createElement("li");
      var swatch = document.createElement("span");
      swatch.className = "seat-swatch";
      swatch.style.background = "#" + TC.palette.tanks[s.colorIndex].fill.toString(16).padStart(6, "0");
      li.appendChild(swatch);
      var label = (s.name || s.colorName || "Tank") + (s.isBot ? " · " + (s.botLevel || "easy") : "") + (s.host ? " · host" : "");
      li.appendChild(document.createTextNode(label));
      if (host && !s.isBot && s.seat !== seat) {
        var kick = document.createElement("button");
        kick.type = "button";
        kick.className = "primary";
        kick.textContent = "Remove";
        kick.setAttribute("data-kick", String(s.seat));
        li.appendChild(kick);
      }
      list.appendChild(li);
    }
    var hostBox = $("lobby-host");
    hostBox.hidden = !host;
    $("lobby-wait").hidden = host;
    var mapChoice = (lobby.settings && lobby.settings.mapId) || "classic";
    var mapView = $("lobby-map-view");
    if (mapView) {
      mapView.textContent = "Map: " + (TC.maps ? TC.maps.choiceName(mapChoice) : "Classic Rooms");
      mapView.hidden = host;
    }
    if (host) {
      if (TC.hud && TC.hud.fillMapPicker) {
        TC.hud.fillMapPicker("lobby-map-choices", "lobby-map", "lobby-map-name", mapChoice, function () {
          sendHostSettings();
        });
      }
      $("lobby-bots").value = String(lobby.settings.bots || 0);
      $("lobby-bots-label").textContent = String(lobby.settings.bots || 0);
      $("lobby-kid").checked = !!lobby.settings.kidSafe;
      $("lobby-ff").checked = !!lobby.settings.friendlyFire;
      if ($("lobby-lock")) {
        $("lobby-lock").checked = !!lobby.settings.locked;
      }
      var minutes = String(lobby.settings.minutes || 3);
      var radios = document.querySelectorAll('input[name="lobby-time"]');
      for (i = 0; i < radios.length; i += 1) {
        radios[i].checked = radios[i].value === minutes;
      }
      fillHostBotRows(Number(lobby.settings.bots) || 0);
      var selects = document.querySelectorAll("#lobby-bot-levels select");
      for (i = 0; i < selects.length; i += 1) {
        selects[i].value = (lobby.settings.levels && lobby.settings.levels[i]) || "easy";
      }
    }
  }

  function readHostSettings() {
    var minutes = 3;
    var picked = document.querySelector('input[name="lobby-time"]:checked');
    if (picked) {
      minutes = Number(picked.value) || 3;
    }
    var levels = [];
    var selects = document.querySelectorAll("#lobby-bot-levels select");
    var i;
    for (i = 0; i < selects.length; i += 1) {
      levels.push(selects[i].value || "easy");
    }
    return {
      t: "cfg",
      minutes: minutes,
      bots: Number($("lobby-bots").value) || 0,
      levels: levels,
      kidSafe: $("lobby-kid").checked,
      friendlyFire: $("lobby-ff").checked,
      locked: $("lobby-lock") ? $("lobby-lock").checked : false,
      mode: "timed",
      mapId: $("lobby-map") && TC.maps.validChoice($("lobby-map").value) ? $("lobby-map").value : "classic"
    };
  }

  function sendHostSettings() {
    if (!host) {
      return;
    }
    send(readHostSettings());
  }

  async function hostRoom() {
    var checked = TC.names.validate($("host-name").value);
    if (!checked.ok) {
      setStatus(checked.error);
      return;
    }
    localName = checked.name;
    setStatus("Making a room…");
    try {
      var data = await post("/rooms", { name: localName, test: TC.netConfig.queryParam("test") === "1" });
      code = data.code;
      token = data.token;
      seat = Number(data.seat);
      host = true;
      lobby = data.lobby;
      saveToken(code, token);
      stats = { out: 0, in: 0, startedAt: Date.now() };
      connectSocket();
      renderLobby();
    } catch (err) {
      setStatus(err.message || "Could not host a room.");
    }
  }

  async function joinRoom() {
    var checked = TC.names.validate($("join-name").value);
    if (!checked.ok) {
      setStatus(checked.error);
      return;
    }
    var room = String($("join-code").value || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (!/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/.test(room)) {
      setStatus("Room codes are 6 letters or numbers. Check the code and try again.");
      return;
    }
    localName = checked.name;
    setStatus("Joining…");
    try {
      var saved = loadToken(room);
      var data = await post("/rooms/" + room + "/join", { name: localName, token: saved });
      code = data.code;
      token = data.token;
      seat = Number(data.seat);
      host = !!data.host;
      lobby = data.lobby;
      saveToken(code, token);
      stats = { out: 0, in: 0, startedAt: Date.now() };
      connectSocket();
      renderLobby();
    } catch (err) {
      setStatus(err.message || "Could not join that room.");
    }
  }

  function tankFromSnap(row) {
    return {
      id: row[0],
      x: row[1],
      y: row[2],
      angle: row[3],
      ammo: row[4],
      hitsTaken: row[5],
      knockouts: row[6],
      timesKnockedOut: row[7],
      flags: row[8],
      stored: row[9] || null,
      specialKind: row[10] || null,
      specialMs: row[11] || 0,
      colorIndex: row[12],
      name: row[13],
      speedMs: row[14],
      invisMs: row[15],
      freezeMs: row[16],
      knockoutMs: row[17],
      stunMs: row[18],
      volleys: row[19],
      flashMs: row[20]
    };
  }

  function applyTankSnap(tank, data, isLocal) {
    tank.x = data.x;
    tank.y = data.y;
    tank.angle = data.angle;
    tank.ammo = data.ammo;
    tank.hitsTaken = data.hitsTaken;
    tank.knockouts = data.knockouts;
    tank.timesKnockedOut = data.timesKnockedOut;
    tank.alive = !!(data.flags & 1);
    tank.powerShield = !!(data.flags & 4);
    tank.shieldMs = data.flags & 2 && !tank.powerShield ? 1 : 0;
    tank.invisMs = data.flags & 8 ? 1 : 0;
    tank.freezeMs = data.flags & 16 ? 1 : 0;
    tank.speedMs = data.flags & 32 ? 1 : 0;
    tank.stored = data.stored;
    tank.specialKind = data.specialKind;
    tank.specialMs = data.specialMs;
    if (typeof data.speedMs === "number") {
      tank.speedMs = data.speedMs;
    }
    if (typeof data.invisMs === "number") {
      tank.invisMs = data.invisMs;
    }
    if (typeof data.freezeMs === "number") {
      tank.freezeMs = data.freezeMs;
    }
    if (typeof data.knockoutMs === "number") {
      tank.knockoutMs = data.knockoutMs;
    }
    if (typeof data.stunMs === "number") {
      tank.stunMs = data.stunMs;
    }
    if (typeof data.volleys === "number") {
      tank.volleys = data.volleys;
    }
    if (typeof data.flashMs === "number") {
      tank.flashMs = data.flashMs;
    } else if (data.hitsTaken > (tank._seenHits || 0) && (data.flags & 1)) {
      tank.flashMs = 180;
      tank.shakeMs = 180;
    }
    tank._seenHits = data.hitsTaken;
    tank.isPlayer = !!isLocal;
    tank.name = data.name;
    tank.colorIndex = data.colorIndex;
    tank.colorName = TC.palette.tanks[data.colorIndex].name;
    tank.isBot = !!(data.flags & 64);
    tank.reconnecting = !!(data.flags & 128);
    tank.takeover = tank.reconnecting;
  }

  function ensureSprite(scene, tank) {
    if (tank.sprite) {
      return;
    }
    tank.sprite = scene.add.image(tank.x, tank.y, TC.textures.tankKey(tank.colorIndex));
    tank.sprite.setDepth(10);
    tank.shieldSprite = scene.add.image(tank.x, tank.y, "shield-ring");
    tank.shieldSprite.setDepth(11);
    tank.shieldSprite.setVisible(false);
  }

  function beginMatch(snap) {
    var scene = api.scene();
    api.clearWorld();
    showPanel(null);
    TC.hud.showMenu(false);
    TC.hud.showSetup(false);
    TC.hud.showLobby(false);
    TC.hud.showHud(true);
    TC.hud.showEnd(false);
    var emojiBar = $("emoji-bar");
    if (emojiBar) {
      emojiBar.hidden = true;
    }
    var emojiToggle = $("emoji-toggle");
    if (emojiToggle) {
      emojiToggle.hidden = false;
    }
    var pauseBtn = $("pause-btn");
    if (pauseBtn) {
      pauseBtn.hidden = true;
    }
    if (TC.polish && TC.polish.clearFeed) {
      TC.polish.clearFeed();
    }
    var emojiLayer = $("emoji-layer");
    if (emojiLayer) {
      emojiLayer.hidden = false;
    }
    active = true;
    onlineMatch = true;
    api.setPlaying(true);
    api.setEnded(false);

    var mapId = (snap && snap.mapId) || (lobby && lobby.settings && (lobby.settings.playMapId || lobby.settings.mapId)) || "classic";
    if (TC.maps) {
      mapId = TC.maps.resolve(mapId);
    }
    var map = TC.map.build(mapId);
    TC.map.draw(scene, map);
    scene.cameras.main.setBounds(0, 0, map.widthPx, map.heightPx);
    scene.cameras.main.setBackgroundColor(0x07090e);

    var world = {
      map: map,
      tanks: [],
      bullets: [],
      pickups: TC.pickups.placeForMap(scene, map),
      mysteries: [],
      traps: [],
      spawns: [],
      mode: TC.modes.createTimed(lobby && lobby.settings ? lobby.settings.minutes : 3, true),
      playerAreaId: null,
      scene: scene
    };

    var i;
    for (i = 0; i < snap.tanks.length; i += 1) {
      var data = tankFromSnap(snap.tanks[i]);
      var tank = TC.tank.create(scene, {
        id: data.id,
        name: data.name,
        isPlayer: data.id === seat,
        isBot: !!(data.flags & 64),
        colorIndex: data.colorIndex,
        homeRoomId: snap.homes && snap.homes[i] ? snap.homes[i][1] : "h0",
        x: data.x,
        y: data.y
      });
      applyTankSnap(tank, data, data.id === seat);
      world.tanks.push(tank);
    }
    for (i = 0; i < world.tanks.length; i += 1) {
      var home = TC.map.roomById(map, world.tanks[i].homeRoomId);
      var at = home ? TC.map.roomCenter(home) : { x: world.tanks[i].x, y: world.tanks[i].y };
      var marker = scene.add.image(at.x, at.y, TC.textures.spawnKey(world.tanks[i].colorIndex));
      marker.setDepth(2);
      world.spawns.push({
        tankId: world.tanks[i].id,
        colorIndex: world.tanks[i].colorIndex,
        color: TC.palette.tanks[world.tanks[i].colorIndex].fill,
        x: at.x,
        y: at.y,
        pulseMs: 0,
        sprite: marker
      });
    }
    if (snap.mysteries) {
      for (i = 0; i < snap.mysteries.length; i += 1) {
        var m = snap.mysteries[i];
        var cube = {
          id: m[0],
          kind: "mystery",
          x: m[1],
          y: m[2],
          active: !!m[3],
          respawnMs: 0,
          sprite: scene.add.image(m[1], m[2], "pickup-mystery")
        };
        cube.sprite.setDepth(6);
        cube.sprite.setVisible(cube.active);
        world.mysteries.push(cube);
      }
    }
    api.setWorld(world);
    lastSnap = snap;
    prevSnap = snap;
    snapAt = performance.now();
    snapBuf = [{ at: snapAt, snap: snap }];
    predicted = null;
    var me = localTank(world);
    if (me) {
      TC.vision.fitCamera(scene, me, map);
    }
    stats.startedAt = Date.now();
  }

  function localTank(world) {
    var i;
    if (!world) {
      return null;
    }
    for (i = 0; i < world.tanks.length; i += 1) {
      if (world.tanks[i].id === seat || world.tanks[i].isPlayer) {
        return world.tanks[i];
      }
    }
    return null;
  }

  function sampleRemote(now) {
    var target = now - 100;
    if (snapBuf.length < 2) {
      return { snap: lastSnap, prev: prevSnap, alpha: 1 };
    }
    var i;
    for (i = 1; i < snapBuf.length; i += 1) {
      if (snapBuf[i].at >= target) {
        var prev = snapBuf[i - 1];
        var next = snapBuf[i];
        var span = Math.max(1, next.at - prev.at);
        return {
          prev: prev.snap,
          snap: next.snap,
          alpha: Math.max(0, Math.min(1, (target - prev.at) / span))
        };
      }
    }
    return { prev: prevSnap, snap: lastSnap, alpha: 1 };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function applySnapshotVisual(world, snap, alpha, prevOverride, latestSnap) {
    if (!world || !snap) {
      return;
    }
    var i;
    var byId = {};
    for (i = 0; i < snap.tanks.length; i += 1) {
      byId[snap.tanks[i][0]] = tankFromSnap(snap.tanks[i]);
    }
    var prevById = {};
    var prevSource = prevOverride || prevSnap;
    if (prevSource && prevSource.tanks) {
      for (i = 0; i < prevSource.tanks.length; i += 1) {
        prevById[prevSource.tanks[i][0]] = tankFromSnap(prevSource.tanks[i]);
      }
    }
    for (i = 0; i < world.tanks.length; i += 1) {
      var tank = world.tanks[i];
      var data = byId[tank.id];
      if (tank.id === seat && latestSnap && latestSnap.tanks) {
        var li;
        for (li = 0; li < latestSnap.tanks.length; li += 1) {
          if (latestSnap.tanks[li][0] === seat) {
            data = tankFromSnap(latestSnap.tanks[li]);
            break;
          }
        }
      }
      if (!data) {
        continue;
      }
      var prev = prevById[tank.id] || data;
      if (tank.id === seat && predicted) {
        var errX = data.x - predicted.x;
        var errY = data.y - predicted.y;
        var err = Math.sqrt(errX * errX + errY * errY);
        if (err > 56) {
          predicted.x = data.x;
          predicted.y = data.y;
        } else {
          predicted.x += errX * 0.18;
          predicted.y += errY * 0.18;
        }
        tank.x = predicted.x;
        tank.y = predicted.y;
        tank.angle = data.angle;
      } else {
        tank.x = lerp(prev.x, data.x, alpha);
        tank.y = lerp(prev.y, data.y, alpha);
        tank.angle = data.angle;
      }
      applyTankSnap(tank, data, tank.id === seat);
    }

    world.mode.remainingMs = snap.tm;
    world.mode.ended = !!snap.ended;

    for (i = world.bullets.length - 1; i >= 0; i -= 1) {
      TC.bullets.destroy(world.bullets[i]);
    }
    world.bullets = [];
    for (i = 0; i < snap.bullets.length; i += 1) {
      var b = snap.bullets[i];
      var owner = null;
      var t;
      for (t = 0; t < world.tanks.length; t += 1) {
        if (world.tanks[t].id === b[0]) {
          owner = world.tanks[t];
        }
      }
      var bx = b[1];
      var by = b[2];
      if (prevSource && prevSource.bullets) {
        var best = null;
        var bestD = 80 * 80;
        var pb;
        for (pb = 0; pb < prevSource.bullets.length; pb += 1) {
          var prevB = prevSource.bullets[pb];
          if (prevB[0] !== b[0]) {
            continue;
          }
          var ddx = prevB[1] - b[1];
          var ddy = prevB[2] - b[2];
          var dd = ddx * ddx + ddy * ddy;
          if (dd < bestD) {
            bestD = dd;
            best = prevB;
          }
        }
        if (best) {
          bx = lerp(best[1], b[1], alpha);
          by = lerp(best[2], b[2], alpha);
        }
      }
      var colorIndex = owner ? owner.colorIndex : 0;
      var sprite = world.scene.add.image(bx, by, TC.textures.bulletKey(colorIndex));
      sprite.setDepth(9);
      sprite.setRotation(Math.atan2(b[4], b[3]));
      world.bullets.push({
        ownerId: b[0],
        colorIndex: colorIndex,
        x: b[1],
        y: b[2],
        vx: b[3],
        vy: b[4],
        kind: b[5],
        bounces: b[6],
        radius: b[7],
        alive: true,
        sprite: sprite
      });
    }

    if (snap.pickups) {
      for (i = 0; i < world.pickups.length && i < snap.pickups.length; i += 1) {
        world.pickups[i].active = !!snap.pickups[i][1];
      }
    }
    if (snap.mysteries) {
      for (i = 0; i < snap.mysteries.length; i += 1) {
        var ms = snap.mysteries[i];
        if (!world.mysteries[i]) {
          continue;
        }
        world.mysteries[i].x = ms[1];
        world.mysteries[i].y = ms[2];
        world.mysteries[i].active = !!ms[3];
        if (world.mysteries[i].sprite) {
          world.mysteries[i].sprite.setPosition(ms[1], ms[2]);
          world.mysteries[i].sprite.setVisible(!!ms[3]);
        }
      }
    }
  }

  function maybeSendInput(input) {
    var now = Date.now();
    var x = Math.round((input.moveX || 0) * 100) / 100;
    var y = Math.round((input.moveY || 0) * 100) / 100;
    var f = input.fire ? 1 : 0;
    var p = input.usePower ? 1 : 0;
    var changed = x !== lastSent.x || y !== lastSent.y || f !== lastSent.f || p !== lastSent.p;
    var due = now - lastSent.at >= 250;
    var minGap = 1000 / C.NET_INPUT_HZ;
    if (!changed && !due) {
      return;
    }
    if (now - lastSent.at < minGap && !p) {
      return;
    }
    send({ t: "i", x: x, y: y, f: f, p: p });
    lastSent = { x: x, y: y, f: f, p: p && 0, at: now };
  }

  function frame(scene, dt) {
    var world = api.getWorld();
    if (!world || !active) {
      return;
    }
    var input = TC.input.read();
    maybeSendInput(input);
    var me = localTank(world);
    if (me && me.alive) {
      if (!predicted) {
        predicted = { x: me.x, y: me.y };
      }
      var copy = {
        alive: true,
        x: predicted.x,
        y: predicted.y,
        angle: me.angle,
        speedMs: me.speedMs,
        freezeMs: me.freezeMs,
        stunMs: me.stunMs,
        moving: false,
        treadMs: me.treadMs || 0
      };
      TC.tank.drive(copy, world.map, input.moveX, input.moveY, dt);
      predicted.x = copy.x;
      predicted.y = copy.y;
      me.x = predicted.x;
      me.y = predicted.y;
    }
    var sampled = sampleRemote(performance.now());
    applySnapshotVisual(world, sampled.snap || lastSnap, sampled.alpha, sampled.prev, lastSnap);
    var player = localTank(world);
    if (player && player.sprite && scene.cameras.main._follow !== player.sprite) {
      TC.vision.fitCamera(scene, player, world.map);
    }
    TC.powerups.syncTraps(world.traps, player);
    api.tickSpawns(dt * 1000);
    world.playerAreaId = TC.vision.apply(scene, world.map, player, world.tanks, world.bullets, world.pickups);
    if (player) {
      player.volleys = typeof player.volleys === "number" ? player.volleys : 0;
    }
    playOnlineFx(world, lastSnap);
    if (player && input.fire && (player.stunMs > 0 || (player.volleys || 0) >= (C.MAX_VOLLEYS || 2))) {
      var nowBlock = Date.now();
      if (nowBlock - lastBlockedAt > 220) {
        TC.audio.blocked();
        lastBlockedAt = nowBlock;
      }
    }
    if (player && player.alive && player.ammo >= C.MAX_AMMO && world.pickups) {
      var pi;
      for (pi = 0; pi < world.pickups.length; pi += 1) {
        if (TC.pickups.overlaps(world.pickups[pi], player)) {
          TC.hud.showAmmoFull(scene, player.x, player.y);
          break;
        }
      }
    }
    TC.hud.updateHud(player, world.tanks, world.mode);
    if (TC.polish && TC.polish.frame) {
      TC.polish.frame(world, player);
    }
  }

  function playOnlineFx(world, snap) {
    if (!world || !snap) {
      return;
    }
    world.seenFx = world.seenFx || {};
    var fx = snap.fx || [];
    var i;
    var live = {};
    for (i = 0; i < fx.length; i += 1) {
      var row = fx[i];
      var key = row[0] + ":" + row[1] + ":" + row[2];
      live[key] = true;
      if (!world.seenFx[key]) {
        world.seenFx[key] = true;
        if (TC.polish && TC.polish.boom) {
          TC.polish.boom(world.scene, row[1], row[2], row[3]);
        }
      }
    }
    var seen;
    for (seen in world.seenFx) {
      if (!live[seen]) {
        delete world.seenFx[seen];
      }
    }
    for (i = 0; i < world.tanks.length; i += 1) {
      var tank = world.tanks[i];
      if (tank.flashMs > 0) {
        tank.flashMs = Math.max(0, tank.flashMs - 16);
      }
      if (tank.shakeMs > 0) {
        tank.shakeMs = Math.max(0, tank.shakeMs - 16);
      }
    }
  }

  function sendEmoji(emoji) {
    var now = Date.now();
    if (now - lastEmojiAt < (C.EMOJI_GAP_MS || 2000)) {
      return false;
    }
    lastEmojiAt = now;
    send({ t: "e", e: emoji });
    return true;
  }

  function showEmoji(fromSeat, emoji) {
    var world = api && api.getWorld ? api.getWorld() : null;
    var layer = $("emoji-layer");
    if (!world || !layer || !world.scene) {
      seenEmoji[fromSeat] = emoji;
      return;
    }
    var tank = null;
    var i;
    for (i = 0; i < world.tanks.length; i += 1) {
      if (world.tanks[i].id === fromSeat) {
        tank = world.tanks[i];
      }
    }
    if (!tank) {
      return;
    }
    var cam = world.scene.cameras.main;
    var el = document.createElement("div");
    el.className = "emoji-pop";
    el.textContent = emoji;
    el.style.left = Math.round((tank.x - cam.worldView.x) * cam.zoom) + "px";
    el.style.top = Math.round((tank.y - cam.worldView.y) * cam.zoom) + "px";
    layer.appendChild(el);
    seenEmoji[fromSeat] = emoji;
    window.setTimeout(function () {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, 1400);
  }

  function finishFromSnap(snap, lobbyMsg) {
    var world = api.getWorld();
    if (world && snap) {
      applySnapshotVisual(world, snap, 1);
    }
    active = false;
    api.setPlaying(false);
    api.setEnded(true);
    var emojiBar = $("emoji-bar");
    if (emojiBar) {
      emojiBar.hidden = true;
    }
    var emojiToggle = $("emoji-toggle");
    if (emojiToggle) {
      emojiToggle.hidden = true;
    }
    TC.audio.timeUp();
    if (world) {
      TC.hud.renderEnd(world.tanks, localTank(world));
    }
    lobby = lobbyMsg || lobby;
  }

  function clearLegacyTokens() {
    try {
      var doomed = [];
      var i;
      for (i = 0; i < window.localStorage.length; i += 1) {
        var key = window.localStorage.key(i);
        if (key === "tankCubesLastRoom" || (key && key.indexOf("tankCubesSeat:") === 0)) {
          doomed.push(key);
        }
      }
      for (i = 0; i < doomed.length; i += 1) {
        window.localStorage.removeItem(doomed[i]);
      }
    } catch (err) {
      // Private mode can block storage.
    }
  }

  function bindUi() {
    clearLegacyTokens();
    $("menu-solo").addEventListener("click", function () {
      TC.audio.unlock();
      TC.audio.ui();
      TC.hud.showMenu(false);
      TC.hud.showSetup(true);
    });
    $("menu-host").addEventListener("click", function () {
      TC.audio.unlock();
      TC.audio.ui();
      showPanel("host-panel", true);
      setStatus("");
    });
    $("menu-join").addEventListener("click", function () {
      TC.audio.unlock();
      TC.audio.ui();
      showPanel("join-panel", true);
      setStatus("");
    });
    $("host-go").addEventListener("click", function () {
      TC.audio.ui();
      hostRoom();
    });
    $("join-go").addEventListener("click", function () {
      TC.audio.ui();
      joinRoom();
    });
    $("host-back").addEventListener("click", function () {
      showPanel("menu", true);
    });
    $("join-back").addEventListener("click", function () {
      showPanel("menu", true);
    });
    $("lobby-bots").addEventListener("input", function () {
      $("lobby-bots-label").textContent = $("lobby-bots").value;
      fillHostBotRows(Number($("lobby-bots").value) || 0);
      sendHostSettings();
    });
    $("lobby-host").addEventListener("change", function () {
      sendHostSettings();
    });
    $("lobby-start").addEventListener("click", function () {
      sendHostSettings();
      send({ t: "start" });
    });
    var copyBtn = $("lobby-copy");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var link = lobby && lobby.code ? joinUrl(lobby.code) : "";
        var status = $("lobby-copy-status");
        function done(ok) {
          if (status) {
            status.hidden = false;
            status.textContent = ok ? "Invite link copied." : link;
          }
        }
        if (link && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(function () {
            done(true);
          }).catch(function () {
            done(false);
          });
        } else {
          done(false);
        }
      });
    }
    var leaveBtn = $("lobby-leave");
    if (leaveBtn) {
      leaveBtn.addEventListener("click", function () {
        leaveToMenu();
        showPanel("menu", true);
        TC.hud.showMenu(true);
      });
    }
    var emojiBar = $("emoji-bar");
    if (emojiBar) {
      emojiBar.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button[data-emoji]");
        if (!btn) {
          return;
        }
        sendEmoji(btn.getAttribute("data-emoji"));
      });
    }
    if (!TC.netConfig.onlineReady()) {
      $("menu-host").hidden = true;
      $("menu-join").hidden = true;
      var note = $("online-offline-note");
      if (note) {
        note.hidden = false;
      }
    }
    if (TC.netConfig.redirectHttp && TC.netConfig.redirectHttp()) {
      return;
    }
    var joinCode = (TC.netConfig.consumeJoinCode && TC.netConfig.consumeJoinCode()) || lastRoom();
    var saved = joinCode ? loadToken(String(joinCode).toUpperCase()) : "";
    if (joinCode && TC.netConfig.consumeJoinCode) {
      $("join-code").value = String(joinCode).toUpperCase();
      if (!saved) {
        showPanel("join-panel", true);
      }
    }
    function onKickClick(ev) {
      var btn = ev.target.closest("button[data-kick]");
      if (!btn || !host) {
        return;
      }
      send({ t: "kick", seat: Number(btn.getAttribute("data-kick")) });
    }
    var seatList = $("lobby-seats");
    if (seatList) {
      seatList.addEventListener("click", onKickClick);
    }
    var matchHost = $("match-host");
    if (matchHost) {
      matchHost.addEventListener("click", onKickClick);
    }
    if (saved && joinCode && TC.netConfig.onlineReady()) {
      code = String(joinCode).toUpperCase();
      token = saved;
      reclaimSeat();
    }
    if (TC.netConfig.queryParam("test") === "1") {
      var extra = $("lobby-time-1");
      if (extra) {
        extra.hidden = false;
      }
    }
  }

  TC.online = {
    bind: function (hooks) {
      api = hooks;
      bindUi();
    },
    isActive: function () {
      return active;
    },
    localTank: function (world) {
      return localTank(world || (api && api.getWorld && api.getWorld()));
    },
    frame: frame,
    lobby: function () {
      return lobby;
    },
    session: function () {
      return {
        code: code,
        seat: seat,
        host: host,
        token: token,
        status: statusText,
        active: active
      };
    },
    stats: function () {
      var elapsed = Math.max(0.001, (Date.now() - (stats.startedAt || Date.now())) / 1000);
      return {
        out: stats.out,
        in: stats.in,
        seconds: elapsed,
        outPerSec: stats.out / elapsed,
        inPerSec: stats.in / elapsed
      };
    },
    sendInput: function (input) {
      maybeSendInput(input || { moveX: 0, moveY: 0, fire: false, usePower: false });
    },
    debug: function (msg) {
      send(msg);
    },
    sendEmoji: sendEmoji,
    disconnect: function () {
      intentionalClose = true;
      stopPing();
      if (ws) {
        try {
          ws.close();
        } catch (err) {
          // Ignore close races in tests.
        }
      }
    },
    reconnectNow: function () {
      intentionalClose = false;
      return reclaimSeat();
    },
    emojiState: function () {
      return seenEmoji;
    },
    hostRoom: hostRoom,
    joinRoom: joinRoom,
    showPanel: showPanel,
    isOnlineSession: function () {
      return !!(code && token);
    },
    wasOnlineMatch: function () {
      return onlineMatch;
    },
    rematch: function () {
      if (host) {
        send({ t: "lobby" });
      } else {
        leaveToMenu();
      }
    },
    leaveToMenu: leaveToMenu,
    kickSeat: function (target) {
      send({ t: "kick", seat: target });
    }
  };

  TC.hud = TC.hud || {};
})();
