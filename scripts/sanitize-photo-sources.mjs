import { readdir, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const directory = path.join(process.cwd(), 'content', 'photos', 'originals');
const supported = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const files = (await readdir(directory)).filter((file) => supported.has(path.extname(file).toLowerCase()));

for (const file of files) {
  const source = path.join(directory, file);
  const temporary = `${source}.privacy-clean`;
  const extension = path.extname(file).toLowerCase();
  let pipeline = sharp(source).rotate();
  if (extension === '.png') pipeline = pipeline.png({ compressionLevel: 9 });
  else if (extension === '.webp') pipeline = pipeline.webp({ quality: 95, effort: 5 });
  else pipeline = pipeline.jpeg({ quality: 95, chromaSubsampling: '4:4:4', mozjpeg: true });
  try {
    await pipeline.toFile(temporary);
    await rename(temporary, source);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
}

console.log(`Removed embedded metadata from ${files.length} source photographs.`);
