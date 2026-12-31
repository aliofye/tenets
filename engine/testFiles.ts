import type { FilePattern } from './types';

/** Tests, and what helps them: where Jest, Bun, Node's test runner, Playwright and tsd look for them. */
export const TESTS: FilePattern[] = [
  '**/__tests__/**',
  '**/*.test.*',
  '**/*.spec.*',
  '**/*.test-d.*',
  '**/test/**',
  '**/tests/**',
  '**/test-d/**',
  '**/e2e/**',
  '**/__mocks__/**',
];
