import { describe, expect, it } from 'bun:test';
import { projectOf } from '../engine/project';
import { madeUp } from '../engine/repo';
import { reactWeb, server } from '../packs';
import { ALWAYS } from '../packs/all';
import { agentsSection, withSection } from './agents';

const sectionOf = (...packs: ReturnType<typeof server>[]) => agentsSection(projectOf(madeUp({}), { packs }, ALWAYS));
const section = sectionOf(reactWeb());

describe("Tenets' section of AGENTS.md", () => {
  it('points at the guide of each pack', () => {
    for (const name of ['architecture', 'git', 'typescript', 'react', 'react-web'])
      expect(section).toContain(`- ${name}: @node_modules/.tenets/guide/${name}.md`);
    expect(section).not.toContain('- server:');
  });

  it("goes after a project's own words, and is replaced when the project grows", () => {
    const first = withSection('# Ours\n\nBe kind.\n', section);
    expect(first).toBe(`# Ours\n\nBe kind.\n\n${section}\n`);
    const grown = sectionOf(reactWeb(), server());
    expect(withSection(`${first}\nMore of ours.\n`, grown)).toBe(`# Ours\n\nBe kind.\n\n${grown}\n\nMore of ours.\n`);
  });
});
