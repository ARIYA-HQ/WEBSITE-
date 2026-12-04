import sharp from 'sharp';
import { readdir, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const QUALITY = 80;
const DIRS = ['public/images', 'src/assets/images'];

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (['.jpg', '.jpeg', '.png'].includes(extname(entry.name).toLowerCase())) {
      files.push(full);
    }
  }
  return files;
}

async function convert(src: string): Promise<void> {
  const dest = src.replace(/\.(jpe?g|png)$/i, '.webp');
  try {
    const srcStat = await stat(src);
    try {
      const destStat = await stat(dest);
      if (destStat.mtimeMs >= srcStat.mtimeMs) return; // already up to date
    } catch { /* dest doesn't exist, convert */ }

    await sharp(src).webp({ quality: QUALITY }).toFile(dest);
    const destStat = await stat(dest);
    const saved = ((1 - destStat.size / srcStat.size) * 100).toFixed(0);
    console.log(`  ${src} → ${(destStat.size / 1024).toFixed(0)}KB (${saved}% smaller)`);
  } catch (err) {
    console.warn(`  SKIP ${src}: ${err}`);
  }
}

let total = 0;
for (const dir of DIRS) {
  const files = await walk(dir);
  total += files.length;
  console.log(`\n${dir}: ${files.length} images`);
  await Promise.all(files.map(convert));
}
console.log(`\nDone: processed ${total} images`);
