const GLASS = ['ruby', 'cobalt', 'amber', 'emerald', 'violet', 'sky', 'rose', 'moss'];

/** The glass of the pack at a place in a row, so no two neighbors share one. */
export const glassAt = (index: number): string => GLASS[index % GLASS.length] ?? 'ruby';
