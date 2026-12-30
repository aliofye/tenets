import { describe, expect, it } from 'vitest';
import { emptyCallbacks, exportsComponent, tsxWithoutComponent } from './checks';

describe('component files', () => {
  it('sees whether a file exports a component', () => {
    expect(exportsComponent('export const Markdown = () => null;')).toBe(true);
    expect(exportsComponent('export function Card() {}')).toBe(true);
    expect(exportsComponent('const App = () => null;\nexport default App;')).toBe(true);
    expect(exportsComponent('export class ErrorBoundary extends Component {}')).toBe(true);
    expect(exportsComponent("export const render = () => null;\nconst Inner = 'x';")).toBe(false);
    expect(exportsComponent("export const STATUS = 'x';")).toBe(false);
  });

  it("leaves tests and a framework's files alone", () => {
    const files = ['pages/_layout.tsx', 'web/Card.tsx', 'web/Card.test.tsx'];
    expect(tsxWithoutComponent({ free: /^pages\// }, files, () => 'export const one = 1;')).toEqual([
      'web/Card.tsx: exports no component, so it should be .ts',
    ]);
  });

  it('counts the callbacks that do nothing', () => {
    expect(emptyCallbacks('<Button onClick={() => {}} onHover={() => save()} />')).toBe(1);
  });
});
