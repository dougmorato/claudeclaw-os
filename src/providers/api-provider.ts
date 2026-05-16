/**
 * Generic API-key provider — direct HTTP calls to LLM APIs.
 *
 * Supports Anthropic Messages API, OpenAI Chat Completions, Google Gemini,
 * and any OpenAI-compatible endpoint.
 *
 * Each backend is created via a factory function that returns an AgentProvider.
 */
import type { AgentProvider, ProviderMeta, ProviderModel, ProviderStatus, RunAgentOptions, AgentResult } from './types.js';
import { logger } from '../logger.js';

// ── API backends ────────────────────────────────────────────────────────────

interface ApiBackend {
  name: string;
  baseUrl: string;
  apiKeyEnvVar: string;
  defaultModel: string;
  models: ProviderModel[];
  buildRequest(message: string, model: string, apiKey: string): { url: string; headers: Record<string, string>; body: unknown };
  parseResponse(json: unknown): string;
}

const anthropicBackend: ApiBackend = {
  name: 'anthropic',
  baseUrl: 'https://api.anthropic.com',
  apiKeyEnvVar: 'ANTHROPIC_API_KEY',
  defaultModel: 'claude-sonnet-4-6-20250514',
  models: [
    { id: 'claude-opus-4-6-20250918', label: 'Claude Opus 4.6' },
    { id: 'claude-sonnet-4-6-20250514', label: 'Claude Sonnet 4.6' },
    { id: 'claude-haiku-4-5-20241022', label: 'Claude Haiku 4.5' },
  ],
  buildRequest(message, model, apiKey) {
    return {
      url: `${this.baseUrl}/v1/messages`,
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: {
        model,
        max_tokens: 8192,
        messages: [{ role: 'user', content: message }],
      },
    };
  },
  parseResponse(json: any) {
    return json?.content?.[0]?.text ?? '';
  },
};

const openaiBackend: ApiBackend = {
  name: 'openai',
  baseUrl: 'https://api.openai.com',
  apiKeyEnvVar: 'OPENAI_API_KEY',
  defaultModel: 'gpt-4.1',
  models: [
    { id: 'gpt-4.1', label: 'GPT-4.1' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
    { id: 'gpt-4.1-nano', label: 'GPT-4.1 nano' },
    { id: 'o3', label: 'o3' },
    { id: 'o4-mini', label: 'o4-mini' },
  ],
  buildRequest(message, model, apiKey) {
    return {
      url: `${this.baseUrl}/v1/chat/completions`,
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${apiKey}`,
      },
      body: {
        model,
        messages: [{ role: 'user', content: message }],
      },
    };
  },
  parseResponse(json: any) {
    return json?.choices?.[0]?.message?.content ?? '';
  },
};

const geminiBackend: ApiBackend = {
  name: 'gemini',
  baseUrl: 'https://generativelanguage.googleapis.com',
  apiKeyEnvVar: 'GOOGLE_API_KEY',
  defaultModel: 'gemini-2.5-pro',
  models: [
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  ],
  buildRequest(message, model, apiKey) {
    return {
      url: `${this.baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`,
      headers: { 'content-type': 'application/json' },
      body: {
        contents: [{ parts: [{ text: message }] }],
      },
    };
  },
  parseResponse(json: any) {
    return json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  },
};

// ── Factory ─────────────────────────────────────────────────────────────────

function createApiProvider(backend: ApiBackend, typeId: string, meta: Omit<ProviderMeta, 'type'>): AgentProvider {
  function getApiKey(): string | undefined {
    return process.env[backend.apiKeyEnvVar];
  }

  return {
    type: typeId,
    meta: { ...meta, type: typeId },

    async execute(options: RunAgentOptions): Promise<AgentResult> {
      const apiKey = getApiKey();
      if (!apiKey) throw new Error(`${backend.apiKeyEnvVar} not set`);

      const model = options.model || backend.defaultModel;
      const req = backend.buildRequest(options.message, model, apiKey);

      logger.info({ provider: typeId, model }, 'API provider executing');

      const res = await fetch(req.url, {
        method: 'POST',
        headers: req.headers,
        body: JSON.stringify(req.body),
        signal: options.abortController?.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`${typeId} API error ${res.status}: ${errText.slice(0, 500)}`);
      }

      const json = await res.json();
      const text = backend.parseResponse(json);

      return {
        text: text || null,
        sessionId: undefined,
        usage: null,
        didCompact: false,
        preCompactTokens: null,
        lastCallCacheRead: 0,
        lastCallInputTokens: 0,
      };
    },

    async listModels(): Promise<ProviderModel[]> {
      return backend.models;
    },

    async checkStatus(): Promise<ProviderStatus> {
      const apiKey = getApiKey();
      if (!apiKey) {
        return { available: false, message: `Set ${backend.apiKeyEnvVar} in .env` };
      }
      return { available: true, message: `API key configured (${backend.apiKeyEnvVar})` };
    },
  };
}

// ── Exported providers ──────────────────────────────────────────────────────

export const anthropicApiProvider = createApiProvider(anthropicBackend, 'anthropic-api', {
  label: 'Anthropic API',
  category: 'api',
  description: 'Direct Anthropic Messages API — uses your API key',
  apiKeyEnvVar: 'ANTHROPIC_API_KEY',
});

export const openaiApiProvider = createApiProvider(openaiBackend, 'openai-api', {
  label: 'OpenAI API',
  category: 'api',
  description: 'Direct OpenAI Chat Completions API — uses your API key',
  apiKeyEnvVar: 'OPENAI_API_KEY',
});

export const geminiApiProvider = createApiProvider(geminiBackend, 'gemini-api', {
  label: 'Google Gemini API',
  category: 'api',
  description: 'Direct Google Gemini API — uses your API key',
  apiKeyEnvVar: 'GOOGLE_API_KEY',
});
