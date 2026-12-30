/** Where the pages are shown to be measured. */
export type Browser = {
  /** What a page can leave behind here, and how much of it a visit may when the project doesn't say. */
  leftovers: { what: string; most: number };
  /** The most memory a page may hold when the project doesn't say: each counts another part of it. */
  memoryMost: number;
  open: (url: string) => Promise<void>;
  /** What the script gives, in the page. */
  ask: (script: string) => Promise<unknown>;
  /** Turns the mouse wheel up over this place on the page. */
  wheel: (place: { left: number; top: number }) => Promise<void>;
  memoryMb: () => Promise<number>;
  /** The seconds of work the page has done so far. */
  cpuSeconds: () => Promise<number>;
  /** How much of what a page can leave behind is there now. */
  left: () => Promise<number>;
  stop: () => void;
};
