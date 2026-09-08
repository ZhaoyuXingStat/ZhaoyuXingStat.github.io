import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { buildPhotos } from './build-photos.mjs';

const root = process.cwd();
const generatedRoot = path.join(root, 'public', 'generated');
const researchSource = path.join(root, 'content', 'research');
const researchOutput = path.join(generatedRoot, 'research');
const profileSource = path.join(root, 'content', 'profile', 'zhaoyu-xing.jpg');
const profileOutput = path.join(generatedRoot, 'profile');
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
  const research = JSON.parse(await readFile(path.join(root, 'content', 'research.json'), 'utf8'));
  const publications = JSON.parse(await readFile(path.join(root, 'content', 'publications.json'), 'utf8'));
  const slugs = [...new Set([...research.areas, ...publications].map(item => item.cover).filter(Boolean))];
  const expected = new Set();
  for (const slug of slugs) {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Invalid research cover name: ${slug}`);
    const file = `${slug}.png`;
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

await mkdir(generatedRoot, { recursive: true });
const photos = await buildPhotos({ root });
await Promise.all([buildProfile(), buildResearch()]);
console.log(`Prepared profile, research covers, and ${photos.length} photographs.`);
