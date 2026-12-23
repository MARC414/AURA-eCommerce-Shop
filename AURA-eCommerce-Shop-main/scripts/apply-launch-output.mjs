/**
 * Moves the launch-mode robots.txt and sitemap.xml into dist/.
 *
 * The generator writes those two files to a temp directory when indexing is
 * switched on, because their launch versions must never land in the tracked
 * copies under public/ (see generate-product-pages.mjs). Vite copies public/
 * into dist/ first, so the preview versions arrive there; this script replaces
 * them with the launch versions before check-site runs.
 *
 * In preview mode it does nothing: dist/ already has the right files.
 */

import { copyFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { launch } from '../templates/launch.mjs';

if (!launch.indexing) {
  console.log('Launch output: not indexing, dist/ keeps the preview robots.txt and sitemap.xml.');
} else {
  const source = join(tmpdir(), 'opaar-launch-output');
  const distDir = fileURLToPath(new URL('../../dist/', import.meta.url));
  for (const file of ['robots.txt', 'sitemap.xml']) {
    const from = join(source, file);
    if (!existsSync(from)) {
      throw new Error(
        `Launch output is missing ${from}. The generator did not run, so dist/ would keep preview files while the build claims to be live. Run \`node scripts/generate-product-pages.mjs\` first.`
      );
    }
    await copyFile(from, join(distDir, file));
  }
  await rm(source, { recursive: true, force: true });
  console.log('Launch output: dist/robots.txt and dist/sitemap.xml replaced with the launch versions.');
}
