import type { Check } from '../../engine/types';

/** The verbs subjects mostly start with, in the form they should have. */
const VERBS =
  'add allow apply avoid build bump change check clean clear correct create delete disable document drop enable ensure expose extract fix format handle hide implement improve include install introduce keep limit link list load log make mark merge move name open pass prevent refactor release remove rename render replace report require reset restore return revert run send set show simplify skip sort split start stop store support switch test tidy trim turn update upgrade use validate warn wrap write'.split(
    ' ',
  );

/** Forms no rule gives. */
const IRREGULAR: Record<string, string> = { built: 'build', hid: 'hide', kept: 'keep', made: 'make', ran: 'run', sent: 'send', wrote: 'write' };

/** `adds` and `added`, for `add`; and for a verb in `e`, `y` or one whose last letter doubles, its own. */
const formsOf = (verb: string): string[] => {
  const past = verb.replace(/(?<letter>[^aeiou])y$/, '$<letter>i');
  return [`${verb}s`, `${past}es`, `${past}ed`, `${verb.replace(/e$/, '')}ed`, `${verb}${verb.slice(-1)}ed`];
};

/** The forms of a verb by themselves. Many are nouns too, as in "links in the footer", so what follows has to tell. */
const FORMS = new Map([...VERBS.flatMap((verb) => formsOf(verb).map((form) => [form, verb] as const)), ...Object.entries(IRREGULAR)]);
for (const verb of VERBS) {
  FORMS.delete(verb);
}

/** Forms a subject starts with only as a verb. */
const ALWAYS =
  /^(?:add(?:s|ed|ing)|fix(?:es|ing)|implement(?:s|ed|ing)|improv(?:es|ing)|introduc(?:es|ed|ing)|remov(?:es|ing)|refactor(?:s|ed)|creat(?:es|ing)|replac(?:es|ing)|renam(?:es|ing)|updating|changing)$/;
/** What a verb is done to, as in "fixed the scroll". */
const OBJECT = /^\W*\w+\s+(?:a|an|the|some|all|this|these|its|their|it|them)\b/i;

const verbOf = (form: string): string | undefined => FORMS.get(form) ?? VERBS.find((verb) => form === `${verb.replace(/e$/, '')}ing`);

/** What is wrong with the words of a subject, once its type is taken off, or nothing. */
export const moodProblem = (subject: string): string | undefined => {
  const words = subject.replace(/^\w+(?:\([^)]*\))?!?:\s*/, '');
  const [first = ''] = words.toLowerCase().split(/[^a-z]/);
  const isVerb = ALWAYS.test(first) || (FORMS.has(first) && OBJECT.test(words));
  if (isVerb) {
    return `"${words}" starts with "${first}": write "${verbOf(first) ?? first}"`;
  }
  return /(?<!\.|\betc)\.$/.test(words) ? `"${words}" ends in a full stop` : undefined;
};

/** Looks at the first line of a commit's message that is no comment of git's. */
export const imperativeMood = (): Check => ({
  onCommit: true,
  finds: ({ read }) => {
    const all = (read('COMMIT_MSG') ?? '').split('\n');
    const index = all.findIndex((line) => !line.startsWith('#') && /\S/.test(line));
    const says = moodProblem(all[index] ?? '');
    return says === undefined ? [] : [{ file: 'COMMIT_MSG', line: index + 1, says }];
  },
});
