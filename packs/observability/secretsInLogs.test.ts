import { expect, it } from 'bun:test';
import { secretsInLogs } from './secretsInLogs';

it.each([
  'log.info("signing in", { password })',
  'log.info("signing in", {\n  id,\n  password,\n})',
  'log.info("signing in", { password: form.password })',
  'logger.debug({ headers: { authorization } })',
  'console.log(user.accessToken)',
  'console.log(token)',
  'console.log(facebookPageToken)',
  'console.log(asyncToken)',
  'log.info(`signed in with ${token}`)',
  "log.info('sent', { email })",
])('%s logs a secret', (source) => {
  expect(secretsInLogs(source)).toEqual([1]);
});

it.each([
  'log.warn("the password was wrong", { userId })',
  'log.info(`the password was wrong for ${id}`)',
  'log.info("kept", { cookie: true })',
  "log.info('sent', { password: '[redacted]' })",
  'log.info("sent", { password: !!password })',
  'log.info("read", { cookies: cookies.length })',
  'log.info("read", { hasPassword })',
  'log.info("read", { nextPageToken, page_token })',
  'log.info("read", { continuationToken })',
  'log.info("used", { inputTokens, outputTokens })',
  '// console.log(token)',
  'const password = form.get("password")',
])('%s does not', (source) => {
  expect(secretsInLogs(source)).toEqual([]);
});
