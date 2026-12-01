(function (root, factory) {
  const api = factory();
  root.OpaarLockupEngine = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MARK_ASPECT = 1892 / 2020;
  const GOLD_HEX = '#C5AD70';
  const DEFAULT_TRACKING = 75;
  const SCALE = 0.42;

  const CORMORANT_OPAR = {
    unitsPerEm: 1000,
    capHeight: 636,
    glyphs: {
      O: {
        advance: 766,
        bounds: [49, -12, 717, 636],
        d: 'M 366 -12 Q 294 -12 235.5 13.5 Q 177 39 135.5 84 Q 94 129 71.5 187.5 Q 49 246 49 312 Q 49 393 80.5 454 Q 112 515 164 555.5 Q 216 596 278 616 Q 340 636 401 636 Q 475 636 533.5 609.5 Q 592 583 633 538 Q 674 493 695.5 436 Q 717 379 717 319 Q 717 249 689 189 Q 661 129 612.5 84 Q 564 39 500.5 13.5 Q 437 -12 366 -12 Z M 401 10 Q 464 10 515.5 42.5 Q 567 75 596.5 137.5 Q 626 200 626 291 Q 626 384 593.5 456.5 Q 561 529 501.5 570.5 Q 442 612 360 612 Q 255 612 197.5 541 Q 140 470 140 347 Q 140 276 158.5 214.5 Q 177 153 212 107 Q 247 61 295 35.5 Q 343 10 401 10 Z'
      },
      P: {
        advance: 546,
        bounds: [37, 0, 506, 628],
        d: 'M 200 85 Q 200 55 207.5 39.5 Q 215 24 239 18 Q 263 12 311 12 Q 314 12 314 6 Q 314 0 311 0 Q 279 0 241.5 1 Q 204 2 160 2 Q 127 2 95.5 1 Q 64 0 39 0 Q 37 0 37 6 Q 37 12 39 12 Q 74 12 91.5 17 Q 109 22 114.5 37 Q 120 52 120 81 L 120 544 Q 120 573 114.5 587.5 Q 109 602 91.5 607.5 Q 74 613 39 613 Q 37 613 37 619 Q 37 625 39 625 Q 64 625 95 623.5 Q 126 622 159 622 Q 185 622 222.5 625 Q 260 628 298 628 Q 356 628 402.5 611 Q 449 594 477 558 Q 505 522 506 464 Q 506 412 487 374 Q 468 336 435.5 311 Q 403 286 363.5 274 Q 324 262 286 262 Q 274 262 261.5 263 Q 249 264 238 267 Q 234 268 235.5 274.5 Q 237 281 240 280 Q 249 278 258.5 277 Q 268 276 275 276 Q 313 276 345 294 Q 377 312 397 349.5 Q 417 387 417 443 Q 417 497 398.5 534 Q 380 571 347 591 Q 314 611 271 611 Q 243 611 227.5 607 Q 212 603 206 588 Q 200 573 200 542 Z'
      },
      A: {
        advance: 706,
        bounds: [-5, 0, 709, 636],
        d: 'M 187 261 L 199 283 L 471 283 L 478 261 Z M 704 12 Q 709 12 709 6 Q 709 0 704 0 Q 675 0 644.5 2 Q 614 4 585 4 Q 553 4 529.5 2 Q 506 0 477 0 Q 473 0 473 6 Q 473 12 477 12 Q 526 12 537 27.5 Q 548 43 526 89 L 311 536 L 343 584 L 148 132 Q 122 71 145 41.5 Q 168 12 231 12 Q 236 12 236 6 Q 236 0 231 0 Q 201 0 176 2 Q 151 4 113 4 Q 76 4 53.5 2 Q 31 0 -1 0 Q -5 0 -5 6 Q -5 12 -1 12 Q 26 12 46 22.5 Q 66 33 84.5 61 Q 103 89 125 141 L 338 632 Q 339 635 345 635.5 Q 351 636 352 632 L 592 137 Q 616 88 633.5 60.5 Q 651 33 668 22.5 Q 685 12 704 12 Z'
      },
      R: {
        advance: 681,
        bounds: [40, 0, 693, 628],
        d: 'M 546 0 Q 530 0 493.5 38.5 Q 457 77 406 148.5 Q 355 220 291 319 L 358 340 Q 442 219 500.5 147 Q 559 75 604 43.5 Q 649 12 690 12 Q 693 12 693 6 Q 693 0 690 0 Q 634 0 598.5 0 Q 563 0 546 0 Z M 306 628 Q 390 628 434.5 592.5 Q 479 557 479 498 Q 479 442 447 398 Q 415 354 363.5 329 Q 312 304 253 304 Q 241 304 228 304.5 Q 215 305 204 306 L 204 81 Q 204 52 209.5 37 Q 215 22 232.5 17 Q 250 12 285 12 Q 288 12 288 6 Q 288 0 285 0 Q 260 0 230 1 Q 200 2 164 2 Q 130 2 99 1 Q 68 0 43 0 Q 40 0 40 6 Q 40 12 43 12 Q 77 12 94.5 17 Q 112 22 118.5 37 Q 125 52 125 81 L 125 544 Q 125 573 119 587.5 Q 113 602 96 607.5 Q 79 613 44 613 Q 42 613 42 619 Q 42 625 44 625 Q 69 625 99.5 623.5 Q 130 622 164 622 Q 196 622 236 625 Q 276 628 306 628 Z M 397 466 Q 397 522 382 553.5 Q 367 585 339.5 598 Q 312 611 275 611 Q 237 611 220.5 597.5 Q 204 584 204 542 L 204 331 Q 218 330 234.5 329 Q 251 328 263 328 Q 337 328 367 362 Q 397 396 397 466 Z'
      }
    }
  };

  // Optical pair kerning adjustments in 1000-UPM space
  const PAIR_KERNS = {
    OP: -15,
    PA: -20,
    AA: 5,
    AR: -15
  };

  function sanitizeColor(color) {
    return /^#[a-f0-9]{6}$/i.test(String(color || '')) ? String(color).toUpperCase() : '#FFFFFF';
  }

  function escapeAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fmt(n) {
    return Number(n.toFixed(2));
  }

  function computeWordmarkRuns(tracking = DEFAULT_TRACKING) {
    const letters = ['O', 'P', 'A', 'A', 'R'];
    const glyphs = CORMORANT_OPAR.glyphs;
    const clampedTracking = Number.isFinite(Number(tracking)) ? Math.max(30, Math.min(260, Number(tracking))) : DEFAULT_TRACKING;
    const runs = [];
    let cursor = -glyphs.O.bounds[0];

    for (let i = 0; i < letters.length; i += 1) {
      const ch = letters[i];
      const g = glyphs[ch];
      runs.push({ char: ch, xUpm: cursor, d: g.d });
      if (i < letters.length - 1) {
        const pair = ch + letters[i + 1];
        cursor += g.advance + clampedTracking + (PAIR_KERNS[pair] || 0);
      } else {
        cursor += g.bounds[2];
      }
    }

    return {
      runs,
      widthUpm: cursor,
      tracking: clampedTracking
    };
  }

  function buildLockupSpec(options = {}) {
    const layout = options.layout === 'stacked' || options.layout === 'wordmark' ? options.layout : 'horizontal';
    const textColor = sanitizeColor(options.textColor);
    const tracking = Number.isFinite(Number(options.tracking)) ? Number(options.tracking) : DEFAULT_TRACKING;
    const markHref = options.markHref || '/assets/brand/opaar/opaar-mark-gold-900.png';
    const scale = SCALE;
    const { runs, widthUpm, tracking: usedTracking } = computeWordmarkRuns(tracking);
    const textWidth = widthUpm * scale;
    const capPx = CORMORANT_OPAR.capHeight * scale;

    let width = 0;
    let height = 0;
    let markBox = null;
    let textOriginX = 0;
    let textBaselineY = 0;

    if (layout === 'horizontal') {
      const markH = 402; // 1.50x Cormorant Garamond cap height (267.12 px)
      const markW = markH * MARK_ASPECT;
      const padX = 42;
      const gap = 154;
      height = 480;
      markBox = {
        x: padX,
        y: fmt((height - markH) / 2),
        w: fmt(markW),
        h: markH
      };
      textOriginX = fmt(padX + markW + gap);
      textBaselineY = fmt(height / 2 + capPx / 2 - 4);
      width = Math.ceil(textOriginX + textWidth + padX);
    } else if (layout === 'stacked') {
      const markH = 344;
      const markW = markH * MARK_ASPECT;
      const padX = 76;
      const padTop = 36;
      const gap = 72;
      const padBottom = 48;
      width = Math.max(540, Math.ceil(textWidth + padX * 2));
      markBox = {
        x: fmt((width - markW) / 2),
        y: padTop,
        w: fmt(markW),
        h: markH
      };
      textOriginX = fmt((width - textWidth) / 2);
      textBaselineY = fmt(padTop + markH + gap + capPx);
      height = Math.ceil(textBaselineY + padBottom);
    } else {
      const padX = 48;
      height = 350;
      width = Math.ceil(textWidth + padX * 2);
      textOriginX = padX;
      textBaselineY = fmt(height / 2 + capPx / 2);
    }

    const glyphNodes = runs
      .map(run => {
        const gx = fmt(textOriginX + run.xUpm * scale);
        return `<g transform="translate(${gx} ${textBaselineY}) scale(${scale} -${scale})"><path fill="${textColor}" fill-rule="nonzero" d="${run.d}"/></g>`;
      })
      .join('');

    const markNode = markBox
      ? `<image href="${escapeAttr(markHref)}" x="${markBox.x}" y="${markBox.y}" width="${markBox.w}" height="${markBox.h}" preserveAspectRatio="xMidYMid meet"/>`
      : '';

    const title = escapeAttr(options.title || `OPAAR ${layout === 'wordmark' ? 'wordmark' : 'Antique Gold symbol and Cormorant Garamond lockup'}`);
    const viewBox = `0 0 ${width} ${height}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}" role="img" aria-label="${title}"><title>${title}</title>${markNode}${glyphNodes}</svg>\n`;

    return {
      layout,
      textColor,
      symbolColor: GOLD_HEX,
      tracking: usedTracking,
      scale,
      width,
      height,
      viewBox,
      markBox,
      textOriginX,
      textBaselineY,
      runs,
      svg
    };
  }

  function renderPngCanvas(canvas, markImage, options = {}) {
    if (!canvas) return null;
    const spec = buildLockupSpec(options);
    const rawW = Number(options.targetWidthPx);
    const targetW = Number.isFinite(rawW) ? Math.max(400, Math.min(4800, Math.round(rawW))) : 2400;
    const targetH = Math.max(80, Math.round((targetW / spec.width) * spec.height));
    const ratio = targetW / spec.width;

    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.save();
    ctx.scale(ratio, ratio);

    if (spec.markBox && markImage) {
      ctx.drawImage(markImage, spec.markBox.x, spec.markBox.y, spec.markBox.w, spec.markBox.h);
    }

    if (typeof Path2D === 'function') {
      ctx.fillStyle = spec.textColor;
      for (const run of spec.runs) {
        ctx.save();
        ctx.translate(spec.textOriginX + run.xUpm * spec.scale, spec.textBaselineY);
        ctx.scale(spec.scale, -spec.scale);
        ctx.fill(new Path2D(run.d), 'nonzero');
        ctx.restore();
      }
    }

    ctx.restore();
    return {
      widthPx: targetW,
      heightPx: targetH,
      spec
    };
  }

  return {
    GOLD_HEX,
    DEFAULT_TRACKING,
    MARK_ASPECT,
    CORMORANT_OPAR,
    computeWordmarkRuns,
    buildLockupSpec,
    renderPngCanvas
  };
});
