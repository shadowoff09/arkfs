import { useRef } from 'react';
import {
  Folder,
  FilePlus,
  FolderPlus,
  Upload,
  LogOut,
  Settings,
  Search,
  Share2,
} from 'lucide-react';

interface NavbarProps {
  username: string | null;
  onNewFile: () => void;
  onNewFolder: () => void;
  onUploadFiles: (files: FileList) => void;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
  onOpenShares: () => void;
  onLogout: () => void;
  showLogout: boolean;
}

export function Navbar({
  username,
  onNewFile,
  onNewFolder,
  onUploadFiles,
  onOpenSettings,
  onOpenSearch,
  onOpenShares,
  onLogout,
  showLogout,
}: NavbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <header className="border-b border-theme-border bg-theme-surface/80 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
        {/* Logo and Brand */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-theme-accent/15 text-theme-accent rounded-lg border border-theme-accent/30">
            <Folder className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold tracking-tight text-theme-text">ArkFS</h1>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-theme-muted text-theme-text-muted font-mono border border-theme-border">
              v0.3
            </span>
          </div>
        </div>

        {/* Global Quick Search Button */}
        <button
          onClick={onOpenSearch}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-theme-app border border-theme-border text-xs text-theme-text-muted hover:text-theme-text hover:border-theme-accent/40 transition w-56 md:w-64 justify-between"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            <span>Search files...</span>
          </div>
          <kbd className="px-1.5 py-0.5 rounded bg-theme-muted border border-theme-border text-[10px] font-mono text-theme-text-muted">
            Ctrl+K
          </kbd>
        </button>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Mobile search trigger */}
          <button
            onClick={onOpenSearch}
            title="Search (Ctrl+K)"
            className="sm:hidden p-1.5 rounded-lg text-xs font-medium text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={onNewFile}
            title="New File"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-theme-muted hover:bg-theme-muted/80 text-theme-text border border-theme-border transition"
          >
            <FilePlus className="w-4 h-4 text-theme-text-muted" />
            <span className="hidden sm:inline">New File</span>
          </button>

          <button
            onClick={onNewFolder}
            title="New Folder"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-theme-muted hover:bg-theme-muted/80 text-theme-text border border-theme-border transition"
          >
            <FolderPlus className="w-4 h-4 text-theme-text-muted" />
            <span className="hidden sm:inline">New Folder</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            title="Upload Files"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition shadow-sm"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Upload</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="h-4 w-px bg-theme-border mx-1 hidden sm:block" />

          {/* Shares Trigger */}
          <button
            onClick={onOpenShares}
            title="Public Share Links"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden lg:inline">Shares</span>
          </button>

          {/* Settings Trigger */}
          <button
            onClick={onOpenSettings}
            title="Settings & Admin"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden md:inline">Settings</span>
          </button>

          {username && username !== 'public' && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-theme-surface border border-theme-border rounded-lg text-xs font-mono text-theme-text">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>{username}</span>
            </div>
          )}

          {showLogout && (
            <button
              onClick={onLogout}
              title="Sign Out"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-theme-text-muted hover:text-rose-400 hover:bg-theme-muted transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Logout</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
