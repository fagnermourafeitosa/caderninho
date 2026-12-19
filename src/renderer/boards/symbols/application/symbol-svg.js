// The ink SVG document of a symbol: a filled simple-icons path for brands, stroked glyph markup otherwise.
const INK = '#303025';
const OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">';

function symbolSvg(symbol, { glyphs, brands }) {
  if (symbol.brand) {
    const brand = brands[symbol.brand];
    if (!brand) throw new Error(`Marca sem desenho: ${symbol.brand}`);
    return `${OPEN}<path fill="${INK}" d="${brand.path}"/></svg>`;
  }
  const glyph = glyphs[symbol.glyph];
  if (!glyph) throw new Error(`Glifo sem desenho: ${symbol.glyph}`);
  return `${OPEN}<g fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${glyph}</g></svg>`;
}

module.exports = { symbolSvg, INK };
