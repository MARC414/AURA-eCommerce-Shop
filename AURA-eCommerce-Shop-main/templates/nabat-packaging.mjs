import { readFileSync } from 'node:fs';
import { documentPage, escapeHtml } from './chrome.mjs';
import '../public/assets/nabat-dieline-engine.js';

const dielineEngine = globalThis.NabatDielineEngine;

const packaging = JSON.parse(readFileSync(new URL('../data/nabat-packaging.json', import.meta.url), 'utf8'));
const ivoryMarkSvg = readFileSync(new URL('../public/assets/brand/web/opar-mark-ivory.svg', import.meta.url), 'utf8');
const emblemPathMatch = ivoryMarkSvg.match(/\sd="([^"]+)"/);
const EMBLEM_PATH_D = emblemPathMatch ? emblemPathMatch[1] : '';

function renderBottleFitDiagram() {
  const spec = packaging.product.dielineSpec;
  return `
    <div class="nabat-fit-panel" aria-label="Physical 4 inch bottle and 2 inch label clearance specification">
      <div class="nabat-fit-panel__figure">
        <svg class="nabat-bottle-diagram" viewBox="0 0 260 220" width="260" height="220" role="img" aria-label="4 inch bottle silhouette showing 3 inch cylindrical body and 2.65 inch portrait label">
          <!-- Dropper bulb & cap (top 1.0 in) -->
          <rect x="112" y="10" width="26" height="26" rx="11" fill="#2F332B" />
          <rect x="105" y="34" width="40" height="16" rx="2" fill="#43463F" />
          <!-- Bottle shoulder curve -->
          <path d="M105 50 L92 68 L92 198 Q92 206 100 206 L150 206 Q158 206 158 198 L158 68 L145 50 Z" fill="#6F4A26" opacity="0.22" stroke="#2F332B" stroke-width="1.4" />
          <!-- Straight 3.0 in body region (y=68..198) -->
          <line x1="76" y1="68" x2="90" y2="68" stroke="#55632A" stroke-width="1" />
          <line x1="76" y1="198" x2="90" y2="198" stroke="#55632A" stroke-width="1" />
          <line x1="80" y1="68" x2="80" y2="198" stroke="#55632A" stroke-width="1" />
          <text x="72" y="136" text-anchor="end" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="600" fill="#55632A">3.00" body</text>
          <!-- Total 4.0 in callout -->
          <line x1="166" y1="10" x2="180" y2="10" stroke="#43463F" stroke-width="1" />
          <line x1="166" y1="206" x2="180" y2="206" stroke="#43463F" stroke-width="1" />
          <line x1="175" y1="10" x2="175" y2="206" stroke="#43463F" stroke-width="1" />
          <text x="183" y="112" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="600" fill="#2F332B">4.00" total</text>
          <!-- Active label band seated cleanly inside 3.0 in body -->
          <rect x="94" y="77" width="62" height="112" rx="3" fill="#2F332B" data-bottle-label-rect />
          <text x="125" y="128" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-size="13" letter-spacing="1.5" fill="#F4F2EE">NABAT</text>
          <text x="125" y="143" text-anchor="middle" font-family="'Amiri', Georgia, serif" font-size="12" fill="#C5AD70">نبات</text>
          <text x="125" y="176" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="7.5" fill="#D0D3C4" data-bottle-label-dim>2.00" × 2.65"</text>
        </svg>
      </div>
      <div class="nabat-fit-panel__metrics">
        <span class="nabat-studio__kicker">Bottle Engineering &amp; Glue Tolerance</span>
        <h3>Built Around Your 4" Tall Bottle, 3" Body &amp; 2" Wrap Width</h3>
        <p>A <strong>2.00 in (50.8 mm)</strong> wide portrait label sits naturally on a tall ~4 in bottle. Reserving the rightmost <strong>0.20 in (5.1 mm)</strong> exclusively for glue overlap leaves <strong>1.80 in (45.7 mm)</strong> of crisp live artwork—while a <strong>2.65 in (67.3 mm)</strong> default height keeps ~4.5 mm clearance from the curved shoulder and bottom heel so matte BOPP never peels.</p>
        <dl class="nabat-fit-stats">
          <div><dt>Trim Size</dt><dd class="nabat-num" data-readout-trim>2.00" × 2.65" (50.8 × 67.3 mm)</dd></div>
          <div><dt>Glue Overlap</dt><dd class="nabat-num">${spec.glueOverlapIn.toFixed(2)}" (${spec.glueOverlapMm} mm) seam</dd></div>
          <div><dt>Body Clearance</dt><dd class="nabat-num" data-readout-clearance>4.5 mm top &amp; bottom</dd></div>
          <div><dt>Raster Output</dt><dd class="nabat-num" data-readout-px>1294 × 1684 px (600 DPI)</dd></div>
        </dl>
      </div>
    </div>`;
}

