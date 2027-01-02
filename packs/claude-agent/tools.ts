import { callsTo } from '../../checks';

/** Fewer letters than say what a tool does and when to use it. */
const LEAST = 40;

/** The lines where a tool is made with a description too short to tell anyone how to use it. One made elsewhere isn't read. */
export const thinDescriptions = (source: string): number[] =>
  callsTo(/(?<![.\w$])tool\(/, source)
    .filter(({ args: [, says = ''] }) => /^(?<quote>['"`])[^]*\k<quote>$/.test(says) && !says.includes('${') && says.length - 2 < LEAST)
    .map(({ line }) => line);

const UNLIMITED = /\bpermissionMode\s*[:=]\s*['"]bypassPermissions['"]|\bsetPermissionMode\(\s*['"]bypassPermissions['"]|--dangerously-skip-permissions/;
/** What holds in every mode. `canUseTool` isn't here: it is never asked about what the mode has approved. */
const LIMITED = /\b(?:disallowedTools|PreToolUse)\b|--disallowed-?[tT]ools|\bdeny\b/;

/** The lines that let an agent do anything, in a file that denies it nothing. */
export const unlimited = (source: string): number[] =>
  LIMITED.test(source) ? [] : source.split('\n').flatMap((line, index) => (UNLIMITED.test(line) ? [index + 1] : []));
