// WCAG asks for 24 by 24 pixels. Tailwind's `size-6` is 24 pixels, so a button with less than that is too small, unless
// something around it takes the press, or a class makes the place to press larger than it looks.

const PRESSED = new Set(['button', 'a', 'Button']);
const LARGER = /(?:^|\s)(?:after|before):|(?:^|\s)min-[hw]-|(?:^|\s)-?m-|(?:^|\s)p[xy]?-|\bhit-area/;

const classesOf = ({ attributes }) => {
  const value = attributes.find((attribute) => attribute.type === 'JSXAttribute' && attribute.name.name === 'className')?.value;
  return value?.type === 'Literal' ? String(value.value) : '';
};

const tooSmall = (classes) => classes.split(/\s+/).find((name) => Number(/^(?:size|h|w)-(?<size>\d+(?:\.\d+)?)$/.exec(name)?.groups?.size ?? 6) < 6);

export default {
  meta: {
    type: 'problem',
    messages: { small: '`{{ size }}` is under 24 pixels: make what is pressed at least `size-6`, and the icon in it as small as you like.' },
  },
  create: (context) => ({
    JSXOpeningElement: (node) => {
      const classes = PRESSED.has(node.name.name) ? classesOf(node) : '';
      const size = LARGER.test(classes) ? undefined : tooSmall(classes);
      if (size) {
        context.report({ node, messageId: 'small', data: { size } });
      }
    },
  }),
};
