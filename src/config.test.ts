import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readSetting, writeSetting, key } from './config';

test('reads global setting instead of merged workspace value', () => {
  const config = { inspect: (_: string) => ({ globalValue: { '*': { excludedTools: ['task'] } }, workspaceValue: { '*': { excludedTools: ['ask_user'] } } }), update: async () => {} };
  assert.deepEqual(readSetting(config).excluded, ['task']);
});

test('writes only wildcard exclusions to global target', async () => {
  let written: unknown;
  const value = { '*': { excludedTools: ['task'], availableTools: ['bash'] }, gpt: { family: 'gpt' } };
  const config = { inspect: (_: string) => ({ globalValue: value }), update: async (name: string, v: unknown, target: number) => { written = { name, v, target }; } };
  await writeSetting(config, ['open_canvas']);
  assert.deepEqual(written, { name: key, v: { '*': { excludedTools: ['open_canvas'], availableTools: ['bash'] }, gpt: { family: 'gpt' } }, target: 1 });
});
