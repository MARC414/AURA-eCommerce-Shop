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
    <div class="nabat-fit-panel" aria-label="Physical 3 inch tall by 6.25 inch wide 3-panel bottle label clearance specification">
      <div class="nabat-fit-panel__figure">
        <svg class="nabat-bottle-diagram" viewBox="0 0 260 220" width="260" height="220" role="img" aria-label="15 mL bottle silhouette showing 3.00 inch tall cylindrical body wrapped by a 6.25 inch 3-panel Warm Ivory label">
          <!-- Dropper bulb & cap (top 1.0 in) -->
          <rect x="112" y="10" width="26" height="26" rx="11" fill="#2F332B" />
          <rect x="105" y="34" width="40" height="16" rx="2" fill="#43463F" />
          <!-- Bottle shoulder curve -->
          <path d="M105 50 L88 68 L88 198 Q88 206 96 206 L154 206 Q162 206 162 198 L162 68 L145 50 Z" fill="#6F4A26" opacity="0.22" stroke="#2F332B" stroke-width="1.4" />
          <!-- Straight 3.0 in body region (y=68..198) -->
          <line x1="72" y1="68" x2="86" y2="68" stroke="#55632A" stroke-width="1" />
          <line x1="72" y1="198" x2="86" y2="198" stroke="#55632A" stroke-width="1" />
          <line x1="76" y1="68" x2="76" y2="198" stroke="#55632A" stroke-width="1" />
          <text x="68" y="136" text-anchor="end" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="600" fill="#55632A">3.00" body</text>
          <!-- Total 4.0 in callout -->
          <line x1="168" y1="10" x2="182" y2="10" stroke="#43463F" stroke-width="1" />
          <line x1="168" y1="206" x2="182" y2="206" stroke="#43463F" stroke-width="1" />
          <line x1="177" y1="10" x2="177" y2="206" stroke="#43463F" stroke-width="1" />
          <text x="185" y="112" font-family="'Manrope', sans-serif" font-size="9.5" font-weight="600" fill="#2F332B">4.00" total</text>
          <!-- Warm Ivory Flagship wrap band seated along 3.00 in body -->
          <rect x="90" y="69" width="70" height="128" rx="2.5" fill="#F4F2EE" stroke="#2F332B" stroke-width="1.1" data-bottle-label-rect />
          <text x="125" y="96" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-size="9" letter-spacing="1.2" fill="#2F332B">OPAAR</text>
          <text x="125" y="124" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-size="14" letter-spacing="1.5" fill="#2F332B">NABAT</text>
          <text x="125" y="139" text-anchor="middle" font-family="'Amiri', Georgia, serif" font-size="11.5" fill="#9E8242">نبات</text>
          <rect x="97" y="148" width="56" height="9" fill="#55632A" />
          <text x="125" y="182" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="7" font-weight="700" fill="#43463F" data-bottle-label-dim>6.25" × 3.00"</text>
        </svg>
      </div>
      <div class="nabat-fit-panel__metrics">
        <span class="nabat-studio__kicker">3-Panel Full-Wrap &amp; Glue Seam Architecture</span>
        <h3>3.00" Tall × 6.25" Wide Wrap (Three 2.00" Panels + 0.25" Glue Area)</h3>
        <p>Engineered to wrap your 15 mL bottle cleanly without crowded type: the <strong>6.00 in (152.4 mm)</strong> live spread divides evenly into three <strong>2.00 in (50.8 mm)</strong> sections—<em>Left Dual-Language Botanical Formula + Chittagong Unani Research Center</em>, <em>Center OPAAR &amp; NABAT Hero</em>, and <em>Right Care, Dates, MRP &amp; Scannable QR Code</em>—plus the dedicated rightmost <strong>0.25 in (6.4 mm)</strong> glue overlap margin.</p>
        <dl class="nabat-fit-stats">
          <div><dt>Trim Size</dt><dd class="nabat-num" data-readout-trim>6.25" × 3.00" (158.8 × 76.2 mm)</dd></div>
          <div><dt>3 Live Panels</dt><dd class="nabat-num" data-readout-panel>3 × ${spec.panelWidthIn.toFixed(2)}" (${spec.panelWidthMm} mm)</dd></div>
          <div><dt>Glue Overlap</dt><dd class="nabat-num" data-readout-glue>${spec.glueOverlapIn.toFixed(2)}" (${spec.glueOverlapMm} mm) seam</dd></div>
          <div><dt>Raster Output</dt><dd class="nabat-num" data-readout-px>3846 × 1894 px (600 DPI)</dd></div>
        </dl>
      </div>
    </div>`;
}

function renderDielineCard(variant) {
  const isPaper = variant === 'paper';
  const title = isPaper
    ? 'Flagship Edition 01 · Warm Ivory Cotton + Deep Moss + Herbarium Olive + Antique Gold'
    : 'Companion Edition 02 · Moss Nocturne + Pure White + Antique Gold';
  const defaultSvg = dielineEngine.buildSvg({
    variant,
    widthIn: 6.25,
    heightIn: 3.0,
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
    <section class="nabat-dieline-stage" data-label-stage="${escapeHtml(variant)}"${isPaper ? '' : ' hidden'}>
      <div class="nabat-dieline-stage__bar">
        <div>
          <h3 class="nabat-dieline-stage__title">${escapeHtml(title)}</h3>
          <span class="nabat-dieline-stage__dims" data-stage-dims>6.25" × 3.00" (158.8 × 76.2 mm) · 3 × 2.00" panels + 0.25" glue seam · +2 mm bleed · 600 DPI PNG/JPEG</span>
        </div>
        <div class="nabat-export-actions">
          <button type="button" class="nabat-action-btn nabat-action-btn--primary" data-download-png="${escapeHtml(variant)}">Download PNG (600 DPI)</button>
          <button type="button" class="nabat-action-btn" data-download-jpg="${escapeHtml(variant)}">Download JPEG (600 DPI)</button>
          <button type="button" class="nabat-action-btn" data-download-svg="${escapeHtml(variant)}">Download Vector SVG</button>
        </div>
      </div>

      <div class="nabat-ruler" aria-hidden="true">
        <div class="nabat-ruler__bar">
          <span>0</span><span>30</span><span>60</span><span>90</span><span>120</span><span>150 mm (≈ 6.00" live + 0.25" glue)</span>
        </div>
        <span class="nabat-ruler__note">Calibration strip · Switch to 1:1 True Size at 100% browser zoom to inspect physical width</span>
      </div>

      <div class="nabat-bleed-frame">
        <div class="nabat-svg-host" data-dieline-svg-host="${escapeHtml(variant)}">${defaultSvg}</div>
      </div>
    </section>`;
}

