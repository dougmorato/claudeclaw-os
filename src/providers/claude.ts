/**
 * Claude Code provider — wraps the existing @anthropic-ai/claude-agent-sdk integration.
 *
 * This is the default provider. It delegates to the existing runAgent() in agent.ts,
 * which spawns the Claude CLI subprocess with OAuth auth from ~/.claude/.
 */
import type { AgentProvider, ProviderMeta, ProviderModel, ProviderStatus, RunAgentOptions, AgentResult } from './types.js';
import { runAgent as sdkRunAgent } from '../agent.js';
import { logger } from '../logger.js';

const CLAUDE_MODELS: ProviderModel[] = [
  { id: 'claude-opus-4-6', label: 'Claude Opus 4.6' },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
  { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
  { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5' },
];

export const claudeProvider: AgentProvider = {
  type: 'claude',

  meta: {
    type: 'claude',
    label: 'Claude Code',
    category: 'subscription',
    description: 'Anthropic Claude Code CLI — uses your Max/Pro subscription via OAuth',
  },

  async execute(options: RunAgentOptions): Promise<AgentResult> {
    const result = await sdkRunAgent(
      options.message,
      options.sessionId,
      options.onTyping,
      options.onProgress as any,
      options.model,
      options.abortController,
      options.onStreamText,
      options.mcpAllowlist,
    );
    // Map from agent.ts AgentResult to provider AgentResult
    return {
      text: result.text,
      sessionId: result.newSessionId,
      usage: result.usage ? {
        input_tokens: result.usage.inputTokens,
        output_tokens: result.usage.outputTokens,
        cache_read_input_tokens: result.usage.cacheReadInputTokens,
      } : null,
      didCompact: result.usage?.didCompact ?? false,
      preCompactTokens: result.usage?.preCompactTokens ?? null,
      lastCallCacheRead: result.usage?.lastCallCacheRead ?? 0,
      lastCallInputTokens: result.usage?.lastCallInputTokens ?? 0,
    };
  },

  async listModels(): Promise<ProviderModel[]> {
    return CLAUDE_MODELS;
  },

  async checkStatus(): Promise<ProviderStatus> {
    try {
      const { execFileSync } = await import('child_process');
      execFileSync('claude', ['--version'], { timeout: 5000, stdio: 'pipe' });
      return { available: true, message: 'Claude CLI installed' };
    } catch {
      return { available: false, message: 'Claude CLI not found — run: npm install -g @anthropic-ai/claude-code' };
    }
  },
};
