import { describe, expect, it } from 'vitest';
import { agentsSection, withSection } from './agents';
import { withNeeds } from './project';

const section = agentsSection(withNeeds(['react-web']));

describe("Tenets' section of AGENTS.md", () => {
  it('points at the guide of each part of the stack', () => {
    for (const name of ['architecture', 'git', 'typescript', 'react', 'react-web'])
      expect(section).toContain(`- ${name}: @node_modules/@aliofye/tenets/stack/${name}/guide.md`);
    expect(section).not.toContain('stack/bun');
  });

  it("goes after a project's own words, and is replaced when the stack grows", () => {
    const first = withSection('# Ours\n\nBe kind.\n', section);
    expect(first).toBe(`# Ours\n\nBe kind.\n\n${section}\n`);
    const grown = agentsSection(withNeeds(['react-web', 'bun']));
    expect(withSection(`${first}\nMore of ours.\n`, grown)).toBe(`# Ours\n\nBe kind.\n\n${grown}\n\nMore of ours.\n`);
  });
});
