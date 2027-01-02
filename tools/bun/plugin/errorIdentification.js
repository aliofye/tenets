// `aria-invalid` tells a screen reader that a field is wrong. Only `aria-describedby` or `aria-errormessage` tells it
// what is wrong. An element that is handed its props may get them that way.

export default {
  meta: { type: 'problem', messages: { unsaid: 'This says that the field is wrong, and not what is. Point `aria-describedby` at the message.' } },
  create: (context) => ({
    JSXOpeningElement: (node) => {
      // A component may tie the message to its field by itself.
      if (!/^[a-z]/.test(node.name.name ?? '')) {
        return;
      }
      const names = node.attributes.map((attribute) => (attribute.type === 'JSXSpreadAttribute' ? '...' : attribute.name.name));
      if (!names.includes('aria-invalid') || names.some((name) => ['...', 'aria-describedby', 'aria-errormessage'].includes(name))) {
        return;
      }
      const invalid = node.attributes[names.indexOf('aria-invalid')];
      if (invalid.value?.expression?.value === false || invalid.value?.value === 'false') {
        return;
      }
      context.report({ node: invalid, messageId: 'unsaid' });
    },
  }),
};