function renderStandaloneQrPanel() {
  const defaultQrUrl = packaging.product.runDefaults.qrUrl || 'https://opaar.shop/shop/nabat/';
  const defaultQrSvg = dielineEngine.buildStandaloneQrSvg(defaultQrUrl, { includeCaption: true });
  return `
    <div class="nabat-qr-panel" role="region" aria-label="Standalone print-ready QR code exporter">
      <div class="nabat-qr-panel__preview" data-qr-preview-host>${defaultQrSvg}</div>
      <div class="nabat-qr-panel__body">
        <span class="nabat-studio__kicker">Separate Print-Ready QR Asset · ISO/IEC 18004 Vector</span>
        <h3>Standalone NABAT QR Code (Vector SVG &amp; Print PNG)</h3>
        <p>Encodes <strong>${escapeHtml(defaultQrUrl)}</strong> directly with 15% error correction and a full 4-module quiet zone so any smartphone camera opens the live NABAT folio on <strong>opaar.shop</strong>. Matches the exact QR embedded on Panel 3 of your bottle label and can be exported separately for outer boxes, inserts, or swing tags.</p>
        <div class="nabat-qr-panel__controls">
          <label class="nabat-qr-panel__check"><input type="checkbox" data-qr-caption-toggle checked> Include <em>OPAAR · NABAT 15 mL</em> footer caption</label>
          <div class="nabat-export-actions">
            <button type="button" class="nabat-action-btn nabat-action-btn--primary" data-download-qr-svg>Download QR (Vector SVG)</button>
            <button type="button" class="nabat-action-btn" data-download-qr-png>Download QR (1200 px PNG)</button>
          </div>
        </div>
      </div>
    </div>`;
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
          <span class="nabat-studio__kicker">OPAAR Packaging Studio · opaar.shop · Warm Ivory Flagship</span>
          <h1>NABAT <span class="nabat-arabic-inline" lang="ar" dir="rtl">${escapeHtml(packaging.product.arabicName)}</span> — 3" × 6.25" 3-Panel Botanical Label Studio</h1>
          <p class="nabat-studio__lede">Full-wrap <strong>Warm Ivory (#F4F2EE)</strong> apothecary dieline framed with soft faded olive-gold corner herbs, exclusively bearing the <strong>OPAAR Antique Gold (#C5AD70) Seed &amp; Orbit emblem</strong>. Structured across <strong>three 2.00" panels + a 0.25" glue seam</strong> with dual-language 13-botanical formula, <strong>Chittagong Unani Research Center</strong> association, Mfg/Exp/MRP, and a scannable QR code to <strong>opaar.shop/shop/nabat/</strong>.</p>
        </div>
        <dl class="nabat-studio__specs">
          <div><dt>Trim Geometry</dt><dd>6.25" × 3.00" (158.8 × 76.2 mm)</dd></div>
          <div><dt>Panel Architecture</dt><dd>3 × 2.00" Panels + 0.25" Glue Seam</dd></div>
          <div><dt>Flagship Palette</dt><dd>Warm Ivory · Deep Moss · Olive · Gold</dd></div>
          <div><dt>Export Formats</dt><dd>600 DPI PNG · 600 DPI JPEG · Vector SVG</dd></div>
        </dl>
      </header>

      <div class="nabat-toolbar" role="region" aria-label="Studio display and export controls">
        <div class="nabat-toolbar__group">
          <span class="nabat-toolbar__label">Edition</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-surface-choice="paper" aria-pressed="true">Warm Ivory Flagship</button>
            <button type="button" class="nabat-seg-btn" data-surface-choice="moss" aria-pressed="false">Moss Nocturne</button>
            <button type="button" class="nabat-seg-btn" data-surface-choice="split" aria-pressed="false">Compare Both</button>
          </div>
          <span class="nabat-toolbar__label">Width</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-width-choice="6.0" aria-pressed="false">6.00"</button>
            <button type="button" class="nabat-seg-btn" data-width-choice="6.25" aria-pressed="true">6.25" Rec.</button>
            <button type="button" class="nabat-seg-btn" data-width-choice="6.5" aria-pressed="false">6.50"</button>
          </div>
          <span class="nabat-toolbar__label">Height</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-height-choice="2.75" aria-pressed="false">2.75"</button>
            <button type="button" class="nabat-seg-btn" data-height-choice="3.0" aria-pressed="true">3.00" Rec.</button>
          </div>
          <span class="nabat-toolbar__label">Scale</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-scale-choice="fit" aria-pressed="true">Studio Fit</button>
            <button type="button" class="nabat-seg-btn" data-scale-choice="actual" aria-pressed="false">1:1 Physical Size</button>
          </div>
        </div>
        <div class="nabat-toolbar__group">
          <button type="button" class="nabat-action-btn nabat-action-btn--primary" data-print-sheet>Print Label + Leaflet</button>
        </div>
      </div>

      <p class="nabat-status-toast" data-nabat-toast role="status" aria-live="polite">Flagship 6.25" × 3.00" Warm Ivory 3-panel dieline ready · Export 600 DPI PNG, JPEG, or Vector SVG below.</p>

      <section class="nabat-section" aria-labelledby="nabat-dielines-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">01 · True 1:1 Vector &amp; 600 DPI Print Studio</span>
            <h2 id="nabat-dielines-heading">3-Panel Full-Wrap Bottle Label — Live Dieline &amp; Print Exporter</h2>
            <p>Adjust dimensions, batch/Mfg/Exp dates, MRP, research credit, glance highlight, or QR destination URL below; the Panel 3 label QR, vector SVG, 600 DPI PNG/JPEG, and standalone QR files all update identically.</p>
          </div>
        </div>

        ${renderBottleFitDiagram()}

        <div class="nabat-press-controls">
          <div class="nabat-press-checks" role="group" aria-label="Press guides and export options">
            <label><input type="checkbox" data-guide-toggle="trim" checked> Trim &amp; 2mm Bleed</label>
            <label><input type="checkbox" data-guide-toggle="safe" checked> 2mm Safe Zone</label>
            <label><input type="checkbox" data-guide-toggle="glue" checked> 0.25" Glue Seam</label>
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

        <div class="nabat-run-fields" role="group" aria-label="Handmade batch, Unani research credit, dates, MRP, and barcode details">
          <label>
            <span>Batch Code</span>
            <input type="text" maxlength="28" value="${escapeHtml(packaging.product.runDefaults.batchNo)}" data-run-field="batchNo">
          </label>
          <label>
            <span>Manufacture Date</span>
            <input type="text" maxlength="24" value="${escapeHtml(packaging.product.runDefaults.mfgDate)}" data-run-field="mfgDate">
          </label>
          <label>
            <span>Expiry Date</span>
            <input type="text" maxlength="24" value="${escapeHtml(packaging.product.runDefaults.expDate)}" data-run-field="expDate">
          </label>
          <label>
            <span>Retail MRP (BDT ৳)</span>
            <input type="text" maxlength="24" value="${escapeHtml(packaging.product.runDefaults.mrpBdt)}" data-run-field="mrpBdt">
          </label>
          <label>
            <span>Unani Research Association</span>
            <input type="text" maxlength="46" value="${escapeHtml(packaging.product.runDefaults.researchCenter)}" data-run-field="researchCenter">
          </label>
          <label>
            <span>One-Glance Highlight Band</span>
            <input type="text" maxlength="48" value="${escapeHtml(packaging.product.runDefaults.glanceLine)}" data-run-field="glanceLine">
          </label>
          <label>
            <span>Origin &amp; Storefront</span>
            <input type="text" maxlength="32" value="${escapeHtml(packaging.product.runDefaults.originLine)}" data-run-field="originLine">
          </label>
          <label>
            <span>QR Destination URL</span>
            <input type="url" maxlength="120" value="${escapeHtml(packaging.product.runDefaults.qrUrl)}" data-run-field="qrUrl">
          </label>
        </div>

        <div class="nabat-tagline-bar" role="group" aria-label="Select defining bottle tagline">
          ${taglineButtonsHtml}
        </div>

        <div class="nabat-dielines">
          ${renderDielineCard('paper')}
          ${renderDielineCard('moss')}
        </div>

        ${renderStandaloneQrPanel()}
      </section>

      <section class="nabat-section" aria-labelledby="nabat-mockups-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">02 · Live 360° Bottle Mockup</span>
            <h2 id="nabat-mockups-heading">15 mL Amber Glass Dropper Bottle — Warm Ivory Flagship &amp; Companion Wrap</h2>
            <p>Your exact <strong>3-panel Warm Ivory NABAT label</strong> wrapped live onto studio amber bottle photography. Drag horizontally or select angle presets to inspect Center Hero (0°), Right Care/Dates/QR Code (115°), the Back 0.25" Glue Seam (180°), and Left 13-Herb Formula &amp; Chittagong Unani Research Center attribution (245°).</p>
          </div>
        </div>

        <div class="nabat-turntable-bar" role="region" aria-label="360-degree bottle inspection turntable">
          <div class="nabat-turntable-bar__presets">
            <span class="nabat-toolbar__label">Bottle Angle</span>
            <div class="nabat-segmented">
              <button type="button" class="nabat-seg-btn" data-rotate-preset="0" aria-pressed="true">Center Hero (0°)</button>
              <button type="button" class="nabat-seg-btn" data-rotate-preset="115" aria-pressed="false">Right · Dates &amp; QR Code (115°)</button>
              <button type="button" class="nabat-seg-btn" data-rotate-preset="180" aria-pressed="false">Glue Seam (180°)</button>
              <button type="button" class="nabat-seg-btn" data-rotate-preset="245" aria-pressed="false">Left · 13 Herbs &amp; Unani (245°)</button>
            </div>
          </div>
          <label class="nabat-turntable-bar__slider">
            <span>Spin 0°–360°</span>
            <input type="range" min="0" max="360" step="1" value="0" data-rotate-slider aria-label="Rotate both 15 mL bottle mockups 0 to 360 degrees">
            <strong class="nabat-num" data-rotate-readout>0° · Center Hero</strong>
          </label>
        </div>

        <div class="nabat-mockup-grid">
          <figure class="nabat-mockup-card">
            <div class="nabat-mockup-card__media" data-mockup-drag="paper" title="Drag left or right to rotate both 15 mL bottles">
              <img class="nabat-mockup-card__base" data-bottle-base="paper" src="/assets/brand/nabat/nabat-blank-bottle-paper.jpg" alt="OPAAR NABAT 15ml amber glass serum dropper bottle with live Warm Ivory label on limestone plinth beside folded leaflet" width="896" height="1200" loading="eager" referrerpolicy="no-referrer">
              <canvas class="nabat-mockup-card__canvas" data-bottle-mockup="paper" width="750" height="1000" aria-label="Live interactive 360-degree Warm Ivory Flagship 15 mL bottle mockup"></canvas>
            </div>
            <figcaption>
              <span class="nabat-mockup-card__meta">Sample A · Flagship Look · Warm Ivory + Deep Moss + Antique Gold</span>
              <strong>Warm Ivory Paper (#F4F2EE) + Deep Moss Ink (#2F332B) + Olive &amp; Gold</strong>
              <p>Flagship edition: crisp readability across dual-language herbs, faded olive-gold corner sprigs clear of text, and exclusive OPAAR gold crest.</p>
              <div class="nabat-mockup-card__actions">
                <span class="nabat-mockup-card__spec" data-mockup-spec>6.25" × 3.00" · 3-Panel Wrap</span>
                <button type="button" class="nabat-action-btn" data-download-mockup="paper">Save Mockup PNG</button>
              </div>
            </figcaption>
          </figure>
          <figure class="nabat-mockup-card">
            <div class="nabat-mockup-card__media" data-mockup-drag="moss" title="Drag left or right to rotate both 15 mL bottles">
              <img class="nabat-mockup-card__base" data-bottle-base="moss" src="/assets/brand/nabat/nabat-blank-bottle-moss.jpg" alt="OPAAR NABAT 15ml amber glass serum dropper bottle with live Moss Nocturne companion label on dark stone" width="896" height="1200" loading="eager" referrerpolicy="no-referrer">
              <canvas class="nabat-mockup-card__canvas" data-bottle-mockup="moss" width="750" height="1000" aria-label="Live interactive 360-degree Moss Nocturne 15 mL bottle mockup"></canvas>
            </div>
            <figcaption>
              <span class="nabat-mockup-card__meta">Sample B · Companion Look · Moss Nocturne + Pure White + Gold</span>
              <strong>Deep Moss Green (#2F332B) + Pure White (#FFFFFF) + Gold (#C5AD70)</strong>
              <p>Identical 3-panel proportions in dark Moss Nocturne with Antique Gold olive-foil accents and high-contrast barcode block.</p>
              <div class="nabat-mockup-card__actions">
                <span class="nabat-mockup-card__spec" data-mockup-spec>6.25" × 3.00" · 3-Panel Wrap</span>
                <button type="button" class="nabat-action-btn" data-download-mockup="moss">Save Mockup PNG</button>
              </div>
            </figcaption>
          </figure>
        </div>
      </section>

      <section class="nabat-section" aria-labelledby="nabat-palette-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">03 · Color &amp; Ink Standards</span>
            <h2 id="nabat-palette-heading">Exact OPAAR Brand Swatches (HEX, RGB, CMYK &amp; Pantone)</h2>
            <p>Calibrated for Warm Ivory matte cotton stock, Deep Moss ink, Herbarium Olive accents, and Antique Brass Gold foil.</p>
          </div>
        </div>
        <div class="nabat-swatch-grid">${swatchCardsHtml}</div>
      </section>

      <section class="nabat-section" aria-labelledby="nabat-type-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">04 · Typographic Scale</span>
            <h2 id="nabat-type-heading">Trilingual Font Architecture (English · Arabic · Bengali)</h2>
            <p>Optical print sizing tuned for the 6.25" × 3.00" 3-panel wrap label and enclosed A5 folded insert leaflet.</p>
          </div>
        </div>
        <div class="nabat-table-wrap">
          <table class="nabat-table">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Font Family</th>
                <th scope="col">Weights</th>
                <th scope="col">3-Panel Label Scale</th>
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
            <p>All six traditional usage categories, age-based drop dosages, post-dose water/tea timing rules, and ingredient percentages organized into clean editorial panels—keeping your exact drafted cautions clearly separated prior to final print verification.</p>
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
              <span class="nabat-studio__kicker">OPAAR · Enclosed Apothecary Notes</span>
              <h3>NABAT <span class="nabat-arabic-inline" lang="ar" dir="rtl">${escapeHtml(packaging.product.arabicName)}</span> — প্রাকৃতিক ভেষজ তেলের মিশ্রণ</h3>
              <p class="nabat-leaflet__subtitle-bn">Handmade Botanical Oil · In association with Chittagong Unani Research Center · 15 mL</p>
            </div>
            <div>
              <span class="nabat-studio__kicker">Front Cover Spec</span>
              <p class="nabat-swatch-card__usage">Print on 110 gsm Warm Ivory Cotton (#F4F2EE) stock · Matte uncoated touch</p>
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
    title: 'OPAAR NABAT (نبات) — 3" × 6.25" Warm Ivory Bottle Label & 600 DPI Studio',
    description: 'Internal OPAAR packaging studio for NABAT 15 mL handmade botanical oil (6.25" × 3.00" 3-panel Warm Ivory wrap with 0.25" glue seam): true 1:1 SVG dieline, 600 DPI PNG and JPEG exports, and organized Bengali leaflet.',
    canonical: '/brand-preview/nabat-packaging/',
    theme: 'theme-paper',
    robots: 'noindex, nofollow',
    previewLabel: 'Design Studio Draft — OPAAR NABAT (6.25" × 3.00" Warm Ivory 3-Panel Label & 600 DPI Export).',
    stylesheets: ['/assets/brand-preview.css', '/assets/nabat-studio.css'],
    scripts: ['/assets/nabat-dieline-engine.js', '/assets/nabat-studio.js'],
    bodyClass: 'brand-preview-document nabat-studio-document',
    seo: {
      type: 'page',
      context: 'OPAAR NABAT Warm Ivory packaging design specimen and print proofing sheet.'
    },
    content
  });
}
