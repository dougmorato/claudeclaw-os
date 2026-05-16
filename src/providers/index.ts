/**
 * Provider barrel — registers all built-in providers on import.
 */
import { registerProvider } from './registry.js';
import { claudeProvider } from './claude.js';
import { codexProvider } from './codex.js';
import { copilotProvider } from './copilot.js';
import { openCodeProvider } from './opencode.js';
import { anthropicApiProvider, openaiApiProvider, geminiApiProvider } from './api-provider.js';

// Register all built-in providers
registerProvider(claudeProvider);
registerProvider(codexProvider);
registerProvider(copilotProvider);
registerProvider(openCodeProvider);
registerProvider(anthropicApiProvider);
registerProvider(openaiApiProvider);
registerProvider(geminiApiProvider);

// Re-export everything consumers need
export { registerProvider, getProvider, requireProvider, listProviders, listProvidersWithStatus, listProviderModels, DEFAULT_PROVIDER } from './registry.js';
export type { AgentProvider, ProviderMeta, ProviderModel, ProviderStatus, ProviderCategory, RunAgentOptions, AgentResult, AgentProgressEvent, UsageInfo } from './types.js';
