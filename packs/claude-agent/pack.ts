import { imports, lines, maxTextLength } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { sessionBreaks } from './sessionLoops';
import { thinDescriptions, unlimited } from './tools';

const SDK = '@anthropic-ai/claude-agent-sdk';

const tenets: Tenet[] = [
  {
    id: 'claude-agent/session-modules',
    opinionated: true,
    says: 'Each session is a module of its own, which takes what it needs and returns plain data',
    why: 'A session is slow, costs money and can say anything',
    how: 'Give it a `queryFn` its tests replace, a limit on turns and an abort signal, in {sessions}/, and check what it answers with a schema before trusting it',
    check: imports({ disallow: [SDK], importNames: ['query'], ignores: ['{sessions}', '{scripts}'] }),
    example: {
      '{server}/chat/sessions/ask.ts': `import { query } from '${SDK}';\n`,
      '{server}/chat/one.ts': `import { query as run } from '${SDK}'; // ✗\n`,
      '{server}/chat/two.ts': `import * as sdk from '${SDK}'; // ✗\n`,
      '{server}/chat/three.ts': `import { type Query, other } from '${SDK}';\n`,
    },
  },
  {
    id: 'claude-agent/handle-result-subtypes',
    says: 'Every session handles how it ended, by the `subtype` of its result',
    why: 'Leaving the loop with `break` hides whether it finished, ran out of turns or failed',
    how: 'Return what a `success` gave, and throw for the rest, such as `error_max_turns`, with the reason',
    source: { name: 'Claude Agent SDK, Agent loop', url: 'https://code.claude.com/docs/en/agent-sdk/agent-loop' },
    check: lines({ pattern: sessionBreaks, files: ['{server}'] }),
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
    id: 'claude-agent/agent-agnostic-tools',
    opinionated: true,
    says: 'A tool is what the app can do, whichever agent asks',
    why: 'One that knows the agent using it works for that one only',
    how: 'Define it in {agentTools}/ as a name, a description, an input schema and a function that returns plain data, and let {claude}/ hand it to the SDK',
    check: [
      imports({ disallow: [SDK], importNames: ['createSdkMcpServer', 'tool'], ignores: ['{claude}'] }),
      imports({ files: ['{agentTools}'], disallow: [SDK, '@modelcontextprotocol', '{integrations}', '{http}', '{sessions}'] }),
    ],
    example: {
      '{agentTools}/search.ts': "import { z } from 'zod';\nimport { ask } from '../chat/sessions/ask'; // ✗\n",
      '{server}/chat/two.ts': `import { tool } from '${SDK}'; // ✗\n`,
      '{integrations}/claude/tools.ts': `import { tool } from '${SDK}';\n`,
    },
  },
  {
    id: 'claude-agent/prompts-in-files',
    opinionated: true,
    says: 'What a session is told lives in Markdown files, not inside the code',
    why: 'It then reads as text, and changes without touching code',
    how: 'Move a text of 160 characters or more to {prompts}/, and fill it with `fill` (`bunx tenets copy fill`)',
    check: maxTextLength({ files: ['{server}'], ignores: ['{prompts}'], max: 160 }),
    example: { '{server}/chat/ask.ts': `export const short = 'Be brief.';\nexport const long = '${'Say more. '.repeat(16)}'; // ✗\n` },
  },
  {
    id: 'claude-agent/tool-descriptions',
    says: 'A tool is described as you would to a new hire',
    why: 'An agent sees nothing else of it',
    how: 'Say what the tool does, when to use it, what its words mean and what comes back',
    source: { name: 'Anthropic, Writing tools for agents', url: 'https://www.anthropic.com/engineering/writing-tools-for-agents' },
    // A few words can be enough for a simple one.
    severity: 'warn',
    check: lines({ pattern: thinDescriptions, files: ['{agentTools}', '{claude}'] }),
    review: { files: ['{agentTools}', '{claude}'] },
    example: {
      '{integrations}/claude/tools.ts': [
        "export const thin = tool('search', 'Searches', {}, search); // ✗",
        "export const told = tool('search', 'Finds orders by the name of the customer, newest first, 20 at most', {}, search);",
      ].join('\n'),
    },
  },
  {
    id: 'claude-agent/enforce-with-permissions',
    says: 'What an agent must never do is denied by permissions, not only by its prompt',
    why: 'An agent can miss an instruction',
    how: 'Use a deny rule, a hook or `canUseTool`. Options and permissions live in {claude}/',
    source: { name: 'Claude Agent SDK, Permissions', url: 'https://code.claude.com/docs/en/agent-sdk/permissions' },
    check: lines({ pattern: unlimited, files: ['{server}'] }),
    review: { files: ['{claude}', '{sessions}', '{prompts}', '{agentTools}'], changes: /permission|allow|deny|never|must not|do not|don't/i },
    example: {
      '{claude}/anything.ts': "export const options = { permissionMode: 'bypassPermissions' }; // ✗\n",
      '{claude}/limited.ts': "export const options = { permissionMode: 'bypassPermissions', disallowedTools: ['Bash(git push:*)'] };\n",
    },
  },
];

export const claudeAgent = (): Pack => ({
  name: 'claude-agent',
  about: 'Agents that run on the Claude Agent SDK',
  directory: import.meta.dirname,
  needs: [typescript()],
  detects: { packages: [SDK] },
  folders: { prompts: '{server}/prompts', sessions: '{server}/*/sessions', agentTools: '{server}/tools', claude: '{integrations}/claude' },
  tenets,
});
