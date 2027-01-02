/**
 * What a version changed in the settings of a project that uses Tenets, which an update then does there. Only names Tenets
 * gave: what a project calls its own files and folders is no business of an update.
 */
export interface Migration {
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
  /** What comments began with that Tenets read, and no longer does. Each line with one is taken out of the code. */
  comments?: string[];
  /** Whether a CLAUDE.md of the project's own now gets a part that has Claude Code read AGENTS.md. */
  tellsClaude?: boolean;
}

/** From the oldest to the newest. */
export const MIGRATIONS: Migration[] = [
  {
    version: '0.16.0',
    tenets: ['library/changelog'],
    renamed: { 'typescript/ban-ts-comment': 'typescript/no-suppression-comments' },
    comments: ['// Dropped:'],
    tellsClaude: true,
  },
];
