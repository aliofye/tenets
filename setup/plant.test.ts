import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { home, packsTenets, run, tenets } from './tests/planting';

packsTenets();

describe.concurrent('tenets new', () => {
  it.each(['', 'react-web style', 'react-native', 'react-web hono style'])('starts a project with "%s" that every tenet holds for', async (packs) => {
    const stack = packs.split(' ').filter(Boolean);
    const name = stack.join('-and-') || 'plain';
    const project = join(home, name);
    expect((await tenets(home, 'new', name, ...stack)).said).toContain('has its tenets and checks');
    expect(readFileSync(join(project, '.claude/skills/architect/SKILL.md'), 'utf8')).toContain('name: architect');
    expect((await run(project, 'node_modules/.bin/tenets', 'check')).said).toMatch(/All \d+ checked tenets hold/);
    // The hooks run too: one lets this commit through, and one stops the next.
    await run(project, 'git', 'add', '-A');
    const commit = (subject: string) =>
      run(project, 'git', '-c', 'user.name=Tenets', '-c', 'user.email=tenets@example.com', 'commit', '--allow-empty', '-m', subject);
    expect(await commit('chore: Start the project')).toMatchObject({ ok: true });
    expect(await commit('Started')).toMatchObject({ ok: false });
  });
});
