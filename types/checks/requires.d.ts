import type { Check, Where } from '../engine/types.js';
export type Requirement = {
    /** What shows that a project needs it, and where to look: everywhere when not said. */
    when: {
        pattern: RegExp;
        files?: Where;
    };
    /** What has to be somewhere in the project then, and where to look for it. */
    needs: {
        pattern: RegExp;
        files?: Where;
    };
    /** What is wrong when it is nowhere. */
    says: string;
};
/** A project that does one thing has another somewhere too, such as a server and what stops it. Named where the need first shows. */
export declare const requires: ({ when, needs, says }: Requirement) => Check;
