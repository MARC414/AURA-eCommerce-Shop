import { readFile, mkdir, writeFile, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MODELS, validateProduct, productPath, renderDropshippingPage, renderAffiliatePage, renderCollection, renderCategoryPage, renderStaticPage, renderHomePage, renderNotFoundPage, journalEntryPath, validateJournalEntry, renderJournalEntryPage, auditRenderedPages } from '../templates/product-pages.mjs';
import { generateBrandPreview } from './generate-brand-preview.mjs';
import { renderNabatPackagingPage } from '../templates/nabat-packaging.mjs';
import { getOpaarVectorAssets, renderOpaarRebrandPage } from '../templates/opaar-rebrand.mjs';
import { getConfiguredOrigin, resolveCanonicalUrl } from '../templates/seo-service.mjs';
import { launch, launchRobots } from '../templates/launch.mjs';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const products = JSON.parse(await readFile(join(projectRoot, 'data/pilot-products.json'), 'utf8'));
const collections = JSON.parse(await readFile(join(projectRoot, 'data/collections.json'), 'utf8'));
const sitePages = JSON.parse(await readFile(join(projectRoot, 'data/pages.json'), 'utf8'));
const journalEntries = JSON.parse(await readFile(join(projectRoot, 'data/journal.json'), 'utf8'));
const brand = JSON.parse(await readFile(join(projectRoot, 'data/brand.json'), 'utf8'));
const BRAND = brand.name;
const paths = new Set();
const ids = new Set();

for (const product of products) {
  validateProduct(product);
  const route = productPath(product);
  if (paths.has(route) || ids.has(product.id)) throw new Error(`Duplicate product: ${product.id}`);
  paths.add(route);
  ids.add(product.id);
}

// T4: the homepage is the generated document at `/`. It is built first, so the
// sitemap opens with it and every other page's link to `/` resolves against a
// page in the same pass.
const pages = [
  { path: '/', html: renderHomePage(products) },
  ...products.map(product => ({
    path: productPath(product),
    html: product.model === 'affiliate'
      ? renderAffiliatePage(product, products)
      : renderDropshippingPage(product, products)
  }))
];

for (const [model, definition] of Object.entries(MODELS)) {
  pages.push({ path: definition.path, html: renderCollection(model, products) });
}

for (const collection of collections) {
  const path = `/shop/${collection.slug}/`;
  if (paths.has(path)) throw new Error(`Duplicate category path: ${path}`);
  paths.add(path);
  pages.push({ path, html: renderCategoryPage(collection, products) });
}

for (const page of sitePages) {
  pages.push({ path: page.path, html: renderStaticPage(page) });
}

for (const entry of journalEntries) {
  validateJournalEntry(entry);
  const path = journalEntryPath(entry);
  if (paths.has(path)) throw new Error(`Duplicate journal path: ${path}`);
  paths.add(path);
  pages.push({ path, html: renderJournalEntryPage(entry, journalEntries) });
}

const allPaths = new Set();
for (const page of pages) {
  if (allPaths.has(page.path)) throw new Error(`Duplicate page path: ${page.path}`);
  allPaths.add(page.path);
}

const notFoundHtml = renderNotFoundPage();

const seoAudit = auditRenderedPages([...pages, { path: '/404.html', html: notFoundHtml }]);
console.log(`SEO audit passed: ${seoAudit.total} documents have unique canonicals and unique meta descriptions.`);

// Rule: never ship an internal link to a page that does not exist. `/` is now
// one of the generated pages, so it is resolved like any other instead of being
// waved through. Validate the static 404 recovery document as well.
const broken = new Set();
for (const page of [...pages, { path: '/404.html', html: notFoundHtml }]) {
  for (const match of page.html.matchAll(/href="(\/[^"#]*)"/g)) {
    const href = match[1].split('?')[0];
    if (href.startsWith('/assets/')) continue;
    // 404.html is a flat file, not a directory with index.html
    if (href === '/404.html') continue;
    const route = href.endsWith('/') ? href : `${href}/`;
    if (allPaths.has(route)) continue;
    if (!existsSync(join(projectRoot, 'public', route.slice(1), 'index.html'))) {
      broken.add(`${page.path} → ${href}`);
    }
  }
}
if (broken.size) throw new Error(`Broken internal links:\n${[...broken].join('\n')}`);

// The renderers decide robots, so the sitemap is built from what they wrote.
// A page is held back only when the launch gate marked it noindex; in preview
// mode every page is noindex but the sitemap is still the complete map, which
// is what check-site and the tests read.
const productByPath = new Map(products.map(product => [productPath(product), product]));
const gateFor = page => launchRobots({ product: productByPath.get(page.path) || null });
const sitemapPages = pages.filter(page => !gateFor(page));
const noindexGates = pages
  .filter(page => gateFor(page))
  .map(page => `${page.path} (${gateFor(page).reason})`);
if (launch.indexing) {
  console.log(`Launch mode: indexing at ${launch.origin}. ${sitemapPages.length} of ${pages.length} pages in the sitemap.`);
  for (const gate of noindexGates) console.log(`  noindex: ${gate}`);
} else {
  console.log(`Preview mode: SITE_URL is not set, so no page is indexable and the sitemap stays relative.`);
}

for (const page of pages) {
  const destination = join(projectRoot, 'public', page.path.slice(1), 'index.html');
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, page.html, 'utf8');
  if (page.path === '/') {
    await writeFile(join(projectRoot, 'index.html'), page.html, 'utf8');
  }
  console.log(`Generated ${page.path}`);
}

