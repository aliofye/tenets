import { expect, it } from 'bun:test';
import { unlimited } from './tools';

it.each([
  ["query({ options: { permissionMode: 'bypassPermissions' } });", 1],
  // What the mode approves never reaches `canUseTool`.
  ["query({ options: { permissionMode: 'bypassPermissions', canUseTool: ask } });", 1],
  ["await session.setPermissionMode('bypassPermissions');", 1],
  ["query({ options: { permissionMode: 'bypassPermissions', disallowedTools: ['Bash'] } });", 0],
  ["query({ options: { permissionMode: 'bypassPermissions', hooks: { PreToolUse: [guard] } } });", 0],
  ["query({ options: { permissionMode: 'default', canUseTool: ask } });", 0],
])('%s lets an agent do anything: %p', (source, times) => {
  expect(unlimited(source)).toHaveLength(times);
});
