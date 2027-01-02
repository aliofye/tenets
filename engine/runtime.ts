interface Runtime {
  version: string;
  semver: { satisfies: (version: string, range: string) => boolean; order: (one: string, two: string) => -1 | 0 | 1 };
  which: (program: string) => string | null;
  TOML: { parse: (text: string) => unknown };
  Transpiler: new (options: { loader: 'ts' | 'tsx' }) => { transformSync: (code: string) => string };
}

declare const Bun: Runtime;

/** What Tenets uses of Bun, typed here: a project type checks Tenets too, and need not have the types of Bun. Asked for when it is used, as the site runs some of this in a browser. */
export const runtime = (): Runtime => Bun;