await writeFile(join(projectRoot, 'public/404.html'), notFoundHtml, 'utf8');
console.log('Generated /404.html (excluded from sitemap & search index)');

// Retired prototype surfaces. The production storefront has no preview index,
// and T4 replaced the `/home-preview/` trial route with the real `/`.
await rm(join(projectRoot, 'public/templates'), { recursive: true, force: true });
await rm(join(projectRoot, 'public/preview'), { recursive: true, force: true });
await rm(join(projectRoot, 'public/home-preview'), { recursive: true, force: true });
await rm(join(projectRoot, 'public/v2'), { recursive: true, force: true });

// Sweep stale journal directories (e.g., flat-slug orphan folders at /journal/<slug>/
// or retired entry slugs inside a desk) so canonicals and sitemap never diverge.
const journalPublicRoot = join(projectRoot, 'public/journal');
if (existsSync(journalPublicRoot)) {
  const validDesks = new Set(['plants-and-practice', 'mind-and-body', 'worldly-and-divine']);
  const slugsByDesk = new Map([...validDesks].map(desk => [desk, new Set()]));
  for (const entry of journalEntries) {
    if (slugsByDesk.has(entry.desk)) slugsByDesk.get(entry.desk).add(entry.slug);
  }
  for (const item of await readdir(journalPublicRoot, { withFileTypes: true })) {
    if (!item.isDirectory()) continue;
    const itemPath = join(journalPublicRoot, item.name);
    if (!validDesks.has(item.name)) {
      await rm(itemPath, { recursive: true, force: true });
      console.log(`Removed orphan journal directory /journal/${item.name}/`);
      continue;
    }
    const activeSlugs = slugsByDesk.get(item.name);
    for (const sub of await readdir(itemPath, { withFileTypes: true })) {
      if (sub.isDirectory() && !activeSlugs.has(sub.name)) {
        await rm(join(itemPath, sub.name), { recursive: true, force: true });
        console.log(`Removed stale journal directory /journal/${item.name}/${sub.name}/`);
      }
    }
  }
}

const sectionLabel = page => {
  if (page.path.startsWith('/policies/')) return 'Policy';
  if (page.section === 'perennis') return 'Perennis';
  if (page.section === 'journal') return 'Journal';
  if (page.section === 'about') return BRAND;
  if (page.checkout) return 'Checkout';
  if (page.orderTracking) return 'Client care';
  if (page.account) return 'Account';
  return 'Page';
};
const categoryCount = collection => products.filter(product =>
  product.model === 'dropshipping' && (collection.matches || []).includes(product.category)
).length;
const searchIndex = [
  {
    title: `${BRAND} home`,
    description: 'Objects and knowledge for a slower, more awake life.',
    href: '/',
    type: 'Home',
    keywords: ['opar', 'shop', 'library', 'perennis', 'journal']
  },
  ...collections.map(collection => ({
    title: collection.heading,
    description: collection.description,
    href: `/shop/${collection.slug}/`,
    type: 'Category',
    keywords: [collection.label, collection.eyebrow, ...(collection.matches || []), categoryCount(collection) ? 'pieces' : 'coming soon']
  })),
  ...products.map(product => ({
    title: product.name,
    description: product.tagline,
    href: productPath(product),
    type: product.model === 'affiliate' ? 'Partner offer' : `${BRAND} shop`,
    keywords: [product.category, ...(product.seo?.keywords || [])]
  })),
  ...sitePages
    .filter(page => !page.search)
    .map(page => ({
      title: page.heading,
      description: page.description,
      href: page.path,
      type: sectionLabel(page),
      keywords: [page.eyebrow, page.label]
    })),
  ...journalEntries.map(entry => ({
    title: entry.title,
    description: entry.deck,
    href: journalEntryPath(entry),
    type: 'Journal',
    keywords: [entry.deskLabel, ...(entry.seo?.keywords || [])]
  }))
];
await writeFile(join(projectRoot, 'public/assets/search-index.json'), `${JSON.stringify(searchIndex, null, 2)}\n`, 'utf8');
console.log(`Generated /assets/search-index.json (${searchIndex.length} entries)`);

// Public catalogue for the wishlist page. Only fields already shown on a
// product page; no supplier URL, cost, or internal note.
const catalogue = products.map(product => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  path: productPath(product),
  model: product.model,
  purchaseOwner: product.purchaseOwner,
  category: product.category,
  tagline: product.tagline,
  price: product.price,
  currency: product.currency || 'USD',
  samplePricing: Boolean(product.samplePricing),
  imageUrl: product.images.find(image => !image.isEmptyMount && !image.isPlaceholder)?.src
    || product.images.find(image => !image.isEmptyMount)?.src
    || product.images[0].src
}));
await writeFile(join(projectRoot, 'public/assets/catalogue.json'), `${JSON.stringify(catalogue, null, 2)}\n`, 'utf8');
console.log(`Generated /assets/catalogue.json (${catalogue.length} entries)`);

