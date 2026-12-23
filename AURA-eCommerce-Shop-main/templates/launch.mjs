/**
 * The launch switch, derived from one value: the site origin.
 *
 * A relative canonical cannot identify a page, and a sitemap full of relative
 * <loc> entries is rejected, so indexing only makes sense once a real origin
 * exists. Indexing is switched on by two conditions together: an origin is set
 * (SITE_URL or APP_URL) and the owner opts in (SITE_INDEXABLE=true or --live).
 * When both hold, canonicals, JSON-LD URLs and sitemap entries become absolute,
 * robots.txt allows crawling and pages carry `index, follow`. Otherwise nothing
 * is advertised.
 *
 * The switch is not all-or-nothing. Two kinds of page stay noindex even at
 * launch, each for a reason the build can check:
 *
 *   - A product page stays noindex until every compliance item for it is
 *     settled: `verified`, or `not-applicable` with its reason recorded. A
 *     crawlable page offering a price is a public offer, and compliance.json
 *     exists precisely to stop an unverified offer going out.
 *   - A page whose copy still carries a placeholder contact number stays
 *     noindex until the owner supplies the real one.
 *
 * Both are gates, not judgements: verify the register, or fill in the contact
 * number, and the next build indexes the page without anyone editing a flag.
 */

import { readFileSync } from 'node:fs';
import { getConfiguredOrigin } from './seo-service.mjs';

const complianceRegister = JSON.parse(readFileSync(new URL('../data/compliance.json', import.meta.url), 'utf8'));
const site = JSON.parse(readFileSync(new URL('../data/site.json', import.meta.url), 'utf8'));

export const siteOrigin = getConfiguredOrigin();
export const siteIndexableOptIn = process.env.SITE_INDEXABLE === 'true' || process.argv.includes('--live');

export const launch = {
  origin: siteOrigin,
  indexing: Boolean(siteOrigin) && siteIndexableOptIn,
  generatedAt: new Date().toISOString()
};

export function absoluteUrl(path) {
  return siteOrigin ? `${siteOrigin}${path}` : path;
}

/**
 * The owner clears `contact.whatsappPlaceholder` in data/site.json when the
 * real number goes in. The footer prints the number on every page, so a
 * placeholder there would go live everywhere at once; this flag holds the
 * whole site back until it is cleared.
 */
export function hasPlaceholderContact() {
  return Boolean(site.contact?.whatsappPlaceholder);
}

export function complianceRecordFor(product) {
  return complianceRegister.records.find(
    record => record.id === product.complianceId || record.productId === product.id
  ) || null;
}

/**
 * An item is settled when it can no longer be a source of an unverified claim:
 * either the evidence was checked, or the register says the control does not
 * apply. `not-applicable` only counts with the reason the register requires
 * recorded on the item, so it cannot be used to wave a control through by
 * changing one word. `note` and `reason` are both accepted because the register
 * uses `note` for the recorded reason today.
 */
export function isSettled(item) {
  if (item.status === 'verified') return true;
  if (item.status !== 'not-applicable') return false;
  return Boolean(String(item.reason ?? item.note ?? '').trim());
}

export function complianceGate(product) {
  const record = complianceRecordFor(product);
  const items = record?.items || [];
  const verified = items.filter(item => item.status === 'verified').length;
  const settled = items.filter(isSettled).length;
  return {
    record,
    verified,
    settled,
    total: items.length,
    passes: items.length > 0 && settled === items.length
  };
}

/**
 * Returns the robots directive for a generated page, or null to let
 * documentPage() decide from the launch switch. Only ever returns a noindex
 * value: a page may opt out of indexing, never into it. A page that already
 * asks for something stricter than this gate (the 404 asks for nofollow)
 * keeps its own directive.
 */
export function launchRobots({ product = null, robots = null } = {}) {
  if (!launch.indexing) return null;
  if (robots && robots !== 'index, follow') return null;
  const reasons = [];
  if (product && !complianceGate(product).passes) reasons.push('compliance register not fully verified');
  if (hasPlaceholderContact()) reasons.push('placeholder contact number');
  if (!reasons.length) return null;
  return { robots: 'noindex, follow', reason: reasons.join('; ') };
}
