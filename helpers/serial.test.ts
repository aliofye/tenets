import { describe, expect, it, vi } from 'bun:test';
import { coalescing, serialQueue } from './serial';

const gate = () => {
  const resolvers: (() => void)[] = [];
  const opened = new Promise<void>((resolve) => {
    resolvers.push(resolve);
  });
  return { opened, open: () => resolvers[0]?.() };
};

describe('serialQueue', () => {
  it('runs work for one key one at a time, in order, and work for other keys alongside', async () => {
    const serial = serialQueue();
    const order: string[] = [];
    const first = gate();
    const firstOfA = serial('a', async () => {
      order.push('a1 start');
      await first.opened;
      order.push('a1 end');
      return 1;
    });
    const secondOfA = serial('a', async () => {
      order.push('a2');
      return 2;
    });
    const onlyOfB = serial('b', async () => {
      order.push('b');
      return 3;
    });
    await onlyOfB;
    expect(order).toEqual(['a1 start', 'b']);
    first.open();
    expect(await Promise.all([firstOfA, secondOfA])).toEqual([1, 2]);
    expect(order).toEqual(['a1 start', 'b', 'a1 end', 'a2']);
  });

  it('goes on after work that fails, and the failure reaches its own caller', async () => {
    const serial = serialQueue();
    const failed = serial('a', async () => {
      throw new Error('broke');
    });
    const next = serial('a', async () => 'ran');
    await expect(failed).rejects.toThrow('broke');
    expect(await next).toBe('ran');
  });
});

describe('coalescing', () => {
  it('runs once more after the run in progress for every call made meanwhile, not once per call', async () => {
    const coalesce = coalescing();
    const first = gate();
    const work = vi.fn(async () => {
      if (work.mock.calls.length === 1) await first.opened;
    });
    const firstCall = coalesce('run', work);
    const secondCall = coalesce('run', work);
    const thirdCall = coalesce('run', work);
    expect(secondCall).toBe(thirdCall);
    first.open();
    await Promise.all([firstCall, secondCall, thirdCall]);
    expect(work).toHaveBeenCalledTimes(2);
  });

  it('a call made after a run ends starts a run of its own', async () => {
    const coalesce = coalescing();
    const firstRun = vi.fn(async () => {});
    const secondRun = vi.fn(async () => {});
    await coalesce('run', firstRun);
    await coalesce('run', secondRun);
    expect(firstRun).toHaveBeenCalledTimes(1);
    expect(secondRun).toHaveBeenCalledTimes(1);
  });
});
