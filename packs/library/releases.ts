import type { Check } from '../../engine/types';

/** A published package that says nowhere what changed, or not for the version it is at. */
export const changelogMissing = (): Check => ({
  finds: ({ files, read }) => {
    const text = read('package.json') ?? '';
    const [, version] = /"version"\s*:\s*"([^"]+)"/.exec(text) ?? [];
    if (version === undefined || /^0\.0\.0|-dev\b/.test(version) || /"private"\s*:\s*true/.test(text)) return [];
    // Changesets writes the changelog as it releases, from what is in its folder.
    if (files.some((file) => file.startsWith('.changeset/'))) return [];
    const changelog = files.find((file) => /^(?:CHANGELOG|HISTORY|CHANGES)(?:\.md)?$/i.test(file));
    const line = text.split('\n').findIndex((one) => one.includes('"version"')) + 1;
    if (changelog === undefined) return [{ file: 'package.json', line, says: 'there is no CHANGELOG.md beside it' }];
    const said = read(changelog) ?? '';
    // One that only points at the releases of its host is kept there.
    const isNamed = new RegExp(`(?<![\\d.])${version.replaceAll('.', '\\.')}(?![\\d.]*\\d)`).test(said) || /\/releases\b/.test(said);
    return isNamed ? [] : [{ file: 'package.json', line, says: `${changelog} says nothing of ${version}` }];
  },
});

/** The lines that hand a token of npm's to a workflow that publishes. One that only installs may need it to read, and an empty one hands over nothing. */
export const publishTokens = (source: string): number[] =>
  /\bpublish\b/.test(source)
    ? source
        .split('\n')
        .flatMap((line, index) =>
          /^(?!\s*#).*\b(?:NPM_TOKEN|NODE_AUTH_TOKEN|_authToken)\b(?!.*GITHUB_TOKEN)(?!\s*[:=]\s*(?:""|'')(?:\s|$))/.test(line) ? [index + 1] : [],
        )
    : [];
