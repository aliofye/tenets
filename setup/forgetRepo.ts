import { execFileSync } from 'node:child_process';

/**
 * Forgets which repo git is at work in, as it tells its hooks. Whatever a check starts would otherwise send its own git
 * commands there: a test that makes a repo would add to the commit someone is making.
 */
export const forgetRepo = () => {
  if (!Object.keys(process.env).some((name) => name.startsWith('GIT_'))) return;
  const names = execFileSync('git', ['rev-parse', '--local-env-vars'], { encoding: 'utf8' }).trim().split('\n');
  // Settings given for one command, as with `git -c`, say nothing of the repo.
  for (const name of names.filter((one) => !one.startsWith('GIT_CONFIG'))) Reflect.deleteProperty(process.env, name);
};
