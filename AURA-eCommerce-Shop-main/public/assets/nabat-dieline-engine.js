(function (root, factory) {
  const api = factory();
  root.NabatDielineEngine = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const BLEED_UNITS = 20; // 2.0 mm in 0.1 mm units
  const TRIM_WIDTH_UNITS = 508; // 2.00 in = 50.8 mm
  const GLUE_SEAM_WRAP_UNITS = 51; // 0.20 in = 5.08 mm
  const EDGE_SEAM_STACK_UNITS = 38; // 0.15 in = 3.81 mm

  const HEIGHT_PRESETS = {
    '2.5': { heightIn: 2.5, trimH: 635, label: '2.50"' },
    '2.65': { heightIn: 2.65, trimH: 673, label: '2.65"' },
    '2.75': { heightIn: 2.75, trimH: 699, label: '2.75"' },
    '3.0': { heightIn: 3.0, trimH: 762, label: '3.00"' }
  };

  const PALETTES = {
    moss: {
      name: 'Moss Nocturne',
      bg: '#2F332B',
      ink: '#F4F2EE',
      accent: '#C5AD70',
      muted: '#D0D3C4',
      divider: '#4F524A',
      glueBg: 'rgba(197, 173, 112, 0.14)',
      glueStroke: '#C5AD70'
    },
    paper: {
      name: 'Warm Paper',
      bg: '#F4F2EE',
      ink: '#2F332B',
      accent: '#55632A',
      muted: '#43463F',
      divider: '#CDCCC7',
      glueBg: 'rgba(85, 99, 42, 0.10)',
      glueStroke: '#55632A'
    }
  };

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

  function resolveHeight(heightKey) {
    const num = Number(heightKey);
    if (Number.isFinite(num)) {
      const match = Object.values(HEIGHT_PRESETS).find(p => Math.abs(p.heightIn - num) < 0.01);
      if (match) return match;
    }
    return HEIGHT_PRESETS['2.65'];
  }

  function computeMetrics(options = {}) {
    const preset = resolveHeight(options.heightIn);
    const dpi = Number(options.dpi) === 300 ? 300 : 600;
    const includeBleed = options.includeBleed !== false;
    const trimW = TRIM_WIDTH_UNITS;
    const trimH = preset.trimH;
    const totalW = trimW + BLEED_UNITS * 2;
    const totalH = trimH + BLEED_UNITS * 2;
    const outW = includeBleed ? totalW : trimW;
    const outH = includeBleed ? totalH : trimH;
    const scalePx = dpi / 254;
    const pxW = Math.round(outW * scalePx);
    const pxH = Math.round(outH * scalePx);
    const bodyHeightMm = 76.2; // 3.00 in
    const clearanceEachMm = Math.max(0, (bodyHeightMm - trimH / 10) / 2);

    return {
      heightIn: preset.heightIn,
      widthIn: 2.0,
      trimW,
      trimH,
      bleed: BLEED_UNITS,
      totalW,
      totalH,
      trimMmW: 50.8,
      trimMmH: Number((trimH / 10).toFixed(1)),
      totalMmW: 54.8,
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
    const palette = PALETTES[state.variant === 'paper' ? 'paper' : 'moss'];
    const layoutMode = state.layoutMode === 'front-stack' ? 'front-stack' : 'wrap-360';
    const scaleY = metrics.trimH / 673;
    const taglineText = state.tagline || 'Thirteen botanicals, steeped slowly for body, breath, and daily ritual.';
    const run = {
      batchNo: (state.runFields?.batchNo || 'Batch: NB-01').trim(),
      mfgExp: (state.runFields?.mfgExp || 'Mfg 11/26 · Exp 11/28').trim(),
      mrpBdt: (state.runFields?.mrpBdt || 'MRP ৳ ____').trim(),
      originLine: (state.runFields?.originLine || 'OPAR · Dhaka · opar.shop').trim()
    };
    const ingredients = Array.isArray(state.ingredients) ? state.ingredients : [];

    return {
      metrics,
      palette,
      layoutMode,
      scaleY,
      taglineLines: wrapWords(taglineText, layoutMode === 'wrap-360' ? 28 : 42),
      run,
      ingredients
    };
  }

  function buildSvg(state = {}) {
    const { metrics, palette, layoutMode, scaleY, taglineLines, run, ingredients } = computeLayout(state);
    const { trimW, trimH, bleed, totalW, totalH } = metrics;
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
    const isFoilAccent = state.variant !== 'paper' && pressMode === 'hot-foil';
    const gradId = `gold-foil-${state.variant || 'moss'}-${forExport ? 'exp' : 'view'}`;
    const accentFill = isFoilAccent ? `url(#${gradId})` : palette.accent;

    const defs = isFoilAccent
      ? `<defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#DFC88B" />
      <stop offset="50%" stop-color="#C5AD70" />
      <stop offset="100%" stop-color="#A68C4E" />
    </linearGradient>
  </defs>`
      : '';

    let artwork = '';
    if (layoutMode === 'wrap-360') {
      const frontCx = 150; // x=20..280 (26.0 mm)
      const backLeft = 294;
      const backRight = 465;
      const emblemSize = 84;
      const emblemX = frontCx - emblemSize / 2;
      const emblemY = Math.round(52 * scaleY);
      const emblemScale = (emblemSize / 596).toFixed(5);

      const tagStartY = Math.round(410 * scaleY);
      const tagSvg = taglineLines.map((line, i) =>
        `<text x="${frontCx}" y="${tagStartY + i * 23}" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="17" fill="${palette.muted}">${escapeXml(line)}</text>`
      ).join('\n    ');

      const rowStartY = Math.round(80 * scaleY);
      const rowSpan = Math.round(396 * scaleY);
      const rowStep = ingredients.length ? rowSpan / ingredients.length : 30;
      const ingSvg = ingredients.map((item, idx) => {
        const y = Number((rowStartY + idx * rowStep).toFixed(1));
        const subY = Number((y + Math.min(11.6, rowStep * 0.42)).toFixed(1));
        const lineY = Number((y + Math.min(17.4, rowStep * 0.65)).toFixed(1));
        return `<text x="${backLeft}" y="${y}" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="12" font-weight="500" fill="${palette.ink}">${escapeXml(item.bn)}</text>`
          + `<text x="${backRight}" y="${y}" font-family="'Manrope', sans-serif" font-size="12" font-weight="700" text-anchor="end" fill="${palette.muted}">${escapeXml(item.pct)}</text>`
          + `<text x="${backLeft}" y="${subY}" font-family="'Manrope', sans-serif" font-size="9.5" fill="${palette.muted}" opacity="0.88">${escapeXml(item.en)}</text>`
          + `<line x1="${backLeft}" y1="${lineY}" x2="${backRight}" y2="${lineY}" stroke="${palette.divider}" stroke-width="0.55" />`;
      }).join('\n    ');

      const totalY = Number((rowStartY + ingredients.length * rowStep + 4).toFixed(1));
      const footerRuleY = Math.max(totalY + 14, trimH - 134);
      const careY = footerRuleY + 18;
      const batchY = trimH - 58;
      const mfgY = trimH - 42;
      const mrpY = trimH - 26;
      const originY = trimH - 8;

      artwork = `
  <!-- FRONT HERO FACE (26.0 mm / 1.02 in) -->
  <g text-anchor="middle">
    ${emblemD ? `<g transform="translate(${emblemX}, ${emblemY}) scale(${emblemScale})"><g transform="translate(0 596) scale(1 -1)"><path${!forExport && state.variant === 'moss' ? ' id="opar-emblem-vector-path"' : ''} fill="${accentFill}" fill-rule="evenodd" d="${escapeXml(emblemD)}" /></g></g>` : ''}
    <text x="${frontCx}" y="${Math.round(168 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-size="21" font-weight="500" letter-spacing="5.5" fill="${palette.ink}">OPAR</text>
    <text x="${frontCx}" y="${Math.round(244 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-size="52" font-weight="500" letter-spacing="4.5" fill="${palette.ink}">NABAT</text>
    <text x="${frontCx}" y="${Math.round(296 * scaleY)}" font-family="'Amiri', Georgia, serif" font-size="36" fill="${accentFill}">نبات</text>
    <line x1="${frontCx - 44}" y1="${Math.round(326 * scaleY)}" x2="${frontCx + 44}" y2="${Math.round(326 * scaleY)}" stroke="${accentFill}" stroke-width="1.3" />
    <text x="${frontCx}" y="${Math.round(362 * scaleY)}" font-family="'Manrope', sans-serif" font-size="13" font-weight="700" letter-spacing="2" fill="${palette.ink}">HANDMADE BOTANICAL OIL</text>
    ${tagSvg}
    <line x1="${frontCx - 28}" y1="${trimH - 36}" x2="${frontCx + 28}" y2="${trimH - 36}" stroke="${palette.divider}" stroke-width="0.9" />
    <text x="${frontCx}" y="${trimH - 12}" font-family="'Manrope', sans-serif" font-size="13.5" font-weight="700" letter-spacing="1.6" fill="${accentFill}">15 mL  ·  0.50 fl oz</text>
  </g>

  <line x1="280" y1="44" x2="280" y2="${trimH - 4}" stroke="${palette.divider}" stroke-width="0.9" />

  <!-- BACK FORMULA & D2C BATCH PANEL (19.7 mm / 0.78 in) -->
  <g>
    <text x="${backLeft}" y="54" font-family="'Manrope', sans-serif" font-size="9.2" font-weight="700" letter-spacing="1.1" fill="${accentFill}">BOTANICAL FORMULA · 100%</text>
    ${ingSvg}
    <text x="${backLeft}" y="${totalY}" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="11.5" font-weight="700" fill="${palette.ink}">মোট · Total</text>
    <text x="${backRight}" y="${totalY}" font-family="'Manrope', sans-serif" font-size="12" font-weight="700" text-anchor="end" fill="${accentFill}">100%</text>

    <line x1="${backLeft}" y1="${footerRuleY}" x2="${backRight}" y2="${footerRuleY}" stroke="${palette.divider}" stroke-width="0.8" />
    <text x="${backLeft}" y="${careY}" font-family="'Manrope', sans-serif" font-size="9.5" fill="${palette.muted}">Read leaflet before use.</text>
    <text x="${backLeft}" y="${careY + 13}" font-family="'Manrope', sans-serif" font-size="9.5" fill="${palette.muted}">Patch test · Store &lt;25°C.</text>

    <text x="${backLeft}" y="${batchY}" font-family="'Manrope', sans-serif" font-size="10.2" fill="${palette.ink}">${escapeXml(run.batchNo)}</text>
    <text x="${backLeft}" y="${mfgY}" font-family="'Manrope', sans-serif" font-size="9.8" fill="${palette.muted}">${escapeXml(run.mfgExp)}</text>
    <text x="${backLeft}" y="${mrpY}" font-family="'Manrope', sans-serif" font-size="10.2" font-weight="600" fill="${palette.ink}">${escapeXml(run.mrpBdt)}</text>
    <text x="${backLeft}" y="${originY}" font-family="'Manrope', sans-serif" font-size="9.6" font-weight="700" letter-spacing="0.6" fill="${accentFill}">${escapeXml(run.originLine)}</text>
  </g>`;
    } else {
      // FRONT-STACKED PORTRAIT (43.2 mm live center between two 3.8 mm edge glue seams)
      const cx = 274;
      const emblemSize = 72;
      const emblemX = cx - emblemSize / 2;
      const emblemY = Math.round(44 * scaleY);
      const emblemScale = (emblemSize / 596).toFixed(5);
      const tagStartY = Math.round(284 * scaleY);
      const tagSvg = taglineLines.map((line, i) =>
        `<text x="${cx}" y="${tagStartY + i * 20}" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="15.5" fill="${palette.muted}">${escapeXml(line)}</text>`
      ).join('\n    ');

      const splitY = Math.round(344 * scaleY);
      const leftX = 70;
      const leftEnd = 294;
      const rightX = 318;
      const rightEnd = 478;
      const listStart = splitY + 38;
      const listHeight = trimH - listStart - 34;
      const step = ingredients.length ? listHeight / ingredients.length : 20;

      const ingSvg = ingredients.map((item, idx) => {
        const y = Number((listStart + idx * step).toFixed(1));
        return `<text x="${leftX}" y="${y}" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="10.5" fill="${palette.ink}">${escapeXml(item.bn)} · ${escapeXml(item.en)}</text>`
          + `<text x="${leftEnd}" y="${y}" font-family="'Manrope', sans-serif" font-size="10.5" font-weight="700" text-anchor="end" fill="${palette.muted}">${escapeXml(item.pct)}</text>`
          + `<line x1="${leftX}" y1="${Number((y + 4.5).toFixed(1))}" x2="${leftEnd}" y2="${Number((y + 4.5).toFixed(1))}" stroke="${palette.divider}" stroke-width="0.45" />`;
      }).join('\n    ');

      const totalY = Number((listStart + ingredients.length * step + 6).toFixed(1));

      artwork = `
  <!-- UPPER IDENTITY FACE -->
  <g text-anchor="middle">
    ${emblemD ? `<g transform="translate(${emblemX}, ${emblemY}) scale(${emblemScale})"><g transform="translate(0 596) scale(1 -1)"><path${!forExport && state.variant === 'moss' ? ' id="opar-emblem-vector-path"' : ''} fill="${accentFill}" fill-rule="evenodd" d="${escapeXml(emblemD)}" /></g></g>` : ''}
    <text x="${cx}" y="${Math.round(138 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-size="18" letter-spacing="5" fill="${palette.ink}">OPAR</text>
    <text x="${cx}" y="${Math.round(192 * scaleY)}" font-family="'Cormorant Garamond', Georgia, serif" font-size="44" font-weight="500" letter-spacing="4" fill="${palette.ink}">NABAT</text>
    <text x="${cx}" y="${Math.round(230 * scaleY)}" font-family="'Amiri', Georgia, serif" font-size="30" fill="${accentFill}">نبات</text>
    <line x1="${cx - 46}" y1="${Math.round(244 * scaleY)}" x2="${cx + 46}" y2="${Math.round(244 * scaleY)}" stroke="${accentFill}" stroke-width="1.1" />
    <text x="${cx}" y="${Math.round(264 * scaleY)}" font-family="'Manrope', sans-serif" font-size="11.5" font-weight="700" letter-spacing="2" fill="${palette.ink}">HANDMADE BOTANICAL OIL</text>
    ${tagSvg}
    <text x="${cx}" y="${Math.round(330 * scaleY)}" font-family="'Manrope', sans-serif" font-size="12" font-weight="700" letter-spacing="1.6" fill="${accentFill}">15 mL  ·  0.50 fl oz</text>
  </g>

  <line x1="${leftX}" y1="${splitY}" x2="${rightEnd}" y2="${splitY}" stroke="${palette.divider}" stroke-width="0.9" />
  <line x1="306" y1="${splitY + 14}" x2="306" y2="${trimH - 4}" stroke="${palette.divider}" stroke-width="0.8" />

  <!-- LOWER DUAL LEDGER -->
  <g>
    <text x="${leftX}" y="${splitY + 20}" font-family="'Manrope', sans-serif" font-size="8.8" font-weight="700" letter-spacing="1.1" fill="${accentFill}">BOTANICAL FORMULA · 100%</text>
    ${ingSvg}
    <text x="${leftX}" y="${totalY}" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="11" font-weight="700" fill="${palette.ink}">মোট · Total</text>
    <text x="${leftEnd}" y="${totalY}" font-family="'Manrope', sans-serif" font-size="11" font-weight="700" text-anchor="end" fill="${accentFill}">100%</text>

    <text x="${rightX}" y="${splitY + 20}" font-family="'Manrope', sans-serif" font-size="8.8" font-weight="700" letter-spacing="1.1" fill="${accentFill}">SMALL-BATCH CARE</text>
    <text x="${rightX}" y="${splitY + 46}" font-family="'Manrope', sans-serif" font-size="9.6" fill="${palette.ink}">Hand-blended botanical oil</text>
    <text x="${rightX}" y="${splitY + 60}" font-family="'Manrope', sans-serif" font-size="9.6" fill="${palette.ink}">sealed in UV amber glass.</text>
    <text x="${rightX}" y="${splitY + 86}" font-family="'Manrope', sans-serif" font-size="9.4" fill="${palette.muted}">Read enclosed leaflet first.</text>
    <text x="${rightX}" y="${splitY + 100}" font-family="'Manrope', sans-serif" font-size="9.4" fill="${palette.muted}">Patch test before skin use.</text>
    <text x="${rightX}" y="${splitY + 114}" font-family="'Manrope', sans-serif" font-size="9.4" fill="${palette.muted}">Store below 25°C.</text>

    <line x1="${rightX}" y1="${trimH - 80}" x2="${rightEnd}" y2="${trimH - 80}" stroke="${palette.divider}" stroke-width="0.7" />
    <text x="${rightX}" y="${trimH - 58}" font-family="'Manrope', sans-serif" font-size="10" fill="${palette.ink}">${escapeXml(run.batchNo)}</text>
    <text x="${rightX}" y="${trimH - 42}" font-family="'Manrope', sans-serif" font-size="9.5" fill="${palette.muted}">${escapeXml(run.mfgExp)}</text>
    <text x="${rightX}" y="${trimH - 26}" font-family="'Manrope', sans-serif" font-size="10" font-weight="600" fill="${palette.ink}">${escapeXml(run.mrpBdt)}</text>
    <text x="${rightX}" y="${trimH - 8}" font-family="'Manrope', sans-serif" font-size="9.4" font-weight="700" fill="${accentFill}">${escapeXml(run.originLine)}</text>
  </g>`;
    }

    const cropMarks = includeBleed ? `
  <!-- Crop Marks (2mm Bleed Frame) -->
  <g stroke="#888888" stroke-width="0.85">
    <line x1="${bleed}" y1="0" x2="${bleed}" y2="14" /><line x1="0" y1="${bleed}" x2="14" y2="${bleed}" />
    <line x1="${bleed + trimW}" y1="0" x2="${bleed + trimW}" y2="14" /><line x1="${totalW - 14}" y1="${bleed}" x2="${totalW}" y2="${bleed}" />
    <line x1="${bleed}" y1="${totalH - 14}" x2="${bleed}" y2="${totalH}" /><line x1="0" y1="${bleed + trimH}" x2="14" y2="${bleed + trimH}" />
    <line x1="${bleed + trimW}" y1="${totalH - 14}" x2="${bleed + trimW}" y2="${totalH}" /><line x1="${totalW - 14}" y1="${bleed + trimH}" x2="${totalW}" y2="${bleed + trimH}" />
  </g>` : '';

    let guides = '';
    if (!forExport) {
      const glueOverlay = showGlueGuide
        ? (layoutMode === 'wrap-360'
          ? `<rect x="${bleed + trimW - GLUE_SEAM_WRAP_UNITS}" y="${bleed}" width="${GLUE_SEAM_WRAP_UNITS}" height="${trimH}" fill="${palette.glueBg}" />
    <line x1="${bleed + trimW - GLUE_SEAM_WRAP_UNITS}" y1="${bleed}" x2="${bleed + trimW - GLUE_SEAM_WRAP_UNITS}" y2="${bleed + trimH}" stroke="${palette.glueStroke}" stroke-width="1" stroke-dasharray="4 3" />
    <text transform="translate(${bleed + trimW - 22}, ${bleed + trimH / 2}) rotate(-90)" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.2" fill="${palette.glueStroke}">GLUE SEAM 0.20" (5.1 mm)</text>`
          : `<rect x="${bleed}" y="${bleed}" width="${EDGE_SEAM_STACK_UNITS}" height="${trimH}" fill="${palette.glueBg}" />
    <rect x="${bleed + trimW - EDGE_SEAM_STACK_UNITS}" y="${bleed}" width="${EDGE_SEAM_STACK_UNITS}" height="${trimH}" fill="${palette.glueBg}" />
    <line x1="${bleed + EDGE_SEAM_STACK_UNITS}" y1="${bleed}" x2="${bleed + EDGE_SEAM_STACK_UNITS}" y2="${bleed + trimH}" stroke="${palette.glueStroke}" stroke-width="0.9" stroke-dasharray="4 3" />
    <line x1="${bleed + trimW - EDGE_SEAM_STACK_UNITS}" y1="${bleed}" x2="${bleed + trimW - EDGE_SEAM_STACK_UNITS}" y2="${bleed + trimH}" stroke="${palette.glueStroke}" stroke-width="0.9" stroke-dasharray="4 3" />`)
        : '';

      const trimOutline = showTrimGuide
        ? `<rect x="${bleed}" y="${bleed}" width="${trimW}" height="${trimH}" rx="15" ry="15" fill="none" stroke="#8F9E84" stroke-width="1.1" stroke-dasharray="5 3" />`
        : '';

      const safeOutline = showSafeGuide
        ? `<rect x="${bleed + 20}" y="${bleed + 20}" width="${trimW - 40}" height="${trimH - 40}" rx="8" ry="8" fill="none" stroke="${palette.glueStroke}" stroke-width="0.8" stroke-dasharray="2 3" />`
        : '';

      guides = `
  <g data-press-guides>
    ${glueOverlay}
    ${trimOutline}
    ${safeOutline}
  </g>`;
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="nabat-dieline-svg" width="${physMmW}mm" height="${physMmH}mm" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="OPAR NABAT ${metrics.widthIn.toFixed(2)} by ${metrics.heightIn.toFixed(2)} inch ${palette.name} bottle label">
  <title>OPAR NABAT 15 mL Bottle Label — ${palette.name} (${metrics.widthIn.toFixed(2)}" × ${metrics.heightIn.toFixed(2)}")</title>
  ${defs}
  <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="${palette.bg}" />
  ${artwork}
  ${guides}
  ${cropMarks}
</svg>`;
  }

  async function ensureCanvasFonts() {
    if (typeof document === 'undefined' || !document.fonts) return;
    const loads = [
      '400 24px "Cormorant Garamond"',
      '500 24px "Cormorant Garamond"',
      'italic 400 18px "Cormorant Garamond"',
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
    const { metrics, palette, layoutMode, scaleY, taglineLines, run, ingredients } = computeLayout(state);
    const { trimW, trimH, bleed, totalW, totalH, includeBleed, pxW, pxH } = metrics;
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

    // Background flood
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, totalW, totalH);

    const emblemD = state.emblemD || '';
    const isFoilAccent = state.variant !== 'paper' && state.pressMode === 'hot-foil';
    const makeAccentFill = (x, y, w, h) => {
      if (!isFoilAccent) return palette.accent;
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#DFC88B');
      g.addColorStop(0.5, '#C5AD70');
      g.addColorStop(1, '#A68C4E');
      return g;
    };

    const drawEmblem = (x, y, size) => {
      if (!emblemD || typeof Path2D !== 'function') return;
      const s = size / 596;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.translate(0, 596);
      ctx.scale(1, -1);
      ctx.fillStyle = makeAccentFill(0, 0, 596, 596);
      ctx.fill(new Path2D(emblemD), 'evenodd');
      ctx.restore();
    };

    const drawLine = (x1, y1, x2, y2, color, width) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    if (layoutMode === 'wrap-360') {
      const frontCx = 150;
      const backLeft = 294;
      const backRight = 465;
      const emblemSize = 84;
      drawEmblem(frontCx - emblemSize / 2, Math.round(52 * scaleY), emblemSize);

      ctx.fillStyle = palette.ink;
      ctx.font = '500 21px "Cormorant Garamond", Georgia, serif';
      fillTrackedText(ctx, 'OPAR', frontCx, Math.round(168 * scaleY), 5.5, 'center');

      ctx.font = '500 52px "Cormorant Garamond", Georgia, serif';
      fillTrackedText(ctx, 'NABAT', frontCx, Math.round(244 * scaleY), 4.5, 'center');

      ctx.fillStyle = makeAccentFill(frontCx - 40, Math.round(265 * scaleY), 80, 40);
      ctx.textAlign = 'center';
      ctx.font = '400 36px "Amiri", Georgia, serif';
      ctx.fillText('نبات', frontCx, Math.round(296 * scaleY));

      drawLine(frontCx - 44, Math.round(326 * scaleY), frontCx + 44, Math.round(326 * scaleY), palette.accent, 1.3);

      ctx.fillStyle = palette.ink;
      ctx.font = '700 13px "Manrope", sans-serif';
      fillTrackedText(ctx, 'HANDMADE BOTANICAL OIL', frontCx, Math.round(362 * scaleY), 2, 'center');

      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'center';
      ctx.font = 'italic 400 17px "Cormorant Garamond", Georgia, serif';
      taglineLines.forEach((line, i) => {
        ctx.fillText(line, frontCx, Math.round(410 * scaleY) + i * 23);
      });

      drawLine(frontCx - 28, trimH - 36, frontCx + 28, trimH - 36, palette.divider, 0.9);
      ctx.fillStyle = palette.accent;
      ctx.font = '700 13.5px "Manrope", sans-serif';
      fillTrackedText(ctx, '15 mL  ·  0.50 fl oz', frontCx, trimH - 12, 1.6, 'center');

      drawLine(280, 44, 280, trimH - 4, palette.divider, 0.9);

      // Back panel
      ctx.fillStyle = palette.accent;
      ctx.font = '700 9.2px "Manrope", sans-serif';
      fillTrackedText(ctx, 'BOTANICAL FORMULA · 100%', backLeft, 54, 1.1, 'left');

      const rowStartY = Math.round(80 * scaleY);
      const rowSpan = Math.round(396 * scaleY);
      const rowStep = ingredients.length ? rowSpan / ingredients.length : 30;
      ingredients.forEach((item, idx) => {
        const y = rowStartY + idx * rowStep;
        const subY = y + Math.min(11.6, rowStep * 0.42);
        const lineY = y + Math.min(17.4, rowStep * 0.65);

        ctx.fillStyle = palette.ink;
        ctx.textAlign = 'left';
        ctx.font = '500 12px "Hind Siliguri", "Manrope", sans-serif';
        ctx.fillText(item.bn, backLeft, y);

        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'right';
        ctx.font = '700 12px "Manrope", sans-serif';
        ctx.fillText(item.pct, backRight, y);

        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.textAlign = 'left';
        ctx.font = '400 9.5px "Manrope", sans-serif';
        ctx.fillText(item.en, backLeft, subY);
        ctx.restore();

        drawLine(backLeft, lineY, backRight, lineY, palette.divider, 0.55);
      });

      const totalY = rowStartY + ingredients.length * rowStep + 4;
      ctx.fillStyle = palette.ink;
      ctx.textAlign = 'left';
      ctx.font = '700 11.5px "Hind Siliguri", "Manrope", sans-serif';
      ctx.fillText('মোট · Total', backLeft, totalY);

      ctx.fillStyle = palette.accent;
      ctx.textAlign = 'right';
      ctx.font = '700 12px "Manrope", sans-serif';
      ctx.fillText('100%', backRight, totalY);

      const footerRuleY = Math.max(totalY + 14, trimH - 134);
      const careY = footerRuleY + 18;
      drawLine(backLeft, footerRuleY, backRight, footerRuleY, palette.divider, 0.8);

      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'left';
      ctx.font = '400 9.5px "Manrope", sans-serif';
      ctx.fillText('Read leaflet before use.', backLeft, careY);
      ctx.fillText('Patch test · Store <25°C.', backLeft, careY + 13);

      ctx.fillStyle = palette.ink;
      ctx.font = '400 10.2px "Manrope", sans-serif';
      ctx.fillText(run.batchNo, backLeft, trimH - 58);

      ctx.fillStyle = palette.muted;
      ctx.font = '400 9.8px "Manrope", sans-serif';
      ctx.fillText(run.mfgExp, backLeft, trimH - 42);

      ctx.fillStyle = palette.ink;
      ctx.font = '600 10.2px "Manrope", sans-serif';
      ctx.fillText(run.mrpBdt, backLeft, trimH - 26);

      ctx.fillStyle = palette.accent;
      ctx.font = '700 9.6px "Manrope", sans-serif';
      fillTrackedText(ctx, run.originLine, backLeft, trimH - 8, 0.6, 'left');
    } else {
      const cx = 274;
      const emblemSize = 72;
      drawEmblem(cx - emblemSize / 2, Math.round(44 * scaleY), emblemSize);

      ctx.fillStyle = palette.ink;
      ctx.font = '500 18px "Cormorant Garamond", Georgia, serif';
      fillTrackedText(ctx, 'OPAR', cx, Math.round(138 * scaleY), 5, 'center');

      ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
      fillTrackedText(ctx, 'NABAT', cx, Math.round(192 * scaleY), 4, 'center');

      ctx.fillStyle = makeAccentFill(cx - 34, Math.round(205 * scaleY), 68, 36);
      ctx.textAlign = 'center';
      ctx.font = '400 30px "Amiri", Georgia, serif';
      ctx.fillText('نبات', cx, Math.round(230 * scaleY));

      drawLine(cx - 46, Math.round(244 * scaleY), cx + 46, Math.round(244 * scaleY), palette.accent, 1.1);

      ctx.fillStyle = palette.ink;
      ctx.font = '700 11.5px "Manrope", sans-serif';
      fillTrackedText(ctx, 'HANDMADE BOTANICAL OIL', cx, Math.round(264 * scaleY), 2, 'center');

      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'center';
      ctx.font = 'italic 400 15.5px "Cormorant Garamond", Georgia, serif';
      taglineLines.forEach((line, i) => {
        ctx.fillText(line, cx, Math.round(284 * scaleY) + i * 20);
      });

      ctx.fillStyle = palette.accent;
      ctx.font = '700 12px "Manrope", sans-serif';
      fillTrackedText(ctx, '15 mL  ·  0.50 fl oz', cx, Math.round(330 * scaleY), 1.6, 'center');

      const splitY = Math.round(344 * scaleY);
      const leftX = 70;
      const leftEnd = 294;
      const rightX = 318;
      const rightEnd = 478;
      drawLine(leftX, splitY, rightEnd, splitY, palette.divider, 0.9);
      drawLine(306, splitY + 14, 306, trimH - 4, palette.divider, 0.8);

      ctx.fillStyle = palette.accent;
      ctx.font = '700 8.8px "Manrope", sans-serif';
      fillTrackedText(ctx, 'BOTANICAL FORMULA · 100%', leftX, splitY + 20, 1.1, 'left');

      const listStart = splitY + 38;
      const listHeight = trimH - listStart - 34;
      const step = ingredients.length ? listHeight / ingredients.length : 20;
      ingredients.forEach((item, idx) => {
        const y = listStart + idx * step;
        ctx.fillStyle = palette.ink;
        ctx.textAlign = 'left';
        ctx.font = '400 10.5px "Hind Siliguri", "Manrope", sans-serif';
        ctx.fillText(`${item.bn} · ${item.en}`, leftX, y);

        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'right';
        ctx.font = '700 10.5px "Manrope", sans-serif';
        ctx.fillText(item.pct, leftEnd, y);

        drawLine(leftX, y + 4.5, leftEnd, y + 4.5, palette.divider, 0.45);
      });

      const totalY = listStart + ingredients.length * step + 6;
      ctx.fillStyle = palette.ink;
      ctx.textAlign = 'left';
      ctx.font = '700 11px "Hind Siliguri", "Manrope", sans-serif';
      ctx.fillText('মোট · Total', leftX, totalY);

      ctx.fillStyle = palette.accent;
      ctx.textAlign = 'right';
      ctx.font = '700 11px "Manrope", sans-serif';
      ctx.fillText('100%', leftEnd, totalY);

      ctx.fillStyle = palette.accent;
      ctx.font = '700 8.8px "Manrope", sans-serif';
      fillTrackedText(ctx, 'SMALL-BATCH CARE', rightX, splitY + 20, 1.1, 'left');

      ctx.fillStyle = palette.ink;
      ctx.textAlign = 'left';
      ctx.font = '400 9.6px "Manrope", sans-serif';
      ctx.fillText('Hand-blended botanical oil', rightX, splitY + 46);
      ctx.fillText('sealed in UV amber glass.', rightX, splitY + 60);

      ctx.fillStyle = palette.muted;
      ctx.font = '400 9.4px "Manrope", sans-serif';
      ctx.fillText('Read enclosed leaflet first.', rightX, splitY + 86);
      ctx.fillText('Patch test before skin use.', rightX, splitY + 100);
      ctx.fillText('Store below 25°C.', rightX, splitY + 114);

      drawLine(rightX, trimH - 80, rightEnd, trimH - 80, palette.divider, 0.7);
      ctx.fillStyle = palette.ink;
      ctx.font = '400 10px "Manrope", sans-serif';
      ctx.fillText(run.batchNo, rightX, trimH - 58);

      ctx.fillStyle = palette.muted;
      ctx.font = '400 9.5px "Manrope", sans-serif';
      ctx.fillText(run.mfgExp, rightX, trimH - 42);

      ctx.fillStyle = palette.ink;
      ctx.font = '600 10px "Manrope", sans-serif';
      ctx.fillText(run.mrpBdt, rightX, trimH - 26);

      ctx.fillStyle = palette.accent;
      ctx.font = '700 9.4px "Manrope", sans-serif';
      ctx.fillText(run.originLine, rightX, trimH - 8);
    }

    if (includeBleed) {
      drawLine(bleed, 0, bleed, 14, '#888888', 0.85);
      drawLine(0, bleed, 14, bleed, '#888888', 0.85);
      drawLine(bleed + trimW, 0, bleed + trimW, 14, '#888888', 0.85);
      drawLine(totalW - 14, bleed, totalW, bleed, '#888888', 0.85);
      drawLine(bleed, totalH - 14, bleed, totalH, '#888888', 0.85);
      drawLine(0, bleed + trimH, 14, bleed + trimH, '#888888', 0.85);
      drawLine(bleed + trimW, totalH - 14, bleed + trimW, totalH, '#888888', 0.85);
      drawLine(totalW - 14, bleed + trimH, totalW, bleed + trimH, '#888888', 0.85);
    }

    ctx.restore();
    return metrics;
  }

  const BOTTLE_CALIBRATION = {
    moss: {
      bodyX0: 0.382,
      bodyX1: 0.624,
      bodyTopY: 0.506,
      bodyBottomY: 0.776,
      bowPx: 6.0,
      studioTone: '#262922'
    },
    paper: {
      bodyX0: 0.392,
      bodyX1: 0.609,
      bodyTopY: 0.506,
      bodyBottomY: 0.742,
      bowPx: 5.0,
      studioTone: '#DFDDD6'
    }
  };

  function wrapDeg180(deg) {
    return ((((deg + 180) % 360) + 360) % 360) - 180;
  }

  function drawProceduralBottleFallback(ctx, w, h, variant, calib) {
    const isMoss = variant !== 'paper';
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

    // Bottle glass body + shoulder + cap
    ctx.save();
    ctx.fillStyle = '#181817';
    // bulb
    ctx.beginPath();
    ctx.roundRect(cx - r * 0.24, topY - bw * 1.48, bw * 0.24, bw * 0.62, r * 0.22);
    ctx.fill();
    // collar
    ctx.beginPath();
    ctx.roundRect(cx - r * 0.42, topY - bw * 0.92, bw * 0.42, bw * 0.46, 4);
    ctx.fill();

    // Amber glass silhouette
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
    const variant = state.variant === 'paper' ? 'paper' : 'moss';
    const calib = BOTTLE_CALIBRATION[variant];
    const layoutMode = state.layoutMode === 'front-stack' ? 'front-stack' : 'wrap-360';
    const rotationDeg = ((Number(state.rotationDeg) || 0) % 360 + 360) % 360;
    const metrics = computeMetrics({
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
      layoutMode,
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

    // Build visible horizontal bounds of label on cylinder
    const stepPx = 1;
    const colSlices = [];
    const effectiveCircUnits = TRIM_WIDTH_UNITS - GLUE_SEAM_WRAP_UNITS; // 457
    const wrapCenterTrim = 130; // frontCx(150) - bleed(20)
    const stackHalfArcDeg = 108; // 2.00" centered front-stack across ~216deg arc

    for (let dx = -Math.floor(radius); dx <= Math.floor(radius); dx += stepPx) {
      const nx = Math.max(-0.999, Math.min(0.999, dx / radius));
      const viewDeg = (Math.asin(nx) * 180) / Math.PI;
      const worldDeg = wrapDeg180(viewDeg + rotationDeg);

      let u = -1;
      if (layoutMode === 'wrap-360') {
        const trimX = ((wrapCenterTrim + (worldDeg / 360) * effectiveCircUnits) % effectiveCircUnits + effectiveCircUnits) % effectiveCircUnits;
        u = trimX / TRIM_WIDTH_UNITS;
      } else if (Math.abs(worldDeg) <= stackHalfArcDeg) {
        u = 0.5 + worldDeg / (stackHalfArcDeg * 2);
      }

      if (u >= 0 && u <= 1) {
        colSlices.push({
          x: cx + dx,
          nx,
          dy: bowAt(nx),
          u
        });
      }
    }

    if (!colSlices.length) {
      return { width: W, height: H, rotationDeg, heightIn: metrics.heightIn, layoutMode };
    }

    // Clip cleanly to projected curved label quadrilateral (so bottle shoulder/base stay intact)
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

    // 1. Project texture slice-by-slice across the curved glass wall
    const srcW = labelCanvas.width;
    const srcH = labelCanvas.height;
    for (let i = 0; i < colSlices.length; i += 1) {
      const s = colSlices[i];
      const sx = Math.max(0, Math.min(srcW - 2, s.u * srcW));
      ctx.drawImage(labelCanvas, sx, 0, 1.8, srcH, s.x, labelTop + s.dy, stepPx + 0.6, labelH);
    }

    // 2. Cylindrical studio ambient falloff matching left-key bottle lighting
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

    // 3. Soft matte BOPP left softbox sheen matching upper amber glass highlight
    const specGrad = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0);
    specGrad.addColorStop(0.0, 'rgba(255, 252, 245, 0.02)');
    specGrad.addColorStop(0.16, 'rgba(255, 252, 245, 0.16)');
    specGrad.addColorStop(0.28, 'rgba(255, 252, 245, 0.06)');
    specGrad.addColorStop(0.45, 'rgba(255, 252, 245, 0)');
    if (variant !== 'paper' && state.pressMode === 'hot-foil') {
      specGrad.addColorStop(0.62, 'rgba(232, 204, 134, 0.08)');
    }
    specGrad.addColorStop(1.0, 'rgba(255, 252, 245, 0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = specGrad;
    ctx.fillRect(firstX, labelTop - 20, lastX - firstX, labelH + 40);

    // 4. Physical 0.20" glue overlap seam line at 257.6deg when rotated into view
    if (layoutMode === 'wrap-360') {
      const seamWorldDeg = -102.41; // where trimX=0 overlaps trimX=457
      const seamScreenDeg = wrapDeg180(seamWorldDeg - rotationDeg);
      if (Math.abs(seamScreenDeg) < 84) {
        const seamNx = Math.sin((seamScreenDeg * Math.PI) / 180);
        const seamX = cx + seamNx * radius;
        const seamDy = bowAt(seamNx);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.fillRect(seamX - 1.5, labelTop + seamDy, 1.5, labelH);
        ctx.fillStyle = 'rgba(255, 252, 245, 0.22)';
        ctx.fillRect(seamX, labelTop + seamDy, 1.0, labelH);
      }
    }

    // 5. Crisp die-cut paper thickness highlight along top & bottom edges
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
      heightIn: metrics.heightIn,
      layoutMode
    };
  }

  return {
    HEIGHT_PRESETS,
    PALETTES,
    BOTTLE_CALIBRATION,
    computeMetrics,
    buildSvg,
    renderToCanvas,
    renderBottleMockup
  };
});
