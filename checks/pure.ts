import type { Check, FilePattern } from '../engine/types';
import { imports } from './imports';
import { lines } from './lines';

/** Node's modules that reach outside the program. */
const OUTSIDE = ['fs', 'child_process', 'http', 'https', 'http2', 'net', 'tls', 'dns', 'os', 'worker_threads'].flatMap((name) => [name, `node:${name}`]);
/** What changes between two calls with the same input. */
const HIDDEN_INPUT = /\bDate\.now\(|\bnew Date\(\)|\bMath\.random\(|\bcrypto\.random|\brandomUUID\(|\bfetch\(|\bprocess\.(?:env|cwd|argv)\b/;

/** Modules that work something out from what they are given: they never read, write, ask the time or take a chance. */
export const pure = ({ files, disallow = [] }: { files: FilePattern[]; disallow?: FilePattern[] }): Check[] => [
  imports({ files, disallow: [...OUTSIDE, ...disallow] }),
  lines({ pattern: HIDDEN_INPUT, files }),
];
