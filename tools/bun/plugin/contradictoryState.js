// Two flags for one course of things can both be true: loading and failed, sent and sending. One status can't.

/** The course of things each flag is about. Saving and loading are two, and may well both be true. */
const COURSES = [/^(?:Loading|Pending|Fetching)$/i, /^(?:Sending|Sent)$/i, /^(?:Saving|Saved)$/i, /^(?:Submitting|Submitted)$/i, /^(?:Uploading|Uploaded)$/i];
/** How any of them ends. */
const ENDS = /^(?:Failed|Errored|Error|Success(?:ful)?|Succeeded)$/i;

const bare = (name) => name.replace(/^(?:is|has|did)(?=[A-Z])/, '');
const excludes = (one, other) => {
  const both = [bare(one), bare(other)];
  const ends = both.filter((name) => ENDS.test(name)).length;
  if (ends === 2) {
    return true;
  }
  // One that ends goes with any course, and two that don't have to be of the same.
  if (ends === 1) {
    return both.some((name) => COURSES.some((course) => course.test(name)));
  }
  return COURSES.some((course) => both.every((name) => course.test(name)));
};

const isFlag = (node) => {
  const start = node.init?.arguments[0];
  return start?.type === 'Literal' && typeof start.value === 'boolean';
};

export default {
  meta: { type: 'suggestion', messages: { both: 'This and `{{ other }}` can both be true. Keep one `status` that names where things are.' } },
  create: (context) => {
    /** The flags each function around the place we are at has declared, innermost last. */
    const around = [];
    const enter = () => around.push([]);
    const leave = () => {
      for (const [index, { name, node }] of around.at(-1).entries()) {
        const other = around
          .at(-1)
          .slice(0, index)
          .find((before) => excludes(before.name, name));
        if (other) {
          context.report({ node, messageId: 'both', data: { other: other.name } });
        }
      }
      around.pop();
    };
    return {
      ':function': enter,
      ':function:exit': leave,
      VariableDeclarator: (node) => {
        const name = node.id.type === 'ArrayPattern' ? node.id.elements[0]?.name : undefined;
        const callee = node.init?.type === 'CallExpression' ? (node.init.callee.property?.name ?? node.init.callee.name) : '';
        if (name && callee === 'useState' && isFlag(node)) {
          around.at(-1)?.push({ name, node });
        }
      },
    };
  },
};
