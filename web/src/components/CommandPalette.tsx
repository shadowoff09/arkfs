import { useState, useEffect, useRef } from 'react';
import {
  Search,
  FilePlus,
  FolderPlus,
  Upload,
  Settings,
  LayoutList,
  LayoutGrid,
  ListFilter,
  Palette,
  Share2,
  LogOut,
  Loader2,
} from 'lucide-react';
import type { ExplorerLayout, SearchResultItem } from '../types';
import { BUILTIN_THEMES } from '../utils/theme';
import { FileIcon } from './FileIcon';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
  onOpenFile: (path: string) => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onTriggerUpload: () => void;
  onOpenSettings: () => void;
  onOpenShares: () => void;
  onChangeLayout: (layout: ExplorerLayout) => void;
  onChangeTheme: (themeId: string) => void;
  onLogout: () => void;
}

interface ActionCommand {
  id: string;
  title: string;
  category: 'Actions' | 'Layout' | 'Themes';
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  onNavigate,
  onOpenFile,
  onNewFile,
  onNewFolder,
  onTriggerUpload,
  onOpenSettings,
  onOpenShares,
  onChangeLayout,
  onChangeTheme,
  onLogout,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions: ActionCommand[] = [
    {
      id: 'new-file',
      title: 'Create New File...',
      category: 'Actions',
      icon: <FilePlus className="w-4 h-4 text-theme-accent" />,
      run: () => {
        onClose();
        onNewFile();
      },
    },
    {
      id: 'new-folder',
      title: 'Create New Folder...',
      category: 'Actions',
      icon: <FolderPlus className="w-4 h-4 text-theme-accent" />,
      run: () => {
        onClose();
        onNewFolder();
      },
    },
    {
      id: 'upload',
      title: 'Upload Files...',
      category: 'Actions',
      icon: <Upload className="w-4 h-4 text-theme-accent" />,
      run: () => {
        onClose();
        onTriggerUpload();
      },
    },
    {
      id: 'shares',
      title: 'Public Share Links...',
      category: 'Actions',
      icon: <Share2 className="w-4 h-4 text-theme-accent" />,
      run: () => {
        onClose();
        onOpenShares();
      },
    },
    {
      id: 'settings',
      title: 'Settings & Administration...',
      category: 'Actions',
      icon: <Settings className="w-4 h-4 text-theme-accent" />,
      run: () => {
        onClose();
        onOpenSettings();
      },
    },
    {
      id: 'layout-table',
      title: 'Switch to Table View',
      category: 'Layout',
      icon: <LayoutList className="w-4 h-4 text-theme-text-muted" />,
      run: () => {
        onClose();
        onChangeLayout('table');
      },
    },
    {
      id: 'layout-grid',
      title: 'Switch to Grid View',
      category: 'Layout',
      icon: <LayoutGrid className="w-4 h-4 text-theme-text-muted" />,
      run: () => {
        onClose();
        onChangeLayout('grid');
      },
    },
    {
      id: 'layout-compact',
      title: 'Switch to Compact View',
      category: 'Layout',
      icon: <ListFilter className="w-4 h-4 text-theme-text-muted" />,
      run: () => {
        onClose();
        onChangeLayout('compact');
      },
    },
    ...BUILTIN_THEMES.map((t) => ({
      id: `theme-${t.id}`,
      title: `Theme: ${t.name}`,
      category: 'Themes' as const,
      icon: <Palette className="w-4 h-4 text-theme-accent" />,
      run: () => {
        onClose();
        onChangeTheme(t.id);
      },
    })),
    {
      id: 'logout',
      title: 'Sign Out of ArkFS',
      category: 'Actions',
      icon: <LogOut className="w-4 h-4 text-rose-400" />,
      run: () => {
        onClose();
        onLogout();
      },
    },
  ];

