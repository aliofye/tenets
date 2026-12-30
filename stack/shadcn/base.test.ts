import { expect, it } from 'vitest';
import { componentsFolder } from './base';

it("reads where shadcn's components are from its settings", () => {
  expect(componentsFolder('{ "aliases": { "ui": "@/shared/ui" } }')).toBe('shared/ui');
  expect(componentsFolder('{ "aliases": { "components": "@/components" } }')).toBe('components/ui');
});