const configuredOrigin = getConfiguredOrigin();

// Launch switch: pages stay noindex + disallowed until the go-live domain is
// set AND the owner opts in with SITE_INDEXABLE=true or --live. The per-page
// gates above keep unverified products and placeholder contact pages out of
// the sitemap even when the switch is on.
// Allowing crawling is only meaningful when at least one page cleared its
// gates. An allow-all robots.txt with an empty sitemap tells search engines to
// crawl a site that says every page is noindex, so the switch follows the
// sitemap, not the flag alone.
const liveCrawl = launch.indexing && sitemapPages.length > 0;
const robotsTxt = liveCrawl
  ? `# ${BRAND} — live storefront indexing enabled\nUser-agent: *\nAllow: /\nDisallow: /brand-preview/\nDisallow: /order/\nSitemap: ${resolveCanonicalUrl('/sitemap.xml', { origin: configuredOrigin })}\n`
  : launch.indexing
    ? `# ${BRAND} — indexing is switched on, but every page is still held back by a launch gate\nUser-agent: *\nDisallow: /\n`
    : `# ${BRAND} — indexing is switched off until the launch domain is set\nUser-agent: *\nDisallow: /\n`;

/* robots.txt and sitemap.xml are tracked in public/, and their content depends
   on the build mode: relative paths and disallow-all in preview, absolute URLs
   and allow-all at launch. Writing launch output over the tracked files would
   leave a publish signal in the working tree for anyone to commit by accident,
   so only a preview build writes to public/. A launch build parks its output in
   a temp directory and `apply-launch-output.mjs` moves it into dist/ after vite
   has copied the preview files across. The repo therefore always holds the
   preview versions, whatever mode was last built. */
const launchOutputDir = join(tmpdir(), 'opaar-launch-output');
const robotsPath = launch.indexing ? join(launchOutputDir, 'robots.txt') : join(projectRoot, 'public/robots.txt');
if (launch.indexing) await mkdir(launchOutputDir, { recursive: true });
await writeFile(robotsPath, robotsTxt, 'utf8');
console.log(`Generated /robots.txt (${liveCrawl ? `live: ${configuredOrigin}` : launch.indexing ? `held back: ${noindexGates.length} pages gated` : 'launch switch: disallow all'})`);

/* Every generated page that passed its gates is in the sitemap. A route that
   must exist but must not be advertised (the hand-authored /brand-preview/) is
   not generated at all, so it cannot leak in here; `npm run check:site` reports
   any page the sitemap does not list. */
const sitemapUrls = sitemapPages
  .map(page => {
    const loc = launch.indexing ? resolveCanonicalUrl(page.path, { origin: configuredOrigin }) : page.path;
    return `  <url><loc>${loc}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`;
  })
  .join('\n');
const sitemapPath = launch.indexing ? join(launchOutputDir, 'sitemap.xml') : join(projectRoot, 'public/sitemap.xml');
await writeFile(
  sitemapPath,
  `<?xml version="1.0" encoding="UTF-8"?>\n<!-- ${launch.indexing ? `Live sitemap for ${configuredOrigin}` : 'Launch switch: pages are noindex until the domain is set. Make loc absolute at go-live.'} -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`,
  'utf8'
);
console.log('Generated /sitemap.xml');

// Review documents use explicit specimen options; never add them to customer discovery.
const brandPreview = await generateBrandPreview(projectRoot);
console.log(`Generated ${brandPreview.documents.length} noindex brand specimens (excluded from sitemap & search)`);

const nabatStudioDir = join(projectRoot, 'public/brand-preview/nabat-packaging');
await mkdir(nabatStudioDir, { recursive: true });
await writeFile(join(nabatStudioDir, 'index.html'), renderNabatPackagingPage(), 'utf8');
console.log('Generated /brand-preview/nabat-packaging/ (noindex packaging & leaflet studio)');

const opaarAssetsDir = join(projectRoot, 'public/assets/brand/opaar');
await mkdir(opaarAssetsDir, { recursive: true });
for (const [assetName, svgMarkup] of getOpaarVectorAssets()) {
  await writeFile(join(opaarAssetsDir, assetName), svgMarkup, 'utf8');
}
const opaarPreviewDir = join(projectRoot, 'public/brand-preview/opaar-rebrand');
await mkdir(opaarPreviewDir, { recursive: true });
await writeFile(join(opaarPreviewDir, 'index.html'), renderOpaarRebrandPage(), 'utf8');
console.log('Generated /brand-preview/opaar-rebrand/ (noindex OPAAR gold identity & opaar.shop specimen)');

console.log(`Generated ${pages.length} pages. Browser-local cart, requests and newsletter; no payment calls.`);
