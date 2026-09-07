import { access, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const inputArg = process.argv[2];
if (!inputArg) {
  console.error('Usage: npm run photo:add -- "/absolute/path/to/photo.jpg"');
  process.exit(1);
}

const source = path.resolve(inputArg);
await access(source);
const targetDirectory = path.join(process.cwd(), 'content', 'photos', 'originals');
await mkdir(targetDirectory, { recursive: true });

const base = path.basename(source, path.extname(source))
  .normalize('NFKD')
  .replace(/[^a-zA-Z0-9._-]+/g, '-')
  .replace(/^-|-$/g, '') || 'photo';

let counter = 1;
let target = path.join(targetDirectory, `${base}.jpg`);
while (true) {
  try {
    await access(target);
    counter += 1;
    target = path.join(targetDirectory, `${base}-${counter}.jpg`);
  } catch {
    break;
  }
}

await sharp(source)
  .rotate()
  .jpeg({ quality: 95, chromaSubsampling: '4:4:4', mozjpeg: true })
  .toFile(target);

console.log(`Imported one privacy-clean photo: ${path.relative(process.cwd(), target)}`);
console.log('The filename becomes its default title. Add an optional override in content/photos.json only when needed.');
