import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { PACKS } from '../packs/all';
import { hero } from './hero';
import { live } from './live';
import { packSections, windows } from './packs';
import { story } from './story';

const HERE = import.meta.dirname;
const OUT = join(HERE, 'dist');
const ABOUT = 'Tenets teaches people and coding agents what recognised experts and the authors of their tools say good code is, and checks it on every commit.';

/** From what every project has to what few do. */
const ORDER = [
  'architecture',
  'git',
  'typescript',
  'style',
  'react',
  'react-web',
  'react-native',
  'shadcn',
  'tanstack-query',
  'server',
  'hono',
  'drizzle',
  'zod',
  'claude-agent',
  'electrobun',
  'performance',
];
const placeOf = (name: string): number => (ORDER.includes(name) ? ORDER.indexOf(name) : ORDER.length);

const packs = Object.values(PACKS)
  .map((make) => make())
  .toSorted((one, two) => placeOf(one.name) - placeOf(two.name));
const { fill, tenets } = projectOf(madeUp({}), { packs });

/** The page, made from the packs themselves, so it always says what they do. */
const page = (): string => {
  const logo = readFileSync(join(HERE, 'logo.svg'), 'utf8');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tenets</title><meta name="description" content="${ABOUT}"><meta property="og:title" content="Tenets"><meta property="og:description" content="${ABOUT}">
<link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Forum&family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@500&display=swap"><link rel="stylesheet" href="style.css"></head>
<body><nav aria-label="Page"><a class="home" href="#top">${logo}</a><a href="#try-it">Try it</a><a href="#packs">Packs</a><a href="https://github.com/aliofye/tenets">GitHub</a></nav>
<main id="top">${hero(packs, tenets.length, fill)}${story()}${live()}
<section class="band packs" id="packs"><div class="find"><h2>Pick a window</h2><label for="find">Or find a tenet<input id="find" type="search" autocomplete="off" placeholder="promise"></label></div>
${windows(packs)}<p class="key"><span class="checked">Checked for you</span><span class="taught">Yours to keep</span></p>
${packSections(packs, fill)}<p id="none" hidden>No tenet says that yet.</p></section></main>
<footer class="band"><p>Open source, MIT. Needs <a href="https://bun.sh">Bun</a>. <a href="https://github.com/aliofye/tenets">Add a tenet</a></p></footer>
<script src="main.js"></script></body></html>
`;
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
writeFileSync(join(OUT, 'index.html'), page());
await Bun.build({ entrypoints: [join(HERE, 'client/main.ts')], outdir: OUT, minify: true, format: 'iife', define: { 'import.meta.dirname': '""' } });
for (const file of ['style.css', 'logo.svg', 'icon.svg']) cpSync(join(HERE, file), join(OUT, file));
console.log(`${join(OUT, 'index.html')}: ${tenets.length} tenets in ${packs.length} packs`);
