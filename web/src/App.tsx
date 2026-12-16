import { useCallback, useEffect, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Breadcrumbs } from './components/Breadcrumbs';
import { FileExplorer } from './components/FileExplorer';
import { FileEditor } from './components/FileEditor';
import { FileUploader } from './components/FileUploader';
import { LoginModal } from './components/LoginModal';
import { SettingsModal } from './components/SettingsModal';
import { MediaViewerModal, isMediaFile } from './components/MediaViewerModal';
import { FilePropertiesModal } from './components/FilePropertiesModal';
import { ShareModal } from './components/ShareModal';
import { CommandPalette } from './components/CommandPalette';
import type {
  AuthConfig,
  DirectoryListing,
  ExplorerLayout,
  FileItem,
  SystemMetrics,
  UploadTask,
} from './types';
import { applyTheme, getActiveThemeId } from './utils/theme';

interface PromptState {
  title: string;
  description: string;
  initialValue: string;
  onConfirm: (value: string) => void;
}

export function App() {
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() =>
    decodeURIComponent(window.location.hash.replace(/^#/, ''))
  );
  const [items, setItems] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);

  // Modals & Panels
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [mediaViewingPath, setMediaViewingPath] = useState<string | null>(null);
  const [propertiesPath, setPropertiesPath] = useState<string | null>(null);
  const [shareModalPath, setShareModalPath] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  // Layout preference
  const [layout, setLayout] = useState<ExplorerLayout>(() => {
    return (localStorage.getItem('arkfs_layout') as ExplorerLayout) || 'table';
  });

  // Active theme
  const [activeThemeId, setActiveThemeId] = useState<string>(() => getActiveThemeId());

  useEffect(() => {
    applyTheme(activeThemeId);
  }, [activeThemeId]);

  const handleLayoutChange = (newLayout: ExplorerLayout) => {
    setLayout(newLayout);
    try {
      localStorage.setItem('arkfs_layout', newLayout);
    } catch {
      // Ignore
    }
  };

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await fetch('/api/metrics');
      if (res.ok) {
        const data: SystemMetrics = await res.json();
        setMetrics(data);
      }
    } catch {
      // Ignore
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/config');
      if (!res.ok) {
        setAuthConfig({
          oidc_enabled: false,
          password_enabled: true,
          authenticated: false,
          username: null,
          is_admin: false,
        });
        return;
      }
      const data: AuthConfig = await res.json();
      setAuthConfig(data);

      if (!localStorage.getItem('arkfs_active_theme') && data.default_theme) {
        setActiveThemeId(data.default_theme);
        applyTheme(data.default_theme);
      }
      if (!localStorage.getItem('arkfs_layout') && data.default_layout) {
        setLayout(data.default_layout as ExplorerLayout);
      }
    } catch {
      setAuthConfig({
        oidc_enabled: false,
        password_enabled: true,
        authenticated: false,
        username: null,
        is_admin: false,
      });
    }
  }, []);

  const loadFolder = useCallback(
    async (path: string) => {
      setCurrentPath(path);
      window.location.hash = encodeURIComponent(path);
      setLoading(true);

      try {
        const res = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
        if (res.status === 401) {
          await checkAuth();
          return;
        }
        if (!res.ok) {
          alert(`Error: ${await res.text()}`);
          return;
        }
        const data: DirectoryListing = await res.json();
        setItems(data.items || []);
        fetchMetrics();
      } catch {
        alert('Failed to connect to ArkFS server');
      } finally {
        setLoading(false);
      }
    },
    [checkAuth, fetchMetrics]
  );

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authConfig?.authenticated) {
      loadFolder(currentPath);
    }
  }, [authConfig?.authenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onHashChange = () => {
      const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      if (hash !== currentPath && authConfig?.authenticated) {
        loadFolder(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [currentPath, authConfig?.authenticated, loadFolder]);

  // Global hotkeys (Ctrl+K / Cmd+K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    window.location.reload();
  };

  const openPrompt = (
    title: string,
    description: string,
    initialValue: string,
    onConfirm: (value: string) => void
  ) => {
    setPromptValue(initialValue);
    setPrompt({ title, description, initialValue, onConfirm });
  };

  const handleOpenFile = (path: string) => {
    const filename = path.split('/').pop() || path;
    if (isMediaFile(filename)) {
      setMediaViewingPath(path);
    } else {
      setEditingPath(path);
    }
  };

  const handleNewFile = () => {
    openPrompt('Create New File', 'Enter filename (e.g., notes.txt):', '', async (val) => {
      if (!val) return;
      const target = currentPath ? `${currentPath}/${val}` : val;
      const res = await fetch(`/api/content?path=${encodeURIComponent(target)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: '',
      });
      if (res.ok) {
        await loadFolder(currentPath);
        setEditingPath(target);
      } else {
        alert(`Error creating file: ${await res.text()}`);
      }
    });
  };

  const handleNewFolder = () => {
    openPrompt('Create New Folder', 'Enter folder name:', '', async (val) => {
      if (!val) return;
      const target = currentPath ? `${currentPath}/${val}` : val;
      const res = await fetch('/api/mkdir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: target }),
      });
      if (res.ok) {
        loadFolder(currentPath);
      } else {
        alert(`Error creating folder: ${await res.text()}`);
      }
    });
  };

  const handleRename = (itemPath: string, currentName: string) => {
    openPrompt(
      'Rename / Move',
      `Enter new path or name for "${currentName}":`,
      itemPath,
      async (newPath) => {
        if (!newPath || newPath === itemPath) return;
        const res = await fetch('/api/rename', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: itemPath, to: newPath }),
        });
        if (res.ok) {
          loadFolder(currentPath);
        } else {
          alert(`Error moving/renaming: ${await res.text()}`);
        }
      }
    );
  };

  const handleDelete = async (itemPath: string, name: string) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    const res = await fetch(`/api/delete?path=${encodeURIComponent(itemPath)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      loadFolder(currentPath);
    } else {
      alert(`Error deleting: ${await res.text()}`);
    }
  };

  // Batch operations
  const handleBatchDelete = async (paths: string[]) => {
    if (!window.confirm(`Delete ${paths.length} selected items?`)) return;
    try {
      const res = await fetch('/api/batch/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths }),
      });
      if (res.ok) {
        loadFolder(currentPath);
      } else {
        alert(`Error deleting batch: ${await res.text()}`);
      }
    } catch {
      alert('Failed to delete selected items');
    }
  };

  const handleBatchZipDownload = async (paths: string[]) => {
    try {
      const res = await fetch('/api/batch/zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paths,
          archive_name: `download-${Date.now()}.zip`,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `download-${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert(`Download failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }
  };

  const handleCompressToServer = (paths: string[]) => {
    openPrompt('Compress to Archive', 'Enter archive name (e.g., backup.zip):', 'archive.zip', async (name) => {
      if (!name) return;
      try {
        const res = await fetch('/api/archive/compress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paths, archive_name: name }),
        });
        if (res.ok) {
          loadFolder(currentPath);
        } else {
          alert(`Compression failed: ${await res.text()}`);
        }
      } catch {
        alert('Network error while compressing');
      }
    });
  };

  const handleExtractArchive = async (archivePath: string) => {
    if (!window.confirm(`Extract "${archivePath.split('/').pop()}" here?`)) return;
    try {
      const res = await fetch('/api/archive/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: archivePath }),
      });
      if (res.ok) {
        loadFolder(currentPath);
      } else {
        alert(`Extraction failed: ${await res.text()}`);
      }
    } catch {
      alert('Network error while extracting archive');
    }
  };

  const handleBatchMove = (paths: string[]) => {
    openPrompt('Move Items', 'Enter destination directory (e.g. documents/subfolder):', currentPath, async (dest) => {
      try {
        const res = await fetch('/api/batch/move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paths, destination: dest }),
        });
        if (res.ok) {
          loadFolder(currentPath);
        } else {
          alert(`Move failed: ${await res.text()}`);
        }
      } catch {
        alert('Failed to move items');
      }
    });
  };

  const uploadFiles = useCallback(
    (fileList: FileList) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      files.forEach((file) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setUploadTasks((prev) => [
          ...prev,
          { id, filename: file.name, progress: 0, status: 'uploading' },
        ]);

        const xhr = new XMLHttpRequest();
        const url = `/api/file/upload?path=${encodeURIComponent(
          currentPath
        )}&filename=${encodeURIComponent(file.name)}`;

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setUploadTasks((prev) =>
              prev.map((t) => (t.id === id ? { ...t, progress: pct } : t))
            );
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadTasks((prev) =>
              prev.map((t) => (t.id === id ? { ...t, progress: 100, status: 'done' } : t))
            );
            loadFolder(currentPath);
            setTimeout(() => {
              setUploadTasks((prev) => prev.filter((t) => t.id !== id));
            }, 3000);
          } else {
            setUploadTasks((prev) =>
              prev.map((t) =>
                t.id === id
                  ? { ...t, status: 'error', error: xhr.responseText || 'Upload failed' }
                  : t
              )
            );
          }
        };

        xhr.onerror = () => {
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === id ? { ...t, status: 'error', error: 'Network error' } : t
            )
          );
        };

        xhr.open('POST', url, true);
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        xhr.send(file);
      });
    },
    [currentPath, loadFolder]
  );

  // Global drag-and-drop listeners
  useEffect(() => {
    if (!authConfig?.authenticated) return;

    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current += 1;
      setIsDragging(true);
    };

    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current -= 1;
      if (dragCounter.current <= 0) {
        dragCounter.current = 0;
        setIsDragging(false);
      }
    };

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current = 0;
      setIsDragging(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        uploadFiles(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [authConfig?.authenticated, uploadFiles]);

  if (!authConfig) {
    return (
      <div className="min-h-screen bg-theme-app flex items-center justify-center text-theme-text-muted text-sm">
        Loading ArkFS...
      </div>
    );
  }

  if (!authConfig.authenticated) {
    return <LoginModal config={authConfig} onSuccess={checkAuth} />;
  }

  const showLogout = authConfig.oidc_enabled || authConfig.password_enabled;

  return (
    <div className="min-h-screen bg-theme-app flex flex-col text-theme-text">
      <Navbar
        username={authConfig.username}
        onNewFile={handleNewFile}
        onNewFolder={handleNewFolder}
        onUploadFiles={uploadFiles}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenSearch={() => setCommandPaletteOpen(true)}
        onOpenShares={() => {
          setShareModalPath(null);
          setShareModalOpen(true);
        }}
        onLogout={handleLogout}
        showLogout={showLogout}
      />

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 flex flex-col gap-4">
        <Breadcrumbs
          path={currentPath}
          itemCount={items.length}
          onNavigate={loadFolder}
          onRefresh={() => loadFolder(currentPath)}
          loading={loading}
          metrics={metrics}
        />

        <FileExplorer
          currentPath={currentPath}
          items={items}
          layout={layout}
          onChangeLayout={handleLayoutChange}
          onNavigate={loadFolder}
          onOpenFile={handleOpenFile}
          onRename={handleRename}
          onDelete={handleDelete}
          onOpenProperties={(p) => setPropertiesPath(p)}
          onOpenShare={(p) => {
            setShareModalPath(p);
            setShareModalOpen(true);
          }}
          onBatchDelete={handleBatchDelete}
          onBatchZipDownload={handleBatchZipDownload}
          onBatchMove={handleBatchMove}
          onCompressToServer={handleCompressToServer}
          onExtractArchive={handleExtractArchive}
        />
      </main>

      <FileUploader
        isDragging={isDragging}
        tasks={uploadTasks}
        onDismissTask={(id) =>
          setUploadTasks((prev) => prev.filter((t) => t.id !== id))
        }
      />

      {/* Monaco Code / Text Editor */}
      {editingPath && (
        <FileEditor
          filePath={editingPath}
          currentThemeId={activeThemeId}
          onClose={() => setEditingPath(null)}
          onSaved={() => loadFolder(currentPath)}
        />
      )}

      {/* Inline Media Lightbox / Audio / Video / PDF Viewer */}
      {mediaViewingPath && (
        <MediaViewerModal
          currentPath={mediaViewingPath}
          folderItems={items}
          onClose={() => setMediaViewingPath(null)}
          onNavigateFile={setMediaViewingPath}
        />
      )}

      {/* File Properties & Hashes Modal */}
      {propertiesPath && (
        <FilePropertiesModal
          path={propertiesPath}
          onClose={() => setPropertiesPath(null)}
          onOpenShare={(p) => {
            setShareModalPath(p);
            setShareModalOpen(true);
          }}
        />
      )}

      {/* Public Share Links Modal */}
      {shareModalOpen && (
        <ShareModal
          initialPath={shareModalPath}
          onClose={() => {
            setShareModalOpen(false);
            setShareModalPath(null);
          }}
        />
      )}

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigate={loadFolder}
        onOpenFile={handleOpenFile}
        onNewFile={handleNewFile}
        onNewFolder={handleNewFolder}
        onTriggerUpload={() => {
          const input = document.querySelector('header input[type="file"]') as HTMLInputElement;
          input?.click();
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenShares={() => {
          setShareModalPath(null);
          setShareModalOpen(true);
        }}
        onChangeLayout={handleLayoutChange}
        onChangeTheme={setActiveThemeId}
        onLogout={handleLogout}
      />

      {/* Settings & Admin Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        isAdmin={authConfig.is_admin}
        currentLayout={layout}
        onChangeLayout={handleLayoutChange}
        activeThemeId={activeThemeId}
        onThemeChanged={setActiveThemeId}
      />

      {/* Prompt Dialog */}
      {prompt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-theme-surface border border-theme-border rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-theme-text mb-1.5">
              {prompt.title}
            </h3>
            <p className="text-xs text-theme-text-muted mb-4">{prompt.description}</p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cb = prompt.onConfirm;
                const val = promptValue.trim();
                setPrompt(null);
                cb(val);
              }}
            >
              <input
                type="text"
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                autoFocus
                className="w-full bg-theme-app border border-theme-border rounded-xl px-3.5 py-2 text-sm text-theme-text focus:outline-none focus:ring-1 focus:ring-theme-accent mb-4"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPrompt(null)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-theme-muted hover:bg-theme-muted/80 text-theme-text transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
