(function (root, factory) {
  const api = factory();
  root.NabatDielineEngine = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const BLEED_UNITS = 20; // 2.0 mm in 0.1 mm units
  const GLUE_SEAM_UNITS = 64; // 0.25 in = 6.35 mm (~6.4 mm)

  const WIDTH_PRESETS = {
    '6.0': { widthIn: 6.0, trimW: 1524, glueW: 60, label: '6.00"' },
    '6.25': { widthIn: 6.25, trimW: 1588, glueW: 64, label: '6.25"' },
    '6.5': { widthIn: 6.5, trimW: 1651, glueW: 64, label: '6.50"' }
  };

  const HEIGHT_PRESETS = {
    '2.75': { heightIn: 2.75, trimH: 699, label: '2.75"' },
    '3.0': { heightIn: 3.0, trimH: 762, label: '3.00"' }
  };

  const PALETTES = {
    paper: {
      name: 'Warm Ivory Flagship',
      bg: '#F4F2EE',
      panelSoft: '#ECEAE3',
      ink: '#2F332B',
      olive: '#55632A',
      oliveText: '#F4F2EE',
      gold: '#C5AD70',
      goldInk: '#9E8242',
      muted: '#43463F',
      divider: '#CDCCC7',
      herbOlive: '#55632A',
      herbGold: '#C5AD70',
      glueBg: 'rgba(85, 99, 42, 0.09)',
      glueStroke: '#55632A',
      barcodeBg: '#FFFFFF',
      barcodeInk: '#1E201C'
    },
    moss: {
      name: 'Moss Nocturne Companion',
      bg: '#2F332B',
      panelSoft: '#272B24',
      ink: '#FFFFFF',
      olive: '#C5AD70',
      oliveText: '#2F332B',
      gold: '#C5AD70',
      goldInk: '#C5AD70',
      muted: '#D0D3C4',
      divider: '#4F524A',
      herbOlive: '#9AA66C',
      herbGold: '#C5AD70',
      glueBg: 'rgba(197, 173, 112, 0.14)',
      glueStroke: '#C5AD70',
      barcodeBg: '#F4F2EE',
      barcodeInk: '#1E201C'
    }
  };

  // Strict Cormorant Garamond Medium glyphs for OPAAR lockup consistency
  const OPAAR_RUNS = {
    O: 'M 366 -12 Q 294 -12 235.5 13.5 Q 177 39 135.5 84 Q 94 129 71.5 187.5 Q 49 246 49 312 Q 49 393 80.5 454 Q 112 515 164 555.5 Q 216 596 278 616 Q 340 636 401 636 Q 475 636 533.5 609.5 Q 592 583 633 538 Q 674 493 695.5 436 Q 717 379 717 319 Q 717 249 689 189 Q 661 129 612.5 84 Q 564 39 500.5 13.5 Q 437 -12 366 -12 Z M 401 10 Q 464 10 515.5 42.5 Q 567 75 596.5 137.5 Q 626 200 626 291 Q 626 384 593.5 456.5 Q 561 529 501.5 570.5 Q 442 612 360 612 Q 255 612 197.5 541 Q 140 470 140 347 Q 140 276 158.5 214.5 Q 177 153 212 107 Q 247 61 295 35.5 Q 343 10 401 10 Z',
    P: 'M 200 85 Q 200 55 207.5 39.5 Q 215 24 239 18 Q 263 12 311 12 Q 314 12 314 6 Q 314 0 311 0 Q 279 0 241.5 1 Q 204 2 160 2 Q 127 2 95.5 1 Q 64 0 39 0 Q 37 0 37 6 Q 37 12 39 12 Q 74 12 91.5 17 Q 109 22 114.5 37 Q 120 52 120 81 L 120 544 Q 120 573 114.5 587.5 Q 109 602 91.5 607.5 Q 74 613 39 613 Q 37 613 37 619 Q 37 625 39 625 Q 64 625 95 623.5 Q 126 622 159 622 Q 185 622 222.5 625 Q 260 628 298 628 Q 356 628 402.5 611 Q 449 594 477 558 Q 505 522 506 464 Q 506 412 487 374 Q 468 336 435.5 311 Q 403 286 363.5 274 Q 324 262 286 262 Q 274 262 261.5 263 Q 249 264 238 267 Q 234 268 235.5 274.5 Q 237 281 240 280 Q 249 278 258.5 277 Q 268 276 275 276 Q 313 276 345 294 Q 377 312 397 349.5 Q 417 387 417 443 Q 417 497 398.5 534 Q 380 571 347 591 Q 314 611 271 611 Q 243 611 227.5 607 Q 212 603 206 588 Q 200 573 200 542 Z',
    A: 'M 187 261 L 199 283 L 471 283 L 478 261 Z M 704 12 Q 709 12 709 6 Q 709 0 704 0 Q 675 0 644.5 2 Q 614 4 585 4 Q 553 4 529.5 2 Q 506 0 477 0 Q 473 0 473 6 Q 473 12 477 12 Q 526 12 537 27.5 Q 548 43 526 89 L 311 536 L 343 584 L 148 132 Q 122 71 145 41.5 Q 168 12 231 12 Q 236 12 236 6 Q 236 0 231 0 Q 201 0 176 2 Q 151 4 113 4 Q 76 4 53.5 2 Q 31 0 -1 0 Q -5 0 -5 6 Q -5 12 -1 12 Q 26 12 46 22.5 Q 66 33 84.5 61 Q 103 89 125 141 L 338 632 Q 339 635 345 635.5 Q 351 636 352 632 L 592 137 Q 616 88 633.5 60.5 Q 651 33 668 22.5 Q 685 12 704 12 Z',
    R: 'M 546 0 Q 530 0 493.5 38.5 Q 457 77 406 148.5 Q 355 220 291 319 L 358 340 Q 442 219 500.5 147 Q 559 75 604 43.5 Q 649 12 690 12 Q 693 12 693 6 Q 693 0 690 0 Q 634 0 598.5 0 Q 563 0 546 0 Z M 306 628 Q 390 628 434.5 592.5 Q 479 557 479 498 Q 479 442 447 398 Q 415 354 363.5 329 Q 312 304 253 304 Q 241 304 228 304.5 Q 215 305 204 306 L 204 81 Q 204 52 209.5 37 Q 215 22 232.5 17 Q 250 12 285 12 Q 288 12 288 6 Q 288 0 285 0 Q 260 0 230 1 Q 200 2 164 2 Q 130 2 99 1 Q 68 0 43 0 Q 40 0 40 6 Q 40 12 43 12 Q 77 12 94.5 17 Q 112 22 118.5 37 Q 125 52 125 81 L 125 544 Q 125 573 119 587.5 Q 113 602 96 607.5 Q 79 613 44 613 Q 42 613 42 619 Q 42 625 44 625 Q 69 625 99.5 623.5 Q 130 622 164 622 Q 196 622 236 625 Q 276 628 306 628 Z M 397 466 Q 397 522 382 553.5 Q 367 585 339.5 598 Q 312 611 275 611 Q 237 611 220.5 597.5 Q 204 584 204 542 L 204 331 Q 218 330 234.5 329 Q 251 328 263 328 Q 337 328 367 362 Q 397 396 397 466 Z'
  };

  const OPAAR_SPECS = {
    O: { advance: 766, start: 49, end: 717 },
    P: { advance: 546, start: 37, end: 506 },
    A: { advance: 706, start: -5, end: 709 },
    R: { advance: 681, start: 40, end: 693 }
  };

  const PAIR_KERNS = { OP: -15, PA: -20, AA: 5, AR: -15 };

  function buildOpaarWordmarkRuns() {
    const letters = ['O', 'P', 'A', 'A', 'R'];
    const tracking = 75;
    let cursor = -OPAAR_SPECS.O.start;
    const runs = [];
    for (let i = 0; i < letters.length; i += 1) {
      const ch = letters[i];
      const spec = OPAAR_SPECS[ch];
      runs.push({ xUpm: cursor, d: OPAAR_RUNS[ch] });
      if (i < letters.length - 1) {
        cursor += spec.advance + tracking + (PAIR_KERNS[ch + letters[i + 1]] || 0);
      } else {
        cursor += spec.end;
      }
    }
    return { runs, widthUpm: cursor };
  }

  // Real valid EAN-13 barcode module encoder
  const EAN_L = [
    '0001101', '0011001', '0010011', '0111101', '0100011',
    '0110001', '0101111', '0111011', '0110111', '0001011'
  ];
  const EAN_G = [
    '0100111', '0110011', '0011011', '0100001', '0011101',
    '0111001', '0000101', '0010001', '0001001', '0010111'
  ];
  const EAN_R = [
    '1110010', '1100110', '1101100', '1000010', '1011100',
    '1001110', '1010000', '1000100', '1001000', '1110100'
  ];
  const EAN_PARITY = [
    'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
    'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'
  ];

  function encodeEan13(rawInput) {
    const clean = String(rawInput || '').replace(/\D/g, '');
    const base12 = (clean + '890600101501').slice(0, 12);
    let sum = 0;
    for (let i = 0; i < 12; i += 1) {
      const digit = Number(base12[i]);
      sum += i % 2 === 0 ? digit : digit * 3;
    }
    const check = (10 - (sum % 10)) % 10;
    const digits = base12 + String(check);
    const parity = EAN_PARITY[Number(digits[0])];

    let pattern = '101'; // Left guard
    for (let i = 1; i <= 6; i += 1) {
      const d = Number(digits[i]);
      pattern += parity[i - 1] === 'G' ? EAN_G[d] : EAN_L[d];
    }
    pattern += '01010'; // Center guard
    for (let i = 7; i <= 12; i += 1) {
      pattern += EAN_R[Number(digits[i])];
    }
    pattern += '101'; // Right guard

    return { digits, pattern };
  }

  // Pure-JS ISO/IEC 18004 QR Code Matrix Encoder (ECC Level M, Byte Mode, Versions 1–8)
  const QR_GF_EXP = new Uint8Array(512);
  const QR_GF_LOG = new Uint8Array(256);
  {
    let val = 1;
    for (let i = 0; i < 255; i += 1) {
      QR_GF_EXP[i] = val;
      QR_GF_LOG[val] = i;
      val <<= 1;
      if (val & 0x100) val ^= 0x11d;
    }
    for (let i = 255; i < 512; i += 1) {
      QR_GF_EXP[i] = QR_GF_EXP[i - 255];
    }
  }

  function qrGfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
  }

  function qrRsDivisor(degree) {
    let coeffs = [1];
    for (let i = 0; i < degree; i += 1) {
      const next = new Array(coeffs.length + 1).fill(0);
      const factor = QR_GF_EXP[i];
      for (let j = 0; j < coeffs.length; j += 1) {
        next[j] ^= coeffs[j];
        next[j + 1] ^= qrGfMul(coeffs[j], factor);
      }
      coeffs = next;
    }
    return coeffs;
  }

  function qrRsRemainder(data, ecCount) {
    const gen = qrRsDivisor(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i += 1) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j += 1) {
          rem[j] ^= qrGfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // ECC M specs: [version, size, maxBytes, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, alignCoords, remBits]
  const QR_SPECS_M = [
    [1, 21, 14, 10, 1, 16, 0, 0, [], 0],
    [2, 25, 26, 16, 1, 28, 0, 0, [6, 18], 7],
    [3, 29, 42, 26, 1, 44, 0, 0, [6, 22], 7],
    [4, 33, 62, 18, 2, 32, 0, 0, [6, 26], 7],
    [5, 37, 84, 24, 2, 43, 0, 0, [6, 30], 7],
    [6, 41, 106, 16, 4, 27, 0, 0, [6, 34], 7],
    [7, 45, 122, 18, 4, 31, 0, 0, [6, 22, 38], 0],
    [8, 49, 152, 22, 2, 38, 2, 39, [6, 24, 42], 0]
  ];

  function toUtf8Bytes(text) {
    if (typeof TextEncoder === 'function') {
      return Array.from(new TextEncoder().encode(String(text || '')));
    }
    const str = unescape(encodeURIComponent(String(text || '')));
    const out = [];
    for (let i = 0; i < str.length; i += 1) out.push(str.charCodeAt(i));
    return out;
  }

  function qrMaskFn(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  }

  function qrPenaltyScore(grid, size) {
    let score = 0;
    // Rule 1: adjacent modules in row/col
    for (let r = 0; r < size; r += 1) {
      let runColor = grid[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c += 1) {
        if (grid[r][c] === runColor) {
          runLen += 1;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = grid[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c += 1) {
      let runColor = grid[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r += 1) {
        if (grid[r][c] === runColor) {
          runLen += 1;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = grid[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r += 1) {
      for (let c = 0; c < size - 1; c += 1) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    // Rule 3: finder-like 1:1:3:1:1 patterns
    const checkSeq = (arr, idx) => (
      idx + 10 < arr.length
      && arr[idx] === 1 && arr[idx + 1] === 0 && arr[idx + 2] === 1 && arr[idx + 3] === 1
      && arr[idx + 4] === 1 && arr[idx + 5] === 0 && arr[idx + 6] === 1
      && arr[idx + 7] === 0 && arr[idx + 8] === 0 && arr[idx + 9] === 0 && arr[idx + 10] === 0
    ) || (
      idx + 10 < arr.length
      && arr[idx] === 0 && arr[idx + 1] === 0 && arr[idx + 2] === 0 && arr[idx + 3] === 0
      && arr[idx + 4] === 1 && arr[idx + 5] === 0 && arr[idx + 6] === 1
      && arr[idx + 7] === 1 && arr[idx + 8] === 1 && arr[idx + 9] === 0 && arr[idx + 10] === 1
    );
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c <= size - 11; c += 1) {
        if (checkSeq(grid[r], c)) score += 40;
      }
    }
    for (let c = 0; c < size; c += 1) {
      const col = new Array(size);
      for (let r = 0; r < size; r += 1) col[r] = grid[r][c];
      for (let r = 0; r <= size - 11; r += 1) {
        if (checkSeq(col, r)) score += 40;
      }
    }
    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (grid[r][c]) dark += 1;
      }
    }
    const pct = (dark * 100) / (size * size);
    const k = Math.min(Math.abs(Math.floor(pct / 5) * 5 - 50), Math.abs(Math.ceil(pct / 5) * 5 - 50));
    score += Math.floor(k / 5) * 10;
    return score;
  }

  function encodeQr(rawText) {
    const cleanUrl = String(rawText || '').trim() || 'https://opaar.shop/shop/nabat/';
    let bytes = toUtf8Bytes(cleanUrl);
    let spec = QR_SPECS_M.find(entry => bytes.length <= entry[2]);
    if (!spec) {
      bytes = bytes.slice(0, QR_SPECS_M[QR_SPECS_M.length - 1][2]);
      spec = QR_SPECS_M[QR_SPECS_M.length - 1];
    }
    const [version, size, , ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, alignCoords] = spec;
    const totalDataCodewords = g1Blocks * g1Data + g2Blocks * g2Data;

    // Bit buffer
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const maxDataBits = totalDataCodewords * 8;
    const termLen = Math.min(4, maxDataBits - bits.length);
    for (let i = 0; i < termLen; i += 1) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCodewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byteVal = 0;
      for (let j = 0; j < 8; j += 1) byteVal = (byteVal << 1) | bits[i + j];
      dataCodewords.push(byteVal);
    }
    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (dataCodewords.length < totalDataCodewords) {
      dataCodewords.push(padBytes[padIdx % 2]);
      padIdx += 1;
    }

    // Split into RS blocks
    const blocks = [];
    let offset = 0;
    for (let b = 0; b < g1Blocks; b += 1) {
      const slice = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      blocks.push({ data: slice, ec: qrRsRemainder(slice, ecPerBlock) });
    }
    for (let b = 0; b < g2Blocks; b += 1) {
      const slice = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      blocks.push({ data: slice, ec: qrRsRemainder(slice, ecPerBlock) });
    }

    const interleaved = [];
    const maxBlockData = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxBlockData; i += 1) {
      for (const blk of blocks) {
        if (i < blk.data.length) interleaved.push(blk.data[i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i += 1) {
      for (const blk of blocks) {
        interleaved.push(blk.ec[i]);
      }
    }

    const allBits = [];
    for (const cw of interleaved) {
      for (let b = 7; b >= 0; b -= 1) allBits.push((cw >> b) & 1);
    }

    // Build function pattern grid
    const base = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        base[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr += 1) {
        for (let dc = -1; dc <= 7; dc += 1) {
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r0 + dr, c0 + dc, inBox && (border || inner) ? 1 : 0);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    for (const ar of alignCoords) {
      for (const ac of alignCoords) {
        let overlap = false;
        for (let dr = -2; dr <= 2; dr += 1) {
          for (let dc = -2; dc <= 2; dc += 1) {
            if (isFunc[ar + dr][ac + dc]) overlap = true;
          }
        }
        if (overlap) continue;
        for (let dr = -2; dr <= 2; dr += 1) {
          for (let dc = -2; dc <= 2; dc += 1) {
            const onEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setFunc(ar + dr, ac + dc, onEdge ? 1 : 0);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      const bit = i % 2 === 0 ? 1 : 0;
      if (!isFunc[6][i]) setFunc(6, i, bit);
      if (!isFunc[i][6]) setFunc(i, 6, bit);
    }

    // Dark module & reserve format info
    setFunc(size - 8, 8, 1);
    for (let i = 0; i < 9; i += 1) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i += 1) isFunc[8][i] = 1;
    for (let i = size - 7; i < size; i += 1) isFunc[i][8] = 1;

    // Version info for versions >= 7
    if (version >= 7) {
      let rem = version << 12;
      for (let i = 5; i >= 0; i -= 1) {
        if ((rem >> (i + 12)) & 1) rem ^= 0x1f25 << i;
      }
      const verBits = (version << 12) | rem;
      for (let i = 0; i < 18; i += 1) {
        const bit = (verBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits in zigzag
    let bitCursor = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert += 1) {
        for (let j = 0; j < 2; j += 1) {
          const c = right - j;
          const upward = ((right + 1) & 2) === 0;
          const r = upward ? size - 1 - vert : vert;
          if (!isFunc[r][c]) {
            base[r][c] = bitCursor < allBits.length ? allBits[bitCursor] : 0;
            bitCursor += 1;
          }
        }
      }
    }

    // Evaluate masks 0..7 and apply best
    let bestMask = 0;
    let bestScore = Infinity;
    let bestGrid = null;

    for (let m = 0; m < 8; m += 1) {
      const cand = base.map(row => new Uint8Array(row));
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (!isFunc[r][c] && qrMaskFn(m, r, c)) {
            cand[r][c] ^= 1;
          }
        }
      }
      // Write format info (EC Level M = 0b00)
      const data5 = m;
      let rem = data5 << 10;
      for (let i = 4; i >= 0; i -= 1) {
        if ((rem >> (i + 10)) & 1) rem ^= 0x537 << i;
      }
      const fmt = ((data5 << 10) | rem) ^ 0x5412;
      for (let k = 0; k <= 5; k += 1) cand[k][8] = (fmt >> k) & 1;
      cand[7][8] = (fmt >> 6) & 1;
      cand[8][8] = (fmt >> 7) & 1;
      cand[8][7] = (fmt >> 8) & 1;
      for (let k = 9; k <= 14; k += 1) cand[8][14 - k] = (fmt >> k) & 1;
      for (let k = 0; k <= 7; k += 1) cand[8][size - 1 - k] = (fmt >> k) & 1;
      for (let k = 8; k <= 14; k += 1) cand[size - 15 + k][8] = (fmt >> k) & 1;
      cand[size - 8][8] = 1;

      const penalty = qrPenaltyScore(cand, size);
      if (penalty < bestScore) {
        bestScore = penalty;
        bestMask = m;
        bestGrid = cand;
      }
    }

    return {
      text: cleanUrl,
      version,
      size,
      mask: bestMask,
      modules: bestGrid
    };
  }

  function buildQrModulesSvgPath(qr, originX, originY, drawSize) {
    const mod = drawSize / qr.size;
    const mStr = mod.toFixed(3);
    let d = '';
    for (let r = 0; r < qr.size; r += 1) {
      let c = 0;
      while (c < qr.size) {
        if (qr.modules[r][c]) {
          let run = 1;
          while (c + run < qr.size && qr.modules[r][c + run]) run += 1;
          const x = (originX + c * mod).toFixed(2);
          const y = (originY + r * mod).toFixed(2);
          const w = (run * mod + 0.02).toFixed(2);
          d += `M${x} ${y}h${w}v${mStr}h-${w}Z`;
          c += run;
        } else {
          c += 1;
        }
      }
    }
    return d;
  }

  function formatQrHostLabel(url) {
    return String(url || 'https://opaar.shop/shop/nabat/')
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '');
  }

  function buildStandaloneQrSvg(rawUrl, options = {}) {
    const qr = encodeQr(rawUrl);
    const palette = options.variant === 'moss' ? PALETTES.moss : PALETTES.paper;
    const includeCaption = options.includeCaption !== false;
    const bg = options.transparent ? 'none' : '#FFFFFF';
    const ink = options.variant === 'moss' ? '#1E201C' : (options.ink || '#1E201C');
    const quiet = 4;
    const totalMods = qr.size + quiet * 2;
    const unit = 10;
    const qrWidth = totalMods * unit;
    const footerH = includeCaption ? 74 : 0;
    const totalH = qrWidth + footerH;
    const pathD = buildQrModulesSvgPath(qr, quiet * unit, quiet * unit, qr.size * unit);
    const displayHost = formatQrHostLabel(qr.text);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="${includeCaption ? '72mm' : '60mm'}" viewBox="0 0 ${qrWidth} ${totalH}" role="img" aria-label="QR code linking to ${escapeXml(qr.text)}">
  <title>OPAAR NABAT QR Code — ${escapeXml(qr.text)}</title>
  ${bg !== 'none' ? `<rect x="0" y="0" width="${qrWidth}" height="${totalH}" fill="${bg}" />` : ''}
  <path fill="${ink}" d="${pathD}" />
  ${includeCaption ? `<line x1="${quiet * unit}" y1="${qrWidth + 4}" x2="${qrWidth - quiet * unit}" y2="${qrWidth + 4}" stroke="#CDCCC7" stroke-width="1.2" />
  <text x="${qrWidth / 2}" y="${qrWidth + 28}" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="14" font-weight="700" letter-spacing="2" fill="${palette.olive === '#C5AD70' ? '#55632A' : palette.olive}">OPAAR · NABAT 15 mL</text>
  <text x="${qrWidth / 2}" y="${qrWidth + 52}" text-anchor="middle" font-family="'Manrope', monospace" font-size="13.5" font-weight="600" fill="${ink}">${escapeXml(displayHost)}</text>` : ''}
</svg>`;
  }

  async function renderStandaloneQrCanvas(canvas, rawUrl, options = {}) {
    await ensureCanvasFonts();
    const qr = encodeQr(rawUrl);
    const includeCaption = options.includeCaption !== false;
    const sizePx = Number(options.sizePx) || 1200;
    const quiet = 4;
    const totalMods = qr.size + quiet * 2;
    const modPx = sizePx / totalMods;
    const footerPx = includeCaption ? Math.round(sizePx * 0.2) : 0;

    canvas.width = sizePx;
    canvas.height = sizePx + footerPx;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = options.ink || '#1E201C';
    for (let r = 0; r < qr.size; r += 1) {
      for (let c = 0; c < qr.size; c += 1) {
        if (qr.modules[r][c]) {
          const x = Math.round((quiet + c) * modPx);
          const y = Math.round((quiet + r) * modPx);
          const x2 = Math.round((quiet + c + 1) * modPx);
          const y2 = Math.round((quiet + r + 1) * modPx);
          ctx.fillRect(x, y, x2 - x, y2 - y);
        }
      }
    }

    if (includeCaption) {
      const margin = Math.round(quiet * modPx);
      ctx.strokeStyle = '#CDCCC7';
      ctx.lineWidth = Math.max(1.5, Math.round(sizePx / 450));
      ctx.beginPath();
      ctx.moveTo(margin, sizePx + Math.round(footerPx * 0.08));
      ctx.lineTo(sizePx - margin, sizePx + Math.round(footerPx * 0.08));
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#55632A';
      ctx.font = `700 ${Math.round(sizePx * 0.036)}px "Manrope", sans-serif`;
      ctx.fillText('OPAAR · NABAT 15 mL', sizePx / 2, sizePx + Math.round(footerPx * 0.44));

      ctx.fillStyle = '#1E201C';
      ctx.font = `600 ${Math.round(sizePx * 0.035)}px "Manrope", monospace`;
      ctx.fillText(formatQrHostLabel(qr.text), sizePx / 2, sizePx + Math.round(footerPx * 0.78));
    }
    return { width: canvas.width, height: canvas.height, url: qr.text, version: qr.version };
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function wrapWords(text, maxChars) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      if ((current + ' ' + words[i]).length <= maxChars) {
        current += ' ' + words[i];
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines.slice(0, 3);
  }

  function resolveWidth(widthKey) {
    const num = Number(widthKey);
    if (Number.isFinite(num)) {
      const match = Object.values(WIDTH_PRESETS).find(p => Math.abs(p.widthIn - num) < 0.02);
      if (match) return match;
    }
    return WIDTH_PRESETS['6.25'];
  }

  function resolveHeight(heightKey) {
    const num = Number(heightKey);
    if (Number.isFinite(num)) {
      const match = Object.values(HEIGHT_PRESETS).find(p => Math.abs(p.heightIn - num) < 0.02);
      if (match) return match;
    }
    return HEIGHT_PRESETS['3.0'];
  }

  function computeMetrics(options = {}) {
    const widthPreset = resolveWidth(options.widthIn);
    const heightPreset = resolveHeight(options.heightIn);
    const dpi = Number(options.dpi) === 300 ? 300 : 600;
    const includeBleed = options.includeBleed !== false;
    const trimW = widthPreset.trimW;
    const trimH = heightPreset.trimH;
    const glueW = widthPreset.glueW || GLUE_SEAM_UNITS;
    const liveW = trimW - glueW;
    const panelW = Math.round(liveW / 3);
    const totalW = trimW + BLEED_UNITS * 2;
    const totalH = trimH + BLEED_UNITS * 2;
    const outW = includeBleed ? totalW : trimW;
    const outH = includeBleed ? totalH : trimH;
    const scalePx = dpi / 254;
    const pxW = Math.round(outW * scalePx);
    const pxH = Math.round(outH * scalePx);
    const bodyHeightMm = 76.2; // 3.00 in straight cylindrical body
    const clearanceEachMm = Math.max(0, (bodyHeightMm - trimH / 10) / 2);

    return {
      widthIn: widthPreset.widthIn,
      heightIn: heightPreset.heightIn,
      trimW,
      trimH,
      glueW,
      glueIn: Number((glueW / 254).toFixed(2)),
      glueMm: Number((glueW / 10).toFixed(1)),
      liveW,
      panelW,
      panelIn: Number((panelW / 254).toFixed(2)),
      panelMm: Number((panelW / 10).toFixed(1)),
      bleed: BLEED_UNITS,
      totalW,
      totalH,
      trimMmW: Number((trimW / 10).toFixed(1)),
      trimMmH: Number((trimH / 10).toFixed(1)),
      totalMmW: Number((totalW / 10).toFixed(1)),
      totalMmH: Number((totalH / 10).toFixed(1)),
      dpi,
      includeBleed,
      pxW,
      pxH,
      clearanceEachMm: Number(clearanceEachMm.toFixed(1))
    };
  }

  function computeLayout(state = {}) {
    const metrics = computeMetrics(state);
    const variant = state.variant === 'moss' ? 'moss' : 'paper';
    const palette = PALETTES[variant];
    const scaleX = metrics.panelW / 508;
    const scaleY = metrics.trimH / 762;
    const taglineText = state.tagline || 'Thirteen botanicals, steeped slowly for body, breath, and daily ritual.';
    const rf = state.runFields || {};
    const run = {
      batchNo: (rf.batchNo || 'Batch: NB-01').trim(),
      mfgDate: (rf.mfgDate || 'Mfg: 11/2026').trim(),
      expDate: (rf.expDate || 'Exp: 11/2028').trim(),
      mrpBdt: (rf.mrpBdt || 'MRP ৳220').trim(),
      researchCenter: (rf.researchCenter || 'Chittagong Unani Research Center').trim(),
      originLine: (rf.originLine || 'OPAAR · Dhaka · opaar.shop').trim(),
      glanceLine: (rf.glanceLine || '13 BOTANICALS · HAND-BLENDED · UNANI CRAFT').trim(),
      qrUrl: (rf.qrUrl || 'https://opaar.shop/shop/nabat/').trim(),
      barcodeDigits: (rf.barcodeDigits || '8906001015012').trim()
    };
    const ingredients = Array.isArray(state.ingredients) ? state.ingredients : [];

    return {
      variant,
      metrics,
      palette,
      scaleX,
      scaleY,
      taglineLines: wrapWords(taglineText, 38),
      run,
      ingredients,
      qr: encodeQr(run.qrUrl),
      barcode: encodeEan13(run.barcodeDigits)
    };
  }

  // Graceful soft-faded corner herb sprig geometry (localized near outer corners only, clear of copy)
  function buildCornerHerbSprigSvg(x, y, sx, sy, rotDeg, palette, opacity = 0.2) {
    return `<g transform="translate(${x} ${y}) rotate(${rotDeg}) scale(${sx} ${sy})" opacity="${opacity}" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 0 C18 -46 42 -96 86 -144" stroke="${palette.herbOlive}" stroke-width="2.1" />
      <path d="M16 -34 C4 -48 -14 -56 -32 -52 C-20 -36 -4 -28 16 -34 Z" fill="${palette.herbOlive}" stroke="${palette.herbOlive}" stroke-width="1" />
      <path d="M24 -52 C42 -66 64 -70 80 -60 C64 -46 42 -42 24 -52 Z" fill="${palette.herbGold}" stroke="${palette.herbOlive}" stroke-width="1" />
      <path d="M40 -82 C26 -102 10 -116 -12 -116 C-2 -94 14 -82 40 -82 Z" fill="${palette.herbOlive}" stroke="${palette.herbOlive}" stroke-width="1" />
      <path d="M54 -102 C74 -116 98 -116 112 -104 C96 -90 72 -90 54 -102 Z" fill="${palette.herbOlive}" stroke="${palette.herbOlive}" stroke-width="1" />
      <path d="M72 -126 C64 -146 66 -166 78 -178 C88 -160 88 -140 72 -126 Z" fill="${palette.herbGold}" stroke="${palette.herbOlive}" stroke-width="1" />
      <circle cx="88" cy="-148" r="3.4" fill="${palette.herbGold}" />
      <circle cx="102" cy="-136" r="2.6" fill="${palette.herbOlive}" />
    </g>`;
  }

  function drawCornerHerbSprigCanvas(ctx, x, y, sx, sy, rotDeg, palette, opacity = 0.2) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate((rotDeg * Math.PI) / 180);
    ctx.scale(sx, sy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = palette.herbOlive;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(18, -46, 42, -96, 86, -144);
    ctx.stroke();

    const drawLeaf = (pathFn, fillHex) => {
      ctx.beginPath();
      pathFn();
      ctx.fillStyle = fillHex;
      ctx.fill();
      ctx.strokeStyle = palette.herbOlive;
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    drawLeaf(() => {
      ctx.moveTo(16, -34);
      ctx.bezierCurveTo(4, -48, -14, -56, -32, -52);
      ctx.bezierCurveTo(-20, -36, -4, -28, 16, -34);
    }, palette.herbOlive);

    drawLeaf(() => {
      ctx.moveTo(24, -52);
      ctx.bezierCurveTo(42, -66, 64, -70, 80, -60);
      ctx.bezierCurveTo(64, -46, 42, -42, 24, -52);
    }, palette.herbGold);

    drawLeaf(() => {
      ctx.moveTo(40, -82);
      ctx.bezierCurveTo(26, -102, 10, -116, -12, -116);
      ctx.bezierCurveTo(-2, -94, 14, -82, 40, -82);
    }, palette.herbOlive);

    drawLeaf(() => {
      ctx.moveTo(54, -102);
      ctx.bezierCurveTo(74, -116, 98, -116, 112, -104);
      ctx.bezierCurveTo(96, -90, 72, -90, 54, -102);
    }, palette.herbOlive);

    drawLeaf(() => {
      ctx.moveTo(72, -126);
      ctx.bezierCurveTo(64, -146, 66, -166, 78, -178);
      ctx.bezierCurveTo(88, -160, 88, -140, 72, -126);
    }, palette.herbGold);

    ctx.fillStyle = palette.herbGold;
    ctx.beginPath();
    ctx.arc(88, -148, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.herbOlive;
    ctx.beginPath();
    ctx.arc(102, -136, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Minimal hairline botanical attribute icons for Right Panel (NO third-party circular badges)
  function buildAttributeIconsSvg(x, yRows, palette) {
    const [y1, y2, y3] = yRows;
    return `<g fill="none" stroke="${palette.olive}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
      <!-- Leaf sprig -->
      <path d="M${x} ${y1 + 5} C${x} ${y1 - 8} ${x + 11} ${y1 - 14} ${x + 18} ${y1 - 12} C${x + 16} ${y1 - 1} ${x + 9} ${y1 + 5} ${x} ${y1 + 5} Z" />
      <path d="M${x} ${y1 + 6} L${x + 12} ${y1 - 6}" />
      <!-- Pure oil drop -->
      <path d="M${x + 9} ${y2 - 13} C${x + 16} ${y2 - 4} ${x + 17} ${y2 + 3} ${x + 9} ${y2 + 7} C${x + 1} ${y2 + 3} ${x + 2} ${y2 - 4} ${x + 9} ${y2 - 13} Z" />
      <!-- Unani Research Folio -->
      <rect x="${x + 1}" y="${y3 - 12}" width="16" height="18" rx="1.5" />
      <line x1="${x + 5}" y1="${y3 - 6}" x2="${x + 13}" y2="${y3 - 6}" />
      <line x1="${x + 5}" y1="${y3 - 1}" x2="${x + 13}" y2="${y3 - 1}" />
    </g>`;
  }

  function drawAttributeIconsCanvas(ctx, x, yRows, palette) {
    const [y1, y2, y3] = yRows;
    ctx.save();
    ctx.strokeStyle = palette.olive;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x, y1 + 5);
    ctx.bezierCurveTo(x, y1 - 8, x + 11, y1 - 14, x + 18, y1 - 12);
    ctx.bezierCurveTo(x + 16, y1 - 1, x + 9, y1 + 5, x, y1 + 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y1 + 6);
    ctx.lineTo(x + 12, y1 - 6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 9, y2 - 13);
    ctx.bezierCurveTo(x + 16, y2 - 4, x + 17, y2 + 3, x + 9, y2 + 7);
    ctx.bezierCurveTo(x + 1, y2 + 3, x + 2, y2 - 4, x + 9, y2 - 13);
    ctx.stroke();

    ctx.strokeRect(x + 1, y3 - 12, 16, 18);
    ctx.beginPath();
    ctx.moveTo(x + 5, y3 - 6);
    ctx.lineTo(x + 13, y3 - 6);
    ctx.moveTo(x + 5, y3 - 1);
    ctx.lineTo(x + 13, y3 - 1);
    ctx.stroke();
    ctx.restore();
  }

  function buildSvg(state = {}) {
    const { variant, metrics, palette, scaleX, scaleY, taglineLines, run, ingredients, qr } = computeLayout(state);
    const { trimW, trimH, glueW, panelW, bleed, totalW, totalH } = metrics;
    const forExport = Boolean(state.forExport);
    const includeBleed = forExport ? metrics.includeBleed : true;
    const vx = includeBleed ? 0 : bleed;
    const vy = includeBleed ? 0 : bleed;
    const vw = includeBleed ? totalW : trimW;
    const vh = includeBleed ? totalH : trimH;
    const physMmW = (vw / 10).toFixed(1);
    const physMmH = (vh / 10).toFixed(1);
    const showTrimGuide = !forExport && state.showTrimGuide !== false;
    const showSafeGuide = !forExport && state.showSafeGuide !== false;
    const showGlueGuide = !forExport && state.showGlueGuide !== false;
    const pressMode = state.pressMode === 'hot-foil' ? 'hot-foil' : 'digital-bopp';
    const emblemD = state.emblemD || '';
    const isFoilAccent = pressMode === 'hot-foil';
    const gradId = `gold-foil-${variant}-${forExport ? 'exp' : 'view'}`;
    const goldFill = isFoilAccent ? `url(#${gradId})` : palette.gold;
    const arabicGoldFill = variant === 'paper' && !isFoilAccent ? palette.goldInk : goldFill;

    const defs = isFoilAccent
      ? `<defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#DFC88B" />
      <stop offset="50%" stop-color="#C5AD70" />
      <stop offset="100%" stop-color="#A68C4E" />
    </linearGradient>
  </defs>`
      : '';

    // 3 Panel X boundaries inside bleed
    const p1X0 = bleed;
    const p2X0 = bleed + panelW;
    const p3X0 = bleed + panelW * 2;
    const p3X1 = bleed + trimW - glueW;

    const padX = Math.round(36 * scaleX);

    // ── Decorative Faded Botanical Corner Sprigs (kept strictly outside reading columns)
    const herbsOpacity = variant === 'paper' ? 0.17 : 0.22;
    const cornersSvg = [
      buildCornerHerbSprigSvg(p1X0 + 8, bleed + trimH + 8, 0.92, 0.92, 18, palette, herbsOpacity),
      buildCornerHerbSprigSvg(p1X0 + 8, bleed + 12, 0.7, -0.7, -14, palette, herbsOpacity * 0.8),
      buildCornerHerbSprigSvg(p2X0 + 10, bleed + trimH + 6, 0.98, 0.98, 12, palette, herbsOpacity * 1.15),
      buildCornerHerbSprigSvg(p3X0 - 10, bleed + trimH + 6, -0.98, 0.98, -12, palette, herbsOpacity * 1.15),
      buildCornerHerbSprigSvg(p3X1 - 8, bleed + 10, -0.78, -0.78, 16, palette, herbsOpacity * 0.85)
    ].join('\n    ');

    // ── PANEL 1: LEFT — Dual-Language 13-Herb Ledger (100%) + Chittagong Unani Research Center
    const leftX = p1X0 + padX;
    const leftRight = p2X0 - padX;
    const ingStartY = Math.round(126 * scaleY);
    const ingSpan = Math.round(426 * scaleY);
    const ingStep = ingredients.length ? ingSpan / ingredients.length : 32;

    const ingSvg = ingredients.map((item, idx) => {
      const y = Number((ingStartY + idx * ingStep).toFixed(1));
      const lineY = Number((y + ingStep * 0.34).toFixed(1));
      return `<text x="${leftX}" y="${y}" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="13.2" font-weight="500" fill="${palette.ink}">${escapeXml(item.bn)} <tspan font-family="'Manrope', sans-serif" font-size="11.5" font-weight="500" fill="${palette.muted}">· ${escapeXml(item.en)}</tspan></text>`
        + `<text x="${leftRight}" y="${y}" font-family="'Manrope', sans-serif" font-size="12.5" font-weight="700" text-anchor="end" fill="${palette.ink}">${escapeXml(item.pct)}</text>`
        + `<line x1="${leftX}" y1="${lineY}" x2="${leftRight}" y2="${lineY}" stroke="${palette.divider}" stroke-width="0.65" />`;
    }).join('\n    ');

    const totalY = Math.round(ingStartY + ingredients.length * ingStep + 10);
    const researchBoxY = Math.round(602 * scaleY);
    const researchBoxH = Math.round(118 * scaleY);

    const panel1Svg = `
  <g>
    <text x="${leftX}" y="${Math.round(64 * scaleY)}" font-family="'Manrope', sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.8" fill="${palette.olive}">BOTANICAL FORMULA · ১00%</text>
    <text x="${leftX}" y="${Math.round(88 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="16.5" fill="${palette.muted}">Thirteen pure botanicals · small-batch blend</text>
    <line x1="${leftX}" y1="${Math.round(100 * scaleY)}" x2="${leftRight}" y2="${Math.round(100 * scaleY)}" stroke="${palette.olive}" stroke-width="1" />
    ${ingSvg}
    <text x="${leftX}" y="${totalY}" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="12.5" font-weight="700" fill="${palette.ink}">মোট ভেষজ উপাদান · Total</text>
    <text x="${leftRight}" y="${totalY}" font-family="'Manrope', sans-serif" font-size="13" font-weight="700" text-anchor="end" fill="${palette.olive}">100%</text>

    <rect x="${leftX}" y="${researchBoxY}" width="${leftRight - leftX}" height="${researchBoxH}" fill="${palette.panelSoft}" stroke="${palette.divider}" stroke-width="0.9" />
    <text x="${leftX + 16}" y="${researchBoxY + Math.round(28 * scaleY)}" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.6" fill="${palette.olive}">RESEARCH ASSOCIATION</text>
    <text x="${leftX + 16}" y="${researchBoxY + Math.round(58 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-size="20.5" font-weight="600" fill="${palette.ink}">${escapeXml(run.researchCenter)}</text>
    <text x="${leftX + 16}" y="${researchBoxY + Math.round(84 * scaleY)}" font-family="'Manrope', sans-serif" font-size="10.2" fill="${palette.muted}">Traditional Unani herbal infusion · No synthetic fragrance</text>
    <text x="${leftX + 16}" y="${researchBoxY + Math.round(102 * scaleY)}" font-family="'Manrope', sans-serif" font-size="10" fill="${palette.muted}">Read enclosed leaflet before first use</text>
  </g>`.replace('১00%', '১০০%');

    // ── PANEL 2: CENTER HERO — Exclusive 1.5x OPAAR Antique Gold Symbol + Tight OPAAR + NABAT + One-Glance Highlight
    const p2Cx = Math.round(p2X0 + panelW / 2);
    const emblemH = 104;
    const emblemW = Math.round(emblemH * (1892 / 2020));
    const emblemY = Math.round(62 * scaleY);
    const emblemScale = (emblemH / 596).toFixed(5);

    // Build tight Cormorant Garamond vector OPAAR wordmark scaled to cap height = 0.67 * emblemH (~1.5x emblem ratio!)
    const wordmarkData = buildOpaarWordmarkRuns();
    const wmScale = 0.044; // capPx = 636 * 0.044 = 28 -> emblem is ~3.5x mini-crest or at 0.068 capPx = 43.2, 65/43 = 1.50x!
    const emblemCrestH = 66;
    const emblemCrestScale = (emblemCrestH / 596).toFixed(5);
    const wmCapScale = 0.069; // capPx = 43.9 -> emblemCrestH / capPx = 1.50x!
    const wmWidth = wordmarkData.widthUpm * wmCapScale;
    const wmX = p2Cx - wmWidth / 2;
    const wmBaselineY = Math.round(182 * scaleY);
    const wordmarkPathsSvg = wordmarkData.runs.map(r =>
      `<g transform="translate(${(wmX + r.xUpm * wmCapScale).toFixed(2)} ${wmBaselineY}) scale(${wmCapScale} -${wmCapScale})"><path fill="${palette.ink}" fill-rule="nonzero" d="${r.d}" /></g>`
    ).join('');

    const ribbonY = Math.round(450 * scaleY);
    const ribbonH = Math.round(36 * scaleY);
    const ribbonW = Math.round(panelW - padX * 1.4);
    const tagStartY = Math.round(528 * scaleY);
    const tagSvg = taglineLines.map((line, i) =>
      `<text x="${p2Cx}" y="${tagStartY + i * Math.round(25 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="19.5" fill="${palette.muted}">${escapeXml(line)}</text>`
    ).join('\n    ');

    const panel2Svg = `
  <g>
    ${emblemD ? `<g transform="translate(${p2Cx - emblemCrestH / 2}, ${Math.round(58 * scaleY)}) scale(${emblemCrestScale})"><g transform="translate(0 596) scale(1 -1)"><path${!forExport ? ' id="opar-emblem-vector-path"' : ''} fill="${goldFill}" fill-rule="evenodd" d="${escapeXml(emblemD)}" /></g></g>` : ''}
    ${wordmarkPathsSvg}
    <g text-anchor="middle">
      <line x1="${p2Cx - 54}" y1="${Math.round(202 * scaleY)}" x2="${p2Cx + 54}" y2="${Math.round(202 * scaleY)}" stroke="${goldFill}" stroke-width="1.3" />
      <text x="${p2Cx}" y="${Math.round(234 * scaleY)}" font-family="'Manrope', sans-serif" font-size="13" font-weight="700" letter-spacing="2.8" fill="${palette.olive}">HANDMADE BOTANICAL OIL</text>
      <text x="${p2Cx}" y="${Math.round(332 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-size="82" font-weight="500" letter-spacing="6.5" fill="${palette.ink}">NABAT</text>
      <text x="${p2Cx}" y="${Math.round(406 * scaleY)}" font-family="'Amiri', Georgia, serif" font-size="52" fill="${arabicGoldFill}">نبات</text>

      <rect x="${p2Cx - ribbonW / 2}" y="${ribbonY}" width="${ribbonW}" height="${ribbonH}" fill="${palette.olive}" />
      <text x="${p2Cx}" y="${ribbonY + Math.round(ribbonH * 0.67)}" font-family="'Manrope', sans-serif" font-size="11.2" font-weight="700" letter-spacing="1.6" fill="${palette.oliveText}">${escapeXml(run.glanceLine)}</text>

      ${tagSvg}

      <text x="${p2Cx}" y="${Math.round(628 * scaleY)}" font-family="'Manrope', sans-serif" font-size="11" font-weight="600" letter-spacing="0.4" fill="${palette.olive}">In association with ${escapeXml(run.researchCenter)}</text>

      <line x1="${p2Cx - 64}" y1="${bleed + trimH - Math.round(56 * scaleY)}" x2="${p2Cx + 64}" y2="${bleed + trimH - Math.round(56 * scaleY)}" stroke="${palette.divider}" stroke-width="1" />
      <text x="${p2Cx}" y="${bleed + trimH - Math.round(26 * scaleY)}" font-family="'Manrope', sans-serif" font-size="15.5" font-weight="700" letter-spacing="2" fill="${palette.ink}">15 mL  ·  0.50 fl oz</text>
    </g>
  </g>`;

    // ── PANEL 3: RIGHT — Directions, Minimal Craft Icons, Dates, MRP, Origin & Scannable QR Code
    const rX = p3X0 + padX;
    const rRight = p3X1 - padX;
    const rW = rRight - rX;
    const iconY1 = Math.round(250 * scaleY);
    const iconY2 = Math.round(296 * scaleY);
    const iconY3 = Math.round(342 * scaleY);

    const metaY = Math.round(408 * scaleY);
    const barBoxY = Math.round(564 * scaleY);
    const barBoxH = Math.round(154 * scaleY);
    const qrTileSide = Math.min(Math.round(134 * scaleY), Math.round(barBoxH - 20));
    const qrModSide = qrTileSide - 18; // >= 9 unit (~0.9 mm) white quiet zone inside white QR card
    const qrBoxX = rX + 12;
    const qrBoxY = Math.round(barBoxY + (barBoxH - qrTileSide) / 2);
    const qrSvgPath = buildQrModulesSvgPath(qr, qrBoxX + 9, qrBoxY + 9, qrModSide);
    const qrTextX = qrBoxX + qrTileSide + 18;
    const qrHostText = formatQrHostLabel(qr.text);
    const qrHostLines = qrHostText.length > 22
      ? [qrHostText.slice(0, qrHostText.indexOf('/', 10) + 1 || 15), qrHostText.slice(qrHostText.indexOf('/', 10) + 1 || 15)]
      : [qrHostText];

    const panel3Svg = `
  <g>
    <text x="${rX}" y="${Math.round(64 * scaleY)}" font-family="'Manrope', sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.8" fill="${palette.olive}">DIRECTIONS &amp; STORAGE · ব্যবহারবিধি</text>
    <line x1="${rX}" y1="${Math.round(78 * scaleY)}" x2="${rRight}" y2="${Math.round(78 * scaleY)}" stroke="${palette.olive}" stroke-width="1" />
    <text x="${rX}" y="${Math.round(108 * scaleY)}" font-family="'Manrope', sans-serif" font-size="12.2" fill="${palette.ink}">Handmade small-batch infusion sealed in UV amber glass.</text>
    <text x="${rX}" y="${Math.round(132 * scaleY)}" font-family="'Manrope', sans-serif" font-size="12.2" fill="${palette.muted}">Read enclosed bilingual leaflet carefully before use.</text>
    <text x="${rX}" y="${Math.round(156 * scaleY)}" font-family="'Manrope', sans-serif" font-size="12.2" fill="${palette.muted}">Perform a patch test prior to topical application.</text>
    <text x="${rX}" y="${Math.round(180 * scaleY)}" font-family="'Manrope', sans-serif" font-size="12.2" fill="${palette.muted}">Keep tightly capped · Store cool below 25°C.</text>

    <line x1="${rX}" y1="${Math.round(208 * scaleY)}" x2="${rRight}" y2="${Math.round(208 * scaleY)}" stroke="${palette.divider}" stroke-width="0.9" />
    ${buildAttributeIconsSvg(rX + 4, [iconY1, iconY2, iconY3], palette)}
    <text x="${rX + 36}" y="${iconY1 - 2}" font-family="'Manrope', sans-serif" font-size="11.5" font-weight="700" letter-spacing="0.9" fill="${palette.ink}">HANDMADE · ১৩ ভেষজের নির্যাস</text>
    <text x="${rX + 36}" y="${iconY1 + 13}" font-family="'Manrope', sans-serif" font-size="10.5" fill="${palette.muted}">Unfiltered whole-botanical oil extraction</text>

    <text x="${rX + 36}" y="${iconY2 - 2}" font-family="'Manrope', sans-serif" font-size="11.5" font-weight="700" letter-spacing="0.9" fill="${palette.ink}">NO SYNTHETIC FRAGRANCE</text>
    <text x="${rX + 36}" y="${iconY2 + 13}" font-family="'Manrope', sans-serif" font-size="10.5" fill="${palette.muted}">Free from artificial dyes or paraffin oils</text>

    <text x="${rX + 36}" y="${iconY3 - 2}" font-family="'Manrope', sans-serif" font-size="11.5" font-weight="700" letter-spacing="0.9" fill="${palette.ink}">UNANI RESEARCH FORMULATION</text>
    <text x="${rX + 36}" y="${iconY3 + 13}" font-family="'Manrope', sans-serif" font-size="10.5" fill="${palette.muted}">In association with ${escapeXml(run.researchCenter)}</text>

    <line x1="${rX}" y1="${metaY - 18}" x2="${rRight}" y2="${metaY - 18}" stroke="${palette.divider}" stroke-width="0.9" />
    <text x="${rX}" y="${metaY + 8}" font-family="'Manrope', sans-serif" font-size="13" font-weight="700" fill="${palette.ink}">${escapeXml(run.batchNo)}</text>
    <text x="${rX}" y="${metaY + 34}" font-family="'Manrope', sans-serif" font-size="12.5" font-weight="600" fill="${palette.muted}">${escapeXml(run.mfgDate)}</text>
    <text x="${rX}" y="${metaY + 58}" font-family="'Manrope', sans-serif" font-size="12.5" font-weight="600" fill="${palette.muted}">${escapeXml(run.expDate)}</text>

    <rect x="${rRight - 178}" y="${metaY - 4}" width="178" height="44" fill="${palette.panelSoft}" stroke="${palette.olive}" stroke-width="1" />
    <text x="${rRight - 89}" y="${metaY + 25}" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="15.5" font-weight="700" fill="${palette.ink}">${escapeXml(run.mrpBdt)}</text>
    <text x="${rRight}" y="${metaY + 62}" text-anchor="end" font-family="'Manrope', sans-serif" font-size="11.5" font-weight="700" letter-spacing="0.7" fill="${palette.olive}">${escapeXml(run.originLine)}</text>

    <text x="${rX}" y="${metaY + 104}" font-family="'Manrope', sans-serif" font-size="10" font-weight="700" letter-spacing="1.4" fill="${palette.olive}">OPAAR HOUSE · DHAKA · BOTANICAL APOTHECARY</text>

    <!-- Scannable Product Folio QR Block -->
    <rect x="${rX}" y="${barBoxY}" width="${rW}" height="${barBoxH}" fill="${palette.panelSoft}" stroke="${palette.divider}" stroke-width="0.9" />
    <rect x="${qrBoxX}" y="${qrBoxY}" width="${qrTileSide}" height="${qrTileSide}" fill="#FFFFFF" stroke="${palette.divider}" stroke-width="0.8" />
    <path fill="${palette.barcodeInk}" d="${qrSvgPath}" />
    <text x="${qrTextX}" y="${qrBoxY + 24}" font-family="'Manrope', sans-serif" font-size="10" font-weight="700" letter-spacing="1.5" fill="${palette.olive}">SCAN FOR PRODUCT FOLIO</text>
    ${qrHostLines.map((line, i) => `<text x="${qrTextX}" y="${qrBoxY + 48 + i * 17}" font-family="'Manrope', monospace" font-size="13.5" font-weight="700" fill="${palette.ink}">${escapeXml(line)}</text>`).join('\n    ')}
    <text x="${qrTextX}" y="${qrBoxY + 94}" font-family="'Manrope', sans-serif" font-size="10.2" fill="${palette.muted}">13-herb formula · Care guide</text>
    <text x="${qrTextX}" y="${qrBoxY + 110}" font-family="'Manrope', sans-serif" font-size="10.2" fill="${palette.muted}">Batch record · ${escapeXml(run.batchNo)}</text>
  </g>`;

    const dividersSvg = `
  <line x1="${p2X0}" y1="${bleed + 28}" x2="${p2X0}" y2="${bleed + trimH - 28}" stroke="${palette.divider}" stroke-width="0.75" stroke-dasharray="4 4" />
  <line x1="${p3X0}" y1="${bleed + 28}" x2="${p3X0}" y2="${bleed + trimH - 28}" stroke="${palette.divider}" stroke-width="0.75" stroke-dasharray="4 4" />`;

    const cropMarks = includeBleed ? `
  <!-- Crop Marks (2mm Bleed Frame) -->
  <g stroke="#888888" stroke-width="0.9">
    <line x1="${bleed}" y1="0" x2="${bleed}" y2="14" /><line x1="0" y1="${bleed}" x2="14" y2="${bleed}" />
    <line x1="${bleed + trimW}" y1="0" x2="${bleed + trimW}" y2="14" /><line x1="${totalW - 14}" y1="${bleed}" x2="${totalW}" y2="${bleed}" />
    <line x1="${bleed}" y1="${totalH - 14}" x2="${bleed}" y2="${totalH}" /><line x1="0" y1="${bleed + trimH}" x2="14" y2="${bleed + trimH}" />
    <line x1="${bleed + trimW}" y1="${totalH - 14}" x2="${bleed + trimW}" y2="${totalH}" /><line x1="${totalW - 14}" y1="${bleed + trimH}" x2="${totalW}" y2="${bleed + trimH}" />
  </g>` : '';

    let guides = '';
    if (!forExport) {
      const glueOverlay = showGlueGuide
        ? `<rect x="${p3X1}" y="${bleed}" width="${glueW}" height="${trimH}" fill="${palette.glueBg}" />
    <line x1="${p3X1}" y1="${bleed}" x2="${p3X1}" y2="${bleed + trimH}" stroke="${palette.glueStroke}" stroke-width="1.1" stroke-dasharray="4 3" />
    <text transform="translate(${p3X1 + Math.round(glueW * 0.56)}, ${bleed + trimH / 2}) rotate(-90)" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="11" font-weight="700" letter-spacing="1.4" fill="${palette.glueStroke}">GLUE SEAM ${metrics.glueIn.toFixed(2)}" (${metrics.glueMm} mm)</text>`
        : '';

      const trimOutline = showTrimGuide
        ? `<rect x="${bleed}" y="${bleed}" width="${trimW}" height="${trimH}" rx="15" ry="15" fill="none" stroke="#8F9E84" stroke-width="1.1" stroke-dasharray="5 3" />`
        : '';

      const safeOutline = showSafeGuide
        ? `<rect x="${bleed + 20}" y="${bleed + 20}" width="${trimW - glueW - 40}" height="${trimH - 40}" rx="8" ry="8" fill="none" stroke="${palette.glueStroke}" stroke-width="0.8" stroke-dasharray="2 3" />`
        : '';

      guides = `
  <g data-press-guides>
    ${glueOverlay}
    ${trimOutline}
    ${safeOutline}
  </g>`;
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="nabat-dieline-svg" width="${physMmW}mm" height="${physMmH}mm" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="OPAAR NABAT ${metrics.widthIn.toFixed(2)} by ${metrics.heightIn.toFixed(2)} inch ${palette.name} 3-panel bottle label">
  <title>OPAAR NABAT 15 mL Bottle Label — ${palette.name} (${metrics.widthIn.toFixed(2)}" × ${metrics.heightIn.toFixed(2)}")</title>
  ${defs}
  <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="${palette.bg}" />
  ${cornersSvg}
  ${dividersSvg}
  ${panel1Svg}
  ${panel2Svg}
  ${panel3Svg}
  ${guides}
  ${cropMarks}
</svg>`;
  }

  async function ensureCanvasFonts() {
    if (typeof document === 'undefined' || !document.fonts) return;
    const loads = [
      '400 24px "Cormorant Garamond"',
      '500 24px "Cormorant Garamond"',
      '600 24px "Cormorant Garamond"',
      'italic 400 20px "Cormorant Garamond"',
      '400 24px "Amiri"',
      '500 14px "Manrope"',
      '600 14px "Manrope"',
      '700 14px "Manrope"',
      '400 14px "Hind Siliguri"',
      '500 14px "Hind Siliguri"',
      '700 14px "Hind Siliguri"'
    ];
    await Promise.allSettled(loads.map(spec => document.fonts.load(spec)));
    await document.fonts.ready;
  }

  function fillTrackedText(ctx, text, x, y, letterSpacing, align) {
    const chars = [...String(text || '')];
    if (!chars.length) return;
    const widths = chars.map(ch => ctx.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + letterSpacing * Math.max(0, chars.length - 1);
    let cursor = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    for (let i = 0; i < chars.length; i += 1) {
      ctx.fillText(chars[i], cursor, y);
      cursor += widths[i] + letterSpacing;
    }
    ctx.textAlign = prevAlign;
  }

  async function renderToCanvas(canvas, state = {}) {
    await ensureCanvasFonts();
    const { variant, metrics, palette, scaleX, scaleY, taglineLines, run, ingredients, qr } = computeLayout(state);
    const { trimW, trimH, glueW, panelW, bleed, totalW, totalH, includeBleed, pxW, pxH } = metrics;
    const vx = includeBleed ? 0 : bleed;
    const vy = includeBleed ? 0 : bleed;
    const vw = includeBleed ? totalW : trimW;
    const vh = includeBleed ? totalH : trimH;

    canvas.width = pxW;
    canvas.height = pxH;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(pxW / vw, pxH / vh);
    ctx.translate(-vx, -vy);

    // 1. Background Stock Flood
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, totalW, totalH);

    const p1X0 = bleed;
    const p2X0 = bleed + panelW;
    const p3X0 = bleed + panelW * 2;
    const p3X1 = bleed + trimW - glueW;
    const padX = Math.round(36 * scaleX);

    const makeGoldFill = (x, y, w, h) => {
      if (state.pressMode !== 'hot-foil') return palette.gold;
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#DFC88B');
      g.addColorStop(0.5, '#C5AD70');
      g.addColorStop(1, '#A68C4E');
      return g;
    };

    const drawLine = (x1, y1, x2, y2, color, width, dash = null) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    // 2. Soft Faded Botanical Corner Sprigs
    const herbsOpacity = variant === 'paper' ? 0.17 : 0.22;
    drawCornerHerbSprigCanvas(ctx, p1X0 + 8, bleed + trimH + 8, 0.92, 0.92, 18, palette, herbsOpacity);
    drawCornerHerbSprigCanvas(ctx, p1X0 + 8, bleed + 12, 0.7, -0.7, -14, palette, herbsOpacity * 0.8);
    drawCornerHerbSprigCanvas(ctx, p2X0 + 10, bleed + trimH + 6, 0.98, 0.98, 12, palette, herbsOpacity * 1.15);
    drawCornerHerbSprigCanvas(ctx, p3X0 - 10, bleed + trimH + 6, -0.98, 0.98, -12, palette, herbsOpacity * 1.15);
    drawCornerHerbSprigCanvas(ctx, p3X1 - 8, bleed + 10, -0.78, -0.78, 16, palette, herbsOpacity * 0.85);

    // Subtle panel dividers
    drawLine(p2X0, bleed + 28, p2X0, bleed + trimH - 28, palette.divider, 0.75, [4, 4]);
    drawLine(p3X0, bleed + 28, p3X0, bleed + trimH - 28, palette.divider, 0.75, [4, 4]);

    // 3. PANEL 1: Left Formula & Unani Attribution
    const leftX = p1X0 + padX;
    const leftRight = p2X0 - padX;
    ctx.fillStyle = palette.olive;
    ctx.font = '700 10.5px "Manrope", sans-serif';
    fillTrackedText(ctx, 'BOTANICAL FORMULA · ১০০%', leftX, Math.round(64 * scaleY), 1.8, 'left');

    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.font = 'italic 400 16.5px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Thirteen pure botanicals · small-batch blend', leftX, Math.round(88 * scaleY));
    drawLine(leftX, Math.round(100 * scaleY), leftRight, Math.round(100 * scaleY), palette.olive, 1);

    const ingStartY = Math.round(126 * scaleY);
    const ingSpan = Math.round(426 * scaleY);
    const ingStep = ingredients.length ? ingSpan / ingredients.length : 32;
    ingredients.forEach((item, idx) => {
      const y = ingStartY + idx * ingStep;
      const lineY = y + ingStep * 0.34;
      ctx.fillStyle = palette.ink;
      ctx.textAlign = 'left';
      ctx.font = '500 13.2px "Hind Siliguri", "Manrope", sans-serif';
      const bnWidth = ctx.measureText(`${item.bn} `).width;
      ctx.fillText(item.bn, leftX, y);

      ctx.fillStyle = palette.muted;
      ctx.font = '500 11.5px "Manrope", sans-serif';
      ctx.fillText(`· ${item.en}`, leftX + bnWidth, y);

      ctx.fillStyle = palette.ink;
      ctx.textAlign = 'right';
      ctx.font = '700 12.5px "Manrope", sans-serif';
      ctx.fillText(item.pct, leftRight, y);

      drawLine(leftX, lineY, leftRight, lineY, palette.divider, 0.65);
    });

    const totalY = Math.round(ingStartY + ingredients.length * ingStep + 10);
    ctx.fillStyle = palette.ink;
    ctx.textAlign = 'left';
    ctx.font = '700 12.5px "Hind Siliguri", "Manrope", sans-serif';
    ctx.fillText('মোট ভেষজ উপাদান · Total', leftX, totalY);
    ctx.fillStyle = palette.olive;
    ctx.textAlign = 'right';
    ctx.font = '700 13px "Manrope", sans-serif';
    ctx.fillText('100%', leftRight, totalY);

    const researchBoxY = Math.round(602 * scaleY);
    const researchBoxH = Math.round(118 * scaleY);
    ctx.fillStyle = palette.panelSoft;
    ctx.fillRect(leftX, researchBoxY, leftRight - leftX, researchBoxH);
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(leftX, researchBoxY, leftRight - leftX, researchBoxH);

    ctx.fillStyle = palette.olive;
    ctx.font = '700 9.5px "Manrope", sans-serif';
    fillTrackedText(ctx, 'RESEARCH ASSOCIATION', leftX + 16, researchBoxY + Math.round(28 * scaleY), 1.6, 'left');

    ctx.fillStyle = palette.ink;
    ctx.textAlign = 'left';
    ctx.font = '600 20.5px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(run.researchCenter, leftX + 16, researchBoxY + Math.round(58 * scaleY));

    ctx.fillStyle = palette.muted;
    ctx.font = '400 10.2px "Manrope", sans-serif';
    ctx.fillText('Traditional Unani herbal infusion · No synthetic fragrance', leftX + 16, researchBoxY + Math.round(84 * scaleY));
    ctx.font = '400 10px "Manrope", sans-serif';
    ctx.fillText('Read enclosed leaflet before first use', leftX + 16, researchBoxY + Math.round(102 * scaleY));

    // 4. PANEL 2: Center Hero (OPAAR 1.5x Symbol + Tight OPAAR + NABAT + Glance Strip)
    const p2Cx = Math.round(p2X0 + panelW / 2);
    const emblemD = state.emblemD || '';
    const emblemCrestH = 66;
    if (emblemD && typeof Path2D === 'function') {
      const s = emblemCrestH / 596;
      ctx.save();
      ctx.translate(p2Cx - emblemCrestH / 2, Math.round(58 * scaleY));
      ctx.scale(s, s);
      ctx.translate(0, 596);
      ctx.scale(1, -1);
      ctx.fillStyle = makeGoldFill(0, 0, 596, 596);
      ctx.fill(new Path2D(emblemD), 'evenodd');
      ctx.restore();
    }

    const wordmarkData = buildOpaarWordmarkRuns();
    const wmCapScale = 0.069;
    const wmWidth = wordmarkData.widthUpm * wmCapScale;
    const wmX = p2Cx - wmWidth / 2;
    const wmBaselineY = Math.round(182 * scaleY);
    if (typeof Path2D === 'function') {
      ctx.fillStyle = palette.ink;
      wordmarkData.runs.forEach(runItem => {
        ctx.save();
        ctx.translate(wmX + runItem.xUpm * wmCapScale, wmBaselineY);
        ctx.scale(wmCapScale, -wmCapScale);
        ctx.fill(new Path2D(runItem.d), 'nonzero');
        ctx.restore();
      });
    } else {
      ctx.fillStyle = palette.ink;
      ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
      fillTrackedText(ctx, 'OPAAR', p2Cx, wmBaselineY, 3, 'center');
    }

    drawLine(p2Cx - 54, Math.round(202 * scaleY), p2Cx + 54, Math.round(202 * scaleY), makeGoldFill(p2Cx - 54, Math.round(200 * scaleY), 108, 4), 1.3);

    ctx.fillStyle = palette.olive;
    ctx.font = '700 13px "Manrope", sans-serif';
    fillTrackedText(ctx, 'HANDMADE BOTANICAL OIL', p2Cx, Math.round(234 * scaleY), 2.8, 'center');

    ctx.fillStyle = palette.ink;
    ctx.font = '500 82px "Cormorant Garamond", Georgia, serif';
    fillTrackedText(ctx, 'NABAT', p2Cx, Math.round(332 * scaleY), 6.5, 'center');

    ctx.fillStyle = variant === 'paper' && state.pressMode !== 'hot-foil'
      ? palette.goldInk
      : makeGoldFill(p2Cx - 50, Math.round(360 * scaleY), 100, 55);
    ctx.textAlign = 'center';
    ctx.font = '400 52px "Amiri", Georgia, serif';
    ctx.fillText('نبات', p2Cx, Math.round(406 * scaleY));

    const ribbonY = Math.round(450 * scaleY);
    const ribbonH = Math.round(36 * scaleY);
    const ribbonW = Math.round(panelW - padX * 1.4);
    ctx.fillStyle = palette.olive;
    ctx.fillRect(p2Cx - ribbonW / 2, ribbonY, ribbonW, ribbonH);
    ctx.fillStyle = palette.oliveText;
    ctx.font = '700 11.2px "Manrope", sans-serif';
    fillTrackedText(ctx, run.glanceLine, p2Cx, ribbonY + Math.round(ribbonH * 0.67), 1.6, 'center');

    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'center';
    ctx.font = 'italic 400 19.5px "Cormorant Garamond", Georgia, serif';
    const tagStartY = Math.round(528 * scaleY);
    taglineLines.forEach((line, i) => {
      ctx.fillText(line, p2Cx, tagStartY + i * Math.round(25 * scaleY));
    });

    ctx.fillStyle = palette.olive;
    ctx.font = '600 11px "Manrope", sans-serif';
    ctx.fillText(`In association with ${run.researchCenter}`, p2Cx, Math.round(628 * scaleY));

    drawLine(p2Cx - 64, bleed + trimH - Math.round(56 * scaleY), p2Cx + 64, bleed + trimH - Math.round(56 * scaleY), palette.divider, 1);
    ctx.fillStyle = palette.ink;
    ctx.font = '700 15.5px "Manrope", sans-serif';
    fillTrackedText(ctx, '15 mL  ·  0.50 fl oz', p2Cx, bleed + trimH - Math.round(26 * scaleY), 2, 'center');

    // Tracked Latin uppercase prefix + native fillText Bengali suffix so conjuncts shape cleanly
    const fillMixedLabel = (trackedPrefix, bengaliSuffix, x, y, spacing) => {
      const chars = [...String(trackedPrefix || '')];
      let cursor = x;
      ctx.textAlign = 'left';
      for (let i = 0; i < chars.length; i += 1) {
        ctx.fillText(chars[i], cursor, y);
        cursor += ctx.measureText(chars[i]).width + spacing;
      }
      if (bengaliSuffix) {
        const prevFont = ctx.font;
        ctx.font = prevFont.replace('"Manrope"', '"Hind Siliguri", "Manrope"');
        ctx.fillText(bengaliSuffix, cursor, y);
        ctx.font = prevFont;
      }
    };

    // 5. PANEL 3: Right Panel — Directions, Icons, Batch, Dates, MRP, Origin & Scannable QR Block
    const rX = p3X0 + padX;
    const rRight = p3X1 - padX;
    const rW = rRight - rX;

    ctx.fillStyle = palette.olive;
    ctx.font = '700 10.5px "Manrope", sans-serif';
    fillMixedLabel('DIRECTIONS & STORAGE · ', 'ব্যবহারবিধি', rX, Math.round(64 * scaleY), 1.8);
    drawLine(rX, Math.round(78 * scaleY), rRight, Math.round(78 * scaleY), palette.olive, 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.ink;
    ctx.font = '400 12.2px "Manrope", sans-serif';
    ctx.fillText('Handmade small-batch infusion sealed in UV amber glass.', rX, Math.round(108 * scaleY));
    ctx.fillStyle = palette.muted;
    ctx.fillText('Read enclosed bilingual leaflet carefully before use.', rX, Math.round(132 * scaleY));
    ctx.fillText('Perform a patch test prior to topical application.', rX, Math.round(156 * scaleY));
    ctx.fillText('Keep tightly capped · Store cool below 25°C.', rX, Math.round(180 * scaleY));

    drawLine(rX, Math.round(208 * scaleY), rRight, Math.round(208 * scaleY), palette.divider, 0.9);
    const iconY1 = Math.round(250 * scaleY);
    const iconY2 = Math.round(296 * scaleY);
    const iconY3 = Math.round(342 * scaleY);
    drawAttributeIconsCanvas(ctx, rX + 4, [iconY1, iconY2, iconY3], palette);

    const drawAttrRow = (y, head, sub, bengaliHead = '') => {
      ctx.fillStyle = palette.ink;
      ctx.font = '700 11.5px "Manrope", sans-serif';
      fillMixedLabel(head, bengaliHead, rX + 36, y - 2, 0.9);
      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'left';
      ctx.font = '400 10.5px "Manrope", sans-serif';
      ctx.fillText(sub, rX + 36, y + 13);
    };
    drawAttrRow(iconY1, 'HANDMADE · ', 'Unfiltered whole-botanical oil extraction', '১৩ ভেষজের নির্যাস');
    drawAttrRow(iconY2, 'NO SYNTHETIC FRAGRANCE', 'Free from artificial dyes or paraffin oils');
    drawAttrRow(iconY3, 'UNANI RESEARCH FORMULATION', `In association with ${run.researchCenter}`);

    const metaY = Math.round(408 * scaleY);
    drawLine(rX, metaY - 18, rRight, metaY - 18, palette.divider, 0.9);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.ink;
    ctx.font = '700 13px "Manrope", sans-serif';
    ctx.fillText(run.batchNo, rX, metaY + 8);
    ctx.fillStyle = palette.muted;
    ctx.font = '600 12.5px "Manrope", sans-serif';
    ctx.fillText(run.mfgDate, rX, metaY + 34);
    ctx.fillText(run.expDate, rX, metaY + 58);

    ctx.fillStyle = palette.panelSoft;
    ctx.fillRect(rRight - 178, metaY - 4, 178, 44);
    ctx.strokeStyle = palette.olive;
    ctx.lineWidth = 1;
    ctx.strokeRect(rRight - 178, metaY - 4, 178, 44);
    ctx.fillStyle = palette.ink;
    ctx.textAlign = 'center';
    ctx.font = '700 15.5px "Manrope", sans-serif';
    ctx.fillText(run.mrpBdt, rRight - 89, metaY + 25);

    ctx.fillStyle = palette.olive;
    ctx.textAlign = 'right';
    ctx.font = '700 11.5px "Manrope", sans-serif';
    fillTrackedText(ctx, run.originLine, rRight, metaY + 62, 0.7, 'right');

    ctx.fillStyle = palette.olive;
    ctx.font = '700 10px "Manrope", sans-serif';
    fillTrackedText(ctx, 'OPAAR HOUSE · DHAKA · BOTANICAL APOTHECARY', rX, metaY + 104, 1.4, 'left');

    // Scannable QR Box
    const barBoxY = Math.round(564 * scaleY);
    const barBoxH = Math.round(154 * scaleY);
    ctx.fillStyle = palette.panelSoft;
    ctx.fillRect(rX, barBoxY, rW, barBoxH);
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(rX, barBoxY, rW, barBoxH);

    const qrTileSide = Math.min(Math.round(134 * scaleY), Math.round(barBoxH - 20));
    const qrModSide = qrTileSide - 18;
    const qrBoxX = rX + 12;
    const qrBoxY = Math.round(barBoxY + (barBoxH - qrTileSide) / 2);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrBoxX, qrBoxY, qrTileSide, qrTileSide);
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(qrBoxX, qrBoxY, qrTileSide, qrTileSide);

    const modPx = qrModSide / qr.size;
    ctx.fillStyle = palette.barcodeInk;
    for (let r = 0; r < qr.size; r += 1) {
      for (let c = 0; c < qr.size; c += 1) {
        if (qr.modules[r][c]) {
          ctx.fillRect(qrBoxX + 9 + c * modPx, qrBoxY + 9 + r * modPx, modPx + 0.05, modPx + 0.05);
        }
      }
    }

    const qrTextX = qrBoxX + qrTileSide + 18;
    ctx.fillStyle = palette.olive;
    ctx.font = '700 10px "Manrope", sans-serif';
    fillTrackedText(ctx, 'SCAN FOR PRODUCT FOLIO', qrTextX, qrBoxY + 24, 1.5, 'left');

    const qrHostText = formatQrHostLabel(qr.text);
    const qrHostLines = qrHostText.length > 22
      ? [qrHostText.slice(0, qrHostText.indexOf('/', 10) + 1 || 15), qrHostText.slice(qrHostText.indexOf('/', 10) + 1 || 15)]
      : [qrHostText];
    ctx.fillStyle = palette.ink;
    ctx.textAlign = 'left';
    ctx.font = '700 13.5px "Manrope", monospace';
    qrHostLines.forEach((line, i) => {
      ctx.fillText(line, qrTextX, qrBoxY + 48 + i * 17);
    });

    ctx.fillStyle = palette.muted;
    ctx.font = '400 10.2px "Manrope", sans-serif';
    ctx.fillText('13-herb formula · Care guide', qrTextX, qrBoxY + 94);
    ctx.fillText(`Batch record · ${run.batchNo}`, qrTextX, qrBoxY + 110);

    if (includeBleed) {
      drawLine(bleed, 0, bleed, 14, '#888888', 0.9);
      drawLine(0, bleed, 14, bleed, '#888888', 0.9);
      drawLine(bleed + trimW, 0, bleed + trimW, 14, '#888888', 0.9);
      drawLine(totalW - 14, bleed, totalW, bleed, '#888888', 0.9);
      drawLine(bleed, totalH - 14, bleed, totalH, '#888888', 0.9);
      drawLine(0, bleed + trimH, 14, bleed + trimH, '#888888', 0.9);
      drawLine(bleed + trimW, totalH - 14, bleed + trimW, totalH, '#888888', 0.9);
      drawLine(totalW - 14, bleed + trimH, totalW, bleed + trimH, '#888888', 0.9);
    }

    ctx.restore();
    return metrics;
  }

  const BOTTLE_CALIBRATION = {
    paper: {
      bodyX0: 0.392,
      bodyX1: 0.609,
      bodyTopY: 0.506,
      bodyBottomY: 0.742,
      bowPx: 5.0,
      studioTone: '#DFDDD6'
    },
    moss: {
      bodyX0: 0.382,
      bodyX1: 0.624,
      bodyTopY: 0.506,
      bodyBottomY: 0.776,
      bowPx: 6.0,
      studioTone: '#262922'
    }
  };

  function wrapDeg180(deg) {
    return ((((deg + 180) % 360) + 360) % 360) - 180;
  }

  function drawProceduralBottleFallback(ctx, w, h, variant, calib) {
    const isMoss = variant === 'moss';
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isMoss) {
      bgGrad.addColorStop(0, '#5E584D');
      bgGrad.addColorStop(0.62, '#2B2F28');
      bgGrad.addColorStop(1, '#1A1C18');
    } else {
      bgGrad.addColorStop(0, '#DDD6CA');
      bgGrad.addColorStop(0.68, '#EFECE4');
      bgGrad.addColorStop(1, '#D7D0C2');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const cx = ((calib.bodyX0 + calib.bodyX1) / 2) * w;
    const bw = (calib.bodyX1 - calib.bodyX0) * w;
    const r = bw / 2;
    const topY = calib.bodyTopY * h;
    const botY = calib.bodyBottomY * h;

    ctx.save();
    ctx.fillStyle = '#181817';
    ctx.beginPath();
    ctx.roundRect(cx - r * 0.24, topY - bw * 1.48, bw * 0.24, bw * 0.62, r * 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx - r * 0.42, topY - bw * 0.92, bw * 0.42, bw * 0.46, 4);
    ctx.fill();

    const glassGrad = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
    glassGrad.addColorStop(0, '#2A1405');
    glassGrad.addColorStop(0.24, '#7C4514');
    glassGrad.addColorStop(0.55, '#4A2408');
    glassGrad.addColorStop(1, '#1E0D03');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.34, topY - bw * 0.46);
    ctx.quadraticCurveTo(cx - r, topY - bw * 0.22, cx - r, topY);
    ctx.lineTo(cx - r, botY + bw * 0.08);
    ctx.quadraticCurveTo(cx, botY + bw * 0.16, cx + r, botY + bw * 0.08);
    ctx.lineTo(cx + r, topY);
    ctx.quadraticCurveTo(cx + r, topY - bw * 0.22, cx + r * 0.34, topY - bw * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  async function renderBottleMockup(targetCanvas, bottleImg, state = {}) {
    if (!targetCanvas) return null;
    const variant = state.variant === 'moss' ? 'moss' : 'paper';
    const calib = BOTTLE_CALIBRATION[variant];
    const rotationDeg = ((Number(state.rotationDeg) || 0) % 360 + 360) % 360;
    const metrics = computeMetrics({
      widthIn: state.widthIn,
      heightIn: state.heightIn,
      dpi: 300,
      includeBleed: false
    });

    const W = 750;
    const H = 1000;
    if (targetCanvas.width !== W || targetCanvas.height !== H) {
      targetCanvas.width = W;
      targetCanvas.height = H;
    }

    const labelCanvas = typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(metrics.pxW, metrics.pxH)
      : document.createElement('canvas');

    await renderToCanvas(labelCanvas, {
      ...state,
      variant,
      widthIn: metrics.widthIn,
      heightIn: metrics.heightIn,
      dpi: 300,
      includeBleed: false,
      forExport: true
    });

    const ctx = targetCanvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    const hasPhoto = Boolean(bottleImg && bottleImg.complete && bottleImg.naturalWidth > 0);
    if (hasPhoto) {
      ctx.drawImage(bottleImg, 0, 0, W, H);
    } else {
      drawProceduralBottleFallback(ctx, W, H, variant, calib);
    }

    const cx = ((calib.bodyX0 + calib.bodyX1) / 2) * W;
    const radius = ((calib.bodyX1 - calib.bodyX0) / 2) * W * 0.992;
    const bodyH = (calib.bodyBottomY - calib.bodyTopY) * H;
    const labelH = bodyH * Math.min(1, metrics.heightIn / 3.0) * 0.975;
    const labelTop = calib.bodyTopY * H + (bodyH - labelH) / 2;
    const bowAt = nx => (Math.sqrt(Math.max(0, 1 - nx * nx)) - 0.35) * calib.bowPx;

    // Map Panel 2 (Center Hero) at 0deg, Panel 3 (Right Care/Barcode) at +120deg, Panel 1 (Left Formula) at +240deg (-120deg)
    const stepPx = 1;
    const colSlices = [];
    const effectiveCircUnits = metrics.liveW;
    const wrapCenterTrim = metrics.panelW * 1.5;

    for (let dx = -Math.floor(radius); dx <= Math.floor(radius); dx += stepPx) {
      const nx = Math.max(-0.999, Math.min(0.999, dx / radius));
      const viewDeg = (Math.asin(nx) * 180) / Math.PI;
      const worldDeg = wrapDeg180(viewDeg + rotationDeg);
      const trimX = ((wrapCenterTrim + (worldDeg / 360) * effectiveCircUnits) % effectiveCircUnits + effectiveCircUnits) % effectiveCircUnits;
      const u = trimX / metrics.trimW;
      colSlices.push({ x: cx + dx, nx, dy: bowAt(nx), u });
    }

    if (!colSlices.length) {
      return { width: W, height: H, rotationDeg, widthIn: metrics.widthIn, heightIn: metrics.heightIn };
    }

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < colSlices.length; i += 1) {
      const s = colSlices[i];
      if (i === 0) ctx.moveTo(s.x, labelTop + s.dy);
      else ctx.lineTo(s.x, labelTop + s.dy);
    }
    for (let i = colSlices.length - 1; i >= 0; i -= 1) {
      const s = colSlices[i];
      ctx.lineTo(s.x + stepPx, labelTop + s.dy + labelH);
    }
    ctx.closePath();
    ctx.clip();

    const srcW = labelCanvas.width;
    const srcH = labelCanvas.height;
    for (let i = 0; i < colSlices.length; i += 1) {
      const s = colSlices[i];
      const sx = Math.max(0, Math.min(srcW - 2, s.u * srcW));
      ctx.drawImage(labelCanvas, sx, 0, 1.8, srcH, s.x, labelTop + s.dy, stepPx + 0.6, labelH);
    }

    const firstX = colSlices[0].x;
    const lastX = colSlices[colSlices.length - 1].x + stepPx;
    const cylShade = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0);
    cylShade.addColorStop(0.0, 'rgba(130, 126, 118, 1)');
    cylShade.addColorStop(0.14, 'rgba(218, 214, 206, 1)');
    cylShade.addColorStop(0.30, 'rgba(255, 255, 255, 1)');
    cylShade.addColorStop(0.54, 'rgba(246, 244, 238, 1)');
    cylShade.addColorStop(0.82, 'rgba(198, 194, 185, 1)');
    cylShade.addColorStop(1.0, 'rgba(105, 100, 92, 1)');
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = cylShade;
    ctx.fillRect(firstX, labelTop - 20, lastX - firstX, labelH + 40);

    const specGrad = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0);
    specGrad.addColorStop(0.0, 'rgba(255, 252, 245, 0.02)');
    specGrad.addColorStop(0.16, 'rgba(255, 252, 245, 0.16)');
    specGrad.addColorStop(0.28, 'rgba(255, 252, 245, 0.06)');
    specGrad.addColorStop(0.45, 'rgba(255, 252, 245, 0)');
    if (state.pressMode === 'hot-foil') {
      specGrad.addColorStop(0.62, 'rgba(232, 204, 134, 0.08)');
    }
    specGrad.addColorStop(1.0, 'rgba(255, 252, 245, 0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = specGrad;
    ctx.fillRect(firstX, labelTop - 20, lastX - firstX, labelH + 40);

    // Physical glue seam at 180deg where Left Panel overlaps Right Panel glue tab
    const seamWorldDeg = 180;
    const seamScreenDeg = wrapDeg180(seamWorldDeg - rotationDeg);
    if (Math.abs(seamScreenDeg) < 84) {
      const seamNx = Math.sin((seamScreenDeg * Math.PI) / 180);
      const seamX = cx + seamNx * radius;
      const seamDy = bowAt(seamNx);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(seamX - 1.5, labelTop + seamDy, 1.5, labelH);
      ctx.fillStyle = 'rgba(255, 252, 245, 0.22)';
      ctx.fillRect(seamX, labelTop + seamDy, 1.0, labelH);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(255, 252, 244, 0.22)';
    ctx.beginPath();
    colSlices.forEach((s, idx) => {
      if (idx === 0) ctx.moveTo(s.x, labelTop + s.dy + 0.6);
      else ctx.lineTo(s.x, labelTop + s.dy + 0.6);
    });
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 12, 8, 0.34)';
    ctx.beginPath();
    colSlices.forEach((s, idx) => {
      if (idx === 0) ctx.moveTo(s.x, labelTop + s.dy + labelH - 0.6);
      else ctx.lineTo(s.x, labelTop + s.dy + labelH - 0.6);
    });
    ctx.stroke();

    ctx.restore();

    return {
      width: W,
      height: H,
      rotationDeg,
      widthIn: metrics.widthIn,
      heightIn: metrics.heightIn
    };
  }

  return {
    WIDTH_PRESETS,
    HEIGHT_PRESETS,
    PALETTES,
    BOTTLE_CALIBRATION,
    encodeEan13,
    encodeQr,
    buildStandaloneQrSvg,
    renderStandaloneQrCanvas,
    computeMetrics,
    buildSvg,
    renderToCanvas,
    renderBottleMockup
  };
});
