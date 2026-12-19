// A symbol's picture: its ink SVG (for the popover) and its PNG at 4× (for the board), rendered once per session.
import { BRANDS } from 'caderninho:brand-icons';
import { GLYPHS } from '../domain/glyphs.js';
import { ICON_SIZE } from '../domain/symbol-layout.js';
import { symbolSvg } from '../application/symbol-svg.js';
import { rasterize, svgDataURL } from './rasterize.js';

const SCALE = 4;
const pngs = new Map();

export const symbolSvgOf = symbol => symbolSvg(symbol, { glyphs: GLYPHS, brands: BRANDS });
export const symbolPreview = symbol => svgDataURL(symbolSvgOf(symbol));

export function symbolPng(symbol) {
  if (!pngs.has(symbol.id)) pngs.set(symbol.id, rasterize(symbolSvgOf(symbol), ICON_SIZE * SCALE).catch(error => { pngs.delete(symbol.id); throw error; }));
  return pngs.get(symbol.id);
}
