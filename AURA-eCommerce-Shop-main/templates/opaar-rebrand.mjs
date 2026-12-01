import { readFileSync } from 'node:fs';
import { documentPage, escapeHtml } from './chrome.mjs';
import '../public/assets/opaar-lockup-engine.js';

const engine = globalThis.OpaarLockupEngine;

const MARK_HREF = '/assets/brand/opaar/opaar-mark-gold-900.png';
const markPngBuffer = readFileSync(new URL('../public/assets/brand/opaar/opaar-mark-gold-900.png', import.meta.url));
const MARK_DATA_URI = `data:image/png;base64,${markPngBuffer.toString('base64')}`;

export function getOpaarVectorAssets() {
  return [
    ['opaar-lockup-moss.svg', engine.buildLockupSpec({ layout: 'horizontal', textColor: '#FFFFFF', markHref: MARK_DATA_URI, title: 'OPAAR Antique Gold symbol and Pure White Cormorant Garamond lockup' }).svg],
    ['opaar-lockup-paper.svg', engine.buildLockupSpec({ layout: 'horizontal', textColor: '#2F332B', markHref: MARK_DATA_URI, title: 'OPAAR Antique Gold symbol and Deep Moss Cormorant Garamond lockup' }).svg],
    ['opaar-lockup-gold.svg', engine.buildLockupSpec({ layout: 'horizontal', textColor: '#C5AD70', markHref: MARK_DATA_URI, title: 'OPAAR Antique Gold foil horizontal lockup' }).svg],
    ['opaar-lockup-stacked-moss.svg', engine.buildLockupSpec({ layout: 'stacked', textColor: '#FFFFFF', markHref: MARK_DATA_URI, title: 'OPAAR stacked crest — Antique Gold and Pure White' }).svg],
    ['opaar-lockup-stacked-paper.svg', engine.buildLockupSpec({ layout: 'stacked', textColor: '#2F332B', markHref: MARK_DATA_URI, title: 'OPAAR stacked crest — Antique Gold and Deep Moss' }).svg],
    ['opaar-wordmark-white.svg', engine.buildLockupSpec({ layout: 'wordmark', textColor: '#FFFFFF', title: 'OPAAR Cormorant Garamond wordmark — Pure White' }).svg],
    ['opaar-wordmark-ivory.svg', engine.buildLockupSpec({ layout: 'wordmark', textColor: '#F4F2EE', title: 'OPAAR Cormorant Garamond wordmark — Warm Ivory' }).svg],
    ['opaar-wordmark-green.svg', engine.buildLockupSpec({ layout: 'wordmark', textColor: '#2F332B', title: 'OPAAR Cormorant Garamond wordmark — Deep Moss' }).svg],
    ['opaar-wordmark-gold.svg', engine.buildLockupSpec({ layout: 'wordmark', textColor: '#C5AD70', title: 'OPAAR Cormorant Garamond wordmark — Antique Gold' }).svg]
  ];
}

