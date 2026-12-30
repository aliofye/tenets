import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { architecture } from '../stack/architecture/base';
import { linkSkills } from './skills';

const project = () => {
  const root = mkdtempSync(join(tmpdir(), 'tenets-skills-'));
  mkdirSync(join(root, 'node_modules/@aliofye'), { recursive: true });
  symlinkSync(join(import.meta.dirname, '..'), join(root, 'node_modules/@aliofye/tenets'));
  return { root, read: (file: string) => readFileSync(join(root, file), 'utf8') };
};

it('gives every agent tool the skills, and can be asked twice', () => {
  const { root, read } = project();
  linkSkills(root, [architecture]);
  linkSkills(root, [architecture]);
  expect(read('.agents/skills/architect/SKILL.md')).toMatch(/^---\nname: architect\n/);
  expect(read('.claude/skills/architect/SKILL.md')).toBe(read('.agents/skills/architect/SKILL.md'));
});

it("keeps a skill of the project's own by the same name", () => {
  const { root, read } = project();
  mkdirSync(join(root, '.agents/skills/prototype'), { recursive: true });
  writeFileSync(join(root, '.agents/skills/prototype/SKILL.md'), 'Theirs');
  linkSkills(root, [architecture]);
  expect(read('.claude/skills/prototype/SKILL.md')).toBe('Theirs');
});
