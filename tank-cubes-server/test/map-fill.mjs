import puppeteer from "puppeteer-core";
import { inflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const PAGE = "http://127.0.0.1:8080/tank-cubes/?test=1";
const SHOTS = "/opt/cursor/artifacts";
const MAPS = ["classic", "arena", "snow", "jungle", "space", "candy"];
const VIEWS = [
  { name: "landscape", width: 915, height: 412 },
  { name: "portrait", width: 412, height: 915 },
  { name: "desktop", width: 1280, height: 720 }
];

mkdirSync(SHOTS, { recursive: true });

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  if (buf[0] !== 0x89 || buf[1] !== 0x50) throw new Error("not a png");
  let offset = 8;
  let width = 0;
  let height = 0;
  let depth = 0;
  let color = 0;
  const idat = [];
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      color = data[9];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + len;
  }
  if (depth !== 8 || (color !== 2 && color !== 6)) {
    throw new Error("unsupported png " + depth + "/" + color);
  }
  const bpp = color === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);
  let src = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[src];
    src += 1;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= bpp ? pixels[y * stride + x - bpp] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? pixels[(y - 1) * stride + x - bpp] : 0;
      let val = raw[src + x];
      if (filter === 1) val = (val + left) & 255;
      else if (filter === 2) val = (val + up) & 255;
      else if (filter === 3) val = (val + Math.floor((left + up) / 2)) & 255;
      else if (filter === 4) val = (val + paeth(left, up, upLeft)) & 255;
      else if (filter !== 0) throw new Error("bad png filter " + filter);
      pixels[y * stride + x] = val;
    }
    src += stride;
  }
  return { width, height, bpp, pixels };
}

function isBlack(img, x, y) {
  const i = (y * img.width + x) * img.bpp;
  return img.pixels[i] <= 18 && img.pixels[i + 1] <= 18 && img.pixels[i + 2] <= 18;
}

function edgeBlack(img) {
  const bad = [];
  let black = 0;
  for (let x = 0; x < img.width; x += 1) {
    if (isBlack(img, x, 0)) black += 1;
  }
  if (black === img.width) bad.push("top");
  black = 0;
  for (let x = 0; x < img.width; x += 1) {
    if (isBlack(img, x, img.height - 1)) black += 1;
  }
  if (black === img.width) bad.push("bottom");
  black = 0;
  for (let y = 0; y < img.height; y += 1) {
    if (isBlack(img, 0, y)) black += 1;
  }
  if (black === img.height) bad.push("left");
  black = 0;
  for (let y = 0; y < img.height; y += 1) {
    if (isBlack(img, img.width - 1, y)) black += 1;
  }
  if (black === img.height) bad.push("right");
  return bad;
}

const fail = [];
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"]
});

for (const view of VIEWS) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  await page.setViewport({ width: view.width, height: view.height });
  await page.goto(PAGE, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForFunction(() => window.TankCubesTest && window.TankCubes, { timeout: 20000 });
  for (const mapId of MAPS) {
    await page.evaluate((id) => {
      window.TankCubesTest.start({ bots: 1, minutes: 3, levels: ["easy"], mapId: id });
      window.TankCubesTest.freezeBots(true);
    }, mapId);
    await new Promise((r) => setTimeout(r, 250));
    const box = await page.evaluate(() => {
      const game = document.getElementById("game").getBoundingClientRect();
      return {
        x: Math.max(0, Math.floor(game.left)),
        y: Math.max(0, Math.floor(game.top)),
        width: Math.max(1, Math.floor(game.width)),
        height: Math.max(1, Math.floor(game.height))
      };
    });
    const shot = await page.screenshot({ type: "png", clip: box });
    const img = decodePng(shot);
    const bad = edgeBlack(img);
    const label = mapId + " " + view.name;
    if (bad.length) fail.push(label + " black edge: " + bad.join(","));
    else console.log("ok", label);
    if (view.name === "landscape" && (mapId === "arena" || mapId === "classic")) {
      writeFileSync(SHOTS + "/tank-cubes-fill-" + mapId + "-phone.png", shot);
    }
  }
  if (errors.length) fail.push(view.name + " console: " + errors.join(" | "));
  await page.close();
}

await browser.close();
if (fail.length) {
  console.error("MAP FILL FAIL");
  for (const line of fail) console.error(" -", line);
  process.exit(1);
}
console.log("map fill checks passed");
