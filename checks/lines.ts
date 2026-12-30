import { fileIn } from '../engine/paths';
import { withoutComments } from '../engine/source';
import type { Check, FilePattern } from '../engine/types';

export type LineRule = {
  /** What to look for in each line, or what answers with the lines (from 1) that break it. */
  pattern: RegExp | ((source: string, file: string) => number[]);
  /** Where to look: everywhere when not said. */
  files?: FilePattern[];
  /** Where not to. */
  ignores?: FilePattern[];
  /** Look in every file with text, such as documents and settings, comments too, instead of only in code. */
  inTexts?: boolean;
};

const isText = (file: string): boolean => /\.(?:[cm]?[jt]sx?|css|html|mdx?|jsonc?|ya?ml|txt)$/.test(file);

const linesWith = (find: RegExp, text: string): number[] => {
  const all = new RegExp(find, `g${find.flags.replace('g', '')}`);
  return text.split('\n').flatMap((line, index) => [...line.matchAll(all)].map(() => index + 1));
};

/** No line says something. */
export const lines = ({ pattern, files = ['.'], ignores = [], inTexts = false }: LineRule): Check => ({
  finds: (repo) => {
    const [isMatch, isIgnored] = [fileIn(repo.where(files)), fileIn(repo.where(ignores))];
    // A project's own config names what it looks for.
    const texts = () => repo.files.filter((file) => isText(file) && !repo.isIgnored(file) && !/^tenets\.(?:config|baseline)\./.test(file));
    return (inTexts ? texts() : repo.modules)
      .filter((file) => isMatch(file) && !isIgnored(file))
      .flatMap((file) => {
        const source = repo.read(file) ?? '';
        const found = pattern instanceof RegExp ? linesWith(pattern, inTexts ? source : withoutComments(source)) : pattern(source, file);
        const all = source.split('\n');
        return found.map((line) => ({ file, line, says: all[line - 1]?.trim() ?? '' }));
      });
  },
});