  // Global Ctrl+K trigger handled in parent; here we autofocus
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSearchResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Debounced server search
  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query.trim())}`)
        .then((res) => res.json())
        .then((data: { results: SearchResultItem[] }) => {
          setSearchResults(data.results || []);
        })
        .catch(() => {})
        .finally(() => {
          setSearching(false);
        });
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const filteredActions = actions.filter((a) =>
    a.title.toLowerCase().includes(query.toLowerCase())
  );

  const totalItems = searchResults.length + filteredActions.length;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, totalItems));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + totalItems) % Math.max(1, totalItems));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (searchResults.length > 0 && selectedIndex < searchResults.length) {
        const item = searchResults[selectedIndex];
        onClose();
        if (item.is_dir) {
          onNavigate(item.path);
        } else {
          onOpenFile(item.path);
        }
      } else {
        const actionIdx = selectedIndex - searchResults.length;
        if (filteredActions[actionIdx]) {
          filteredActions[actionIdx].run();
        }
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-[12vh] p-4"
      onClick={onClose}
    >
      <div
        className="bg-theme-surface border border-theme-border rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input header */}
        <div className="px-4 py-3 border-b border-theme-border flex items-center gap-3 bg-theme-surface">
          <Search className="w-5 h-5 text-theme-text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a file name, path, or command (Esc to close)..."
            className="w-full bg-transparent text-sm text-theme-text placeholder-theme-text-muted/60 focus:outline-none"
          />
          {searching && <Loader2 className="w-4 h-4 animate-spin text-theme-accent shrink-0" />}
        </div>

        {/* Results list */}
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1 text-xs">
          {searchResults.length > 0 && (
            <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-theme-text-muted">
              Matching Files & Folders ({searchResults.length})
            </div>
          )}

          {searchResults.map((item, idx) => {
            const isSelected = selectedIndex === idx;

            return (
              <div
                key={item.path}
                onClick={() => {
                  onClose();
                  if (item.is_dir) {
                    onNavigate(item.path);
                  } else {
                    onOpenFile(item.path);
                  }
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition ${
                  isSelected ? 'bg-theme-accent text-white' : 'hover:bg-theme-muted text-theme-text'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileIcon isDir={item.is_dir} name={item.name} size="sm" />
                  <div className="min-w-0">
                    <div className="font-medium truncate">{item.name}</div>
                    <div
                      className={`text-[10px] font-mono truncate ${
                        isSelected ? 'text-white/80' : 'text-theme-text-muted'
                      }`}
                    >
                      {item.path}
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-mono shrink-0 ml-2 ${
                    isSelected ? 'text-white/80' : 'text-theme-text-muted'
                  }`}
                >
                  {item.is_dir ? 'DIR' : `${Math.round(item.size / 1024)} KB`}
                </span>
              </div>
            );
          })}

          {filteredActions.length > 0 && (
            <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-theme-text-muted mt-2">
              Commands & Quick Actions
            </div>
          )}

          {filteredActions.map((action, idx) => {
            const itemIdx = searchResults.length + idx;
            const isSelected = selectedIndex === itemIdx;

            return (
              <div
                key={action.id}
                onClick={action.run}
                className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition ${
                  isSelected ? 'bg-theme-accent text-white' : 'hover:bg-theme-muted text-theme-text'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={isSelected ? 'text-white' : ''}>{action.icon}</div>
                  <span className="font-medium">{action.title}</span>
                </div>
                <span
                  className={`text-[10px] uppercase font-mono ${
                    isSelected ? 'text-white/80' : 'text-theme-text-muted'
                  }`}
                >
                  {action.category}
                </span>
              </div>
            );
          })}

          {searchResults.length === 0 && filteredActions.length === 0 && (
            <div className="py-8 text-center text-theme-text-muted">
              No files or commands matching "{query}"
            </div>
          )}
        </div>

        {/* Footer shortcuts hint */}
        <div className="px-4 py-2 border-t border-theme-border bg-theme-surface/60 flex items-center justify-between text-[11px] text-theme-text-muted">
          <span>Navigate with ↑ / ↓, select with Enter</span>
          <span>Esc to exit</span>
        </div>
      </div>
    </div>
  );
}
