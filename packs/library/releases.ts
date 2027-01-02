const indentOf = (line: string): number => line.search(/\S|$/);

/** The step of a workflow that holds a line, or nothing when it is said for the whole job. */
const stepAt = (all: string[], index: number): string | undefined => {
  const isAbove = (at: number, line: string) => /^\s*-(?:\s|$)/.test(line) && (at === index || indentOf(line) < indentOf(all[index] ?? ''));
  const start = all.findLastIndex((line, at) => at <= index && isAbove(at, line));
  const indent = indentOf(all[start] ?? '');
  const isOutside = (line: string, at: number) => at > start && /\S/.test(line) && indentOf(line) <= indent;
  const end = all.findIndex(isOutside);
  return start === -1 || (end !== -1 && end <= index) ? undefined : all.slice(start, end === -1 ? undefined : end).join('\n');
};

/** What a step runs, one command to a line. */
const commandsIn = (step: string): string[] => {
  const [, before = '', first = '', after = ''] = /^(?<before>[ \t]*(?:- +)?)run:[ \t]*(?<first>.*)\n?(?<after>[^]*)/m.exec(step) ?? [];
  const more = after.split('\n');
  const end = more.findIndex((line) => /\S/.test(line) && indentOf(line) <= before.length);
  const deeper = more.slice(0, end === -1 ? undefined : end);
  const all = /^[|>]/.test(first) ? deeper : [first, ...deeper];
  return all.flatMap((line) => line.split(/[&|;]+|\$\(|`/)).flatMap((command) => command.trim() || []);
};

/** A step that installs and does no more may need a token to read private packages. */
const onlyInstalls = (step = ''): boolean => {
  const commands = commandsIn(step);
  return commands.length > 0 && commands.every((command) => /^(?:npm|pnpm|yarn|bun)\s+(?:ci|install|i)\b(?!.*(?:\s-g\b|--global|>))/.test(command));
};

/** The lines that hand a token of npm's to a workflow that publishes. One that only installs may need it to read, and an empty one hands over nothing. */
export const publishTokens = (source: string): number[] =>
  /\bpublish\b/.test(source)
    ? source
        .split('\n')
        .flatMap((line, index, all) =>
          /^(?!\s*#).*\b(?:NPM_TOKEN|NODE_AUTH_TOKEN|_authToken)\b(?!.*GITHUB_TOKEN)(?!\s*[:=]\s*(?:""|'')(?:\s|$))/.test(line) &&
          !onlyInstalls(stepAt(all, index))
            ? [index + 1]
            : [],
        )
    : [];
