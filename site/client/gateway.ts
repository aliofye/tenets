import { choices, find, findAll, say } from './dom';

const VENDORS = ['PayCo', 'Coinly', 'Tillr'];
const VENDOR = { x: 740, y: 201 };
const GATE = { left: 482, right: 602, y: 199 };

const wire = (from: { x: number; y: number }, to: { x: number; y: number }) => {
  const middle = (from.x + to.x) / 2;
  return `M${from.x} ${from.y}C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
};

/** The files that call a vendor, and how many of them change with it. */
export const startGateway = () => {
  const files = findAll<SVGGElement>('[data-file]');
  const gate = find<SVGElement>('.gate');
  const outcome = find('#gateway-outcome');
  const state = { hasGateway: false, vendor: 0 };
  const calm = () => {
    for (const one of [...files, gate]) one.classList.remove('hit');
  };
  const lay = () => {
    calm();
    find('#gateway').dataset.gateway = String(state.hasGateway);
    for (const file of files) {
      const from = { x: Number(file.dataset.x), y: Number(file.dataset.y) };
      const path = wire(from, state.hasGateway ? { x: GATE.left, y: GATE.y } : VENDOR);
      const own = find<SVGPathElement>(`[data-wire="${file.dataset.file ?? ''}"]`);
      own.setAttribute('d', state.hasGateway && file === files[0] ? `${path}M${GATE.right} ${GATE.y}H${VENDOR.x}` : path);
    }
    outcome.textContent = state.hasGateway ? 'Only payments/ says its name.' : 'Eight files know its name.';
  };
  choices('gateway', (index) => {
    state.hasGateway = index === 1;
    lay();
  });
  find('#gateway-swap').addEventListener('click', () => {
    calm();
    state.vendor = (state.vendor + 1) % VENDORS.length;
    find('#vendor').textContent = VENDORS[state.vendor] ?? '';
    const hit = state.hasGateway ? [gate] : files;
    // Read once, so the browser takes the change as new and plays it again.
    void find('#gateway').getBoundingClientRect();
    for (const [index, one] of hit.entries()) {
      one.style.setProperty('--after', `${index * 60}ms`);
      one.classList.add('hit');
    }
    say(outcome, {
      good: state.hasGateway,
      loud: state.hasGateway ? '1 file changes' : '8 files change',
      plain: state.hasGateway ? 'The rest never notice.' : 'And one you forgot.',
    });
  });
  lay();
};
