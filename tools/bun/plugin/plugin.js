// Tenets' own lint rules, under the `tenets/` prefix. Each rule's file says why it exists.
import arrowFunctions from './arrowFunctions.js';
import effectCleanup from './effectCleanup.js';
import effectsInHooks from './effectsInHooks.js';
import errorIdentification from './errorIdentification.js';
import functionLength from './functionLength.js';
import noInlineStyles from './noInlineStyles.js';
import noLet from './noLet.js';
import queryErrors from './queryErrors.js';
import targetSize from './targetSize.js';

export default {
  meta: { name: 'tenets' },
  rules: {
    'arrow-functions': arrowFunctions,
    'effect-cleanup': effectCleanup,
    'effects-in-hooks': effectsInHooks,
    'error-identification': errorIdentification,
    'function-length': functionLength,
    'no-inline-styles': noInlineStyles,
    'no-let': noLet,
    'query-errors': queryErrors,
    'target-size': targetSize,
  },
};
