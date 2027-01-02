import { MADE, writeMade } from '../../engine/guide';
import { fileIn } from '../../engine/paths';
import { ignoredIn } from '../../engine/project';
import { STRICTER } from '../../engine/types';
import type { Finding, Project, Tool } from '../../engine/types';
import { typedFiles } from './check';
import { isOn, lintOf, ruleSettings } from './ruleSettings';
import { rulesOn } from './rulesOn';
import { runBun } from './runBun';

/** The rules of the project's tenets, as `bun lint` reads them. What the project sets under `[lint]` in its bunfig.toml comes on top. */
const RULES = 'lint.json';
const LINT = ['lint', '--no-script', '-c', `${MADE}/${RULES}`];

interface Diagnostic {
  message: string;
  code?: string;
  filename: string;
  labels: { span: { line?: number } }[];
}

const bare = (rule: string): string => rule.replace(/^.*\//, '');

const diagnosticsIn = (said: string): Diagnostic[] => {
  const start = said.indexOf('{');
  if (start === -1) {
    throw new Error(`bun lint: ${said}`);
  }
  try {
    // eslint-disable-next-line typescript/no-unsafe-type-assertion -- the part of Bun's report that is read.
    return (JSON.parse(said.slice(start)) as { diagnostics: Diagnostic[] }).diagnostics;
  } catch (error) {
    throw new Error(`bun lint: ${said}`, { cause: error });
  }
};

/** Whether the project runs ESLint too, whose comments turn off rules that are not in here. */
const hasEslint = ({ read }: Project['repo']): boolean => /"(?:eslint|xo)"\s*:/.test(read('package.json') ?? '');

/** What follows from a type that is wrong or missing, which the type check says once, where it is. */
const isEcho = ({ message }: Diagnostic): boolean => /`?error`? type(?:d\b|\b)/.test(message);

/** Chai's `expect(x).to.equal(y)`, which Vitest takes too. Any other word that is no matcher is wrong by its type. */
const isChai = ({ message, code = '' }: Diagnostic): boolean => code.includes('(valid-expect)') && message.includes('unknown modifier');

/** Says that a question is settled by its types, which is so only when they are read by the project's own settings. */
const isSettled = ({ code = '' }: Diagnostic): boolean => /\(no-unnecessary-(?:condition|type-assertion)\)/.test(code);

/** A rule that cannot work here, since types do not say what may be missing. */
const needsStrict = ({ message }: Diagnostic): boolean => message.includes('`strictNullChecks`');

/** One word for all the rules that cannot work, and not one for each file. */
const withoutStrict = (diagnostics: Diagnostic[]): Finding[] => {
  const rules = new Set(diagnostics.filter(needsStrict).map(({ code = '' }) => code));
  const says = `\`strictNullChecks\` is off, so ${rules.size} lint ${rules.size === 1 ? 'rule' : 'rules'} that ask what may be missing cannot work`;
  return rules.size === 0 ? [] : [{ file: 'tsconfig.json', says, rule: STRICTER }];
};

/** Which rule of a tenet a finding in a file is about, if any: where a tenet only turns the rule off, or holds other files to it, what the linter finds by itself is nobody's. */
const ruleNamer = ({ tenets, repo }: Project): ((file: string, plugin: string, name: string) => string | undefined) => {
  const claims = lintOf(tenets).map(({ rules, files }) => ({
    isIn: files === undefined ? () => true : fileIn(repo.where(files)),
    names: Object.keys(rules).filter((rule) => isOn(rules[rule])),
  }));
  return (file, plugin, name) => {
    const here = claims.filter(({ isIn }) => isIn(file)).flatMap(({ names }) => names);
    // By its whole name first: two plugins may have a rule of one name, as those for tests do.
    return here.findLast((rule) => rule === `${plugin}/${name}`) ?? here.findLast((rule) => bare(rule) === name);
  };
};

const finds = async (project: Project): Promise<Finding[]> => {
  const { root } = project.repo;
  writeMade(root, RULES, ruleSettings(project));
  const ignored = [...ignoredIn(project).map((folder) => `**/${folder}/**`), '**/node_modules/**', 'dist/**', 'build/**'].flatMap((pattern) => [
    '--ignore-pattern',
    pattern,
  ]);
  const unused = hasEslint(project.repo) ? [] : ['--report-unused-disable-directives-severity=error'];
  const { said } = await runBun([...LINT, '--type-aware', ...unused, '--format', 'json', ...ignored], root);
  const ruleOf = ruleNamer(project);
  const all = diagnosticsIn(said);
  const typed = all.some(isSettled) ? await typedFiles(project) : new Set<string>();
  const isLoose = (diagnostic: Diagnostic) => isSettled(diagnostic) && typed.size > 0 && !typed.has(diagnostic.filename);
  const found = all
    .filter((diagnostic) => ![isEcho, needsStrict, isChai, isLoose].some((isWrong) => isWrong(diagnostic)))
    .map(({ message, code = '', filename, labels }) => {
      const [, plugin = '', name = ''] = /^(?<plugin>.*)\((?<name>[^)]+)\)$/.exec(code) ?? [];
      const rule = ruleOf(filename, plugin, name);
      const line = labels[0]?.span.line;
      return {
        file: filename,
        ...(line === undefined ? {} : { line }),
        says: code ? `${message.replace(/\.$/, '')} (${code})` : message,
        ...(rule === undefined ? {} : { rule }),
      };
    });
  return [...found, ...withoutStrict(all)];
};

export const lint: Tool = {
  name: 'bun lint',
  job: 'lint',
  finds,
  rules: rulesOn,
  configure: (project) => {
    writeMade(project.repo.root, RULES, ruleSettings(project));
  },
};
