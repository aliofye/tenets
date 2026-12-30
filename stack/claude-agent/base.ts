import { readRepoFile, repoFiles } from '../../core/repoFiles';
import type { Base } from '../../core/types';
import { isModule } from '../typescript/checks/imports';
import { sessionBreaks } from './sessionLoops';

const SDK = '@anthropic-ai/claude-agent-sdk';

const leftLoops = (): string[] =>
  repoFiles('server')
    .filter(isModule)
    .flatMap((file) =>
      sessionBreaks(readRepoFile(file)).map(
        (line) => `${file}:${line}: a session that is left with \`break\` ends without a word. Return what it gave, or throw with the reason the SDK gives`,
      ),
    );

export const claudeAgent: Base = {
  name: 'claude-agent',
  about: 'Agents that run on the Claude Agent SDK, in server/',
  folder: import.meta.dirname,
  needs: ['typescript'],
  packages: [SDK],
  doors: [
    {
      to: SDK,
      taking: ['query'],
      from: ['server/*/sessions', 'scripts'],
      why: 'a session costs money, runs for minutes and can fail in its own ways, so each is a module of its own in a sessions/ folder that takes what it needs and returns plain data: call that',
    },
    {
      to: SDK,
      taking: ['createSdkMcpServer', 'tool'],
      from: ['server/integrations/claude'],
      why: 'a tool is what the app can do, whichever agent asks: define it in server/tools as plain data and a function, and let server/integrations/claude hand it to the SDK',
    },
  ],
  apart: [
    {
      folder: 'server/tools',
      from: [SDK, '@modelcontextprotocol', 'server/integrations', 'server/http', 'server/*/sessions'],
      why: 'a tool that knows the agent using it works for that one only: take what it needs as an argument, and return plain data',
    },
  ],
  guards: () => [{ name: 'Sessions', keeps: 'A session says how it ended', finds: leftLoops }],
};
