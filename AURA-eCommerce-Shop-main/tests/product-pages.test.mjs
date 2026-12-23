import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import './brand-preview.test.mjs';

/* public/sitemap.xml holds whatever the last build wrote: every route in
   preview mode, only the routes that cleared their launch gates at launch.
   Assertions that something must NOT appear are valid in both modes, because a
   route that was removed from the sitemap is also a route that is not in it.
   Assertions that something MUST appear have to say which mode they assume.
   Callers that only check absence use this rather than a bare readFile, so the
   mode dependence is deliberate and visible. */
const readPublicSitemap = () => readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
import {
  escapeHtml,
  validateProduct,
  productPath,
  variantLabel,
  formatMoney,
  renderDropshippingPage,
  renderAffiliatePage,
  renderCollection,
  renderCategoryPage,
  renderStaticPage,
  renderHomePage,
  renderNotFoundPage,
  foliage,
  journal,
  journalEntryPath,
  validateJournalEntry,
  renderJournalArchivePage,
  renderJournalEntryPage,
  resolveCanonicalUrl,
  normalizeMetaDescription,
  resolveDocumentSeo,
  auditRenderedPages
} from '../templates/product-pages.mjs';
import { renderNabatPackagingPage } from '../templates/nabat-packaging.mjs';

const products = JSON.parse(await readFile(new URL('../data/pilot-products.json', import.meta.url), 'utf8'));
const site = JSON.parse(await readFile(new URL('../data/site.json', import.meta.url), 'utf8'));
const sitePages = JSON.parse(await readFile(new URL('../data/pages.json', import.meta.url), 'utf8'));
const collections = JSON.parse(await readFile(new URL('../data/collections.json', import.meta.url), 'utf8'));
const journalEntries = JSON.parse(await readFile(new URL('../data/journal.json', import.meta.url), 'utf8'));

const shopProduct = products.find(product => product.model === 'dropshipping');
const affiliateProduct = products.find(product => product.model === 'affiliate');
const aloeProduct = products.find(product => product.slug === 'aloe-vera-soap');
const ashwagandhaProduct = products.find(product => product.sourceProductId === '1898627038642925570');
const shopPage = renderDropshippingPage(shopProduct, products);
const affiliatePage = renderAffiliatePage(affiliateProduct, products);
const aloePage = renderDropshippingPage(aloeProduct, products);
const ashwagandhaPage = renderDropshippingPage(ashwagandhaProduct, products);
const productPages = new Map([[shopProduct, shopPage], [affiliateProduct, affiliatePage], [aloeProduct, aloePage], [ashwagandhaProduct, ashwagandhaPage]]);
const pageAt = path => sitePages.find(page => page.path === path);
const checkoutPage = renderStaticPage(pageAt('/checkout/'));
const accountPage = renderStaticPage(pageAt('/account/'));
const newsletterPage = renderStaticPage(pageAt('/newsletter/'));
const cartPage = renderStaticPage(pageAt('/cart/'));
const clone = product => structuredClone(product);

/** The header search is a GET form. Remove it before purchase-form assertions. */
const withoutHeaderSearch = page => page.replace(/<form class="site-search"[\s\S]*?<\/form>/g, '');

test('the catalogue contains eleven listings (5 owner previews + 6 construction samples) with unique routes', () => {
  assert.equal(products.length, 11);
  assert.equal(products.filter(product => !product.isPlaceholder).length, 5);
  assert.equal(products.filter(product => product.isPlaceholder).length, 6);
  assert.equal(shopProduct.sourceProductId, '1005007532901889');
  assert.equal(affiliateProduct.sourceProductId, '2114448810729783298');
  assert.equal(aloeProduct.sourceProductId, '1005008143754192');
  assert.equal(ashwagandhaProduct.sourceSku, 'CJHP232030301AZ');
  assert.equal(new Set(products.map(productPath)).size, products.length);
  products.forEach(product => assert.doesNotThrow(() => validateProduct(product)));
});

test('the public product shell avoids preview labels and puts disclosures inside collapsible accordions', () => {
  for (const page of productPages.values()) {
    assert.doesNotMatch(page, /Verification register|Claims we will not make/);
    assert.match(page, /<section class="compliance-details-section\b[^"]*" id="compliance-section"/);
    assert.match(page, /<div class="compliance-accordion">\s*<details>/);
    assert.match(page, /Not yet reviewed by a named person/);
  }
});

test('the aloe listing publishes no medicinal or skin-tone claim in its own copy', () => {
  const forbidden = [/anti[-\s]?acne/i, /brighten/i, /whitening/i, /melanin/i, /oil control/i, /reduces spots/i];
  const ownCopy = [
    aloePage.match(/<title>([\s\S]*?)<\/title>/)[1],
    aloePage.match(/<h1>([\s\S]*?)<\/h1>/)[1],
    aloePage.match(/<meta name="description" content="([^"]*)"/)[1],
    aloePage.match(/<p class="tagline">([\s\S]*?)<\/p>/)[1]
  ].join(' ');
  for (const pattern of forbidden) {
    assert.doesNotMatch(ownCopy, pattern, `aloe page copy leaks a blocked claim: ${pattern}`);
  }
  assert.doesNotMatch(aloePage, /Anti Acne/);
});

test('the aloe page keeps real supplier facts and clearly labels construction sample pricing', () => {
  assert.match(aloePage, /100 g \/ 3\.5 oz/);
  assert.match(aloePage, /12 months/);
  assert.match(aloePage, /36 months/);
  assert.match(aloePage, /12000043973353662-WK-aloe-vera-soapX1/);
  assert.match(aloePage, /Construction sample pricing/);
  assert.doesNotMatch(aloePage, /£28\.30|£20\.73|save [£$]/i);
});

test('variant labels format priced and unpriced variants honestly', () => {
  assert.equal(variantLabel({ label: 'Pack of 1', price: null }), 'Pack of 1 — price on request');
  assert.equal(variantLabel({ label: 'Pack of 1', price: 12 }), 'Pack of 1');
  assert.equal(variantLabel('Plain label'), 'Plain label');
  assert.throws(() => variantLabel({ sku: 'x' }), /needs a label/);
  assert.match(aloePage, /data-variant-price="22"/);
});

test('products have individual, model-specific routes', () => {
  assert.equal(productPath(shopProduct), '/shop/turmeric-cleansing-soap/');
  assert.equal(productPath(affiliateProduct), '/discover/turmeric-cleansing-pads/');
  assert.equal(productPath(ashwagandhaProduct), '/shop/ashwagandha-with-black-pepper/');
});

test('the AURA cart button stores a browser-local item with construction sample pricing and no payment form', () => {
  const button = shopPage.match(/<button[^>]+data-add-to-cart[^>]*>/)?.[0];
  assert.ok(button, 'the AURA shop page needs an add-to-cart button');
  assert.doesNotMatch(button, /\bdisabled\b/);
  assert.match(button, /data-product-id="aliexpress-1005007532901889"/);
  assert.match(button, /data-product-price="9\.5"/);
  assert.match(shopPage, /\$9\.50/);
  assert.match(shopPage, /data-pdp-whatsapp-order[^>]*data-whatsapp-mode="order"/);
  assert.doesNotMatch(withoutHeaderSearch(shopPage), /<form\b|paymentIntent|stripe|paypal/i);
  assert.doesNotMatch(shopPage, /data-product-model="affiliate"/);
});

test('the affiliate action preserves the exact referral token and opens externally', () => {
  const action = affiliatePage.match(/<a class="button button-primary external-cta"[^>]+>/)?.[0];
  assert.ok(action);
  assert.ok(action.includes(`href="${escapeHtml(affiliateProduct.externalUrl)}"`));
  assert.match(action, /target="_blank"/);
  assert.match(action, /rel="sponsored noopener noreferrer"/);
  assert.match(action, /aria-describedby="offer-disclosure"/);
  assert.match(affiliatePage, /OPAAR may earn a commission if you buy through this link/);
});

test('affiliate pages never contain AURA purchase or quantity controls', () => {
  const main = affiliatePage.slice(affiliatePage.indexOf('<main'), affiliatePage.indexOf('</main>'));
  assert.doesNotMatch(main, /data-quantity-change|data-variant|button-closed|<form\b|\/checkout/);
  assert.match(affiliatePage, /Partner offer/);
  assert.match(affiliatePage, /No OPAAR cart or checkout/);
});

test('unpriced partner listings defer price to merchant and sample shop pieces never invent ratings or urgency', () => {
  assert.match(affiliatePage, /Price on CJ/);
  const unpricedShop = { ...clone(shopProduct), price: null, samplePricing: false };
  assert.match(renderDropshippingPage(unpricedShop), /Price on request/);
  for (const page of [shopPage, affiliatePage, ashwagandhaPage]) {
    assert.doesNotMatch(page, /\$0\b|schema\.org\/InStock|Limited Run|Verified Buyer|\d+ Reviews/);
  }
});

test('the template renders a price and keeps invoice confirmation before payment', () => {
  const product = { ...clone(shopProduct), price: 12.5, currency: 'USD', samplePricing: false };
  const page = renderDropshippingPage(product);
  assert.match(page, /\$12\.50/);
  assert.match(page, /Confirmed on invoice/);
  assert.match(page, /data-product-price="12\.5"/);
});

test('unknown supplier variants render a disabled single edition select', () => {
  const noVariant = { ...clone(shopProduct), variants: [] };
  const page = renderDropshippingPage(noVariant);
  assert.match(page, /<select id="product-variant" data-variant disabled>/);
  assert.match(page, /One edition/);
});

test('the shared template accepts confirmed variants and sample variant prices', () => {
  const product = { ...clone(shopProduct), variants: ['Small & simple', 'Large'] };
  const page = renderDropshippingPage(product);
  assert.match(page, /<select id="product-variant" data-variant>/);
  assert.match(page, /<option value="Small &amp; simple">Small &amp; simple<\/option>/);
  assert.match(page, /<option value="Large">Large<\/option>/);
});

test('use the correct template for each selling model', () => {
  assert.throws(() => renderAffiliatePage(shopProduct), /affiliate template/);
  assert.throws(() => renderDropshippingPage(affiliateProduct), /dropshipping template/);
});

test('supplier and selling model are independent', () => {
  const product = { ...clone(shopProduct), sourceName: 'Another supplier' };
  assert.match(renderDropshippingPage(product), /data-product-model="dropshipping"/);
  assert.match(renderDropshippingPage(product), /Another supplier/);
});

test('the gallery is labelled and has keyboard-operable thumbnail buttons with empty-mount fallback', () => {
  for (const [product, page] of productPages) {
    assert.match(page, /role="group" aria-label="Product gallery"/);
    assert.equal((page.match(/data-gallery-src=/g) || []).length, Math.min(3, product.images.length));
    assert.match(page, /aria-pressed="true"/);
    assert.match(page, /width="1200" height="1200"/);
    assert.match(page, /data-fallback-empty="true"/);
    assert.match(page, /<p class="image-caption" data-gallery-caption aria-live="polite">/);
  }
});

test('static HTML contains meaningful content and unique metadata before JavaScript', () => {
  for (const [product, page] of productPages) {
    assert.equal((page.match(/<h1>/g) || []).length, 1);
    assert.match(page, /<meta name="robots" content="noindex, follow">/);
    assert.match(page, /<meta name="description"/);
    assert.ok(page.includes(`<h1>${product.name}</h1>`));
    assert.ok(page.includes(escapeHtml(product.description)));
    assert.doesNotMatch(page, /react|tailwindcss.com|type="module"|<div id="root"/i);
  }
  assert.notEqual(shopPage.match(/<title>(.*?)<\/title>/)?.[1], affiliatePage.match(/<title>(.*?)<\/title>/)?.[1]);
});

test('collection pages keep the selling models separate', () => {
  const shop = renderCollection('dropshipping', products);
  const discover = renderCollection('affiliate', products);
  assert.ok(shop.includes(shopProduct.name));
  assert.ok(!shop.includes(affiliateProduct.name));
  assert.ok(discover.includes(affiliateProduct.name));
  assert.ok(!discover.includes(shopProduct.name));
  assert.ok(shop.includes(productPath(ashwagandhaProduct)));
  assert.match(shop, /href="\/shop\/herbal-botanicals\/"/);
  assert.match(shop, /Objects for a slower life/);
});

test('category pages show their room pieces (including construction samples across all six rooms)', () => {
  const herbal = renderCategoryPage(collections.find(item => item.slug === 'herbal-botanicals'), products);
  const showpieces = renderCategoryPage(collections.find(item => item.slug === 'showpieces'), products);
  const emptyShowpieces = renderCategoryPage(collections.find(item => item.slug === 'showpieces'), products.filter(p => !p.isPlaceholder));
  assert.match(herbal, /Ashwagandha with Black Pepper/);
  assert.match(herbal, /NABAT/);
  assert.doesNotMatch(herbal, /Turmeric Cleansing Soap/);
  assert.match(herbal, /3 pieces in this room/);
  assert.match(showpieces, /Showpieces/);
  assert.match(showpieces, /1 piece in this room/);
  assert.match(emptyShowpieces, /Pieces are being selected for this room/);
  assert.match(emptyShowpieces, /0 pieces in this room/);
  assert.match(showpieces, /href="\/shop\/"/);
  assert.equal((herbal.match(/<h1>/g) || []).length, 1);
});

test('related product areas stay inside the same purchase model', () => {
  const section = shopPage.split('class="related-section"')[1];
  assert.match(section, new RegExp(aloeProduct.name));
  assert.doesNotMatch(section, new RegExp(affiliateProduct.name));
  const second = { ...clone(shopProduct), id: 'another-shop-item', slug: 'another-shop-item', name: 'Another shop piece' };
  const page = renderDropshippingPage(shopProduct, [...products, second]);
  const related = page.split('class="related-section"')[1];
  assert.match(related, /Another shop piece/);
  assert.doesNotMatch(related, new RegExp(affiliateProduct.name));
});

