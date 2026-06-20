import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const INSTALL_HINTS = {
  opencode: 'Instale o OpenCode CLI: https://opencode.ai',
  claude: 'Instale o Claude Code CLI: https://docs.anthropic.com/en/docs/claude-code',
  cursor: 'Instale o Cursor CLI (cursor-agent): https://cursor.com/docs/cli',
  codex: 'Instale o Codex CLI: https://developers.openai.com/codex/cli',
  gemini: 'Instale o Gemini CLI: https://github.com/google-gemini/gemini-cli',
};

/** @param {string} binaryName */
export const resolveBinaryOnPath = (binaryName) => {
  if (!binaryName || typeof binaryName !== 'string') return null;
  try {
    const whichCmd = process.platform === 'win32' ? 'where' : 'which';
    const result = spawnSync(whichCmd, [binaryName], {
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
    });
    const output = (result.stdout || '').trim().split(/\r?\n/).find(Boolean);
    return output || null;
  } catch {
    return null;
  }
};

/** @param {import('./types.js').AgentBackendId} backendId */
export const getInstallHint = (backendId) => INSTALL_HINTS[backendId] || 'Instale o CLI correspondente no PATH.';

/** @param {import('./types.js').AgentBackendId} backendId */
export const resolveBackendBinary = (backendId) => {
  switch (backendId) {
    case 'opencode':
      return resolveBinaryOnPath('opencode');
    case 'claude':
      return resolveBinaryOnPath('claude');
    case 'cursor':
      return resolveBinaryOnPath('cursor-agent') || resolveBinaryOnPath('agent');
    case 'codex':
      return resolveBinaryOnPath('codex');
    case 'gemini':
      return resolveBinaryOnPath('gemini');
    default:
      return null;
  }
};

/** @param {import('./types.js').AgentBackendId} backendId */
export const isBackendInstalled = async (backendId) => Boolean(resolveBackendBinary(backendId));

/**
 * @param {string} binary
 * @param {string[]} args
 * @param {{ cwd?: string | null; signal?: AbortSignal; onStdout?: (chunk: string) => void; onStderr?: (chunk: string) => void; }} [options]
 */
export const spawnCliProcess = (binary, args, options = {}) => new Promise((resolve, reject) => {
  const child = spawn(binary, args, {
    cwd: options.cwd || undefined,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  let stderr = '';
  const onAbort = () => {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore
    }
  };

  if (options.signal) {
    if (options.signal.aborted) {
      onAbort();
      reject(new Error('Aborted'));
      return;
    }
    options.signal.addEventListener('abort', onAbort, { once: true });
  }

  child.stdout?.on('data', (chunk) => {
    options.onStdout?.(chunk.toString());
  });

  child.stderr?.on('data', (chunk) => {
    const text = chunk.toString();
    stderr += text;
    options.onStderr?.(text);
  });

  child.on('error', (error) => {
    options.signal?.removeEventListener('abort', onAbort);
    reject(error);
  });

  child.on('close', (code, signal) => {
    options.signal?.removeEventListener('abort', onAbort);
    if (options.signal?.aborted) {
      reject(new Error('Aborted'));
      return;
    }
    if (code === 0) {
      resolve({ code: 0, stderr });
      return;
    }
    const reason = signal ? `signal ${signal}` : `exit code ${code}`;
    reject(new Error(`CLI failed (${reason})${stderr ? `: ${stderr.trim()}` : ''}`));
  });
});

export const sanitizeWorkingDirectory = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return path.resolve(trimmed);
};
