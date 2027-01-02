import { describe, expect, it } from 'bun:test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { home, packsTenets, run, tenets } from './tests/planting';

packsTenets();

describe.concurrent('tenets new', () => {
  it.each(['', 'react-web', 'react-native', 'react-web hono'])('starts a project with "%s" that every tenet holds for', async (packs) => {
    const stack = packs.split(' ').filter(Boolean);
    const name = stack.join('-and-') || 'plain';
    const project = join(home, name);
    expect(await tenets(home, 'new', name, ...stack)).toMatchObject({ said: expect.stringContaining('has its tenets and checks') as string });
    expect(readFileSync(join(project, '.claude/skills/architect/SKILL.md'), 'utf8')).toContain('name: architect');
    for (const pack of ['structure()', 'style()', 'testing()', 'security()']) {
      expect(readFileSync(join(project, 'tenets.config.ts'), 'utf8')).toContain(pack);
    }
    expect(readFileSync(join(project, 'tenets.config.ts'), 'utf8')).toContain('git({ changelog: true })');
    expect(await run(project, 'node_modules/.bin/tenets', 'check')).toMatchObject({ said: expect.stringMatching(/All \d+ checked tenets hold/) as string });
    // The hooks run too: one lets this commit through, and one stops the next.
    await run(project, 'git', 'add', '-A');
    const commit = async (subject: string) =>
      run(project, 'git', '-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', 'commit', '--allow-empty', '-m', subject);
    expect(await commit('chore: Start the project')).toMatchObject({ ok: true });
    expect(await commit('Started')).toMatchObject({ ok: false });
  });
});

it("runs its checks from Husky's hooks, where a project has those, after what is there", async () => {
  const project = join(home, 'husky');
  mkdirSync(join(project, '.husky'), { recursive: true });
  writeFileSync(join(project, 'package.json'), '{ "name": "husky", "private": true }\n');
  writeFileSync(join(project, '.husky/pre-commit'), '#!/bin/sh\necho theirs', { mode: 0o755 });
  writeFileSync(join(project, '.gitignore'), 'node_modules\n');
  await run(project, 'git', 'init', '-q');
  await run(project, 'git', 'config', 'core.hooksPath', '.husky');
  for (const packs of ['typescript', 'testing']) {
    expect(await tenets(project, 'add', packs)).toMatchObject({ ok: true });
  }
  expect(readFileSync(join(project, '.husky/pre-commit'), 'utf8').match(/theirs|tenets check --quick/g)).toEqual(['theirs', 'tenets check --quick']);
  await tenets(project, 'format');
  await run(project, 'git', 'add', '-A');
  const { ok, said } = await run(project, 'git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '--allow-empty', '-m', 'Started');
  expect([ok, said]).toEqual([false, expect.stringContaining('git/conventional-commits')]);
});
