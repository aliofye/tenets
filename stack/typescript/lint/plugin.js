// Seed's own Oxlint rules, under the `seed/` prefix. Each rule's file says why it exists.
import arrowFunctions from './arrowFunctions.js';
import functionLength from './functionLength.js';
import noLet from './noLet.js';

export default { meta: { name: 'seed' }, rules: { 'arrow-functions': arrowFunctions, 'function-length': functionLength, 'no-let': noLet } };
