import { mkdirSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { runTool } from '../../engine/runTool';

/** Copies without taking up space where the disk can. */
const copying = (): string[] => (process.platform === 'darwin' ? ['cp', '-Rc'] : ['cp', '-R', '--reflink=auto']);

/**
 * Copies the whole repo a project is in, packages too, and answers with where the project is in it. Links stay links, so those
 * from one package of a workspace to another lead to the copy. What could not be copied shows when the tests run there.
 */
export const copyOf = async (root: string, to: string, stop: AbortSignal): Promise<string> => {
  const { ok, said } = await runTool(['git', 'rev-parse', '--show-toplevel'], root, stop);
  const top = ok ? said : root;
  mkdirSync(to);
  const entries = readdirSync(top).filter((name) => name !== '.git');
  await runTool([...copying(), ...entries.map((name) => join(top, name)), to], root, stop);
  return join(to, relative(top, root));
};
