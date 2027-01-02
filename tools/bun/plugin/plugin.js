// Tenets' own lint rules, under the `tenets/` prefix. Each rule's file says why it exists.
import arrowFunctions from './arrowFunctions.js';
import contradictoryState from './contradictoryState.js';
import effectCleanup from './effectCleanup.js';
import effectsInHooks from './effectsInHooks.js';
import errorIdentification from './errorIdentification.js';
import functionLength from './functionLength.js';
import injectedClock from './injectedClock.js';
import noDirectNetwork from './noDirectNetwork.js';
import noInlineStyles from './noInlineStyles.js';
import noLet from './noLet.js';
import noModuleState from './noModuleState.js';
import noParamMutation from './noParamMutation.js';
import queryErrors from './queryErrors.js';
import sessionBreaks from './sessionBreaks.js';
import targetSize from './targetSize.js';
import typeOverInterface from './typeOverInterface.js';

export default {
  meta: { name: 'tenets' },
  rules: {
    'arrow-functions': arrowFunctions,
    'contradictory-state': contradictoryState,
    'effect-cleanup': effectCleanup,
    'effects-in-hooks': effectsInHooks,
    'error-identification': errorIdentification,
    'function-length': functionLength,
    'injected-clock': injectedClock,
    'no-direct-network': noDirectNetwork,
    'no-inline-styles': noInlineStyles,
    'no-let': noLet,
    'no-module-state': noModuleState,
    'no-param-mutation': noParamMutation,
    'query-errors': queryErrors,
    'session-breaks': sessionBreaks,
    'target-size': targetSize,
    'type-over-interface': typeOverInterface,
  },
};
