import { runTool } from '../../engine/runTool';

/** The first version with a linter. */
const NEEDS = '1.5.0';

/** Runs one of Bun's own tools, never the script of that name a project may have. */
export const runBun = async (args: string[], root: string, stop?: AbortSignal): Promise<{ ok: boolean; said: string }> =>
  Bun.semver.satisfies(Bun.version, `>=${NEEDS}`)
    ? runTool(['bun', ...args], root, stop)
    : { ok: false, said: `Tenets needs Bun ${NEEDS} or newer, and this is ${Bun.version}: run \`bun upgrade\`` };
