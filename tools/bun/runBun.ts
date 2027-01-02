import { runTool } from '../../engine/runTool';
import { runtime } from '../../engine/runtime';

/** The first version with a linter. */
const NEEDS = '1.5.0';

/** Runs one of Bun's own tools, never the script of that name a project may have. */
export const runBun = async (args: string[], root: string, stop?: AbortSignal): Promise<{ ok: boolean; said: string }> =>
  runtime().semver.satisfies(runtime().version, `>=${NEEDS}`)
    ? runTool(['bun', ...args], root, stop)
    : { ok: false, said: `Tenets needs Bun ${NEEDS} or newer, and this is ${runtime().version}: run \`bun upgrade\`` };
