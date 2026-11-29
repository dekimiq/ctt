import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openNewChat } from './newChat';

test('new-chat action invokes the installed VS Code command when present', async () => {
  const executed: string[] = [];
  assert.equal(await openNewChat({ getCommands: async () => ['workbench.action.chat.newChat'], executeCommand: async id => { executed.push(id); return undefined; } }), true);
  assert.deepEqual(executed, ['workbench.action.chat.newChat']);
});

test('missing or failing new-chat command returns false without invoking another command', async () => {
  let invoked = false;
  assert.equal(await openNewChat({ getCommands: async () => [], executeCommand: async () => { invoked = true; return undefined; } }), false);
  assert.equal(invoked, false);
  assert.equal(await openNewChat({ getCommands: async () => ['workbench.action.chat.newChat'], executeCommand: async () => { throw Error('command failed'); } }), false);
});
