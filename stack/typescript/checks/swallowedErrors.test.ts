import { describe, expect, it } from 'vitest';
import { silentCatches } from './swallowedErrors';

describe('the swallowed-error count', () => {
  it('counts empty catch blocks and every placeholder .catch', () => {
    const source = [
      'try { a(); } catch {}',
      'try { a(); } catch (error) {',
      '  /* why not */',
      '}',
      'a().catch(() => {});',
      'a().catch(() => undefined);',
      'a().catch(() => null);',
      'a().catch(() => []);',
      'a().catch(() => ({}));',
      "a().catch(() => '');",
      'a().catch(() => false);',
      'a().catch((_error) => {',
      '  // nothing',
      '});',
      'a()',
      '  .catch(() =>',
      '    null);',
    ].join('\n');
    expect(silentCatches(source)).toBe(11);
  });

  it('lets a drop pass with its reason directly above, or inside an empty block', () => {
    const source = [
      '// Dropped: a folder that is gone has no files to keep.',
      'a().catch(() => []);',
      'try {',
      '  a();',
      '} catch {',
      '  // Dropped: nothing was running to interrupt.',
      '}',
      'const read = b',
      '  // Dropped: the copy kept when it closed is read instead.',
      '  .catch(() => null);',
    ].join('\n');
    expect(silentCatches(source)).toBe(0);
  });

  it('wants the marker, directly above, with a reason after it', () => {
    expect(silentCatches('// The mutation tells the person.\na().catch(() => {});')).toBe(1);
    expect(silentCatches('// Dropped: the mutation tells the person.\n\na().catch(() => {});')).toBe(1);
    expect(silentCatches('// Dropped: ok\na().catch(() => {});')).toBe(1);
  });

  it('counts a catch that only returns a stand-in, and an error listener that does nothing', () => {
    expect(silentCatches('try { a(); } catch {\n  return undefined;\n}')).toBe(1);
    expect(silentCatches("try { a(); } catch (error) { return 'none'; }")).toBe(1);
    expect(silentCatches('try { a(); } catch { return fallback; }')).toBe(1);
    expect(silentCatches("a().catch(() => '0');\na().catch(() => repo.path);")).toBe(2);
    expect(silentCatches("sock.on('error', () => {});")).toBe(1);
    expect(silentCatches('try { a(); } catch {\n  // Dropped: the path is gone, so it stays as given.\n  return path;\n}')).toBe(0);
    expect(silentCatches("try { a(); } catch (error) { return failed(error); }\nsock.on('error', (error) => log(error));")).toBe(0);
  });

  it('leaves a catch that does something alone', () => {
    expect(silentCatches('a().catch((error) => toast.error(error.message));\ntry { a(); } catch (error) { log(error); }')).toBe(0);
  });
});
