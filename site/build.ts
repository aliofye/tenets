import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ids, packs, page } from './page';

const HERE = import.meta.dirname;
const OUT = join(HERE, 'dist');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
writeFileSync(join(OUT, 'index.html'), page());
await Bun.build({ entrypoints: [join(HERE, 'client/main.ts')], outdir: OUT, minify: true, format: 'iife', define: { 'import.meta.dirname': '""' } });
for (const file of ['style.css', 'icon.svg', 'pictures', 'sounds']) cpSync(join(HERE, file), join(OUT, file), { recursive: true });
console.log(`${join(OUT, 'index.html')}: ${ids.length} tenets in ${packs.length} packs`);
