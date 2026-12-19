const test = require('node:test');
const assert = require('node:assert/strict');
const simpleIcons = require('simple-icons');
const { CATEGORIES, SYMBOLS } = require('../src/renderer/boards/symbols/domain/catalog.js');
const { GLYPHS } = require('../src/renderer/boards/symbols/domain/glyphs.js');

const brandKey = slug => 'si' + slug[0].toUpperCase() + slug.slice(1);

test('every symbol has a unique id, a known category and exactly one source', () => {
  const ids = SYMBOLS.map(symbol => symbol.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  const categories = new Set(CATEGORIES.map(category => category.id));
  for (const symbol of SYMBOLS) {
    assert.ok(categories.has(symbol.category), `${symbol.id}: categoria ${symbol.category}`);
    assert.ok(typeof symbol.label === 'string' && symbol.label.length > 0, `${symbol.id}: rótulo`);
    assert.equal(Boolean(symbol.brand) + Boolean(symbol.glyph), 1, `${symbol.id}: uma única origem`);
  }
});

test('every glyph source exists in the glyph set and every brand slug exists in simple-icons', () => {
  for (const symbol of SYMBOLS) {
    if (symbol.glyph) assert.ok(GLYPHS[symbol.glyph], `glifo ausente: ${symbol.glyph}`);
    if (symbol.brand) assert.ok(simpleIcons[brandKey(symbol.brand)], `marca ausente no simple-icons: ${symbol.brand}`);
  }
});

test('every category has at least one symbol', () => {
  for (const category of CATEGORIES) assert.ok(SYMBOLS.some(symbol => symbol.category === category.id), `categoria vazia: ${category.id}`);
});

test('the catalog holds the initial list agreed in spec 018', () => {
  const ids = new Set(SYMBOLS.map(symbol => symbol.id));
  const agreed = ['user', 'database', 'browser', 'redis', 'openai', 'anthropic', 'claude', 'agent', 'mcp', 'component', 'keycloak', 'idp', 'kafka', 'queue', 'topic', 'grpc', 'go', 'python', 'typescript',
    'service', 'api-gateway', 'load-balancer', 'cache', 'object-storage', 'cloud', 'mobile', 'scheduler', 'postgresql', 'mongodb', 'docker', 'kubernetes', 'aws', 'google-cloud', 'java', 'rust', 'nodejs', 'react', 'gemini'];
  assert.deepEqual(agreed.filter(id => !ids.has(id)), []);
});

const { searchSymbols } = require('../src/renderer/boards/symbols/domain/symbol-search.js');
const { symbolLayout, symbolFileId, ICON_SIZE, LABEL_GAP } = require('../src/renderer/boards/symbols/domain/symbol-layout.js');
const { symbolSvg, INK } = require('../src/renderer/boards/symbols/application/symbol-svg.js');

const ids = groups => groups.flatMap(group => group.symbols.map(symbol => symbol.id));

test('an empty query lists every category in catalog order with all its symbols', () => {
  const groups = searchSymbols('', { CATEGORIES, SYMBOLS });
  assert.deepEqual(groups.map(group => group.category.id), CATEGORIES.map(category => category.id));
  assert.equal(ids(groups).length, SYMBOLS.length);
});

test('search ignores case and accents and matches label, id and keywords', () => {
  assert.deepEqual(ids(searchSymbols('KAFKA', { CATEGORIES, SYMBOLS })), ['kafka']);
  assert.ok(ids(searchSymbols('topico', { CATEGORIES, SYMBOLS })).includes('topic'));
  assert.ok(ids(searchSymbols('postgres', { CATEGORIES, SYMBOLS })).includes('postgresql'));
  assert.ok(ids(searchSymbols('  chatgpt ', { CATEGORIES, SYMBOLS })).includes('openai'));
});

test('a query with no match returns no groups', () => {
  assert.deepEqual(searchSymbols('zzzz', { CATEGORIES, SYMBOLS }), []);
});

test('the icon is centred on the press point and the label is centred under it', () => {
  const layout = symbolLayout({ origin: { x: 100, y: 200 }, labelWidth: 50 });
  assert.deepEqual(layout.icon, { x: 100 - ICON_SIZE / 2, y: 200 - ICON_SIZE / 2, width: ICON_SIZE, height: ICON_SIZE });
  assert.deepEqual(layout.label, { x: 75, y: 200 + ICON_SIZE / 2 + LABEL_GAP });
});

test('the file id is deterministic per symbol and fits the board file id format', () => {
  const kafka = SYMBOLS.find(symbol => symbol.id === 'kafka');
  assert.equal(symbolFileId(kafka), symbolFileId({ ...kafka }));
  for (const symbol of SYMBOLS) assert.match(symbolFileId(symbol), /^[A-Za-z0-9_-]{1,128}$/);
  assert.notEqual(symbolFileId(SYMBOLS[0]), symbolFileId(SYMBOLS[1]));
});

test('a brand symbol is a filled ink path and a glyph is stroked in ink', () => {
  const brands = { apachekafka: { path: 'M0 0h24v24H0z' } };
  const brand = symbolSvg(SYMBOLS.find(symbol => symbol.id === 'kafka'), { glyphs: GLYPHS, brands });
  assert.match(brand, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24"/);
  assert.ok(brand.includes(`<path fill="${INK}" d="M0 0h24v24H0z"/>`));
  const glyph = symbolSvg(SYMBOLS.find(symbol => symbol.id === 'user'), { glyphs: GLYPHS, brands });
  assert.ok(glyph.includes(`fill="none" stroke="${INK}"`) && glyph.includes(GLYPHS.user));
});

test('a symbol whose source is missing is refused', () => {
  assert.throws(() => symbolSvg({ id: 'x', brand: 'nope' }, { glyphs: GLYPHS, brands: {} }), /nope/);
  assert.throws(() => symbolSvg({ id: 'y', glyph: 'nope' }, { glyphs: GLYPHS, brands: {} }), /nope/);
});

const { brandPaths, brandIconsPlugin, BRAND_MODULE } = require('../scripts/brand-icons-plugin.cjs');

test('the build includes exactly the simple-icons paths the catalog names', () => {
  const paths = brandPaths(SYMBOLS);
  const wanted = [...new Set(SYMBOLS.filter(symbol => symbol.brand).map(symbol => symbol.brand))].sort();
  assert.deepEqual(Object.keys(paths).sort(), wanted);
  assert.equal(paths.apachekafka.path, simpleIcons.siApachekafka.path);
});

test('a catalog brand missing from simple-icons fails the build', () => {
  assert.throws(() => brandPaths([{ id: 'x', brand: 'notabrand' }]), /notabrand/);
});

test('the esbuild plugin resolves the virtual brand module', () => {
  const hooks = {};
  brandIconsPlugin().setup({ onResolve: (options, fn) => { hooks.resolve = { options, fn }; }, onLoad: (options, fn) => { hooks.load = { options, fn }; } });
  assert.ok(hooks.resolve.options.filter.test(BRAND_MODULE));
  const resolved = hooks.resolve.fn({ path: BRAND_MODULE });
  const loaded = hooks.load.fn(resolved);
  assert.equal(loaded.loader, 'js');
  assert.ok(loaded.contents.includes(simpleIcons.siRedis.path));
  assert.ok(!loaded.contents.includes(simpleIcons.siGithub.path), 'só as marcas do catálogo');
});

const { symbolToolStep, IDLE } = require('../src/renderer/boards/symbols/domain/symbol-tool-state.js');
const kafkaSymbol = SYMBOLS.find(symbol => symbol.id === 'kafka');
const run = (...events) => events.reduce(symbolToolStep, IDLE);

test('the symbol tool opens, closes and toggles its picker', () => {
  assert.equal(run({ type: 'open' }).mode, 'picking');
  assert.equal(run({ type: 'open' }, { type: 'close' }).mode, 'idle');
  assert.equal(run({ type: 'toggle' }).mode, 'picking');
  assert.equal(run({ type: 'toggle' }, { type: 'toggle' }).mode, 'idle');
});

test('opening the picker again while it is open asks for focus again', () => {
  const once = run({ type: 'open' }), twice = symbolToolStep(once, { type: 'open' });
  assert.equal(twice.mode, 'picking');
  assert.ok(twice.opened > once.opened);
});

test('choosing arms the symbol and a canvas press drops it and goes idle', () => {
  const armed = run({ type: 'open' }, { type: 'choose', symbol: kafkaSymbol });
  assert.deepEqual([armed.mode, armed.symbol], ['armed', kafkaSymbol]);
  assert.deepEqual(symbolToolStep(armed, { type: 'press' }), IDLE);
});

test('a press while not armed changes nothing', () => {
  assert.equal(symbolToolStep(IDLE, { type: 'press' }), IDLE);
  const picking = run({ type: 'open' });
  assert.equal(symbolToolStep(picking, { type: 'press' }), picking);
});

test('switching to another tool disarms the symbol; the symbol tool itself keeps it', () => {
  const armed = run({ type: 'choose', symbol: kafkaSymbol });
  assert.equal(symbolToolStep(armed, { type: 'tool', tool: 'symbols' }), armed);
  assert.deepEqual(symbolToolStep(armed, { type: 'tool', tool: 'rectangle' }), IDLE);
  const picking = run({ type: 'open' });
  assert.equal(symbolToolStep(picking, { type: 'tool', tool: 'rectangle' }), picking);
});
