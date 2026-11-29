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
export const catalog: Tool[] = [
  { name: 'bash', label: 'bash / powershell', group: 'shell', essential: true, aliases: ['powershell'], description: 'Runs shell commands for builds, tests and git.' },
  { name: 'list_bash', label: 'list_bash / list_powershell', group: 'shell', aliases: ['list_powershell'], description: 'Lists active shell sessions.' },
  { name: 'read_bash', label: 'read_bash / read_powershell', group: 'shell', aliases: ['read_powershell'], description: 'Reads output from a running or finished shell session.' },
  { name: 'stop_bash', label: 'stop_bash / stop_powershell', group: 'shell', aliases: ['stop_powershell'], description: 'Stops a shell session.' },
  { name: 'write_bash', label: 'write_bash / write_powershell', group: 'shell', aliases: ['write_powershell'], notOffered: true, description: 'Sends input to a shell session.' },
  { name: 'view', label: 'view', group: 'files', essential: true, description: 'Reads files and lists directories.' },
  { name: 'create', label: 'create', group: 'files', essential: true, description: 'Creates files.' },
  { name: 'edit', label: 'edit', group: 'files', essential: true, description: 'Edits files by string replacement.' },
  { name: 'apply_patch', label: 'apply_patch', group: 'files', essential: true, notOffered: true, description: 'Applies patches to files.' },
  { name: 'glob', label: 'glob', group: 'search', description: 'Finds files by pattern.' },
  { name: 'grep', label: 'grep (or rg)', group: 'search', aliases: ['rg'], description: 'Searches text in files.' },
  { name: 'task', label: 'task', group: 'agents', description: 'Launches subagents; delegation is unavailable when disabled.', approxChars: 19730, companions: ['read_agent', 'write_agent', 'list_agents'], heavy: true },
  { name: 'read_agent', label: 'read_agent', group: 'agents', description: 'Checks status and results of a background agent.', heavy: true },
  { name: 'write_agent', label: 'write_agent', group: 'agents', description: 'Sends follow-up instructions to a running background agent.', heavy: true },
  { name: 'list_agents', label: 'list_agents', group: 'agents', description: 'Lists available subagents.', heavy: true },
  { name: 'ask_user', label: 'ask_user', group: 'questions', description: 'Asks the user structured questions.', approxChars: 6167 },
  { name: 'skill', label: 'skill', group: 'skills', description: 'Loads an installed skill.' },
  { name: 'web_fetch', label: 'web_fetch', group: 'web', description: 'Fetches a web page.' },
  { name: 'read_resource', label: 'read_resource', group: 'mcp', description: 'Reads an MCP resource.' },
  { name: 'session_store_sql', label: 'session_store_sql', group: 'history', description: 'Queries session history.', approxChars: 6671 },
  { name: 'list_canvas_capabilities', label: 'list_canvas_capabilities', group: 'canvas', description: 'Lists canvas capabilities.', companions: ['open_canvas', 'invoke_canvas_action'], heavy: true },
  { name: 'open_canvas', label: 'open_canvas', group: 'canvas', description: 'Opens a canvas.', heavy: true },
  { name: 'invoke_canvas_action', label: 'invoke_canvas_action', group: 'canvas', description: 'Invokes canvas actions.', heavy: true },
];
