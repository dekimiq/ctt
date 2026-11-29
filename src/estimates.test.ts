import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateTool, publicDefinition } from './estimates';

test('model token counter uses public definition and labels source', async () => {
  const result = await estimateTool({ name: 'task', label: 'task', group: 'agents', description: 'local', approxChars: 19730 },
    [{ name: 'task', description: 'real', inputSchema: { type: 'object' }, tags: [] }], async text => text.length);
  assert.equal(result?.source, 'VS Code API description + schema');
  assert.equal(result?.tokens, publicDefinition({ name: 'task', description: 'real', inputSchema: { type: 'object' } })?.length);
});

test('missing public definition falls back to chars; never count catalog description', async () => {
  let called = false;
  const result = await estimateTool({ name: 'task', label: 'task', group: 'agents', description: 'local', approxChars: 19730 }, [], async () => { called = true; return 1; });
  assert.deepEqual(result, { tokens: 4933, source: 'known character count ÷ 4', approximate: true });
  assert.equal(called, false);
});

test('dated catalog measurement takes precedence over public API and character heuristic', async () => {
  let called = false;
  const result = await estimateTool({ name: 'task', label: 'task', group: 'agents', description: 'local', approxChars: 19730, approxTokens: 6359 },
    [{ name: 'task', description: 'real', inputSchema: { type: 'object' } }], async () => { called = true; return 17; });
  assert.deepEqual(result, { tokens: 6359, source: 'user estimate · 2026-10-29', approximate: true });
  assert.equal(called, false);
});

test('unknown definition and no character count shows no estimate', async () => {
  assert.equal(await estimateTool({ name: 'x', label: 'x', group: 'other', description: 'local' }, [], async () => 1), undefined);
});
