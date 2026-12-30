import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const HOOK = join(import.meta.dirname, '../../.githooks/commit-msg');
const dir = mkdtempSync(join(tmpdir(), 'commit-msg-'));
const check = (message: string) => {
  const file = join(dir, 'MSG');
  writeFileSync(file, message);
  const hook = spawnSync('sh', [HOOK, file], { cwd: join(import.meta.dirname, '../..'), encoding: 'utf8' });
  return { ok: hook.status === 0, err: hook.stderr };
};

describe('commit-msg hook', () => {
  it('accepts a typed subject, with or without a scope or a breaking mark, and a body after it', () => {
    for (const message of [
      'feat: Runs show what the agent is doing',
      'fix(chat): Answered questions clear at once',
      'feat!: Jobs run on the server',
      'docs(spec): Queue later ideas\n\nWhy it matters.\n# a git comment line',
      'refactor: Split the run manager',
    ]) {
      expect(check(message)).toMatchObject({ ok: true });
    }
  });

  it("lets git's own merge, revert, fixup and squash subjects through", () => {
    for (const message of ["Merge branch 'main' into feat/x", 'Revert "feat: Changelog page"', 'fixup! feat: Changelog page', 'squash! fix: gap'])
      expect(check(message).ok).toBe(true);
  });

  it('refuses a subject without a known type, an empty one, or one over 72 characters, and says what is expected', () => {
    for (const message of ['Add the changelog page', 'feature: Changelog page', 'feat:no space', 'feat: ', `feat: ${'x'.repeat(70)}`]) {
      const result = check(message);
      expect(result.ok).toBe(false);
      expect(result.err).toContain('bun run guide');
    }
  });

  it('reads the first line that is not a git comment as the subject', () => {
    expect(check('# Please enter the commit message\nfix: Sidebar gap').ok).toBe(true);
  });
});
