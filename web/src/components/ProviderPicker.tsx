import { useEffect, useRef, useState } from 'preact/hooks';
import { ChevronDown, Check } from 'lucide-preact';
import { apiGet } from '@/lib/api';

interface ProviderInfo {
  type: string;
  label: string;
  category: 'subscription' | 'api';
  description: string;
  status: { available: boolean; message: string };
}

interface Props {
  value: string;
  onSelect: (provider: string) => void;
  disabled?: boolean;
}

export function ProviderPicker({ value, onSelect, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiGet<{ providers: ProviderInfo[] }>('/api/providers')
      .then((data) => setProviders(data.providers || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onEsc(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const current = providers.find((p) => p.type === value);

  // Group by category
  const subscriptionProviders = providers.filter((p) => p.category === 'subscription');
  const apiProviders = providers.filter((p) => p.category === 'api');

  return (
    <div ref={ref} class="relative inline-block">
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        class={[
          'inline-flex items-center gap-1 rounded font-medium border transition-colors px-1.5 py-0.5 text-[10px]',
          disabled
            ? 'bg-[var(--color-elevated)] text-[var(--color-text-faint)] border-[var(--color-border)] cursor-not-allowed'
            : 'bg-[var(--color-elevated)] text-[var(--color-text-muted)] border-[var(--color-border)] hover:text-[var(--color-text)] hover:border-[var(--color-border-strong)]',
        ].join(' ')}
      >
        {current?.label || value || 'claude'}
        {!disabled && <ChevronDown size={10} />}
      </button>
      {open && (
        <div
          class="absolute top-full left-0 mt-1 z-30 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg shadow-2xl overflow-hidden min-w-[180px]"
          onClick={(e) => e.stopPropagation()}
        >
          {subscriptionProviders.length > 0 && (
            <>
              <div class="px-3 py-1 text-[9px] uppercase tracking-wider text-[var(--color-text-faint)] border-b border-[var(--color-border)]">
                Subscription / CLI
              </div>
              {subscriptionProviders.map((p) => (
                <ProviderOption key={p.type} provider={p} selected={p.type === value} onSelect={() => { onSelect(p.type); setOpen(false); }} />
              ))}
            </>
          )}
          {apiProviders.length > 0 && (
            <>
              <div class="px-3 py-1 text-[9px] uppercase tracking-wider text-[var(--color-text-faint)] border-b border-[var(--color-border)]">
                API Key
              </div>
              {apiProviders.map((p) => (
                <ProviderOption key={p.type} provider={p} selected={p.type === value} onSelect={() => { onSelect(p.type); setOpen(false); }} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ProviderOption({ provider, selected, onSelect }: { provider: ProviderInfo; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      class="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-[var(--color-elevated)] transition-colors"
    >
      <span class={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${provider.status.available ? 'bg-green-400' : 'bg-gray-500'}`} />
      <span class="text-[12px] text-[var(--color-text)]">{provider.label}</span>
      {selected && <Check size={12} class="ml-auto text-[var(--color-accent)]" />}
    </button>
  );
}
