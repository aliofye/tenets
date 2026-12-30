import { describe, expect, it } from 'bun:test';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEnv, terminalEnv } from './terminalEnv';

/** A stand-in for the person's shell that does what `script` says. */
const shellThat = (script: string): string => {
  const file = join(mkdtempSync(join(tmpdir(), 'tenets-')), 'shell');
  writeFileSync(file, `#!/bin/sh\n${script}\n`);
  chmodSync(file, 0o755);
  return file;
};

describe('parseEnv', () => {
  it('reads each variable, whatever its value holds, past what the profile printed', () => {
    expect(parseEnv('Welcome!\n__TERMINAL_ENV__PATH=/a:/b\0NOTE=two\nlines=yes\0EMPTY=\0')).toEqual({ PATH: '/a:/b', NOTE: 'two\nlines=yes', EMPTY: '' });
    expect(parseEnv('Welcome!')).toBeNull();
  });
});

describe('terminalEnv', () => {
  it("has what the shell's profile exports", async () => {
    const shell = shellThat('export APP_PORT=5000\neval "$2"');
    expect(await terminalEnv(shell)).toMatchObject({ APP_PORT: '5000' });
  });

  it('gives up on a shell that ignores being asked to stop', async () => {
    expect(await terminalEnv(shellThat("trap '' TERM\nsleep 5"), 200)).toBeNull();
  });
});
