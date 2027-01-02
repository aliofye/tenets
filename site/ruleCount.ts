import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { rulesOf } from '../engine/ruleList';
import type { Pack } from '../engine/types';

/** How many lint rules are on in a project that has all these packs, as the linter itself says. */
export const ruleCount = async (packs: Pack[]): Promise<number> => {
  const root = mkdtempSync(join(tmpdir(), 'tenets-rules-'));
  try {
    const rules = await rulesOf(projectOf({ ...madeUp({}), root }, { packs }));
    return rules.length;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};
