import { useState } from 'react';
import {
  ArrowLeft,
  Download,
  Pencil,
  Trash2,
  FolderOpen,
  LayoutList,
  LayoutGrid,
  ListFilter,
  FileArchive,
  Info,
  Share2,
  Archive,
  Search,
  CheckSquare,
  Square,
  MinusSquare,
  FolderInput,
} from 'lucide-react';
import type { ExplorerLayout, FileItem } from '../types';
import { FileIcon } from './FileIcon';

interface FileExplorerProps {
  currentPath: string;
  items: FileItem[];
  layout: ExplorerLayout;
  onChangeLayout: (layout: ExplorerLayout) => void;
  onNavigate: (path: string) => void;
  onOpenFile: (path: string) => void;
  onRename: (itemPath: string, currentName: string) => void;
  onDelete: (itemPath: string, name: string) => void;
  onOpenProperties: (path: string) => void;
  onOpenShare: (path: string) => void;
  onBatchDelete: (paths: string[]) => void;
  onBatchZipDownload: (paths: string[]) => void;
  onBatchMove: (paths: string[]) => void;
  onCompressToServer: (paths: string[]) => void;
  onExtractArchive: (path: string) => void;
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

function isArchive(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith('.zip') ||
    lower.endsWith('.tar.gz') ||
    lower.endsWith('.tgz') ||
    lower.endsWith('.tar')
  );
}

