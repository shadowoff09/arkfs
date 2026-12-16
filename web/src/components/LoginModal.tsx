import { useState } from 'react';
import { Folder, Lock, ShieldCheck, Loader2 } from 'lucide-react';
import type { AuthConfig } from '../types';

interface LoginModalProps {
  config: AuthConfig;
  onSuccess: () => void;
}

export function LoginModal({ config, onSuccess }: LoginModalProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        setPassword('');
        onSuccess();
      } else {
        const msg = await res.text();
        setError(msg || 'Invalid password');
      }
    } catch {
      setError('Network error while signing in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-theme-app flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-theme-surface/90 border border-theme-border rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-theme-accent/15 text-theme-accent rounded-xl border border-theme-accent/30">
            <Folder className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-theme-text">ArkFS</h1>
            <p className="text-xs text-theme-text-muted">Sign in to access your files</p>
          </div>
        </div>

        {config.oidc_enabled && (
          <a
            href="/api/auth/oidc/login"
            className="w-full flex items-center justify-center gap-2.5 bg-theme-accent hover:opacity-90 text-white font-medium py-2.5 px-4 rounded-xl transition shadow-lg text-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Sign in with SSO (OIDC)</span>
          </a>
        )}

        {config.oidc_enabled && config.password_enabled && (
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-theme-border" />
            <span className="text-[11px] text-theme-text-muted uppercase tracking-wider font-mono">
              or password
            </span>
            <div className="flex-1 h-px bg-theme-border" />
          </div>
        )}

        {config.password_enabled && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-theme-text mb-1.5"
              >
                Access Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-theme-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password..."
                  required
                  autoFocus={!config.oidc_enabled}
                  className="w-full bg-theme-app border border-theme-border rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-theme-text placeholder-theme-text-muted/60 focus:outline-none focus:ring-1 focus:ring-theme-accent transition"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-theme-muted hover:bg-theme-muted/80 disabled:opacity-50 text-theme-text border border-theme-border font-medium py-2.5 px-4 rounded-xl transition text-sm"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Sign In</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
