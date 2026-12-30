// Map 1: 10 home rooms + 4 shared middle rooms, joined by hallways.
// Solid walls and cover blocks only. Area ids help bots and the camera.
(function (root) {
  "use strict";

  var TC = root.TankCubes;
  if (!TC || !TC.config) {
    throw new Error("Load config.js before map.js.");
  }

  var C = TC.config;
  var TILE = C.TILE;
  var WALL = 0;
  var FLOOR = 1;
  var COVER = 2;

  function roomDef(id, kind, tx, ty, tw, th) {
    return {
      id: id,
      kind: kind,
      tx: tx,
      ty: ty,
      tw: tw,
      th: th,
      cx: tx + tw / 2,
      cy: ty + th / 2
    };
  }

  // Grid is 57 x 55 tiles. Homes sit on the rim; four middles sit in the core.
  var ROOM_DEFS = [
    roomDef("h0", "home", 1, 1, 10, 10),
    roomDef("h1", "home", 16, 1, 10, 10),
    roomDef("h2", "home", 31, 1, 10, 10),
    roomDef("h3", "home", 46, 1, 10, 10),
    roomDef("h8", "home", 1, 15, 10, 10),
    roomDef("h9", "home", 46, 15, 10, 10),
    roomDef("m0", "middle", 15, 14, 12, 12),
    roomDef("m1", "middle", 30, 14, 12, 12),
    roomDef("m2", "middle", 15, 29, 12, 12),
    roomDef("m3", "middle", 30, 29, 12, 12),
    roomDef("h4", "home", 1, 44, 10, 10),
    roomDef("h5", "home", 16, 44, 10, 10),
    roomDef("h6", "home", 31, 44, 10, 10),
    roomDef("h7", "home", 46, 44, 10, 10)
  ];

  var LINKS = [
    ["h0", "h1"],
    ["h1", "h2"],
    ["h2", "h3"],
    ["h0", "h8"],
    ["h8", "h4"],
    ["h3", "h9"],
    ["h9", "h7"],
    ["h4", "h5"],
    ["h5", "h6"],
    ["h6", "h7"],
    ["h1", "m0"],
    ["h2", "m1"],
    ["h8", "m0"],
    ["h9", "m1"],
    ["m0", "m1"],
    ["m0", "m2"],
    ["m1", "m3"],
    ["m2", "m3"],
    ["h5", "m2"],
    ["h6", "m3"]
  ];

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

  function carveHall(grid, a, b) {
    var x0 = Math.round(a.cx);
    var y0 = Math.round(a.cy);
    var x1 = Math.round(b.cx);
    var y1 = Math.round(b.cy);
    var x;
    var y;
    var d;
    if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) {
      var xa = Math.min(x0, x1);
      var xb = Math.max(x0, x1);
      for (x = xa; x <= xb; x += 1) {
        for (d = -1; d <= 1; d += 1) {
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
        for (d = -1; d <= 1; d += 1) {
          x = x0 + d;
          if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
            grid[y][x] = FLOOR;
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

  function build() {
    var w = C.MAP_TILES_W;
    var h = C.MAP_TILES_H;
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

    var rooms = ROOM_DEFS.map(function (def) {
      return {
        id: def.id,
        kind: def.kind,
        tx: def.tx,
        ty: def.ty,
        tw: def.tw,
        th: def.th,
        cx: def.cx,
        cy: def.cy
      };
    });

    for (i = 0; i < rooms.length; i += 1) {
      carveRoom(grid, rooms[i]);
    }
    for (i = 0; i < LINKS.length; i += 1) {
      var a = null;
      var b = null;
      var r;
      for (r = 0; r < rooms.length; r += 1) {
        if (rooms[r].id === LINKS[i][0]) {
          a = rooms[r];
        }
        if (rooms[r].id === LINKS[i][1]) {
          b = rooms[r];
        }
      }
      if (a && b) {
        carveHall(grid, a, b);
      }
    }
    for (i = 0; i < rooms.length; i += 1) {
      addCover(grid, rooms[i]);
    }

    var map = {
      w: w,
      h: h,
      grid: grid,
      rooms: rooms,
      widthPx: w * TILE,
      heightPx: h * TILE,
      homeRooms: rooms.filter(function (room) {
        return room.kind === "home";
      }),
      middleRooms: rooms.filter(function (room) {
        return room.kind === "middle";
      })
    };
    assignAreas(map);
    return map;
  }

  function draw(scene, map) {
    var sprites = [];
    var y;
    var x;
    for (y = 0; y < map.h; y += 1) {
      for (x = 0; x < map.w; x += 1) {
        var cell = map.grid[y][x];
        var key = "tile-wall";
        if (cell === FLOOR) {
          key = "tile-floor";
        } else if (cell === COVER) {
          key = "tile-cover";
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
    tileAt: tileAt
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
