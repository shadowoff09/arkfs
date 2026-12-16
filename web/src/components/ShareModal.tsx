import { useState, useEffect } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  Clock,
  Lock,
  Trash2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import type { ShareLink } from '../types';

interface ShareModalProps {
  initialPath?: string | null;
  onClose: () => void;
}

export function ShareModal({ initialPath, onClose }: ShareModalProps) {
  const [shares, setShares] = useState<ShareLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Creation form
  const [path, setPath] = useState(initialPath || '');
  const [expiresInHours, setExpiresInHours] = useState<number>(24);
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchShares = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/shares');
      if (res.ok) {
        const data: ShareLink[] = await res.json();
        setShares(data);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShares();
  }, []);

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!path.trim()) return;
    setCreating(true);
    setError(null);

    try {
      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: path.trim(),
          expires_in_hours: expiresInHours === 0 ? undefined : expiresInHours,
          password: password.trim() || undefined,
        }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      await fetchShares();
      setPassword('');
      if (!initialPath) setPath('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create share link');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteShare = async (token: string) => {
    try {
      await fetch(`/api/shares/${token}`, { method: 'DELETE' });
      setShares((prev) => prev.filter((s) => s.token !== token));
    } catch {
      // Ignore
    }
  };

  const handleCopy = (token: string) => {
    const url = `${window.location.origin}/s/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-theme-surface border border-theme-border rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-theme-border flex items-center justify-between bg-theme-surface">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-theme-accent/15 text-theme-accent rounded-lg border border-theme-accent/30">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-theme-text">Public Share Links</h3>
              <p className="text-xs text-theme-text-muted">
                Create temporary direct download links for non-registered users
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5 text-xs overflow-y-auto max-h-[75vh]">
          {/* Create new share form */}
          <form onSubmit={handleCreateShare} className="p-4 bg-theme-app border border-theme-border rounded-xl space-y-3">
            <h4 className="font-semibold text-theme-text uppercase tracking-wider text-[11px]">
              Create Share Link
            </h4>

            <div>
              <label className="block text-theme-text-muted mb-1">Target File Path</label>
              <input
                type="text"
                required
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder="folder/document.pdf"
                className="w-full bg-theme-surface border border-theme-border rounded-lg px-3 py-2 text-xs font-mono text-theme-text focus:outline-none focus:ring-1 focus:ring-theme-accent"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-theme-text-muted mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Expiration</span>
                </label>
                <select
                  value={expiresInHours}
                  onChange={(e) => setExpiresInHours(Number(e.target.value))}
                  className="w-full bg-theme-surface border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:ring-1 focus:ring-theme-accent"
                >
                  <option value={1}>1 Hour</option>
                  <option value={24}>24 Hours (1 Day)</option>
                  <option value={168}>7 Days</option>
                  <option value={720}>30 Days</option>
                  <option value={0}>Never Expire</option>
                </select>
              </div>

              <div>
                <label className="block text-theme-text-muted mb-1 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Password (Optional)</span>
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Leave empty for public"
                  className="w-full bg-theme-surface border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text focus:outline-none focus:ring-1 focus:ring-theme-accent"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-400 flex items-center gap-1.5 pt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={creating || !path.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition disabled:opacity-50"
              >
                {creating && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Generate Share Link</span>
              </button>
            </div>
          </form>

          {/* Active Shares List */}
          <div className="space-y-3">
            <h4 className="font-semibold text-theme-text uppercase tracking-wider text-[11px]">
              Active Share Links ({shares.length})
            </h4>

            {loading ? (
              <div className="py-6 flex justify-center text-theme-text-muted">
                <Loader2 className="w-4 h-4 animate-spin text-theme-accent" />
              </div>
            ) : shares.length === 0 ? (
              <p className="text-theme-text-muted text-center py-4 bg-theme-app border border-theme-border rounded-xl">
                No active share links.
              </p>
            ) : (
              <div className="space-y-2">
                {shares.map((share) => {
                  const shareUrl = `${window.location.origin}/s/${share.token}`;
                  const expDate = share.expires_at ? new Date(share.expires_at * 1000) : null;

                  return (
                    <div
                      key={share.token}
                      className="p-3 bg-theme-app border border-theme-border rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-theme-text truncate font-mono">
                            {share.path}
                          </span>
                          {share.password && (
                            <span className="p-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20" title="Password Protected">
                              <Lock className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-theme-text-muted">
                          <span className="font-mono text-theme-accent">/s/{share.token}</span>
                          <span>•</span>
                          <span>
                            {expDate
                              ? `Expires ${expDate.toLocaleDateString()} ${expDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                              : 'Never expires'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleCopy(share.token)}
                          title="Copy Share Link"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-theme-muted hover:bg-theme-muted/80 text-theme-text border border-theme-border transition"
                        >
                          {copiedToken === share.token ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedToken === share.token ? 'Copied' : 'Copy'}</span>
                        </button>

                        <a
                          href={shareUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open Link"
                          className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        <button
                          onClick={() => handleDeleteShare(share.token)}
                          title="Revoke Share"
                          className="p-1 rounded text-theme-text-muted hover:text-rose-400 hover:bg-theme-muted transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
