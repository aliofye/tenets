import { describe, expect, it } from 'vitest';
import type { NameRules } from '../../../core/types';
import { caseFor, isNamed, subjectOf, testsWithoutSubject, wrongCase } from './names';

const RULES: NameRules = { kebabCase: /^web\/components\/ui\//, free: /^pages\//, alsoNamed: /^server\/(.+\/)?(prompts|guidelines)\/[^/]+\.md$/ };

describe('file names', () => {
  it("leaves a framework's names alone", () => {
    expect(isNamed(RULES, 'pages/[id].tsx')).toBe(false);
  });

  it('tells the cases apart, with shadcn files in kebab case', () => {
    expect(caseFor(RULES, 'web/components/Markdown.tsx')).toBe('pascalCase');
    expect(caseFor(RULES, 'server/store/runStore.ts')).toBe('camelCase');
    expect(caseFor(RULES, 'lint/noLet.js')).toBe('camelCase');
    expect(caseFor(RULES, 'web/components/ui/dropdown-menu.tsx')).toBe('kebabCase');
    expect(caseFor(RULES, 'web/components/ui/use-mobile.ts')).toBe('kebabCase');
    expect(wrongCase(RULES, ['server/store/RunStore.ts', 'web/components/markdown.tsx', 'web/components/ui/DropdownMenu.tsx', 'web/viteEnv.d.ts'])).toEqual([
      'server/store/RunStore.ts: the name should be camelCase',
      'web/components/markdown.tsx: the name should be pascalCase',
      'web/components/ui/DropdownMenu.tsx: the name should be kebabCase',
    ]);
  });

  it("names prompts and guidelines in camelCase, an adapter's too, and leaves other Markdown alone", () => {
    expect(caseFor(RULES, 'server/prompts/shipChore.md')).toBe('camelCase');
    expect(
      wrongCase(RULES, [
        'server/prompts/shipChore.md',
        'server/prompts/ship-chore.md',
        'server/guidelines/Agents.md',
        'server/integrations/x/prompts/new_ticket.md',
        'docs/Some-Doc.md',
      ]),
    ).toEqual([
      'server/prompts/ship-chore.md: the name should be camelCase',
      'server/guidelines/Agents.md: the name should be camelCase',
      'server/integrations/x/prompts/new_ticket.md: the name should be camelCase',
    ]);
  });

  it('pairs a test with the file of its name and extension, wherever it is', () => {
    expect(subjectOf('web/features/runs/RunSheet.test.tsx')).toBe('web/features/runs/RunSheet.tsx');
    expect(subjectOf('server/runs/state.test.ts')).toBe('server/runs/state.ts');
    expect(testsWithoutSubject(['a/X.tsx', 'a/X.test.tsx', 'a/Y.tsx', 'a/Y.test.ts', 'a/X.aspect.test.tsx', 'server/__tests__/whole.test.ts'])).toEqual([
      'a/Y.test.ts: no a/Y.ts next to it',
      'a/X.aspect.test.tsx: no a/X.aspect.tsx next to it',
      'server/__tests__/whole.test.ts: no server/__tests__/whole.ts next to it',
    ]);
  });
});
