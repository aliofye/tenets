type Rgb = [number, number, number];

/** WCAG's least contrast for text of a usual size. */
const LEAST = 4.5;

const linear = (part: number): number => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
const clamped = (part: number): number => Math.min(1, Math.max(0, part));

/** Linear light, as each notation gives it. */
const ofHex = (hex: string): Rgb => {
  const long = hex.length === 3 ? hex.replaceAll(/./g, '$&$&') : hex;
  const part = (at: number) => linear(Number.parseInt(long.slice(at, at + 2), 16) / 255);
  return [part(0), part(2), part(4)];
};

const ofHsl = (hue: number, saturation: number, lightness: number): Rgb => {
  const part = (offset: number) => {
    const place = (offset + hue / 30) % 12;
    return linear(lightness - saturation * Math.min(lightness, 1 - lightness) * Math.max(-1, Math.min(place - 3, 9 - place, 1)));
  };
  return [part(0), part(8), part(4)];
};

/** By the matrices Ottosson gives for Oklab. */
const ofOklch = (lightness: number, chroma: number, hue: number): Rgb => {
  const [a, b] = [chroma * Math.cos((hue * Math.PI) / 180), chroma * Math.sin((hue * Math.PI) / 180)];
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    clamped(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clamped(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clamped(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

/** The numbers in a colour, with a percentage as a part of one. */
const numbersIn = (text: string): number[] =>
  [...text.matchAll(/(?<digits>-?[\d.]+)(?<percent>%?)/g)].map(([, digits = '', percent]) => (percent === '%' ? Number(digits) / 100 : Number(digits)));

/** A colour as light, or null for one that is see-through or written in a way that isn't read here. */
export const lightOf = (color: string): Rgb | null => {
  const [, hex] = /^#(?<hex>[\da-f]{3}|[\da-f]{6})$/i.exec(color) ?? [];
  if (hex !== undefined) {
    return ofHex(hex);
  }
  // shadcn's older themes keep the bare numbers of an `hsl()`.
  const [, name = 'hsl', inside = ''] = /^(?:(?<name>rgb|hsl|oklch)\((?<inside>[^()/]*)\)|(?=[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%$))/i.exec(color) ?? [
    '',
    '',
    '',
  ];
  const [one, two, three, more] = numbersIn(inside || (/^[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%$/.test(color) ? color : ''));
  if (one === undefined || two === undefined || three === undefined || more !== undefined) {
    return null;
  }
  if (name.toLowerCase() === 'rgb') {
    const most = inside.includes('%') ? 1 : 255;
    return [linear(one / most), linear(two / most), linear(three / most)];
  }
  return name.toLowerCase() === 'oklch' ? ofOklch(one, two, three) : ofHsl(one, two, three);
};

const luminance = ([red, green, blue]: Rgb): number => 0.2126 * red + 0.7152 * green + 0.0722 * blue;

/** WCAG's contrast between two colours, from 1 to 21. */
export const contrastOf = (one: Rgb, two: Rgb): number => {
  const [light = 0, dark = 0] = [luminance(one), luminance(two)].toSorted((first, second) => second - first);
  return (light + 0.05) / (dark + 0.05);
};

interface Named {
  name: string;
  value: string;
  line: number;
}

/** The variables set in each block of a stylesheet, such as `:root` and `.dark`. */
const blocksIn = (css: string): Named[][] =>
  [...css.replaceAll(/\/\*[\s\S]*?\*\//g, (comment) => comment.replaceAll(/[^\n]/g, ' ')).matchAll(/\{(?<body>[^{}]*)\}/g)].map(({ 1: body = '', index }) =>
    [...body.matchAll(/--(?<name>[\w-]+)\s*:\s*(?<value>[^;]+)/g)].map((found) => ({
      name: found[1] ?? '',
      value: (found[2] ?? '').trim(),
      line: css.slice(0, index + 1 + found.index).split('\n').length,
    })),
  );

/** The lines of a theme whose text is too faint on what it is named to sit on: `--card-foreground` on `--card`. */
export const faintPairs = (css: string): number[] =>
  blocksIn(css).flatMap((block) => {
    const valueOf = (name: string) => block.find((one) => one.name === name)?.value;
    /** What a variable comes to, through the others it names. */
    const lightIn = (value = ''): Rgb | null => {
      const [, other] = /^var\(--(?<other>[\w-]+)\)$/.exec(value) ?? [];
      return other === undefined ? lightOf(value) : lightOf(valueOf(other) ?? '');
    };
    return block.flatMap(({ name, value, line }) => {
      const behind = name === 'foreground' ? 'background' : /^(?<base>.+)-foreground$/.exec(name)?.groups?.base;
      const [text, ground] = [lightIn(value), behind === undefined ? null : lightIn(valueOf(behind))];
      return text && ground && contrastOf(text, ground) < LEAST ? [line] : [];
    });
  });
