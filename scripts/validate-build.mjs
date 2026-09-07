import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const failures = [];

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

async function requireFile(relative) {
  if (!(await exists(path.join(dist, relative)))) failures.push(`Missing dist/${relative}`);
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const output = [];
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await walk(full));
    else output.push(full);
  }
  return output;
}

await Promise.all([
  requireFile('index.html'),
  requireFile('.nojekyll'),
  requireFile('about/index.html'),
  requireFile('about.html'),
  requireFile('404.html'),
  requireFile('photography/index.html'),
  requireFile('generated/profile/zhaoyu-xing-960.webp'),
  requireFile('generated/profile/zhaoyu-xing-960.avif'),
  ...['networknet-v2', 'palms', 'flat', 'directed-network'].flatMap((slug) => [
    requireFile(`generated/research/${slug}-1440.webp`),
    requireFile(`generated/research/${slug}-1440.avif`),
  ]),
]);

const manifestPath = path.join(dist, 'generated', 'photos', 'manifest.json');
if (await exists(manifestPath)) {
  const photos = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (photos.length !== 35) failures.push(`Expected 35 migrated photographs, found ${photos.length}`);
  if (new Set(photos.map((photo) => photo.id)).size !== photos.length) failures.push('Photo IDs are not unique');
  for (const photo of photos) {
    if (!(await exists(path.join(dist, photo.originalHref)))) failures.push(`Missing original photo target ${photo.originalHref}`);
    for (const format of Object.values(photo.sources)) {
      for (const url of Object.values(format)) {
        if (!(await exists(path.join(dist, url.replace(/^\//, ''))))) failures.push(`Missing derivative ${url}`);
      }
    }
  }
} else {
  failures.push('Missing photography manifest');
}

if (await exists(dist)) {
  const files = await walk(dist);
  const leaked = files.filter((file) => /\.(jpe?g|png|tiff?)$/i.test(file) && !/^photography\/assets\/images\/(fulls|thumbs)\/[^/]+\.jpg$/.test(path.relative(dist, file)) && path.relative(dist, file) !== 'images/profile.jpg');
  if (leaked.length) failures.push(`Unoptimized raster source leaked into dist: ${leaked.map((file) => path.relative(dist, file)).join(', ')}`);
  const textFiles = files.filter((file) => /\.(html|js|json)$/i.test(file));
  for (const file of textFiles) {
    const text = await readFile(file, 'utf8');
    if (/Hao Zeng|academicpages\.github\.io|Paper Title Number/i.test(text)) {
      failures.push(`Legacy template content found in ${path.relative(dist, file)}`);
    }
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log('Validated two entry pages, 35-photo manifest, responsive assets, and clean content boundaries.');
