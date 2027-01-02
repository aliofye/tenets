import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import type { Files } from '../engine/types';
import { reactWeb } from '../packs';
import { ALWAYS } from '../packs/all';
import { agentsSection, tellAgents, tellClaude, untellAgents } from './agents';

const section = agentsSection(projectOf(madeUp({}), { packs: [reactWeb()] }, ALWAYS));
const home = mkdtempSync(join(tmpdir(), 'tenets-agents-'));
afterAll(() => {
  rmSync(home, { recursive: true, force: true });
});

describe("Tenets' section of AGENTS.md", () => {
  it('points at the guide of each pack', () => {
    for (const name of ['architecture', 'git', 'typescript', 'react', 'react-web']) {
      expect(section).toContain(`- ${name}: @node_modules/.tenets/guide/${name}.md`);
    }
    expect(section).not.toContain('- server:');
  });

  it('comes and goes without a trace, in a project with words of its own and in one without', () => {
    const rooted = (files: Files) => {
      const root = mkdtempSync(join(home, 'project-'));
      for (const [name, text] of Object.entries(files)) {
        writeFileSync(join(root, name), text);
      }
      const project = projectOf({ ...madeUp(files), root }, { packs: [reactWeb()] }, ALWAYS);
      return { root, project, filesNow: () => Object.fromEntries(readdirSync(root).map((name) => [name, readFileSync(join(root, name), 'utf8')])) };
    };
    for (const files of [
      {},
      { 'AGENTS.md': '# Ours\n\nBe kind.\n' },
      { 'AGENTS.md': '# Ours\n', 'CLAUDE.md': '@AGENTS.md\n' },
      { 'CLAUDE.md': '# Ours\n\nSee AGENTS.md.\n' },
      { 'CLAUDE.md': 'Use tabs.' },
    ] as Files[]) {
      const { root, project, filesNow } = rooted(files);
      tellAgents(project);
      tellClaude(root);
      expect(filesNow()['AGENTS.md']).toContain('guide/react-web.md');
      tellClaude(root);
      expect(filesNow()['CLAUDE.md']?.match(/^@AGENTS\.md$/gm)).toHaveLength(1);
      expect(untellAgents(root)).toEqual([]);
      expect(filesNow()).toEqual(files);
    }
  });

  it('is not pointed at from a CLAUDE.md that is a link to it', () => {
    const root = mkdtempSync(join(home, 'linked-'));
    symlinkSync('AGENTS.md', join(root, 'CLAUDE.md'));
    tellAgents(projectOf({ ...madeUp({}), root }, { packs: [reactWeb()] }, ALWAYS));
    const before = readFileSync(join(root, 'AGENTS.md'), 'utf8');
    tellClaude(root);
    expect(readFileSync(join(root, 'AGENTS.md'), 'utf8')).toBe(before);
  });
});
