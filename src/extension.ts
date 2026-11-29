import * as vscode from 'vscode';
import { randomBytes } from 'node:crypto';
import { catalog } from './catalog';
import { readSetting, writeSetting, key } from './config';
import { activePreset, draftExcluded, mergePreset, sortTools, toolsWithUnknown, type Preset } from './core';
import { renderEditor } from './editor';
import { estimateTool, type Estimate } from './estimates';
import { openNewChat } from './newChat';
import { builtins, resolvePresets, statusText } from './presets';

type PickerItem = vscode.QuickPickItem & ({ actionKind: 'preset'; preset: Preset } | { actionKind: 'action'; action: 'customize' } | { actionKind: 'separator' });
const stateKey = 'savedPresets';
const newChatReminderKey = 'newChatReminderShown';

export function activate(context: vscode.ExtensionContext): void {
  const log = vscode.window.createOutputChannel('Copilot Tool Toggle');
  const bar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right);
  bar.command = 'copilotToolToggle.pickPreset';
  context.subscriptions.push(log, bar);
  const config = () => vscode.workspace.getConfiguration();
  const preferences = () => vscode.workspace.getConfiguration('copilotToolToggle');
  const saved = () => context.globalState.get<Preset[]>(stateKey, []);
  const presets = () => resolvePresets(preferences().get('presets'), saved());
  let editor: vscode.WebviewPanel | undefined;
  let estimateCache: Record<string, Estimate> = {};
  let estimatePending: Promise<void> | undefined;
  const snapshot = () => readSetting(config());
  const error = (cause: unknown) => {
    log.appendLine(`Failed: ${cause instanceof Error ? cause.message : String(cause)}`);
    void vscode.window.showErrorMessage('Copilot Tool Toggle: unable to update tools. See output for details.');
  };
  const remindOnce = async () => {
    if (context.globalState.get<boolean>(newChatReminderKey, false)) return;
    await context.globalState.update(newChatReminderKey, true);
    void vscode.window.showInformationMessage('Tool changes affect only chats created afterward, even if an older chat is empty. Press + (New Chat) to use them.', 'Got it', "Don't show again");
  };
  const refresh = () => {
    try {
      const { excluded, hasAllowlist } = snapshot();
      bar.text = statusText(excluded, presets(), hasAllowlist);
      bar.tooltip = `${hasAllowlist ? 'Warning: availableTools is set; exclusions may not take effect.\n' : ''}Disabled: ${excluded.join(', ') || 'none'}\nApplies to new chats only; existing chats keep their original tools.`;
      preferences().get<boolean>('showStatusBar', true) ? bar.show() : bar.hide();
      log.appendLine(`Read ${excluded.length} excluded tool names${hasAllowlist ? '; availableTools present' : ''}.`);
    } catch (cause) { error(cause); }
  };
  const apply = async (excluded: string[]) => {
    try {
      await writeSetting(config(), excluded);
      log.appendLine(`Wrote ${excluded.length} excluded tool names to global configuration.`);
      refresh();
      await remindOnce();
      return true;
    } catch (cause) { error(cause); return false; }
  };
  const applyPreset = async (name: string) => {
    const preset = presets().find(item => item.name === name);
    if (!preset) { void vscode.window.showWarningMessage(`Unknown Copilot Tool Toggle preset: ${name}`); return; }
    if (await apply(mergePreset(snapshot().excluded, preset.excluded, preset.name === 'Full'))) {
      vscode.window.setStatusBarMessage(`CTT: ${name} applied · new chats only`, 5000);
    }
  };
  const openSettings = () => vscode.commands.executeCommand('workbench.action.openSettingsJson');
  const save = async (excluded: string[]) => {
    const name = await vscode.window.showInputBox({ prompt: 'Name this tool preset', validateInput: value => !value.trim() ? 'Enter a name' : ['Lean', 'Full'].includes(value.trim()) ? 'Built-in preset name is reserved' : undefined });
    if (name === undefined) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    if (presets().some(preset => preset.name === trimmed)) {
      const confirmation = await vscode.window.showWarningMessage(`Replace preset ${trimmed}?`, { modal: true }, 'Replace');
      if (confirmation !== 'Replace') return;
    }
    await context.globalState.update(stateKey, [...saved().filter(preset => preset.name !== trimmed), { name: trimmed, excluded }]);
    refresh();
  };
  const remove = async () => {
    const current = saved();
    const choice = await vscode.window.showQuickPick(current.map(preset => preset.name), { placeHolder: 'Delete a saved preset' });
    if (!choice) return;
    const confirmation = await vscode.window.showWarningMessage(`Delete preset ${choice}?`, { modal: true }, 'Delete');
    if (confirmation !== 'Delete') return;
    await context.globalState.update(stateKey, current.filter(preset => preset.name !== choice));
    refresh();
  };
  const computeEstimates = async () => {
    let model: vscode.LanguageModelChat | undefined;
    try { model = (await vscode.lm.selectChatModels())[0]; }
    catch (cause) { log.appendLine(`Model tokenization unavailable; using character fallback: ${cause instanceof Error ? cause.message : String(cause)}`); }
    const publicTools = vscode.lm.tools;
    log.appendLine(`Estimating tool text with ${model ? 'a VS Code language model' : 'character fallback'}; ${publicTools.length} publicly registered tools visible.`);
    const results = await Promise.all(catalog.map(async tool => [tool.name, await estimateTool(tool, publicTools, text => model ? model.countTokens(text) : Promise.reject(new Error('No model')))] as const));
    estimateCache = Object.fromEntries(results.filter((entry): entry is readonly [string, Estimate] => entry[1] !== undefined));
    for (const tool of catalog) log.appendLine(`Estimate ${tool.name}: ${estimateCache[tool.name] ? `~${estimateCache[tool.name].tokens} tokens (${estimateCache[tool.name].source})` : 'unavailable'}`);
  };
  const loadEstimates = () => estimatePending ??= computeEstimates().catch(cause => {
    log.appendLine(`Token estimates unavailable: ${cause instanceof Error ? cause.message : String(cause)}`);
    estimatePending = undefined;
  });
  const repaint = () => {
    if (!editor) return;
    const { excluded, hasAllowlist } = snapshot();
    const sortBy = preferences().get<'group' | 'tokens' | 'name'>('sortBy', 'group');
    const tools = sortTools(toolsWithUnknown(excluded).map(tool => ({ ...tool, approxTokens: estimateCache[tool.name]?.tokens })), sortBy);
    editor.webview.html = renderEditor({ tools, excluded, estimates: estimateCache, allowlist: hasAllowlist }, randomBytes(16).toString('hex'));
  };
  const customize = async () => {
    if (editor) { editor.reveal(); return; }
    editor = vscode.window.createWebviewPanel('copilotToolToggle.editor', 'Copilot Tool Toggle', vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true });
    editor.onDidDispose(() => { editor = undefined; });
    editor.webview.onDidReceiveMessage(async message => {
      if (message?.type !== 'apply' && message?.type !== 'save' && message?.type !== 'delete' && message?.type !== 'newChat') return;
      if (message.type === 'newChat') {
        if (!(await openNewChat(vscode.commands))) void vscode.window.showWarningMessage('Unable to open a new chat automatically. Press + (New Chat) in the Chat view.');
        return;
      }
      if (message.type === 'delete') { await remove(); return; }
      if (!message.changes || typeof message.changes !== 'object' || Array.isArray(message.changes)) return;
      const allowed = new Set(toolsWithUnknown(snapshot().excluded).map(tool => tool.name));
      const changes: Record<string, boolean> = {};
      for (const [name, value] of Object.entries(message.changes)) {
        if (!allowed.has(name) || typeof value !== 'boolean') return;
        changes[name] = value;
      }
      const excluded = message.resetToFull === true ? draftExcluded([], changes) : draftExcluded(snapshot().excluded, changes);
      if (message.type === 'save') { await save(excluded); return; }
      const essential = catalog.filter(tool => tool.essential && changes[tool.name] === false).map(tool => tool.name);
      if (essential.length) {
        const answer = await vscode.window.showWarningMessage(`Disabling ${essential.join(', ')} may prevent the agent from reading or editing code. Continue?`, { modal: true }, 'Disable anyway');
        if (answer !== 'Disable anyway') return;
      }
      if (changes.task === false && ['read_agent', 'write_agent', 'list_agents'].some(name => !excluded.includes(name))) {
        const answer = await vscode.window.showInformationMessage('Also disable read_agent, write_agent and list_agents?', 'Disable companions', 'Keep enabled');
        if (answer === 'Disable companions') excluded.push('read_agent', 'write_agent', 'list_agents');
      }
      if (await apply(excluded)) await editor?.webview.postMessage({ type: 'applied' });
    });
    repaint();
    await loadEstimates();
    repaint();
  };
  const pickPreset = async () => {
    const { excluded } = snapshot();
    const current = activePreset(excluded, presets());
    const choices: PickerItem[] = presets().map(preset => ({ actionKind: 'preset', preset, label: `${current === preset.name ? '$(check) ' : ''}${preset.name}`, description: `${preset.excluded.length} off`, detail: preset.excluded.join(', ') || 'All user-configurable tools enabled' }));
    choices.push({ actionKind: 'separator', label: 'Actions', kind: vscode.QuickPickItemKind.Separator });
    choices.push({ actionKind: 'action', action: 'customize', label: '$(settings-gear) Customize presets…' });
    const choice = await vscode.window.showQuickPick(choices, { placeHolder: 'Choose Copilot tool preset' });
    if (!choice || choice.actionKind === 'separator') return;
    if (choice.actionKind === 'preset') await applyPreset(choice.preset.name);
    else await customize();
  };
  const addCustomTool = async () => {
    const name = await vscode.window.showInputBox({ prompt: 'Enter the Copilot runtime tool name to disable', validateInput: input => !input.trim() ? 'Enter a tool name' : /\s/.test(input.trim()) ? 'Tool names cannot contain whitespace' : undefined });
    if (!name?.trim()) return;
    const tool = name.trim();
    const excluded = snapshot().excluded;
    if (excluded.includes(tool)) { void vscode.window.showInformationMessage(`${tool} is already disabled.`); return; }
    await apply([...excluded, tool]);
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('copilotToolToggle.pickPreset', pickPreset),
    vscode.commands.registerCommand('copilotToolToggle.customize', customize),
    vscode.commands.registerCommand('copilotToolToggle.applyPreset', applyPreset),
    vscode.commands.registerCommand('copilotToolToggle.addCustomTool', addCustomTool),
    vscode.commands.registerCommand('copilotToolToggle.openSettingsJson', openSettings),
    vscode.workspace.onDidChangeConfiguration(event => { if (event.affectsConfiguration(key) || event.affectsConfiguration('copilotToolToggle')) refresh(); }),
  );
  refresh();
}

export function deactivate(): void {}
