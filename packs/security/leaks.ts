import type { Check } from '../../engine/types';

/** Keys that say themselves what they are, by how their maker writes them. */
const KEYS = [
  String.raw`-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----`,
  String.raw`\bAKIA[0-9A-Z]{16}\b`,
  String.raw`\bgh[pousr]_[A-Za-z0-9]{36}`,
  String.raw`\bgithub_pat_[A-Za-z0-9_]{60,}`,
  String.raw`\b[sr]k_live_[A-Za-z0-9]{16,}`,
  String.raw`\bsk-ant-[A-Za-z0-9_-]{20,}`,
  String.raw`\bxox[abprs]-[A-Za-z0-9-]{20,}`,
  String.raw`\bAIza[A-Za-z0-9_-]{35}`,
  String.raw`\bnpm_[A-Za-z0-9]{36}`,
];
export const KEY = new RegExp(KEYS.join('|'));

/** A file of settings. One that only shows which there are says so in its name. */
const isEnvFile = (file: string): boolean => /(?:^|\/)\.env(?:\.[\w-]+)*$/.test(file);
const isShown = (file: string): boolean => /\.(?:example|sample|template|dist|schema|test|defaults|vault)\b/.test(file);

/** A setting that has a value, by a name that says it is secret. A build puts those that start with `VITE_` and the like on the page, for all to read. */
const SECRET_SETTING =
  /^\s*(?:export\s+)?(?!(?:VITE|NEXT_PUBLIC|PUBLIC|EXPO_PUBLIC|REACT_APP)_)\w*(?:SECRET|TOKEN|PASSWORD|PASS|PRIVATE|CREDENTIALS?|DSN|_KEY|_PAT)\w*\s*=\s*["']?[^\s"'#$]/i;

const lineWith = (pattern: RegExp, text: string): number => text.split('\n').findIndex((line) => pattern.test(line)) + 1;

/** The files that hold secrets by what they are: settings, and keys of their own. */
export const secretFiles = (): Check => ({
  finds: ({ files, read }) =>
    files
      .filter((file) => isEnvFile(file) || /\.(?:pem|key|p8)$|(?:^|\/)id_(?:rsa|ed25519|ecdsa)$/.test(file))
      .flatMap((file) => {
        const text = read(file) ?? '';
        const line = lineWith(KEY, text) || (isEnvFile(file) && !isShown(file) ? lineWith(SECRET_SETTING, text) : 0);
        // The line itself is the secret, so it isn't shown.
        return line > 0 ? [{ file, line, says: 'holds a secret, and git does not ignore the file' }] : [];
      }),
});
