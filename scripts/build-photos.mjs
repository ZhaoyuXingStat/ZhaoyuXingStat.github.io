import { copyFile, mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { comparePhotos, parsePhotoFilename } from './photo-filename.mjs';

const pipelineVersion = 'photos-v2-1';
const legacyPrefix = '/photography/assets/images/';

async function readJson(filename, fallback) {
  try { return JSON.parse(await readFile(filename, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return fallback; throw error; }
}

async function cleanGenerated(directory, expected) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    if (item.isFile() && !expected.has(item.name)) await unlink(path.join(directory, item.name));
  }
}

export async function buildPhotos({ root = process.cwd() } = {}) {
  const sourceDirectory = path.join(root, 'content', 'photos');
  const outputDirectory = path.join(root, 'public', 'generated', 'photos');
  await mkdir(sourceDirectory, { recursive: true });
  await mkdir(outputDirectory, { recursive: true });
  const legacy = await readJson(path.join(root, 'content', 'photos-legacy-links.json'), {});
  const { alt = {} } = await readJson(path.join(root, 'content', 'photography.json'), {});
  const previousCache = await readJson(path.join(outputDirectory, '.cache.json'), {});
  const cache = {};
  const entries = [];
  const errors = [];
  const identities = new Set();
  for (const entry of await readdir(sourceDirectory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (!entry.isFile()) {
      errors.push(`"${entry.name}" is a subfolder. Upload each image directly into content/photos/, not into an additional folder.`);
      continue;
    }
    try {
      const photo = parsePhotoFilename(entry.name);
      if (identities.has(photo.identity)) throw new Error(`Duplicate photograph date, location, and sequence in "${entry.name}". Give each photograph a different sequence number (01, 02, …).`);
      identities.add(photo.identity);
      entries.push(photo);
    } catch (error) { errors.push(error.message); }
  }
  if (errors.length) throw new Error(`Could not prepare photographs:\n\n${errors.join('\n\n')}`);
  entries.sort(comparePhotos);
  const manifest = [];
  const expected = new Set(['manifest.json', '.cache.json']);
  const expectedLegacy = { fulls: new Set(), thumbs: new Set() };
  const ids = new Set();

  for (const entry of entries) {
    const legacyEntry = legacy[entry.filename];
    const id = legacyEntry?.id ?? entry.id;
    if (!/^[a-zA-Z0-9-]+$/.test(id) || ids.has(id)) throw new Error(`Duplicate or invalid photograph URL identifier: ${id}`);
    ids.add(id);
    const input = path.join(sourceDirectory, entry.filename);
    const bytes = await readFile(input);
    const digest = createHash('sha256').update(bytes).update(pipelineVersion).digest('hex');
    let info;
    try { info = await sharp(bytes).metadata(); }
    catch (error) { throw new Error(`Cannot read photograph "${entry.filename}": ${error.message}`); }
    const rotated = [5, 6, 7, 8].includes(info.orientation);
    const width = rotated ? info.height : info.width;
    const height = rotated ? info.width : info.height;
    if (!width || !height) throw new Error(`Cannot determine image dimensions for "${entry.filename}".`);
    const formats = [[480, 'webp'], [960, 'webp'], [1600, 'webp'], [960, 'avif'], [1600, 'avif']];
    const names = formats.map(([size, format]) => `${id}-${size}.${format}`);
    const fullName = `${id}-full.jpg`;
    names.push(fullName);
    names.forEach((name) => expected.add(name));
    const present = await Promise.all(names.map((name) => stat(path.join(outputDirectory, name)).then(() => true).catch(() => false)));
    if (previousCache[id] !== digest || present.some((exists) => !exists)) {
      await Promise.all(formats.map(async ([size, format]) => {
        const pipeline = sharp(bytes).rotate().resize({ width: size, withoutEnlargement: true });
        if (format === 'avif') await pipeline.avif({ quality: 58, effort: 4 }).toFile(path.join(outputDirectory, `${id}-${size}.${format}`));
        else await pipeline.webp({ quality: size >= 1400 ? 84 : 80, effort: 5 }).toFile(path.join(outputDirectory, `${id}-${size}.${format}`));
      }));
      await sharp(bytes).rotate().flatten({ background: '#ffffff' }).jpeg({ quality: 92 }).toFile(path.join(outputDirectory, fullName));
    }
    cache[id] = digest;
    const originalHref = legacyEntry?.fullHref ?? `/generated/photos/${fullName}`;
    if (legacyEntry) {
      if (!originalHref.startsWith(`${legacyPrefix}fulls/`) || path.basename(originalHref) !== originalHref.slice(`${legacyPrefix}fulls/`.length)) throw new Error(`Invalid legacy photograph link: ${originalHref}`);
      const aliasNames = new Set([path.basename(originalHref)]);
      if (legacyEntry.sourceFilename) aliasNames.add(legacyEntry.sourceFilename);
      for (const name of aliasNames) {
        if (path.basename(name) !== name) throw new Error(`Invalid legacy photograph filename: ${name}`);
        for (const kind of ['fulls', 'thumbs']) {
          const directory = path.join(root, 'public', 'photography', 'assets', 'images', kind);
          await mkdir(directory, { recursive: true });
          expectedLegacy[kind].add(name);
          if (path.extname(name).toLowerCase() === '.png') {
            const pipeline = sharp(bytes).rotate();
            if (kind === 'thumbs') pipeline.resize({ width: 480, withoutEnlargement: true });
            await pipeline.png().toFile(path.join(directory, name));
          } else if (kind === 'fulls') await copyFile(path.join(outputDirectory, fullName), path.join(directory, name));
          else await sharp(bytes).rotate().resize({ width: 480, withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 82 }).toFile(path.join(directory, name));
        }
      }
    }
    manifest.push({
      id, originalHref, title: entry.title, caption: entry.caption,
      alt: alt[id] ?? `${entry.title}${entry.caption ? ` — ${entry.caption}` : ''}`,
      date: entry.date, year: entry.year, sequence: entry.sequence,
      width, height,
      sources: {
        webp: { small: `/generated/photos/${id}-480.webp`, medium: `/generated/photos/${id}-960.webp`, large: `/generated/photos/${id}-1600.webp` },
        avif: { medium: `/generated/photos/${id}-960.avif`, large: `/generated/photos/${id}-1600.avif` },
      },
    });
  }
  await writeFile(path.join(outputDirectory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  await writeFile(path.join(outputDirectory, '.cache.json'), `${JSON.stringify(cache, null, 2)}\n`);
  await cleanGenerated(outputDirectory, expected);
  for (const kind of ['fulls', 'thumbs']) {
    const directory = path.join(root, 'public', 'photography', 'assets', 'images', kind);
    await mkdir(directory, { recursive: true });
    await cleanGenerated(directory, expectedLegacy[kind]);
  }
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const photos = await buildPhotos({ root: process.cwd() });
    console.log(`Prepared ${photos.length} photographs from content/photos/.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
