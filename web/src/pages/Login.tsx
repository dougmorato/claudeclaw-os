import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';

const username = signal('');
const password = signal('');
const error = signal('');
const loading = signal(false);

interface LoginProps {
  onLogin: () => void;
}

export function Login({ onLogin }: LoginProps) {
  useEffect(() => {
    error.value = '';
  }, []);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    error.value = '';
    loading.value = true;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          username: username.value,
          password: password.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        error.value = data.error || 'Login failed';
        return;
      }
      password.value = '';
      onLogin();
    } catch {
      error.value = 'Network error';
    } finally {
      loading.value = false;
    }
  };

  return (
    <div class="flex items-center justify-center h-screen h-[100dvh] bg-[var(--color-bg)]">
      <form
        onSubmit={handleSubmit}
        class="w-full max-w-sm mx-4 p-6 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] shadow-lg"
      >
        <h1 class="text-lg font-semibold text-[var(--color-text)] mb-1">ClaudeClaw</h1>
        <p class="text-xs text-[var(--color-muted)] mb-6">Sign in to the dashboard</p>

        {error.value && (
          <div class="mb-4 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
            {error.value}
          </div>
        )}

        <label class="block text-xs text-[var(--color-muted)] mb-1">Username</label>
        <input
          type="text"
          value={username.value}
          onInput={(e) => { username.value = (e.target as HTMLInputElement).value; }}
          class="w-full mb-4 px-3 py-2 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] text-sm outline-none focus:border-[var(--color-accent)]"
          autoFocus
          autoComplete="username"
        />

        <label class="block text-xs text-[var(--color-muted)] mb-1">Password</label>
        <input
          type="password"
          value={password.value}
          onInput={(e) => { password.value = (e.target as HTMLInputElement).value; }}
          class="w-full mb-6 px-3 py-2 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] text-sm outline-none focus:border-[var(--color-accent)]"
          autoComplete="current-password"
        />

        <button
          type="submit"
          disabled={loading.value}
          class="w-full py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {loading.value ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
