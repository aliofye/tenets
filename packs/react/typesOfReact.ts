/** As much of React's types as the examples need. */
export const REACT = `declare module 'react' {
  export const useState: <Value>(start: Value) => [Value, (next: Value) => void];
  export const useEffect: (effect: () => void, needs?: unknown[]) => void;
  export const useRef: <Value>(start: Value) => { current: Value };
  export const memo: <Props>(part: (props: Props) => object) => (props: Props) => object;
  export const cloneElement: (item: object, props: object) => object;
  export const Children: { count: (children: object) => number };
  export class Component {
    render: () => object;
  }
}
declare module 'react/jsx-runtime' {
  export namespace JSX {
    type Element = object;
    type IntrinsicElements = Record<string, object>;
  }
}
`;
