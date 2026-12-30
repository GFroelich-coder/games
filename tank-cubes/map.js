// Builds a tile grid from a data-driven map definition.
// Solid walls and cover blocks only. Area ids help bots and the camera.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config || !TC.maps) {
    throw new Error("Load config.js and maps.js before map.js.");
  }

  var C = TC.config;
  var TILE = C.TILE;
  var WALL = 0;
  var FLOOR = 1;
  var COVER = 2;

  function roomDef(def) {
    return {
      id: def.id,
      kind: def.kind,
      tx: def.tx,
      ty: def.ty,
      tw: def.tw,
      th: def.th,
      cx: def.tx + def.tw / 2,
      cy: def.ty + def.th / 2
    };
  }

  function inBounds(map, tx, ty) {
    return tx >= 0 && ty >= 0 && tx < map.w && ty < map.h;
  }

  function tileAt(map, tx, ty) {
    if (!inBounds(map, tx, ty)) {
      return WALL;
    }
    return map.grid[ty][tx];
  }

  function isSolidTile(map, tx, ty) {
    return tileAt(map, tx, ty) !== FLOOR;
  }

  function worldToTile(v) {
    return Math.floor(v / TILE);
  }

  function roomById(map, id) {
    var i;
    for (i = 0; i < map.rooms.length; i += 1) {
      if (map.rooms[i].id === id) {
        return map.rooms[i];
      }
    }
    return null;
  }

  function carveRoom(grid, room) {
    var x;
    var y;
    for (y = room.ty; y < room.ty + room.th; y += 1) {
      for (x = room.tx; x < room.tx + room.tw; x += 1) {
        var edge =
          x === room.tx ||
          y === room.ty ||
          x === room.tx + room.tw - 1 ||
          y === room.ty + room.th - 1;
        grid[y][x] = edge ? WALL : FLOOR;
      }
    }
  }

  function carveHall(grid, a, b, hallWidth) {
    var x0 = Math.round(a.cx);
    var y0 = Math.round(a.cy);
    var x1 = Math.round(b.cx);
    var y1 = Math.round(b.cy);
    var width = Math.max(1, hallWidth || 3);
    var half = Math.floor((width - 1) / 2);
    var x;
    var y;
    var d;
    if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) {
      var xa = Math.min(x0, x1);
      var xb = Math.max(x0, x1);
      for (x = xa; x <= xb; x += 1) {
        for (d = -half; d < width - half; d += 1) {
          y = y0 + d;
          if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
            grid[y][x] = FLOOR;
          }
        }
      }
    } else {
      var ya = Math.min(y0, y1);
      var yb = Math.max(y0, y1);
      for (y = ya; y <= yb; y += 1) {
        for (d = -half; d < width - half; d += 1) {
          x = x0 + d;
          if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
            grid[y][x] = FLOOR;
          }
        }
      }
    }
  }

  function carveOpen(grid) {
    var y;
    var x;
    for (y = 1; y < grid.length - 1; y += 1) {
      for (x = 1; x < grid[0].length - 1; x += 1) {
        grid[y][x] = FLOOR;
      }
    }
  }

  function placeCovers(grid, covers) {
    var i;
    var x;
    var y;
    if (!covers) {
      return;
    }
    for (i = 0; i < covers.length; i += 1) {
      var block = covers[i];
      var bw = block.w || 1;
      var bh = block.h || 1;
      for (y = block.y; y < block.y + bh; y += 1) {
        for (x = block.x; x < block.x + bw; x += 1) {
          if (y > 0 && x > 0 && y < grid.length - 1 && x < grid[0].length - 1 && grid[y][x] === FLOOR) {
            grid[y][x] = COVER;
          }
        }
      }
    }
  }

  function addCover(grid, room) {
    var spots = [
      [room.tx + 2, room.ty + 2],
      [room.tx + room.tw - 3, room.ty + 2],
      [room.tx + 2, room.ty + room.th - 3],
      [room.tx + room.tw - 3, room.ty + room.th - 3]
    ];
    var i;
    var count = room.kind === "middle" ? 3 : 2;
    for (i = 0; i < count; i += 1) {
      var sx = spots[i][0];
      var sy = spots[i][1];
      if (grid[sy][sx] === FLOOR) {
        grid[sy][sx] = COVER;
      }
    }
  }

  function roomIndexAtTile(rooms, tx, ty) {
    var i;
    for (i = 0; i < rooms.length; i += 1) {
      var r = rooms[i];
      if (tx >= r.tx && ty >= r.ty && tx < r.tx + r.tw && ty < r.ty + r.th) {
        return i;
      }
    }
    return -1;
  }

  function assignAreas(map) {
    var w = map.w;
    var h = map.h;
    var areas = [];
    var x;
    var y;
    var i;
    map.areaOf = [];
    for (y = 0; y < h; y += 1) {
      map.areaOf[y] = [];
      for (x = 0; x < w; x += 1) {
        map.areaOf[y][x] = null;
      }
    }

    for (i = 0; i < map.rooms.length; i += 1) {
      var room = map.rooms[i];
      areas.push({
        id: room.id,
        kind: room.kind,
        tiles: []
      });
      for (y = room.ty; y < room.ty + room.th; y += 1) {
        for (x = room.tx; x < room.tx + room.tw; x += 1) {
          map.areaOf[y][x] = room.id;
        }
      }
    }

    var hallN = 0;
    var dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (y = 0; y < h; y += 1) {
      for (x = 0; x < w; x += 1) {
        if (map.grid[y][x] !== FLOOR || map.areaOf[y][x]) {
          continue;
        }
        var hid = "hall-" + hallN;
        hallN += 1;
        var queue = [[x, y]];
        map.areaOf[y][x] = hid;
        areas.push({ id: hid, kind: "hall", tiles: [] });
        while (queue.length) {
          var cur = queue.pop();
          var d;
          for (d = 0; d < dirs.length; d += 1) {
            var nx = cur[0] + dirs[d][0];
            var ny = cur[1] + dirs[d][1];
            if (!inBounds(map, nx, ny)) {
              continue;
            }
            if (map.grid[ny][nx] !== FLOOR || map.areaOf[ny][nx]) {
              continue;
            }
            if (roomIndexAtTile(map.rooms, nx, ny) >= 0) {
              continue;
            }
            map.areaOf[ny][nx] = hid;
            queue.push([nx, ny]);
          }
        }
      }
    }

    // Hall walls: unassigned solid tiles that touch a hallway floor.
    for (y = 0; y < h; y += 1) {
      for (x = 0; x < w; x += 1) {
        if (map.areaOf[y][x]) {
          continue;
        }
        var d2;
        for (d2 = 0; d2 < dirs.length; d2 += 1) {
          var ax = x + dirs[d2][0];
          var ay = y + dirs[d2][1];
          if (!inBounds(map, ax, ay)) {
            continue;
          }
          var near = map.areaOf[ay][ax];
          if (near && near.indexOf("hall-") === 0) {
            map.areaOf[y][x] = near;
            break;
          }
        }
      }
    }

    map.areas = areas;
    for (y = 0; y < h; y += 1) {
      for (x = 0; x < w; x += 1) {
        var id = map.areaOf[y][x];
        if (!id) {
          continue;
        }
        var area = areaById(map, id);
        if (area) {
          area.tiles.push({ tx: x, ty: y });
        }
      }
    }
  }

  function areaById(map, id) {
    var i;
    for (i = 0; i < map.areas.length; i += 1) {
      if (map.areas[i].id === id) {
        return map.areas[i];
      }
    }
    return null;
  }

  function areaAt(map, x, y) {
    var tx = worldToTile(x);
    var ty = worldToTile(y);
    if (!inBounds(map, tx, ty)) {
      return null;
    }
    return map.areaOf[ty][tx];
  }

  function circleHitsSolid(map, x, y, r) {
    var minTx = worldToTile(x - r);
    var maxTx = worldToTile(x + r);
    var minTy = worldToTile(y - r);
    var maxTy = worldToTile(y + r);
    var tx;
    var ty;
    for (ty = minTy; ty <= maxTy; ty += 1) {
      for (tx = minTx; tx <= maxTx; tx += 1) {
        if (!isSolidTile(map, tx, ty)) {
          continue;
        }
        var left = tx * TILE;
        var top = ty * TILE;
        var nearestX = Math.max(left, Math.min(x, left + TILE));
        var nearestY = Math.max(top, Math.min(y, top + TILE));
        var dx = x - nearestX;
        var dy = y - nearestY;
        if (dx * dx + dy * dy < r * r) {
          return true;
        }
      }
    }
    return false;
  }

  function tryMove(map, x, y, nx, ny, r) {
    var outX = x;
    var outY = y;
    if (!circleHitsSolid(map, nx, y, r)) {
      outX = nx;
    }
    if (!circleHitsSolid(map, outX, ny, r)) {
      outY = ny;
    }
    return { x: outX, y: outY };
  }

  function hasLineOfSight(map, x0, y0, x1, y1) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1) {
      return true;
    }
    var steps = Math.max(2, Math.ceil(dist / 8));
    var i;
    for (i = 1; i < steps; i += 1) {
      var t = i / steps;
      var px = x0 + dx * t;
      var py = y0 + dy * t;
      if (isSolidTile(map, worldToTile(px), worldToTile(py))) {
        return false;
      }
    }
    return true;
  }

  function roomCenter(room) {
    return {
      x: (room.tx + room.tw / 2) * TILE,
      y: (room.ty + room.th / 2) * TILE
    };
  }

  function neighborsOf(map, areaId) {
    var area = areaById(map, areaId);
    if (!area) {
      return [];
    }
    var seen = {};
    var out = [];
    var i;
    var d;
    var dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (i = 0; i < area.tiles.length; i += 1) {
      var tile = area.tiles[i];
      for (d = 0; d < dirs.length; d += 1) {
        var nx = tile.tx + dirs[d][0];
        var ny = tile.ty + dirs[d][1];
        if (!inBounds(map, nx, ny)) {
          continue;
        }
        var other = map.areaOf[ny][nx];
        if (other && other !== areaId && !seen[other]) {
          seen[other] = true;
          out.push(other);
        }
      }
    }
    return out;
  }

  function areaFocus(map, areaId) {
    var room = roomById(map, areaId);
    if (room) {
      return roomCenter(room);
    }
    var area = areaById(map, areaId);
    if (!area || !area.tiles.length) {
      return { x: 0, y: 0 };
    }
    var i;
    var sx = 0;
    var sy = 0;
    var n = 0;
    for (i = 0; i < area.tiles.length; i += 1) {
      if (map.grid[area.tiles[i].ty][area.tiles[i].tx] === FLOOR) {
        sx += (area.tiles[i].tx + 0.5) * TILE;
        sy += (area.tiles[i].ty + 0.5) * TILE;
        n += 1;
      }
    }
    if (!n) {
      return {
        x: (area.tiles[0].tx + 0.5) * TILE,
        y: (area.tiles[0].ty + 0.5) * TILE
      };
    }
    return { x: sx / n, y: sy / n };
  }

  function build(mapId) {
    var def = TC.maps.get(mapId);
    var w = def.w;
    var h = def.h;
    var grid = [];
    var y;
    var x;
    var i;
    for (y = 0; y < h; y += 1) {
      grid[y] = [];
      for (x = 0; x < w; x += 1) {
        grid[y][x] = WALL;
      }
    }

    var rooms = def.rooms.map(roomDef);

    if (def.open) {
      carveOpen(grid);
    } else {
      for (i = 0; i < rooms.length; i += 1) {
        if (rooms[i].kind === "pickup") {
          continue;
        }
        carveRoom(grid, rooms[i]);
      }
      for (i = 0; i < def.links.length; i += 1) {
        var a = null;
        var b = null;
        var r;
        for (r = 0; r < rooms.length; r += 1) {
          if (rooms[r].id === def.links[i][0]) {
            a = rooms[r];
          }
          if (rooms[r].id === def.links[i][1]) {
            b = rooms[r];
          }
        }
        if (a && b) {
          carveHall(grid, a, b, def.hallWidth);
        }
      }
    }
    if (def.covers) {
      placeCovers(grid, def.covers);
    } else {
      for (i = 0; i < rooms.length; i += 1) {
        if (rooms[i].kind === "home" || rooms[i].kind === "middle") {
          addCover(grid, rooms[i]);
        }
      }
    }

    var pickupRooms = rooms.filter(function (room) {
      return room.kind === "pickup";
    });
    var middleRooms = rooms.filter(function (room) {
      return room.kind === "middle";
    });
    var map = {
      id: def.id,
      name: def.name,
      size: def.size,
      theme: TC.maps.theme(def.id),
      w: w,
      h: h,
      grid: grid,
      rooms: rooms,
      widthPx: w * TILE,
      heightPx: h * TILE,
      homeRooms: rooms.filter(function (room) {
        return room.kind === "home";
      }),
      middleRooms: middleRooms,
      pickupRooms: pickupRooms.length ? pickupRooms : middleRooms
    };
    assignAreas(map);
    return map;
  }

  function reachableFrom(map, tx, ty) {
    var seen = {};
    var queue = [[tx, ty]];
    var count = 0;
    var dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    if (!inBounds(map, tx, ty) || map.grid[ty][tx] !== FLOOR) {
      return { count: 0, seen: seen };
    }
    seen[tx + "," + ty] = true;
    while (queue.length) {
      var cur = queue.pop();
      count += 1;
      var d;
      for (d = 0; d < dirs.length; d += 1) {
        var nx = cur[0] + dirs[d][0];
        var ny = cur[1] + dirs[d][1];
        var key = nx + "," + ny;
        if (!inBounds(map, nx, ny) || seen[key] || map.grid[ny][nx] !== FLOOR) {
          continue;
        }
        seen[key] = true;
        queue.push([nx, ny]);
      }
    }
    return { count: count, seen: seen };
  }

  function floorCount(map) {
    var n = 0;
    var y;
    var x;
    for (y = 0; y < map.h; y += 1) {
      for (x = 0; x < map.w; x += 1) {
        if (map.grid[y][x] === FLOOR) {
          n += 1;
        }
      }
    }
    return n;
  }

  function draw(scene, map) {
    var sprites = [];
    var y;
    var x;
    var id = map.id || "classic";
    if (TC.textures && TC.textures.makeMapTiles) {
      TC.textures.makeMapTiles(scene, id);
    }
    var theme = map.theme || {};
    var pad = scene.add.rectangle(
      map.widthPx / 2,
      map.heightPx / 2,
      map.widthPx + TILE * 8,
      map.heightPx + TILE * 8,
      theme.wall || theme.floor || 0x243044
    );
    pad.setDepth(0);
    sprites.push(pad);
    for (y = 0; y < map.h; y += 1) {
      for (x = 0; x < map.w; x += 1) {
        var cell = map.grid[y][x];
        var key = "tile-wall-" + id;
        if (cell === FLOOR) {
          key = "tile-floor-" + id;
        } else if (cell === COVER) {
          key = "tile-cover-" + id;
        }
        var spr = scene.add.image((x + 0.5) * TILE, (y + 0.5) * TILE, key);
        spr.setDepth(1);
        spr.setData("areaId", map.areaOf[y][x]);
        spr.setVisible(true);
        sprites.push(spr);
      }
    }
    map.sprites = sprites;
    return sprites;
  }

  TC.map = {
    WALL: WALL,
    FLOOR: FLOOR,
    COVER: COVER,
    build: build,
    draw: draw,
    areaAt: areaAt,
    areaById: areaById,
    roomById: roomById,
    roomCenter: roomCenter,
    circleHitsSolid: circleHitsSolid,
    tryMove: tryMove,
    hasLineOfSight: hasLineOfSight,
    neighborsOf: neighborsOf,
    areaFocus: areaFocus,
    isSolidTile: isSolidTile,
    tileAt: tileAt,
    reachableFrom: reachableFrom,
    floorCount: floorCount
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
