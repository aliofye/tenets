const linesWhere = (source: string, isWrong: (line: string) => boolean): number[] =>
  source.split('\n').flatMap((line, index) => (isWrong(line) ? [index + 1] : []));

/** A path made with the name a file was sent under, in code that takes files in. */
export const uploadNames = (source: string): number[] =>
  /\bformData\(\)|\bparseBody\(|\bmulter\b/.test(source)
    ? linesWhere(source, (line) => /\b(?:join|resolve|write|writeFile|writeFileSync|createWriteStream)\([^)]*\b(?:file|upload)\.name\b/.test(line))
    : [];

const QUICK = /\b(?:createHash|CryptoHasher|md5|sha1|sha256|sha512)\(/i;
/** A password itself: not a token to reset one, a field that asks for one, or a list of those that leaked. */
const PASSWORD = /\bpassword\b(?!-)/i;
const OTHER = /token|reset|pwned|breach|leak/i;

/** The lines that make a quick hash of a password. */
export const quickHashes = (source: string): number[] => linesWhere(source, (line) => QUICK.test(line) && PASSWORD.test(line) && !OTHER.test(line));
