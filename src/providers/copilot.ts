/**
 * GitHub Copilot CLI provider — execution via GitHub Copilot CLI.
 *
 * Requires: GitHub CLI with Copilot extension
 * Auth: gh auth login (uses your GitHub Copilot subscription)
 */
import { spawn } from 'child_process';
import type { AgentProvider, ProviderModel, ProviderStatus, RunAgentOptions, AgentResult } from './types.js';
import { logger } from '../logger.js';

const COPILOT_MODELS: ProviderModel[] = [
  { id: 'claude-sonnet-4', label: 'Claude Sonnet 4' },
  { id: 'claude-opus-4', label: 'Claude Opus 4' },
  { id: 'gpt-4.1', label: 'GPT-4.1' },
  { id: 'o4-mini', label: 'o4-mini' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
];

function runCopilotProcess(message: string, model?: string, abortController?: AbortController): Promise<string> {
  return new Promise((resolve, reject) => {
    // Use the GitHub Copilot CLI extension
    const args = ['copilot', '--quiet'];
    if (model) args.push('--model', model);
    args.push(message);

    const proc = spawn('gh', args, {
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
        reject(new Error(`Copilot exited with code ${code}: ${stderr.trim()}`));
      }
    });

    proc.on('error', reject);
  });
}

export const copilotProvider: AgentProvider = {
  type: 'copilot',

  meta: {
    type: 'copilot',
    label: 'GitHub Copilot',
    category: 'subscription',
    description: 'GitHub Copilot CLI — uses your GitHub Copilot subscription',
  },

  async execute(options: RunAgentOptions): Promise<AgentResult> {
    const text = await runCopilotProcess(options.message, options.model, options.abortController);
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
    return COPILOT_MODELS;
  },

  async checkStatus(): Promise<ProviderStatus> {
    try {
      const { execFileSync } = await import('child_process');
      execFileSync('gh', ['copilot', '--version'], { timeout: 5000, stdio: 'pipe' });
      return { available: true, message: 'GitHub Copilot CLI installed' };
    } catch {
      return { available: false, message: 'GitHub Copilot CLI not found — run: gh extension install github/gh-copilot' };
    }
  },
};