test('text and attributes are escaped instead of injected as HTML', () => {
  assert.equal(escapeHtml('<script>"hello" & \'bye\'</script>'), '&lt;script&gt;&quot;hello&quot; &amp; &#39;bye&#39;&lt;/script&gt;');
  const product = { ...clone(shopProduct), name: '<script>alert(1)</script>' };
  const page = renderDropshippingPage(product);
  assert.doesNotMatch(page, /<script>alert\(1\)<\/script>/);
  assert.match(page, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('reject unsafe URL schemes, credentials, routes, and invalid prices', () => {
  for (const sourceUrl of ['javascript:alert(1)', 'http://example.com', 'https://user:password@example.com']) {
    assert.throws(() => validateProduct({ ...clone(shopProduct), sourceUrl }));
  }
  for (const slug of ['../checkout', 'x/y', 'Bad Slug', '<script>']) {
    assert.throws(() => validateProduct({ ...clone(shopProduct), slug }));
  }
  for (const price of [-1, NaN, Infinity]) {
    assert.throws(() => validateProduct({ ...clone(shopProduct), price }));
  }
  assert.throws(() => validateProduct({ ...clone(shopProduct), model: '__proto__' }));
});

test('external offers require a referral URL and a disclosure', () => {
  assert.throws(() => validateProduct({ ...clone(affiliateProduct), externalUrl: 'javascript:alert(1)' }));
  assert.throws(() => validateProduct({ ...clone(affiliateProduct), disclosure: '' }));
});

test('the product enhancement script uses the shared store and no network calls', async () => {
  const script = await readFile(new URL('../public/assets/product-pages.js', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|localStorage|sessionStorage|createOrder|\.submit\(/);
  assert.match(script, /window\.AuraStore\.addToCart/);
  assert.match(script, /selected/);
  assert.match(script, /Math\.max\(1, Math\.min\(10/);
  assert.doesNotMatch(script, /Ordering is not open/);
});

test('product pages emit canonical, Product/Breadcrumb/FAQPage JSON-LD, and omit offers when unpriced', () => {
  assert.ok(shopPage.includes(`<link rel="canonical" href="${resolveCanonicalUrl('/shop/turmeric-cleansing-soap/')}">`));
  assert.match(shopPage, /application\/ld\+json/);
  assert.match(shopPage, /"@type":"Product"/);
  assert.match(shopPage, /"@type":"BreadcrumbList"/);
  assert.match(shopPage, /"@type":"FAQPage"/);
  assert.match(shopPage, /Herbal Botanicals|Everyday Care/);
  assert.match(shopPage, /"@type":"Offer"/);
  assert.doesNotMatch(affiliatePage, /"@type":"Offer"/);
  assert.match(affiliatePage, /rel="sponsored noopener noreferrer"/);
  assert.match(shopPage, /property="og:image"/);
});

test('Ashwagandha preserves capsule identity, label amounts, and sample pricing honesty', () => {
  assert.equal(ashwagandhaProduct.price, 18);
  assert.equal(ashwagandhaProduct.samplePricing, true);
  assert.equal(ashwagandhaProduct.purchaseOwner, 'aura');
  assert.match(ashwagandhaPage, /60 capsules/);
  assert.match(ashwagandhaPage, /1,300 mg Withania somnifera root per 2 capsules/);
  assert.match(ashwagandhaPage, /10 mg Piper nigrum fruit per 2 capsules/);
  assert.match(ashwagandhaPage, /113 g[^<]*gross|Gross package weight[\s\S]*113 g/);
  assert.match(ashwagandhaPage, /not net powder weight/);
  assert.match(ashwagandhaPage, /Powder[^<]*conflicts/);
  assert.match(ashwagandhaPage, /data-add-to-cart/);
  assert.match(ashwagandhaPage, /Construction sample pricing/);
  assert.doesNotMatch(ashwagandhaPage, /\$15\.00|Inventory: 999|500 mg|brand[^<]*NOW|external-cta/);
});

test('supplement structured data parses cleanly with construction PreOrder offer and zero invented ratings', () => {
  const script = ashwagandhaPage.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const graph = JSON.parse(script);
  const product = graph.find(node => node['@type'] === 'Product');
  assert.equal(product.name, ashwagandhaProduct.name);
  assert.equal(product.sku, 'CJHP232030301AZ');
  assert.equal(product.url, resolveCanonicalUrl('/shop/ashwagandha-with-black-pepper/'));
  assert.equal(product.offers?.price, '18.00');
  assert.equal(product.offers?.availability, 'https://schema.org/OutOfStock');
  for (const key of ['brand', 'image', 'aggregateRating', 'review']) {
    assert.equal(Object.hasOwn(product, key), false, `Unexpected ${key} in supplement schema`);
  }
  assert.doesNotMatch(ashwagandhaPage, /property="og:image"/);
  assert.match(ashwagandhaPage, /<meta name="robots" content="noindex, follow">/);
});

test('styles include visible focus, responsive layouts, checkout and reduced motion', async () => {
  const css = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  assert.match(css, /:focus-visible/);
  assert.match(css, /max-width: 760px/);
  assert.match(css, /max-width: 480px/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.checkout-layout/);
  assert.match(css, /\.category-strip/);
  assert.match(css, /\.nav-panel-grouped/);
  assert.match(css, /\.primary-nav \{[^}]*justify-content: center/);
  assert.match(css, /\.nav-panel \{[^}]*left: 50%/);
  assert.doesNotMatch(css, /\.category-nav/);
});

test('the header is one row at every width, with one search control', async () => {
  const css = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  const chrome = await readFile(new URL('../templates/chrome.mjs', import.meta.url), 'utf8');
  const page = cartPage;

  // One row. The two-row header it replaced is gone rather than hidden.
  // (Media queries only adjust the row's height and gap; the rule itself is
  // written once, before the first breakpoint.)
  const base = css.split('@media')[0];
  assert.equal((base.match(/\.header-row \{/g) || []).length, 1);
  assert.match(base, /\.header-row \{[^}]*min-height: 92px/);
  assert.match(base, /\.header-row \{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  assert.doesNotMatch(css, /\.header-top\s*\{|\.header-bottom\s*\{/, 'a retired header row is still styled');
  assert.equal((page.match(/<div class="header-row">/g) || []).length, 1);
  assert.doesNotMatch(page, /header-top|header-bottom/);

  // Utilities are icons with a count chip; the label survives for the screen
  // reader once the row narrows below 1101px.
  assert.match(css, /\.utility-icon \{[^}]*display: inline-flex/);
  assert.match(css, /@media \(max-width: 1100px\) \{[\s\S]*?\.utility-label \{[^}]*clip: rect\(0, 0, 0, 0\)/);

  // Exactly one progressive search drawer serves every viewport width.
  assert.match(css, /\.nav-search__drawer \{/);
  assert.match(page, /<details class="nav-search">/);
  assert.match(page, /<form class="site-search" role="search" action="\/search\/" method="get">/);
  assert.doesNotMatch(page, /utility-search/);

  // Below 761 the sections live in a `<details>` panel: no duplicated nav
  // markup, no JavaScript needed to open it, no `:has()`.
  assert.match(chrome, /<details class="nav-toggle">\s*<summary aria-label="Menu">/);
  assert.match(css, /@media \(max-width: 760px\) \{[\s\S]*?\.nav-toggle \{ display: block; \}/);
  assert.match(css, /\.nav-toggle\[open\] ~ \.primary-nav \{ display: flex; \}/);
  assert.doesNotMatch(css, /:has\(/);
  assert.equal((page.match(/aria-label="Primary navigation"/g) || []).length, 1, 'the nav is duplicated for mobile');

  // 320px still fits cleanly with the single-image 1.5x Antique Gold lockup and accessible link label.
  assert.match(css, /@media \(max-width: 359px\) \{[\s\S]*?\.wordmark-text \{[^}]*clip: rect\(0, 0, 0, 0\)/);
  assert.match(page, /class="wordmark-lockup" src="\/assets\/brand\/opaar\/opaar-lockup-paper\.svg"/);
  assert.match(page, /aria-label="OPAAR home"/);
});

test('the menu stays small and every published link has a generated page', () => {
  // Four sections only. Categories and Discover are not destinations in their
  // own right; their pages are reachable once, inside the Shop panel.
  assert.equal(site.nav.length, 4, 'the primary menu is not exactly four top-level items');
  assert.deepEqual(site.nav.map(item => item.label), ['Shop', 'Perennis', 'Journal', 'About']);
  assert.deepEqual(site.nav.map(item => item.id), ['shop', 'perennis', 'journal', 'about']);
  assert.doesNotMatch(site.nav.map(item => item.label).join(' '), /Categories|Discover/);

  // Shop carries the browse links and then the six rooms, in collection order.
  const shopItem = site.nav.find(item => item.id === 'shop');
  assert.deepEqual(
    shopItem.children.map(child => child.href),
    ['/shop/', '/discover/', ...collections.map(collection => `/shop/${collection.slug}/`)]
  );
  assert.deepEqual([...new Set(shopItem.children.map(child => child.group))], ['Browse', 'Rooms']);
  assert.deepEqual(
    shopItem.children.filter(child => child.group === 'Rooms').map(child => child.label),
    collections.map(collection => collection.heading)
  );
  // Only Shop is grouped; the other three panels stay a flat list.
  for (const item of site.nav.filter(item => item.id !== 'shop')) {
    assert.ok((item.children || []).every(child => child.group === undefined), `${item.id} should not use panel groups`);
  }
  const routes = new Set([
    ...products.map(productPath),
    '/shop/',
    '/discover/',
    ...collections.map(collection => `/shop/${collection.slug}/`),
    ...sitePages.map(page => page.path)
  ]);
  const links = [
    ...site.nav.flatMap(item => [item.href, ...(item.children || []).map(child => child.href)]),
    ...site.footer.columns.flatMap(column => column.links.map(link => link.href))
  ];
  for (const href of new Set(links)) {
    assert.ok(routes.has(href), `no page is generated for ${href}`);
  }
});

test('every room appears once in the footer, from one source', async () => {
  const shopColumn = site.footer.columns.find(column => column.heading === 'Shop');
  assert.ok(shopColumn, 'the footer needs a Shop column');

  const roomPaths = collections.map(collection => `/shop/${collection.slug}/`);
  const shopHrefs = shopColumn.links.map(link => link.href);

  // Every room once, in collection order, with the partner hub closing the column.
  assert.deepEqual(
    shopHrefs.filter(href => href.startsWith('/shop/') && href !== '/shop/'),
    roomPaths
  );
  assert.equal(new Set(shopHrefs).size, shopHrefs.length, 'a footer link is listed twice');
  assert.equal(shopHrefs[shopHrefs.length - 1], '/discover/', 'partner offers close the column');

  // The rendered footer carries all six, whichever template drew it.
  for (const page of [shopPage, affiliatePage, checkoutPage, aloePage]) {
    const footer = page.slice(page.lastIndexOf('<footer'));
    for (const collection of collections) {
      assert.ok(
        footer.includes(`href="/shop/${collection.slug}/"`),
        `${collection.slug} is missing from the rendered footer`
      );
    }
  }

  // No third copy can drift back in. Since T4 there is no React footer to
  // check: the one shell in templates/chrome.mjs draws it, and the test above
  // asserts the shell reads site.json.
  const constants = await readFile(new URL('../constants.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(constants, /export const SHOP_ROOMS/, 'the room list must not be exported from constants.ts');
  const chrome = await readFile(new URL('../templates/chrome.mjs', import.meta.url), 'utf8');
  assert.match(chrome, /site\.footer|siteData\.footer|footer\.columns/, 'the shell must render the footer from site.json');
  assert.doesNotMatch(chrome, /SHOP_ROOMS|shop\/herbal-botanicals/, 'the shell must read the contract, not a room list');
});

test('one header and one footer come from the site contract', () => {
  for (const page of [shopPage, affiliatePage, checkoutPage]) {
    assert.match(page, /<form class="site-search" role="search" action="\/search\/" method="get">/);
    assert.match(page, /aria-label="Primary navigation"/);
    assert.match(page, /href="\/perennis\/books\/"/);
    assert.match(page, /href="\/journal\/"/);
    assert.match(page, /href="\/policies\/privacy\/"/);
    assert.match(page, /data-cart-count/);
    assert.match(page, /href="\/account\/"/);
    assert.match(page, /class="nav-panel/);
    // The menu sits in the middle of the header. Every shop category is a
    // submenu item under Shop, in a "Rooms" column beside the browse links.
    for (const collection of collections) {
      assert.match(page, new RegExp(`href="\\/shop\\/${collection.slug}\\/">`));
    }
    assert.match(page, /<span>Shop<\/span>/);
    assert.match(page, /class="nav-panel nav-panel-grouped"/);
    assert.match(page, /<span class="nav-group-label">Browse<\/span>/);
    assert.match(page, /<span class="nav-group-label">Rooms<\/span>/);
    assert.equal((page.match(/<span>Categories<\/span>/g) || []).length, 0);
    // Four top-level groups: one summary per section, no orphaned Categories tab.
    assert.equal((page.match(/<summary[^>]*><span>/g) || []).length, 4);
    assert.doesNotMatch(page, /class="category-nav"/);
    assert.doesNotMatch(page, /shop\/sacred-sound\//);
    assert.match(page, /Sacred Sound/);
    assert.equal((page.match(/<header class="site-header">/g) || []).length, 1);
    assert.equal((page.match(/<footer class="site-footer\b/g) || []).length, 1);
  }
});

test('every static page renders one heading and its own metadata', () => {
  for (const page of sitePages) {
    const html = renderStaticPage(page);
    assert.equal((html.match(/<h1>/g) || []).length, 1, `${page.path} needs exactly one h1`);
    assert.match(html, /<meta name="robots" content="noindex, follow">/);
    assert.ok(html.includes(escapeHtml(page.heading)));
    assert.ok(html.includes(escapeHtml(page.description)));
    assert.doesNotMatch(html, /href="\/templates\//);
  }
});

test('static page routes and required copy are validated', () => {
  assert.throws(() => renderStaticPage({ ...sitePages[0], path: '/Bad Path/' }), /Invalid static page path/);
  assert.throws(() => renderStaticPage({ ...sitePages[0], heading: '' }), /needs a title/);
});

test('only products owned by AURA receive an add-to-cart control', () => {
  assert.match(shopPage, /data-add-to-cart/);
  assert.doesNotMatch(affiliatePage, /data-add-to-cart/);
  const partnerOwned = { ...clone(shopProduct), purchaseOwner: 'partner' };
  assert.doesNotMatch(renderDropshippingPage(partnerOwned), /data-add-to-cart/);
  assert.match(renderDropshippingPage(partnerOwned), /Ask about this piece/);
});

test('both selling models can save an item to the wishlist without buying it', () => {
  for (const page of [shopPage, affiliatePage]) {
    assert.match(page, /data-wishlist-toggle="/);
    assert.match(page, /aria-pressed="false"/);
    assert.match(page, /Save to wishlist/);
  }
});

test('the shared store loads before the chrome, then the page island and editorial enhancements', () => {
  const scripts = page => [...page.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(match => match[1]);
  assert.deepEqual(scripts(shopPage), ['/assets/cart.js', '/assets/site.js', '/assets/product-pages.js', '/assets/v2-editorial.js']);
  assert.deepEqual(scripts(cartPage), ['/assets/cart.js', '/assets/site.js', '/assets/cart-page.js', '/assets/v2-editorial.js']);
  assert.deepEqual(scripts(checkoutPage), ['/assets/cart.js', '/assets/site.js', '/assets/checkout-page.js', '/assets/v2-editorial.js']);
  assert.deepEqual(scripts(accountPage), ['/assets/cart.js', '/assets/site.js', '/assets/account-page.js', '/assets/v2-editorial.js']);
  assert.deepEqual(scripts(newsletterPage), ['/assets/cart.js', '/assets/site.js', '/assets/newsletter-page.js', '/assets/v2-editorial.js']);
});

test('the cart shell links to checkout and keeps no payment form', () => {
  assert.match(cartPage, /data-cart-items/);
  assert.match(cartPage, /data-cart-status role="status" aria-live="polite"/);
  assert.match(cartPage, /data-cart-subtotal/);
  assert.match(cartPage, /data-cart-price-note/);
  assert.match(cartPage, /href="\/checkout\/"/);
  assert.match(cartPage, /<noscript>/);
  assert.doesNotMatch(withoutHeaderSearch(cartPage), /<form\b|stripe|paypal|paymentIntent/i);
});

test('checkout renders an invoice form, not a card payment form', () => {
  assert.match(checkoutPage, /<form class="checkout-form" data-checkout-form>/);
  for (const field of ['name', 'email', 'country', 'city', 'address', 'postcode', 'notes', 'consent']) {
    assert.match(checkoutPage, new RegExp(`name="${field}"`));
  }
  assert.match(checkoutPage, /data-checkout-items/);
  assert.match(checkoutPage, /data-checkout-confirmation/);
  assert.match(checkoutPage, /Request invoice/);
  assert.doesNotMatch(checkoutPage, /<input[^>]*(?:cc-number|cvc|card_number|expiry|security.code|card number)[^>]*/i);
});

test('checkout script records a local request, clears the cart and never calls a network', async () => {
  const script = await readFile(new URL('../public/assets/checkout-page.js', import.meta.url), 'utf8');
  assert.match(script, /window\.AuraStore\.saveOrder/);
  assert.match(script, /window\.AuraStore\.clearCart/);
  assert.match(script, /preventDefault/);
  assert.match(script, /data-checkout-reference/);
  assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|stripe|paypal|paymentIntent|cc-number/i);
});

test('account renders local invoice requests and can remove them', async () => {
  const script = await readFile(new URL('../public/assets/account-page.js', import.meta.url), 'utf8');
  assert.match(accountPage, /data-account-orders/);
  assert.match(accountPage, /data-account-empty/);
  assert.match(script, /window\.AuraStore\.getOrders/);
  assert.match(script, /window\.AuraStore\.removeOrder/);
  assert.match(script, /Invoice requested/);
  assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|stripe|paypal/i);
});

test('newsletter stores a preference in the browser and explains that nothing is sent', async () => {
  const script = await readFile(new URL('../public/assets/newsletter-page.js', import.meta.url), 'utf8');
  assert.match(newsletterPage, /data-newsletter-form/);
  assert.match(newsletterPage, /data-newsletter-status/);
  assert.match(script, /window\.AuraStore\.saveNewsletter/);
  assert.match(script, /window\.AuraStore\.getNewsletter/);
  assert.match(script, /nothing has been sent/i);
  assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|stripe|paypal/i);
});

/**
 * Every TypeScript file still in the app: the root entries, `components/` and
 * `services/`. After T4 that is the local admin panel and the code it needs,
 * none of which renders a customer page.
 */
async function typescriptSources() {
  const files = (await readdir(new URL('../', import.meta.url))).filter(name => /\.(ts|tsx)$/.test(name));
  for (const dir of ['components', 'services']) {
    for (const name of await readdir(new URL(`../${dir}/`, import.meta.url))) {
      if (/\.(ts|tsx)$/.test(name)) files.push(`${dir}/${name}`);
    }
  }
  return files;
}

/** Comments explain what is gone; assertions are about code. */
const withoutComments = source => source
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

test('there is one cart store, and it is the static one', async () => {
  const cart = await readFile(new URL('../public/assets/cart.js', import.meta.url), 'utf8');

  // The keys and the item shape every generated page reads.
  assert.ok(cart.includes("var CART_KEY = 'aura_cart_v1';"));
  assert.ok(cart.includes("var WISHLIST_KEY = 'aura_wishlist_v1';"));
  assert.ok(cart.includes("var ORDER_KEY = 'aura_order_requests_v1';"));
  assert.match(cart, /product: item\.product/);
  assert.match(cart, /quantity: clamp\(item\.quantity, 1, 99\)/);
  assert.match(cart, /selectedVariant: item\.selectedVariant/);
  assert.match(cart, /aura_wishlist_updated/);
  assert.doesNotMatch(cart, /fetch\(|XMLHttpRequest|stripe|paypal/i);

  // T4 retired the React shell, which used to keep a second cart in
  // services/commerce.ts. Nothing left in TypeScript may own the cart key:
  // two writers on one key is how a cart silently loses an item.
  for (const file of await typescriptSources()) {
    const code = withoutComments(await readFile(new URL(`../${file}`, import.meta.url), 'utf8'));
    assert.doesNotMatch(code, /aura_cart_v1|CART_KEY/, `${file} still owns a cart`);
  }

  // The wishlist contract stayed with the panel's store service, which is the
  // one place that still writes it besides cart.js.
  const store = await readFile(new URL('../services/storeService.ts', import.meta.url), 'utf8');
  assert.match(store, /WISHLIST: 'aura_wishlist_v1'/);
  assert.match(store, /aura_wishlist_updated/);

  // And the admin panel is not a page: no build, no route, nothing in public/.
  assert.equal(existsSync(new URL('../public/admin.html', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/assets/admin.js', import.meta.url)), false);

  // The scripts agree: one build, no storefront dev server, one admin entry.
  const pkg = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.match(pkg.scripts.build, /build:templates[\s\S]*copy-site\.mjs/, 'the build is generate-then-copy');
  assert.match(pkg.scripts['build:templates'], /generate-product-pages\.mjs/);
  assert.doesNotMatch(pkg.scripts.build, /vite build/, 'the storefront is not bundled');
  assert.match(pkg.scripts['dev:admin'], /vite/);
  /* The dev entry point may be the Vite static server (what AI Studio boots)
     or the Node preview; the shipped pages are built by copy-site either way.
     What must never come back is a bundled storefront: `build` stays generate-
     then-copy, so no React is compiled into the pages customers receive. */
  assert.match(pkg.scripts.dev, /preview-products\.mjs|vite/, 'dev serves the static site');
  assert.equal(pkg.scripts.preview, undefined, 'vite preview would serve a bundle that is not built');
  assert.equal(pkg.scripts.predev, undefined);
});

test('the wishlist page joins saved ids to a public catalogue and degrades honestly', async () => {
  const script = await readFile(new URL('../public/assets/wishlist-page.js', import.meta.url), 'utf8');
  assert.match(script, /\/assets\/catalogue\.json/);
  assert.match(script, /getWishlistIds/);
  assert.match(script, /No longer listed on this site/);
  assert.match(script, /Price on request/);
  assert.doesNotMatch(script, /createOrder|stripe|paypal/i);
});

test('the browser store treats a null price as pending, never as zero', async () => {
  const script = await readFile(new URL('../public/assets/cart.js', import.meta.url), 'utf8');
  const memory = new Map();
  const fakeWindow = {
    localStorage: {
      getItem: key => (memory.has(key) ? memory.get(key) : null),
      setItem: (key, value) => memory.set(key, String(value)),
      removeItem: key => memory.delete(key)
    },
    dispatchEvent: () => true
  };
  new Function('window', script)(fakeWindow);
  const store = fakeWindow.AuraStore;
  assert.ok(store, 'cart.js must expose AuraStore');

  const unpriced = { id: 'pending', name: 'Pending', slug: 'pending', price: null, currency: 'USD', category: 'Test', imageUrl: '/assets/products/photography-pending.svg' };
  const priced = { id: 'priced', name: 'Priced', slug: 'priced', price: 10, currency: 'USD', category: 'Test', imageUrl: '/assets/products/photography-pending.svg' };

  store.addToCart(unpriced, 2);
  assert.equal(store.cartCount(), 2);
  assert.equal(store.cartSubtotal(), 0);
  assert.equal(store.hasPendingPrice(), true);
  assert.deepEqual(Object.keys(JSON.parse(memory.get('aura_cart_v1'))[0]).sort(), ['product', 'quantity']);

  store.addToCart(priced, 1);
  assert.equal(store.cartSubtotal(), 10);
  assert.equal(store.hasPendingPrice(), true);

  store.clearCart();
  store.addToCart(priced, 1);
  assert.equal(store.cartSubtotal(), 10);
  assert.equal(store.hasPendingPrice(), false);

  assert.equal(store.toggleWishlist('priced'), true);
  assert.equal(store.isWishlisted('priced'), true);
  assert.deepEqual(JSON.parse(memory.get('aura_wishlist_v1')), ['priced']);
  store.removeFromWishlist('priced');
  assert.deepEqual(store.getWishlistIds(), []);
});

test('the browser store keeps invoice requests and newsletter preferences locally', async () => {
  const script = await readFile(new URL('../public/assets/cart.js', import.meta.url), 'utf8');
  const memory = new Map();
  const fakeWindow = {
    localStorage: {
      getItem: key => (memory.has(key) ? memory.get(key) : null),
      setItem: (key, value) => memory.set(key, String(value)),
      removeItem: key => memory.delete(key)
    },
    dispatchEvent: () => true
  };
  new Function('window', script)(fakeWindow);
  const store = fakeWindow.AuraStore;

  store.saveOrder({ reference: 'AURA-1', items: [], subtotal: null });
  assert.equal(store.getOrders().length, 1);
  assert.equal(store.getOrders()[0].reference, 'AURA-1');
  store.removeOrder('AURA-1');
  assert.equal(store.getOrders().length, 0);

  store.saveNewsletter('reader@example.com');
  assert.equal(store.getNewsletter().email, 'reader@example.com');
  store.removeNewsletter();
  assert.equal(store.getNewsletter(), null);
});

test('the cart and the invoice form never format a missing price as a number', async () => {
  // Three pages show a price, and all three use the same guard. `Number(null)`
  // is 0, so a missing price has to be tested for rather than coerced.
  const sources = {};
  for (const file of ['cart.js', 'cart-page.js', 'checkout-page.js']) {
    sources[file] = await readFile(new URL(`../public/assets/${file}`, import.meta.url), 'utf8');
    assert.match(sources[file], /function priceOf\(value\)/, `${file} must own a price guard`);
    assert.match(sources[file], /return Number\.isFinite\(number\) \? number : NaN;/, `${file} must return NaN, not 0`);
    assert.doesNotMatch(sources[file], /Number\(\s*(item\.)?product\.price\s*\)/, `${file} coerces the price instead of testing it`);
  }

  // The store answers the question the pages ask.
  assert.match(sources['cart.js'], /return !Number\.isFinite\(priceOf\(item\.product\.price\)\);/);

  // Rendering: an unpriced piece is "Price on request", and the invoice line
  // says what happens next instead of inventing a total.
  assert.match(sources['cart-page.js'], /: 'Price on request';/);
  assert.match(sources['checkout-page.js'], /: 'Price on request';/);
  assert.match(sources['checkout-page.js'], /subtotal: window\.AuraStore\.hasPendingPrice\(\) \? null : window\.AuraStore\.cartSubtotal\(\)/);
  assert.match(sources['checkout-page.js'], /priceOnRequest: window\.AuraStore\.hasPendingPrice\(\)/);

  // No currency is printed for a price that does not exist.
  for (const file of ['cart-page.js', 'checkout-page.js']) {
    assert.match(sources[file], /var priced = Number\.isFinite\(price\);/);
  }
});

test('the homepage room index lists every room once, from the shop data', async () => {
  const source = await readFile(new URL('../templates/home-page.mjs', import.meta.url), 'utf8');

  // One data source: the same file the generator builds the room pages from.
  assert.match(source, /collections/);
  assert.equal((source.match(/collections\.map/g) || []).length, 1, 'the room list should be mapped once');
  assert.doesNotMatch(source, /collections\.(filter|slice|splice)/, 'every room should appear, exactly once');
  // The destination is built from the same slug that generates the page.
  assert.match(source, /href="\/shop\/\$\{escapeHtml\(room\.slug\)\}\/"/);

  const page = renderHomePage(products);
  assert.equal((page.match(/class="room-index__item"/g) || []).length, collections.length);
  const roomPositions = collections.map(collection => page.indexOf(`href="/shop/${collection.slug}/"`));
  assert.ok(roomPositions.every(position => position > 0), 'a room is missing from the index');
  assert.deepEqual([...roomPositions].sort((a, b) => a - b), roomPositions, 'the index should follow collections.json order');

  // The whole card is the link, and the number is decoration rather than text.
  assert.match(page, /<a class="room-index__item" href="\/shop\/[^"]+\/">/);
  assert.match(page, /<span class="room-index__number" aria-hidden="true">01<\/span>/);

  // No invented commerce language or figures.
  assert.doesNotMatch(page, /rating|customer review|bestsell|best-sell|in stock|sold out|%\s*off/i);

  // The index lists the same rooms, in the same order, as the Shop menu.
  const shopItem = site.nav.find(item => item.id === 'shop');
  const navRoomPaths = shopItem.children.filter(child => child.group === 'Rooms').map(child => child.href);
  const roomPaths = collections.map(collection => `/shop/${collection.slug}/`);
  assert.deepEqual(roomPaths, navRoomPaths, 'the room index and the Shop menu should agree');
  assert.equal(new Set(roomPaths).size, roomPaths.length, 'two rooms share a destination');
});

/* The React navbar test is gone with Navbar.tsx: the generated header and the
   Shop menu both read data/site.json, and the contract test above already
   asserts that every room appears in the footer, the nav and collections.json
   in the same order. Re-asserting it against a retired component would only
   have kept the file alive. */

/* ── T3: the homepage, generated at / ──────────────────────────────────────── */

const homePage = renderHomePage(products);

test('the homepage is one static document, and its sections read in order', () => {
  assert.equal((homePage.match(/<h1/g) || []).length, 1, 'the homepage has exactly one h1');
  assert.match(homePage, /<h1 id="home-heading" class="home-hero__title">A world of<br><em><span class="gold">conscious<\/span> living\.<\/em><\/h1>/);

  // Hero, shelf, rooms, monograph (ending on the Journal plate), letter - in
  // that order. The letter is the last band before the footer (D-041).
  const order = ['class="home-hero"', 'id="featured"', 'id="rooms"', 'id="botanicals"', 'archipelago-block--journal', 'id="letter"'].map(marker => homePage.indexOf(marker));
  assert.ok(order.every(index => index > 0), 'a section is missing');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the sections are out of order');

  // The neem leaf sits inside the Rooms section, emerging cleanly from the left edge;
  // the 3rd turmeric leaf is removed; the beehive cutout sits inside the grounded Materia Medica header;
  // and the moringa leaf anchors the top-left outer corner of #letter.
  const neem = homePage.indexOf('corner-foliage--neem-head');
  assert.ok(neem > homePage.indexOf('id="rooms"'), 'the neem is inside the rooms section');
  assert.ok(neem < homePage.indexOf('id="botanicals"'), 'the neem is before the monograph');
  const beehive = homePage.indexOf('corner-foliage--beehive-tr');
  assert.ok(beehive > homePage.indexOf('class="monograph-head monograph-head--photo"'), 'the beehive sits inside the grounded monograph header');
  assert.ok(beehive < homePage.indexOf('archipelago-block--journal'), 'the beehive anchors top of monograph');
  assert.match(homePage, /corner-honey-hive\.webp"[^>]*width="1200" height="896"/, 'the honey tree beehive carries updated intrinsic dimensions');
  assert.match(homePage, /src="\/assets\/botanicals\/monograph-apiary-garden\.jpg"/, 'the monograph header carries the apiary garden backdrop');
  assert.match(homePage, /<div class="monograph-head__actions">\s*<a class="button button-secondary button-small button-inline" href="\/journal\/">Read the Journal/, 'the monograph header offers an outline button to the journal');
  const titlePos = homePage.indexOf('id="monograph-heading"');
  const notePos = homePage.indexOf('monograph-head__note');
  const ctaPos = homePage.indexOf('class="monograph-head__actions"');
  assert.ok(titlePos < notePos && notePos < ctaPos, 'the descriptive note sits directly under the Materia Medica title and above the Journal button');
  const moringa = homePage.indexOf('corner-foliage--moringa-letter');
  assert.ok(moringa > homePage.indexOf('id="letter"'), 'the moringa leaf sits inside the letter section');
  assert.doesNotMatch(homePage, /corner-foliage--moringa-bl/, 'the moringa leaf moved out of the monograph bottom');
  assert.doesNotMatch(homePage, /corner-foliage--neem-tl/), 'the old header neem is removed';
  assert.doesNotMatch(homePage, /corner-foliage--turmeric-tr/), 'the 3rd turmeric corner leaf is removed';
  assert.doesNotMatch(homePage, /monograph-bridge/), 'the bridge is removed';

  // Ecology overlay precedes journal plate in the Archipelago upper band.
  assert.ok(homePage.indexOf('class="archipelago-overlay"') < homePage.indexOf('class="journal-plate"'));

  // The letter is the same form contract as /newsletter/, loaded once, and it
  // stays quiet at rest so the band does not open on a status message.
  assert.equal((homePage.match(/<script src="\/assets\/newsletter-page\.js" defer><\/script>/g) || []).length, 1, 'the newsletter script should load once');
  assert.match(homePage, /<form class="newsletter-form" data-newsletter-form data-newsletter-quiet>/);
  assert.match(homePage, /<section id="letter" class="home-section home-letter" aria-labelledby="letter-heading">/);

  // Four pieces on the front shelf starting with NABAT, matching the 4-column desktop row.
  assert.equal((homePage.match(/class="feature-card"/g) || []).length, 4, 'the front shelf holds four pieces');
  const shelfHrefs = [...homePage.matchAll(/class="feature-card__mount" href="([^"]+)"/g)].map(([, href]) => href);
  assert.equal(shelfHrefs[0], '/shop/nabat/', 'NABAT leads the featured shelf first');
  const listedPaths = new Set(products.map(product => `/${product.model === 'affiliate' ? 'discover' : 'shop'}/${product.slug}/`));
  for (const href of shelfHrefs) {
    assert.ok(listedPaths.has(href), `${href} is not a listed piece`);
  }

  // The standfirst counts the featured folios and the catalogue, so neither can drift.
  const shelf = (homePage.match(/class="feature-card"/g) || []).length;
  assert.ok(homePage.includes(
    `${shelf} featured folios from ${products.length} listed pieces.`
  ), 'the standfirst must agree with the shelf and the catalogue');
  assert.match(homePage, /class="feature-card__photo" src="\/assets\/products\/nabat-botanical-oil-moss-800\.jpg"/, 'NABAT uses Green Moss bottle photography on Moss homepage');
  assert.match(homePage, /class="feature-card__photo" src="\/assets\/products\/aliexpress-turmeric-soap-800\.jpg"/, 'Turmeric soap displays real product photography on homepage');

  // Each card states the piece: one factual line, one format, then the price.
  // The shop-state badge that used to sit here is gone (D-040).
  assert.equal((homePage.match(/class="feature-card__line"/g) || []).length, shelf);
  assert.equal((homePage.match(/class="feature-card__format"/g) || []).length, shelf);
  assert.doesNotMatch(homePage, /feature-card__meta|Preview &middot; ordering not open|referral pending/);
  const productByPath = new Map(products.map(product => [
    `/${product.model === 'affiliate' ? 'discover' : 'shop'}/${product.slug}/`,
    product
  ]));
  for (const [, href] of homePage.matchAll(/<h3><a href="([^"]+)">/g)) {
    const product = productByPath.get(href);
    if (!product) continue;
    if (product.cardLine) assert.ok(homePage.includes(escapeHtml(product.cardLine)), `${product.slug} is missing its card line`);
    if (product.format) assert.ok(homePage.includes(escapeHtml(product.format)), `${product.slug} is missing its format`);
  }

  // All 6 studio room medallions render cleanly in collections order.
  assert.equal(
    (homePage.match(/class="room-index__figure"/g) || []).length,
    collections.length,
    'every room renders a studio medallion'
  );

  // Unpriced partner item keeps 'Price on request', and priced shelf items keep zero fake sales urgency.
  for (const product of products.filter(item => !Number.isFinite(item.price))) {
    assert.ok(homePage.includes('Price on request'), 'a price-less piece must say price on request');
  }
  assert.doesNotMatch(homePage, /customer review|best ?sell|in stock|% off/i);

  // Static: no hydration, no React, no Tailwind utilities carried over.
  assert.doesNotMatch(homePage, /id="root"|index\.tsx|type="module"|<script type="module"/);
  assert.doesNotMatch(homePage, /class="[^"]*\b[a-z-]+:(hover|focus|md|lg|sm|group-hover)/);
  assert.doesNotMatch(homePage, /aria-current="page"/, 'the homepage is not a section');
});

test('the hero is preloaded on the homepage and nowhere else', () => {
  assert.match(homePage, /<link rel="preload" as="image" href="\/assets\/brand\/hero-opar\.avif" type="image\/avif" fetchpriority="high">/);
  assert.ok(homePage.indexOf('rel="preload"') < homePage.indexOf('rel="stylesheet" href="/assets/product-pages.css"'),
    'the preload must be discovered before the stylesheet');
  // The modern sources, tried in order; a browser that supports neither falls
  // through to the JPG.
  assert.match(homePage, /<source type="image\/avif" srcset="\/assets\/brand\/hero-opar\.avif">/);
  assert.match(homePage, /<source type="image\/webp" srcset="\/assets\/brand\/hero-opar\.webp">/);
  // Explicit dimensions, so the photograph cannot shift the layout when it lands.
  assert.match(homePage, /<img src="\/assets\/brand\/hero-opar\.jpg" alt="" width="1920" height="1080" fetchpriority="high" decoding="async">/);
  for (const page of [shopPage, affiliatePage, checkoutPage, cartPage, newsletterPage]) {
    assert.doesNotMatch(page, /rel="preload"/, 'only the homepage preloads an image');
  }
});

test('every image the homepage references is a real file', () => {
  const sources = [
    ...homePage.matchAll(/<img src="(\/assets\/[^"]+)"/g),
    ...homePage.matchAll(/srcset="(\/assets\/[^"]+)"/g)
  ].map(match => match[1]);
  // A piece with no photograph gets an empty mount, never a placeholder graphic:
  // the grey "photography pending" tile read as a broken shop.
  assert.doesNotMatch(homePage, /photography-pending\.svg|cleansing-pads-placeholder\.svg/);
  assert.ok(sources.length >= 1, 'the hero photograph');
  for (const source of sources) {
    assert.ok(existsSync(new URL(`../public${source}`, import.meta.url)), `${source} is referenced but missing`);
  }
});

test('every section background the homepage CSS references is a real file', () => {
  const css = readFileSync(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  const urls = [...css.matchAll(/url\("(\/assets\/[^"]+)"\)/g)].map(match => match[1]);
  // bg-featured, bg-rooms, newsletter-soil, and footer-roots each carry avif, webp, jpg fallback.
  assert.ok(urls.length >= 12, 'all section backgrounds carry a modern pair and a fallback');
  assert.ok(urls.includes('/assets/brand/footer-roots.avif'), 'site footer carries subterranean germination avif background');
  for (const url of urls) {
    assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), `${url} is referenced in CSS but missing`);
  }
  const preview = readFileSync(new URL('../public/brand-preview/index.html', import.meta.url), 'utf8');
  assert.ok(!preview.includes('id="footer-comparison"'), 'temporary footer comparison block is retired');
  assert.ok(!preview.includes('corner-foliage--footer-roots') && !existsSync(new URL('../public/assets/botanicals/corner-roots.webp', import.meta.url)),
    'temporary footer Option B cutout is retired cleanly');
});

test('the journal plate is the second movement of the archipelago', () => {
  const journal = site.nav.find(item => item.id === 'journal');
  const columns = journal.children.filter(child => child.href !== journal.href);

  // It follows the monograph's last plate, on the same ground, and it is the
  // frame the writing will be filed under - not a set of invented articles.
  const start = homePage.indexOf('class="archipelago-block');
  // Prefix only: the reversed plate carries a second class after it.
  assert.ok(homePage.indexOf('class="journal-plate"') > homePage.lastIndexOf('class="editorial-spread'),
    'the journal plate must close the monograph');
  assert.ok(homePage.slice(start, homePage.indexOf('</main>')).includes('class="journal-plate"'),
    'the journal plate must sit on the archipelago ground');

  const indexStart = homePage.indexOf('class="journal-index"');
  const index = homePage.slice(indexStart, homePage.indexOf('</ul>', indexStart));
  assert.equal((index.match(/class="journal-index__column"/g) || []).length, columns.length,
    'one column per journal category');
  for (const column of columns) {
    assert.ok(index.includes(`href="${column.href}"`), `${column.href} is not in the index`);
    assert.ok(existsSync(new URL(`../public${column.href}index.html`, import.meta.url)),
      `${column.href} has no generated page`);
    const page = sitePages.find(item => item.path === column.href);
    assert.ok(page, `${column.href} has no page record`);
    // The line is the page's own meta description, escaped for the document.
    assert.ok(index.includes(escapeHtml(page.description)),
      `${column.href} must carry its own description`);
  }

  // One way into the listing itself, and no article furniture before articles exist.
  assert.ok(homePage.includes(`<a class="journal-plate__all" href="${journal.href}">All writing`),
    'the journal root needs one link');
  assert.doesNotMatch(index, /class="(journal-entry|article-card|post-card)/,
    'the frame must not invent articles');
});

test('the homepage is `/`, generated, and listed once', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const marker of ['class="home-hero"', 'id="featured"', 'id="rooms"']) {
    assert.ok(html.includes(marker), `${marker} is not in the generated file`);
  }
  // The launch switch follows the origin: noindex without one, and never a
  // canonical that a search engine cannot resolve.
  const canonical = html.match(/<link rel="canonical" href="([^"]*)">/)?.[1];
  const { launch, hasPlaceholderContact } = await import('../templates/launch.mjs');
  if (launch.indexing) {
    assert.ok(canonical?.startsWith('https://'), `canonical must be absolute in launch mode, got ${canonical}`);
    const expected = hasPlaceholderContact() ? 'noindex, follow' : 'index, follow';
    assert.ok(html.includes(`<meta name="robots" content="${expected}">`), `launch mode should render ${expected}`);
  } else {
    assert.equal(canonical, '/');
    assert.match(html, /<meta name="robots" content="noindex, follow">/);
  }
  // And it is a generated document, not the React shell it replaced.
  assert.doesNotMatch(html, /id="root"|assets\/index-[A-Za-z0-9_-]+\.js/);

  const sitemap = await readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const loc = path => (launch.indexing ? `${launch.origin}${path}` : path);
  const escapeRe = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!launch.indexing || !hasPlaceholderContact()) {
    assert.equal((sitemap.match(new RegExp(`<loc>${escapeRe(loc('/'))}</loc>`, 'g')) || []).length, 1, 'the homepage is in the sitemap exactly once');
    assert.ok(sitemap.indexOf(`<loc>${loc('/')}</loc>`) < sitemap.indexOf(`<loc>${loc('/shop/')}</loc>`), 'the homepage opens the sitemap');
  }
  assert.doesNotMatch(sitemap, /home-preview/, 'the T3 trial route is gone');

  const searchIndex = await readFile(new URL('../public/assets/search-index.json', import.meta.url), 'utf8');
  const entries = JSON.parse(searchIndex);
  assert.equal(entries.filter(entry => entry.href === '/').length, 1, 'search offers the homepage once');
  assert.ok(!searchIndex.includes('home-preview'));

  for (const page of [shopPage, affiliatePage, aloePage, checkoutPage, cartPage, newsletterPage]) {
    assert.doesNotMatch(page, /home-preview/, 'nothing may still link to the trial route');
  }

  // The trial route and its directory are gone, not merely unlinked.
  assert.equal(existsSync(new URL('../public/home-preview', import.meta.url)), false);

  // The generator builds `/` first and resolves links to it like any other page.
  const generator = await readFile(new URL('../scripts/generate-product-pages.mjs', import.meta.url), 'utf8');
  assert.match(generator, /const pages = \[\s*\{ path: '\/', html: renderHomePage\(products\) \},/);
  assert.doesNotMatch(generator, /if \(href === '\/' \|\| /, 'the link validator must not skip `/` any more');
});

test('the hero grain and scrims have one value across both stylesheets', async () => {
  const block = (css, selector) => {
    const match = css.match(new RegExp(`\\n${selector.replace(/\./g, '\\.')} \\{([\\s\\S]*?)\\n\\}`));
    assert.ok(match, `${selector} is missing`);
    return match[1];
  };
  const background = css => {
    const match = css.match(/background-image:\s*([\s\S]*?);/);
    assert.ok(match, 'no background-image');
    return match[1].replace(/\s+/g, ' ').trim();
  };

  const canonical = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  const legacy = await readFile(new URL('../index.css', import.meta.url), 'utf8');
  for (const selector of ['.grain', '.hero-scrim-top', '.hero-scrim-base']) {
    assert.equal(
      background(block(canonical, selector)),
      background(block(legacy, selector)),
      `${selector} differs between the generated pages and the React shell`
    );
  }
});

test('Unit 1.1: product photographs obey one paper mount rule without shadows, radii, or crop', async () => {
  const css = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  const marker = '/* ── The mount rule (Phase 1.1 / D-045)';
  const start = css.indexOf(marker);
  assert.ok(start > 0, 'Unit 1.1 mount rule block is missing');
  const section = css.slice(start, css.indexOf('.product-layout {', start));
  const codeOnly = section.replace(/\/\*[\s\S]*?\*\//g, '');

  assert.equal((css.match(/\.product-mount,/g) || []).length, 1, 'the mount rule is written in one place');
  for (const selector of ['.product-mount', '.main-image', '.card-image', '.thumbnail', '.commerce-thumb']) {
    assert.match(codeOnly, new RegExp(selector.replace(/\./g, '\\.')), `${selector} missing from mount rule`);
  }
  assert.match(codeOnly, /background:\s*var\(--paper-canvas\);/);
  assert.match(codeOnly, /background-image:\s*none;/);
  assert.match(codeOnly, /border:\s*1px solid var\(--line\);/);
  assert.match(codeOnly, /border-radius:\s*0;/);
  assert.match(codeOnly, /box-shadow:\s*none;/);
  assert.match(codeOnly, /aspect-ratio:\s*4 \/ 5;/);
  assert.match(codeOnly, /\.product-mount--square,\s*\.thumbnail\s*\{[^}]*aspect-ratio:\s*1 \/ 1;/);
  assert.match(codeOnly, /object-fit:\s*contain;/);
  assert.match(codeOnly, /mix-blend-mode:\s*multiply;/);
  assert.match(codeOnly, /\[data-blend="none"\] > img\s*\{\s*mix-blend-mode:\s*normal;\s*\}/);
  assert.match(section, /\[data-blend="none"\]/, 'comment documents the dark-photo escape hatch');
  assert.doesNotMatch(codeOnly, /#[0-9a-fA-F]{3,8}/, 'mount rule uses palette tokens only, no raw hex');

  // No card hover shadow or photograph scale remains, and mobile thumbnails preserve 1:1.
  assert.doesNotMatch(css, /\.product-card:hover\s+\.card-image/);
  assert.doesNotMatch(css, /\.preview-cards\s+\.card-image\s*\{\s*aspect-ratio:\s*1 \/ 1;/);
  assert.doesNotMatch(css, /@media\s*\(max-width:\s*760px\)[^]*?\.main-image\s*\{\s*aspect-ratio:\s*1 \/ 1;/);
});

test('Unit 1.2: shop, room, partner, and related cards share one product-mount without touching homepage', async () => {
  const css = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  assert.match(css, /grid-template-columns:\s*minmax\(0, 1fr\);/);
  assert.match(css, /grid-template-rows:\s*minmax\(0, 1fr\);/);

  const shop = renderCollection('dropshipping', products);
  const discover = renderCollection('affiliate', products);
  const rooms = collections.map(collection => renderCategoryPage(collection, products));
  const relatedSections = [...productPages.values()].map(page => page.split('class="related-section"')[1]);

  // Every rendered card across shop, non-empty rooms, discover, and related sections
  // emits the shared `card-image product-mount` wrapper with badge inside and eyebrow in card-copy.
  for (const html of [shop, discover, ...rooms, ...relatedSections]) {
    const cards = (html.match(/<article class="product-card"/g) || []).length;
    const mounts = (html.match(/<a class="card-image product-mount"/g) || []).length;
    assert.equal(mounts, cards, 'every card uses the shared card-image product-mount wrapper');
    if (cards > 0) {
      assert.match(html, /<a class="card-image product-mount"[^>]*>(?:<picture>[\s\S]*?<\/picture>|<img[^>]+>|<div class="empty-mount[\s\S]*?<\/div>)<span class="badge[^"]*">[^<]+<\/span><\/a>\s*<div class="card-copy"><span class="eyebrow">/);
    }
  }

  // Homepage stays untouched: no card-image or product-mount appears on /.
  assert.doesNotMatch(homePage, /card-image|product-mount/);

  // Optional dark-ground escape hatch flows from product image metadata onto the card mount.
  const darkCardProduct = clone(shopProduct);
  darkCardProduct.images = [{ ...darkCardProduct.images[0], blend: 'none' }];
  const customShop = renderCollection('dropshipping', [darkCardProduct]);
  assert.match(customShop, /<a class="card-image product-mount" data-blend="none"/);
});

test('Unit 1.3: product gallery and up to three thumbnails share product-mount with visible selected state', async () => {
  const css = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  const script = await readFile(new URL('../public/assets/product-pages.js', import.meta.url), 'utf8');

  assert.match(css, /\.thumbnail\[aria-pressed="true"\]\s*\{\s*border-width:\s*2px;\s*border-color:\s*var\(--accent-text\);/);
  assert.match(script, /galleryBlend/);

  for (const [product, page] of productPages) {
    assert.match(page, /<figure class="main-image product-mount"[^>]*data-main-mount>/);
    const first = product.images[0];
    assert.ok(
      page.includes(`src="${escapeHtml(first.src)}"`),
      'no-JS gallery exposes primary image src'
    );
    const thumbCount = (page.match(/<button type="button" class="thumbnail product-mount product-mount--square"/g) || []).length;
    assert.equal(thumbCount, Math.min(3, product.images.length));
  }

  // Never renders more than three thumbnails even when a listing supplies more images.
  const manyImages = clone(shopProduct);
  manyImages.images = Array.from({ length: 5 }, (_, index) => ({
    ...shopProduct.images[0],
    alt: `View ${index + 1}`,
    caption: `Caption ${index + 1}`,
    blend: index === 1 ? 'none' : undefined
  }));
  const multiPage = renderDropshippingPage(manyImages);
  assert.equal((multiPage.match(/class="thumbnail product-mount product-mount--square"/g) || []).length, 3);
  assert.match(multiPage, /data-blend="none"[^>]*data-gallery-blend="none"|data-gallery-blend="none"[^>]*data-blend="none"/);
});

test('Unit 1.4 & 1.5: empty mounts render pressed botanical specimens and bespoke studio shots ship responsive AVIF/WebP', async () => {
  // Aloe has an empty primary mount with pressed specimen plate + screen-reader caption inside its gallery figure
  assert.match(aloePage, /class="empty-mount v2-empty-mount" data-empty-mount/);
  assert.match(aloePage, /class="v2-specimen-plate"/);
  const aloeGallery = aloePage.match(/<figure class="main-image[\s\S]*?<\/figure>/)?.[0] || '';
  assert.equal((aloeGallery.match(/<span class="sr-only">Photograph in preparation<\/span>/g) || []).length, 1);
  assert.doesNotMatch(aloePage, /<figure class="main-image[^>]*>[\s\S]*<figcaption/);

  // Construction sample products use responsive <picture> AVIF + WebP + JPG studio assets on disk
  const studioProduct = products.find(p => p.slug === 'sample-turned-wood-vessel');
  assert.ok(studioProduct, 'Showpieces studio sample listing exists');
  const studioPage = renderDropshippingPage(studioProduct, products);
  assert.match(studioPage, /<picture>[\s\S]*type="image\/avif"[\s\S]*type="image\/webp"[\s\S]*<img data-main-image/);
  for (const product of products.filter(p => p.isPlaceholder)) {
    const primary = product.images[0];
    for (const key of ['src', 'srcAvif', 'srcWebp', 'src800Jpg', 'src800Avif', 'src800Webp']) {
      assert.ok(primary[key], `${product.slug} missing ${key}`);
      assert.ok(existsSync(new URL(`../public${primary[key]}`, import.meta.url)), `Missing converted image ${primary[key]}`);
    }
  }
});

test('Shop hidden states override author display without changing other card grids', async () => {
  const css = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  const hiddenRule = css.match(/\[data-shop-grid\] \.product-card\[hidden\],\s*\[data-shop-grid\]\[hidden\]\s*\{([^}]+)\}/);
  assert.ok(hiddenRule, 'Shop cards and empty grid need an explicit scoped hidden rule');
  assert.match(hiddenRule[1], /display:\s*none\s*;/);
});

test('Shop & hubs: zero corner cutouts on hubs, calm Shop studio hero and editorial left filter sidebar', async () => {
  assert.equal(foliage.length, 0, 'hub foliage registry stays empty after owner cutout removal');
  for (const removed of ['hub-turmeric-leaf.webp', 'hub-cardamom-sprig.webp', 'hub-seed-head.webp']) {
    assert.equal(existsSync(new URL(`../public/assets/botanicals/${removed}`, import.meta.url)), false, `${removed} should stay removed`);
  }
  for (const kept of ['corner-neem.webp', 'corner-moringa.webp', 'corner-honey-hive.webp']) {
    assert.equal(existsSync(new URL(`../public/assets/botanicals/${kept}`, import.meta.url)), true, `homepage ${kept} must remain`);
  }

  const shopHub = renderCollection('dropshipping', products);
  const discoverHub = renderCollection('affiliate', products);
  const journalHub = renderStaticPage(pageAt('/journal/'));
  const roomPage = renderCategoryPage(collections[0], products);

  for (const docHtml of [shopHub, discoverHub, journalHub, roomPage, cartPage, checkoutPage]) {
    assert.doesNotMatch(docHtml, /(?<![-\w])(?:hub-foliage|hub-page)(?![-\w])/);
  }
  assert.match(homePage, /corner-foliage--neem-head/, 'frozen homepage botanicals remain untouched');

  // Shop hero & responsive assets on disk
  assert.equal((shopHub.match(/<h1/g) || []).length, 1, '/shop/ exposes exactly one h1 inside the studio hero');
  assert.match(shopHub, /<section class="shop-hero"/);
  assert.match(shopHub, /srcset="\/assets\/brand\/hero-shop\.avif"/);
  assert.match(shopHub, /srcset="\/assets\/brand\/hero-shop\.webp"/);
  assert.match(shopHub, /src="\/assets\/brand\/hero-shop\.jpg"/);
  for (const ext of ['avif', 'webp', 'jpg']) {
    assert.equal(existsSync(new URL(`../public/assets/brand/hero-shop.${ext}`, import.meta.url)), true, `Missing hero-shop.${ext}`);
  }

  // Editorial left sidebar filter & sort controls + card data attributes + script wiring
  assert.match(shopHub, /<aside class="shop-sidebar"/);
  assert.match(shopHub, /data-shop-form/);
  assert.match(shopHub, /name="room"/);
  assert.match(shopHub, /name="status"/);
  assert.match(shopHub, /name="tier"/);
  assert.match(shopHub, /name="sort"/);
  assert.match(shopHub, /data-shop-grid/);
  assert.match(shopHub, /data-shop-empty/);
  assert.match(shopHub, /src="\/assets\/shop-page\.js" defer/);
  const shopDropCount = products.filter(p => p.model === 'dropshipping').length;
  assert.equal((shopHub.match(/<article class="product-card"/g) || []).length, shopDropCount);
  assert.match(shopHub, /data-room="herbal-botanicals"/);
  assert.match(shopHub, /data-sample="(?:true|false)"/);

  // Desktop & tablet PDP gallery caps keep the photograph comfortable next to the buy box,
  // and the full-width ~540px Shop hero aligns inner copy to --width-shell above the sidebar
  const css = await readFile(new URL('../public/assets/product-pages.css', import.meta.url), 'utf8');
  assert.match(css, /\.product-layout\s*\{[^}]*minmax\(0,\s*520px\)\s+minmax\(0,\s*1fr\)/);
  assert.match(css, /\.product-gallery\s*\{[^}]*max-width:\s*520px;/);
  assert.match(css, /\.shop-hero\s*\{[^}]*width:\s*100%;[^}]*min-height:\s*clamp\(380px,\s*40vw,\s*540px\);/);
  assert.match(css, /\.shop-hero__inner\s*\{[^}]*max-width:\s*var\(--width-shell\);/);
  assert.doesNotMatch(css, /var\(--max\)/);
  assert.ok(shopHub.indexOf('class="shop-hero"') < shopHub.indexOf('class="shop-workspace"'));
});

test('Phase 5: dropshipping PDPs include rich descriptions, cross-links, AEO FAQ, and collapsed compliance accordions', () => {
  for (const product of products) {
    const html = product.model === 'affiliate'
      ? renderAffiliatePage(product, products)
      : renderDropshippingPage(product, products);
    assert.match(html, /class="[^"]*\bdetails-story\b/);
    assert.match(html, /class="care-callout"/);
    assert.match(html, /class="cross-links"/);
    assert.match(html, /id="faq-section"/);
    assert.match(html, /"@type":"FAQPage"/);
    assert.match(html, /class="compliance-accordion"/);
  }
  // Every room in collections.json has at least one dropshipping construction or preview listing
  for (const collection of collections) {
    const matching = products.filter(p => p.model === 'dropshipping' && (collection.matches || []).includes(p.category));
    assert.ok(matching.length >= 1, `Room ${collection.slug} should contain at least 1 shop listing`);
  }
});

test('Phase 6: checkout payment preferences are strictly neutral, WhatsApp discloses Meta, and /order/ lookup enforces email match', async () => {
  // Forbidden premature entity names or card/OTP inputs must NEVER appear on public templates
  const paymentPolicy = renderStaticPage(pageAt('/policies/payment/'));
  const contactPage = renderStaticPage(pageAt('/contact/'));
  const orderPageHtml = renderStaticPage(pageAt('/order/'));
  const forbiddenEntities = /belgian|bangladeshi entity|bkash|nagad|payoneer/i;
  const forbiddenCardInputs = /<input[^>]*(?:cc-number|cvc|security.?code|pin.?code|otp)[^>]*>/i;
  for (const docHtml of [checkoutPage, paymentPolicy, contactPage, orderPageHtml]) {
    assert.doesNotMatch(docHtml, forbiddenEntities);
    assert.doesNotMatch(docHtml, forbiddenCardInputs);
  }
  assert.match(checkoutPage, /name="paymentMethod"/);
  assert.match(checkoutPage, /International invoice \/ hosted payment link after confirmation/);
  assert.match(checkoutPage, /Domestic bank transfer after confirmation/);
  assert.match(checkoutPage, /Regional mobile wallet on confirmation/);
  assert.match(checkoutPage, /data-checkout-track-link/);
  assert.match(checkoutPage, /wa\.me\/447700900412/);
  assert.match(checkoutPage, /Meta/);

  // Cart & wishlist thumbnails use product-mount wrapper
  for (const file of ['cart-page.js', 'wishlist-page.js', 'checkout-page.js']) {
    const script = await readFile(new URL(`../public/assets/${file}`, import.meta.url), 'utf8');
    assert.match(script, /commerce-thumb product-mount/);
  }

  // Test AuraOrderLookup.getOrder in VM: requires exact ref + matching email, never leaks on mismatch
  const orderScript = await readFile(new URL('../public/assets/order-page.js', import.meta.url), 'utf8');
  const fakeStorage = {
    getItem: key => key === 'aura_order_requests_v1'
      ? JSON.stringify([{
          reference: 'OPAAR-261121-XK92',
          createdAt: '2026-11-21T06:00:00.000Z',
          subtotal: 34,
          currency: 'USD',
          paymentMethod: 'Domestic bank transfer after confirmation',
          items: [{ name: 'Turned Acacia Vessel', quantity: 1, selectedVariant: 'Standard (18 cm)' }],
          customer: { email: 'buyer@example.com', country: 'Bangladesh' }
        }])
      : null
  };
  const fakeWin = { localStorage: fakeStorage, document: null };
  new Function('window', orderScript)(fakeWin);
  assert.ok(fakeWin.AuraOrderLookup && typeof fakeWin.AuraOrderLookup.getOrder === 'function');
  const found = fakeWin.AuraOrderLookup.getOrder('opaar-261121-xk92', 'BUYER@example.com');
  assert.ok(found, 'matching reference and email (case-insensitive) should resolve');
  assert.equal(found.status, 'Request received — awaiting confirmation');
  assert.equal(found.paymentMethod, 'Domestic bank transfer after confirmation');
  assert.equal(found.items.length, 1);
  assert.equal(fakeWin.AuraOrderLookup.getOrder('OPAAR-261121-XK92', ''), null, 'blank email must return null');
  assert.equal(fakeWin.AuraOrderLookup.getOrder('OPAAR-261121-XK92', 'other@example.com'), null, 'wrong email must not leak order');
  assert.equal(fakeWin.AuraOrderLookup.getOrder('OPAAR-UNKNOWN', 'buyer@example.com'), null, 'wrong ref returns null');
});

test('F1: static 404 recovery document builds without sitemap or search-index leakage', async () => {
  const html404 = renderNotFoundPage();
  assert.equal((html404.match(/<h1/g) || []).length, 1);
  assert.match(html404, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html404, /href="\/shop\/"/);
  assert.match(html404, /href="\/order\/"/);
  assert.equal(existsSync(new URL('../public/404.html', import.meta.url)), true);
  const sitemap = await readPublicSitemap();
  const searchIndex = await readFile(new URL('../public/assets/search-index.json', import.meta.url), 'utf8');
  assert.doesNotMatch(sitemap, /404/);
  assert.doesNotMatch(searchIndex, /404/);
});

test('remote non-homepage themes, emblems, favicons and showcase survive the frozen-home restoration', async () => {
  const brandJson = JSON.parse(await readFile(new URL('../data/brand.json', import.meta.url), 'utf8'));
  const shopHub = renderCollection('dropshipping', products);
  const discoverHub = renderCollection('affiliate', products);
  const roomPage = renderCategoryPage(collections[0], products);
  const aboutPage = renderStaticPage(pageAt('/about/'));
  const privacyPage = renderStaticPage(pageAt('/policies/privacy/'));
  const perennisPage = renderStaticPage(pageAt('/perennis/'));
  const booksPage = renderStaticPage(pageAt('/perennis/books/'));
  const musicPage = renderStaticPage(pageAt('/perennis/music/'));
  const journalPage = renderStaticPage(pageAt('/journal/'));
  const journalPlants = renderStaticPage(pageAt('/journal/plants-and-practice/'));
  const html404 = renderNotFoundPage();

  // Warm Paper commerce, PDP, room, utility, about, policy, and 404 routes
  const paperPages = [
    shopHub,
    discoverHub,
    roomPage,
    shopPage,
    affiliatePage,
    ashwagandhaPage,
    cartPage,
    checkoutPage,
    accountPage,
    newsletterPage,
    aboutPage,
    privacyPage,
    html404
  ];
  for (const docHtml of paperPages) {
    assert.match(docHtml, /<body class="theme-paper v2-doc">/, 'commerce/about/policy routes render on Warm Paper');
    assert.match(docHtml, /<meta name="theme-color" content="#F4F2EE">/, 'Warm Paper emits paper theme-color');
    assert.match(docHtml, /<header class="site-header">[\s\S]*src="\/assets\/brand\/opaar\/opaar-lockup-paper\.svg"/, 'Warm Paper header uses 1.5x Antique Gold + Deep Moss lockup');
    assert.match(docHtml, /<footer class="site-footer\b[\s\S]*src="\/assets\/brand\/opaar\/opaar-lockup-moss\.svg"/, 'footer everywhere uses 1.5x Antique Gold + White lockup');
  }

  // Moss editorial routes retain upgraded branding and split-threshold footer.
  const mossPages = [perennisPage, booksPage, musicPage, journalPage, journalPlants];
  for (const docHtml of mossPages) {
    assert.doesNotMatch(docHtml, /<body[^>]*class="theme-paper"/, 'Moss editorial/sanctuary routes stay dark');
    assert.match(docHtml, /<meta name="theme-color" content="#2F332B">/, 'Moss routes emit dark moss theme-color');
    assert.match(docHtml, /<header class="site-header">[\s\S]*src="\/assets\/brand\/opaar\/opaar-lockup-moss\.svg"/, 'Moss header uses 1.5x Antique Gold + White lockup');
    assert.match(docHtml, /<footer class="site-footer\b[\s\S]*src="\/assets\/brand\/opaar\/opaar-lockup-moss\.svg"/, 'footer retains 1.5x Antique Gold + White lockup');
  }

  // Full favicon suite emitted and backed by real files
  const faviconHrefPatterns = [
    brandJson.logo.favicons.ico,
    brandJson.logo.favicons.png16,
    brandJson.logo.favicons.png32,
    brandJson.logo.favicons.png48,
    brandJson.logo.favicons.png128,
    brandJson.logo.favicons.png192,
    brandJson.logo.favicons.png512,
    brandJson.logo.favicons.appleTouch180
  ];
  for (const iconHref of faviconHrefPatterns) {
    assert.ok(existsSync(new URL(`../public${iconHref}`, import.meta.url)), `Favicon missing on disk: ${iconHref}`);
    assert.ok(shopHub.includes(`href="${iconHref}"`), `Shop page missing favicon link: ${iconHref}`);
  }
  assert.equal(existsSync(new URL(`../public${brandJson.logo.assetPathOnDark}`, import.meta.url)), true);
  assert.equal(existsSync(new URL(`../public${brandJson.logo.assetPathOnLight}`, import.meta.url)), true);

  // Promoted root homepage carries unified stylesheet & 1.5x Antique Gold lockup
  assert.match(homePage, /href="\/assets\/non-home-branding\.css"/);
  assert.match(homePage, /href="\/assets\/v2-editorial\.css"/);
  assert.match(homePage, /src="\/assets\/brand\/opaar\/opaar-lockup-moss\.svg"/);

  // Non-homepage refinements are isolated from the frozen shared stylesheet.
  const css = await readFile(new URL('../public/assets/non-home-branding.css', import.meta.url), 'utf8');
  assert.match(css, /body\.theme-paper \.shop-hero\s*\{[^}]*--ink:\s*var\(--opar-text\);/);
  assert.match(css, /body\.theme-paper \.filter-sort-select\s*\{\s*color-scheme:\s*light;\s*\}/);
  assert.ok(shopHub.includes('href="/assets/non-home-branding.css"'));

  // Brand preview showcase verification
  const previewHtml = await readFile(new URL('../public/brand-preview/index.html', import.meta.url), 'utf8');
  assert.match(previewHtml, /id="brand-assets-showcase"/);
  assert.match(previewHtml, /opar-mark-ground\.png/);
  assert.match(previewHtml, /opar-medallion-ground-1200\.png/);
  assert.match(previewHtml, /opar-section-bg-wide-ground-2400x1400\.png/);
});

test('Live Warm Paper commercial architecture: pure Paper PDPs, Paper orbit imageless openers, specimen orbits, medallion pauses, and rectangular buttons', async () => {
  const shopHub = renderCollection('dropshipping', products);
  const discoverHub = renderCollection('affiliate', products);
  const roomPage = renderCategoryPage(collections[0], products);
  const mossJournal = renderStaticPage(pageAt('/journal/'));

  // Shop retains studio photo hero; imageless commercial hubs use Paper orbit openers
  assert.match(shopHub, /<section class="shop-hero"/);
  assert.doesNotMatch(shopHub, /class="paper-opener"/);
  assert.match(shopHub, /class="paper-pause"/);

  for (const imagelessHtml of [discoverHub, roomPage, cartPage, checkoutPage, accountPage]) {
    assert.match(imagelessHtml, /class="paper-opener"/);
    assert.match(imagelessHtml, /class="paper-opener__mark" src="\/assets\/brand\/web\/opar-mark-green\.svg"/);
  }
  assert.doesNotMatch(mossJournal, /class="paper-opener"/, 'Moss editorial pages keep dark canopy headings');

  // Empty product mounts carry orbital SVG mark behind pressed specimen plate
  assert.match(aloePage, /class="v2-specimen-plate__orbit" src="\/assets\/brand\/web\/opar-mark-green\.svg"/);

  // Live PDPs stay pure Warm Paper (no Moss split buy-box) and feature medallion pause before details
  for (const pageHtml of [shopPage, affiliatePage, aloePage, ashwagandhaPage]) {
    assert.match(pageHtml, /<body class="theme-paper v2-doc">/);
    assert.doesNotMatch(pageHtml, /reference-product__details/);
    assert.match(pageHtml, /class="paper-pause"[^>]*><picture><source type="image\/avif" srcset="\/assets\/brand\/web\/opar-medallion-paper-400\.avif"><source type="image\/webp" srcset="\/assets\/brand\/web\/opar-medallion-paper-400\.webp"><img src="\/assets\/OPAR-brand-assets\/opar-medallion-paper-1200\.png"/);
  }

  // Non-home stylesheet defines rectangular buttons, framed cards, and Warm Paper PDP surfaces scoped to theme-paper
  const nonHomeCss = await readFile(new URL('../public/assets/non-home-branding.css', import.meta.url), 'utf8');
  assert.match(nonHomeCss, /body\.theme-paper \.button[\s\S]*border-radius:\s*0;/);
  assert.match(nonHomeCss, /body\.theme-paper \.product-card\s*\{[^}]*border:\s*1px solid var\(--opar-paper-line\);/);
  assert.match(nonHomeCss, /body\.theme-paper \.product-card \.card-image\s*\{[^}]*background:\s*var\(--opar-paper-raised\);/);
  assert.match(nonHomeCss, /body\.theme-paper \.purchase-panel\s*\{[^}]*background:\s*var\(--opar-paper-raised\);/);
  assert.match(nonHomeCss, /body\.theme-paper \.paper-opener::before[\s\S]*section-bg-paper\.png/);
});

test('Promoted Herbarium & Apothecary site serves root URLs with Trust & Clarity Set, explicit sample labels, and zero /v2/ leftovers', async () => {
  const shopHub = renderCollection('dropshipping', products);
  const booksPage = renderStaticPage(pageAt('/perennis/books/'));
  const musicPage = renderStaticPage(pageAt('/perennis/music/'));
  const studioSample = products.find(p => p.slug === 'sample-turned-wood-vessel');
  const studioSamplePdp = renderDropshippingPage(studioSample, products);

  for (const doc of [homePage, shopHub, aloePage, ashwagandhaPage, affiliatePage, studioSamplePdp, booksPage, musicPage, checkoutPage]) {
    assert.match(doc, /<meta name="robots" content="noindex, follow">/);
    assert.match(doc, /class="[^"]*v2-doc/);
    assert.match(doc, /class="v2-split-band"/);
    assert.match(doc, /href="\/assets\/v2-editorial\.css"/);
    assert.match(doc, /src="\/assets\/v2-editorial\.js"/);
    assert.doesNotMatch(doc, /class="v2-threshold"|\/v2\//);
  }

  // Homepage: 3 botanical spreads, hero index, specimen shelf, 6 studio room medallions
  assert.match(homePage, /class="v2-hero-index"/);
  assert.match(homePage, /class="v2-specimen-plate"/);
  assert.equal((homePage.match(/<article class="editorial-spread\b/g) || []).length, 3);
  assert.match(homePage, /Nigella sativa[\s\S]*Withania somnifera[\s\S]*Curcuma longa/);
  assert.match(homePage, /class="room-index__figure"/);

  // Shop: pre-launch construction sample showcase banner & sample card sublabels without Plates/Ledger switcher
  assert.match(shopHub, /class="[^"]*\bv2-sample-notice\b/);
  assert.match(shopHub, /4 owner-selected previews and 6 labelled construction samples/);
  assert.match(shopHub, /class="v2-card-state">Construction sample<\/span>/);
  assert.doesNotMatch(shopHub, /data-v2-view-toggle|data-v2-ledger/);

  const v2Js = await readFile(new URL('../public/assets/v2-editorial.js', import.meta.url), 'utf8');
  const productJs = await readFile(new URL('../public/assets/product-pages.js', import.meta.url), 'utf8');
  assert.doesNotMatch(v2Js, /scopeV2Links|refreshThresholdBag|gridObserver|syncLedgerWithGrid|\/v2\//);
  assert.match(v2Js, /data-v2-folio-sku/);
  assert.match(productJs, /data-v2-bag-bridge/);

  // Folio PDP: Static top pair, Monograph band, Known & Documented, Bag Bridge, Full Verification File + FAQs
  const pdpCss = await readFile(new URL('../public/assets/v2-editorial.css', import.meta.url), 'utf8');
  assert.match(pdpCss, /body\.v2-doc \.v2-folio-layout \.product-gallery\s*\{[^}]*position:\s*static;/);
  assert.doesNotMatch(pdpCss, /\.v2-threshold/);

  assert.match(aloePage, /v2-folio-layout/);
  assert.match(aloePage, /<\/article>\s*<section class="v2-monograph-band"/, 'Monograph band sits fixed below top gallery/buy-box pair');
  assert.doesNotMatch(aloePage, /v2-habitat-plate|botanical-archipelago\.jpg/, 'Non-matching product omits generic herb habitat plate');
  assert.match(aloePage, /class="v2-folio-ref"/);
  assert.match(aloePage, /data-v2-folio-sku[^>]*>OPAAR-EC-02A</);
  assert.match(aloePage, /data-variant-sku="OPAAR-EC-02B"/);
  assert.match(aloePage, /0 of 9 checks verified/);
  assert.match(aloePage, /data-v2-folio-rate[^>]*>\$8\.50 USD</);
  assert.match(aloePage, /data-v2-copy-folio/);
  assert.match(aloePage, /data-v2-bag-bridge/);
  assert.match(aloePage, /Full verification file \(0 of 9 checks verified\)/);
  assert.match(aloePage, /Known &amp; Documented/);
  assert.doesNotMatch(aloePage, /Excluded \/ Withheld|class="v2-struck"/);

  assert.match(ashwagandhaPage, /v2-habitat-plate[\s\S]*ashwagandha-env-forest\.jpg/);
  assert.match(ashwagandhaPage, /0 of 10 checks verified/);
  assert.match(shopPage, /v2-habitat-plate[\s\S]*turmeric-plantation-env\.jpg/);
  assert.match(affiliatePage, /Price on CJ[\s\S]*data-v2-copy-folio/);
  assert.doesNotMatch(affiliatePage, /data-v2-bag-bridge/);
  assert.match(studioSamplePdp, /class="sample-banner"/);

  // Perennis: Fine-Press colophon + Consent-first Acoustic Plate
  assert.match(booksPage, /v2-dropcap/);
  assert.match(booksPage, /v2-colophon/);
  assert.match(musicPage, /v2-listening-plate/);
  assert.match(musicPage, /data-v2-consent-load/);

  // Checkout: Atelier Proforma Inquiry Sheet
  assert.match(checkoutPage, /data-v2-proforma/);
  assert.match(checkoutPage, /data-v2-print-proforma/);
  assert.match(checkoutPage, /data-v2-copy-ref/);

  // Retired /v2/ directory and links do not exist in generated site
  assert.equal(existsSync(new URL('../public/v2', import.meta.url)), false);
  const sitemap = await readPublicSitemap();
  const searchIndex = await readFile(new URL('../public/assets/search-index.json', import.meta.url), 'utf8');
  assert.doesNotMatch(sitemap + searchIndex, /\/v2\//);
});

test('Room Clarity Drawer, AVIF/WebP asset speed pass, and Moss Nocturne Journal archive/reader architecture', async () => {
  // 1. Shop Room Clarity Drawer & refined notice styling
  const shopHub = renderCollection('dropshipping', products);
  assert.match(shopHub, /<section class="v2-room-strip" data-shop-room-strip hidden/);
  assert.match(shopHub, /<script type="application\/json" data-shop-rooms-data>[\s\S]*"herbal-botanicals"[\s\S]*"everyday-care"/);
  const shopJs = await readFile(new URL('../public/assets/shop-page.js', import.meta.url), 'utf8');
  assert.match(shopJs, /function updateRoomStrip\(roomSlug\)/);
  assert.match(shopJs, /roomStripEl\.hidden\s*=\s*false/);

  const v2Css = await readFile(new URL('../public/assets/v2-editorial.css', import.meta.url), 'utf8');
  assert.match(v2Css, /\.v2-room-strip\s*\{/);
  const noticeBlock = /\.v2-sample-notice\s*\{[^}]*\}/.exec(v2Css)?.[0] || '';
  assert.doesNotMatch(noticeBlock, /border-left/, 'v2-sample-notice uses clean 1px frame without colored left bar');

  // 2. Derived AVIF/WebP assets exist on disk and are wired via <picture> & CSS image-set()
  const derivedFiles = [
    '../public/assets/brand/web/section-bg-paper.avif',
    '../public/assets/brand/web/section-bg-paper.webp',
    '../public/assets/brand/web/section-bg-ground.avif',
    '../public/assets/brand/web/section-bg-ground.webp',
    '../public/assets/brand/web/opar-medallion-paper-400.avif',
    '../public/assets/brand/web/opar-medallion-paper-400.webp',
    '../public/assets/brand/web/opar-medallion-ground-400.avif',
    '../public/assets/brand/web/opar-medallion-ground-400.webp',
    '../public/assets/products/aliexpress-turmeric-soap.avif',
    '../public/assets/products/aliexpress-turmeric-soap.webp',
    '../public/assets/products/aliexpress-turmeric-soap-800.avif',
    '../public/assets/products/aliexpress-turmeric-soap-800.webp',
    '../public/assets/products/aliexpress-turmeric-soap-800.jpg'
  ];
  for (const rel of derivedFiles) {
    assert.ok(existsSync(new URL(rel, import.meta.url)), `Missing derived web asset: ${rel}`);
  }
  const nonHomeCss = await readFile(new URL('../public/assets/non-home-branding.css', import.meta.url), 'utf8');
  assert.match(nonHomeCss, /section-bg-paper\.avif/);
  assert.match(nonHomeCss, /section-bg-paper\.webp/);
  assert.match(v2Css, /section-bg-ground\.avif/);
  assert.match(v2Css, /section-bg-ground\.webp/);
  assert.match(homePage, /class="room-index__figure"><picture><source type="image\/avif" srcset="\/assets\/products\/studio-herbal-botanicals-800\.avif"/);
  assert.match(shopPage, /srcset="\/assets\/products\/aliexpress-turmeric-soap-800\.avif 800w, \/assets\/products\/aliexpress-turmeric-soap\.avif 1000w"/);

  // 3. Moss Nocturne Journal archive (/journal/ & desks) + standalone essay reader
  assert.equal(journalEntries.length, 9);
  const journalRoot = renderStaticPage(pageAt('/journal/'));
  const journalPlants = renderStaticPage(pageAt('/journal/plants-and-practice/'));
  assert.match(journalRoot, /class="v2-journal-desk-nav"/);
  assert.match(journalRoot, /class="v2-journal-lead"/);
  // plants-and-practice desk has 7 entries (1 original + 1 ashwagandha + 5 clove), 1 featured => 6 secondary cards
  assert.equal((journalPlants.match(/<article class="v2-journal-card"/g) || []).length, 6);
  assert.match(journalPlants, /aria-current="page">Plants &amp; practice</);
  assert.match(journalPlants, /class="v2-journal-lead"/);

  const emptyDeskHtml = renderJournalArchivePage(pageAt('/journal/mind-and-body/'), []);
  assert.match(emptyDeskHtml, /class="v2-journal-empty"/);
  assert.match(emptyDeskHtml, /Notes for this desk are in preparation\./);

  for (const entry of journalEntries) {
    validateJournalEntry(entry);
    const entryRoute = journalEntryPath(entry);
    const entryHtml = renderJournalEntryPage(entry, journalEntries);
    assert.match(entryHtml, /"@type":"Article"/);
    assert.match(entryHtml, /"@type":"BreadcrumbList"/);
    assert.match(entryHtml, /class="v2-dropcap"/);
    assert.match(entryHtml, /class="v2-provenance-ledger"/);
    // Two provenance shapes are supported. A tiered claims register renders the
    // claim basis; a legacy entry renders the provenance split.
    if (Array.isArray(entry.claims?.permitted) && entry.claims.permitted.length) {
      assert.match(entryHtml, /What This Article States, and On What Basis/);
      for (const claim of entry.claims.permitted) {
        assert.ok(entryHtml.includes(escapeHtml(claim.text)), `Missing claim text on ${entry.slug}`);
      }
    } else {
      assert.match(entryHtml, /Observed &amp; Verified Fact/);
      assert.match(entryHtml, /Attributed Tradition/);
      assert.match(entryHtml, /Withheld Claims/);
      assert.ok(entryHtml.includes(escapeHtml(entry.provenance.verifiedFact)));
    }
    assert.match(entryHtml, /class="v2-journal-citations"/);
    assert.ok(existsSync(new URL(`../public${entryRoute}index.html`, import.meta.url)), `Generated journal route missing: ${entryRoute}`);
  }

  // Reject forbidden cure / clinical claims during journal validation
  assert.throws(() => validateJournalEntry({
    ...journalEntries[0],
    sections: [{ heading: 'Bad', paragraphs: ['This root cures insomnia overnight.'] }]
  }), /prohibited claim wording/);

  // Sitemap & Search index include Journal essays
  const sitemap = await readPublicSitemap();
  const searchIndex = await readFile(new URL('../public/assets/search-index.json', import.meta.url), 'utf8');
  // A launch-mode sitemap lists absolute URLs; a preview sitemap lists paths.
  const { launch, hasPlaceholderContact } = await import('../templates/launch.mjs');
  const sitemapHas = route => sitemap.includes(`<loc>${route}</loc>`)
    || new RegExp(`<loc>https?://[^<]*${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>`).test(sitemap);
  // In launch mode a placeholder contact number holds every page back, so the
  // journal is expected in the sitemap only when that gate is clear.
  const journalListed = !launch.indexing || !hasPlaceholderContact();
  for (const entry of journalEntries) {
    const entryRoute = journalEntryPath(entry);
    if (journalListed) assert.ok(sitemapHas(entryRoute), `Sitemap missing ${entryRoute}`);
    assert.ok(searchIndex.includes(entryRoute), `Search index missing ${entryRoute}`);
  }
});

test('Pre-launch Compliance & FAQ section details supplier verification, INCI listings, safety reports, and live register status', async () => {
  const helpPage = renderStaticPage(pageAt('/help/'));
  const sourcingPage = renderStaticPage(pageAt('/about/sourcing/'));
  const policiesPage = renderStaticPage(pageAt('/policies/'));
  const shopHub = renderCollection('dropshipping', products);

  assert.match(helpPage, /<section class="content-block v2-compliance-faq" id="compliance-faq"/);
  assert.match(helpPage, /<h2 id="compliance-faq-heading">Compliance &amp; FAQ<\/h2>/);
  assert.match(helpPage, /01 · Supplier verification/);
  assert.match(helpPage, /02 · INCI ingredient listings/);
  assert.match(helpPage, /03 · Safety reports &amp; lab COAs/);
  assert.match(helpPage, /class="v2-compliance-table"[^>]*aria-label="Product compliance register status"/);
  assert.match(helpPage, /0 \/ 7[\s\S]*0 \/ 5[\s\S]*0 \/ 9[\s\S]*0 \/ 10[\s\S]*2 \/ 5/);
  assert.match(helpPage, /href="\/shop\/aloe-vera-soap\/#compliance-section"/);
  assert.match(helpPage, /href="\/shop\/ashwagandha-with-black-pepper\/#compliance-section"/);
  assert.match(helpPage, /href="\/shop\/nabat\/#compliance-section"/);
  assert.match(helpPage, /class="faq-list v2-compliance-faq-list"/);
  assert.match(helpPage, /How does OPAAR verify suppliers and manufacturers\?/);
  assert.match(helpPage, /How does OPAAR handle INCI ingredient listings and Supplement Facts\?/);
  assert.match(helpPage, /How does OPAAR manage cosmetic safety reports \(CPSRs\) and batch laboratory testing\?/);
  assert.match(helpPage, /"@type":"FAQPage"/);

  // Cross-links across customer journey
  assert.match(sourcingPage, /href="\/help\/#compliance-faq"/);
  assert.match(policiesPage, /href="\/help\/#compliance-faq"/);
  assert.match(shopHub, /href="\/help\/#compliance-faq"/);
  assert.match(shopPage, /href="\/help\/#compliance-faq"/);
  assert.match(aloePage, /href="\/help\/#compliance-faq"/);
});

test('Core Web Vitals optimization: body-end deferred scripts, LCP protection, lazy offscreen media, and cwv-loader runtime', async () => {
  // 1. All page scripts are placed after </footer> before </body>, leaving <head> script-free (aside from JSON-LD)
  for (const doc of [homePage, shopPage, aloePage, ashwagandhaPage, affiliatePage]) {
    const headHtml = doc.slice(0, doc.indexOf('</head>'));
    assert.doesNotMatch(headHtml, /<script src=/, 'external scripts must not sit in <head>');
    const afterFooter = doc.slice(doc.indexOf('</footer>'));
    assert.match(afterFooter, /<script src="\/assets\/cart\.js" defer><\/script>/);
    assert.match(afterFooter, /<script src="\/assets\/site\.js" defer><\/script>/);
    assert.match(afterFooter, /<script src="\/assets\/v2-editorial\.js" defer><\/script>/);
    assert.match(afterFooter, /<script src="\/assets\/cwv-loader\.js" async fetchpriority="low"><\/script>/);
  }

  // 2. Primary photographed PDP keeps fetchpriority="high" on LCP image, sized for desktop column,
  //    while below-the-fold habitat plate, medallion pause, and related product cards stay lazy.
  assert.match(shopPage, /sizes="\(min-width: 1025px\) 520px, \(min-width: 761px\) 46vw, 92vw"[\s\S]*?<img data-main-image[^>]*fetchpriority="high"/);
  assert.match(shopPage, /class="v2-habitat-plate"[\s\S]*loading="lazy"/);
  assert.match(shopPage, /class="paper-pause"[\s\S]*loading="lazy"/);
  assert.match(shopPage, /class="related-section"[\s\S]*loading="lazy"/);

  // 3. Empty-mount PDPs must NOT attach fetchpriority="high" to hidden placeholder SVGs
  for (const emptyPdp of [aloePage, ashwagandhaPage, affiliatePage]) {
    const mainTag = emptyPdp.match(/<img[^>]*data-main-image[^>]*>/)?.[0] || '';
    assert.match(mainTag, /\bhidden\b/);
    assert.match(mainTag, /\bloading="lazy"/);
    assert.doesNotMatch(mainTag, /fetchpriority="high"/);
  }

  // 4. Asset scripts & stylesheet implement idle deferral and content-visibility
  const cwvJs = await readFile(new URL('../public/assets/cwv-loader.js', import.meta.url), 'utf8');
  const v2Js = await readFile(new URL('../public/assets/v2-editorial.js', import.meta.url), 'utf8');
  const productJs = await readFile(new URL('../public/assets/product-pages.js', import.meta.url), 'utf8');
  const v2Css = await readFile(new URL('../public/assets/v2-editorial.css', import.meta.url), 'utf8');

  assert.match(cwvJs, /window\.OparCwv\s*=/);
  assert.match(cwvJs, /IntersectionObserver/);
  assert.match(cwvJs, /requestIdleCallback/);
  assert.match(v2Js, /scheduleIdle/);
  assert.match(productJs, /scheduleNonCritical/);
  assert.match(v2Css, /content-visibility:\s*auto/);

  // 5. Execute cwv-loader.js against a lightweight DOM mock to verify runtime behavior
  const makeImg = ({ main = false, hidden = false, inRelated = false, top = 1200, loading = '', fetchpriority = '' } = {}) => {
    const attrs = new Map();
    if (main) attrs.set('data-main-image', '');
    if (hidden) attrs.set('hidden', '');
    if (loading) attrs.set('loading', loading);
    if (fetchpriority) attrs.set('fetchpriority', fetchpriority);
    let decoded = false;
    return {
      hidden,
      complete: true,
      naturalWidth: 800,
      classList: { contains: () => false },
      hasAttribute: k => attrs.has(k),
      getAttribute: k => attrs.get(k) ?? null,
      setAttribute: (k, v) => attrs.set(k, String(v)),
      removeAttribute: k => attrs.delete(k),
      closest: sel => (inRelated && sel.includes('.related-section')) ? {} : null,
      getBoundingClientRect: () => ({ top, width: hidden ? 0 : 320, height: hidden ? 0 : 320 }),
      decode: () => { decoded = true; return Promise.resolve(); },
      get decoded() { return decoded; }
    };
  };

  const mainLcp = makeImg({ main: true, hidden: false, top: 140, fetchpriority: 'high' });
  const hiddenPlaceholder = makeImg({ main: true, hidden: true, top: 140, fetchpriority: 'high' });
  const relatedImg = makeImg({ inRelated: true, top: 1800 });
  const iframeMock = {
    attrs: new Map(),
    getAttribute(k) { return this.attrs.get(k) ?? null; },
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
  };
  let observedTargets = [];
  let ioCallback = null;
  const fakeDoc = {
    querySelectorAll: sel => {
      if (sel === 'img') return [mainLcp, hiddenPlaceholder, relatedImg];
      if (sel === 'iframe') return [iframeMock];
      if (sel.includes('.related-section img')) return [relatedImg];
      return [];
    }
  };
  const fakeWin = {
    innerHeight: 900,
    requestIdleCallback: fn => fn(),
    setTimeout: fn => fn(),
    IntersectionObserver: function (cb) {
      ioCallback = cb;
      this.observe = el => observedTargets.push(el);
      this.unobserve = () => {};
    },
    Image: function () { return {}; }
  };
  new Function('window', 'document', cwvJs)(fakeWin, fakeDoc);

  assert.equal(mainLcp.getAttribute('loading'), null, 'visible LCP photo stays eager');
  assert.equal(mainLcp.getAttribute('fetchpriority'), 'high');
  assert.equal(hiddenPlaceholder.getAttribute('fetchpriority'), 'low', 'hidden placeholder loses high priority');
  assert.equal(hiddenPlaceholder.getAttribute('loading'), 'lazy');
  assert.equal(relatedImg.getAttribute('loading'), 'lazy');
  assert.equal(relatedImg.getAttribute('fetchpriority'), 'low');
  assert.equal(iframeMock.getAttribute('loading'), 'lazy');
  assert.equal(observedTargets.length, 1);

  ioCallback([{ isIntersecting: true, target: relatedImg }]);
  assert.equal(relatedImg.getAttribute('data-cwv-observed'), 'true');
  assert.equal(relatedImg.decoded, true);
});

test('Standardized SEO service injects unique 120-160 char meta descriptions and dynamic canonicals across all templates', async () => {
  // 1. Dynamic canonical URL normalization (both origin-configured and preview root-relative)
  assert.equal(resolveCanonicalUrl('shop/turmeric-cleansing-soap', { origin: '' }), '/shop/turmeric-cleansing-soap/');
  assert.equal(resolveCanonicalUrl('/404.html', { origin: '' }), '/404.html');
  assert.equal(
    resolveCanonicalUrl('/shop/turmeric-cleansing-soap', { origin: 'https://opaar.shop/' }),
    'https://opaar.shop/shop/turmeric-cleansing-soap/'
  );
  const absDoc = resolveDocumentSeo({
    title: 'Turmeric Bar',
    description: 'Clean botanical bar.',
    canonical: '/shop/turmeric-cleansing-soap/',
    origin: 'https://opaar.shop',
    seo: { context: 'Everyday Care folio at OPAAR with invoice-first inquiry.' }
  });
  assert.equal(absDoc.canonical, 'https://opaar.shop/shop/turmeric-cleansing-soap/');
  assert.ok(absDoc.description.length >= 120 && absDoc.description.length <= 160);

  // 2. Render every customer route + 404 + brand-preview specimens and audit uniqueness & length
  const allCustomerPages = [
    { path: '/', html: homePage },
    ...products.map(p => ({
      path: productPath(p),
      html: p.model === 'affiliate' ? renderAffiliatePage(p, products) : renderDropshippingPage(p, products)
    })),
    { path: '/shop/', html: renderCollection('dropshipping', products) },
    { path: '/discover/', html: renderCollection('affiliate', products) },
    ...collections.map(c => ({ path: `/shop/${c.slug}/`, html: renderCategoryPage(c, products) })),
    ...sitePages.map(p => ({ path: p.path, html: renderStaticPage(p) })),
    ...journalEntries.map(e => ({ path: journalEntryPath(e), html: renderJournalEntryPage(e, journalEntries) })),
    { path: '/404.html', html: renderNotFoundPage() }
  ];

  const audit = auditRenderedPages(allCustomerPages);
  assert.equal(audit.total, allCustomerPages.length);
  assert.deepEqual(audit.shortDescriptions, [], 'all rendered routes meet 120+ char SEO description floor');
  assert.deepEqual(audit.longDescriptions, [], 'no rendered route exceeds 160 char SEO description ceiling');

  // 3. Homepage, product, and journal OG types & Schema.org structured data alignment
  assert.match(homePage, /"@type":"WebSite"/);
  assert.ok(homePage.includes(`<link rel="canonical" href="${resolveCanonicalUrl('/')}">`));
  assert.match(homePage, /property="og:type" content="website"/);
  assert.match(shopPage, /property="og:type" content="product"/);
  assert.ok(shopPage.includes(`property="og:url" content="${resolveCanonicalUrl('/shop/turmeric-cleansing-soap/')}"`));
  const journalEssayHtml = renderJournalEntryPage(journalEntries[0], journalEntries);
  assert.match(journalEssayHtml, /property="og:type" content="article"/);
  assert.ok(renderNotFoundPage().includes(`<link rel="canonical" href="${resolveCanonicalUrl('/404.html')}">`));

  // 4. Reject duplicate canonical or duplicate meta description across pages
  assert.throws(() => auditRenderedPages([
    { path: '/a/', html: '<link rel="canonical" href="/a/"><meta name="description" content="Same text here">' },
    { path: '/b/', html: '<link rel="canonical" href="/b/"><meta name="description" content="Same text here">' }
  ]), /duplicate meta description/i);
  assert.throws(() => auditRenderedPages([
    { path: '/a/', html: '<link rel="canonical" href="/same/"><meta name="description" content="Unique A">' },
    { path: '/b/', html: '<link rel="canonical" href="/same/"><meta name="description" content="Unique B">' }
  ]), /duplicate canonical/i);

  // 5. Description sanitizer strips no medical/efficacy claims and rejects prohibited wording
  assert.throws(() => normalizeMetaDescription('This oil cures illness rapidly.'), /prohibited claim wording/i);

  // 6. Client runtime site.js syncs canonical & og:url dynamically to active window.location.origin
  const siteJs = await readFile(new URL('../public/assets/site.js', import.meta.url), 'utf8');
  const canonAttrs = new Map([['href', '/shop/turmeric-cleansing-soap/']]);
  const ogAttrs = new Map([['content', '/shop/turmeric-cleansing-soap/']]);
  const canonEl = {
    getAttribute: k => canonAttrs.get(k) ?? null,
    setAttribute: (k, v) => canonAttrs.set(k, String(v))
  };
  const ogEl = {
    getAttribute: k => ogAttrs.get(k) ?? null,
    setAttribute: (k, v) => ogAttrs.set(k, String(v))
  };
  const noop = () => {};
  const fakeWin = {
    location: { origin: 'https://opaar.shop', pathname: '/shop/turmeric-cleansing-soap/' },
    localStorage: { getItem: () => null },
    addEventListener: noop
  };
  const fakeDoc = {
    head: { appendChild: noop },
    querySelectorAll: () => [],
    addEventListener: noop,
    querySelector: sel => sel === 'link[rel="canonical"]' ? canonEl : sel === 'meta[property="og:url"]' ? ogEl : null
  };
  new Function('window', 'document', siteJs)(fakeWin, fakeDoc);
  assert.equal(canonEl.getAttribute('href'), 'https://opaar.shop/shop/turmeric-cleansing-soap/');
  assert.equal(ogEl.getAttribute('content'), 'https://opaar.shop/shop/turmeric-cleansing-soap/');
});

test('Flagship Ashwagandha guide renders inside Plants & practice with AEO/SEO schema, structured tables, OPAAR product bridges, and tiered 32-URL archive', () => {
  const guide = journalEntries.find(e => e.slug === 'ashwagandha-extracts-dosage-safety-guide');
  assert.ok(guide, 'flagship Ashwagandha guide exists in journal.json');
  assert.equal(guide.desk, 'plants-and-practice');
  assert.equal(guide.featured, true);
  validateJournalEntry(guide);

  const guideRoute = journalEntryPath(guide);
  assert.equal(guideRoute, '/journal/plants-and-practice/ashwagandha-extracts-dosage-safety-guide/');
  const guideHtml = renderJournalEntryPage(guide, journalEntries);

  // 1. Featured lead card inside /journal/plants-and-practice/ alongside companion label note
  const plantsHtml = renderStaticPage(pageAt('/journal/plants-and-practice/'));
  assert.match(plantsHtml, new RegExp(`class="v2-journal-lead"[\\s\\S]*?${guideRoute}`));
  assert.match(plantsHtml, /reading-botanical-labels-whole-root-and-rhizome/);

  // 2. On-page SEO + AEO quick answer + chapter TOC + JSON-LD Article, BreadcrumbList & FAQPage
  const descMatch = guideHtml.match(/<meta name="description" content="([^"]*)">/);
  assert.ok(descMatch && descMatch[1].length >= 120 && descMatch[1].length <= 160);
  assert.match(guideHtml, /class="v2-journal-notice"/);
  assert.match(guideHtml, /class="v2-journal-quick-answer"/);
  assert.match(guideHtml, /class="v2-journal-toc"/);
  assert.match(guideHtml, /"@type":"Article"/);
  assert.match(guideHtml, /"@type":"BreadcrumbList"/);
  assert.match(guideHtml, /"@type":"FAQPage"/);
  assert.match(guideHtml, /Can I take ashwagandha with an SSRI or SNRI\?/);

  // 3. Structured tables & content integrity (KSM-66, Sensoril, Shoden, Zenroot, safety, ConsumerLab)
  assert.ok((guideHtml.match(/<table class="v2-journal-table">/g) || []).length >= 7);
  assert.match(guideHtml, /KSM-66/);
  assert.match(guideHtml, /Sensoril/);
  assert.match(guideHtml, /Shoden/);
  assert.match(guideHtml, /Zenroot/);
  assert.match(guideHtml, /PMC10746415/);
  assert.match(guideHtml, /ConsumerLab/);

  // 4. Contextual OPAR product & room links while keeping external third-party brands unlinked
  assert.match(guideHtml, /href="\/shop\/ashwagandha-with-black-pepper\/"/);
  assert.match(guideHtml, /href="\/shop\/herbal-botanicals\/"/);
  assert.match(guideHtml, /href="\/help\/#compliance-faq"/);
  assert.match(guideHtml, /href="\/shop\/"/);
  assert.match(guideHtml, /href="\/discover\/"/);
  assert.doesNotMatch(guideHtml, /href="https?:\/\/(?:www\.)?(?:livemomentous|transparentlabs|thorne|bulksupplements|nootropicsdepot)\./i);

  // 5. Tiered collapsible source URL archive retains all 32 verification URLs
  assert.match(guideHtml, /<details class="v2-source-archive" id="source-verification-archive">/);
  assert.match(guideHtml, /32 stored links/);
  assert.match(guideHtml, /https:\/\/pmc\.ncbi\.nlm\.nih\.gov\/articles\/PMC13436050\//);
  assert.match(guideHtml, /https:\/\/www\.ncbi\.nlm\.nih\.gov\/books\/NBK547858\//);
  assert.match(guideHtml, /https:\/\/www\.drugs\.com\/npp\/ashwagandha\.html/);
  assert.match(guideHtml, /https:\/\/www\.who\.int\/publications\/i\/item\/9789241545536/);

  // 6. Bidirectional link from Ashwagandha product folio back to the flagship guide
  assert.ok(ashwagandhaPage.includes(`href="${guideRoute}"`));
  assert.ok(existsSync(new URL(`../public${guideRoute}index.html`, import.meta.url)), 'Generated flagship Ashwagandha guide HTML exists');
});

test('Clove botanical cluster removes orphan flat URLs, enforces unlinked sourcing scope, and achieves full Ashwagandha parity', () => {
  const cloveSlugs = [
    'clove-complete-guide',
    'clove-research-evidence',
    'clove-oil-toothache',
    'eugenol-explained',
    'using-clove-safely'
  ];

/* The launch switch needs an origin and the owner's opt-in, and the per-page
   gates hold back unverified products and the placeholder contact number.
   These checks hold in whichever mode the suite runs, so a build cannot
   advertise a page it has decided to keep out of the index. */
test('Launch switch follows the configured origin and opt-in, and never indexes a held-back page', async () => {
  const { launch, complianceGate, launchRobots, siteOrigin, siteIndexableOptIn } = await import('../templates/launch.mjs');
  const register = JSON.parse(await readFile(new URL('../data/compliance.json', import.meta.url), 'utf8'));
  const siteData = JSON.parse(await readFile(new URL('../data/site.json', import.meta.url), 'utf8'));

  // Indexing needs both an origin and the owner's opt-in, so the switch can
  // never run without absolute URLs behind it.
  assert.equal(launch.indexing, Boolean(siteOrigin) && siteIndexableOptIn);

  // The compliance gate reads the register, and reports it honestly.
  const settledCount = items => items.filter(item => item.status === 'verified'
    || (item.status === 'not-applicable' && String(item.reason ?? item.note ?? '').trim())).length;
  for (const product of products) {
    const gate = complianceGate(product);
    const record = register.records.find(r => r.id === product.complianceId || r.productId === product.id);
    const items = record?.items || [];
    assert.equal(gate.total, items.length);
    assert.equal(gate.verified, items.filter(item => item.status === 'verified').length);
    assert.equal(gate.settled, settledCount(items));
    assert.equal(gate.passes, gate.total > 0 && gate.settled === gate.total);
  }

  // A gate only ever removes a page from the index.
  const homepage = launchRobots();
  const productGate = launchRobots({ product: products.find(p => p.model !== 'affiliate') });
  for (const gate of [homepage, productGate]) {
    if (gate) assert.match(gate.robots, /^noindex/);
  }

  // In preview mode nothing is gated, because nothing is indexed at all.
  if (!launch.indexing) {
    assert.equal(homepage, null);
    assert.equal(productGate, null);
    return;
  }

  // In launch mode the shared footer is the first gate: a placeholder number on
  // every page would go live everywhere at once.
  if (siteData.contact?.whatsappPlaceholder) {
    assert.ok(homepage, 'a placeholder contact number must hold back the shared footer pages');
  }
  const unverified = products.find(p => !complianceGate(p).passes);
  if (unverified) assert.ok(productGate, 'an unverified product must be held back');
});

test('A control marked not-applicable settles only when its reason is recorded', async () => {
  const { complianceGate, isSettled } = await import('../templates/launch.mjs');
  const register = JSON.parse(await readFile(new URL('../data/compliance.json', import.meta.url), 'utf8'));

  // Only these two states can be settled. pending and not-provided never are,
  // whatever else the item carries, so a note cannot turn missing evidence
  // into a pass.
  assert.equal(isSettled({ status: 'verified' }), true);
  assert.equal(isSettled({ status: 'pending', note: 'waiting' }), false);
  assert.equal(isSettled({ status: 'not-provided', note: 'asked twice' }), false);
  assert.equal(isSettled({ status: 'not-applicable', note: 'not sold here' }), true);
  assert.equal(isSettled({ status: 'not-applicable', reason: 'partner product' }), true);
  assert.equal(isSettled({ status: 'not-applicable', note: '   ' }), false, 'a blank reason is no reason');
  assert.equal(isSettled({ status: 'not-applicable' }), false, 'not-applicable without a reason is still open');

  // The register's own definition of not-applicable is "with the reason
  // recorded", so every such item on disk must actually carry one.
  for (const record of register.records) {
    for (const item of record.items) {
      if (item.status !== 'not-applicable') continue;
      assert.ok(String(item.reason ?? item.note ?? '').trim(), `${record.id}/${item.id} is not-applicable but records no reason`);
    }
  }

  // And on real data the settled count includes those items, so a record with
  // one can reach passes once everything else is verified. This is the case
  // that could never pass before the rule changed.
  const reasoned = products.find(p => complianceGate(p).record?.items.some(
    item => item.status === 'not-applicable' && String(item.reason ?? item.note ?? '').trim()
  ));
  assert.ok(reasoned, 'a product with a reasoned not-applicable item must exist');
  const gate = complianceGate(reasoned);
  const verified = gate.record.items.filter(item => item.status === 'verified').length;
  const notApplicable = gate.record.items.filter(item => item.status === 'not-applicable').length;
  assert.equal(gate.settled, verified + notApplicable);
  assert.ok(gate.settled > gate.verified, 'a reasoned not-applicable lifts settled above verified');
  // Everything else in that record is still open, so the page stays held back.
  assert.equal(gate.passes, gate.settled === gate.total);
});


  const featuredPlantsEntries = journalEntries.filter(
    e => e.desk === 'plants-and-practice' && e.featured === true
  );
  assert.deepEqual(
    featuredPlantsEntries.map(e => e.slug),
    ['ashwagandha-extracts-dosage-safety-guide'],
    'Only the flagship Ashwagandha guide should be featured inside Plants & practice'
  );

  for (const slug of cloveSlugs) {
    const entry = journalEntries.find(e => e.slug === slug);
    assert.ok(entry, `Clove entry exists: ${slug}`);
    assert.equal(entry.desk, 'plants-and-practice');
    assert.equal(Boolean(entry.featured), false);
    assert.equal(entry.showToc, true);
    assert.ok((entry.seo?.title || '').length <= 60, `Clove SEO title <= 60 chars for ${slug}`);
    assert.ok(!entry.relatedProduct?.href, `Clove ${slug} must not link to unready shop room`);
    validateJournalEntry(entry);

    // Orphan flat route deleted; canonical desk route exists
    assert.equal(
      existsSync(new URL(`../public/journal/${slug}/index.html`, import.meta.url)),
      false,
      `Orphan duplicate route public/journal/${slug}/index.html must not exist`
    );
    const canonicalRoute = journalEntryPath(entry);
    assert.equal(canonicalRoute, `/journal/plants-and-practice/${slug}/`);
    assert.ok(
      existsSync(new URL(`../public${canonicalRoute}index.html`, import.meta.url)),
      `Canonical Clove route must exist: public${canonicalRoute}index.html`
    );

    const html = renderJournalEntryPage(entry, journalEntries);
    const articleHtml = html.match(/<article class="v2-finepress">[\s\S]*?<\/article>/)?.[0] || '';
    const relationHtml = articleHtml.match(/<aside class="v2-journal-relation[\s\S]*?<\/aside>/)?.[0] || '';
    const rawDocTitle = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '';
    const docTitle = rawDocTitle.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    assert.ok(docTitle.length <= 60, `Rendered <title> <= 60 chars (${docTitle.length}) for ${slug}: "${docTitle}"`);
    assert.match(articleHtml, /class="v2-journal-notice"/);
    assert.match(articleHtml, /class="v2-journal-quick-answer"/);
    assert.match(articleHtml, /class="v2-journal-toc"/);
    assert.match(articleHtml, /class="v2-journal-list/);
    assert.match(relationHtml, /class="v2-journal-relation v2-journal-relation--scope"/);
    assert.match(relationHtml, /class="v2-journal-relation__status"/);
    assert.doesNotMatch(relationHtml, /href="/, `${slug} sourcing scope must stay unlinked without any href`);
    assert.doesNotMatch(articleHtml, /href="\/shop\/herbal-botanicals\/"/, `${slug} article must not link an unstocked Clove shop route`);
    assert.doesNotMatch(articleHtml, /<p[^>]*>\s*[•●▪]/, `${slug} must use structured lists instead of raw inline bullet glyphs`);
    assert.match(articleHtml, /class="(?:content-links|v2-journal-bridge__links)"[\s\S]*?href="\/journal\/plants-and-practice\//, `${slug} must link into the Clove cluster`);
  }

  // Hub links directly to all four spoken spokes
  const hubEntry = journalEntries.find(e => e.slug === 'clove-complete-guide');
  const hubHtml = renderJournalEntryPage(hubEntry, journalEntries);
  for (const spokeSlug of cloveSlugs.filter(s => s !== 'clove-complete-guide')) {
    assert.match(hubHtml, new RegExp(`href="/journal/plants-and-practice/${spokeSlug}/"`));
  }
});

test('validateJournalEntry enforces Botanical Cluster Blueprint SEO, formatting, and editorial gates', () => {
  const base = structuredClone(journalEntries.find(e => e.slug === 'clove-complete-guide'));
  assert.ok(base);

  const longSeo = structuredClone(base);
  longSeo.seo.title = 'This Botanical Guide Title Is Deliberately Far Too Long For SERPs';
  assert.throws(() => validateJournalEntry(longSeo), /exceeds 60 chars/);

  const rawBullet = structuredClone(base);
  rawBullet.sections[0].paragraphs.push('• Raw bullet inside prose paragraph');
  assert.throws(() => validateJournalEntry(rawBullet), /raw inline bullet characters/);

  const missingNotice = structuredClone(base);
  delete missingNotice.editorialNotice;
  assert.throws(() => validateJournalEntry(missingNotice), /editorialNotice/);

  const missingQuickAnswer = structuredClone(base);
  delete missingQuickAnswer.quickAnswer;
  assert.throws(() => validateJournalEntry(missingQuickAnswer), /quickAnswer/);
});

test('NABAT 15 mL 3-panel Warm Ivory packaging studio sums 13 botanicals to 100%, validates 6.25" × 3.00" geometry, Unani attribution, QR code folio link, and live /shop/nabat/ PDP', async () => {
  await import('../public/assets/nabat-dieline-engine.js');
  const engine = globalThis.NabatDielineEngine;

  const nabatData = JSON.parse(await readFile(new URL('../data/nabat-packaging.json', import.meta.url), 'utf8'));
  assert.equal(nabatData.ingredients.length, 13);
  const pctSum = nabatData.ingredients.reduce((acc, item) => acc + parseFloat(item.pct), 0);
  assert.equal(pctSum, 100, 'NABAT botanical ratios must total 100%');
  assert.equal(nabatData.leafletSections.length, 6);
  assert.equal(nabatData.product.dielineSpec.trimWidthIn, 6.25);
  assert.equal(nabatData.product.dielineSpec.trimHeightIn, 3.0);
  assert.equal(nabatData.product.dielineSpec.glueOverlapIn, 0.25);
  assert.equal(nabatData.product.dielineSpec.panelsCount, 3);
  assert.equal(nabatData.product.runDefaults.researchCenter, 'Chittagong Unani Research Center');
  assert.equal(nabatData.product.runDefaults.qrUrl, 'https://opaar.shop/shop/nabat/');

  // Verify 600 DPI pixel math for 6.25" × 3.00" + 2mm bleed (158.8 × 76.2 mm trim)
  const metrics = engine.computeMetrics({ widthIn: 6.25, heightIn: 3.0, dpi: 600, includeBleed: true });
  assert.equal(metrics.trimMmW, 158.8);
  assert.equal(metrics.trimMmH, 76.2);
  assert.equal(metrics.glueIn, 0.25);
  assert.equal(metrics.pxW, 3846);
  assert.equal(metrics.pxH, 1894);

  const qrMatrix = engine.encodeQr('https://opaar.shop/shop/nabat/');
  assert.equal(qrMatrix.version, 3);
  assert.equal(qrMatrix.size, 29);
  assert.equal(qrMatrix.text, 'https://opaar.shop/shop/nabat/');

  const standaloneQrSvg = engine.buildStandaloneQrSvg('https://opaar.shop/shop/nabat/', { includeCaption: true });
  assert.match(standaloneQrSvg, /width="60mm"/);
  assert.match(standaloneQrSvg, /OPAAR · NABAT 15 mL/);
  assert.match(standaloneQrSvg, /opaar\.shop\/shop\/nabat/);

  const paperWrapSvg = engine.buildSvg({
    variant: 'paper',
    widthIn: 6.25,
    heightIn: 3.0,
    ingredients: nabatData.ingredients,
    runFields: nabatData.product.runDefaults,
    forExport: true
  });
  assert.match(paperWrapSvg, /width="162\.8mm"/);
  assert.match(paperWrapSvg, /height="80\.2mm"/);
  assert.match(paperWrapSvg, /NABAT/);
  assert.match(paperWrapSvg, /نبات/);
  assert.match(paperWrapSvg, /Chittagong Unani Research Center/);
  assert.match(paperWrapSvg, /13 BOTANICALS/);
  assert.match(paperWrapSvg, /HANDMADE BOTANICAL OIL/);
  assert.match(paperWrapSvg, /SCAN FOR PRODUCT FOLIO/);
  assert.match(paperWrapSvg, /opaar\.shop\/shop\/nabat/);
  assert.match(paperWrapSvg, /লবঙ্গ তেল/);
  assert.match(paperWrapSvg, /Clove Oil/);
  assert.match(paperWrapSvg, /গোল মরিচ/);
  assert.match(paperWrapSvg, /Black Pepper/);
  assert.match(paperWrapSvg, /MRP ৳220/);
  assert.doesNotMatch(paperWrapSvg, /8906001015012|Naturally Derived/i, 'Panel 3 replaces EAN-13 with QR and excludes third-party seals');

  assert.ok(engine.BOTTLE_CALIBRATION?.moss && engine.BOTTLE_CALIBRATION?.paper, 'Bottle calibration profiles exist');
  assert.ok(engine.BOTTLE_CALIBRATION.moss.bodyX1 > engine.BOTTLE_CALIBRATION.moss.bodyX0);
  assert.ok(engine.BOTTLE_CALIBRATION.paper.bodyBottomY > engine.BOTTLE_CALIBRATION.paper.bodyTopY);
  assert.equal(typeof engine.renderBottleMockup, 'function');

  // Verify live NABAT PDP at /shop/nabat/
  const nabatProduct = products.find(p => p.slug === 'nabat');
  assert.ok(nabatProduct, 'NABAT product entry exists in pilot-products.json');
  assert.equal(productPath(nabatProduct), '/shop/nabat/');
  assert.equal(nabatProduct.currency, 'BDT');
  assert.equal(nabatProduct.price, null);
  assert.equal(nabatProduct.purchaseOwner, 'preview');
  const nabatPdpHtml = renderDropshippingPage(nabatProduct, products);
  assert.equal((nabatPdpHtml.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(nabatPdpHtml, /Price on request/);
  assert.match(nabatPdpHtml, /MRP ৳220/);
  assert.match(nabatPdpHtml, /data-pdp-whatsapp-order[^>]*data-whatsapp-mode="preorder"/);
  assert.match(nabatPdpHtml, /WhatsApp pre-order inquiry/);
  assert.match(nabatPdpHtml, /Ask about this piece/);
  assert.doesNotMatch(nabatPdpHtml, /data-add-to-cart/);
  assert.match(nabatPdpHtml, /Chittagong Unani Research Center/);
  assert.match(nabatPdpHtml, /nabat-botanical-oil\.avif/);
  assert.match(nabatPdpHtml, /nabat-botanical-oil-moss\.jpg/);
  assert.match(nabatPdpHtml, /nabat-botanical-oil-moss-qr\.jpg/);
  assert.match(nabatPdpHtml, /data-gallery-blend="none"/);
  assert.match(nabatPdpHtml, /data-variant-sku="OPAAR-NB-01A"/);
  assert.match(nabatPdpHtml, /data-variant-sku="OPAAR-NB-01B"/);
  assert.match(nabatPdpHtml, /2 of 5 checks verified/);
  const nabatPublicCopy = nabatPdpHtml.replace(/<section class="compliance-details-section[\s\S]*?<\/section>/, '');
  assert.doesNotMatch(nabatPublicCopy, /arthritis|sinusitis|cures|smoker/i, 'Public PDP copy excludes prohibited disease-cure claims');
  assert.ok(existsSync(new URL('../public/shop/nabat/index.html', import.meta.url)), 'Generated live /shop/nabat/ PDP exists');
  assert.ok(existsSync(new URL('../public/.htaccess', import.meta.url)), 'Hostinger .htaccess rules exist in public/');

  const html = renderNabatPackagingPage();
  assert.match(html, /noindex, nofollow/);
  assert.match(html, /<link rel="canonical" href="[^"]*\/brand-preview\/nabat-packaging\/">/);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /NABAT[\s\S]*نبات/);
  assert.match(html, /Chittagong Unani Research Center/);
  assert.match(html, /6\.25" × 3\.00"/);
  assert.match(html, /\/assets\/brand\/nabat\/nabat-blank-bottle-paper\.jpg/);
  assert.match(html, /\/assets\/brand\/nabat\/nabat-blank-bottle-moss\.jpg/);
  assert.match(html, /data-qr-preview-host/);
  assert.match(html, /data-download-qr-svg/);
  assert.match(html, /data-download-qr-png/);
  assert.match(html, /data-width-choice="6\.25" aria-pressed="true"/);
  assert.match(html, /data-surface-choice="paper" aria-pressed="true"/);
  assert.match(html, /data-bottle-mockup="paper"/);
  assert.match(html, /data-bottle-mockup="moss"/);
  assert.match(html, /data-rotate-preset="115"/);
  assert.match(html, /data-rotate-slider/);
  assert.match(html, /data-download-mockup="paper"/);
  assert.match(html, /data-download-mockup="moss"/);
  assert.match(html, /data-label-stage="paper"/);
  assert.match(html, /data-label-stage="moss" hidden/);
  assert.match(html, /#2F332B/);
  assert.match(html, /#C5AD70/);
  assert.match(html, /#F4F2EE/);
  assert.match(html, /লবঙ্গ তেল[\s\S]*?Clove Oil/);
  assert.match(html, /গোল মরিচ[\s\S]*?Black Pepper/);
  assert.match(html, /১–৫ বছর/);
  assert.match(html, /২ ফোঁটা/);
  assert.match(html, /data-download-png="paper"/);
  assert.match(html, /data-download-jpg="paper"/);
  assert.match(html, /data-download-svg="paper"/);
  assert.match(html, /data-download-png="moss"/);
  assert.match(html, /data-download-jpg="moss"/);
  assert.match(html, /data-download-svg="moss"/);
  assert.ok(existsSync(new URL('../public/brand-preview/nabat-packaging/index.html', import.meta.url)), 'Generated NABAT packaging studio exists');
});

test('OPAAR gold identity specimen renders smooth Cormorant Garamond Bezier lockups, transparent gold favicons, and opaar.shop previews cleanly', async () => {
  await import('../public/assets/opaar-lockup-engine.js');
  const lockupEngine = globalThis.OpaarLockupEngine;
  const { renderOpaarRebrandPage } = await import('../templates/opaar-rebrand.mjs');

  assert.equal(lockupEngine.GOLD_HEX, '#C5AD70');
  for (const ch of ['O', 'P', 'A', 'R']) {
    const g = lockupEngine.CORMORANT_OPAR.glyphs[ch];
    assert.ok(g && g.d.includes('Q '), `Missing quadratic Bezier curves for glyph ${ch}`);
  }

  assert.equal(lockupEngine.DEFAULT_TRACKING, 75);
  const horizontalMoss = lockupEngine.buildLockupSpec({ layout: 'horizontal', textColor: '#FFFFFF' });
  const stackedPaper = lockupEngine.buildLockupSpec({ layout: 'stacked', textColor: '#2F332B' });
  const wordmarkGold = lockupEngine.buildLockupSpec({ layout: 'wordmark', textColor: '#C5AD70' });

  const capPx = lockupEngine.CORMORANT_OPAR.capHeight * horizontalMoss.scale;
  const markRatio = horizontalMoss.markBox.h / capPx;
  assert.ok(markRatio >= 1.48 && markRatio <= 1.54, `Expected ~1.5x mark-to-letter height ratio, got ${markRatio.toFixed(2)}`);
  assert.ok(horizontalMoss.width > 1600 && horizontalMoss.height === 480, 'Horizontal lockup uses high-res 1.5x coordinate space');
  assert.match(horizontalMoss.svg, /fill="#FFFFFF"/);
  assert.match(horizontalMoss.svg, /fill-rule="nonzero"/);
  assert.match(stackedPaper.svg, /fill="#2F332B"/);
  assert.doesNotMatch(wordmarkGold.svg, /<image\b/);

  const html = renderOpaarRebrandPage();
  assert.match(html, /noindex, nofollow/);
  assert.match(html, /<link rel="canonical" href="[^"]*\/brand-preview\/opaar-rebrand\/">/);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /opaar\.shop/);
  assert.match(html, /hello@opaar\.shop/);
  assert.doesNotMatch(html, /opaar\.co\.uk|Original · OPAR|opar\.shop/);
  assert.match(html, /data-tracking-slider/);
  assert.match(html, /data-ink-choice="flagship"/);
  assert.match(html, /data-ink-choice="ivory"/);
  assert.match(html, /data-ink-choice="sage"/);
  assert.match(html, /data-download-svg="moss"/);
  assert.match(html, /data-download-png="paper"/);
  assert.ok(existsSync(new URL('../public/brand-preview/opaar-rebrand/index.html', import.meta.url)), 'Generated OPAAR specimen exists');
  assert.ok(existsSync(new URL('../public/assets/brand/opaar/opaar-lockup-moss.svg', import.meta.url)), 'Static OPAAR moss lockup SVG exists');
  assert.ok(existsSync(new URL('../public/assets/brand/opaar/opaar-lockup-paper.svg', import.meta.url)), 'Static OPAAR paper lockup SVG exists');
  assert.ok(existsSync(new URL('../public/assets/brand/opaar/opaar-wordmark-white.svg', import.meta.url)), 'Static OPAAR pure white wordmark SVG exists');
  assert.ok(existsSync(new URL('../public/assets/brand/opaar/opaar-mark-gold-2400.png', import.meta.url)), '2400px Antique Gold symbol exists');
  assert.ok(existsSync(new URL('../public/assets/brand/opaar/favicon/favicon.ico', import.meta.url)), 'Live transparent gold favicon.ico exists');
  assert.ok(existsSync(new URL('../public/assets/brand/opaar/favicon/favicon-180.png', import.meta.url)), 'Live transparent gold 180px icon exists');
});

test('Bangladesh launch readiness: direct WhatsApp ordering on cart & PDPs, Bangladesh COD checkout default, and USD/BDT formatting', async () => {
  assert.equal(formatMoney(220, 'BDT'), '৳220');
  assert.equal(formatMoney(9.5, 'USD'), '$9.50');

  // Active PDPs include direct WhatsApp order CTA & dynamic pricing attributes; no GBP currency leakage
  assert.match(shopPage, /Order via WhatsApp/);
  assert.match(shopPage, /data-pdp-whatsapp-order[^>]*data-whatsapp-mode="order"/);
  assert.doesNotMatch(shopPage, /GBP|£/);

  // Cart page offers delivery zone selector + direct WhatsApp checkout action alongside Proforma Inquiry
  assert.match(cartPage, /data-cart-delivery/);
  assert.match(cartPage, /Inside Dhaka, Bangladesh/);
  assert.match(cartPage, /data-cart-whatsapp/);
  assert.match(cartPage, /Continue to Proforma Inquiry/);

  const cartPageJs = await readFile(new URL('../public/assets/cart-page.js', import.meta.url), 'utf8');
  assert.match(cartPageJs, /function currencyTotalsSummary/);
  assert.match(cartPageJs, /function syncWhatsAppLink/);

  // Checkout page prioritizes Bangladesh, COD default, and WhatsApp follow-up link
  assert.match(checkoutPage, /<option>Bangladesh<\/option>/);
  assert.match(checkoutPage, /Cash on Delivery \(COD\) in Bangladesh after WhatsApp confirmation" checked/);
  assert.match(checkoutPage, /Regional mobile wallet on confirmation/);
  assert.match(checkoutPage, /data-checkout-whatsapp[^>]*data-whatsapp-base=/);
});




