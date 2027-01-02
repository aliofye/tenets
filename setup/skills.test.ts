import { expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { architecture } from '../packs';
import { linkSkills, unlinkSkills } from './skills';

const project = () => {
  const root = mkdtempSync(join(tmpdir(), 'tenets-skills-'));
  mkdirSync(join(root, 'node_modules/@aliofye'), { recursive: true });
  symlinkSync(join(import.meta.dirname, '..'), join(root, 'node_modules/@aliofye/tenets'));
  return { root, read: (file: string) => readFileSync(join(root, file), 'utf8') };
};

it('gives every agent tool the skills, and can be asked twice', () => {
  const { root, read } = project();
  linkSkills(root, [architecture()]);
  linkSkills(root, [architecture()]);
  expect(read('.agents/skills/architect/SKILL.md')).toMatch(/^---\nname: architect\n/);
  expect(read('.claude/skills/architect/SKILL.md')).toBe(read('.agents/skills/architect/SKILL.md'));
});

it("keeps a skill of the project's own by the same name", () => {
  const { root, read } = project();
  mkdirSync(join(root, '.agents/skills/prototype'), { recursive: true });
  writeFileSync(join(root, '.agents/skills/prototype/SKILL.md'), 'Theirs');
  linkSkills(root, [architecture()]);
  expect(read('.claude/skills/prototype/SKILL.md')).toBe('Theirs');
});

it('takes out its own links and no other, also where the folder is a link to somewhere else', () => {
  const { root, read } = project();
  for (const folder of ['skills', '.claude']) {
    mkdirSync(join(root, folder));
  }
  symlinkSync('../skills', join(root, '.claude/skills'));
  // One that leads to a skill nobody wrote yet.
  symlinkSync('../.agents/skills/later', join(root, 'skills/later'));
  linkSkills(root, [architecture()]);
  expect(read('.claude/skills/architect/SKILL.md')).toContain('name: architect');
  unlinkSkills(root);
  expect([readdirSync(join(root, 'skills')), existsSync(join(root, '.agents'))]).toEqual([['later'], false]);
});
