/**
 * OpenCode CLI provider — subprocess execution via the `opencode` binary.
 *
 * Requires: npm install -g opencode
 * Auth: opencode handles multi-provider auth internally
 */
import { spawn } from 'child_process';
import type { AgentProvider, ProviderModel, ProviderStatus, RunAgentOptions, AgentResult } from './types.js';
import { logger } from '../logger.js';

const OPENCODE_MODELS: ProviderModel[] = [
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
  { id: 'claude-opus-4-6', label: 'Claude Opus 4.6' },
  { id: 'gpt-4.1', label: 'GPT-4.1' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
];

function runOpenCodeProcess(message: string, model?: string, abortController?: AbortController): Promise<string> {
  return new Promise((resolve, reject) => {
    const args = ['--non-interactive'];
    if (model) args.push('--model', model);
    args.push('--message', message);

    const proc = spawn('opencode', args, {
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
        reject(new Error(`OpenCode exited with code ${code}: ${stderr.trim()}`));
      }
    });

    proc.on('error', reject);
  });
}

export const openCodeProvider: AgentProvider = {
  type: 'opencode',

  meta: {
    type: 'opencode',
    label: 'OpenCode',
    category: 'subscription',
    description: 'OpenCode CLI — multi-provider coding agent with its own auth',
  },

  async execute(options: RunAgentOptions): Promise<AgentResult> {
    const text = await runOpenCodeProcess(options.message, options.model, options.abortController);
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
    return OPENCODE_MODELS;
  },

  async checkStatus(): Promise<ProviderStatus> {
    try {
      const { execFileSync } = await import('child_process');
      execFileSync('opencode', ['--version'], { timeout: 5000, stdio: 'pipe' });
      return { available: true, message: 'OpenCode CLI installed' };
    } catch {
      return { available: false, message: 'OpenCode CLI not found — run: npm install -g opencode' };
    }
  },
};
