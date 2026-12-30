// Data-driven Tank Cubes map catalog. Layouts stay plain data so the
// Worker and the browser can build the same grid from a map id.
(function (root) {
  "use strict";

  var TC = (root.TankCubes = root.TankCubes || {});

  function room(id, kind, tx, ty, tw, th) {
    return { id: id, kind: kind, tx: tx, ty: ty, tw: tw, th: th };
  }

  function block(x, y, w, h) {
    return { x: x, y: y, w: w || 1, h: h || 1 };
  }

  var THEMES = {
    classic: {
      floor: 0x3d4d68,
      floorAlt: 0x465878,
      floorLight: 0x5a6e90,
      wall: 0x243044,
      wallMid: 0x33445c,
      wallLight: 0x6d82a0,
      cover: 0x6a5340,
      coverMid: 0x8a6a4e,
      coverLight: 0xc4a07a,
      accent: 0x8be9ff
    },
    arena: {
      floor: 0xc4a46a,
      floorAlt: 0xd4b57a,
      floorLight: 0xead7a4,
      wall: 0x6a5340,
      wallMid: 0x8a6a4e,
      wallLight: 0xe8d2a8,
      cover: 0x3f6b3a,
      coverMid: 0x5a8f4e,
      coverLight: 0xb6e08a,
      accent: 0xf0c93a
    },
    snow: {
      floor: 0x8ec8e8,
      floorAlt: 0xa6d6f0,
      floorLight: 0xe8f7ff,
      wall: 0xdceaf4,
      wallMid: 0xf4fbff,
      wallLight: 0xffffff,
      cover: 0x6aa8d4,
      coverMid: 0x8ec4e8,
      coverLight: 0xd8f0ff,
      accent: 0x8be9ff
    },
    jungle: {
      floor: 0x3d6b3a,
      floorAlt: 0x4a7d44,
      floorLight: 0x7cbc62,
      wall: 0x5a5348,
      wallMid: 0x746c5c,
      wallLight: 0xa89878,
      cover: 0x6a6254,
      coverMid: 0x8a8070,
      coverLight: 0x3f8a3a,
      accent: 0xa8d428
    },
    space: {
      floor: 0x1c2740,
      floorAlt: 0x243352,
      floorLight: 0x3d5a88,
      wall: 0x2a3550,
      wallMid: 0x3a4a6c,
      wallLight: 0x7ad7ff,
      cover: 0x3a4a78,
      coverMid: 0x5a6aa0,
      coverLight: 0x8be9ff,
      accent: 0x8be9ff
    },
    candy: {
      floor: 0xf4b8d4,
      floorAlt: 0xffcce0,
      floorLight: 0xfff0f6,
      wall: 0xf08ab8,
      wallMid: 0xffb0d0,
      wallLight: 0xfff4fa,
      cover: 0xf0c93a,
      coverMid: 0xff8ab8,
      coverLight: 0xfff1b8,
      accent: 0xe85aad
    }
  };

  var CLASSIC_ROOMS = [
    room("h0", "home", 1, 1, 10, 10),
    room("h1", "home", 16, 1, 10, 10),
    room("h2", "home", 31, 1, 10, 10),
    room("h3", "home", 46, 1, 10, 10),
    room("h8", "home", 1, 15, 10, 10),
    room("h9", "home", 46, 15, 10, 10),
    room("m0", "middle", 15, 14, 12, 12),
    room("m1", "middle", 30, 14, 12, 12),
    room("m2", "middle", 15, 29, 12, 12),
    room("m3", "middle", 30, 29, 12, 12),
    room("h4", "home", 1, 44, 10, 10),
    room("h5", "home", 16, 44, 10, 10),
    room("h6", "home", 31, 44, 10, 10),
    room("h7", "home", 46, 44, 10, 10)
  ];

  var CLASSIC_LINKS = [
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

  var DEFS = {
    classic: {
      id: "classic",
      name: "Classic Rooms",
      size: "large",
      w: 57,
      h: 55,
      hallWidth: 3,
      open: false,
      rooms: CLASSIC_ROOMS,
      links: CLASSIC_LINKS,
      covers: null
    },
    arena: {
      id: "arena",
      name: "Combat Arena",
      size: "small",
      w: 31,
      h: 23,
      hallWidth: 3,
      open: true,
      rooms: [
        room("arena", "middle", 1, 1, 29, 21),
        room("h0", "home", 2, 2, 3, 3),
        room("h1", "home", 14, 2, 3, 3),
        room("h2", "home", 26, 2, 3, 3),
        room("h3", "home", 2, 10, 3, 3),
        room("h4", "home", 26, 10, 3, 3),
        room("h5", "home", 2, 18, 3, 3),
        room("h6", "home", 14, 18, 3, 3),
        room("h7", "home", 26, 18, 3, 3),
        room("h8", "home", 8, 10, 3, 3),
        room("h9", "home", 20, 10, 3, 3),
        room("p0", "pickup", 8, 4, 3, 3),
        room("p1", "pickup", 20, 4, 3, 3),
        room("p2", "pickup", 8, 16, 3, 3),
        room("p3", "pickup", 20, 16, 3, 3)
      ],
      links: [],
      covers: [
        block(6, 6, 1, 3),
        block(24, 6, 1, 3),
        block(6, 13, 1, 3),
        block(24, 13, 1, 3),
        block(11, 7, 3, 1),
        block(17, 14, 3, 1),
        block(12, 11, 1, 1),
        block(18, 11, 1, 1),
        block(10, 5, 1, 1),
        block(20, 17, 1, 1),
        block(15, 9, 1, 2),
        block(15, 13, 1, 2)
      ]
    },
    snow: {
      id: "snow",
      name: "Snowy Fort",
      size: "medium",
      w: 41,
      h: 35,
      hallWidth: 3,
      open: false,
      rooms: [
        room("h0", "home", 1, 1, 8, 8),
        room("h1", "home", 11, 1, 8, 8),
        room("h2", "home", 22, 1, 8, 8),
        room("h3", "home", 32, 1, 8, 8),
        room("h8", "home", 1, 13, 8, 8),
        room("h9", "home", 32, 13, 8, 8),
        room("m0", "middle", 12, 12, 10, 10),
        room("m1", "middle", 22, 12, 10, 10),
        room("h4", "home", 1, 26, 8, 8),
        room("h5", "home", 11, 26, 8, 8),
        room("h6", "home", 22, 26, 8, 8),
        room("h7", "home", 32, 26, 8, 8)
      ],
      links: [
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
        ["h5", "m0"],
        ["h6", "m1"]
      ],
      covers: null
    },
    jungle: {
      id: "jungle",
      name: "Jungle Ruins",
      size: "large",
      w: 65,
      h: 61,
      hallWidth: 3,
      open: false,
      rooms: [
        room("h0", "home", 1, 1, 9, 9),
        room("h1", "home", 15, 1, 9, 9),
        room("h2", "home", 29, 1, 9, 9),
        room("h3", "home", 43, 1, 9, 9),
        room("h4", "home", 55, 1, 9, 9),
        room("m0", "middle", 8, 16, 10, 10),
        room("m1", "middle", 22, 16, 10, 10),
        room("m2", "middle", 36, 16, 10, 10),
        room("m3", "middle", 50, 16, 10, 10),
        room("m4", "middle", 8, 32, 10, 10),
        room("m5", "middle", 22, 32, 10, 10),
        room("m6", "middle", 36, 32, 10, 10),
        room("m7", "middle", 50, 32, 10, 10),
        room("h5", "home", 1, 51, 9, 9),
        room("h6", "home", 15, 51, 9, 9),
        room("h7", "home", 29, 51, 9, 9),
        room("h8", "home", 43, 51, 9, 9),
        room("h9", "home", 55, 51, 9, 9)
      ],
      links: [
        ["h0", "h1"],
        ["h1", "h2"],
        ["h2", "h3"],
        ["h3", "h4"],
        ["h0", "m0"],
        ["h1", "m0"],
        ["h1", "m1"],
        ["h2", "m1"],
        ["h2", "m2"],
        ["h3", "m2"],
        ["h3", "m3"],
        ["h4", "m3"],
        ["m0", "m1"],
        ["m1", "m2"],
        ["m2", "m3"],
        ["m0", "m4"],
        ["m1", "m5"],
        ["m2", "m6"],
        ["m3", "m7"],
        ["m4", "m5"],
        ["m5", "m6"],
        ["m6", "m7"],
        ["h5", "m4"],
        ["h6", "m4"],
        ["h6", "m5"],
        ["h7", "m5"],
        ["h7", "m6"],
        ["h8", "m6"],
        ["h8", "m7"],
        ["h9", "m7"],
        ["h5", "h6"],
        ["h6", "h7"],
        ["h7", "h8"],
        ["h8", "h9"]
      ],
      covers: null
    },
    space: {
      id: "space",
      name: "Space Station",
      size: "medium",
      w: 43,
      h: 35,
      hallWidth: 2,
      open: false,
      rooms: [
        room("h0", "home", 1, 1, 7, 7),
        room("h1", "home", 13, 1, 7, 7),
        room("h2", "home", 25, 1, 7, 7),
        room("h3", "home", 35, 1, 7, 7),
        room("h8", "home", 1, 14, 7, 7),
        room("h9", "home", 35, 14, 7, 7),
        room("m0", "middle", 13, 12, 8, 9),
        room("m1", "middle", 23, 12, 8, 9),
        room("h4", "home", 1, 27, 7, 7),
        room("h5", "home", 13, 27, 7, 7),
        room("h6", "home", 25, 27, 7, 7),
        room("h7", "home", 35, 27, 7, 7)
      ],
      links: [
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
        ["h5", "m0"],
        ["h6", "m1"]
      ],
      covers: null
    },
    candy: {
      id: "candy",
      name: "Candy Factory",
      size: "large",
      w: 61,
      h: 55,
      hallWidth: 3,
      open: false,
      rooms: [
        room("h0", "home", 1, 1, 11, 11),
        room("h1", "home", 17, 1, 11, 11),
        room("h2", "home", 33, 1, 11, 11),
        room("h3", "home", 49, 1, 11, 11),
        room("h8", "home", 1, 16, 11, 11),
        room("h9", "home", 49, 16, 11, 11),
        room("m0", "middle", 16, 15, 13, 13),
        room("m1", "middle", 32, 15, 13, 13),
        room("m2", "middle", 16, 31, 13, 13),
        room("m3", "middle", 32, 31, 13, 13),
        room("h4", "home", 1, 43, 11, 11),
        room("h5", "home", 17, 43, 11, 11),
        room("h6", "home", 33, 43, 11, 11),
        room("h7", "home", 49, 43, 11, 11)
      ],
      links: [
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
      ],
      covers: [
        block(3, 3, 2, 2),
        block(8, 8, 2, 2),
        block(19, 3, 2, 2),
        block(24, 8, 2, 2),
        block(35, 3, 2, 2),
        block(40, 8, 2, 2),
        block(51, 3, 2, 2),
        block(56, 8, 2, 2),
        block(3, 18, 2, 2),
        block(8, 23, 2, 2),
        block(51, 18, 2, 2),
        block(56, 23, 2, 2),
        block(18, 17, 2, 2),
        block(24, 23, 2, 2),
        block(34, 17, 2, 2),
        block(40, 23, 2, 2),
        block(18, 33, 2, 2),
        block(24, 39, 2, 2),
        block(34, 33, 2, 2),
        block(40, 39, 2, 2),
        block(3, 45, 2, 2),
        block(8, 50, 2, 2),
        block(19, 45, 2, 2),
        block(24, 50, 2, 2),
        block(35, 45, 2, 2),
        block(40, 50, 2, 2),
        block(51, 45, 2, 2),
        block(56, 50, 2, 2)
      ]
    }
  };

  var IDS = ["classic", "arena", "snow", "jungle", "space", "candy"];
  var CHOICES = ["random"].concat(IDS);

  function validMap(id) {
    return IDS.indexOf(id) >= 0;
  }

  function validChoice(id) {
    return CHOICES.indexOf(id) >= 0;
  }

  function resolve(id, rng) {
    if (id === "random") {
      var rand = typeof rng === "function" ? rng : Math.random;
      return IDS[Math.floor(rand() * IDS.length) % IDS.length];
    }
    return validMap(id) ? id : "classic";
  }

  function get(id) {
    return DEFS[resolve(id)] || DEFS.classic;
  }

  function theme(id) {
    return THEMES[resolve(id)] || THEMES.classic;
  }

  function list() {
    return IDS.map(function (id) {
      return { id: id, name: DEFS[id].name, size: DEFS[id].size };
    });
  }

  function choiceName(id) {
    if (id === "random") {
      return "Random";
    }
    var def = DEFS[id];
    return def ? def.name : DEFS.classic.name;
  }

  TC.maps = {
    DEFAULT: "classic",
    IDS: IDS,
    CHOICES: CHOICES,
    validMap: validMap,
    validChoice: validChoice,
    resolve: resolve,
    get: get,
    theme: theme,
    list: list,
    choiceName: choiceName
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
