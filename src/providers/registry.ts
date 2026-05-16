/**
 * Provider registry — discover, register, and retrieve providers.
 */
import type { AgentProvider, ProviderMeta, ProviderModel, ProviderStatus } from './types.js';

const providers = new Map<string, AgentProvider>();

export function registerProvider(provider: AgentProvider): void {
  providers.set(provider.type, provider);
}

export function getProvider(type: string): AgentProvider | undefined {
  return providers.get(type);
}

export function requireProvider(type: string): AgentProvider {
  const p = providers.get(type);
  if (!p) throw new Error(`Unknown provider: ${type}. Available: ${[...providers.keys()].join(', ')}`);
  return p;
}

export function listProviders(): AgentProvider[] {
  return [...providers.values()];
}

/** List providers with their current availability status */
export async function listProvidersWithStatus(): Promise<Array<ProviderMeta & { status: ProviderStatus }>> {
  const results: Array<ProviderMeta & { status: ProviderStatus }> = [];
  for (const p of providers.values()) {
    const status = await p.checkStatus().catch(() => ({ available: false, message: 'Check failed' }));
    results.push({ ...p.meta, status });
  }
  return results;
}

/** List models for a specific provider */
export async function listProviderModels(type: string): Promise<ProviderModel[]> {
  const p = getProvider(type);
  if (!p) return [];
  return p.listModels();
}

/** Default provider type when none specified in agent.yaml */
export const DEFAULT_PROVIDER = 'claude';
