import { command, lines, lint, requires, serverFiles } from '../../checks';
import type { Check, Pack, Tenet } from '../../engine/types';
import { cwe, owasp } from '../sources';
import { typescript } from '../typescript/pack';
import { builtSql } from './injection';
import { KEY, secretFiles } from './leaks';
import { unsafeHtml } from './unsafeHtml';
import { quickHashes, uploadNames } from './uploads';

const LOCKFILES = ['bun.lock', 'bun.lockb', 'package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock'];

const lockfile: Check = {
  finds: ({ files, read }) =>
    /"(?:dev)?dependencies"\s*:/i.test(read('package.json') ?? '') && !LOCKFILES.some((name) => files.includes(name))
      ? [{ file: 'package.json', line: 1, says: 'there is no lockfile beside it' }]
      : [],
};

/** What comes in, and what is done with it. */
const inputTenets: Tenet[] = [
  {
    id: 'security/no-injection',
    says: 'SQL is never put together from values: they are parameters',
    why: 'A value that is part of the text can end the query and start another',
    how: "Pass values beside the query (`?` or `$1`), or with a tag that does it, such as Drizzle's `sql`. Pick a column or an order from a list in the code",
    source: [owasp('Query Parameterization', 'Query_Parameterization'), cwe(89, 'SQL Injection')],
    check: lines({ pattern: builtSql }),
    example: {
      'server/users.ts': [
        'export const found = (id: string) => db.query(`SELECT * FROM users WHERE id = ${id}`); // ✗',
        "export const gone = (id: string) => db.execute('DELETE FROM users WHERE id = ' + id); // ✗",
        'export const sorted = (column: string) => sql.raw(`${column} DESC`); // ✗',
        "export const fine = (id: string) => db.query('SELECT * FROM users WHERE id = ?', [id]);",
        'export const tagged = (id: string) => db.execute(sql`SELECT * FROM users WHERE id = ${id}`);',
      ].join('\n'),
    },
  },
  {
    id: 'security/no-unsafe-html',
    says: 'A page shows text, and never sets HTML from a string',
    why: 'HTML from a person can hold a script, which then runs as whoever looks at the page',
    how: 'Let the framework escape it. HTML that must be shown is cleaned where it is set: `{ __html: DOMPurify.sanitize(html) }`',
    source: [
      owasp('Cross Site Scripting Prevention', 'Cross_Site_Scripting_Prevention'),
      { name: 'React, dangerouslySetInnerHTML', url: 'https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html' },
    ],
    check: lines({ pattern: unsafeHtml }),
    example: {
      'web/Comment.tsx':
        'export const Comment = ({ text }: { text: string }) => <p>{text}</p>;\nexport const Raw = ({ html }: { html: string }) => <p dangerouslySetInnerHTML={{ __html: html }} />; // ✗\nexport const Clean = ({ html }: { html: string }) => <p dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />;\n',
      'web/show.ts': 'export const show = (box: HTMLElement, text: string) => {\n  box.innerHTML = text; // ✗\n  box.textContent = text;\n};\n',
    },
  },
  {
    id: 'security/no-eval',
    says: 'Text never runs as code',
    why: 'It runs with all the rights of the app, so whoever can change the text can do all the app can',
    how: 'Parse data with `JSON.parse` and a schema, and pick what to do from a list of functions',
    source: [
      {
        name: 'MDN, Never use direct eval()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/eval#never_use_direct_eval!',
      },
      cwe(95, 'Eval Injection'),
    ],
    check: lint({ 'no-eval': 'error', 'no-new-func': 'error', 'typescript/no-implied-eval': 'error', 'no-script-url': 'error' }, { ignoreTests: true }),
    example: {
      'web/run.ts': [
        'export const run = (code: string): unknown => eval(code); // ✗',
        "export const made = new Function('return 1'); // ✗",
        "setTimeout('run()', 100); // ✗",
        "export const link = 'javascript:run()'; // ✗",
        "export const data: unknown = JSON.parse('{}');",
      ].join('\n'),
    },
  },
  {
    id: 'security/server-side-request-forgery',
    says: 'The server fetches an address a person gives only when it is on a list',
    why: 'It stands inside the network, so it can be sent to what the person could never reach',
    how: 'Compare the parsed host with a list of those allowed. When any address must do, refuse private ones after looking the name up, and follow no redirect',
    sign: 'a URL from a request reaches `fetch` as it came',
    source: owasp('Server-Side Request Forgery Prevention', 'Server_Side_Request_Forgery_Prevention'),
    check: lines({ pattern: /(?<![.\w])fetch\(\s*(?:new URL\(\s*)?(?:await\s+)?(?:\w+\.)?req(?:uest)?\.(?:query|param|body|params|json|header)\b/ }),
    review: { files: serverFiles, changes: /fetch\(|new URL\(|redirect/ },
    example: {
      'src/preview.ts': "export const preview = (c: Context) => fetch(c.req.query('url')); // ✗\nexport const rates = () => fetch(RATES);\n",
    },
  },
  {
    id: 'security/file-upload',
    says: 'An uploaded file has a size limit, a type from a list, and a name the app gives it',
    why: 'Its name and its type are whatever the sender wrote',
    how: 'Keep it outside what the server hands out, and serve it from another address or as a download',
    source: owasp('File Upload', 'File_Upload'),
    check: [
      requires({
        when: { pattern: /\binstanceof (?:File|Blob)\b|\bas (?:File|Blob)\b|\bz\.(?:file|instanceof\(File)\b/, files: serverFiles },
        needs: { pattern: /\bbodyLimit\b|\bmaxRequestBodySize\b|\.size\s*[<>]|\bfileSize\b|\bfile\(\)[^;]*\.max\(/ },
        says: 'takes a file of any size',
      }),
      lines({ pattern: uploadNames, files: serverFiles }),
    ],
    review: { files: serverFiles, changes: /formData|parseBody|upload|\bfile\b/i },
    example: {
      'src/upload.server.ts':
        "export const isFile = async (request: Request) => (await request.formData()).get('file') instanceof File; // ✗\nexport const path = join('uploads', file.name); // ✗\nexport const own = join('uploads', randomUUID());\n",
    },
  },
];

/** Who may do what. */
const accessTenets: Tenet[] = [
  {
    id: 'security/deny-by-default',
    says: 'The server checks who may do it on every request, and says no unless something says yes',
    why: 'A hidden button stops nobody, and a route nobody thought of is otherwise open',
    how: 'Check in one place every request goes through, then check that this record is one this person may touch',
    sign: "changing an id in the address shows someone else's data",
    source: [
      owasp('Authorization', 'Authorization'),
      { name: 'OWASP Top 10:2025, A01 Broken Access Control', url: 'https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/' },
    ],
    review: { files: serverFiles, changes: /\.(?:get|post|put|patch|delete|route|use)\(|\bauth|session|\buser/i },
  },
  {
    id: 'security/password-storage',
    says: 'A password is kept only as a slow, salted hash: Argon2id, or scrypt where there is none',
    why: 'When the data leaks, a quick hash such as SHA-256 is guessed by the billion',
    how: '`Bun.password.hash` does it by default. Better still, leave passwords to an identity provider',
    source: owasp('Password Storage', 'Password_Storage'),
    // Not every password that is hashed is kept: a list of leaked ones is asked by a quick hash.
    severity: 'warn',
    check: lines({ pattern: quickHashes }),
    review: { changes: /passw/i },
    example: {
      'server/users.ts':
        "export const quick = (password: string) => createHash('sha256').update(password).digest('hex'); // ✗\nexport const slow = (password: string) => Bun.password.hash(password);\n",
    },
  },
  {
    id: 'security/session-cookies',
    says: 'A session is in a cookie that is `HttpOnly`, `Secure` and `SameSite`',
    why: 'A script on the page, another site or an open network could take it or use it otherwise',
    how: 'Set it on the server, give it a new value when someone signs in, and end it there when they sign out. Nothing on the page sets it. `SameSite` alone does not stop a request another site forges: look at where one that changes something comes from too (Hono has `csrf`)',
    source: [owasp('Session Management', 'Session_Management'), owasp('Cross-Site Request Forgery Prevention', 'Cross-Site_Request_Forgery_Prevention')],
    check: lines({ pattern: /\bdocument\.cookie\s*=\s*[`'"][^=]*(?:session|token|auth|jwt|\bsid\b)/i }),
    example: { 'web/session.ts': "document.cookie = 'session=1'; // ✗\ndocument.cookie = 'theme=dark';\ndocument.cookie = 'sidebar=open';\n" },
  },
  {
    id: 'security/security-headers',
    says: 'Every page is sent with a Content Security Policy, and the headers that go with it',
    why: 'When a script does get in, the browser refuses to run it',
    how: "Set them in one place: Hono has `secureHeaders`. Start from `default-src 'self'`, and add what the page needs",
    source: owasp('HTTP Security Response Headers', 'HTTP_Headers'),
    check: requires({
      when: { pattern: /content-type['"`]?\s*[:,]\s*['"`]text\/html|\bfrom ['"][^'"]+\.html['"]/i },
      needs: { pattern: /Content-Security-Policy|\bcontentSecurityPolicy\b|\bhelmet\(/i },
      says: 'sends a page, and no Content Security Policy with it',
    }),
    review: { files: ['**/*.ts', '**/*.tsx', '**/*.html'], changes: /secureHeaders|Policy|headers|text\/html/i },
    example: { 'src/main.ts': "import page from '../web/index.html'; // ✗\n" },
  },
];

/** What the app is made of. */
const supplyTenets: Tenet[] = [
  {
    id: 'security/no-hardcoded-secrets',
    says: 'No key, password or token is in the code, and git ignores the files that hold them',
    why: 'Whoever can read the repo has it, and it stays in the history after it is deleted',
    how: 'Read it from the environment. One that was committed is already out: make a new one and turn the old one off. `.env.example` lists the names, without their values',
    source: [owasp('Secrets Management', 'Secrets_Management'), cwe(798, 'Use of Hard-coded Credentials')],
    check: [lines({ pattern: KEY, inTexts: true }), secretFiles()],
    example: {
      'server/storage.ts': "export const key = 'AKIAIOSFODNN7EXAMPLE'; // ✗\nexport const other = process.env.STORAGE_KEY;\n",
      '.env.example': 'STORAGE_KEY=\n',
      '.env.local': 'STORAGE_KEY=1 ✗\n',
      '.env': 'VITE_APP_TITLE=Orders\nPORT=3000\n',
    },
  },
  {
    id: 'security/lockfile',
    says: 'The lockfile is committed',
    why: 'Everyone then gets the very packages that were tested, and a new version comes in only when someone asks for it',
    how: 'Commit `bun.lock`, and install with `--frozen-lockfile` where nobody is looking',
    source: { name: 'Bun, Lockfile', url: 'https://bun.com/docs/pm/lockfile' },
    check: lockfile,
    example: { 'package.json': '{ "dependencies": { "hono": "4.0.0" } } // ✗ and no bun.lock\n' },
  },
  {
    id: 'security/no-vulnerable-dependencies',
    says: 'No package has a known serious vulnerability',
    why: 'Whoever looks for a way in reads the same list',
    how: '`bun audit fix` takes the lowest version without it. When there is none yet, say so under `rules`, or do without the package',
    source: [
      owasp('Vulnerable Dependency Management', 'Vulnerable_Dependency_Management'),
      { name: 'OWASP Top 10:2025, A03 Software Supply Chain Failures', url: 'https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/' },
    ],
    // One found today says nothing of today's change, so it is shown and stops nobody.
    severity: 'warn',
    check: command(['bun', 'audit', '--audit-level=high'], { slow: true }),
  },
];

export const security = (): Pack => ({
  name: 'security',
  about: 'What OWASP asks of a web app: secrets, input, access, and the packages it is made of',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets: [...inputTenets, ...accessTenets, ...supplyTenets],
});
