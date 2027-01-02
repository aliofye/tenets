/** A package.json's text with these packages at their newest versions, pinned or not as they were, and what that changed. */
export const bump = (text: string, newest: Record<string, string>): { text: string; changes: string[] } =>
  Object.entries(newest).reduce<{ text: string; changes: string[] }>(
    (done, [name, version]) => {
      const [whole, start = '', range = '', now = ''] = new RegExp(`("${name}": ")([~^]?)([^"]+)`).exec(done.text) ?? [];
      if (whole === undefined || now === version) {
        return done;
      }
      return { text: done.text.replace(whole, `${start}${range}${version}`), changes: [...done.changes, `${name} ${now} → ${version}`] };
    },
    { text, changes: [] },
  );
