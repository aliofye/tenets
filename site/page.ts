import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { PACKS } from '../packs/all';
import { live } from './live';
import { contents, packSections } from './packs';
import { hero, start, steps } from './sections';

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

export const packs = Object.values(PACKS)
  .map((make) => make())
  .toSorted((one, two) => placeOf(one.name) - placeOf(two.name));
const { fill, tenets } = projectOf(madeUp({}), { packs });
export const ids = tenets.map(({ id }) => id);

const HEAD = `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tenets</title><meta name="description" content="${ABOUT}"><meta property="og:title" content="Tenets"><meta property="og:description" content="${ABOUT}">
<link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=JetBrains+Mono:wght@500&display=swap"><link rel="stylesheet" href="style.css"></head>`;

const FOOTER = `<footer><p>The pictures are by <a href="https://en.wikipedia.org/wiki/Gustave_Dor%C3%A9">Gustave Doré</a> (1832–1883), drawn for the Bible of 1866 and cut into wood by the engravers who signed beside him.</p>
<p>The great T is a 16th-century woodcut, now in the <a href="https://collections.lacma.org">Los Angeles County Museum of Art</a>. The letters are Igino Marini’s revival of the Fell types. The chant is the Dies irae, recorded by <a href="https://commons.wikimedia.org/wiki/File:Dies.irae.ogg">Membeth</a>.</p></footer>`;

/** The page, made from the packs themselves, so it always says what they do. */
export const page = (rules: number): string => `<!doctype html>
<html lang="en">${HEAD}
<body><main id="top">${hero(tenets.length, rules)}${steps()}${live()}
<section class="tenets" id="tenets"><div class="find"><h2>The tenets</h2><label for="find">Find a tenet <input id="find" type="search" autocomplete="off" placeholder="promise"></label></div>
${contents(packs)}<p id="none" role="status" hidden>No tenet says that yet.</p>
<div id="packs">${packSections(packs, fill)}</div></section>${start()}</main>${FOOTER}<p id="verse" hidden><i lang="la"></i><span></span></p>
<script src="main.js"></script></body></html>
`;
