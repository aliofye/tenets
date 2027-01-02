import { lines, lint } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { thinDescriptions, unlimited } from './tools';

const SDK = '@anthropic-ai/claude-agent-sdk';

const tenets: Tenet[] = [
  {
    id: 'claude-agent/handle-result-subtypes',
    says: 'Every session handles how it ended, by the `subtype` of its result',
    why: 'Leaving the loop with `break` hides whether it finished, ran out of turns or failed',
    how: 'Read the messages to the end, then look at the result. Return what a `success` gave, unless its `is_error` is true, as it is when the last request failed. Throw for the rest, such as `error_max_turns`, with the reason',
    source: { name: 'Claude Agent SDK, Agent loop', url: 'https://code.claude.com/docs/en/agent-sdk/agent-loop' },
    check: lint({ 'tenets/session-breaks': 'error' }),
    example: {
      'src/chat/sessions/ask.ts': `type Message = { type: string; subtype?: string; is_error?: boolean; result?: string };
declare const query: (asked: object) => AsyncIterable<Message>;

export const hasty = async () => {
  for await (const message of query({})) {
    if (message.type !== 'result') continue;
    if (message.subtype !== 'success') break; // ✗
  }
};
export const ask = async () => {
  const results: Message[] = [];
  for await (const message of query({})) if (message.type === 'result') results.push(message);
  const result = results.at(-1);
  if (result?.subtype !== 'success' || result.is_error) throw new Error(result?.subtype ?? 'No result');
  return result.result;
};
`,
    },
  },
  {
    id: 'claude-agent/tool-descriptions',
    says: 'A tool is described as you would to a new hire',
    why: 'Besides its name and its inputs, that is all an agent knows of it',
    how: 'Say what the tool does, when to use it, what its words mean and what comes back. Describe each input too',
    source: { name: 'Anthropic, Writing tools for agents', url: 'https://www.anthropic.com/engineering/writing-tools-for-agents' },
    // A few words can be enough for a simple one.
    severity: 'warn',
    check: lines({ pattern: thinDescriptions }),
    review: { changes: /\btool\(|description/ },
    example: {
      'src/agents/tools.ts': [
        "export const thin = tool('search', 'Searches', {}, search); // ✗",
        "export const told = tool('search', 'Finds orders by the name of the customer, newest first, 20 at most', {}, search);",
      ].join('\n'),
    },
  },
  {
    id: 'claude-agent/enforce-with-permissions',
    says: 'What an agent must never do is denied by permissions, not only by its prompt',
    why: 'An agent can miss an instruction',
    how: 'Deny it with `disallowedTools` or a `PreToolUse` hook, which hold in every mode. `canUseTool` is only asked about what no rule or mode has approved before. A rule about a command, such as `Bash(git push *)`, misses `git -C . push`: deny `Bash` whole, read the command in a hook, or run it in a sandbox',
    source: [
      { name: 'Claude Agent SDK, Permissions', url: 'https://code.claude.com/docs/en/agent-sdk/permissions' },
      { name: 'Claude Code, Bash rule limits', url: 'https://code.claude.com/docs/en/permissions#bash-rule-limits' },
    ],
    check: lines({ pattern: unlimited }),
    review: { changes: /permission|allowedTools|canUseTool|hooks|query\(|never|must not/i },
    example: {
      'src/agents/anything.ts': "export const options = { permissionMode: 'bypassPermissions' }; // ✗\n",
      'src/agents/limited.ts': "export const options = { permissionMode: 'bypassPermissions', disallowedTools: ['Bash'] };\n",
      'src/agents/asked.ts': "export const options = { permissionMode: 'bypassPermissions', canUseTool: ask }; // ✗\n",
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
