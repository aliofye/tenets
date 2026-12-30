import { expect, it } from 'bun:test';
import { footprintMb, layersIn } from './macProcess';

it('reads what macOS says a process holds, in any unit', () => {
  expect(footprintMb('node [12]: 64-bit    Footprint: 83 MB (16384 bytes per page)')).toBe(83);
  expect(footprintMb('Footprint: 1.5 GB')).toBe(1536);
  expect(() => footprintMb('No such process')).toThrow('did not say');
});

it('counts the layers of a window, of every kind of them', () => {
  const said =
    '   12     1536    128.0   WKCompositingLayer  ObjC  WebKit\n    3      96     32.0   NSArray  ObjC\n    2   256  128.0   WKCompositingLayer (CALayerAttr)  ObjC';
  expect(layersIn(said)).toBe(14);
  expect(() => layersIn('No such process')).toThrow('did not say');
});
