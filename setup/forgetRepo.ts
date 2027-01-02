import { execFileSync } from 'node:child_process';

/**
 * Forgets which repo git is at work in, as it tells its hooks. Whatever a check starts would otherwise send its own git
 * commands there: a test that makes a repo would add to the commit someone is making.
 */
export const forgetRepo = () => {
  if (!Object.keys(process.env).some((name) => name.startsWith('GIT_'))) {
    return;
  }
  const names = execFileSync('git', ['rev-parse', '--local-env-vars'], { encoding: 'utf8' }).trim().split('\n');
  // Those a computer is set up with, as CI does to trust a folder, hold for every repo.
  for (const name of names.filter((one) => one !== 'GIT_CONFIG_COUNT')) {
    Reflect.deleteProperty(process.env, name);
  }
};
