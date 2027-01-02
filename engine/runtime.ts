interface Runtime {
  version: string;
  semver: { satisfies: (version: string, range: string) => boolean; order: (one: string, two: string) => -1 | 0 | 1 };
  which: (program: string) => string | null;
  TOML: { parse: (text: string) => unknown };
  Transpiler: new (options: { loader: 'ts' | 'tsx' }) => { transformSync: (code: string) => string };
}

/** What Tenets uses of Bun, typed here: a project type checks Tenets too, and need not have the types of Bun. */
// eslint-disable-next-line typescript/no-unsafe-type-assertion -- Tenets runs on Bun, and nothing else.
export const runtime = (globalThis as unknown as { Bun: Runtime }).Bun;
