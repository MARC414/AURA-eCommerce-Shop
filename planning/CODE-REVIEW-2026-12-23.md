# Code Review: PR #4, indexing gates (merge `626ddeb`, diff `1270dcd..175ed08`)

**Verdict**: Ship. The launch switch works in all three modes. The remaining findings are about tests and workflow, not about anything that publishes wrongly.
**Findings**: 0 critical, 1 high, 2 medium, 1 low, 1 retracted

> **Correction, 2026-12-23.** The first version of this review reported a high-severity bug that does not exist. It was wrong and is retracted below. The rest of the report was re-checked against real builds; corrections are marked in place.

Scope: `templates/launch.mjs` (new), `templates/chrome.mjs`, `templates/product-page.mjs`, `scripts/generate-product-pages.mjs`, `scripts/check-site.mjs`, `tests/product-pages.test.mjs`, `data/journal.json` (eugenol entry). Generated `public/` output was read, not reviewed line by line.

Read-only review. No file in the app was changed. Every finding below was re-tested by building in each mode; the working tree was left byte-identical to HEAD.

## Retracted

### ~~1. A launch build strips `nofollow` from the brand specimens and the 404~~

**This finding was wrong.** It is kept here so the error is on record, not quietly deleted.

The original claim was that `chrome.mjs:246` passed `launchRobots`'s `null` straight into `resolveDocumentSeo`, which would fall back to `noindex, follow` and drop `nofollow`. It does not. `chrome.mjs:261` reads:

```js
robots: gate ? gate.robots : robots,
```

so when the gate returns `null` for a page that set its own directive, the page's own `robots` value is passed through and survives.

**Verified in both modes** (same `documentPage` call, `robots: 'noindex, nofollow'`, `previewLabel: 'Review only'`):

- preview mode: `<meta name="robots" content="noindex, nofollow">`
- launch mode (`SITE_URL` + `SITE_INDEXABLE=true`): `<meta name="robots" content="noindex, nofollow">`

And in the real launch build, `dist/404.html` and `dist/brand-preview/opaar-rebrand/index.html` both carry `noindex, nofollow`. The suite passes 96/96 in launch mode, including the 404 assertion the original review predicted would fail.

**Lesson for later reviews**: trace the value to the line that consumes it before reporting a fallback bug.

## High

### ~~1.~~ 2. The suite is never run in launch mode, and no CI runs the tests at all (`tests/product-pages.test.mjs`, `.github/`)

**Category**: Correctness, A02 Security Misconfiguration | **Confidence**: High
**Evidence**: `launchRobots()` returns `null` when `robots` is set to anything other than `'index, follow'`, meaning "leave the page alone". But `chrome.mjs:246` passes that `null` to `resolveDocumentSeo` as `robots`, where `null` falls back to the launch switch:

```js
const resolvedRobots = robots || seoOpts.robots || (isSpecimen ? 'noindex, nofollow' : (indexable ? 'index, follow' : 'noindex, follow'));
```

With `indexable: true` the specimen gets `noindex, follow`, which drops `nofollow`.

**Reproduced**: rendering the same `documentPage` call with `previewLabel: 'Review only'` gives

- preview mode: `<meta name="robots" content="noindex, nofollow">`
- launch mode: `<meta name="robots" content="noindex, follow">`

The 404 is affected the same way, because `app-pages.mjs:1074` passes `robots: 'noindex, nofollow'`. Its own test (`product-pages.test.mjs:1273`) would fail in launch mode.

**Category**: Missing coverage on the path that publishes | **Confidence**: High
**Evidence**: `npm run test:templates` runs without `SITE_URL`/`SITE_INDEXABLE`, so `launch.indexing` is `false` and the gate is inactive. The new launch test in `tests/product-pages.test.mjs` exercises `launchRobots` directly, but the pages are rendered with the switch off, so no rendered page is ever checked in launch mode. Separately, there is no `.github/workflows/` file: CI on PR #4 was Cloudflare Pages only, so the 96 tests never run in CI in either mode.

**Impact**: the branch that decides whether the site gets indexed is the one branch with no rendered-page coverage. It happens to be correct today (verified by hand), but a future change to the fallback in `resolveDocumentSeo` would not be caught.

**Fix**: add a launch-mode run that renders the actual pages with the switch on. Because `launch` is read at import time, it needs its own process:

```
SITE_URL=https://example.test SITE_INDEXABLE=true npm run test:templates
```

Assert there: the 404 and a brand specimen keep `noindex, nofollow`; a held-back product page is `noindex, follow`; and no page is `index, follow` while any gate is open. Run both modes in CI, which also needs the workflow file that does not exist yet.

## Medium

### 3. `not-applicable` can never satisfy the compliance gate (`templates/launch.mjs:69`)

