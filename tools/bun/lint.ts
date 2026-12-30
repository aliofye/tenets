import { MADE, writeMade } from '../../engine/guide';
import { ignoredIn } from '../../engine/project';
import type { Finding, Project, Tool } from '../../engine/types';
import { lintOf, ruleSettings } from './ruleSettings';
import { runBun } from './runBun';

/** The rules of the project's tenets, as `bun lint` reads them. What the project sets under `[lint]` in its bunfig.toml comes on top. */
const RULES = 'lint.json';
const LINT = ['lint', '--no-script', '-c', `${MADE}/${RULES}`];

type Diagnostic = { message: string; code?: string; filename: string; labels: { span: { line?: number } }[] };

const bare = (rule: string): string => rule.replace(/^.*\//, '');

const diagnosticsIn = (said: string): Diagnostic[] => {
  const start = said.indexOf('{');
  if (start === -1) throw new Error(`bun lint: ${said}`);
  try {
    // eslint-disable-next-line typescript/no-unsafe-type-assertion -- the part of Bun's report that is read.
    return (JSON.parse(said.slice(start)) as { diagnostics: Diagnostic[] }).diagnostics;
  } catch (error) {
    throw new Error(`bun lint: ${said}`, { cause: error });
  }
};

const finds = async (project: Project): Promise<Finding[]> => {
  const { root } = project.repo;
  writeMade(root, RULES, ruleSettings(project));
  const ignored = [...ignoredIn(project).map((folder) => `**/${folder}/**`), 'dist/**', 'build/**'].flatMap((pattern) => ['--ignore-pattern', pattern]);
  const { said } = await runBun([...LINT, '--type-aware', '--report-unused-disable-directives-severity=error', '--format', 'json', ...ignored], root);
  const named = new Map(lintOf(project.tenets).flatMap(({ rules }) => Object.keys(rules).map((rule) => [bare(rule), rule] as const)));
  return diagnosticsIn(said).map(({ message, code = '', filename, labels }) => {
    const rule = named.get(/\(([^)]+)\)$/.exec(code)?.[1] ?? '');
    const line = labels[0]?.span.line;
    return {
      file: filename,
      ...(line === undefined ? {} : { line }),
      says: code ? `${message.replace(/\.$/, '')} (${code})` : message,
      ...(rule === undefined ? {} : { rule }),
    };
  });
};

export const lint: Tool = {
  name: 'bun lint',
  job: 'lint',
  finds,
  configure: (project) => {
    writeMade(project.repo.root, RULES, ruleSettings(project));
    return [];
  },
};
