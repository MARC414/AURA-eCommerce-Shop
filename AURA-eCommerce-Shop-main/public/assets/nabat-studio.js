(() => {
  const studio = document.querySelector('[data-nabat-studio]');
  if (!studio) return;

  const toast = studio.querySelector('[data-nabat-toast]');
  const mossStage = studio.querySelector('[data-label-stage="moss"]');
  const paperStage = studio.querySelector('[data-label-stage="paper"]');
  const taglineTargets = [...studio.querySelectorAll('[data-label-tagline-target]')];

  let activeTagline = taglineTargets[0]?.textContent?.trim() || 'Thirteen botanicals, steeped slowly for body, breath, and daily ritual.';

  const announce = msg => {
    if (toast) toast.textContent = msg;
  };

  // 1. Surface selector (Split Compare | Moss Nocturne | Warm Paper)
  const surfaceButtons = [...studio.querySelectorAll('[data-surface-choice]')];
  surfaceButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-surface-choice');
      surfaceButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      if (mossStage) mossStage.hidden = mode === 'paper';
      if (paperStage) paperStage.hidden = mode === 'moss';
      announce(`Showing ${mode === 'split' ? 'both Moss Nocturne and Warm Paper layouts' : mode === 'moss' ? 'Moss Nocturne dark label' : 'Warm Paper white label'}.`);
    });
  });

  // 2. Physical 15 mL calibration scale toggle
  const scaleButtons = [...studio.querySelectorAll('[data-scale-choice]')];
  scaleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const scale = btn.getAttribute('data-scale-choice');
      scaleButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      studio.setAttribute('data-scale', scale);
      announce(scale === 'actual' ? 'Scaled to physical 88 × 38 mm label dimensions (requires 100% browser zoom).' : 'Scaled to studio inspection fit.');
    });
  });

  // 3. Tagline selector (live syncs across both label panels)
  const taglineButtons = [...studio.querySelectorAll('[data-tagline-choice]')];
  taglineButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      activeTagline = btn.getAttribute('data-tagline-text') || activeTagline;
      taglineButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      taglineTargets.forEach(el => {
        el.textContent = activeTagline;
      });
      announce('Updated front label signature tagline across both themes.');
    });
  });

  // 4. Leaflet section filter
  const leafletFilterButtons = [...studio.querySelectorAll('[data-leaflet-filter]')];
  const leafletCards = [...studio.querySelectorAll('[data-leaflet-card]')];
  leafletFilterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-leaflet-filter');
      leafletFilterButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      let shown = 0;
      leafletCards.forEach(card => {
        const group = card.getAttribute('data-group');
        const hasCaution = card.getAttribute('data-has-caution') === 'true';
        const match = filter === 'all'
          || (filter === 'cautions' && hasCaution)
          || group === filter
          || (filter === 'internal' && (group === 'respiratory' || group === 'oral'));
        card.hidden = !match;
        if (match) shown += 1;
      });
      announce(`Showing ${shown} folded leaflet ${shown === 1 ? 'panel' : 'panels'}.`);
    });
  });

  // 5. Print sheet button
  studio.querySelectorAll('[data-print-sheet]').forEach(btn => {
    btn.addEventListener('click', () => {
      window.print();
    });
  });

  // 6. Clipboard copy handlers for hex/CMYK swatches and print prompts
  const copyText = async (text, label) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      announce(`Copied ${label} to clipboard.`);
    } catch {
      announce(`Copy failed automatically; select the text for ${label} manually.`);
    }
  };

  studio.querySelectorAll('[data-copy-text]').forEach(btn => {
    btn.addEventListener('click', () => {
      const value = btn.getAttribute('data-copy-text') || '';
      const label = btn.getAttribute('data-copy-label') || 'specification';
      copyText(value, label);
    });
  });

  studio.querySelectorAll('[data-copy-prompt]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-copy-prompt');
      const pre = targetId ? document.getElementById(targetId) : null;
      if (pre) copyText(pre.textContent || '', btn.getAttribute('data-copy-label') || 'design prompt');
    });
  });

  // 7. Vector SVG Die-Line Exporter (88 x 38 mm trim + 2 mm bleed)
  const escapeXml = s => String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const buildLabelSvg = variant => {
    const isMoss = variant === 'moss';
    const bg = isMoss ? '#2F332B' : '#F4F2EE';
    const ink = isMoss ? '#F4F2EE' : '#2F332B';
    const accent = isMoss ? '#C5AD70' : '#55632A';
    const muted = isMoss ? '#D0D3C4' : '#43463F';
    const divider = isMoss ? '#4F524A' : '#CDCCC7';

    const emblemPathEl = studio.querySelector('#opar-emblem-vector-path');
    const emblemD = emblemPathEl ? emblemPathEl.getAttribute('d') : '';
    const ingredientRows = [...studio.querySelectorAll('[data-ing-row]')].map(el => ({
      label: el.getAttribute('data-ing-label') || '',
      pct: el.getAttribute('data-ing-pct') || ''
    }));

    // Coordinate system in millimeters scaled x10 -> viewBox 0 0 920 420 (20px = 2mm bleed border; inner trim = 20,20 to 900,400 = 880x380)
    const ingSvg = ingredientRows.map((row, idx) => {
      const y = 78 + idx * 21.5;
      return `<text x="42" y="${y}" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="11" fill="${ink}">${escapeXml(row.label)}</text>`
        + `<text x="256" y="${y}" font-family="'Manrope', sans-serif" font-size="11" font-weight="600" text-anchor="end" fill="${muted}">${escapeXml(row.pct)}</text>`
        + `<line x1="42" y1="${y + 5}" x2="256" y2="${y + 5}" stroke="${divider}" stroke-width="0.6" />`;
    }).join('\n    ');

    const safeTagline = activeTagline.length > 74 ? `${activeTagline.slice(0, 71)}...` : activeTagline;

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="92mm" height="42mm" viewBox="0 0 920 420">
  <title>OPAR NABAT 15mL Label — ${isMoss ? 'Moss Nocturne' : 'Warm Paper'} (88x38mm + 2mm Bleed)</title>
  <!-- Full-bleed background -->
  <rect x="0" y="0" width="920" height="420" fill="${bg}" />
  <!-- Trim & panel guides (non-printing cyan/divider hairline reference) -->
  <rect x="20" y="20" width="880" height="380" rx="15" ry="15" fill="none" stroke="${divider}" stroke-width="0.75" stroke-dasharray="4 3" />
  <line x1="280" y1="36" x2="280" y2="384" stroke="${divider}" stroke-width="0.8" />
  <line x1="640" y1="36" x2="640" y2="384" stroke="${divider}" stroke-width="0.8" />

  <!-- Crop Marks (2mm Bleed Frame) -->
  <g stroke="#888888" stroke-width="0.8">
    <line x1="20" y1="0" x2="20" y2="14" /><line x1="0" y1="20" x2="14" y2="20" />
    <line x1="900" y1="0" x2="900" y2="14" /><line x1="906" y1="20" x2="920" y2="20" />
    <line x1="20" y1="406" x2="20" y2="420" /><line x1="0" y1="400" x2="14" y2="400" />
    <line x1="900" y1="406" x2="900" y2="420" /><line x1="906" y1="400" x2="920" y2="400" />
  </g>

  <!-- LEFT WING (26mm): Bilingual 13-Ingredient Formula -->
  <g>
    <text x="42" y="54" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.6" fill="${accent}">BOTANICAL FORMULA · 100%</text>
    ${ingSvg}
    <text x="42" y="376" font-family="'Hind Siliguri', 'Manrope', sans-serif" font-size="11.5" font-weight="700" fill="${ink}">মোট · Total Botanical Extract</text>
    <text x="256" y="376" font-family="'Manrope', sans-serif" font-size="11.5" font-weight="700" text-anchor="end" fill="${accent}">100%</text>
  </g>

  <!-- CENTER HERO FACE (36mm): Emblem, OPAR, NABAT, Arabic, Tagline, 15 mL -->
  <g transform="translate(460, 0)" text-anchor="middle">
    ${emblemD ? `<g transform="translate(-31, 40) scale(0.104)"><g transform="translate(0 596) scale(1 -1)"><path fill="${accent}" fill-rule="evenodd" d="${emblemD}" /></g></g>` : ''}
    <text x="0" y="132" font-family="'Cormorant Garamond', Georgia, serif" font-size="18" letter-spacing="5" fill="${ink}">OPAR</text>
    <text x="0" y="190" font-family="'Cormorant Garamond', Georgia, serif" font-size="44" font-weight="500" letter-spacing="6" fill="${ink}">NABAT</text>
    <text x="0" y="226" font-family="'Amiri', Georgia, serif" font-size="30" fill="${accent}">نبات</text>
    <line x1="-42" y1="246" x2="42" y2="246" stroke="${accent}" stroke-width="1" />
    <text x="0" y="272" font-family="'Manrope', sans-serif" font-size="11" font-weight="700" letter-spacing="2.2" fill="${ink}">HANDMADE BOTANICAL OIL</text>
    <text x="0" y="302" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="13.5" fill="${muted}">${escapeXml(safeTagline)}</text>
    <text x="0" y="366" font-family="'Manrope', sans-serif" font-size="12" font-weight="700" letter-spacing="1.8" fill="${accent}">15 mL  ·  0.50 fl oz</text>
  </g>

  <!-- RIGHT WING (26mm): Care, Leaflet Direction & Batch -->
  <g>
    <text x="664" y="54" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.6" fill="${accent}">SMALL-BATCH INFUSION</text>
    <text x="664" y="88" font-family="'Manrope', sans-serif" font-size="11" fill="${ink}">Cold-blended traditional thirteen-</text>
    <text x="664" y="105" font-family="'Manrope', sans-serif" font-size="11" fill="${ink}">botanical oil sealed in UV amber glass.</text>
    <text x="664" y="142" font-family="'Manrope', sans-serif" font-size="11" fill="${muted}">Consult enclosed bilingual leaflet</text>
    <text x="664" y="159" font-family="'Manrope', sans-serif" font-size="11" fill="${muted}">before use. Patch test before</text>
    <text x="664" y="176" font-family="'Manrope', sans-serif" font-size="11" fill="${muted}">external application.</text>
    <text x="664" y="216" font-family="'Manrope', sans-serif" font-size="10.5" fill="${ink}">Store below 25°C away from</text>
    <text x="664" y="233" font-family="'Manrope', sans-serif" font-size="10.5" fill="${ink}">direct sunlight. Shake gently.</text>
    <line x1="664" y1="278" x2="876" y2="278" stroke="${divider}" stroke-width="0.8" />
    <text x="664" y="304" font-family="'Manrope', sans-serif" font-size="10.5" fill="${muted}">Batch No: ____________</text>
    <text x="664" y="326" font-family="'Manrope', sans-serif" font-size="10.5" fill="${muted}">Mfg / Exp: ____________</text>
    <text x="664" y="366" font-family="'Manrope', sans-serif" font-size="11" font-weight="700" letter-spacing="1.2" fill="${accent}">OPAR · opar.shop</text>
  </g>
</svg>
`;
  };

  studio.querySelectorAll('[data-download-svg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const variant = btn.getAttribute('data-download-svg') || 'moss';
      const svgMarkup = buildLabelSvg(variant);
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `opar-nabat-15ml-label-${variant}-88x38mm.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce(`Downloaded vector die-line SVG (${variant === 'moss' ? 'Moss Nocturne' : 'Warm Paper'}, 88×38mm + 2mm bleed).`);
    });
  });
})();