function renderDielineCard(variant) {
  const isMoss = variant === 'moss';
  const title = isMoss
    ? 'Flagship Edition 01 · Moss Green + Warm White + Antique Gold'
    : 'Alternate Edition 02 · Warm Paper + Moss Ink + Olive';
  const defaultSvg = dielineEngine.buildSvg({
    variant,
    layoutMode: 'wrap-360',
    heightIn: 2.65,
    pressMode: 'digital-bopp',
    includeBleed: true,
    showTrimGuide: true,
    showSafeGuide: true,
    showGlueGuide: true,
    tagline: packaging.taglines[0].text,
    runFields: packaging.product.runDefaults,
    emblemD: EMBLEM_PATH_D,
    ingredients: packaging.ingredients,
    forExport: false
  });

  return `
    <section class="nabat-dieline-stage" data-label-stage="${escapeHtml(variant)}"${isMoss ? '' : ' hidden'}>
      <div class="nabat-dieline-stage__bar">
        <div>
          <h3 class="nabat-dieline-stage__title">${escapeHtml(title)}</h3>
          <span class="nabat-dieline-stage__dims" data-stage-dims>2.00" × 2.65" (50.8 × 67.3 mm trim) · +2 mm bleed · 0.20" glue seam · 600 DPI PNG/JPEG</span>
        </div>
        <div class="nabat-export-actions">
          <button type="button" class="nabat-action-btn nabat-action-btn--primary" data-download-png="${escapeHtml(variant)}">Download PNG (600 DPI)</button>
          <button type="button" class="nabat-action-btn" data-download-jpg="${escapeHtml(variant)}">Download JPEG (600 DPI)</button>
          <button type="button" class="nabat-action-btn" data-download-svg="${escapeHtml(variant)}">Download Vector SVG</button>
        </div>
      </div>

      <div class="nabat-ruler" aria-hidden="true">
        <div class="nabat-ruler__bar">
          <span>0</span><span>10</span><span>20</span><span>30</span><span>40</span><span>50 mm (≈ 2.00")</span>
        </div>
        <span class="nabat-ruler__note">Calibration strip · Switch to 1:1 True Size at 100% browser zoom to measure with a ruler</span>
      </div>

      <div class="nabat-bleed-frame">
        <div class="nabat-svg-host" data-dieline-svg-host="${escapeHtml(variant)}">${defaultSvg}</div>
      </div>
    </section>`;
}