**Category**: Correctness, business rule | **Confidence**: High
**Evidence**: `passes: items.length > 0 && verified === items.length`. `data/compliance.json` defines `not-applicable` as "This control does not apply to this product, with the reason recorded", which is a legitimate pass. `cmp-cleansing-pads` already has one such item, `cp-claims`, and it does carry the required reason in its `note`: "OPAAR publishes no claim about a partner product. Descriptions link to the merchant." The register is internally consistent; the gate just cannot read it.

Measured gate output on real product data today: Turmeric Pads 0 verified of 5 (1 `not-applicable`), NABAT 2 of 5, every other product 0, and the six construction samples 0 of 0. All 11 held back.

**Impact**: once every open item is cleared, a record containing a `not-applicable` row can never reach `verified === total`, so that product stays noindex permanently with no visible reason. The owner would have to change the item to `verified`, which misstates the evidence.

**Fix**:

```js
const settled = items.filter(item => item.status === 'verified' || item.status === 'not-applicable').length;
passes: items.length > 0 && settled === items.length
```

Confirm with the owner first: the register's own wording supports it, but the stricter reading may be deliberate.

### 4. Sitemap and robots are written into tracked files, so mode leaks into the repo (`scripts/generate-product-pages.mjs`, `tests/`)

**Category**: Correctness, test fragility | **Confidence**: High
**Evidence**: `public/sitemap.xml` and `public/robots.txt` are tracked. Both are mode-dependent (relative + disallow-all in preview, absolute + allow in launch). `tests/product-pages.test.mjs` reads `public/sitemap.xml` in five places and `brand-preview.test.mjs` reads it once.

**Reproduced**: ran `SITE_URL=https://opaar.shop SITE_INDEXABLE=true npm run build` and compared the tracked files against HEAD with `git diff --numstat`:

```
1    1    AURA-eCommerce-Shop-main/public/robots.txt
2    59   AURA-eCommerce-Shop-main/public/sitemap.xml
```

`public/robots.txt` flipped its comment to "indexing is switched on", and `public/sitemap.xml` lost 58 entries, because in this state every page is gated. A preview rebuild restored both exactly.

**Impact**: a launch-mode build leaves a mode-dependent `robots.txt` and an emptied sitemap in tracked files. Committing that state is an accidental publish signal. Running the tests after a launch build also reads the emptied sitemap, which looks like a code fault rather than a stale artefact.

**Fix that keeps the sync intact**: leave the files where they are and make the tests independent of them, by rendering the pages in-process and asserting on the sitemap list the generator builds. Do not delete or untrack `public/sitemap.xml` or `public/robots.txt` without first confirming AI Studio does not read them. Always commit the preview build, never a launch build.

## Low

- `templates/launch.mjs:26` reads `compliance.json` and `site.json` at import time, so `launch` is fixed for the life of the process. Fine for a build script, surprising for tests and any future server render.
- `launch.generatedAt` is never read. Harmless.

## What is solid

- Putting the gate in `documentPage()` rather than a post-pass over the HTML means a page cannot be advertised while telling crawlers to drop it, and it covers every renderer including ones added later.
- `check-site.mjs` runs inside `npm run build`, so a launch build that lists a non-indexable page fails the build rather than shipping.
- The throwaway build with the gates cleared was verified end to end: 52 of 58 pages listed, six unrecorded samples held back, absolute canonicals, live `robots.txt`.

## Verification run, 2026-12-23

Every mode was built and tested in place. The tree was left byte-identical to HEAD.

| Mode | `npm run build` | `npm run test:templates` | `robots.txt` |
|---|---|---|---|
| Preview (no env) | pass, 61 routes, 58 sitemap entries | 96/96 pass | disallow-all |
| Launch (`SITE_URL` + `SITE_INDEXABLE=true`) | pass, all checks | 96/96 pass | "switched on, but every page is held back", disallow-all |

Spot-checked in the launch build: `dist/index.html` and `dist/shop/ashwagandha-with-black-pepper/index.html` are `noindex, follow` with absolute canonicals; `dist/404.html` and `dist/brand-preview/opaar-rebrand/index.html` keep `noindex, nofollow`; `dist/sitemap.xml` has 0 `<loc>` entries. Every product is held back, which is correct while the compliance register is open.

Note on timing: the launch build took over five minutes in this session against roughly one for preview. Output was buffered behind a pipe, so it looked stalled. Re-run without piping if a build appears to hang.

## Not reviewed

- The full generated `public/` tree and the upstream OPAAR rebrand, currency and NABAT commits, which predate this diff.
- AI Studio sync behaviour: no knowledge of what it reads from the repo, so finding 4 carries that caveat.
