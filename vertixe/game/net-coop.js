// Separate-device 2-Player co-op. PeerJS loads only after Host or Join is
// clicked, so 1-Player and local couch co-op stay fully offline.
(function () {
  "use strict";

  var VX = window.VertiXe = window.VertiXe || {};
  var PEER_SRC = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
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

  function makeCode() {
    var out = "";
    var i;
    for (i = 0; i < 4; i += 1) {
      out += LETTERS.charAt(Math.floor(Math.random() * LETTERS.length));
    }
    return out;
  }

  function cleanCode(raw) {
    return String(raw || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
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
      conn = null;
      setStatus("disconnected", "Disconnected. Returning to menu.");
    });
    conn.on("error", function () {
      setStatus("disconnected", "Disconnected. Returning to menu.");
    });
  }

  function hostRoom() {
    lastError = "";
    role = "host";
    code = makeCode();
    setStatus("loading", "Waiting for Player 2…");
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
        setStatus("waiting", "Waiting for Player 2…");
      });
      peer.on("connection", function (incoming) {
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
    if (code.length !== 4) {
      setStatus("error", "Enter a 4-letter room code.");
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
      code = role === "host" ? makeCode() : "TEST";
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

  function socketLink(nextRole, room, url) {
    lastError = "";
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
    if (code.length !== 4) {
      setStatus("error", "Enter a 4-letter room code.");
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
