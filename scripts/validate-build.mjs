import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localFileFromUrl, readJson, requireFile, validateContent, validateUrl } from './validate-content.mjs';

const root = path.resolve(process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url)));
const dist = path.join(root, 'dist');
const checked = new Set();

async function resource(url) {
  const filename = localFileFromUrl(dist, url);
  if (!checked.has(filename)) { await requireFile(filename, `dist${url}`); checked.add(filename); }
}

async function filesUnder(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

async function localLink(url, from = '/') {
  if (!url || url.startsWith('#') || /^(?:data:|mailto:|https?:\/\/)/i.test(url)) return;
  const resolved = new URL(url, `https://build-check.invalid${from}`);
  assert.equal(resolved.origin, 'https://build-check.invalid', `Unexpected local URL in ${from}: ${url}`);
  validateUrl(resolved.pathname, `Local URL in ${from}`, { optional: false, localOnly: true });
  let filename = localFileFromUrl(dist, resolved.pathname);
  if (resolved.pathname.endsWith('/')) filename = path.join(filename, 'index.html');
  else if ((await stat(filename).catch(() => null))?.isDirectory()) filename = path.join(filename, 'index.html');
  await requireFile(filename, `local target ${url} referenced by ${from}`);
  checked.add(filename);
}

try {
  const content = await validateContent({ root });
  // Application routes are stable; content counts come from the editable files.
  for (const file of ['index.html', 'photography/index.html', 'about/index.html', 'about.html', '404.html', '.nojekyll']) {
    if (file === '.nojekyll') assert.ok((await stat(path.join(dist, file)).catch(() => null))?.isFile(), 'Missing dist/.nojekyll');
    else await resource(`/${file}`);
  }
  for (const size of [480, 960]) for (const format of ['webp', 'avif']) await resource(`/generated/profile/zhaoyu-xing-${size}.${format}`);
  await resource('/images/profile.jpg');
  for (const slug of content.covers) for (const size of [720, 1440]) for (const format of ['webp', 'avif']) await resource(`/generated/research/${slug}-${size}.${format}`);

  const photos = await readJson(path.join(dist, 'generated/photos/manifest.json'));
  assert.ok(Array.isArray(photos), 'The generated photo manifest must be an array');
  assert.equal(photos.length, content.photoEntries.length, 'Photo manifest is stale: its count does not match content/photos/. Rebuild assets.');
  assert.equal(new Set(photos.map((photo) => photo.id)).size, photos.length, 'Photo manifest IDs are not unique');
  for (const [index, expected] of content.photoEntries.entries()) {
    const photo = photos[index];
    for (const field of ['id', 'title', 'caption', 'date', 'year', 'sequence', 'originalHref']) assert.equal(photo[field], expected[field], `Photo manifest ${index + 1}: ${field} differs from current source ${expected.filename}`);
    assert.equal(photo.alt, `${photo.title}${photo.caption ? ` — ${photo.caption}` : ''}`, `Incorrect alt text for ${photo.id}`);
    assert.ok(Number.isInteger(photo.width) && photo.width > 0 && Number.isInteger(photo.height) && photo.height > 0, `Invalid image dimensions for ${photo.id}`);
    const expectedSources = {
      webp: { small: `/generated/photos/${photo.id}-480.webp`, medium: `/generated/photos/${photo.id}-960.webp`, large: `/generated/photos/${photo.id}-1600.webp` },
      avif: { medium: `/generated/photos/${photo.id}-960.avif`, large: `/generated/photos/${photo.id}-1600.avif` },
    };
    assert.deepEqual(photo.sources, expectedSources, `Incorrect responsive asset URLs for ${photo.id}`);
    for (const format of Object.values(photo.sources)) for (const url of Object.values(format)) await resource(url);
    await resource(`/generated/photos/${photo.id}-full.jpg`);
    await resource(photo.originalHref);
    for (const url of expected.aliases) await resource(url);
  }
  assert.deepEqual(photos, await readJson(path.join(root, 'public/generated/photos/manifest.json')), 'dist photo manifest differs from the generated public manifest; run the complete build');

  const siteOrigins = new Set();
  if (/^https?:\/\//i.test(content.profile.links?.website ?? '')) siteOrigins.add(new URL(content.profile.links.website).origin);
  for (const { url } of content.links) {
    if (/^https?:\/\//i.test(url)) {
      const parsed = new URL(url);
      if (siteOrigins.has(parsed.origin)) await localLink(parsed.pathname, '/');
    } else if (!url.startsWith('mailto:')) await localLink(url, '/');
  }

  for (const filename of await filesUnder(dist)) {
    const relative = path.relative(dist, filename).split(path.sep).join('/');
    assert.ok(!/^(?:content|src|node_modules|\.git)\//.test(relative), `Source-only directory leaked into the published build: ${relative}`);
    if (/\.html$/i.test(filename)) {
      const html = await readFile(filename, 'utf8');
      assert.ok(!/\/(?:src|node_modules)\//.test(html), `Uncompiled source reference remains in ${relative}`);
      assert.ok(!/__ZX_[A-Z_]+__/.test(html), `Unresolved profile metadata placeholder remains in ${relative}`);
      for (const match of html.matchAll(/<(?:script|link|img|source)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) await localLink(match[1].replace(/&amp;/g, '&'), `/${relative}`);
    } else if (/\.css$/i.test(filename)) {
      const css = await readFile(filename, 'utf8');
      // Consume a whole quoted data URI; its SVG may itself contain url(#id).
      for (const match of css.matchAll(/url\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^)]*))\s*\)/gi)) await localLink((match[1] ?? match[2] ?? match[3]).trim(), `/${relative}`);
    }
  }
  console.log(`Build verified: homepage and photography entry points, compatibility routes, ${content.publications.length} publications, ${content.research.areas.length} research areas, and ${photos.length} photographs.`);
  console.log(`Verified ${content.covers.length} responsive research covers, profile assets, full-size downloads, legacy photo aliases, manifest/source consistency, and ${checked.size} local resource targets.`);
} catch (error) {
  console.error(`Build validation failed: ${error.message}`);
  process.exitCode = 1;
}