export function renderOpaarRebrandPage() {
  const opaarMoss = engine.buildLockupSpec({ layout: 'horizontal', textColor: '#FFFFFF', markHref: MARK_HREF, title: 'OPAAR on Moss Nocturne' });
  const opaarPaper = engine.buildLockupSpec({ layout: 'horizontal', textColor: '#2F332B', markHref: MARK_HREF, title: 'OPAAR on Warm Paper' });
  const opaarGold = engine.buildLockupSpec({ layout: 'horizontal', textColor: '#C5AD70', markHref: MARK_HREF, title: 'OPAAR Antique Gold Foil' });

  const payload = JSON.stringify({
    markHref: MARK_HREF,
    markHdHref: '/assets/brand/opaar/opaar-mark-gold-trimmed.png',
    markDataUri: MARK_DATA_URI
  }).replace(/</g, '\\u003c');

  const faviconPreviewSizes = [16, 32, 48, 128, 180];
  const faviconTiles = faviconPreviewSizes
    .map(size => {
      const display = Math.min(size, 96);
      return `<figure class="opaar-fav-tile">
        <div class="opaar-fav-mounts">
          <span class="opaar-fav-mount opaar-fav-mount--moss" title="Dark tab backdrop"><img src="/assets/brand/opaar/favicon/favicon-${size}.png" alt="Transparent gold favicon ${size}px on dark background" width="${display}" height="${display}" decoding="async"></span>
          <span class="opaar-fav-mount opaar-fav-mount--paper" title="Light tab backdrop"><img src="/assets/brand/opaar/favicon/favicon-${size}.png" alt="Transparent gold favicon ${size}px on paper background" width="${display}" height="${display}" decoding="async"></span>
          <span class="opaar-fav-mount opaar-fav-mount--checker" title="Alpha transparency grid"><img src="/assets/brand/opaar/favicon/favicon-${size}.png" alt="Transparent gold favicon ${size}px on transparency grid" width="${display}" height="${display}" decoding="async"></span>
        </div>
        <figcaption class="opaar-num">${size} × ${size} px · Transparent Alpha</figcaption>
      </figure>`;
    })
    .join('');

  const content = `
    <div class="opaar-studio" data-opaar-studio data-surface-filter="both">
      <script type="application/json" id="opaar-studio-payload">${payload}</script>

      <header class="opaar-hero">
        <div>
          <span class="opaar-kicker">OPAAR Identity Specimen · opaar.shop</span>
          <h1>OPAAR <span class="opaar-bengali-inline" lang="bn">অপার</span> — High-Resolution Gold Identity</h1>
          <p class="opaar-lede">Clean editorial logotype pairing the smooth high-resolution <strong>Antique Gold (#C5AD70) Seed &amp; Orbit symbol</strong> with <strong>Cormorant Garamond</strong> typography for <strong>opaar.shop</strong>—alongside the live transparent Antique Gold browser favicon suite.</p>
        </div>
        <dl class="opaar-specs">
          <div><dt>Brand Wordmark</dt><dd>OPAAR · Cormorant Garamond</dd></div>
          <div><dt>Signature Symbol</dt><dd>Seed &amp; Orbit · Antique Gold #C5AD70</dd></div>
          <div><dt>Live Domain</dt><dd class="opaar-num">opaar.shop</dd></div>
          <div><dt>Inquiry Desk</dt><dd class="opaar-num">hello@opaar.shop</dd></div>
        </dl>
      </header>

      <div class="opaar-toolbar" role="region" aria-label="OPAAR lockup display and export controls">
        <div class="opaar-toolbar__group">
          <span class="opaar-toolbar__label">Layout</span>
          <div class="opaar-segmented">
            <button type="button" class="opaar-seg-btn" data-layout-choice="horizontal" aria-pressed="true">Symbol + OPAAR</button>
            <button type="button" class="opaar-seg-btn" data-layout-choice="stacked" aria-pressed="false">Stacked Crest</button>
            <button type="button" class="opaar-seg-btn" data-layout-choice="wordmark" aria-pressed="false">Wordmark Only</button>
          </div>
          <span class="opaar-toolbar__label">Surface</span>
          <div class="opaar-segmented">
            <button type="button" class="opaar-seg-btn" data-surface-choice="both" aria-pressed="true">All Editions</button>
            <button type="button" class="opaar-seg-btn" data-surface-choice="moss" aria-pressed="false">Moss Nocturne</button>
            <button type="button" class="opaar-seg-btn" data-surface-choice="paper" aria-pressed="false">Warm Paper</button>
            <button type="button" class="opaar-seg-btn" data-surface-choice="gold" aria-pressed="false">Gold Foil</button>
          </div>
        </div>
        <div class="opaar-toolbar__group">
          <span class="opaar-toolbar__label">PNG Resolution</span>
          <div class="opaar-segmented">
            <button type="button" class="opaar-seg-btn" data-width-choice="1200" aria-pressed="false">1200 px</button>
            <button type="button" class="opaar-seg-btn" data-width-choice="2400" aria-pressed="true">2400 px</button>
            <button type="button" class="opaar-seg-btn" data-width-choice="3600" aria-pressed="false">3600 px</button>
          </div>
        </div>
      </div>

      <div class="opaar-kerning-bar" role="region" aria-label="Typography tracking and brand ink controls">
        <div class="opaar-kerning-bar__presets">
          <span class="opaar-toolbar__label">Letter Tracking</span>
          <div class="opaar-segmented">
            <button type="button" class="opaar-seg-btn" data-tracking-preset="75" aria-pressed="true">Tight Classic</button>
            <button type="button" class="opaar-seg-btn" data-tracking-preset="125" aria-pressed="false">Balanced</button>
            <button type="button" class="opaar-seg-btn" data-tracking-preset="185" aria-pressed="false">Editorial</button>
          </div>
          <span class="opaar-toolbar__label">Brand Text Ink</span>
          <div class="opaar-segmented">
            <button type="button" class="opaar-seg-btn" data-ink-choice="flagship" aria-pressed="true">White / Deep Moss</button>
            <button type="button" class="opaar-seg-btn" data-ink-choice="ivory" aria-pressed="false">Warm Ivory</button>
            <button type="button" class="opaar-seg-btn" data-ink-choice="sage" aria-pressed="false">Sage Mist / Moss</button>
            <button type="button" class="opaar-seg-btn" data-ink-choice="gold" aria-pressed="false">All Antique Gold</button>
          </div>
        </div>
        <label class="opaar-kerning-bar__slider">
          <span>Tracking</span>
          <input type="range" min="30" max="260" step="5" value="75" data-tracking-slider aria-label="Adjust OPAAR letter spacing">
          <strong class="opaar-num" data-tracking-readout>+75 u · ${opaarMoss.width} × ${opaarMoss.height}</strong>
        </label>
      </div>

      <p class="opaar-toast" data-opaar-toast role="status" aria-live="polite">1.5× Antique Gold emblem paired with tight Cormorant Garamond typography ready for opaar.shop.</p>

      <section class="opaar-section" aria-labelledby="opaar-lockups-heading">
        <div class="opaar-section__head">
          <div>
            <span class="opaar-kicker">01 · Primary Brand Lockups</span>
            <h2 id="opaar-lockups-heading">Antique Gold Symbol (1.5×) + Tight Cormorant Garamond Wordmark</h2>
            <p>Refined to match the original OPAR rhythm: the smooth 2400px-sourced Antique Gold Seed &amp; Orbit mark stands at <strong>1.50× letter cap height</strong> with clean separation beside tightly kerned <strong>OPAAR</strong> serifs in Pure White, Warm Ivory off-white, Sage Mist, Deep Moss, or Foil Gold.</p>
          </div>
        </div>

        <div class="opaar-card-grid">
          <article class="opaar-specimen-card opaar-specimen-card--moss" data-surface-card="moss">
            <header class="opaar-specimen-card__head">
              <span class="opaar-kicker">Edition A · Dark Ground</span>
              <h3>Antique Gold (#C5AD70) + Pure White (#FFFFFF) on Moss Nocturne</h3>
            </header>

            <div class="opaar-compare-row opaar-compare-row--featured">
              <span class="opaar-compare-label" data-opaar-dim-label>OPAAR · 1.5× Emblem + Wordmark · #FFFFFF (${opaarMoss.width} × ${opaarMoss.height})</span>
              <div class="opaar-svg-stage" data-opaar-stage="moss">${opaarMoss.svg}</div>
            </div>

            <div class="opaar-scale-strip">
              <div>
                <span>34px Header Scale</span>
                <div class="opaar-scale-sample opaar-scale-sample--34" data-opaar-scale="moss-34">${opaarMoss.svg}</div>
              </div>
              <div>
                <span>28px Mobile / Footer Scale</span>
                <div class="opaar-scale-sample opaar-scale-sample--28" data-opaar-scale="moss-28">${opaarMoss.svg}</div>
              </div>
            </div>

            <footer class="opaar-specimen-card__actions">
              <button type="button" class="opaar-btn opaar-btn--primary" data-download-svg="moss">Download SVG</button>
              <button type="button" class="opaar-btn" data-download-png="moss">Download HD PNG (2400 px)</button>
            </footer>
          </article>

          <article class="opaar-specimen-card opaar-specimen-card--paper" data-surface-card="paper">
            <header class="opaar-specimen-card__head">
              <span class="opaar-kicker">Edition B · Cotton Paper Ground</span>
              <h3>Antique Gold (#C5AD70) + Deep Moss (#2F332B) on Warm Paper</h3>
            </header>

            <div class="opaar-compare-row opaar-compare-row--featured">
              <span class="opaar-compare-label" data-opaar-dim-label>OPAAR · Symbol + Wordmark</span>
              <div class="opaar-svg-stage" data-opaar-stage="paper">${opaarPaper.svg}</div>
            </div>

            <div class="opaar-scale-strip">
              <div>
                <span>34px Header Scale</span>
                <div class="opaar-scale-sample opaar-scale-sample--34" data-opaar-scale="paper-34">${opaarPaper.svg}</div>
              </div>
              <div>
                <span>28px Mobile / Footer Scale</span>
                <div class="opaar-scale-sample opaar-scale-sample--28" data-opaar-scale="paper-28">${opaarPaper.svg}</div>
              </div>
            </div>

            <footer class="opaar-specimen-card__actions">
              <button type="button" class="opaar-btn opaar-btn--primary" data-download-svg="paper">Download SVG</button>
              <button type="button" class="opaar-btn" data-download-png="paper">Download HD PNG (2400 px)</button>
            </footer>
          </article>

          <article class="opaar-specimen-card opaar-specimen-card--moss opaar-specimen-card--wide" data-surface-card="gold">
            <header class="opaar-specimen-card__head">
              <span class="opaar-kicker">Edition C · Monochrome Foil &amp; Bottle Seal</span>
              <h3>All Antique Gold (#C5AD70) on Moss Nocturne (#2F332B)</h3>
            </header>

            <div class="opaar-compare-row opaar-compare-row--featured">
              <span class="opaar-compare-label" data-opaar-dim-label>Hot-Foil &amp; Bottle Crest · OPAAR</span>
              <div class="opaar-svg-stage opaar-svg-stage--lg" data-opaar-stage="gold">${opaarGold.svg}</div>
            </div>

            <footer class="opaar-specimen-card__actions">
              <button type="button" class="opaar-btn opaar-btn--primary" data-download-svg="gold">Download SVG</button>
              <button type="button" class="opaar-btn" data-download-png="gold">Download HD PNG (2400 px)</button>
            </footer>
          </article>
        </div>
      </section>

      <section class="opaar-section" aria-labelledby="opaar-favicon-heading">
        <div class="opaar-section__head">
          <div>
            <span class="opaar-kicker">02 · Live Site Browser Icons</span>
            <h2 id="opaar-favicon-heading">Transparent Antique Gold Favicon Suite (Active Live Now)</h2>
            <p>Replaces the previous dark-tile square favicons site-wide with crisp, anti-aliased transparent <strong>Antique Gold (#C5AD70)</strong> icons sourced from the 2400 × 2400 master mark—shown below across dark tabs, light tabs, and alpha transparency.</p>
          </div>
        </div>
        <div class="opaar-fav-grid">${faviconTiles}</div>
      </section>

      <section class="opaar-section" aria-labelledby="opaar-context-heading">
        <div class="opaar-section__head">
          <div>
            <span class="opaar-kicker">03 · opaar.shop Header, Footer &amp; Bottle Context</span>
            <h2 id="opaar-context-heading">How OPAAR and opaar.shop Sit Inside the Storefront</h2>
            <p>Previewing the new Antique Gold lockup inside both site header bars alongside <strong>opaar.shop</strong>, <strong>hello@opaar.shop</strong>, and the <strong>NABAT 15 mL</strong> front bottle composition.</p>
          </div>
        </div>

        <div class="opaar-chrome-sim">
          <div class="opaar-sim-bar opaar-sim-bar--moss">
            <div class="opaar-sim-bar__logo" data-opaar-stage="sim-moss">${opaarMoss.svg}</div>
            <nav class="opaar-sim-bar__nav" aria-label="Simulated dark navigation preview">
              <span>Shop</span><span>Discover</span><span>Perennis</span><span>Journal</span>
            </nav>
            <span class="opaar-sim-bar__action">Bag (0)</span>
          </div>

          <div class="opaar-sim-bar opaar-sim-bar--paper">
            <div class="opaar-sim-bar__logo" data-opaar-stage="sim-paper">${opaarPaper.svg}</div>
            <nav class="opaar-sim-bar__nav" aria-label="Simulated paper navigation preview">
              <span>Shop</span><span>Discover</span><span>Perennis</span><span>Journal</span>
            </nav>
            <span class="opaar-sim-bar__action">Bag (0)</span>
          </div>

          <div class="opaar-context-split">
            <div class="opaar-sim-footer">
              <div>
                <span class="opaar-kicker">Storefront Footer &amp; Inquiry Copy</span>
                <p><strong>OPAAR</strong> · Objects and knowledge for a slower, more sensory life.</p>
                <p>Domain: <strong>opaar.shop</strong> · Contact: <strong>hello@opaar.shop</strong></p>
              </div>
              <div>
                <span class="opaar-kicker">WhatsApp &amp; Origin Signature</span>
                <p>"WhatsApp is a third-party messaging service (Meta); opening this link leaves <strong>OPAAR</strong>."</p>
                <p class="opaar-num">Bottle Origin Footer: <strong>OPAAR · Dhaka · opaar.shop</strong></p>
              </div>
            </div>

            <figure class="opaar-nabat-tile">
              <figcaption>NABAT 15 mL Bottle Front · Warm Ivory Flagship · OPAAR (opaar.shop)</figcaption>
              <svg viewBox="0 0 260 320" width="260" height="320" role="img" aria-label="OPAAR NABAT 15 mL Warm Ivory bottle front preview">
                <rect x="0" y="0" width="260" height="320" fill="#F4F2EE" stroke="#CDCCC7" stroke-width="1" />
                <g opacity="0.22" fill="none" stroke="#55632A" stroke-width="1.3" stroke-linecap="round">
                  <path d="M12 316 C22 288 38 264 56 244" />
                  <path d="M22 296 C10 290 4 280 12 270 C24 274 28 286 22 296 Z" fill="#55632A" />
                  <path d="M34 274 C48 270 58 276 62 286 C48 290 38 284 34 274 Z" fill="#C5AD70" />
                  <path d="M248 316 C238 288 222 264 204 244" />
                  <path d="M238 296 C250 290 256 280 248 270 C236 274 232 286 238 296 Z" fill="#55632A" />
                </g>
                <image href="${escapeHtml(MARK_HREF)}" x="106" y="20" width="48" height="51" preserveAspectRatio="xMidYMid meet" />
                <text x="130" y="96" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-size="22" font-weight="500" letter-spacing="2.2" fill="#2F332B">OPAAR</text>
                <line x1="94" y1="106" x2="166" y2="106" stroke="#C5AD70" stroke-width="1.1" />
                <text x="130" y="124" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="7.5" font-weight="700" letter-spacing="1.6" fill="#55632A">HANDMADE BOTANICAL OIL</text>
                <text x="130" y="176" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-size="44" font-weight="500" letter-spacing="4" fill="#2F332B">NABAT</text>
                <text x="130" y="216" text-anchor="middle" font-family="'Amiri', Georgia, serif" font-size="28" fill="#9E8242">نبات</text>
                <rect x="40" y="232" width="180" height="20" fill="#55632A" />
                <text x="130" y="245" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="6.8" font-weight="700" letter-spacing="0.9" fill="#F4F2EE">13 BOTANICALS · UNANI CRAFT</text>
                <text x="130" y="274" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="6.8" font-weight="600" fill="#55632A">Chittagong Unani Research Center</text>
                <text x="130" y="298" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="9" font-weight="700" letter-spacing="1.2" fill="#2F332B">15 mL · opaar.shop</text>
              </svg>
            </figure>
          </div>
        </div>
      </section>

      <section class="opaar-section" aria-labelledby="opaar-scope-heading">
        <div class="opaar-section__head">
          <div>
            <span class="opaar-kicker">04 · Live Rollout Status</span>
            <h2 id="opaar-scope-heading">OPAAR &amp; opaar.shop Active Storefront-Wide</h2>
            <p>The <strong>OPAAR</strong> identity, transparent <strong>Antique Gold (#C5AD70)</strong> favicons, <strong>1.5× horizontal header &amp; footer lockups</strong>, and <strong>opaar.shop / hello@opaar.shop</strong> metadata are now active across the entire storefront alongside the 6.25" × 3.00" Warm Ivory NABAT bottle label studio.</p>
          </div>
        </div>

        <div class="opaar-ledger-grid">
          <article class="opaar-ledger-card">
            <h3>Live Across opaar.shop</h3>
            <ul>
              <li>1.5× Antique Gold Seed &amp; Orbit horizontal lockups active in every Warm Paper and Moss Nocturne header and footer</li>
              <li>Transparent Antique Gold (#C5AD70) favicons wired across all live site routes (ICO, 16–512 px PNGs, Apple Touch 180 px)</li>
              <li>All customer-facing metadata, canonical URLs, inquiry desk, and SKU codes rolled out to <strong>OPAAR</strong> &amp; <strong>opaar.shop</strong></li>
            </ul>
          </article>
          <article class="opaar-ledger-card">
            <h3>NABAT 15 mL Print Studio</h3>
            <ul>
              <li>Redesigned <strong>6.25" × 3.00"</strong> 3-panel Warm Ivory dieline (+ 0.25" glue seam) with soft faded corner herbs</li>
              <li>Dual-language 13-herb formula, <strong>Chittagong Unani Research Center</strong> credit, Mfg/Exp/MRP, and EAN-13 barcode</li>
              <li>600 DPI PNG, 600 DPI JPEG, and scalable Vector SVG exports with 360° interactive bottle preview</li>
            </ul>
          </article>
        </div>
      </section>
    </div>`;

  return documentPage({
    title: 'OPAAR (অপার) — Gold Identity Lockup & opaar.shop Brand Preview',
    description: 'Clean high-resolution specimen featuring the Antique Gold Seed & Orbit symbol, Cormorant Garamond OPAAR typography, transparent gold favicons, and opaar.shop previews.',
    canonical: '/brand-preview/opaar-rebrand/',
    theme: 'theme-paper',
    robots: 'noindex, nofollow',
    previewLabel: 'OPAAR Identity Specimen — High-Resolution Gold Symbol & opaar.shop Preview.',
    stylesheets: ['/assets/brand-preview.css', '/assets/opaar-studio.css'],
    scripts: ['/assets/opaar-lockup-engine.js', '/assets/opaar-studio.js'],
    bodyClass: 'brand-preview-document opaar-studio-document',
    seo: {
      type: 'page',
      context: 'OPAAR Antique Gold identity lockup, transparent gold favicons, and opaar.shop preview.'
    },
    content
  });
}
