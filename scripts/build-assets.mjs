import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const generatedRoot = path.join(root, 'public', 'generated');
const photoSource = path.join(root, 'content', 'photos', 'originals');
const photoOutput = path.join(generatedRoot, 'photos');
const researchSource = path.join(root, 'content', 'research');
const researchOutput = path.join(generatedRoot, 'research');
const profileSource = path.join(root, 'content', 'profile', 'zhaoyu-xing.jpg');
const profileOutput = path.join(generatedRoot, 'profile');
const supported = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);

const toSlug = (filename) => path.basename(filename, path.extname(filename))
  .normalize('NFKD')
  .replace(/[^a-zA-Z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .toLowerCase();

const fallbackTitle = (filename) => path.basename(filename, path.extname(filename))
  .replace(/[-_]+/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

async function isFresh(input, output) {
  try {
    const [sourceStats, outputStats] = await Promise.all([stat(input), stat(output)]);
    return outputStats.mtimeMs >= sourceStats.mtimeMs;
  } catch {
    return false;
  }
}

async function render(input, output, width, format) {
  if (await isFresh(input, output)) return;
  const pipeline = sharp(input).rotate().resize({
    width,
    withoutEnlargement: true,
    fit: 'inside',
  });
  if (format === 'avif') {
    await pipeline.avif({ quality: 58, effort: 5 }).toFile(output);
  } else {
    await pipeline.webp({ quality: width >= 1400 ? 84 : 80, effort: 5 }).toFile(output);
  }
}

async function removeUnexpected(directory, expected) {
  const files = await readdir(directory);
  await Promise.all(files
    .filter((file) => !expected.has(file))
    .map((file) => unlink(path.join(directory, file))));
}

async function buildProfile() {
  await mkdir(profileOutput, { recursive: true });
  const expected = new Set();
  for (const width of [480, 960]) {
    for (const format of ['webp', 'avif']) {
      const name = `zhaoyu-xing-${width}.${format}`;
      expected.add(name);
      await render(profileSource, path.join(profileOutput, name), width, format);
    }
  }
  await removeUnexpected(profileOutput, expected);
  const oldProfile = path.join(root, 'public', 'images', 'profile.jpg');
  await mkdir(path.dirname(oldProfile), { recursive: true });
  if (!(await isFresh(profileSource, oldProfile))) await sharp(profileSource).rotate().jpeg({ quality: 90 }).toFile(oldProfile);
}

async function buildResearch() {
  await mkdir(researchOutput, { recursive: true });
  const site = JSON.parse(await readFile(path.join(root, 'content', 'site.json'), 'utf8'));
  const files = site.publications.filter(item => item.visual).map(item => `${item.visual.slug}.png`);
  const expected = new Set();
  for (const file of files) {
    const slug = toSlug(file);
    for (const width of [720, 1440]) {
      for (const format of ['webp', 'avif']) {
        const name = `${slug}-${width}.${format}`;
        expected.add(name);
        await render(path.join(researchSource, file), path.join(researchOutput, name), width, format);
      }
    }
  }
  await removeUnexpected(researchOutput, expected);
}

async function buildPhotos() {
  await mkdir(photoOutput, { recursive: true });
  const metadata = JSON.parse(await readFile(path.join(root, 'content', 'photos.json'), 'utf8'));
  const files = (await readdir(photoSource)).filter((file) => supported.has(path.extname(file).toLowerCase()));
  const expected = new Set(['manifest.json']);
  const manifest = [];

  for (const file of files) {
    const input = path.join(photoSource, file);
    const slug = toSlug(file);
    const info = await sharp(input).rotate().metadata();
    const entry = metadata[file] ?? {};
    if (!entry.originalHref) throw new Error(`Missing original photograph link: ${file}`);
    const legacyFull = path.join(root, 'public', entry.originalHref);
    const legacyThumb = legacyFull.replace('/fulls/', '/thumbs/');
    await mkdir(path.dirname(legacyFull), { recursive: true });
    await mkdir(path.dirname(legacyThumb), { recursive: true });
    if (!(await isFresh(input, legacyFull))) await sharp(input).rotate().jpeg({ quality: 90 }).toFile(legacyFull);
    if (!(await isFresh(input, legacyThumb))) await sharp(input).rotate().resize({ width: 480, withoutEnlargement: true }).jpeg({ quality: 82 }).toFile(legacyThumb);

    for (const width of [480, 960, 1600]) {
      const name = `${slug}-${width}.webp`;
      expected.add(name);
      await render(input, path.join(photoOutput, name), width, 'webp');
    }
    for (const width of [960, 1600]) {
      const name = `${slug}-${width}.avif`;
      expected.add(name);
      await render(input, path.join(photoOutput, name), width, 'avif');
    }

    const title = entry.title || fallbackTitle(file);
    const caption = entry.caption || '';
    manifest.push({
      id: slug,
      originalHref: entry.originalHref,
      title,
      caption,
      alt: entry.alt || `${title}${caption ? ` — ${caption}` : ''}, photographed by Zhaoyu Xing`,
      year: String(caption).match(/20\d{2}/)?.[0] ?? '',
      featured: Boolean(entry.featured),
      order: Number.isFinite(entry.order) ? entry.order : 9999,
      focalPoint: entry.focalPoint || '50% 50%',
      width: info.width || 1600,
      height: info.height || 1067,
      sources: {
        webp: {
          small: `/generated/photos/${slug}-480.webp`,
          medium: `/generated/photos/${slug}-960.webp`,
          large: `/generated/photos/${slug}-1600.webp`
        },
        avif: {
          medium: `/generated/photos/${slug}-960.avif`,
          large: `/generated/photos/${slug}-1600.avif`
        }
      }
    });
  }

  manifest.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  await writeFile(path.join(photoOutput, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  await removeUnexpected(photoOutput, expected);
  return manifest.length;
}

await mkdir(generatedRoot, { recursive: true });
const photoCount = await buildPhotos();
await Promise.all([buildProfile(), buildResearch()]);
console.log(`Prepared profile, research covers, and ${photoCount} photographs.`);
