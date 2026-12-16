import {
  ArrowLeft,
  Download,
  Pencil,
  Trash2,
  FolderOpen,
  LayoutList,
  LayoutGrid,
  ListFilter,
} from 'lucide-react';
import type { ExplorerLayout, FileItem } from '../types';
import { FileIcon } from './FileIcon';

interface FileExplorerProps {
  currentPath: string;
  items: FileItem[];
  layout: ExplorerLayout;
  onChangeLayout: (layout: ExplorerLayout) => void;
  onNavigate: (path: string) => void;
  onEdit: (path: string) => void;
  onRename: (itemPath: string, currentName: string) => void;
  onDelete: (itemPath: string, name: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(timestamp: number | null): string {
  if (!timestamp) return '-';
  const d = new Date(timestamp * 1000);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function FileExplorer({
  currentPath,
  items,
  layout,
  onChangeLayout,
  onNavigate,
  onEdit,
  onRename,
  onDelete,
}: FileExplorerProps) {
  const sorted = [...items].sort((a, b) => {
    if (a.is_dir === b.is_dir) return a.name.localeCompare(b.name);
    return a.is_dir ? -1 : 1;
  });

  const parentPath = currentPath.includes('/')
    ? currentPath.substring(0, currentPath.lastIndexOf('/'))
    : '';

  return (
    <div className="bg-theme-surface/70 rounded-xl border border-theme-border overflow-hidden shadow-xl flex-1 flex flex-col backdrop-blur-sm">
      {/* View Switcher Header Bar */}
      <div className="px-4 py-2.5 border-b border-theme-border flex items-center justify-between bg-theme-surface/90 text-xs">
        <span className="text-theme-text-muted font-medium">
          {sorted.length} {sorted.length === 1 ? 'item' : 'items'}
        </span>

        <div className="flex items-center gap-1 bg-theme-muted/50 p-0.5 rounded-lg border border-theme-border">
          <button
            onClick={() => onChangeLayout('table')}
            title="Table View"
            className={`p-1.5 rounded-md transition ${
              layout === 'table'
                ? 'bg-theme-accent text-white shadow-sm'
                : 'text-theme-text-muted hover:text-theme-text'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChangeLayout('grid')}
            title="Grid View"
            className={`p-1.5 rounded-md transition ${
              layout === 'grid'
                ? 'bg-theme-accent text-white shadow-sm'
                : 'text-theme-text-muted hover:text-theme-text'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChangeLayout('compact')}
            title="Compact View"
            className={`p-1.5 rounded-md transition ${
              layout === 'compact'
                ? 'bg-theme-accent text-white shadow-sm'
                : 'text-theme-text-muted hover:text-theme-text'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Render Mode: Table View */}
      {layout === 'table' && (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-theme-border bg-theme-surface text-theme-text-muted text-xs uppercase tracking-wider select-none">
                <th className="py-3 px-4 w-10" />
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium w-28 text-right">Size</th>
                <th className="py-3 px-4 font-medium w-44 hidden md:table-cell text-right">
                  Modified
                </th>
                <th className="py-3 px-4 font-medium w-36 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-theme-border/50">
              {currentPath && (
                <tr
                  onClick={() => onNavigate(parentPath)}
                  className="cursor-pointer hover:bg-theme-muted/40 transition select-none"
                >
                  <td className="py-2.5 px-4">
                    <ArrowLeft className="w-4 h-4 text-theme-text-muted" />
                  </td>
                  <td className="py-2.5 px-4 text-theme-text font-medium" colSpan={4}>
                    .. (Parent Directory)
                  </td>
                </tr>
              )}

              {sorted.map((item) => {
                const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;

                return (
                  <tr
                    key={item.name}
                    className="hover:bg-theme-muted/40 transition group"
                  >
                    <td className="py-3 px-4">
                      <FileIcon isDir={item.is_dir} name={item.name} size="sm" />
                    </td>

                    <td className="py-3 px-4">
                      <button
                        onClick={() =>
                          item.is_dir ? onNavigate(itemPath) : onEdit(itemPath)
                        }
                        className="text-theme-text hover:text-theme-accent font-medium transition text-left break-all"
                      >
                        {item.name}
                      </button>
                    </td>

                    <td className="py-3 px-4 text-xs font-mono text-theme-text-muted text-right whitespace-nowrap">
                      {item.is_dir ? '-' : formatBytes(item.size)}
                    </td>

                    <td className="py-3 px-4 text-xs text-theme-text-muted text-right hidden md:table-cell whitespace-nowrap">
                      {formatDate(item.modified)}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-1">
                        {!item.is_dir && (
                          <a
                            href={`/api/download?path=${encodeURIComponent(itemPath)}`}
                            download={item.name}
                            title="Download"
                            className="p-1.5 rounded-md text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        )}

                        <button
                          onClick={() => onRename(itemPath, item.name)}
                          title="Rename / Move"
                          className="p-1.5 rounded-md text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => onDelete(itemPath, item.name)}
                          title="Delete"
                          className="p-1.5 rounded-md text-theme-text-muted hover:text-rose-400 hover:bg-theme-muted transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Render Mode: Grid View */}
      {layout === 'grid' && (
        <div className="p-4 overflow-y-auto flex-1">
          {currentPath && (
            <button
              onClick={() => onNavigate(parentPath)}
              className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-theme-border bg-theme-surface hover:bg-theme-muted text-theme-text text-xs transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to parent directory</span>
            </button>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {sorted.map((item) => {
              const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;

              return (
                <div
                  key={item.name}
                  className="group relative bg-theme-surface border border-theme-border rounded-xl p-3 flex flex-col items-center text-center hover:border-theme-accent/60 hover:shadow-lg transition cursor-pointer"
                  onClick={() => (item.is_dir ? onNavigate(itemPath) : onEdit(itemPath))}
                >
                  <div className="my-2">
                    <FileIcon isDir={item.is_dir} name={item.name} size="md" />
                  </div>

                  <span
                    className="text-xs font-medium text-theme-text truncate w-full group-hover:text-theme-accent transition"
                    title={item.name}
                  >
                    {item.name}
                  </span>

                  <span className="text-[10px] text-theme-text-muted font-mono mt-1">
                    {item.is_dir ? 'Directory' : formatBytes(item.size)}
                  </span>

                  {/* Hover action overlay */}
                  <div
                    className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5 bg-theme-surface/90 rounded-md p-0.5 shadow border border-theme-border"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!item.is_dir && (
                      <a
                        href={`/api/download?path=${encodeURIComponent(itemPath)}`}
                        download={item.name}
                        title="Download"
                        className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                      >
                        <Download className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      onClick={() => onRename(itemPath, item.name)}
                      title="Rename"
                      className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDelete(itemPath, item.name)}
                      title="Delete"
                      className="p-1 rounded text-theme-text-muted hover:text-rose-400 hover:bg-theme-muted transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Render Mode: Compact View */}
      {layout === 'compact' && (
        <div className="p-2 overflow-y-auto flex-1">
          {currentPath && (
            <div
              onClick={() => onNavigate(parentPath)}
              className="flex items-center gap-2 p-2 rounded-lg cursor-pointer hover:bg-theme-muted/50 text-xs text-theme-text-muted mb-1 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>.. (Parent Directory)</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
            {sorted.map((item) => {
              const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;

              return (
                <div
                  key={item.name}
                  className="group flex items-center justify-between p-2 rounded-lg hover:bg-theme-muted/50 transition cursor-pointer text-xs"
                  onClick={() => (item.is_dir ? onNavigate(itemPath) : onEdit(itemPath))}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <FileIcon isDir={item.is_dir} name={item.name} size="sm" />
                    <span className="text-theme-text font-medium truncate group-hover:text-theme-accent transition">
                      {item.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-theme-text-muted">
                      {item.is_dir ? '-' : formatBytes(item.size)}
                    </span>

                    <div
                      className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!item.is_dir && (
                        <a
                          href={`/api/download?path=${encodeURIComponent(itemPath)}`}
                          download={item.name}
                          className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted"
                          title="Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => onRename(itemPath, item.name)}
                        className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted"
                        title="Rename"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDelete(itemPath, item.name)}
                        className="p-1 rounded text-theme-text-muted hover:text-rose-400 hover:bg-theme-muted"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sorted.length === 0 && (
        <div className="py-16 flex flex-col items-center justify-center text-theme-text-muted">
          <FolderOpen className="w-12 h-12 mb-2 opacity-40 stroke-[1.5]" />
          <p className="text-sm font-medium text-theme-text">Folder is empty</p>
          <p className="text-xs text-theme-text-muted mt-1">
            Drag and drop files here or create a new file.
          </p>
        </div>
      )}
    </div>
  );
}
