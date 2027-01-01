import { lines } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { sessionBreaks } from './sessionLoops';
import { thinDescriptions, unlimited } from './tools';

const SDK = '@anthropic-ai/claude-agent-sdk';

const tenets: Tenet[] = [
  {
    id: 'claude-agent/handle-result-subtypes',
    says: 'Every session handles how it ended, by the `subtype` of its result',
    why: 'Leaving the loop with `break` hides whether it finished, ran out of turns or failed',
    how: 'Return what a `success` gave, and throw for the rest, such as `error_max_turns`, with the reason',
    source: { name: 'Claude Agent SDK, Agent loop', url: 'https://code.claude.com/docs/en/agent-sdk/agent-loop' },
    check: lines({ pattern: sessionBreaks }),
    example: {
      '{server}/chat/sessions/ask.ts': `export const ask = async () => {
  for await (const message of query({})) {
    if (message.type !== 'result') continue;
    if (message.subtype !== 'success') break; // ✗
    return message;
  }
  for (const item of items) if (item) break;
};
`,
    },
  },
  {
    id: 'claude-agent/tool-descriptions',
    says: 'A tool is described as you would to a new hire',
    why: 'An agent sees nothing else of it',
    how: 'Say what the tool does, when to use it, what its words mean and what comes back',
    source: { name: 'Anthropic, Writing tools for agents', url: 'https://www.anthropic.com/engineering/writing-tools-for-agents' },
    // A few words can be enough for a simple one.
    severity: 'warn',
    check: lines({ pattern: thinDescriptions }),
    review: { changes: /\btool\(|description/ },
    example: {
      '{server}/agents/tools.ts': [
        "export const thin = tool('search', 'Searches', {}, search); // ✗",
        "export const told = tool('search', 'Finds orders by the name of the customer, newest first, 20 at most', {}, search);",
      ].join('\n'),
    },
  },
  {
    id: 'claude-agent/enforce-with-permissions',
    says: 'What an agent must never do is denied by permissions, not only by its prompt',
    why: 'An agent can miss an instruction',
    how: 'Use a deny rule, a hook or `canUseTool`',
    source: { name: 'Claude Agent SDK, Permissions', url: 'https://code.claude.com/docs/en/agent-sdk/permissions' },
    check: lines({ pattern: unlimited }),
    review: { changes: /permission|allowedTools|canUseTool|hooks|query\(|never|must not/i },
    example: {
      '{server}/agents/anything.ts': "export const options = { permissionMode: 'bypassPermissions' }; // ✗\n",
      '{server}/agents/limited.ts': "export const options = { permissionMode: 'bypassPermissions', disallowedTools: ['Bash(git push:*)'] };\n",
    },
  },
];

export const claudeAgent = (): Pack => ({
  name: 'claude-agent',
  about: 'Agents that run on the Claude Agent SDK',
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: [SDK] },
  tenets,
});
