const PAINT = ['coral', 'orange', 'yellow', 'mint', 'pink'];

/** The paint of the block at a place in a row, so no two neighbors share one. */
export const paintAt = (index: number): string => PAINT[index % PAINT.length] ?? 'coral';

/** Words painted on blocks, a letter or a word on each. */
export const blocks = (words: string[]): string => words.map((word, index) => `<span class="block ${paintAt(index)}">${word}</span>`).join('');
