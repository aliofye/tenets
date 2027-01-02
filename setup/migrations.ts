/**
 * What a version changed in the settings of a project that uses Tenets, which an update then does there. Only names Tenets
 * gave: what a project calls its own files and folders is no business of an update.
 */
interface Migration {
  version: string;
  /** Packs that are gone, by the name they were imported by, with every rule about them. */
  packs?: string[];
  /** Tenets that are gone. */
  tenets?: string[];
  /** Tenets that are there without a check, so there is nothing to let a file past. */
  unchecked?: string[];
  /** Options of the config that are gone. */
  options?: string[];
  /** Commands that are gone. */
  commands?: string[];
  /** Tenets that are gone under the one name and there under the other. */
  renamed?: Record<string, string>;
  /** Tenets that are both there, where the second now makes the check of the first. */
  moved?: Record<string, string>;
  /** Packs that now hold what every project held to before. */
  added?: string[];
  /** Whether a CLAUDE.md of the project's own now gets a part that has Claude Code read AGENTS.md. */
  tellsClaude?: boolean;
}

/** What an older version had an install run. */
export const OLD_PREPARES = ['tenets link', 'tenets link; git config core.hooksPath .githooks 2>/dev/null || true'];

/** From the oldest to the newest. */
export const MIGRATIONS: Migration[] = [
  { version: '0.10.0', options: ['perf'], commands: ['tenets perf'] },
  {
    version: '0.11.0',
    packs: ['electrobun'],
    tenets: ['claude-agent/session-modules', 'claude-agent/agent-agnostic-tools', 'claude-agent/prompts-in-files'],
    renamed: { 'architecture/shared-code-imports-no-app': 'structure/shared-code-imports-no-app' },
    moved: {
      'architecture/colocation': 'structure/shared-code-is-shared',
      'architecture/functional-core-imperative-shell': 'structure/functional-core',
    },
    added: ['structure'],
  },
  { version: '0.13.0', unchecked: ['performance/performance-budget'] },
  { version: '0.15.0', tenets: ['tanstack-query/custom-hooks'] },
  { version: '0.16.0', renamed: { 'library/changelog': 'git/changelog' }, tellsClaude: true },
];
