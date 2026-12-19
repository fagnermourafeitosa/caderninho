// esbuild plugin for the board bundle: resolves `caderninho:brand-icons` to the simple-icons paths the symbol
// catalog names (spec 018), so the bundle carries a few dozen logos instead of the whole ~5 MB index.
const path = require('node:path');
const simpleIcons = require('simple-icons');

const BRAND_MODULE = 'caderninho:brand-icons';
const CATALOG = path.join(__dirname, '..', 'src', 'renderer', 'boards', 'symbols', 'domain', 'catalog.js');
const brandKey = slug => 'si' + slug[0].toUpperCase() + slug.slice(1);

function brandPaths(symbols) {
  const paths = {};
  for (const { brand } of symbols.filter(symbol => symbol.brand)) {
    const icon = simpleIcons[brandKey(brand)];
    if (!icon) throw new Error(`Símbolo de quadro: a marca "${brand}" não existe no simple-icons.`);
    paths[brand] = { title: icon.title, path: icon.path };
  }
  return paths;
}

function brandIconsPlugin() {
  return {
    name: 'caderninho-brand-icons',
    setup(build) {
      build.onResolve({ filter: /^caderninho:brand-icons$/ }, () => ({ path: BRAND_MODULE, namespace: 'caderninho-brand-icons' }));
      build.onLoad({ filter: /.*/, namespace: 'caderninho-brand-icons' }, () => {
        delete require.cache[CATALOG];
        const { SYMBOLS } = require(CATALOG);
        return { contents: `export const BRANDS = ${JSON.stringify(brandPaths(SYMBOLS))};`, loader: 'js', watchFiles: [CATALOG] };
      });
    },
  };
}

module.exports = { brandIconsPlugin, brandPaths, BRAND_MODULE };
