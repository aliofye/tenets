import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { MADE, writeMade } from '../../engine/guide';
import { generatedIn } from '../../engine/project';
import { runTool } from '../../engine/runTool';
import type { Finding, Project, Tool } from '../../engine/types';
import { leaveOut } from '../../setup/leaveOut';
import { linkSettings } from '../../setup/linkSettings';
import { changeSettings } from '../../setup/settingsFile';
import { lintOf, ruleSettings } from './ruleSettings';

const CONFIG = '.oxlintrc.json';
const RULES = 'oxlint.json';
const START = { $schema: './node_modules/oxlint/configuration_schema.json', ignorePatterns: ['dist/**', 'build/**'], rules: {} };

type Diagnostic = { message: string; code?: string; filename: string; labels: { span: { line?: number } }[] };

const bare = (rule: string): string => rule.replace(/^.*\//, '');

const diagnosticsIn = (said: string): Diagnostic[] => {
  const start = said.indexOf('{');
  if (start === -1) throw new Error(`oxlint: ${said}`);
  try {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the part of Oxlint's report that is read.
    return (JSON.parse(said.slice(start)) as { diagnostics: Diagnostic[] }).diagnostics;
  } catch (error) {
    throw new Error(`oxlint: ${said}`, { cause: error });
  }
};

const finds = async (project: Project): Promise<Finding[]> => {
  const { root } = project.repo;
  writeMade(root, RULES, ruleSettings(project));
  const config = existsSync(join(root, CONFIG)) ? CONFIG : `${MADE}/${RULES}`;
  const { said } = await runTool(['oxlint', '-c', config, '--type-aware', '--report-unused-disable-directives-severity=error', '--format', 'json'], root);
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

export const oxlint: Tool = {
  name: 'oxlint',
  job: 'lint',
  runs: ['oxlint', 'oxlint-tsgolint'],
  settings: [CONFIG],
  finds,
  configure: (project) => {
    const { root } = project.repo;
    writeMade(root, RULES, ruleSettings(project));
    const changed = changeSettings({ root, file: CONFIG }, START, (text) => linkSettings(text, [`./${MADE}/${RULES}`]));
    leaveOut(root, { files: [CONFIG], key: 'ignorePatterns' }, generatedIn(project));
    return changed;
  },
};
