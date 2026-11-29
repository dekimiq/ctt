import * as vscode from 'vscode';
import { catalog, groupLabels, groups, type Tool } from './catalog';
import { readSetting, writeSetting, key } from './config';
import { activePreset, mergePreset, names, orderedExcluded, sortTools, toolsWithUnknown, type Preset } from './core';
import { builtins, resolvePresets, statusText } from './presets';

type PickerItem = vscode.QuickPickItem & ({ actionKind: 'preset'; preset: Preset } | { actionKind: 'action'; action: 'customize' | 'save' | 'delete' } | { actionKind: 'separator' });
const stateKey = 'savedPresets';

export function activate(context: vscode.ExtensionContext): void {
  const log = vscode.window.createOutputChannel('Copilot Tool Toggle');
  const bar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right);
  bar.command = 'copilotToolToggle.pickPreset';
  context.subscriptions.push(log, bar);
  const config = () => vscode.workspace.getConfiguration();
  const preferences = () => vscode.workspace.getConfiguration('copilotToolToggle');
  const saved = () => context.globalState.get<Preset[]>(stateKey, []);
  const presets = () => resolvePresets(preferences().get('presets'), saved());
  const snapshot = () => readSetting(config());
  const error = (cause: unknown) => {
    log.appendLine(`Failed: ${cause instanceof Error ? cause.message : String(cause)}`);
    void vscode.window.showErrorMessage('Copilot Tool Toggle: unable to update tools. See output for details.');
  };
  const refresh = () => {
    try {
      const { excluded, hasAllowlist } = snapshot();
      bar.text = statusText(excluded, presets(), hasAllowlist);
      const estimated = catalog.filter(tool => excluded.includes(tool.name) && tool.approxTokens).reduce((total, tool) => total + (tool.approxTokens ?? 0), 0);
      bar.tooltip = `${hasAllowlist ? 'Warning: availableTools is set; excludedTools may not take effect.\n' : ''}Disabled: ${excluded.join(', ') || 'none'}${estimated ? `\nEstimated tool-definition tokens: ~${estimated} (partial)` : ''}`;
      preferences().get<boolean>('showStatusBar', true) ? bar.show() : bar.hide();
      log.appendLine(`Read ${excluded.length} excluded tool names${hasAllowlist ? '; availableTools present' : ''}.`);
    } catch (cause) { error(cause); }
  };
  const apply = async (excluded: string[]) => {
    try {
      await writeSetting(config(), excluded);
      log.appendLine(`Wrote ${excluded.length} excluded tool names to global configuration.`);
      refresh();
      const answer = await vscode.window.showInformationMessage(`Disabled tools updated (${excluded.length} off). Start a new Copilot session for it to take effect.`, 'Open settings.json');
      if (answer) await vscode.commands.executeCommand('copilotToolToggle.openSettingsJson');
    } catch (cause) { error(cause); }
  };
  const applyPreset = async (name: string) => {
    const preset = presets().find(item => item.name === name);
    if (!preset) { void vscode.window.showWarningMessage(`Unknown Copilot Tool Toggle preset: ${name}`); return; }
    await apply(mergePreset(snapshot().excluded, preset.excluded, preset.name === 'Full'));
  };
  const openSettings = () => vscode.commands.executeCommand('workbench.action.openSettingsJson');
  const save = async () => {
    const name = await vscode.window.showInputBox({ prompt: 'Name this tool preset', validateInput: value => !value.trim() ? 'Enter a name' : ['Lean', 'Full'].includes(value.trim()) ? 'Built-in preset name is reserved' : undefined });
    if (name === undefined) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    if (presets().some(preset => preset.name === trimmed)) {
      const confirmation = await vscode.window.showWarningMessage(`Replace preset ${trimmed}?`, { modal: true }, 'Replace');
      if (confirmation !== 'Replace') return;
    }
    const updated = [...saved().filter(preset => preset.name !== trimmed), { name: trimmed, excluded: snapshot().excluded }];
    await context.globalState.update(stateKey, updated);
    refresh();
  };
  const remove = async () => {
    const current = saved();
    const choice = await vscode.window.showQuickPick(current.map(preset => preset.name), { placeHolder: 'Delete a saved preset (settings-defined presets are read-only here)' });
    if (!choice) return;
    const confirmation = await vscode.window.showWarningMessage(`Delete preset ${choice}?`, { modal: true }, 'Delete');
    if (confirmation !== 'Delete') return;
    await context.globalState.update(stateKey, current.filter(preset => preset.name !== choice));
    refresh();
  };
  const pickPreset = async () => {
    const { excluded } = snapshot();
    const current = activePreset(excluded, presets());
    const choices: PickerItem[] = presets().map(preset => ({ actionKind: 'preset', preset, label: `${current === preset.name ? '$(check) ' : ''}${preset.name}`, description: `${preset.excluded.length} off`, detail: preset.excluded.join(', ') || 'All user-configurable tools enabled' }));
    choices.push({ actionKind: 'separator', label: 'Actions', kind: vscode.QuickPickItemKind.Separator });
    choices.push({ actionKind: 'action', action: 'customize', label: '$(settings-gear) Customize tools…' }, { actionKind: 'action', action: 'save', label: '$(save) Save current as preset…' });
    if (saved().length) choices.push({ actionKind: 'action', action: 'delete', label: '$(trash) Delete preset…' });
    const choice = await vscode.window.showQuickPick(choices, { placeHolder: 'Choose Copilot tool preset' });
    if (!choice || choice.actionKind === 'separator') return;
    if (choice.actionKind === 'preset') await applyPreset(choice.preset.name);
    else if (choice.action === 'customize') await customize();
    else if (choice.action === 'save') await save();
    else await remove();
  };
  const customize = async () => {
    const { excluded } = snapshot();
    const disabled = new Set(excluded);
    const order = preferences().get<'group' | 'tokens' | 'name'>('sortBy', 'group');
    const all = toolsWithUnknown(excluded);
    const items: (vscode.QuickPickItem & { tool?: Tool })[] = [];
    if (order === 'group') {
      for (const group of groups) {
        const tools = sortTools(all.filter(tool => tool.group === group), 'group');
        if (tools.length) items.push({ label: groupLabels[group], kind: vscode.QuickPickItemKind.Separator }, ...tools.map(tool => toolItem(tool)));
      }
    } else items.push(...sortTools(all, order).map(tool => toolItem(tool)));
    function toolItem(tool: Tool): vscode.QuickPickItem & { tool: Tool } {
      return { label: tool.label, description: tool.approxTokens ? `~${Math.round(tool.approxTokens / 1000)}k tokens` : '', detail: tool.description, tool };
    }
    const pick = vscode.window.createQuickPick<typeof items[number]>();
    pick.items = items;
    pick.canSelectMany = true;
    pick.title = 'Checked = enabled. Applies to new Copilot sessions.';
    pick.selectedItems = items.filter(item => item.tool && !disabled.has(item.tool.name));
    let previous = new Set(pick.selectedItems.map(item => item.tool!.name));
    let prompted = false;
    pick.onDidChangeSelection(selection => {
      const next = new Set(selection.filter(item => item.tool).map(item => item.tool!.name));
      if (!prompted && previous.has('task') && !next.has('task')) {
        prompted = true;
        void vscode.window.showInformationMessage('Also disable read_agent, write_agent and list_agents?', 'Disable companions').then(answer => {
          if (answer === 'Disable companions') pick.selectedItems = pick.selectedItems.filter(item => !['read_agent', 'write_agent', 'list_agents'].includes(item.tool?.name ?? ''));
        });
      }
      previous = next;
    });
    pick.onDidAccept(() => {
      const enabled = new Set(pick.selectedItems.filter(item => item.tool).map(item => item.tool!.name));
      const result = orderedExcluded(all.filter(tool => !enabled.has(tool.name)).map(tool => tool.name));
      pick.hide();
      void apply(result);
    });
    pick.onDidHide(() => pick.dispose());
    pick.show();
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
