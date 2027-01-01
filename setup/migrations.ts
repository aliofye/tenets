/**
 * What a version changed in the settings of a project that uses Tenets, which an update then does there. Only names Tenets
 * gave: what a project calls its own files and folders is no business of an update.
 */
type Migration = {
  version: string;
  /** Packs that are gone, by the name they were imported by, with every rule about them. */
  packs?: string[];
  /** Tenets that are gone. */
  tenets?: string[];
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
};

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
];
