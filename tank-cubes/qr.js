// Tiny QR encoder for join links. Byte mode, ECC M, versions 1-6. No network.
(function (root) {
  "use strict";

  var TC = (root.TankCubes = root.TankCubes || {});

  var EXP = new Array(256);
  var LOG = new Array(256);
  (function initGf() {
    var x = 1;
    var i;
    for (i = 0; i < 255; i += 1) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) {
        x ^= 0x11d;
      }
    }
    EXP[255] = EXP[0];
  })();

  function gfMul(a, b) {
    if (!a || !b) {
      return 0;
    }
    return EXP[(LOG[a] + LOG[b]) % 255];
  }

  function rsGenerator(ecLen) {
    var poly = [1];
    var i;
    var j;
    for (i = 0; i < ecLen; i += 1) {
      var next = new Array(poly.length + 1);
      var k;
      for (k = 0; k < next.length; k += 1) {
        next[k] = 0;
      }
      for (j = 0; j < poly.length; j += 1) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGenerator(ecLen);
    var res = data.slice();
    var i;
    var j;
    for (i = 0; i < ecLen; i += 1) {
      res.push(0);
    }
    for (i = 0; i < data.length; i += 1) {
      var factor = res[i];
      if (!factor) {
        continue;
      }
      for (j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
    return res.slice(data.length);
  }

  // ECC M. Versions 4-6 use multiple blocks that must be interleaved.
  var VERSIONS = [
    null,
    { v: 1, size: 21, data: 16, ec: 10, blocks: [16], align: [] },
    { v: 2, size: 25, data: 28, ec: 16, blocks: [28], align: [6, 18] },
    { v: 3, size: 29, data: 44, ec: 26, blocks: [44], align: [6, 22] },
    { v: 4, size: 33, data: 64, ec: 18, blocks: [32, 32], align: [6, 26] },
    { v: 5, size: 37, data: 86, ec: 24, blocks: [43, 43], align: [6, 30] },
    { v: 6, size: 41, data: 108, ec: 16, blocks: [27, 27, 27, 27], align: [6, 34] }
  ];

  function pickVersion(byteLen) {
    var i;
    for (i = 1; i < VERSIONS.length; i += 1) {
      if (byteLen + 2 <= VERSIONS[i].data) {
        return VERSIONS[i];
      }
    }
    return null;
  }

  function encodeBlocks(data, ver) {
    var blocks = [];
    var offset = 0;
    var i;
    for (i = 0; i < ver.blocks.length; i += 1) {
      var chunk = data.slice(offset, offset + ver.blocks[i]);
      offset += ver.blocks[i];
      blocks.push({ data: chunk, ec: rsEncode(chunk, ver.ec) });
    }
    var out = [];
    var maxData = 0;
    for (i = 0; i < blocks.length; i += 1) {
      if (blocks[i].data.length > maxData) {
        maxData = blocks[i].data.length;
      }
    }
    var n;
    for (n = 0; n < maxData; n += 1) {
      for (i = 0; i < blocks.length; i += 1) {
        if (n < blocks[i].data.length) {
          out.push(blocks[i].data[n]);
        }
      }
    }
    for (n = 0; n < ver.ec; n += 1) {
      for (i = 0; i < blocks.length; i += 1) {
        out.push(blocks[i].ec[n]);
      }
    }
    return out;
  }

  function bitsToBytes(bits) {
    while (bits.length % 8) {
      bits.push(0);
    }
    var out = [];
    var i;
    for (i = 0; i < bits.length; i += 8) {
      var b = 0;
      var j;
      for (j = 0; j < 8; j += 1) {
        b = (b << 1) | bits[i + j];
      }
      out.push(b);
    }
    return out;
  }

  function pushBits(bits, value, len) {
    var i;
    for (i = len - 1; i >= 0; i -= 1) {
      bits.push((value >> i) & 1);
    }
  }

  function encodeData(text, ver) {
    var bits = [];
    pushBits(bits, 4, 4);
    pushBits(bits, text.length, 8);
    var i;
    for (i = 0; i < text.length; i += 1) {
      pushBits(bits, text.charCodeAt(i) & 255, 8);
    }
    var maxBits = ver.data * 8;
    var term = Math.min(4, maxBits - bits.length);
    pushBits(bits, 0, term);
    var bytes = bitsToBytes(bits);
    var pad = 0xec;
    while (bytes.length < ver.data) {
      bytes.push(pad);
      pad = pad === 0xec ? 0x11 : 0xec;
    }
    return bytes.slice(0, ver.data);
  }

  function makeMatrix(size) {
    var m = [];
    var r;
    var c;
    for (r = 0; r < size; r += 1) {
      m[r] = [];
      for (c = 0; c < size; c += 1) {
        m[r][c] = null;
      }
    }
    return m;
  }

  function fillRect(m, r, c, h, w, val) {
    var y;
    var x;
    for (y = 0; y < h; y += 1) {
      for (x = 0; x < w; x += 1) {
        if (m[r + y] && m[r + y][c + x] !== undefined) {
          m[r + y][c + x] = val;
        }
      }
    }
  }

  function placeFinder(m, r, c) {
    fillRect(m, r, c, 7, 7, 1);
    fillRect(m, r + 1, c + 1, 5, 5, 0);
    fillRect(m, r + 2, c + 2, 3, 3, 1);
  }

  function placeAlign(m, positions) {
    var i;
    var j;
    for (i = 0; i < positions.length; i += 1) {
      for (j = 0; j < positions.length; j += 1) {
        var r = positions[i] - 2;
        var c = positions[j] - 2;
        if (m[r][c] !== null) {
          continue;
        }
        fillRect(m, r, c, 5, 5, 1);
        fillRect(m, r + 1, c + 1, 3, 3, 0);
        m[positions[i]][positions[j]] = 1;
      }
    }
  }

  function reserveFormat(m) {
    var size = m.length;
    var i;
    for (i = 0; i < 9; i += 1) {
      if (m[8][i] === null) {
        m[8][i] = 0;
      }
      if (m[i][8] === null) {
        m[i][8] = 0;
      }
    }
    for (i = 0; i < 8; i += 1) {
      if (m[8][size - 1 - i] === null) {
        m[8][size - 1 - i] = 0;
      }
      if (m[size - 1 - i][8] === null) {
        m[size - 1 - i][8] = 0;
      }
    }
    m[size - 8][8] = 1;
  }

  function placeTiming(m) {
    var size = m.length;
    var i;
    for (i = 8; i < size - 8; i += 1) {
      if (m[6][i] === null) {
        m[6][i] = i % 2 === 0 ? 1 : 0;
      }
      if (m[i][6] === null) {
        m[i][6] = i % 2 === 0 ? 1 : 0;
      }
    }
  }

  function maskFn(id, r, c) {
    if (id === 0) {
      return (r + c) % 2 === 0;
    }
    if (id === 1) {
      return r % 2 === 0;
    }
    if (id === 2) {
      return c % 3 === 0;
    }
    if (id === 3) {
      return (r + c) % 3 === 0;
    }
    if (id === 4) {
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    }
    if (id === 5) {
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    }
    if (id === 6) {
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
    return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }

  function placeData(m, bytes) {
    var size = m.length;
    var bits = [];
    var i;
    var b;
    for (i = 0; i < bytes.length; i += 1) {
      for (b = 7; b >= 0; b -= 1) {
        bits.push((bytes[i] >> b) & 1);
      }
    }
    var bit = 0;
    var dir = -1;
    var col = size - 1;
    while (col > 0) {
      if (col === 6) {
        col -= 1;
      }
      var row = dir < 0 ? size - 1 : 0;
      while (row >= 0 && row < size) {
        var c2;
        for (c2 = 0; c2 < 2; c2 += 1) {
          var cc = col - c2;
          if (m[row][cc] === null) {
            m[row][cc] = bit < bits.length ? bits[bit] : 0;
            bit += 1;
          }
        }
        row += dir;
      }
      dir = -dir;
      col -= 2;
    }
  }

  function applyMask(src, mask) {
    var size = src.length;
    var m = [];
    var r;
    var c;
    for (r = 0; r < size; r += 1) {
      m[r] = src[r].slice();
      for (c = 0; c < size; c += 1) {
        if (isReserved(src, r, c)) {
          continue;
        }
        if (maskFn(mask, r, c)) {
          m[r][c] = m[r][c] ? 0 : 1;
        }
      }
    }
    return m;
  }

  function isReserved(base, r, c) {
    return base.reserved[r][c];
  }

  function formatBits(mask) {
    // ECC M = 00, then mask, BCH
    var data = (0x0 << 3) | mask;
    var d = data << 10;
    var g = 0x537;
    var i;
    for (i = 14; i >= 10; i -= 1) {
      if ((d >> i) & 1) {
        d ^= g << (i - 10);
      }
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function placeFormat(m, mask) {
    var bits = formatBits(mask);
    var size = m.length;
    var i;
    for (i = 0; i < 15; i += 1) {
      var bit = (bits >> (14 - i)) & 1;
      if (i < 6) {
        m[8][i] = bit;
      } else if (i === 6) {
        m[8][7] = bit;
      } else if (i === 7) {
        m[8][8] = bit;
      } else if (i === 8) {
        m[7][8] = bit;
      } else {
        m[14 - i][8] = bit;
      }
      if (i < 8) {
        m[size - 1 - i][8] = bit;
      } else {
        m[8][size - 15 + i] = bit;
      }
    }
    m[size - 8][8] = 1;
  }

  function penalty(m) {
    var size = m.length;
    var score = 0;
    var r;
    var c;
    for (r = 0; r < size; r += 1) {
      var run = 1;
      for (c = 1; c < size; c += 1) {
        if (m[r][c] === m[r][c - 1]) {
          run += 1;
        } else {
          if (run >= 5) {
            score += 3 + (run - 5);
          }
          run = 1;
        }
      }
      if (run >= 5) {
        score += 3 + (run - 5);
      }
    }
    for (c = 0; c < size; c += 1) {
      var runC = 1;
      for (r = 1; r < size; r += 1) {
        if (m[r][c] === m[r - 1][c]) {
          runC += 1;
        } else {
          if (runC >= 5) {
            score += 3 + (runC - 5);
          }
          runC = 1;
        }
      }
      if (runC >= 5) {
        score += 3 + (runC - 5);
      }
    }
    return score;
  }

  function markReserved(m) {
    var size = m.length;
    var reserved = [];
    var r;
    var c;
    for (r = 0; r < size; r += 1) {
      reserved[r] = [];
      for (c = 0; c < size; c += 1) {
        reserved[r][c] = m[r][c] !== null;
      }
    }
    return reserved;
  }

  function encode(text) {
    var raw = String(text || "");
    var ver = pickVersion(raw.length);
    if (!ver) {
      return null;
    }
    var data = encodeData(raw, ver);
    var codewords = encodeBlocks(data, ver);
    var base = makeMatrix(ver.size);
    placeFinder(base, 0, 0);
    placeFinder(base, 0, ver.size - 7);
    placeFinder(base, ver.size - 7, 0);
    fillRect(base, 0, 7, 8, 1, 0);
    fillRect(base, 7, 0, 1, 8, 0);
    fillRect(base, 0, ver.size - 8, 8, 1, 0);
    fillRect(base, 7, ver.size - 8, 1, 8, 0);
    fillRect(base, ver.size - 8, 0, 1, 8, 0);
    fillRect(base, ver.size - 8, 7, 8, 1, 0);
    placeAlign(base, ver.align);
    placeTiming(base);
    reserveFormat(base);
    var reserved = markReserved(base);
    placeData(base, codewords);
    base.reserved = reserved;
    var best = null;
    var bestScore = 1e9;
    var mask;
    for (mask = 0; mask < 8; mask += 1) {
      var trial = applyMask(base, mask);
      placeFormat(trial, mask);
      var score = penalty(trial);
      if (score < bestScore) {
        bestScore = score;
        best = trial;
      }
    }
    return best;
  }

  function draw(canvas, text, scale) {
    var matrix = encode(text);
    if (!canvas || !matrix) {
      return false;
    }
    var size = matrix.length;
    var px = scale || 4;
    var quiet = 2;
    canvas.width = (size + quiet * 2) * px;
    canvas.height = canvas.width;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f4f6fb";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#141820";
    var r;
    var c;
    for (r = 0; r < size; r += 1) {
      for (c = 0; c < size; c += 1) {
        if (matrix[r][c]) {
          ctx.fillRect((c + quiet) * px, (r + quiet) * px, px, px);
        }
      }
    }
    return true;
  }

  TC.qr = {
    encode: encode,
    draw: draw
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
