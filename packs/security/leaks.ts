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

/** What counts or limits, by its name: `MAX_TOKENS`, `TOKENS_PER_MINUTE`, `TOKEN_TTL`. */
const COUNTS = String.raw`(?:\w+_)?(?:MAX|MIN)_(?:\w+_)?TOKENS(?:_\w+)?|(?:\w+_)?TOKENS_PER_\w+`;
const LIMITS = String.raw`\w+_(?:TTL|LENGTH|LIMIT|COUNT|SIZE|ROUNDS|DAYS|HOURS|MINUTES|SECONDS|MS|AGE|EXPIRY|EXPIRATION|EXPIRES(?:_IN)?|LIFETIME|TIMEOUT)`;
/** A number no longer than one a person would write, or a time such as `15m` and `1h30m`. */
const AMOUNT = String.raw`(?:\d[\d_]{0,9}|(?:\d{1,6}\s?(?:ms|min|[smhdwy]|(?:second|minute|hour|day|week)s?))+)`;
const LIMIT = new RegExp(String.raw`^\s*(?:export\s+)?(?:${COUNTS}|${LIMITS})\s*=\s*["']?${AMOUNT}["']?\s*(?:#.*)?$`, 'i');

const isSecret = (line: string): boolean => SECRET_SETTING.test(line) && !LIMIT.test(line);

const lineWith = (isWrong: (line: string) => boolean, text: string): number => text.split('\n').findIndex(isWrong) + 1;

/** The files that hold secrets by what they are: settings, and keys of their own. */
export const secretFiles = (): Check => ({
  finds: ({ files, read }) =>
    files
      .filter((file) => isEnvFile(file) || /\.(?:pem|key|p8)$|(?:^|\/)id_(?:rsa|ed25519|ecdsa)$/.test(file))
      .flatMap((file) => {
        const text = read(file) ?? '';
        const line = lineWith((one) => KEY.test(one), text) || (isEnvFile(file) && !isShown(file) ? lineWith(isSecret, text) : 0);
        // The line itself is the secret, so it isn't shown.
        return line > 0 ? [{ file, line, says: 'holds a secret, and git does not ignore the file' }] : [];
      }),
});
