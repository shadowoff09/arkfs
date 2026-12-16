import { useRef } from 'react';
import { Folder, FilePlus, FolderPlus, Upload, LogOut } from 'lucide-react';

interface NavbarProps {
  username: string | null;
  onNewFile: () => void;
  onNewFolder: () => void;
  onUploadFiles: (files: FileList) => void;
  onLogout: () => void;
  showLogout: boolean;
}

export function Navbar({
  username,
  onNewFile,
  onNewFolder,
  onUploadFiles,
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
    <header className="border-b border-zinc-800/80 bg-zinc-900/75 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20">
            <Folder className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold tracking-tight text-zinc-100">ArkFS</h1>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono border border-zinc-700/50">
              v0.3
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onNewFile}
            title="New File"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700/80 transition"
          >
            <FilePlus className="w-4 h-4 text-zinc-300" />
            <span className="hidden sm:inline">New File</span>
          </button>

          <button
            onClick={onNewFolder}
            title="New Folder"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700/80 transition"
          >
            <FolderPlus className="w-4 h-4 text-zinc-300" />
            <span className="hidden sm:inline">New Folder</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            title="Upload Files"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition shadow-sm shadow-blue-600/20"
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

          {username && username !== 'public' && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>{username}</span>
            </div>
          )}

          {showLogout && (
            <button
              onClick={onLogout}
              title="Sign Out"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-400 hover:bg-zinc-800/80 transition"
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
