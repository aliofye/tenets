import type { Source } from '../engine/types';

/** A lint rule's own documentation, which says what goes wrong without it. */
export const typescriptEslint = (rule: string): Source => ({ name: `typescript-eslint, ${rule}`, url: `https://typescript-eslint.io/rules/${rule}/` });
export const eslint = (rule: string): Source => ({ name: `ESLint, ${rule}`, url: `https://eslint.org/docs/latest/rules/${rule}` });

/** The architecture an app is split by, in the words of those who named its parts. */
export const LAYERS: Source = { name: 'Fowler, Presentation Domain Data Layering', url: 'https://martinfowler.com/bliki/PresentationDomainDataLayering.html' };
export const SERVICE_LAYER: Source = { name: 'Fowler, Service Layer', url: 'https://martinfowler.com/eaaCatalog/serviceLayer.html' };
export const GATEWAY: Source = { name: 'Fowler, Gateway', url: 'https://martinfowler.com/eaaCatalog/gateway.html' };
export const ANTI_CORRUPTION: Source = {
  name: 'Evans, Anti-Corruption Layer',
  url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer',
};
export const PORTS_AND_ADAPTERS: Source = { name: 'Cockburn, Hexagonal Architecture', url: 'https://alistair.cockburn.us/hexagonal-architecture/' };
export const PUBLISHED_INTERFACE: Source = { name: 'Fowler, Published Interface', url: 'https://martinfowler.com/bliki/PublishedInterface.html' };
export const COLOCATION: Source = { name: 'Dodds, Colocation', url: 'https://kentcdodds.com/blog/colocation' };
export const FEATURES: Source = {
  name: 'Bulletproof React, Project Structure',
  url: 'https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md',
};

/** OWASP's advice on one subject. */
export const owasp = (name: string, page: string): Source => ({
  name: `OWASP, ${name}`,
  url: `https://cheatsheetseries.owasp.org/cheatsheets/${page}_Cheat_Sheet.html`,
});
export const cwe = (id: number, name: string): Source => ({ name: `CWE-${id}, ${name}`, url: `https://cwe.mitre.org/data/definitions/${id}.html` });
/** What a success criterion of WCAG 2.2 asks for, and why. */
export const wcag = (name: string, page: string): Source => ({ name: `WCAG 2.2, ${name}`, url: `https://www.w3.org/WAI/WCAG22/Understanding/${page}.html` });
export const twelveFactor = (name: string, page: string): Source => ({ name: `The Twelve-Factor App, ${name}`, url: `https://12factor.net/${page}` });

/** Each of these lint rules, on as the linter has it. */
export const allOn = (...rules: string[]): Record<string, unknown> => Object.fromEntries(rules.map((rule) => [rule, 'error']));
