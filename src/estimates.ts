import type { Tool } from './catalog';

export interface PublicTool { name: string; description: string; inputSchema?: object; tags?: readonly string[]; }
export interface Estimate { tokens: number; source: string; approximate: boolean; }

export function publicDefinition(tool: PublicTool): string | undefined {
  if (!tool.description || !tool.inputSchema) return undefined;
  return `${tool.name}\n${tool.description}\n${JSON.stringify(tool.inputSchema)}`;
}

export async function estimateTool(tool: Tool, publicTools: readonly PublicTool[], countTokens: (text: string) => Thenable<number> | Promise<number>): Promise<Estimate | undefined> {
  if (tool.approxTokens !== undefined) return { tokens: tool.approxTokens, source: 'user estimate · 2026-10-29', approximate: true };
  const matched = publicTools.find(item => item.name === tool.name);
  const definition = matched && publicDefinition(matched);
  if (definition) {
    try {
      const tokens = await countTokens(definition);
      if (Number.isFinite(tokens) && tokens >= 0) return { tokens, source: 'VS Code API description + schema', approximate: true };
    } catch { /* Fall back to the known character count. */ }
  }
  if (tool.approxChars) return { tokens: Math.ceil(tool.approxChars / 4), source: 'known character count ÷ 4', approximate: true };
  return undefined;
}
