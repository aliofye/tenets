import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ids, packs, page } from './page';
import { ruleCount } from './ruleCount';

const HERE = import.meta.dirname;
const OUT = join(HERE, 'dist');

const rules = await ruleCount(packs);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
writeFileSync(join(OUT, 'index.html'), page(rules));
await Bun.build({ entrypoints: [join(HERE, 'client/main.ts')], outdir: OUT, minify: true, format: 'iife', define: { 'import.meta.dirname': '""' } });
for (const file of ['style.css', 'icon.svg', 'pictures', 'sounds']) cpSync(join(HERE, file), join(OUT, file), { recursive: true });
console.log(`${join(OUT, 'index.html')}: ${ids.length} tenets and ${rules} lint rules in ${packs.length} packs`);
