const test = require('node:test');
const assert = require('node:assert/strict');
const { windowAction } = require('../src/main/window-actions.cjs');

test('the drawn window buttons reach close, collapse and maximize; minimize and unknown actions are refused', () => {
  const calls = [];
  const handlers = Object.fromEntries(['close', 'collapse', 'maximize', 'state'].map(name => [name, () => { calls.push(name); return name; }]));
  for (const name of ['close', 'collapse', 'maximize', 'state']) assert.equal(windowAction(name, handlers), name);
  assert.deepEqual(calls, ['close', 'collapse', 'maximize', 'state']);
  for (const name of ['minimize', 'quit', '', undefined, { action: 'close' }]) assert.throws(() => windowAction(name, handlers), /Ação de janela inválida/);
});
