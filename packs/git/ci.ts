import type { Check } from '../../engine/types';

/** Where the common services keep what runs on a push. */
const CI =
  /^(?:\.github\/workflows\/[^/]+\.ya?ml|\.gitlab-ci\.yml|\.circleci\/config\.yml|\.buildkite\/.+|\.forgejo\/workflows\/.+|azure-pipelines\.yml|bitbucket-pipelines\.yml|Jenkinsfile)$/;

export const ciMissing = (): Check => ({
  finds: ({ files }) =>
    files.some((file) => CI.test(file)) ? [] : [{ file: 'package.json', line: 1, says: 'nothing here runs the checks on a push', isWide: true }],
});
