import { useCallback, useEffect, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Breadcrumbs } from './components/Breadcrumbs';
import { FileExplorer } from './components/FileExplorer';
import { FileEditor } from './components/FileEditor';
import { FileUploader } from './components/FileUploader';
import { LoginModal } from './components/LoginModal';
import type { AuthConfig, DirectoryListing, FileItem, UploadTask } from './types';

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
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/config');
      if (!res.ok) {
        setAuthConfig({
          oidc_enabled: false,
          password_enabled: true,
          authenticated: false,
          username: null,
        });
        return;
      }
      const data: AuthConfig = await res.json();
      setAuthConfig(data);
    } catch {
      setAuthConfig({
        oidc_enabled: false,
        password_enabled: true,
        authenticated: false,
        username: null,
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
      } catch {
        alert('Failed to connect to ArkFS server');
      } finally {
        setLoading(false);
      }
    },
    [checkAuth]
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
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-500 text-sm">
        Loading ArkFS...
      </div>
    );
  }

  if (!authConfig.authenticated) {
    return <LoginModal config={authConfig} onSuccess={checkAuth} />;
  }

  const showLogout = authConfig.oidc_enabled || authConfig.password_enabled;

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <Navbar
        username={authConfig.username}
        onNewFile={handleNewFile}
        onNewFolder={handleNewFolder}
        onUploadFiles={uploadFiles}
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
        />

        <FileExplorer
          currentPath={currentPath}
          items={items}
          onNavigate={loadFolder}
          onEdit={setEditingPath}
          onRename={handleRename}
          onDelete={handleDelete}
        />
      </main>

      <FileUploader
        isDragging={isDragging}
        tasks={uploadTasks}
        onDismissTask={(id) =>
          setUploadTasks((prev) => prev.filter((t) => t.id !== id))
        }
      />

      {editingPath && (
        <FileEditor
          filePath={editingPath}
          onClose={() => setEditingPath(null)}
          onSaved={() => loadFolder(currentPath)}
        />
      )}

      {prompt && (
        <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-zinc-100 mb-1.5">
              {prompt.title}
            </h3>
            <p className="text-xs text-zinc-400 mb-4">{prompt.description}</p>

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
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none focus:border-blue-500 mb-4"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPrompt(null)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition"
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
