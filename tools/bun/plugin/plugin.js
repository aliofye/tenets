// Tenets' own lint rules, under the `tenets/` prefix. Each rule's file says why it exists.
import arrowFunctions from './arrowFunctions.js';
import functionLength from './functionLength.js';
import noLet from './noLet.js';
import queryErrors from './queryErrors.js';

export default {
  meta: { name: 'tenets' },
  rules: { 'arrow-functions': arrowFunctions, 'function-length': functionLength, 'no-let': noLet, 'query-errors': queryErrors },
};
