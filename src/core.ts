import { catalog, groups, type Tool } from './catalog';

export type Overrides = Record<string, unknown>;
export interface Preset { name: string; excluded: string[] }
const known = new Set(catalog.map(tool => tool.name));
const isObject = (value: unknown): value is Overrides => value !== null && typeof value === 'object' && !Array.isArray(value);
export const names = (value: unknown): string[] => Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === 'string' && x.length > 0))] : [];

export function readOverrides(value: unknown): { excluded: string[]; hasAllowlist: boolean } {
  const wildcard = isObject(value) && isObject(value['*']) ? value['*'] : {};
  return { excluded: names(wildcard.excludedTools), hasAllowlist: names(wildcard.availableTools).length > 0 };
}

export function orderedExcluded(excluded: readonly string[]): string[] {
  const values = new Set(excluded);
  return [...catalog.map(tool => tool.name).filter(name => values.has(name)), ...excluded.filter((name, index) => !known.has(name) && excluded.indexOf(name) === index)];
}

export function withExcluded(value: unknown, excluded: readonly string[]): Record<string, any> {
  const base = isObject(value) ? value : {};
  const wildcard = isObject(base['*']) ? base['*'] : {};
  return { ...base, '*': { ...wildcard, excludedTools: orderedExcluded(excluded) } };
}

export function mergePreset(current: readonly string[], preset: readonly string[], full: boolean): string[] {
  return full ? [] : orderedExcluded([...preset, ...current.filter(name => !known.has(name))]);
}

export function activePreset(excluded: readonly string[], presets: readonly Preset[]): string | undefined {
  if (excluded.length === 0) return 'Full';
  const knownExcluded = new Set(excluded.filter(name => known.has(name)));
  const matches = presets.filter(p => p.name !== 'Full').filter(p => {
    const target = new Set(p.excluded.filter(name => known.has(name)));
    return target.size === knownExcluded.size && [...target].every(name => knownExcluded.has(name)) && p.excluded.every(name => known.has(name) || excluded.includes(name));
  });
  return matches.sort((a, b) => b.excluded.length - a.excluded.length)[0]?.name;
}

export function sortTools(tools: readonly Tool[], sortBy: 'group' | 'tokens' | 'name'): Tool[] {
  return [...tools].sort((a, b) => sortBy === 'name'
    ? a.name.localeCompare(b.name)
    : sortBy === 'tokens'
      ? (b.approxTokens ?? -1) - (a.approxTokens ?? -1) || a.name.localeCompare(b.name)
      : groups.indexOf(a.group) - groups.indexOf(b.group) || (b.approxTokens ?? -1) - (a.approxTokens ?? -1) || a.name.localeCompare(b.name));
}

export function draftExcluded(current: readonly string[], enabledChanges: Readonly<Record<string, boolean>>): string[] {
  const disabled = new Set(current);
  for (const [name, enabled] of Object.entries(enabledChanges)) enabled ? disabled.delete(name) : disabled.add(name);
  return orderedExcluded([...disabled]);
}

export function manualExcluded(current: readonly string[], enabled: readonly string[]): string[] {
  const selected = new Set(enabled);
  return orderedExcluded(toolsWithUnknown(current).filter(tool => !selected.has(tool.name)).map(tool => tool.name));
}

export function toolsWithUnknown(excluded: readonly string[]): Tool[] {
  return [...catalog, ...excluded.filter(name => !known.has(name)).map(name => ({ name, label: name, group: 'other' as const, description: 'Tool not in the built-in catalog.' }))];
}
