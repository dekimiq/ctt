import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from './catalog';
import { readOverrides, withExcluded, mergePreset, activePreset, sortTools, manualExcluded, draftExcluded } from './core';

test('missing or malformed overrides read as empty without discarding adjacent values', () => {
  assert.deepEqual(readOverrides(undefined).excluded, []);
  assert.deepEqual(readOverrides({ '*': { excludedTools: 'bad', availableTools: ['task'] } }).excluded, []);
  assert.equal(readOverrides({ '*': { excludedTools: [], availableTools: ['task'] } }).hasAllowlist, true);
});

test('write only changes wildcard exclusions and preserves other models and fields', () => {
  const original = { '*': { availableTools: ['bash'], excludedTools: ['task'] }, claude: { family: 'claude' } };
  const next = withExcluded(original, ['open_canvas']);
  assert.deepEqual(next, { '*': { availableTools: ['bash'], excludedTools: ['open_canvas'] }, claude: { family: 'claude' } });
  assert.deepEqual(original['*'].excludedTools, ['task']);
  assert.deepEqual(withExcluded(undefined, []), { '*': { excludedTools: [] } });
});

test('Lean preserves unknown exclusions; Full clears all', () => {
  assert.deepEqual(mergePreset(['plugin_future', 'task'], ['task', 'read_agent'], false), ['task', 'read_agent', 'plugin_future']);
  assert.deepEqual(mergePreset(['plugin_future', 'task'], [], true), []);
});

test('ordering is catalog first and unknown names retain original order without duplicates', () => {
  assert.deepEqual(withExcluded(undefined, ['future_b', 'open_canvas', 'future_a', 'task', 'future_b'])['*'].excludedTools, ['task', 'open_canvas', 'future_b', 'future_a']);
});

test('preset recognition ignores ordering but never labels unknown-only state Full', () => {
  const presets = [{ name: 'Lean', excluded: ['task', 'read_agent'] }, { name: 'Full', excluded: [] }];
  assert.equal(activePreset(['read_agent', 'extra', 'task'], presets), 'Lean');
  assert.equal(activePreset(['extra'], presets), undefined);
  assert.equal(activePreset([], presets), 'Full');
});

test('manual checkboxes can re-enable an unknown tool without losing other unknowns', () => {
  assert.deepEqual(manualExcluded(['task', 'future_a', 'future_b'], [...catalog.map(tool => tool.name), 'future_b']), ['future_a']);
});

test('draft applies enabled toggles without losing unknown exclusions', () => {
  assert.deepEqual(draftExcluded(['task', 'future'], { task: true, bash: false }), ['bash', 'future']);
});

test('sort supports groups, token estimates and names with unknown estimates last', () => {
  const tools = [catalog.find(x => x.name === 'open_canvas')!, { ...catalog.find(x => x.name === 'ask_user')!, approxTokens: 1500 }, { ...catalog.find(x => x.name === 'task')!, approxTokens: 4900 }];
  assert.deepEqual(sortTools(tools, 'group').map(x => x.name), ['task', 'ask_user', 'open_canvas']);
  assert.deepEqual(sortTools(tools, 'tokens').map(x => x.name), ['task', 'ask_user', 'open_canvas']);
  assert.deepEqual(sortTools(tools, 'name').map(x => x.name), ['ask_user', 'open_canvas', 'task']);
});
