import { expect, it } from 'bun:test';
import { quickHashes, uploadNames } from './uploads';

it('finds a quick hash of a password, and of nothing else', () => {
  expect(quickHashes("createHash('sha256').update(password)")).toEqual([1]);
  for (const line of [
    "createHash('sha256').update(passwordResetToken)",
    "pbkdf2(password, salt, 1, 64, 'sha512')",
    'md5Icon; passwordField',
    "createHash('sha1').update(password) // for the list of leaked ones",
  ]) {
    expect(quickHashes(line)).toEqual([]);
  }
});

it('minds the name of a file only where files come in', () => {
  expect(uploadNames('await request.formData();\njoin(folder, file.name);')).toEqual([2]);
  expect(uploadNames('for (const file of readdirSync(folder)) join(folder, file.name);')).toEqual([]);
});
