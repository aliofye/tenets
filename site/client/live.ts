import { checksOf } from '../../engine/check';
import { projectOf } from '../../engine/project';
import { madeUp } from '../../engine/repo';
import type { Finding, Tenet } from '../../engine/types';
import { architecture, git, hono, reactWeb } from '../../packs';
import { find, findAll } from './dom';
import { TRIES, type Try } from './tries';

const packs = [architecture(), git(), reactWeb(), hono()];
const { tenets, fill } = projectOf(madeUp({}), { packs });

/** What the tenet's own checks find in this text: the same code that runs on a commit. */
export const findingsIn = async ({ tenet: id, file }: Try, text: string): Promise<{ tenet: Tenet; findings: Finding[] }> => {
  const tenet = tenets.find((one) => one.id === id);
  if (!tenet) throw new Error(`There is no tenet ${id}`);
  const { repo } = projectOf(madeUp({ [file]: text }), { packs });
  const found = await Promise.all(checksOf(tenet).map(async ({ finds }) => finds(repo)));
  return { tenet, findings: found.flat() };
};

const lineOf = ({ line, says }: Finding): HTMLLIElement => {
  const item = document.createElement('li');
  item.textContent = `${line === undefined ? '' : `line ${line}: `}${says}`;
  return item;
};

const show = async (tried: Try, text: string) => {
  const { tenet, findings } = await findingsIn(tried, text);
  const isBroken = findings.length > 0;
  find('#verdict').dataset.broken = String(isBroken);
  find('#verdict .stamp').textContent = isBroken ? 'Broken' : 'It holds';
  find('#verdict .says').textContent = fill(tenet.says).replaceAll('`', '');
  find('#verdict .why').textContent = `${fill(tenet.why)}.`;
  find('#verdict .how').textContent = isBroken && tried.file !== 'COMMIT_MSG' && tenet.how !== undefined ? `${fill(tenet.how).replaceAll('`', '')}.` : '';
  find('#verdict .found').replaceChildren(...findings.map(lineOf));
  find('#code-fix').textContent = isBroken ? 'Fix it' : 'Break it';
};

/** Runs the checks on what is in the editor, as it is typed. */
export const startLive = () => {
  const editor = find<HTMLTextAreaElement>('#code');
  const tabs = findAll<HTMLButtonElement>('[role=tab]');
  const chosen = () => TRIES[tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true')];
  const write = async (text?: string) => {
    const tried = chosen();
    if (!tried) return;
    if (text !== undefined) editor.value = text;
    find('#code-file').textContent = tried.file === 'COMMIT_MSG' ? 'git commit' : tried.file;
    await show(tried, editor.value);
  };
  for (const [index, tab] of tabs.entries())
    tab.addEventListener('click', () => {
      for (const other of tabs) other.setAttribute('aria-selected', String(other === tab));
      void write(TRIES[index]?.wrong);
    });
  editor.addEventListener('input', () => {
    void write();
  });
  find('#code-fix').addEventListener('click', () => {
    void write(find('#verdict').dataset.broken === 'true' ? chosen()?.right : chosen()?.wrong);
  });
  void write();
};
