/** What makes TypeScript strict. A project's own tsconfig.json holds these: its build reads that file, and must not need Tenets. */
const STRICT = ['strict', 'noImplicitOverride', 'noFallthroughCasesInSwitch', 'noImplicitReturns', 'noUncheckedIndexedAccess'];

const settingOf = (name: string): RegExp => new RegExp(`"${name}"\\s*:\\s*(true|false)`);

/** The strict settings a tsconfig.json lacks or turns off. */
export const notStrict = (text: string): string[] => STRICT.filter((name) => settingOf(name).exec(text)?.[1] !== 'true');

/** A tsconfig.json's text made strict by settings of its own, the rest and its comments left as they were. */
export const madeStrict = (text: string): string => {
  const strict = STRICT.reduce((made, name) => made.replace(settingOf(name), `"${name}": true`), text);
  const lines = notStrict(strict).map((name) => `    "${name}": true`);
  if (lines.length === 0) return strict;
  const list = lines.join(',\n');
  // Settings follow the ones put in front of them, unless there are none.
  if (/"compilerOptions"\s*:\s*\{\s*\}/.test(strict))
    return strict.replace(/("compilerOptions"\s*:\s*\{)\s*\}/, (_, start: string) => `${start}\n${list}\n  }`);
  if (strict.includes('"compilerOptions"')) return strict.replace(/"compilerOptions"\s*:\s*\{/, (start) => `${start}\n${list},`);
  const isEmpty = /^\s*\{\s*\}\s*$/.test(strict);
  return strict.replace(/\{\s*/, () => `{\n  "compilerOptions": {\n${list}\n  }${isEmpty ? '\n' : ',\n  '}`);
};
