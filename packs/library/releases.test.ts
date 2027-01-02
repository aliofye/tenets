import { expect, it } from 'bun:test';
import { publishTokens } from './releases';

const HEAD = 'on:\n  push:\n    branches:\n      - main\njobs:\n  release:\n';

it('lets a token that only reads be given to the install, beside a publish without one', () => {
  const steps =
    '    steps:\n      - run: npm ci\n        env:\n          NODE_AUTH_TOKEN: ${{ secrets.NPM_READ_TOKEN }}\n      - uses: a/b@v1\n      - run: npm publish\n';
  expect(publishTokens(HEAD + steps)).toEqual([]);
});

it('reads a step that starts with a dash alone, or has more lines', () => {
  const env = '        env:\n          NODE_AUTH_TOKEN: x\n';
  expect(publishTokens(`${HEAD}    steps:\n      -\n        run: npm ci\n${env}      - run: npm publish\n`)).toEqual([]);
  expect(
    publishTokens(`${HEAD}    steps:\n      - run: |\n          npm ci\n          bun install --frozen-lockfile\n${env}      - run: npm publish\n`),
  ).toEqual([]);
});

it.each([
  'npm ci && npx semantic-release',
  'npm ci && ./release.sh',
  'npm ci & ./release.sh',
  'npm ci $(./release.sh)',
  'npm ci\n          && npm run release',
  'npm i -g semantic-release && semantic-release',
  '|\n          npm ci\n          bun run release',
  'npm ci && echo NODE_AUTH_TOKEN=y >> $GITHUB_ENV',
])('finds a token given to a step that does more than install: %s', (run) => {
  const found = publishTokens(`${HEAD}    steps:\n      - run: ${run}\n        env:\n          NPM_TOKEN: x\n      - run: npm publish --dry-run\n`);
  expect(found).not.toEqual([]);
});

it('finds a token given to the publish, to the whole job, or kept for later steps', () => {
  const publish = '      - run: npm publish\n        env:\n          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}\n';
  expect(publishTokens(`${HEAD}    steps:\n      - run: npm ci\n${publish}`)).toEqual([11]);
  expect(publishTokens(`${HEAD}    env:\n      NPM_TOKEN: x\n    steps:\n      - run: npm ci\n      - run: npm publish\n`)).toEqual([8]);
  expect(publishTokens(`${HEAD}    steps:\n      - run: echo "_authToken=x" > .npmrc && npm ci\n      - run: npm publish\n`)).toEqual([8]);
});
