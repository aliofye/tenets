import { afterEach, describe, expect, it, vi } from 'bun:test';
import { inBackground } from './background';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('inBackground', () => {
  it('logs what failed and why, and lets the server carry on', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    inBackground('The clean-up of old worktrees', Promise.reject(new Error('disk is full')));
    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalledExactlyOnceWith('The clean-up of old worktrees failed:', 'disk is full');
    });
  });

  it('says nothing about work that went well', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    inBackground('The clean-up of old worktrees', Promise.resolve());
    await Promise.resolve();
    expect(warn).not.toHaveBeenCalled();
  });
});
