/**
 * Provider type definitions for the multi-provider abstraction layer.
 *
 * Two categories of providers:
 *   - "subscription" — CLI-based, use their own OAuth/login (Claude Code, Codex, Copilot, OpenCode)
 *   - "api" — key-based, user provides an API key (Anthropic, OpenAI, Gemini, custom)
 */

// ── Provider identity ───────────────────────────────────────────────────────

export type ProviderCategory = 'subscription' | 'api';

export interface ProviderModel {
  id: string;
  label: string;
}

export interface ProviderStatus {
  /** Is the CLI installed / API key configured? */
  available: boolean;
  /** Human-readable status message */
  message: string;
}

export interface ProviderMeta {
  type: string;
  label: string;
  category: ProviderCategory;
  /** Short description shown in the UI */
  description: string;
  /** Env var name for API key (api category only) */
  apiKeyEnvVar?: string;
}

// ── Execution types ─────────────────────────────────────────────────────────

export interface AgentProgressEvent {
  type: 'sub_agent_start' | 'sub_agent_end' | 'tool_use' | 'info';
  agentName?: string;
  toolName?: string;
  message?: string;
}

export interface AgentResult {
  text: string | null;
  sessionId: string | undefined;
  usage: UsageInfo | null;
  didCompact: boolean;
  preCompactTokens: number | null;
  lastCallCacheRead: number;
  lastCallInputTokens: number;
}

export interface UsageInfo {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

export interface RunAgentOptions {
  message: string;
  sessionId?: string;
  onTyping: () => void;
  onProgress?: (event: AgentProgressEvent) => void;
  model?: string;
  abortController?: AbortController;
  onStreamText?: (accumulatedText: string) => void;
  mcpAllowlist?: string[];
  /** Provider-specific config from agent.yaml */
  providerConfig?: Record<string, unknown>;
}

// ── Provider interface ──────────────────────────────────────────────────────

export interface AgentProvider {
  /** Unique type identifier, e.g. 'claude', 'codex', 'copilot' */
  readonly type: string;

  /** Metadata for display and categorization */
  readonly meta: ProviderMeta;

  /**
   * Execute a user message and return the agent result.
   * This is the main execution boundary — each provider implements its own
   * subprocess/API call logic.
   */
  execute(options: RunAgentOptions): Promise<AgentResult>;

  /**
   * List available models for this provider.
   * Returns static list as fallback, dynamic fetch if possible.
   */
  listModels(): Promise<ProviderModel[]>;

  /**
   * Check if this provider is available (CLI installed, API key set, etc.)
   */
  checkStatus(): Promise<ProviderStatus>;
}
