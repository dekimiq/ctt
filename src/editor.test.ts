import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderEditor } from './editor';
import { catalog } from './catalog';

test('editor escapes untrusted tool names and labels and renders enabled switches', () => {
  const html = renderEditor({ tools: [...catalog.slice(0, 1), { name: '<script>x</script>', label: '<unsafe>', group: 'other', description: 'x' }], excluded: ['bash'], estimates: {}, allowlist: false });
  assert.ok(!html.includes('<script>x</script>'));
  assert.match(html, /type="checkbox"/);
  assert.match(html, /<\/html>/);
  assert.match(html, /&lt;unsafe&gt;/);
});

test('editor actions use clear labels without trailing ellipses', () => {
  const html = renderEditor({ tools: [], excluded: [], estimates: {}, allowlist: false });
  assert.match(html, />Save as preset<\/button>/);
  assert.match(html, />Delete preset<\/button>/);
  assert.doesNotMatch(html, /(?:Save as preset|Delete preset)…/);
});

test('tools absent from measured runtime are visible but cannot be toggled', () => {
  const tools = ['write_bash', 'apply_patch', 'bash', 'create'].map(name => catalog.find(tool => tool.name === name)!);
  const html = renderEditor({ tools, excluded: ['write_bash'], estimates: {}, allowlist: false });
  for (const name of ['write_bash', 'apply_patch']) {
    assert.match(html, new RegExp(`class="tool[^\"]*unavailable[^\"]*"[^>]*>[\\s\\S]*?<strong>[^<]*${name}[^<]*<\\/strong>[\\s\\S]*?Not offered in this configuration`));
    assert.doesNotMatch(html, new RegExp(`data-name="${name}"`));
  }
  for (const name of ['bash', 'create']) assert.match(html, new RegExp(`data-name="${name}"`));
});

test('editor explains new-chat boundary and offers a new chat action', () => {
  const html = renderEditor({ tools: [], excluded: [], estimates: {}, allowlist: false });
  assert.match(html, /Changes apply to new chats only\./);
  assert.match(html, /id="new-chat"[^>]*>New chat<\/button>/);
  assert.match(html, /type:'newChat'/);
  assert.match(html, /Applied · new chats only/);
});

test('editor marks character estimates as approximate and unknowns unavailable', () => {
  const html = renderEditor({ tools: [catalog.find(tool => tool.name === 'task')!, catalog.find(tool => tool.name === 'view')!], excluded: [], estimates: { task: { tokens: 4933, source: 'known character count ÷ 4', approximate: true } }, allowlist: true });
  assert.match(html, /~4,933 tokens/);
  assert.match(html, /Estimate unavailable/);
  assert.match(html, /availableTools/);
});
