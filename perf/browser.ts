/** Where the pages are shown to be measured. */
export type Browser = {
  /** What a page can leave behind here, and how much of it a visit may when the project doesn't say. */
  leftovers: { what: string; most: number };
  /** The most memory a visit may leave behind when the project doesn't say, in MB: each counts another part of it. */
  memoryLeftMost: number;
  open: (url: string) => Promise<void>;
  /** What the script gives, in the page. */
  ask: (script: string) => Promise<unknown>;
  /** Turns the mouse wheel over this place on the page. */
  wheel: (turn: { left: number; top: number; down: boolean }) => Promise<void>;
  /** What the page holds once what it can give back is gone, as near as can be told. */
  memoryMb: () => Promise<number>;
  /** The seconds of work the page has done so far. */
  cpuSeconds: () => Promise<number>;
  /** How much of what a page can leave behind is there now. */
  left: () => Promise<number>;
  stop: () => void;
};
