// Online server URL. Override with ?server=http://127.0.0.1:8787 for local wrangler.
(function (root) {
  "use strict";

  var TC = (root.TankCubes = root.TankCubes || {});
  var DEFAULT_SERVER = "https://tank-cubes-server.YOUR_SUBDOMAIN.workers.dev";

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

  function serverUrl() {
    var override = queryParam("server");
    if (override) {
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

  TC.netConfig = {
    defaultServer: DEFAULT_SERVER,
    serverUrl: serverUrl,
    wsUrl: wsUrl,
    queryParam: queryParam,
    onlineReady: onlineReady,
    isPlaceholder: isPlaceholder
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
