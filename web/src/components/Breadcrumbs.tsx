import { Home, ChevronRight, RefreshCw, HardDrive } from 'lucide-react';
import type { SystemMetrics } from '../types';

interface BreadcrumbsProps {
  path: string;
  itemCount: number;
  onNavigate: (path: string) => void;
  onRefresh: () => void;
  loading: boolean;
  metrics?: SystemMetrics | null;
}

function formatGigabytes(bytes: number): string {
  const gb = bytes / (1024 * 1024 * 1024);
  return `${gb.toFixed(1)} GB`;
}

export function Breadcrumbs({
  path,
  itemCount,
  onNavigate,
  onRefresh,
  loading,
  metrics,
}: BreadcrumbsProps) {
  const parts = path ? path.split('/').filter(Boolean) : [];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-theme-surface/70 px-3.5 py-2.5 rounded-xl border border-theme-border backdrop-blur-sm">
      <nav className="flex flex-wrap items-center gap-1 text-sm font-medium text-theme-text-muted">
        <button
          onClick={() => onNavigate('')}
          className="inline-flex items-center gap-1.5 hover:text-theme-text transition px-1.5 py-0.5 rounded-md hover:bg-theme-muted"
        >
          <Home className="w-4 h-4 text-theme-accent" />
          <span>root</span>
        </button>

        {parts.map((segment, index) => {
          const targetPath = parts.slice(0, index + 1).join('/');
          const isLast = index === parts.length - 1;

          return (
            <div key={targetPath} className="flex items-center gap-1">
              <ChevronRight className="w-4 h-4 text-theme-text-muted/60" />
              <button
                onClick={() => onNavigate(targetPath)}
                className={`px-1.5 py-0.5 rounded-md transition ${
                  isLast
                    ? 'text-theme-text font-semibold'
                    : 'text-theme-text-muted hover:text-theme-text hover:bg-theme-muted'
                }`}
              >
                {segment}
              </button>
            </div>
          );
        })}
      </nav>

      <div className="flex items-center gap-4 self-end sm:self-auto text-xs text-theme-text-muted">
        {metrics && metrics.total_space > 0 && (
          <div
            className="hidden md:flex items-center gap-2 px-2.5 py-1 bg-theme-app border border-theme-border rounded-lg text-[11px]"
            title={`Storage: ${formatGigabytes(metrics.used_space)} used of ${formatGigabytes(metrics.total_space)} (${metrics.used_percent}%)`}
          >
            <HardDrive className="w-3.5 h-3.5 text-theme-accent" />
            <span className="font-mono">
              {formatGigabytes(metrics.used_space)} / {formatGigabytes(metrics.total_space)}
            </span>
            <div className="w-12 bg-theme-muted rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  metrics.used_percent > 90
                    ? 'bg-rose-500'
                    : metrics.used_percent > 75
                    ? 'bg-amber-500'
                    : 'bg-theme-accent'
                }`}
                style={{ width: `${Math.min(100, metrics.used_percent)}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <span className="font-mono">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </span>
          <button
            onClick={onRefresh}
            title="Refresh"
            className="p-1.5 rounded-lg text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-theme-accent' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
