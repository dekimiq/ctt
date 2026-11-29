export type Group = 'agents' | 'questions' | 'history' | 'canvas' | 'other';
export interface Tool {
  name: string;
  label: string;
  group: Group;
  description: string;
  approxChars?: number;
  approxTokens?: number;
  companions?: string[];
  heavy?: boolean;
}

export const groups: Group[] = ['agents', 'questions', 'history', 'canvas', 'other'];
export const groupLabels: Record<Group, string> = {
  agents: 'Subagents', questions: 'Questions', history: 'Session history', canvas: 'Canvas', other: 'Other (not in catalog)',
};
export const catalog: Tool[] = [
  { name: 'task', label: 'task', group: 'agents', description: 'Launches subagents; delegation is unavailable when disabled.', approxChars: 19730, approxTokens: 9000, companions: ['read_agent', 'write_agent', 'list_agents'], heavy: true },
  { name: 'read_agent', label: 'read_agent', group: 'agents', description: 'Reads subagent details.', heavy: true },
  { name: 'write_agent', label: 'write_agent', group: 'agents', description: 'Writes subagent definitions.', heavy: true },
  { name: 'list_agents', label: 'list_agents', group: 'agents', description: 'Lists available subagents.', heavy: true },
  { name: 'ask_user', label: 'ask_user', group: 'questions', description: 'Asks the user structured questions.', approxChars: 6167 },
  { name: 'session_store_sql', label: 'session_store_sql', group: 'history', description: 'Queries session history.', approxChars: 6671 },
  { name: 'list_canvas_capabilities', label: 'list_canvas_capabilities', group: 'canvas', description: 'Lists canvas capabilities.', companions: ['open_canvas', 'invoke_canvas_action'], heavy: true },
  { name: 'open_canvas', label: 'open_canvas', group: 'canvas', description: 'Opens a canvas.', heavy: true },
  { name: 'invoke_canvas_action', label: 'invoke_canvas_action', group: 'canvas', description: 'Invokes canvas actions.', heavy: true },
];
