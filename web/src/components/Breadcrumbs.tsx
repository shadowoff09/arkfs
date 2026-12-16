import { Home, ChevronRight, RefreshCw } from 'lucide-react';

interface BreadcrumbsProps {
  path: string;
  itemCount: number;
  onNavigate: (path: string) => void;
  onRefresh: () => void;
  loading: boolean;
}

export function Breadcrumbs({
  path,
  itemCount,
  onNavigate,
  onRefresh,
  loading,
}: BreadcrumbsProps) {
  const parts = path ? path.split('/').filter(Boolean) : [];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/50 px-3.5 py-2.5 rounded-xl border border-zinc-800/80">
      <nav className="flex flex-wrap items-center gap-1 text-sm font-medium text-zinc-400">
        <button
          onClick={() => onNavigate('')}
          className="inline-flex items-center gap-1.5 hover:text-zinc-100 transition px-1.5 py-0.5 rounded-md hover:bg-zinc-800/60"
        >
          <Home className="w-4 h-4 text-blue-400" />
          <span>root</span>
        </button>

        {parts.map((segment, index) => {
          const targetPath = parts.slice(0, index + 1).join('/');
          const isLast = index === parts.length - 1;

          return (
            <div key={targetPath} className="flex items-center gap-1">
              <ChevronRight className="w-4 h-4 text-zinc-600" />
              <button
                onClick={() => onNavigate(targetPath)}
                className={`px-1.5 py-0.5 rounded-md transition ${
                  isLast
                    ? 'text-zinc-100 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60'
                }`}
              >
                {segment}
              </button>
            </div>
          );
        })}
      </nav>

      <div className="flex items-center gap-3 self-end sm:self-auto text-xs text-zinc-400">
        <span className="font-mono">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </span>
        <button
          onClick={onRefresh}
          title="Refresh"
          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
        </button>
      </div>
    </div>
  );
}
