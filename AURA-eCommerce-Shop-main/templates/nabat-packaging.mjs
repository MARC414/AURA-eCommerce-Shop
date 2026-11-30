import { readFileSync } from 'node:fs';
import { documentPage, escapeHtml } from './chrome.mjs';

const packaging = JSON.parse(readFileSync(new URL('../data/nabat-packaging.json', import.meta.url), 'utf8'));
const ivoryMarkSvg = readFileSync(new URL('../public/assets/brand/web/opar-mark-ivory.svg', import.meta.url), 'utf8');
const emblemPathMatch = ivoryMarkSvg.match(/\sd="([^"]+)"/);
const EMBLEM_PATH_D = emblemPathMatch ? emblemPathMatch[1] : '';

function renderInlineEmblem(fillColor, includeId = false) {
  return `<svg class="nabat-label-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 596 596" width="52" height="52" aria-hidden="true"><g transform="translate(0 596) scale(1 -1)"><path${includeId ? ' id="opar-emblem-vector-path"' : ''} fill="${escapeHtml(fillColor)}" fill-rule="evenodd" d="${escapeHtml(EMBLEM_PATH_D)}"/></g></svg>`;
}

function renderDielineCard(variant) {
  const isMoss = variant === 'moss';
  const title = isMoss ? 'Edition 01 · Moss Nocturne (Dark Ground + Antique Gold)' : 'Edition 02 · Warm Paper (Cotton Cream + Botanical Olive Ink)';
  const accentColor = isMoss ? '#C5AD70' : '#2F332B';
  const defaultTagline = packaging.taglines[0].text;

  const ingredientsHtml = packaging.ingredients.map(item => `
    <li class="nabat-label-ing-row" data-ing-row data-ing-label="${escapeHtml(`${item.bn} · ${item.en}`)}" data-ing-pct="${escapeHtml(item.pct)}">
      <span class="nabat-label-ing-name">${escapeHtml(item.bn)} · ${escapeHtml(item.en)}</span>
      <span class="nabat-label-ing-pct nabat-label-muted">${escapeHtml(item.pct)}</span>
    </li>`).join('');

  return `
    <section class="nabat-dieline-stage" data-label-stage="${escapeHtml(variant)}">
      <div class="nabat-dieline-stage__bar">
        <div>
          <h3 class="nabat-dieline-stage__title">${escapeHtml(title)}</h3>
          <span class="nabat-dieline-stage__dims">${packaging.product.dielineMm.totalWidth} mm × ${packaging.product.dielineMm.totalHeight} mm trim · ${packaging.product.dielineMm.bleed} mm bleed · Left ${packaging.product.dielineMm.leftWingWidth} mm / Front ${packaging.product.dielineMm.frontFaceWidth} mm / Right ${packaging.product.dielineMm.rightWingWidth} mm</span>
        </div>
        <button type="button" class="nabat-action-btn nabat-action-btn--primary" data-download-svg="${escapeHtml(variant)}">Download ${isMoss ? 'Moss' : 'Paper'} SVG (88×38mm)</button>
      </div>

      <div class="nabat-bleed-frame">
        <div class="nabat-label-sheet nabat-label-sheet--${escapeHtml(variant)}" role="region" aria-label="${escapeHtml(title)}">
          <div class="nabat-label-panel">
            <div>
              <p class="nabat-label-ing-head nabat-label-accent">Botanical Formula · 100%</p>
              <ul class="nabat-label-ing-list">
                ${ingredientsHtml}
                <li class="nabat-label-ing-row nabat-label-ing-row--total">
                  <span class="nabat-label-ing-name">মোট · Total Formula</span>
                  <span class="nabat-label-ing-pct nabat-label-accent">100%</span>
                </li>
              </ul>
            </div>
          </div>

          <div class="nabat-label-panel nabat-label-panel--center">
            ${renderInlineEmblem(accentColor, isMoss)}
            <div class="nabat-label-brand">OPAR</div>
            <div class="nabat-label-name">${escapeHtml(packaging.product.name)}</div>
            <div class="nabat-label-arabic nabat-label-accent" lang="ar" dir="rtl">${escapeHtml(packaging.product.arabicName)}</div>
            <div class="nabat-label-rule" aria-hidden="true"></div>
            <div class="nabat-label-subtitle">${escapeHtml(packaging.product.subtitle)}</div>
            <p class="nabat-label-tagline nabat-label-muted" data-label-tagline-target>${escapeHtml(defaultTagline)}</p>
            <div class="nabat-label-volume nabat-label-accent">${escapeHtml(packaging.product.volume)}</div>
          </div>

          <div class="nabat-label-panel">
            <div>
              <p class="nabat-label-ing-head nabat-label-accent">Small-Batch Infusion</p>
              <p class="nabat-label-wing-copy">Thirteen whole botanicals and essential oils hand-blended and sealed in UV-protective amber glass.</p>
              <p class="nabat-label-wing-copy nabat-label-muted">Read the enclosed bilingual leaflet carefully before use. Perform an external patch test prior to topical application.</p>
              <p class="nabat-label-wing-copy">Store below 25°C away from direct light. Keep out of reach of children. Shake gently.</p>
            </div>
            <div class="nabat-label-batch">
              <div>Batch No: ____________</div>
              <div>Mfg / Exp: ____________</div>
              <div class="nabat-label-accent">OPAR · opar.shop</div>
            </div>
          </div>
        </div>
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

  const content = `
    <div class="nabat-studio" data-nabat-studio data-scale="fit">
      <header class="nabat-studio__hero">
        <div>
          <span class="nabat-studio__kicker">OPAR Packaging Studio · First Signature Oil · Internal Print Draft</span>
          <h1>NABAT <span class="nabat-arabic-inline" lang="ar" dir="rtl">${escapeHtml(packaging.product.arabicName)}</span> — 15 mL Bottle Label &amp; Print Leaflet</h1>
          <p class="nabat-studio__lede">Dual-surface wrap-around bottle label architecture (Moss Nocturne dark green &amp; Warm Paper cream), exact color/type print values, 100% bilingual ingredient breakdown, photorealistic serum bottle previews, and the complete organized Bengali folded leaflet ready for review and printing.</p>
        </div>
        <dl class="nabat-studio__specs">
          <div><dt>Vessel Format</dt><dd>15 mL Dark Amber Dropper Glass</dd></div>
          <div><dt>Wrap Label Trim</dt><dd>88 mm × 38 mm (+ 2 mm bleed)</dd></div>
          <div><dt>Print Stock</dt><dd>Oil-Proof Matte Textured BOPP</dd></div>
          <div><dt>Folded Leaflet</dt><dd>A5 Landscape Tri-Fold (110 gsm Cotton)</dd></div>
        </dl>
      </header>

      <div class="nabat-toolbar" role="region" aria-label="Studio display and export controls">
        <div class="nabat-toolbar__group">
          <span class="nabat-toolbar__label">Label Edition</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-surface-choice="split" aria-pressed="true">Compare Both</button>
            <button type="button" class="nabat-seg-btn" data-surface-choice="moss" aria-pressed="false">Moss Nocturne</button>
            <button type="button" class="nabat-seg-btn" data-surface-choice="paper" aria-pressed="false">Warm Paper</button>
          </div>
          <span class="nabat-toolbar__label">Scale</span>
          <div class="nabat-segmented">
            <button type="button" class="nabat-seg-btn" data-scale-choice="fit" aria-pressed="true">Studio Zoom</button>
            <button type="button" class="nabat-seg-btn" data-scale-choice="actual" aria-pressed="false">1:1 True 88×38mm</button>
          </div>
        </div>
        <div class="nabat-toolbar__group">
          <button type="button" class="nabat-action-btn nabat-action-btn--primary" data-print-sheet>Print Label + Leaflet</button>
        </div>
      </div>

      <p class="nabat-status-toast" data-nabat-toast role="status" aria-live="polite">Studio ready · Select a tagline or download print-ready 88×38mm vector SVGs below.</p>

      <section class="nabat-section" aria-labelledby="nabat-mockups-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">01 · Visual Bottle Samples</span>
            <h2 id="nabat-mockups-heading">15 mL Glass Dropper Bottle — Dual Colorway Study</h2>
            <p>Photorealistic comparison of both OPAR house palettes on UV-protective dark amber glass with matte black dropper pipettes.</p>
          </div>
        </div>
        <div class="nabat-mockup-grid">
          <figure class="nabat-mockup-card">
            <div class="nabat-mockup-card__media">
              <img src="/assets/brand/nabat/nabat-bottle-moss.jpg" alt="OPAR NABAT 15ml amber glass serum dropper bottle with Moss Nocturne dark olive-green label and gold emblem on slate stone" width="900" height="1200" loading="lazy">
            </div>
            <figcaption>
              <span class="nabat-mockup-card__meta">Sample A · Moss Nocturne · Dark Sanctuary Look</span>
              <strong>Deep Olive Moss (#2F332B) + Antique Gold Foil (#C5AD70)</strong>
              <p>Best for heirloom shelf authority on amber glass. Pair with matte oil-resistant PP and matte gold hot-foil stamping for the OPAR seed emblem and نبات script.</p>
            </figcaption>
          </figure>
          <figure class="nabat-mockup-card">
            <div class="nabat-mockup-card__media">
              <img src="/assets/brand/nabat/nabat-bottle-paper.jpg" alt="OPAR NABAT 15ml amber glass serum dropper bottle with Warm Paper cream label and dark botanical ink on limestone plinth beside folded leaflet" width="900" height="1200" loading="lazy">
            </div>
            <figcaption>
              <span class="nabat-mockup-card__meta">Sample B · Warm Paper · Editorial Apothecary Look</span>
              <strong>Warm Cotton Paper (#F4F2EE) + Botanical Ink (#2F332B)</strong>
              <p>Best for maximum small-print ingredient contrast on a 15 mL radius and cohesive pairing with the enclosed cream folded leaflet. Seal with matte anti-oil varnish.</p>
            </figcaption>
          </figure>
        </div>
      </section>

      <section class="nabat-section" aria-labelledby="nabat-dielines-heading">
        <div class="nabat-section__head">
          <div>
            <span class="nabat-studio__kicker">02 · Print-Ready Wrap Die-Lines</span>
            <h2 id="nabat-dielines-heading">Exact 88 × 38 mm Bottle Label Artwork &amp; Tagline Tester</h2>
            <p>Test your defining front-panel tagline live across both themes, inspect exact left-wing bilingual ingredients (100%), and export print-ready vector SVGs with 2 mm bleed crop marks.</p>
          </div>
        </div>
        <div class="nabat-tagline-bar" role="group" aria-label="Select defining bottle tagline">
          ${taglineButtonsHtml}
        </div>
        <div class="nabat-dielines">
          ${renderDielineCard('moss')}
          ${renderDielineCard('paper')}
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
            <p>Optical print sizing tuned specifically for a curved 15 mL serum bottle (27–28 mm diameter) and an A5 folded insert leaflet.</p>
          </div>
        </div>
        <div class="nabat-table-wrap">
          <table class="nabat-table">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Font Family</th>
                <th scope="col">Weights</th>
                <th scope="col">15 mL Bottle Label Scale</th>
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
            <p>Paste directly into Illustrator/Affinity specs, Canva/Figma briefs, or studio mockup tools.</p>
          </div>
        </div>
        <div class="nabat-prompts-grid">${promptCardsHtml}</div>
      </section>
    </div>`;

  return documentPage({
    title: 'OPAR NABAT (نبات) — 15 mL Bottle Label & Print Leaflet Studio',
    description: 'Internal OPAR brand packaging studio for NABAT 15 mL botanical oil: Moss Nocturne and Warm Paper label layouts, CMYK/Pantone palette, 100% bilingual ingredient breakdown, and organized print leaflet.',
    canonical: '/brand-preview/nabat-packaging/',
    theme: 'theme-paper',
    robots: 'noindex, nofollow',
    previewLabel: 'Design Studio Draft — OPAR NABAT (15 mL) Label & Leaflet Proofing (Not Public Storefront).',
    stylesheets: ['/assets/brand-preview.css', '/assets/nabat-studio.css'],
    scripts: ['/assets/nabat-studio.js'],
    bodyClass: 'brand-preview-document nabat-studio-document',
    seo: {
      type: 'page',
      context: 'OPAR packaging design specimen and print proofing sheet.'
    },
    content
  });
}
