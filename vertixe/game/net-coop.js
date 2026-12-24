// Separate-device 2-Player co-op. PeerJS loads only after Host or Join is
// clicked, so 1-Player and local couch co-op stay fully offline.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var PEER_SRC = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
  // SHA-384 of the exact pinned peerjs@1.5.4 file (verified 2026-12-24).
  var PEER_SRI = "sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR";
  var CODE_LEN = 6;
  var SHARE_NOTE = "Only share room codes with people you know.";
  var PREFIX = "vxcoop";
  var LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

  var peer = null;
  var conn = null;
  var role = "";
  var code = "";
  var status = "idle";
  var statusText = "";
  var loading = false;
  var loadWaiters = [];
  var lastError = "";
  var inbox = [];
  var onMessage = null;
  var onStatus = null;
  var simOutbox = [];
  var simulated = false;
  var channel = null;

  function setStatus(next, text) {
    status = next;
    statusText = text || "";
    if (typeof onStatus === "function") {
      try {
        onStatus(status, statusText);
      } catch (err) {
        // Title UI can ignore a status paint error.
      }
    }
  }

  // Cryptographically strong index in [0, max) with rejection sampling so
  // every letter is equally likely. Falls back to Math.random only if the
  // browser has no crypto.getRandomValues (very old browsers).
  function randomIndex(max) {
    var c = window.crypto || window.msCrypto;
    var buf;
    var limit;
    if (c && typeof c.getRandomValues === "function") {
      buf = new Uint8Array(1);
      limit = 256 - (256 % max);
      do {
        c.getRandomValues(buf);
      } while (buf[0] >= limit);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function makeCode() {
    var out = "";
    var i;
    for (i = 0; i < CODE_LEN; i += 1) {
      out += LETTERS.charAt(randomIndex(LETTERS.length));
    }
    return out;
  }

  function cleanCode(raw) {
    return String(raw || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE_LEN);
  }

  function peerId(room) {
    return PREFIX + room;
  }

  function flushWaiters(ok) {
    var list = loadWaiters.slice();
    loadWaiters = [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      list[i](ok);
    }
  }

  function loadPeer(done) {
    if (typeof window.Peer === "function") {
      done(true);
      return;
    }
    loadWaiters.push(done);
    if (loading) {
      return;
    }
    loading = true;
    var script = document.createElement("script");
    script.src = PEER_SRC;
    script.integrity = PEER_SRI;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.onload = function () {
      loading = false;
      flushWaiters(typeof window.Peer === "function");
    };
    script.onerror = function () {
      loading = false;
      lastError = "Could not load online co-op.";
      flushWaiters(false);
    };
    document.head.appendChild(script);
  }

  function closeConn() {
    if (conn) {
      try {
        conn.close();
      } catch (err) {
        // Closing a dropped link is fine.
      }
    }
    conn = null;
  }

  function closeChannel() {
    if (channel) {
      try {
        channel.close();
      } catch (err) {
        // Closing a loopback channel is fine.
      }
    }
    channel = null;
  }

  function destroyPeer() {
    closeConn();
    closeChannel();
    if (peer) {
      try {
        peer.destroy();
      } catch (err) {
        // Destroying a closed peer is fine.
      }
    }
    peer = null;
  }

  function bindConn(next) {
    conn = next;
    conn.on("open", function () {
      setStatus("connected", "Connected!");
    });
    conn.on("data", function (data) {
      inbox.push(data);
      if (typeof onMessage === "function") {
        try {
          onMessage(data);
        } catch (err) {
          // A bad packet should not crash the game.
        }
      }
    });
    conn.on("close", function () {
      // Only clear if this is still the active link, so a late close from an
      // older or rejected connection cannot wipe a newer one.
      if (conn === next) {
        conn = null;
        setStatus("disconnected", "Disconnected. Returning to menu.");
      }
    });
    conn.on("error", function () {
      if (conn === next) {
        setStatus("disconnected", "Disconnected. Returning to menu.");
      }
    });
  }

  // Active-guest lock: once Player 2 has a link (connecting or open), any
  // later arrival is turned away instead of replacing the real Player 2.
  // PeerJS 1.5.4 DataConnection exposes boolean .open and .peerConnection
  // (an RTCPeerConnection). RTCPeerConnection uses connectionState strings
  // such as "closed" / "failed", not a .closed boolean.
  function guestSlotTaken() {
    var pc;
    var state;
    var ice;
    if (!conn) {
      return false;
    }
    if (conn.open) {
      return true;
    }
    pc = conn.peerConnection;
    if (pc) {
      state = pc.connectionState;
      if (state === "closed" || state === "failed") {
        return false;
      }
      if (state) {
        return true;
      }
      ice = pc.iceConnectionState;
      if (ice === "closed" || ice === "failed") {
        return false;
      }
      if (ice) {
        return true;
      }
      if (pc.signalingState === "closed") {
        return false;
      }
    }
    // conn is set and not open yet: Player 2 is still connecting.
    return true;
  }

  function rejectIncoming(incoming) {
    function drop() {
      try {
        incoming.close();
      } catch (err) {
        // Closing a rejected link is fine.
      }
    }
    // Drop it now, and again if it finishes opening, so it can never be used.
    drop();
    try {
      incoming.on("open", drop);
      incoming.on("error", function () {});
    } catch (err) {
      // The immediate close above already ran.
    }
  }

  function hostRoom() {
    lastError = "";
    role = "host";
    code = makeCode();
    setStatus("loading", "Waiting for Player 2… " + SHARE_NOTE);
    loadPeer(function (ok) {
      if (!ok) {
        setStatus("error", lastError || "Online co-op is unavailable.");
        return;
      }
      destroyPeer();
      try {
        peer = new window.Peer(peerId(code), { debug: 0 });
      } catch (err) {
        lastError = "Could not host a room.";
        setStatus("error", lastError);
        return;
      }
      peer.on("open", function () {
        setStatus("waiting", "Waiting for Player 2… " + SHARE_NOTE);
      });
      peer.on("connection", function (incoming) {
        if (guestSlotTaken()) {
          rejectIncoming(incoming);
          return;
        }
        bindConn(incoming);
      });
      peer.on("error", function (err) {
        var type = err && err.type ? String(err.type) : "";
        if (type === "unavailable-id") {
          hostRoom();
          return;
        }
        lastError = "Host connection failed.";
        setStatus("error", lastError);
      });
      peer.on("disconnected", function () {
        setStatus("disconnected", "Disconnected. Returning to menu.");
      });
    });
    return code;
  }

  function joinRoom(raw) {
    lastError = "";
    role = "guest";
    code = cleanCode(raw);
    if (code.length !== CODE_LEN) {
      setStatus("error", "Enter a 6-letter room code.");
      return false;
    }
    setStatus("loading", "Connecting…");
    loadPeer(function (ok) {
      if (!ok) {
        setStatus("error", lastError || "Online co-op is unavailable.");
        return;
      }
      destroyPeer();
      try {
        peer = new window.Peer({ debug: 0 });
      } catch (err) {
        lastError = "Could not join that room.";
        setStatus("error", lastError);
        return;
      }
      peer.on("open", function () {
        try {
          bindConn(peer.connect(peerId(code), { reliable: true }));
        } catch (err) {
          lastError = "Could not join that room.";
          setStatus("error", lastError);
        }
      });
      peer.on("error", function () {
        lastError = "Could not join that room.";
        setStatus("error", lastError);
      });
      peer.on("disconnected", function () {
        setStatus("disconnected", "Disconnected. Returning to menu.");
      });
    });
    return true;
  }

  function send(payload) {
    if (!conn || !conn.open) {
      return false;
    }
    try {
      conn.send(payload);
      if (simulated) {
        simOutbox.push(payload);
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  function deliver(payload) {
    inbox.push(payload);
    if (typeof onMessage === "function") {
      try {
        onMessage(payload);
      } catch (err) {
        // A bad packet should not crash the game.
      }
    }
  }

  function simulate(nextRole) {
    lastError = "";
    simulated = true;
    role = nextRole === "guest" ? "guest" : "host";
    if (!code) {
      code = role === "host" ? makeCode() : "TESTXX";
    }
    simOutbox = [];
    conn = {
      open: true,
      send: function () {},
      close: function () {
        conn = null;
      }
    };
    setStatus("connected", "Connected!");
    return code;
  }

  function takeOutbox() {
    var list = simOutbox.slice();
    simOutbox = [];
    return list;
  }

  // Relay links must be encrypted (wss://). Plain ws:// is allowed only for
  // local testing on localhost / 127.0.0.1 / [::1].
  function relayUrlAllowed(url) {
    var text = String(url || "");
    var m = /^(wss?):\/\/(\[[^\]]+\]|[^\/:?#]+)/i.exec(text);
    var scheme;
    var host;
    if (!m) {
      return false;
    }
    scheme = m[1].toLowerCase();
    host = m[2].toLowerCase();
    if (scheme === "wss") {
      return true;
    }
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  }

  function socketLink(nextRole, room, url) {
    lastError = "";
    if (!relayUrlAllowed(url)) {
      lastError = "Relay co-op needs a secure wss:// address.";
      setStatus("error", lastError);
      return "";
    }
    simulated = true;
    role = nextRole === "guest" ? "guest" : "host";
    code = cleanCode(room) || (role === "host" ? makeCode() : "");
    destroyPeer();
    simOutbox = [];
    inbox = [];
    var sock;
    try {
      sock = new WebSocket(url);
    } catch (err) {
      setStatus("error", "Relay co-op is unavailable.");
      return "";
    }
    sock.onopen = function () {
      sock.send(JSON.stringify({ hello: role, room: code }));
      setStatus("connected", "Connected!");
    };
    sock.onmessage = function (event) {
      var payload = event && event.data;
      try {
        payload = JSON.parse(payload);
      } catch (err) {
        return;
      }
      if (payload && payload.t === "bye") {
        setStatus("disconnected", "Disconnected. Returning to menu.");
        return;
      }
      deliver(payload);
    };
    sock.onclose = function () {
      setStatus("disconnected", "Disconnected. Returning to menu.");
    };
    conn = {
      get open() {
        return !!(sock && sock.readyState === 1);
      },
      send: function (payload) {
        if (sock && sock.readyState === 1) {
          sock.send(JSON.stringify(payload));
        }
      },
      close: function () {
        try {
          sock.close();
        } catch (err) {
          // Closing a relay socket is fine.
        }
        conn = null;
      }
    };
    channel = null;
    conn._sock = sock;
    setStatus("loading", "Connecting…");
    return code;
  }

  function loopback(nextRole, room) {
    lastError = "";
    simulated = true;
    role = nextRole === "guest" ? "guest" : "host";
    code = cleanCode(room) || (role === "host" ? makeCode() : "");
    if (code.length !== CODE_LEN) {
      setStatus("error", "Enter a 6-letter room code.");
      return "";
    }
    destroyPeer();
    simOutbox = [];
    inbox = [];
    try {
      channel = new BroadcastChannel("vxcoop-" + code);
    } catch (err) {
      setStatus("error", "Loopback co-op is unavailable.");
      return "";
    }
    channel.onmessage = function (event) {
      var data = event && event.data;
      if (!data || data.from === role) {
        return;
      }
      if (data.payload && data.payload.t === "bye") {
        setStatus("disconnected", "Disconnected. Returning to menu.");
        return;
      }
      deliver(data.payload);
    };
    conn = {
      open: true,
      send: function (payload) {
        if (channel) {
          channel.postMessage({ from: role, payload: payload });
        }
      },
      close: function () {
        closeChannel();
        conn = null;
      }
    };
    setStatus("connected", "Connected!");
    return code;
  }

  function takeInbox() {
    var list = inbox.slice();
    inbox = [];
    return list;
  }

  function disconnect() {
    if (channel && role) {
      try {
        channel.postMessage({ from: role, payload: { t: "bye" } });
      } catch (err) {
        // The other page may already be gone.
      }
    }
    destroyPeer();
    simulated = false;
    simOutbox = [];
    role = "";
    code = "";
    inbox = [];
    setStatus("idle", "");
  }

  VX.netCoop = {
    host: hostRoom,
    join: joinRoom,
    send: send,
    takeInbox: takeInbox,
    deliver: deliver,
    simulate: simulate,
    loopback: loopback,
    socket: socketLink,
    takeOutbox: takeOutbox,
    disconnect: disconnect,
    cleanCode: cleanCode,
    makeCode: makeCode,
    loaded: function () {
      return typeof window.Peer === "function";
    },
    get role() {
      return role;
    },
    get code() {
      return code;
    },
    get status() {
      return status;
    },
    get statusText() {
      return statusText;
    },
    get connected() {
      return !!(conn && conn.open);
    },
    set onMessage(fn) {
      onMessage = typeof fn === "function" ? fn : null;
    },
    set onStatus(fn) {
      onStatus = typeof fn === "function" ? fn : null;
    }
  };
})();
