import { imports, lines, maxTextLength } from '../../checks';
import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';
import { sessionBreaks } from './sessionLoops';

const SDK = '@anthropic-ai/claude-agent-sdk';

const tenets: Tenet[] = [
  {
    id: 'claude-agent/a-session-is-a-module',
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
    id: 'claude-agent/sessions-say-how-they-ended',
    says: 'Every session says how it ended',
    why: 'Leaving the loop with `break` hides whether it finished, ran out of turns or failed',
    how: 'Return what it gave, or throw with the reason in its result',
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
    id: 'claude-agent/tools-know-no-agent',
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
    id: 'claude-agent/prompts-are-files',
    says: 'What a session is told lives in Markdown files, not inside the code',
    why: 'It then reads as text, and changes without touching code',
    how: 'Move a text of 160 characters or more to {prompts}/, and fill it with `fill` (`bunx tenets copy fill`)',
    check: maxTextLength({ files: ['{server}'], ignores: ['{prompts}'], max: 160 }),
    example: { '{server}/chat/ask.ts': `export const short = 'Be brief.';\nexport const long = '${'Say more. '.repeat(16)}'; // ✗\n` },
  },
  {
    id: 'claude-agent/a-description-is-part-of-the-prompt',
    says: 'A description of a tool is part of the prompt',
    why: 'An agent sees nothing else of it',
    how: 'Say what the tool does, when to use it and what comes back',
  },
  {
    id: 'claude-agent/permissions-decide',
    says: 'Instructions ask; permissions decide',
    why: 'An agent can miss an instruction',
    how: 'What it must never do is refused by the code that runs the tool, not only by its prompt. Options and permissions live in {claude}/',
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
