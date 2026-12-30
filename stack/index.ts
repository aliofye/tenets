import type { Base } from '../core/types';
import { architecture } from './architecture/base';
import { bun } from './bun/base';
import { claudeAgent } from './claude-agent/base';
import { drizzle } from './drizzle/base';
import { electrobun } from './electrobun/base';
import { git } from './git/base';
import { hono } from './hono/base';
import { knip } from './knip/base';
import { oxfmt } from './oxfmt/base';
import { oxlint } from './oxlint/base';
import { performance } from './performance/base';
import { reactNative } from './react-native/base';
import { reactWeb } from './react-web/base';
import { react } from './react/base';
import { shadcn } from './shadcn/base';
import { typescript } from './typescript/base';
import { vitest } from './vitest/base';
import { zod } from './zod/base';

/** Every base Tenets knows. To add one, make its folder and list it here. */
export const STACK: Base[] = [
  architecture,
  git,
  oxlint,
  oxfmt,
  knip,
  vitest,
  typescript,
  react,
  reactWeb,
  reactNative,
  shadcn,
  bun,
  hono,
  drizzle,
  zod,
  claudeAgent,
  electrobun,
  performance,
];
