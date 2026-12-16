import {
  Folder,
  File,
  FileCode2,
  FileText,
  FileImage,
  FileArchive,
  ArrowLeft,
  Download,
  Pencil,
  Trash2,
  FolderOpen,
} from 'lucide-react';
import type { FileItem } from '../types';

interface FileExplorerProps {
  currentPath: string;
  items: FileItem[];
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

function renderItemIcon(isDir: boolean, name: string) {
  if (isDir) {
    return <Folder className="w-5 h-5 text-amber-400 fill-amber-400/20 shrink-0" />;
  }

  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (['rs', 'ts', 'tsx', 'js', 'jsx', 'py', 'go', 'json', 'yaml', 'yml', 'toml', 'sh', 'html', 'css', 'sql'].includes(ext)) {
    return <FileCode2 className="w-5 h-5 text-blue-400 shrink-0" />;
  }
  if (['txt', 'md', 'log', 'env', 'conf', 'ini'].includes(ext)) {
    return <FileText className="w-5 h-5 text-zinc-300 shrink-0" />;
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico'].includes(ext)) {
    return <FileImage className="w-5 h-5 text-emerald-400 shrink-0" />;
  }
  if (['zip', 'tar', 'gz', 'bz2', 'xz', '7z', 'rar'].includes(ext)) {
    return <FileArchive className="w-5 h-5 text-purple-400 shrink-0" />;
  }

  return <File className="w-5 h-5 text-zinc-400 shrink-0" />;
}

export function FileExplorer({
  currentPath,
  items,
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
    <div className="bg-zinc-900/50 rounded-xl border border-zinc-800/80 overflow-hidden shadow-xl flex-1 flex flex-col">
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/90 text-zinc-400 text-xs uppercase tracking-wider select-none">
              <th className="py-3 px-4 w-10" />
              <th className="py-3 px-4 font-medium">Name</th>
              <th className="py-3 px-4 font-medium w-28 text-right">Size</th>
              <th className="py-3 px-4 font-medium w-44 hidden md:table-cell text-right">
                Modified
              </th>
              <th className="py-3 px-4 font-medium w-36 text-center">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/60">
            {currentPath && (
              <tr
                onClick={() => onNavigate(parentPath)}
                className="cursor-pointer hover:bg-zinc-800/40 transition select-none"
              >
                <td className="py-2.5 px-4">
                  <ArrowLeft className="w-4 h-4 text-zinc-400" />
                </td>
                <td className="py-2.5 px-4 text-zinc-300 font-medium" colSpan={4}>
                  .. (Back)
                </td>
              </tr>
            )}

            {sorted.map((item) => {
              const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;

              return (
                <tr
                  key={item.name}
                  className="hover:bg-zinc-800/40 transition group"
                >
                  <td className="py-3 px-4">{renderItemIcon(item.is_dir, item.name)}</td>

                  <td className="py-3 px-4">
                    <button
                      onClick={() =>
                        item.is_dir ? onNavigate(itemPath) : onEdit(itemPath)
                      }
                      className="text-zinc-200 hover:text-blue-400 font-medium transition text-left break-all"
                    >
                      {item.name}
                    </button>
                  </td>

                  <td className="py-3 px-4 text-xs font-mono text-zinc-400 text-right whitespace-nowrap">
                    {item.is_dir ? '-' : formatBytes(item.size)}
                  </td>

                  <td className="py-3 px-4 text-xs text-zinc-400 text-right hidden md:table-cell whitespace-nowrap">
                    {formatDate(item.modified)}
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1">
                      {!item.is_dir && (
                        <>
                          <button
                            onClick={() => onEdit(itemPath)}
                            title="Edit File"
                            className="p-1.5 rounded-md text-zinc-400 hover:text-blue-400 hover:bg-zinc-800 transition"
                          >
                            <FileCode2 className="w-4 h-4" />
                          </button>

                          <a
                            href={`/api/download?path=${encodeURIComponent(itemPath)}`}
                            download={item.name}
                            title="Download"
                            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </>
                      )}

                      <button
                        onClick={() => onRename(itemPath, item.name)}
                        title="Rename / Move"
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => onDelete(itemPath, item.name)}
                        title="Delete"
                        className="p-1.5 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 transition"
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

      {sorted.length === 0 && (
        <div className="py-16 flex flex-col items-center justify-center text-zinc-500">
          <FolderOpen className="w-12 h-12 mb-2 opacity-40 stroke-[1.5]" />
          <p className="text-sm font-medium text-zinc-400">Folder is empty</p>
          <p className="text-xs text-zinc-600 mt-1">
            Drag and drop files here or create a new file.
          </p>
        </div>
      )}
    </div>
  );
}
