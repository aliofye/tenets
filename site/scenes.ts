import { ENDS, FILES } from './client/scenes';
import { code } from './html';

const tabs = (name: string, labels: string[]): string =>
  `<div class="tabs" role="group" aria-label="${name}">${labels.map((label, index) => `<button type="button" data-${name}="${index}" aria-pressed="${index === 0}">${label}</button>`).join('')}</div>`;

const lane = (name: string, who: string): string =>
  `<div class="lane" id="${name}"><b>${who}</b><div class="track"><span class="step read">reads <i></i></span><span class="step wait">adds one</span><span class="step write">writes <i></i></span></div></div>`;

const race = (): string => `<section class="band scene race"><header><h2>No update is lost to a race condition</h2>
<p>It works in every test. Then two people save at once, and one of them loses a change.</p></header>
<div class="stage">${tabs('race', ['Read, then write', 'One at a time'])}
${lane('one', 'First tab')}${lane('two', 'Second tab')}
<label class="slide" for="race-start">Drag to choose when the second tab saves<input id="race-start" type="range" min="0" max="60" value="16"></label>
<p class="outcome" id="race-outcome" aria-live="polite"></p></div></section>`;

/** Where file `index` stands, in a row of its own height on the left. */
const fileAt = (index: number) => ({ x: 20 + (index % 2) * 170, y: 20 + Math.floor(index / 2) * 92 });

const gatewayPicture = (): string => {
  const files = FILES.map((name, index) => {
    const { x, y } = fileAt(index);
    return `<path class="wire" data-wire="${index}" d=""/><g class="file" data-file="${index}" data-x="${x + 150}" data-y="${y + 28}"><rect class="edge" x="${x + 8}" y="${y - 6}" width="150" height="56"/><rect class="front" x="${x}" y="${y}" width="150" height="56"/><text x="${x + 75}" y="${y + 29}">${name}</text></g>`;
  });
  return `<svg id="gateway" viewBox="0 0 900 390" role="img" aria-label="Files of an app, and the vendor they call">${files.join('')}
<g class="gate"><rect class="edge" x="492" y="126" width="120" height="130"/><rect class="front" x="482" y="134" width="120" height="130"/><text x="542" y="192">payments/</text><text x="542" y="216">gateway</text></g>
<g class="vendor"><rect class="edge" x="752" y="116" width="130" height="150"/><rect class="front" x="740" y="126" width="130" height="150"/><text x="805" y="202" id="vendor">PayCo</text></g></svg>`;
};

const gateway = (): string => `<section class="band scene gateway"><header><h2>Every outside system is behind a gateway</h2>
<p>A vendor will change, fail or be replaced on its own schedule. Behind a gateway, that is one folder's problem.</p></header>
<div class="stage">${tabs('gateway', ['Everyone calls it', 'A gateway'])}${gatewayPicture()}
<div class="row"><button class="go" id="gateway-swap" type="button">Change the vendor</button><p class="outcome" id="gateway-outcome" aria-live="polite"></p></div></div></section>`;

const failure = (): string => `<section class="band scene failure"><header><h2>No error is swallowed</h2>
<p>The payment fails. Who hears of it?</p></header>
<div class="stage">${tabs(
  'end',
  ENDS.map(({ tab }) => tab),
)}
<svg id="drop" viewBox="0 0 900 330" role="img" aria-label="A failure rolls to where the code sends it">
<path class="ramp" d="M0 70L330 118V146L0 98Z"/><g class="floor"><path d="M0 290H380V330H0ZM520 290H900V330H520Z"/></g>
<g class="goal" id="person"><rect class="edge" x="722" y="152" width="150" height="130"/><rect class="front" x="712" y="160" width="150" height="130"/><text x="787" y="216">Card refused.</text><text x="787" y="240">Try another?</text></g>
<g class="goal" id="log"><rect class="edge" x="560" y="192" width="120" height="90"/><rect class="front" x="550" y="200" width="120" height="90"/><text x="610" y="246">log</text></g>
<circle id="ball" r="26"/></svg>
<div class="row"><div id="end-code">${code(ENDS[0]?.code ?? '')}</div><p class="outcome" id="end-outcome" aria-live="polite"></p></div></div></section>`;

export const scenes = (): string => `${race()}${gateway()}${failure()}`;
