import type { Pack, Tenet } from '../../engine/types';
import { typescript } from '../typescript/pack';

const tenets: Tenet[] = [
  {
    id: 'performance/find-what-grew',
    says: 'When a measure is over its budget, find what grew',
    why: 'A budget raised to pass is a budget gone',
    how: 'Raise one only for a cost the feature is worth, in the commit that adds it, with the reason',
  },
  {
    id: 'performance/a-visit-leaves-nothing-behind',
    says: 'A visit to a page leaves nothing behind',
    why: 'A listener, a timer or a cache still holds a page nobody is on, and a day of use fills the memory',
    how: "Undo in an effect's cleanup whatever the effect began. What the app holds in memory has no budget, since it swings with when the browser last tidied up: look for what grows and never comes back",
  },
  {
    id: 'performance/rest-means-rest',
    says: 'A page nobody touches does nothing',
    why: "Work at rest means a timer or an animation that should stop when it isn't seen",
  },
  {
    id: 'performance/load-with-the-screen',
    says: "A screen's code loads with the screen",
    why: 'People wait at the start for what they may never open',
    how: 'Look at what a package weighs before adding it',
  },
  {
    id: 'performance/measure-before-and-after',
    says: 'Measure before making something faster, and after',
    why: 'Most guesses about what is slow are wrong',
    how: "If the number didn't move, take the change out",
  },
];

export const performance = (): Pack => ({
  name: 'performance',
  about: 'What a web app costs: how fast it starts, what its pages leak, and what it does at rest',
  directory: import.meta.dirname,
  needs: [typescript()],
  tenets,
});