export function renderNabatPackagingPage() {
  const swatchCardsHtml = packaging.palette.map(swatch => `
    <article class="nabat-swatch-card">
      <div class="nabat-swatch-card__chip" style="background:${escapeHtml(swatch.hex)}"></div>
      <div class="nabat-swatch-card__body">
        <h3>${escapeHtml(swatch.role)}</h3>
        <p class="nabat-swatch-card__usage">${escapeHtml(swatch.usage)}</p>
        <ul class="nabat-swatch-codes">
          <li><strong>HEX:</strong> ${escapeHtml(swatch.hex)}</li>
          <li><strong>RGB:</strong> ${escapeHtml(swatch.rgb)}</li>
          <li><strong>CMYK:</strong> ${escapeHtml(swatch.cmyk)}</li>
          <li><strong>Pantone:</strong> ${escapeHtml(swatch.pantone)}</li>
        </ul>
        <button type="button" class="nabat-action-btn" data-copy-text="${escapeHtml(swatch.hex)}" data-copy-label="${escapeHtml(`${swatch.role} (${swatch.hex})`)}">Copy ${escapeHtml(swatch.hex)}</button>
      </div>
    </article>`).join('');

  const typeRowsHtml = packaging.typography.map(row => `
    <tr>
      <th scope="row">${escapeHtml(row.role)}</th>
      <td>${escapeHtml(row.font)}</td>
      <td>${escapeHtml(row.weight)}</td>
      <td class="nabat-num">${escapeHtml(row.labelSizePt)}</td>
      <td class="nabat-num">${escapeHtml(row.leafletSizePt)}</td>
    </tr>`).join('');

  const taglineButtonsHtml = packaging.taglines.map((item, idx) => `
    <button type="button" class="nabat-tagline-option" data-tagline-choice="${escapeHtml(item.id)}" data-tagline-text="${escapeHtml(item.text)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">
      <span>${escapeHtml(item.label)}</span>
      <strong>"${escapeHtml(item.text)}"</strong>
    </button>`).join('');

  const leafletCardsHtml = packaging.leafletSections.map(sec => {
    const tableHtml = sec.table ? `
      <table class="nabat-dosage-table" aria-label="${escapeHtml(sec.titleEn)} age schedule">
        <thead>
          <tr>${sec.table.headersBn.map(h => `<th scope="col" lang="bn">${escapeHtml(h)}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${sec.table.rowsBn.map(r => `<tr>${r.map(cell => `<td lang="bn">${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>` : '';

    return `
      <article class="nabat-leaflet-card" data-leaflet-card data-group="${escapeHtml(sec.group)}" data-has-caution="${sec.cautionBn ? 'true' : 'false'}">
        <span class="nabat-leaflet-card__index">${escapeHtml(sec.index)} · ${escapeHtml(sec.titleEn)}</span>
        <h4 lang="bn">${escapeHtml(sec.titleBn)}</h4>
        <p lang="bn">${escapeHtml(sec.scopeBn)}</p>
        <div class="nabat-leaflet-card__protocol">
          <strong lang="bn">${escapeHtml(sec.protocolLabelBn)}</strong>
          <p lang="bn">${escapeHtml(sec.protocolBn)}</p>
          ${sec.extraNoteBn ? `<p lang="bn">${escapeHtml(sec.extraNoteBn)}</p>` : ''}
          ${tableHtml}
        </div>
        ${sec.cautionBn ? `<div class="nabat-leaflet-card__caution" lang="bn" role="note">${escapeHtml(sec.cautionBn)}</div>` : ''}
      </article>`;
  }).join('');

  const ingredientTableRows = packaging.ingredients.map(item => `
    <tr>
      <td class="nabat-num">${String(item.order).padStart(2, '0')}</td>
      <td lang="bn">${escapeHtml(item.bn)}</td>
      <td>${escapeHtml(item.en)}</td>
      <td class="nabat-num">${escapeHtml(item.pct)} (<span lang="bn">${escapeHtml(item.pctBn)}</span>)</td>
    </tr>`).join('');

  const promptCardsHtml = packaging.prompts.map(prompt => `
    <article class="nabat-prompt-card">
      <div>
        <h3>${escapeHtml(prompt.title)}</h3>
        <pre id="prompt-${escapeHtml(prompt.id)}">${escapeHtml(prompt.text)}</pre>
      </div>
      <button type="button" class="nabat-action-btn" data-copy-prompt="prompt-${escapeHtml(prompt.id)}" data-copy-label="${escapeHtml(prompt.title)}">Copy Prompt</button>
    </article>`).join('');

  const studioPayload = JSON.stringify({
    emblemD: EMBLEM_PATH_D,
    ingredients: packaging.ingredients,
    runDefaults: packaging.product.runDefaults,
    defaultTagline: packaging.taglines[0].text
  }).replace(/</g, '\\u003c');

  const content = `
    <div class="nabat-studio" data-nabat-studio data-scale="fit">
      <script type="application/json" id="nabat-studio-payload">${studioPayload}</script>
      <header class="nabat-studio__hero">
        <div>
          <span class="nabat-studio__kicker">OPAR Packaging Studio · Bangladesh D2C &amp; Local Retail Run · Matte BOPP</span>
          <h1>NABAT <span class="nabat-arabic-inline" lang="ar" dir="rtl">${escapeHtml(packaging.product.arabicName)}</span> — 2" Portrait Label &amp; Print Export Studio</h1>
          <p class="nabat-studio__lede">True 1:1 portrait label dieline engineered for your <strong>4" tall bottle (~3" body, 2" wrap width including 0.20" glue overlap)</strong>. Built around your flagship <strong>Moss Green (#2F332B) + Warm White (#F4F2EE) + Antique Gold (#C5AD70)</strong> palette with instant <strong>600 DPI PNG</strong>, <strong>600 DPI JPEG</strong>, and <strong>Vector SVG</strong> export.</p>
        </div>
        <dl class="nabat-studio__specs">
          <div><dt>Bottle Dimensions</dt><dd>4.00" Total · ~3.00" Straight Body</dd></div>
          <div><dt>Portrait Label Trim</dt><dd>2.00" × 2.65" (Incl. 0.20" Glue Seam)</dd></div>
          <div><dt>Print Stock</dt><dd>Oil-Proof Matte BOPP Digital Print</dd></div>
          <div><dt>Export Formats</dt><dd>600 DPI PNG · 600 DPI JPEG · Vector SVG</dd></div>
        </dl>
      </header>

      <div class="nabat-toolbar" role="region" aria-label="Studio display and export controls">
        <div class="nabat-toolbar__group">
          <span class="nabat-toolbar__label">Edition</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-surface-choice="moss" aria-pressed="true">Moss Green Flagship</button>
            <button type="button" class="nabat-seg-btn" data-surface-choice="paper" aria-pressed="false">Warm Paper</button>
            <button type="button" class="nabat-seg-btn" data-surface-choice="split" aria-pressed="false">Compare Both</button>
          </div>
          <span class="nabat-toolbar__label">Layout</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-layout-choice="wrap-360" aria-pressed="true">360° Wrap + Glue</button>
            <button type="button" class="nabat-seg-btn" data-layout-choice="front-stack" aria-pressed="false">Front-Stack Portrait</button>
          </div>
          <span class="nabat-toolbar__label">Height</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-height-choice="2.5" aria-pressed="false">2.50"</button>
            <button type="button" class="nabat-seg-btn" data-height-choice="2.65" aria-pressed="true">2.65" Rec.</button>
            <button type="button" class="nabat-seg-btn" data-height-choice="2.75" aria-pressed="false">2.75"</button>
            <button type="button" class="nabat-seg-btn" data-height-choice="3.0" aria-pressed="false">3.00"</button>
          </div>
          <span class="nabat-toolbar__label">Scale</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-scale-choice="fit" aria-pressed="true">Studio Zoom</button>
            <button type="button" class="nabat-seg-btn" data-scale-choice="actual" aria-pressed="false">1:1 True 2.00"</button>
          </div>
        </div>
        <div class="nabat-toolbar__group">
          <button type="button" class="nabat-action-btn nabat-action-btn--primary" data-print-sheet>Print Label + Leaflet</button>
        </div>
      </div>

      <p class="nabat-status-toast" data-nabat-toast role="status" aria-live="polite">Flagship 2.00" × 2.65" Moss Green dieline ready · Export 600 DPI PNG, JPEG, or Vector SVG below.</p>

      <section class="nabat-section" aria-labelledby="nabat-dielines-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">01 · True 1:1 Vector &amp; 600 DPI Print Studio</span>
            <h2 id="nabat-dielines-heading">2.00" Portrait Bottle Label — Live Dieline &amp; PNG/JPEG Exporter</h2>
            <p>Every change to height, tagline, batch/MRP fields, or layout updates both the live vector SVG and the 600 DPI PNG/JPEG raster output identically.</p>
          </div>
        </div>

        ${renderBottleFitDiagram()}

        <div class="nabat-press-controls">
          <div class="nabat-press-checks" role="group" aria-label="Press guides and export options">
            <label><input type="checkbox" data-guide-toggle="trim" checked> Trim &amp; 2mm Bleed</label>
            <label><input type="checkbox" data-guide-toggle="safe" checked> 2mm Safe Zone</label>
            <label><input type="checkbox" data-guide-toggle="glue" checked> 0.20" Glue Overlap</label>
            <label><input type="checkbox" data-export-bleed checked> Include Bleed &amp; Crop Marks in Download</label>
          </div>
          <div class="nabat-press-modes">
            <div class="nabat-segmented" role="group" aria-label="Press finish preview">
              <button type="button" class="nabat-seg-btn" data-press-choice="digital-bopp" aria-pressed="true">Digital BOPP Ink</button>
              <button type="button" class="nabat-seg-btn" data-press-choice="hot-foil" aria-pressed="false">Hot-Foil Spec</button>
            </div>
            <div class="nabat-segmented" role="group" aria-label="Raster export DPI">
              <button type="button" class="nabat-seg-btn" data-dpi-choice="600" aria-pressed="true">600 DPI (Crisp)</button>
              <button type="button" class="nabat-seg-btn" data-dpi-choice="300" aria-pressed="false">300 DPI</button>
            </div>
          </div>
        </div>

        <div class="nabat-run-fields" role="group" aria-label="Bangladesh D2C and retail label details">
          <label>
            <span>Batch Code</span>
            <input type="text" maxlength="28" value="${escapeHtml(packaging.product.runDefaults.batchNo)}" data-run-field="batchNo">
          </label>
          <label>
            <span>Mfg &amp; Exp Date</span>
            <input type="text" maxlength="32" value="${escapeHtml(packaging.product.runDefaults.mfgExp)}" data-run-field="mfgExp">
          </label>
          <label>
            <span>Retail MRP (BDT ৳)</span>
            <input type="text" maxlength="24" value="${escapeHtml(packaging.product.runDefaults.mrpBdt)}" data-run-field="mrpBdt">
          </label>
          <label>
            <span>Origin &amp; Storefront</span>
            <input type="text" maxlength="32" value="${escapeHtml(packaging.product.runDefaults.originLine)}" data-run-field="originLine">
          </label>
        </div>

        <div class="nabat-tagline-bar" role="group" aria-label="Select defining bottle tagline">
          ${taglineButtonsHtml}
        </div>

        <div class="nabat-dielines">
          ${renderDielineCard('moss')}
          ${renderDielineCard('paper')}
        </div>
      </section>

      <section class="nabat-section" aria-labelledby="nabat-mockups-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">02 · Live 360° Bottle Mockup</span>
            <h2 id="nabat-mockups-heading">15 mL Amber Glass Dropper Bottle — Dual Colorway Study</h2>
            <p>Your exact <strong>2.00" portrait NABAT label</strong> wrapped live onto studio bottle photography. Rotate or drag horizontally on either bottle to inspect the Front hero (0°), Side divider (90°), 13-herb Back formula (180°), and 0.20" Glue Overlap seam (245°).</p>
          </div>
        </div>

        <div class="nabat-turntable-bar" role="region" aria-label="360-degree bottle inspection turntable">
          <div class="nabat-turntable-bar__presets">
            <span class="nabat-toolbar__label">Bottle Angle</span>
            <div class="nabat-segmented">
              <button type="button" class="nabat-seg-btn" data-rotate-preset="0" aria-pressed="true">Front (0°)</button>
              <button type="button" class="nabat-seg-btn" data-rotate-preset="90" aria-pressed="false">Side (90°)</button>
              <button type="button" class="nabat-seg-btn" data-rotate-preset="180" aria-pressed="false">Back Formula (180°)</button>
              <button type="button" class="nabat-seg-btn" data-rotate-preset="245" aria-pressed="false">Glue Seam (245°)</button>
            </div>
          </div>
          <label class="nabat-turntable-bar__slider">
            <span>Spin 0°–360°</span>
            <input type="range" min="0" max="360" step="1" value="0" data-rotate-slider aria-label="Rotate both 15 mL bottle mockups 0 to 360 degrees">
            <strong class="nabat-num" data-rotate-readout>0° · Front Hero</strong>
          </label>
        </div>

        <div class="nabat-mockup-grid">
          <figure class="nabat-mockup-card">
            <div class="nabat-mockup-card__media" data-mockup-drag="moss" title="Drag left or right to rotate both 15 mL bottles">
              <img class="nabat-mockup-card__base" data-bottle-base="moss" src="/assets/brand/nabat/nabat-blank-bottle-moss.jpg" alt="OPAR NABAT 15ml amber glass serum dropper bottle with live Moss Green Flagship label on dark stone" width="896" height="1200" loading="eager" referrerpolicy="no-referrer">
              <canvas class="nabat-mockup-card__canvas" data-bottle-mockup="moss" width="750" height="1000" aria-label="Live interactive 360-degree Moss Green Flagship 15 mL bottle mockup"></canvas>
            </div>
            <figcaption>
              <span class="nabat-mockup-card__meta">Sample A · Flagship Look · Moss Green + Antique Gold</span>
              <strong>Deep Moss Green (#2F332B) + Warm White (#F4F2EE) + Gold (#C5AD70)</strong>
              <p>Live-mapped from Section 01: oil-proof matte BOPP flooded with #2F332B, crisp Warm White 13-herb formula on the back, and Antique Gold accents.</p>
              <div class="nabat-mockup-card__actions">
                <span class="nabat-mockup-card__spec" data-mockup-spec>2.00" × 2.65" · 360° Wrap</span>
                <button type="button" class="nabat-action-btn" data-download-mockup="moss">Save Mockup PNG</button>
              </div>
            </figcaption>
          </figure>
          <figure class="nabat-mockup-card">
            <div class="nabat-mockup-card__media" data-mockup-drag="paper" title="Drag left or right to rotate both 15 mL bottles">
              <img class="nabat-mockup-card__base" data-bottle-base="paper" src="/assets/brand/nabat/nabat-blank-bottle-paper.jpg" alt="OPAR NABAT 15ml amber glass serum dropper bottle with live Warm Paper label on limestone plinth beside folded leaflet" width="896" height="1200" loading="eager" referrerpolicy="no-referrer">
              <canvas class="nabat-mockup-card__canvas" data-bottle-mockup="paper" width="750" height="1000" aria-label="Live interactive 360-degree Warm Paper 15 mL bottle mockup"></canvas>
            </div>
            <figcaption>
              <span class="nabat-mockup-card__meta">Sample B · Companion Look · Warm Paper</span>
              <strong>Warm Cotton Paper (#F4F2EE) + Moss Ink (#2F332B)</strong>
              <p>Matches the enclosed folded Bengali leaflet stock directly and gives maximum legibility for compact 2-inch wrap labels.</p>
              <div class="nabat-mockup-card__actions">
                <span class="nabat-mockup-card__spec" data-mockup-spec>2.00" × 2.65" · 360° Wrap</span>
                <button type="button" class="nabat-action-btn" data-download-mockup="paper">Save Mockup PNG</button>
              </div>
            </figcaption>
          </figure>
        </div>
      </section>

      <section class="nabat-section" aria-labelledby="nabat-palette-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">03 · Color &amp; Ink Standards</span>
            <h2 id="nabat-palette-heading">Exact OPAR Brand Swatches (HEX, RGB, CMYK &amp; Pantone)</h2>
            <p>Never mix bright greens or pure #FFFFFF/#000000 whites. Use these exact calibrated values across bottle printing, box inserts, and storefront photography.</p>
          </div>
        </div>
        <div class="nabat-swatch-grid">${swatchCardsHtml}</div>
      </section>

      <section class="nabat-section" aria-labelledby="nabat-type-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">04 · Typographic Scale</span>
            <h2 id="nabat-type-heading">Trilingual Font Architecture (English · Arabic · Bengali)</h2>
            <p>Optical print sizing tuned for a 2.00 in portrait wrap label on a 4 in glass bottle and an A5 folded insert leaflet.</p>
          </div>
        </div>
        <div class="nabat-table-wrap">
          <table class="nabat-table">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Font Family</th>
                <th scope="col">Weights</th>
                <th scope="col">2" Portrait Bottle Scale</th>
                <th scope="col">Folded Leaflet Scale</th>
              </tr>
            </thead>
            <tbody>${typeRowsHtml}</tbody>
          </table>
        </div>
      </section>

      <section class="nabat-section" aria-labelledby="nabat-leaflet-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">05 · Enclosed Printed Insert</span>
            <h2 id="nabat-leaflet-heading">Organized Bilingual Folded Leaflet (Drafted Usage &amp; Safety Matrix)</h2>
            <p>All six traditional usage categories, age-based drop dosages, post-dose water/tea timing rules, and ingredient percentages organized into clean editorial panels—keeping your exact drafted cautions clearly separated so reviewers can verify medical &amp; legal readiness prior to final print.</p>
          </div>
          <div class="nabat-segmented" role="group" aria-label="Filter leaflet sections">
            <button type="button" class="nabat-seg-btn" data-leaflet-filter="all" aria-pressed="true">All (6)</button>
            <button type="button" class="nabat-seg-btn" data-leaflet-filter="internal" aria-pressed="false">Respiratory &amp; Oral</button>
            <button type="button" class="nabat-seg-btn" data-leaflet-filter="topical" aria-pressed="false">Pain &amp; Scalp</button>
            <button type="button" class="nabat-seg-btn" data-leaflet-filter="cautions" aria-pressed="false">Verification Cautions</button>
          </div>
        </div>

        <div class="nabat-leaflet">
          <div class="nabat-leaflet__cover">
            <div>
              <span class="nabat-studio__kicker">OPAR · Enclosed Apothecary Notes</span>
              <h3>NABAT <span class="nabat-arabic-inline" lang="ar" dir="rtl">${escapeHtml(packaging.product.arabicName)}</span> — প্রাকৃতিক ভেষজ তেলের মিশ্রণ</h3>
              <p class="nabat-leaflet__subtitle-bn">Rooted in Nature, Inspired by Tradition · 15 mL Small-Batch Botanical Oil</p>
            </div>
            <div>
              <span class="nabat-studio__kicker">Front Cover Spec</span>
              <p class="nabat-swatch-card__usage">Print on 110 gsm Warm Cotton (#F4F2EE) stock · Matte uncoated touch</p>
            </div>
          </div>

          <div class="nabat-leaflet-grid">${leafletCardsHtml}</div>

          <div class="nabat-section">
            <h3 class="nabat-dieline-stage__title" lang="bn">প্রাকৃতিক ভেষজ উপাদানসমূহ · Complete Botanical Formula (১০০% / 100%)</h3>
            <div class="nabat-table-wrap">
              <table class="nabat-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col" lang="bn">উপাদান (Bengali)</th>
                    <th scope="col">English Botanical Name</th>
                    <th scope="col">Ratio (%)</th>
                  </tr>
                </thead>
                <tbody>
                  ${ingredientTableRows}
                  <tr>
                    <th scope="row" colspan="3" lang="bn">মোট · Total Botanical Composition</th>
                    <td class="nabat-num">100% (<span lang="bn">১০০%</span>)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section class="nabat-section nabat-prompts-section" aria-labelledby="nabat-prompts-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">06 · Designer &amp; Print Briefs</span>
            <h2 id="nabat-prompts-heading">Copy-Ready Prompts &amp; Print House Instructions</h2>
            <p>Paste directly into Illustrator/CorelDRAW specs or studio photography workflows.</p>
          </div>
        </div>
        <div class="nabat-prompts-grid">${promptCardsHtml}</div>
      </section>
    </div>`;

  return documentPage({
    title: 'OPAR NABAT (نبات) — 2" Portrait Bottle Label & 600 DPI Print Studio',
    description: 'Internal OPAR packaging studio for NABAT 15 mL botanical oil (4" bottle, 3" body, 2" wrap width with glue seam): true 1:1 SVG dieline, 600 DPI PNG and JPEG exports, and organized Bengali leaflet.',
    canonical: '/brand-preview/nabat-packaging/',
    theme: 'theme-paper',
    robots: 'noindex, nofollow',
    previewLabel: 'Design Studio Draft — OPAR NABAT (2.00" × 2.65" Portrait Label & 600 DPI Export).',
    stylesheets: ['/assets/brand-preview.css', '/assets/nabat-studio.css'],
    scripts: ['/assets/nabat-dieline-engine.js', '/assets/nabat-studio.js'],
    bodyClass: 'brand-preview-document nabat-studio-document',
    seo: {
      type: 'page',
      context: 'OPAR packaging design specimen and print proofing sheet.'
    },
    content
  });
}
