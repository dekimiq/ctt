import { readOverrides, withExcluded } from './core';

export const key = 'chat.agentHost.copilot.modelCapabilityOverrides';
export interface ConfigurationPort {
  inspect(name: string): { globalValue?: unknown } | undefined;
  update(name: string, value: unknown, target: number): Thenable<void> | Promise<void>;
}

export function readSetting(config: ConfigurationPort): ReturnType<typeof readOverrides> {
  return readOverrides(config.inspect(key)?.globalValue);
}

export async function writeSetting(config: ConfigurationPort, excluded: readonly string[]): Promise<void> {
  const value = config.inspect(key)?.globalValue;
  await config.update(key, withExcluded(value, excluded), 1);
}
