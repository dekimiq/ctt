import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtins, resolvePresets, statusText } from './presets';
import { activePreset } from './core';

test('Lean disables delegation and canvas while keeping questions and history', () => {
  assert.deepEqual(builtins[0].excluded, ['task', 'read_agent', 'write_agent', 'list_agents', 'list_canvas_capabilities', 'open_canvas', 'invoke_canvas_action']);
});

test('status highlights unknown-only state as Custom and warns on allowlist', () => {
  assert.equal(statusText(['future'], builtins, true), '$(warning) $(tools) Custom · 1 off');
  assert.equal(statusText([], builtins, false), '$(tools) Full');
});

test('a saved preset with an unknown tool is not mistaken for a different saved preset', () => {
  const presets = resolvePresets({}, [{ name: 'NoAgents', excluded: ['task'] }, { name: 'NoAgentsPlus', excluded: ['task', 'future'] }]);
  assert.equal(activePreset(['task', 'future'], presets), 'NoAgentsPlus');
});

test('saved presets override configured names but cannot replace Full', () => {
  assert.deepEqual(resolvePresets({ Focus: ['ask_user'], Full: ['task'] }, [{ name: 'Focus', excluded: ['task'] }]).map(p => p.excluded), [builtins[0].excluded, [], ['task']]);
});
