import { groupLabels, groups, type Tool } from './catalog';
import type { Estimate } from './estimates';

export interface EditorData { tools: Tool[]; excluded: string[]; estimates: Record<string, Estimate>; allowlist: boolean; }
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export function renderEditor(data: EditorData, nonce = 'test'): string {
  const disabled = new Set(data.excluded);
  const sections = groups.map(group => {
    const tools = data.tools.filter(tool => tool.group === group);
    if (!tools.length) return '';
    return `<section><h2>${escape(groupLabels[group])}</h2>${tools.map(tool => {
      const estimate = data.estimates[tool.name];
      const tokens = estimate ? `~${estimate.tokens.toLocaleString('en-US')} tokens · ${escape(estimate.source)}` : 'Estimate unavailable';
      return `<div class="tool"><div><strong>${escape(tool.label)}</strong>${tool.essential ? ' <span class="tag">Essential</span>' : ''}<p>${escape(tool.description)}</p><small>${tokens}</small></div><label class="switch"><input type="checkbox" data-name="${escape(tool.name)}" ${disabled.has(tool.name) ? '' : 'checked'} aria-label="Enable ${escape(tool.name)}"><span class="slider"></span></label></div>`;
    }).join('')}</section>`;
  }).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';"><meta name="viewport" content="width=device-width, initial-scale=1"><style nonce="${nonce}">
    body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); background: var(--vscode-editor-background); max-width: 900px; padding: 24px; margin: auto; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 16px; position: sticky; top: 0; background: var(--vscode-editor-background); padding: 10px 0 16px; border-bottom: 1px solid var(--vscode-panel-border); z-index: 1; }
    h1 { font-size: 1.4em; margin: 0 0 6px; } h2 { font-size: 1em; font-weight: 700; color: var(--vscode-foreground); background: var(--vscode-sideBarSectionHeader-background, var(--vscode-editorWidget-background)); border: 1px solid var(--vscode-panel-border); border-radius: 5px; padding: 9px 12px; margin: 28px 0 4px; }
    .tool { display:flex; justify-content:space-between; gap:20px; align-items:center; padding:12px; border-bottom:1px solid var(--vscode-panel-border); }
    .tool:hover { background: var(--vscode-list-hoverBackground); } .tool strong { font-weight: 600; } p { margin: 4px 0; color: var(--vscode-descriptionForeground); } small { color: var(--vscode-descriptionForeground); } .tag { color:var(--vscode-editorWarning-foreground); font-size: .8em; }
    button { background:var(--vscode-button-background); color:var(--vscode-button-foreground); border:1px solid transparent; border-radius:5px; padding:7px 12px; font:inherit; cursor:pointer; transition:background-color .15s, border-color .15s; }
    button:hover { background:var(--vscode-button-hoverBackground); } button.secondary { background:var(--vscode-button-secondaryBackground); color:var(--vscode-button-secondaryForeground); border-color:var(--vscode-contrastBorder, var(--vscode-input-border, var(--vscode-panel-border))); }
    button.secondary:hover { background:var(--vscode-button-secondaryHoverBackground, var(--vscode-list-hoverBackground)); border-color:var(--vscode-focusBorder); } button:focus-visible { outline:2px solid var(--vscode-focusBorder); outline-offset:2px; }
    button:disabled { opacity:.55; cursor:default; } .actions { display:flex; gap:8px; flex-wrap:wrap; } .warning { color:var(--vscode-editorWarning-foreground); }
    .switch { position:relative; width:28px; height:16px; flex:none; } .switch input { opacity:0; width:100%; height:100%; position:absolute; cursor:pointer; z-index:1; margin:0; }
    .slider { display:block; width:28px; height:16px; border-radius:8px; background:var(--vscode-input-border, var(--vscode-descriptionForeground)); transition:background-color .15s; } .slider:before { content:''; display:block; width:12px; height:12px; background:var(--vscode-button-foreground); border-radius:50%; position:relative; left:2px; top:2px; transition:left .15s; }
    .switch:hover .slider { box-shadow:0 0 0 2px var(--vscode-list-hoverBackground); } .switch input:checked + .slider { background:var(--vscode-button-background); } .switch input:checked + .slider:before { left:14px; } .switch input:focus-visible + .slider { outline:2px solid var(--vscode-focusBorder); outline-offset:2px; }
    </style></head><body><header><div><h1>Copilot Tool Toggle</h1><div id="state" role="status">Changes not applied</div></div><div class="actions"><button id="apply">Apply</button><button id="save" class="secondary">Save as preset</button><button id="reset" class="secondary">Reset</button><button id="delete" class="secondary">Delete preset</button></div></header>
    ${data.allowlist ? '<p class="warning">Warning: availableTools is set; excludedTools may not take effect.</p>' : ''}
    <p>On = enabled. Changes are saved only when you click Apply. Saving a preset does not apply it. Estimates cover available tool description and schema text, not the full request overhead, and may differ from Agent Debug Logs.</p>${sections}
    <script nonce="${nonce}">const vscode=acquireVsCodeApi();const inputs=[...document.querySelectorAll('input[data-name]')];const initial=Object.fromEntries(inputs.map(input=>[input.dataset.name,input.checked]));function changes(){return Object.fromEntries(inputs.filter(input=>input.checked!==initial[input.dataset.name]).map(input=>[input.dataset.name,input.checked]));}function update(){document.getElementById('state').textContent=Object.keys(changes()).length?'Unsaved changes':'No unsaved changes';}inputs.forEach(input=>input.addEventListener('change',update));document.getElementById('apply').addEventListener('click',()=>vscode.postMessage({type:'apply',changes:changes()}));document.getElementById('save').addEventListener('click',()=>vscode.postMessage({type:'save',changes:changes()}));document.getElementById('delete').addEventListener('click',()=>vscode.postMessage({type:'delete'}));document.getElementById('reset').addEventListener('click',()=>{inputs.forEach(input=>input.checked=initial[input.dataset.name]);update();});window.addEventListener('message',event=>{if(event.data?.type==='applied'){inputs.forEach(input=>initial[input.dataset.name]=input.checked);update();}if(event.data?.type==='error')document.getElementById('state').textContent=event.data.message;});update();</script></body></html>`;
}
