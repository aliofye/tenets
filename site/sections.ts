import { version } from '../package.json';
import { SINS } from './client/sins';
import { command, escaped } from './html';

/** Where the newest release is run from. bunx keeps what it once got by a name, so without the version it stays at an old one. */
export const RELEASE = `bunx github:aliofye/tenets#v${version}`;
const NEW = command(`${RELEASE} new my-app`);

/** The first tenet the headline names, before the page's script names the rest. */
const [FIRST = '', SIN = ''] = Object.entries(SINS)[0] ?? [];

export const hero = (count: number, rules: number): string => `<section class="hero"><div class="pitch">
<nav aria-label="Page"><a class="home" href="#top">Tenets</a><a href="#break">Break a tenet</a><a href="#tenets">The tenets</a><a href="https://github.com/aliofye/tenets">GitHub</a><button type="button" id="chant">Let there be sound</button></nav>
<h1><span class="unseen">Thou shalt not</span><span aria-hidden="true"><i class="initial"></i>hou shalt not</span> <a id="sin" href="#${FIRST}">${escaped(SIN)}</a></h1>
<div><p>${count} tenets of good code, and ${rules} lint rules to keep them. Thy agent reads them. Every commit is judged.</p>${NEW}</div></div>
<img src="pictures/moses.webp" width="1450" height="1826" alt="Moses raises the tablets to smash them, by Gustave Doré"></section>`;

const STEPS = [
  {
    picture: 'written',
    name: 'Written',
    says: 'by the experts who named each idea and the authors of thy tools',
    alt: 'Baruch writes down what Jeremiah says',
  },
  { picture: 'read', name: 'Read', says: 'by thee and thy agent, before a line is written', alt: 'Ezra reads the law to the people' },
  { picture: 'judged', name: 'Judged', says: 'on every commit, by checks that say what is wrong', alt: 'The judgment of Solomon' },
];

/** What becomes of a tenet, in three pictures. */
export const steps = (): string =>
  `<section class="steps" aria-label="How it works">${STEPS.map(({ picture, name, says, alt }) => `<figure><img src="pictures/${picture}.webp" loading="lazy" alt="${alt}, by Gustave Doré"><figcaption><b>${name}</b> ${says}.</figcaption></figure>`).join('')}</section>`;

export const start = (): string =>
  `<section class="start"><h2>Go, and sin no more</h2>${NEW}<p>Needs <a href="https://bun.sh">Bun</a>. Free and open source, MIT.</p></section>`;
