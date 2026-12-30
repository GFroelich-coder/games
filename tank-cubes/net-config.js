// Online server URL. ?server= is honored only on localhost for wrangler testing.
(function (root) {
  "use strict";

  var TC = (root.TankCubes = root.TankCubes || {});
  var DEFAULT_SERVER = "https://tank-cubes-server.gfro-games.workers.dev";

  function hostname() {
    try {
      return (typeof location !== "undefined" && location.hostname) || "";
    } catch (err) {
      return "";
    }
  }

  function isLocalHost() {
    var host = hostname();
    return host === "localhost" || host === "127.0.0.1";
  }

  function queryParam(name) {
    try {
      if (typeof URLSearchParams === "undefined") {
        return "";
      }
      var search = "";
      if (typeof location !== "undefined" && location.search) {
        search = location.search;
      }
      return new URLSearchParams(search).get(name) || "";
    } catch (err) {
      return "";
    }
  }

  function hashJoinCode() {
    try {
      var hash = (typeof location !== "undefined" && location.hash) || "";
      var match = hash.match(/^#join=([A-Za-z0-9]{6})$/i);
      return match ? match[1].toUpperCase() : "";
    } catch (err) {
      return "";
    }
  }

  function serverUrl() {
    var override = queryParam("server");
    if (override && isLocalHost()) {
      return override.replace(/\/$/, "");
    }
    return DEFAULT_SERVER.replace(/\/$/, "");
  }

  function isPlaceholder(url) {
    return !url || /YOUR_SUBDOMAIN|placeholder|example\.workers\.dev/i.test(url);
  }

  function onlineReady() {
    return !isPlaceholder(serverUrl());
  }

  function wsUrl(path) {
    var base = serverUrl();
    var ws = base.replace(/^http/, "ws");
    return ws + path;
  }

  function joinLink(code) {
    var origin = "";
    var path = "/tank-cubes/";
    try {
      origin = location.origin;
      path = location.pathname || path;
    } catch (err) {
      origin = "";
    }
    return origin + path + "#join=" + String(code || "").toUpperCase();
  }

  function consumeJoinCode() {
    var fromHash = hashJoinCode();
    var fromQuery = String(queryParam("join") || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    var code = fromHash || fromQuery;
    if (fromQuery) {
      try {
        var clean = location.pathname + (location.search || "").replace(/([?&])join=[^&]*&?/, "$1").replace(/[?&]$/, "");
        if (clean.slice(-1) === "?") {
          clean = clean.slice(0, -1);
        }
        history.replaceState(null, "", clean + (code ? "#join=" + code : ""));
      } catch (err) {
        // Cleaning the address bar is best-effort.
      }
    }
    return code;
  }

  function redirectHttp() {
    try {
      if (location.protocol === "http:" && !isLocalHost()) {
        location.replace("https://" + location.host + location.pathname + location.search + location.hash);
        return true;
      }
    } catch (err) {
      return false;
    }
    return false;
  }

  TC.netConfig = {
    defaultServer: DEFAULT_SERVER,
    serverUrl: serverUrl,
    wsUrl: wsUrl,
    queryParam: queryParam,
    onlineReady: onlineReady,
    isPlaceholder: isPlaceholder,
    isLocalHost: isLocalHost,
    joinLink: joinLink,
    consumeJoinCode: consumeJoinCode,
    redirectHttp: redirectHttp
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
