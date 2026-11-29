import { catalog } from './catalog';
import { activePreset, names, type Preset } from './core';

export const builtins: Preset[] = [
  { name: 'Lean', excluded: catalog.filter(tool => tool.heavy).map(tool => tool.name) },
  { name: 'Full', excluded: [] },
];

export function resolvePresets(configured: unknown, saved: unknown): Preset[] {
  const presets = new Map<string, Preset>();
  if (configured && typeof configured === 'object' && !Array.isArray(configured)) {
    for (const [name, excluded] of Object.entries(configured)) {
      if (name.trim() && !['Lean', 'Full'].includes(name) && Array.isArray(excluded)) presets.set(name, { name, excluded: names(excluded) });
    }
  }
  if (Array.isArray(saved)) for (const value of saved) {
    if (value && typeof value.name === 'string' && value.name.trim() && !['Lean', 'Full'].includes(value.name) && Array.isArray(value.excluded)) {
      presets.set(value.name, { name: value.name, excluded: names(value.excluded) });
    }
  }
  return [...builtins, ...presets.values()];
}

export function statusText(excluded: string[], presets: Preset[], hasAllowlist: boolean): string {
  const selected = activePreset(excluded, presets) ?? 'Custom';
  return `${hasAllowlist ? '$(warning) ' : ''}$(tools) ${selected}${excluded.length ? ` · ${excluded.length} off` : ''}`;
}
