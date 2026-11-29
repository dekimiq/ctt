export const newChatCommand = 'workbench.action.chat.newChat';

export async function openNewChat(
  commands: { getCommands(filterInternal?: boolean): Thenable<string[]>; executeCommand(id: string): Thenable<unknown> },
): Promise<boolean> {
  try {
    if (!(await commands.getCommands(true)).includes(newChatCommand)) return false;
    await commands.executeCommand(newChatCommand);
    return true;
  } catch {
    return false;
  }
}