export function FileExplorer({
  currentPath,
  items,
  layout,
  onChangeLayout,
  onNavigate,
  onOpenFile,
  onRename,
  onDelete,
  onOpenProperties,
  onOpenShare,
  onBatchDelete,
  onBatchZipDownload,
  onBatchMove,
  onCompressToServer,
  onExtractArchive,
}: FileExplorerProps) {
  const [filterText, setFilterText] = useState('');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  // Filter items in current view
  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(filterText.toLowerCase().trim())
  );

  const sorted = [...filtered].sort((a, b) => {
    if (a.is_dir === b.is_dir) return a.name.localeCompare(b.name);
    return a.is_dir ? -1 : 1;
  });

  const parentPath = currentPath.includes('/')
    ? currentPath.substring(0, currentPath.lastIndexOf('/'))
    : '';

  const handleToggleSelect = (itemPath: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemPath)) {
        next.delete(itemPath);
      } else {
        next.add(itemPath);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedItems.size === sorted.length && sorted.length > 0) {
      setSelectedItems(new Set());
    } else {
      const allPaths = sorted.map((i) =>
        currentPath ? `${currentPath}/${i.name}` : i.name
      );
      setSelectedItems(new Set(allPaths));
    }
  };

  const isAllSelected = sorted.length > 0 && selectedItems.size === sorted.length;
  const isSomeSelected = selectedItems.size > 0 && selectedItems.size < sorted.length;

  const handleItemClick = (item: FileItem, itemPath: string) => {
    if (item.is_dir) {
      setSelectedItems(new Set());
      onNavigate(itemPath);
    } else {
      onOpenFile(itemPath);
    }
  };

  return (
    <div className="bg-theme-surface/70 rounded-xl border border-theme-border overflow-hidden shadow-xl flex-1 flex flex-col backdrop-blur-sm">
      {/* Top Explorer Control Bar */}
      <div className="px-4 py-2.5 border-b border-theme-border flex flex-wrap items-center justify-between gap-3 bg-theme-surface/90 text-xs">
        <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-sm">
          {/* Live search input */}
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-theme-text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter current folder..."
              className="w-full bg-theme-app border border-theme-border rounded-lg pl-8 pr-3 py-1 text-xs text-theme-text placeholder-theme-text-muted/60 focus:outline-none focus:ring-1 focus:ring-theme-accent"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-theme-text-muted font-medium">
            {sorted.length} {sorted.length === 1 ? 'item' : 'items'}
          </span>

          <div className="h-4 w-px bg-theme-border mx-1" />

          {/* Layout switcher buttons */}
          <div className="flex items-center gap-0.5 bg-theme-muted/50 p-0.5 rounded-lg border border-theme-border">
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
      </div>

      {/* Floating / Sticky Batch Actions Bar */}
      {selectedItems.size > 0 && (
        <div className="bg-theme-accent/15 border-b border-theme-accent/30 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-theme-accent">
              {selectedItems.size} {selectedItems.size === 1 ? 'item' : 'items'} selected
            </span>
            <button
              onClick={() => setSelectedItems(new Set())}
              className="text-theme-text-muted hover:text-theme-text underline ml-1"
            >
              Deselect all
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onBatchZipDownload(Array.from(selectedItems))}
              title="Download selected as .zip"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-theme-surface hover:bg-theme-muted text-theme-text border border-theme-border transition shadow-sm font-medium"
            >
              <Download className="w-3.5 h-3.5 text-theme-accent" />
              <span>Download Zip</span>
            </button>

            <button
              onClick={() => onCompressToServer(Array.from(selectedItems))}
              title="Compress to .zip on server"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-theme-surface hover:bg-theme-muted text-theme-text border border-theme-border transition shadow-sm font-medium"
            >
              <Archive className="w-3.5 h-3.5 text-amber-400" />
              <span>Compress Here</span>
            </button>

            <button
              onClick={() => onBatchMove(Array.from(selectedItems))}
              title="Move selected items"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-theme-surface hover:bg-theme-muted text-theme-text border border-theme-border transition shadow-sm font-medium"
            >
              <FolderInput className="w-3.5 h-3.5 text-blue-400" />
              <span>Move To...</span>
            </button>

            <button
              onClick={() => onBatchDelete(Array.from(selectedItems))}
              title="Delete selected items"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 transition shadow-sm font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      {/* Render Mode: Table View */}
      {layout === 'table' && (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-theme-border bg-theme-surface text-theme-text-muted text-xs uppercase tracking-wider select-none">
                <th className="py-3 px-3 w-10 text-center">
                  <button
                    onClick={handleToggleSelectAll}
                    title="Select All"
                    className="p-1 rounded text-theme-text-muted hover:text-theme-text transition"
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-theme-accent" />
                    ) : isSomeSelected ? (
                      <MinusSquare className="w-4 h-4 text-theme-accent" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-2 w-10" />
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium w-28 text-right">Size</th>
                <th className="py-3 px-4 font-medium w-44 hidden md:table-cell text-right">
                  Modified
                </th>
                <th className="py-3 px-4 font-medium w-44 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-theme-border/50">
              {currentPath && (
                <tr
                  onClick={() => onNavigate(parentPath)}
                  className="cursor-pointer hover:bg-theme-muted/40 transition select-none"
                >
                  <td className="py-2.5 px-3 text-center" />
                  <td className="py-2.5 px-2 text-center">
                    <ArrowLeft className="w-4 h-4 text-theme-text-muted" />
                  </td>
                  <td className="py-2.5 px-4 text-theme-text font-medium" colSpan={4}>
                    .. (Parent Directory)
                  </td>
                </tr>
              )}

              {sorted.map((item) => {
                const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;
                const isSelected = selectedItems.has(itemPath);
                const isArchiveFile = !item.is_dir && isArchive(item.name);

                return (
                  <tr
                    key={item.name}
                    className={`transition group ${
                      isSelected ? 'bg-theme-accent/10' : 'hover:bg-theme-muted/40'
                    }`}
                  >
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => handleToggleSelect(itemPath)}
                        className="p-1 rounded text-theme-text-muted hover:text-theme-text transition"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-theme-accent" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    <td className="py-3 px-2">
                      <FileIcon isDir={item.is_dir} name={item.name} size="sm" />
                    </td>

                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleItemClick(item, itemPath)}
                        className="text-theme-text hover:text-theme-accent font-medium transition text-left break-all flex items-center gap-2"
                      >
                        <span>{item.name}</span>
                        {isArchiveFile && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-400 font-mono border border-amber-500/20">
                            Archive
                          </span>
                        )}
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
                        {isArchiveFile && (
                          <button
                            onClick={() => onExtractArchive(itemPath)}
                            title="Extract Archive Here"
                            className="p-1.5 rounded-md text-amber-400 hover:bg-amber-500/10 transition"
                          >
                            <FileArchive className="w-4 h-4" />
                          </button>
                        )}

                        {!item.is_dir && (
                          <>
                            <button
                              onClick={() => onOpenShare(itemPath)}
                              title="Share Link"
                              className="p-1.5 rounded-md text-theme-text-muted hover:text-theme-accent hover:bg-theme-muted transition"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>

                            <a
                              href={`/api/download?path=${encodeURIComponent(itemPath)}`}
                              download={item.name}
                              title="Download"
                              className="p-1.5 rounded-md text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          </>
                        )}

                        <button
                          onClick={() => onOpenProperties(itemPath)}
                          title="File Properties & Hashes"
                          className="p-1.5 rounded-md text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                        >
                          <Info className="w-4 h-4" />
                        </button>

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
              const isSelected = selectedItems.has(itemPath);
              const isArchiveFile = !item.is_dir && isArchive(item.name);

              return (
                <div
                  key={item.name}
                  className={`group relative border rounded-xl p-3 flex flex-col items-center text-center transition cursor-pointer ${
                    isSelected
                      ? 'border-theme-accent bg-theme-accent/15 ring-1 ring-theme-accent shadow-md'
                      : 'border-theme-border bg-theme-surface hover:border-theme-accent/60 hover:shadow-lg'
                  }`}
                  onClick={() => handleItemClick(item, itemPath)}
                >
                  {/* Select Checkbox */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleSelect(itemPath);
                    }}
                    className={`absolute top-2 left-2 p-1 rounded transition ${
                      isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-theme-accent" />
                    ) : (
                      <Square className="w-4 h-4 text-theme-text-muted" />
                    )}
                  </button>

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
                    className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5 bg-theme-surface/90 rounded-md p-0.5 shadow border border-theme-border z-10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isArchiveFile && (
                      <button
                        onClick={() => onExtractArchive(itemPath)}
                        title="Extract Archive"
                        className="p-1 rounded text-amber-400 hover:bg-theme-muted transition"
                      >
                        <FileArchive className="w-3 h-3" />
                      </button>
                    )}
                    {!item.is_dir && (
                      <>
                        <button
                          onClick={() => onOpenShare(itemPath)}
                          title="Share"
                          className="p-1 rounded text-theme-text-muted hover:text-theme-accent hover:bg-theme-muted transition"
                        >
                          <Share2 className="w-3 h-3" />
                        </button>
                        <a
                          href={`/api/download?path=${encodeURIComponent(itemPath)}`}
                          download={item.name}
                          title="Download"
                          className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                        >
                          <Download className="w-3 h-3" />
                        </a>
                      </>
                    )}
                    <button
                      onClick={() => onOpenProperties(itemPath)}
                      title="Info"
                      className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
                    >
                      <Info className="w-3 h-3" />
                    </button>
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
              const isSelected = selectedItems.has(itemPath);
              const isArchiveFile = !item.is_dir && isArchive(item.name);

              return (
                <div
                  key={item.name}
                  className={`group flex items-center justify-between p-2 rounded-lg transition cursor-pointer text-xs ${
                    isSelected
                      ? 'bg-theme-accent/15 border border-theme-accent/40'
                      : 'hover:bg-theme-muted/50'
                  }`}
                  onClick={() => handleItemClick(item, itemPath)}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSelect(itemPath);
                      }}
                      className="text-theme-text-muted hover:text-theme-text"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-theme-accent" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <FileIcon isDir={item.is_dir} name={item.name} size="sm" />
                    <span className="text-theme-text font-medium truncate group-hover:text-theme-accent transition">
                      {item.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-mono text-theme-text-muted">
                      {item.is_dir ? '-' : formatBytes(item.size)}
                    </span>

                    <div
                      className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isArchiveFile && (
                        <button
                          onClick={() => onExtractArchive(itemPath)}
                          className="p-1 rounded text-amber-400 hover:bg-theme-muted"
                          title="Extract"
                        >
                          <FileArchive className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {!item.is_dir && (
                        <>
                          <button
                            onClick={() => onOpenShare(itemPath)}
                            className="p-1 rounded text-theme-text-muted hover:text-theme-accent hover:bg-theme-muted"
                            title="Share"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={`/api/download?path=${encodeURIComponent(itemPath)}`}
                            download={item.name}
                            className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted"
                            title="Download"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </>
                      )}
                      <button
                        onClick={() => onOpenProperties(itemPath)}
                        className="p-1 rounded text-theme-text-muted hover:text-theme-text hover:bg-theme-muted"
                        title="Properties"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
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
          <p className="text-sm font-medium text-theme-text">
            {filterText ? 'No matching items found' : 'Folder is empty'}
          </p>
          <p className="text-xs text-theme-text-muted mt-1">
            {filterText
              ? 'Try adjusting your search filter above.'
              : 'Drag and drop files here or create a new file.'}
          </p>
        </div>
      )}
    </div>
  );
}
