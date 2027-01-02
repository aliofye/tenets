import { callsTo, withoutComments } from '../../checks';

const LOGS = /\b(?:console|log(?:ger)?)\.(?:trace|debug|info|log|warn|error|fatal)\(/;
const NAME = String.raw`(?:\w*(?:password|passwd|secret|token|api_?key)|authorization|cookies?|card_?number|cvv|email|ssn|phone_?number)`;
/** Where a list goes on, which opens nothing. */
const CURSOR = String.raw`(?:(?:next|prev|previous|last)_?)?(?:page|continuation|sync|cancel|cancellation)_?token\b`;
const SECRET = new RegExp(String.raw`\b(?!(?:is|has|had|needs|no)[A-Z]|${CURSOR})${NAME}\b(?!\s*(?::|\())`, 'i');

const PLAIN = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g;
/** A template's words, up to each value and between them. */
const TEMPLATE = /`(?<template>(?:\\[^]|[^`\\])*)`/g;
/** What tells that a secret is there, or how long it is, and not what it is. */
const TELLS_NOTHING = /!+[\w.]+|\b[\w.]+\??\.(?:length|size)\b|\b(?:Boolean|redact\w*|mask\w*|hash\w*)\([^()]*\)/gi;

const valuesOf = (template: string): string => [...template.matchAll(/\$\{(?<value>[^{}]*)\}/g)].map(([, value = '']) => value).join(' ');

/** The code of what is logged, without its words. */
const codeOf = (args: string[]): string =>
  args
    .join(', ')
    .replaceAll(TEMPLATE, (_, template: string) => valuesOf(template))
    .replaceAll(PLAIN, "''")
    .replaceAll(TELLS_NOTHING, "''");

/** The lines that log something by the name of a secret. Its name in a sentence is only a word. */
export const secretsInLogs = (source: string): number[] =>
  callsTo(LOGS, withoutComments(source))
    .filter(({ args }) => SECRET.test(codeOf(args)))
    .map(({ line }) => line);
