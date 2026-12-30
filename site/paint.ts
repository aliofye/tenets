const SHADES = ['sand', 'lime', 'clay', 'dust'];

/** The shade of the stone at a place in a row, so no two neighbors share one. */
export const shadeAt = (index: number): string => SHADES[index % SHADES.length] ?? 'sand';
