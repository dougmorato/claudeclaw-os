/**
 * OpenAI Codex CLI provider — subprocess execution via the `codex` binary.
 *
 * Requires: npm install -g @openai/codex
 * Auth: OPENAI_API_KEY env var or codex login
 */
import { spawn } from 'child_process';
import type { AgentProvider, ProviderModel, ProviderStatus, RunAgentOptions, AgentResult } from './types.js';
import { logger } from '../logger.js';

const CODEX_MODELS: ProviderModel[] = [
  { id: 'o3', label: 'o3' },
  { id: 'o4-mini', label: 'o4-mini' },
  { id: 'gpt-4.1', label: 'GPT-4.1' },
  { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
  { id: 'gpt-4.1-nano', label: 'GPT-4.1 nano' },
];

function runCodexProcess(message: string, model?: string, abortController?: AbortController): Promise<string> {
  return new Promise((resolve, reject) => {
    const args = ['--quiet', '--full-auto'];
    if (model) args.push('--model', model);
    args.push(message);

    const proc = spawn('codex', args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env },
      timeout: 30 * 60 * 1000,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => { stdout += data.toString(); });
    proc.stderr.on('data', (data: Buffer) => { stderr += data.toString(); });

    if (abortController) {
      abortController.signal.addEventListener('abort', () => proc.kill('SIGTERM'));
    }

    proc.on('close', (code) => {
      if (code === 0 || stdout.trim()) {
        resolve(stdout.trim());
      } else {
        reject(new Error(`Codex exited with code ${code}: ${stderr.trim()}`));
      }
    });

    proc.on('error', reject);
  });
}

export const codexProvider: AgentProvider = {
  type: 'codex',

  meta: {
    type: 'codex',
    label: 'OpenAI Codex',
    category: 'subscription',
    description: 'OpenAI Codex CLI — uses your OpenAI subscription or API key',
    apiKeyEnvVar: 'OPENAI_API_KEY',
  },

  async execute(options: RunAgentOptions): Promise<AgentResult> {
    const text = await runCodexProcess(options.message, options.model, options.abortController);
    return {
      text,
      sessionId: undefined,
      usage: null,
      didCompact: false,
      preCompactTokens: null,
      lastCallCacheRead: 0,
      lastCallInputTokens: 0,
    };
  },

  async listModels(): Promise<ProviderModel[]> {
    return CODEX_MODELS;
  },

  async checkStatus(): Promise<ProviderStatus> {
    try {
      const { execFileSync } = await import('child_process');
      execFileSync('codex', ['--version'], { timeout: 5000, stdio: 'pipe' });
      return { available: true, message: 'Codex CLI installed' };
    } catch {
      return { available: false, message: 'Codex CLI not found — run: npm install -g @openai/codex' };
    }
  },
};
