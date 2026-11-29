export type Group = 'shell' | 'files' | 'search' | 'agents' | 'questions' | 'skills' | 'web' | 'mcp' | 'history' | 'canvas' | 'other';
export interface Tool {
  name: string;
  label: string;
  group: Group;
  description: string;
  approxChars?: number;
  approxTokens?: number;
  companions?: string[];
  heavy?: boolean;
  essential?: boolean;
  aliases?: string[];
  notOffered?: boolean;
}

export const groups: Group[] = ['shell', 'files', 'search', 'agents', 'questions', 'skills', 'web', 'mcp', 'history', 'canvas', 'other'];
export const groupLabels: Record<Group, string> = {
  shell: 'Shell', files: 'Files', search: 'Search', agents: 'Subagents', questions: 'Questions', skills: 'Skills', web: 'Web', mcp: 'MCP', history: 'Session history', canvas: 'Canvas', other: 'Other (not in catalog)',
};
// Approximate tool-definition tokens measured by the user on 2026-10-29; model and runtime may change them.
export const catalog: Tool[] = [
  { name: 'bash', approxTokens: 722, label: 'bash / powershell', group: 'shell', essential: true, aliases: ['powershell'], description: 'Runs shell commands for builds, tests and git.' },
  { name: 'list_bash', approxTokens: 86, label: 'list_bash / list_powershell', group: 'shell', aliases: ['list_powershell'], description: 'Lists active shell sessions.' },
  { name: 'read_bash', approxTokens: 225, label: 'read_bash / read_powershell', group: 'shell', aliases: ['read_powershell'], description: 'Reads output from a running or finished shell session.' },
  { name: 'stop_bash', approxTokens: 100, label: 'stop_bash / stop_powershell', group: 'shell', aliases: ['stop_powershell'], description: 'Stops a shell session.' },
  { name: 'write_bash', label: 'write_bash / write_powershell', group: 'shell', aliases: ['write_powershell'], notOffered: true, description: 'Sends input to a shell session.' },
  { name: 'view', approxTokens: 197, label: 'view', group: 'files', essential: true, description: 'Reads files and lists directories.' },
  { name: 'create', approxTokens: 125, label: 'create', group: 'files', essential: true, description: 'Creates files.' },
  { name: 'edit', approxTokens: 217, label: 'edit', group: 'files', essential: true, description: 'Edits files by string replacement.' },
  { name: 'apply_patch', label: 'apply_patch', group: 'files', essential: true, notOffered: true, description: 'Applies patches to files.' },
  { name: 'glob', approxTokens: 124, label: 'glob', group: 'search', description: 'Finds files by pattern.' },
  { name: 'grep', approxTokens: 355, label: 'grep (or rg)', group: 'search', aliases: ['rg'], description: 'Searches text in files.' },
  { name: 'task', approxTokens: 6359, label: 'task', group: 'agents', description: 'Launches subagents; delegation is unavailable when disabled.', approxChars: 19730, companions: ['read_agent', 'write_agent', 'list_agents'], heavy: true },
  { name: 'read_agent', approxTokens: 294, label: 'read_agent', group: 'agents', description: 'Checks status and results of a background agent.', heavy: true },
  { name: 'write_agent', approxTokens: 503, label: 'write_agent', group: 'agents', description: 'Sends follow-up instructions to a running background agent.', heavy: true },
  { name: 'list_agents', approxTokens: 274, label: 'list_agents', group: 'agents', description: 'Lists available subagents.', heavy: true },
  { name: 'ask_user', approxTokens: 1265, label: 'ask_user', group: 'questions', description: 'Asks the user structured questions.', approxChars: 6167 },
  { name: 'skill', approxTokens: 419, label: 'skill', group: 'skills', description: 'Loads an installed skill.' },
  { name: 'web_fetch', approxTokens: 164, label: 'web_fetch', group: 'web', description: 'Fetches a web page.' },
  { name: 'read_resource', approxTokens: 147, label: 'read_resource', group: 'mcp', description: 'Reads an MCP resource.' },
  { name: 'session_store_sql', approxTokens: 1669, label: 'session_store_sql', group: 'history', description: 'Queries session history.', approxChars: 6671 },
  { name: 'list_canvas_capabilities', approxTokens: 137, label: 'list_canvas_capabilities', group: 'canvas', description: 'Lists canvas capabilities.', companions: ['open_canvas', 'invoke_canvas_action'], heavy: true },
  { name: 'open_canvas', approxTokens: 282, label: 'open_canvas', group: 'canvas', description: 'Opens a canvas.', heavy: true },
  { name: 'invoke_canvas_action', approxTokens: 178, label: 'invoke_canvas_action', group: 'canvas', description: 'Invokes canvas actions.', heavy: true },
];
