import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
afterAll(() => rmSync(home, { recursive: true, force: true }));

describe("Tenets' section of AGENTS.md", () => {
  it('points at the guide of each pack', () => {
    for (const name of ['architecture', 'git', 'typescript', 'react', 'react-web'])
      expect(section).toContain(`- ${name}: @node_modules/.tenets/guide/${name}.md`);
    expect(section).not.toContain('- server:');
  });

  it('comes and goes without a trace, in a project with words of its own and in one without', () => {
    const rooted = (files: Files) => {
      const root = mkdtempSync(join(home, 'project-'));
      for (const [name, text] of Object.entries(files)) writeFileSync(join(root, name), text);
      const project = projectOf({ ...madeUp(files), root }, { packs: [reactWeb()] }, ALWAYS);
      return { root, project, filesNow: () => Object.fromEntries(readdirSync(root).map((name) => [name, readFileSync(join(root, name), 'utf8')])) };
    };
    for (const files of [{}, { 'AGENTS.md': '# Ours\n\nBe kind.\n' }, { 'AGENTS.md': '# Ours\n', 'CLAUDE.md': '@AGENTS.md\n' }] as Files[]) {
      const { root, project, filesNow } = rooted(files);
      tellAgents(project);
      tellClaude(root);
      expect(filesNow()['AGENTS.md']).toContain('guide/react-web.md');
      expect(filesNow()['CLAUDE.md']).toContain('@AGENTS.md');
      expect(untellAgents(root)).toEqual([]);
      expect(filesNow()).toEqual(files);
    }
  });
});
