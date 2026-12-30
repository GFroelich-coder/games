// Shared hex palette. Tank fill is passed into texture drawing as a parameter.
(function (root) {
  "use strict";

  var TC = (root.TankCubes = root.TankCubes || {});

  TC.palette = {
    ink: 0x141820,
    outline: 0x1a1f2b,
    floor: 0x3d4d68,
    floorAlt: 0x465878,
    floorLight: 0x5a6e90,
    wall: 0x243044,
    wallMid: 0x33445c,
    wallLight: 0x6d82a0,
    cover: 0x6a5340,
    coverMid: 0x8a6a4e,
    coverLight: 0xc4a07a,
    visor: 0x1a2438,
    visorGlass: 0x8be9ff,
    visorShine: 0xf4feff,
    ammo: 0xf0c93a,
    ammoDark: 0xb8860b,
    ammoLight: 0xfff1b8,
    shield: 0x8be9ff,
    hud: "#f4f6fb",
    bg: "#090b10",
    tanks: [
      { id: "red", name: "Red", fill: 0xe23b3b, dark: 0x8e1e1e, light: 0xff8a80 },
      { id: "blue", name: "Blue", fill: 0x3b6ee2, dark: 0x1e3f8e, light: 0x8ab4ff },
      { id: "green", name: "Green", fill: 0x2fbf6a, dark: 0x1a7a42, light: 0x8eefb4 },
      { id: "yellow", name: "Yellow", fill: 0xf0c93a, dark: 0xa88412, light: 0xfff1b8 },
      { id: "orange", name: "Orange", fill: 0xf08a24, dark: 0xa85a10, light: 0xffc48a },
      { id: "purple", name: "Purple", fill: 0x9b62ff, dark: 0x5c2ea8, light: 0xd4b8ff },
      { id: "cyan", name: "Cyan", fill: 0x2ec4c4, dark: 0x167878, light: 0x9af0f0 },
      { id: "pink", name: "Pink", fill: 0xe85aad, dark: 0xa02e74, light: 0xffb0dc },
      { id: "lime", name: "Lime", fill: 0xa8d428, dark: 0x6a8a10, light: 0xdcf58a },
      { id: "brown", name: "Brown", fill: 0xc47a3a, dark: 0x7a4a1e, light: 0xe8b888 }
    ]
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
