import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Theme,
  LayerProvider,
  useToast,
  AppShell,
  VStack,
  HStack,
  Center,
  Spinner,
  Text,
  Dialog,
  DialogHeader,
  Layout,
  LayoutContent,
  LayoutFooter,
  TextInput,
  Button,
  AlertDialog,
} from '@astryxdesign/core';
import { spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import { Navbar } from './components/Navbar';
import { AppSideNav } from './components/AppSideNav';
import { Breadcrumbs } from './components/Breadcrumbs';
import { FileTable } from './components/FileTable';
const FileEditorModal = lazy(() =>
  import('./components/FileEditorModal').then((m) => ({ default: m.FileEditorModal }))
);
import { UploadDropzone } from './components/UploadDropzone';
import { LoginView } from './components/LoginView';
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
import { applyTheme, findTheme, getActiveThemeId, getAstryxTheme } from './utils/theme';

interface PromptState {
  title: string;
  description: string;
  initialValue: string;
  onConfirm: (value: string) => void | Promise<void>;
}

interface ConfirmState {
  title: string;
  description: string;
  actionLabel: string;
  actionVariant?: 'primary' | 'destructive';
  onConfirm: () => Promise<void>;
}

const styles = stylex.create({
  shellContent: {
    width: '100%',
    minWidth: 0,
    height: '100%',
    flex: 1,
    minHeight: 0,
  },
  loadingScreen: {
    minHeight: '100vh',
    padding: spacingVars['--spacing-4'],
  },
});

function ArkFSContent({
  activeThemeId,
  onChangeTheme,
}: {
  activeThemeId: string;
  onChangeTheme: (themeId: string) => void;
}) {
  const toast = useToast();
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() =>
    decodeURIComponent(window.location.hash.replace(/^#/, ''))
  );
  const [history, setHistory] = useState<string[]>(() => [
    decodeURIComponent(window.location.hash.replace(/^#/, '')),
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [items, setItems] = useState<FileItem[]>([]);
  const [rootFolders, setRootFolders] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);

  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [mediaViewingPath, setMediaViewingPath] = useState<string | null>(null);
  const [propertiesPath, setPropertiesPath] = useState<string | null>(null);
  const [shareModalPath, setShareModalPath] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<ConfirmState | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedInitialFolder = useRef(false);

  const [layout, setLayout] = useState<ExplorerLayout>(() => {
    return (localStorage.getItem('arkfs_layout') as ExplorerLayout) || 'table';
  });

  const handleLayoutChange = useCallback((newLayout: ExplorerLayout) => {
    setLayout(newLayout);
    try {
      localStorage.setItem('arkfs_layout', newLayout);
    } catch {
      // Ignore
    }
  }, []);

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
        onChangeTheme(data.default_theme);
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
  }, [onChangeTheme]);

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
          toast({ body: `Error: ${await res.text()}`, type: 'error' });
          return;
        }
        const data: DirectoryListing = await res.json();
        const nextItems = data.items || [];
        setItems(nextItems);
        if (path === '') {
          setRootFolders(
            nextItems
              .filter((item) => item.is_dir)
              .map((item) => item.name)
              .sort((a, b) => a.localeCompare(b))
          );
        }
        fetchMetrics();
      } catch {
        toast({ body: 'Failed to connect to ArkFS server', type: 'error' });
      } finally {
        setLoading(false);
      }
    },
    [checkAuth, fetchMetrics, toast]
  );

  const navigateTo = useCallback(
    (targetPath: string, pushHistory = true) => {
      if (pushHistory) {
        setHistory((prev) => {
          const next = prev.slice(0, historyIndex + 1);
          return [...next, targetPath];
        });
        setHistoryIndex((prev) => prev + 1);
      }
      loadFolder(targetPath);
    },
    [historyIndex, loadFolder]
  );

  const handleGoBack = useCallback(() => {
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1;
      setHistoryIndex(nextIdx);
      loadFolder(history[nextIdx]);
    }
  }, [history, historyIndex, loadFolder]);

  const handleGoForward = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      loadFolder(history[nextIdx]);
    }
  }, [history, historyIndex, loadFolder]);

  const handleGoUp = useCallback(() => {
    const parts = currentPath.split('/').filter(Boolean);
    if (parts.length > 0) {
      parts.pop();
      const parent = parts.join('/');
      navigateTo(parent);
    }
  }, [currentPath, navigateTo]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authConfig?.authenticated && !loadedInitialFolder.current) {
      loadedInitialFolder.current = true;
      loadFolder(currentPath);
      if (currentPath !== '') {
        fetch('/api/files?path=')
          .then((r) => (r.ok ? r.json() : null))
          .then((data: DirectoryListing | null) => {
            if (data?.items) {
              setRootFolders(
                data.items
                  .filter((item) => item.is_dir)
                  .map((item) => item.name)
                  .sort((a, b) => a.localeCompare(b))
              );
            }
          })
          .catch(() => {});
      }
    } else if (!authConfig?.authenticated) {
      loadedInitialFolder.current = false;
    }
  }, [authConfig?.authenticated, currentPath, loadFolder]);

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

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    window.location.reload();
  }, []);

  const openPrompt = useCallback(
    (
      title: string,
      description: string,
      initialValue: string,
      onConfirm: (value: string) => void | Promise<void>
    ) => {
      setPromptValue(initialValue);
      setPrompt({ title, description, initialValue, onConfirm });
    },
    []
  );

  const handleOpenFile = useCallback((path: string) => {
    const filename = path.split('/').pop() || path;
    if (isMediaFile(filename)) {
      setMediaViewingPath(path);
    } else {
      setEditingPath(path);
    }
  }, []);

  const handleNewFile = useCallback(() => {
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
        toast({ body: `Error creating file: ${await res.text()}`, type: 'error' });
      }
    });
  }, [currentPath, loadFolder, openPrompt, toast]);

  const handleNewFolder = useCallback(() => {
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
        toast({ body: `Error creating folder: ${await res.text()}`, type: 'error' });
      }
    });
  }, [currentPath, loadFolder, openPrompt, toast]);

  const handleRename = useCallback(
    (itemPath: string, currentName: string) => {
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
            toast({ body: `Error moving/renaming: ${await res.text()}`, type: 'error' });
          }
        }
      );
    },
    [currentPath, loadFolder, openPrompt, toast]
  );

  const handleDelete = useCallback(
    (itemPath: string, name: string) => {
      setConfirmDialog({
        title: `Delete "${name}"?`,
        description: 'This action permanently deletes the item from disk.',
        actionLabel: 'Delete',
        actionVariant: 'destructive',
        onConfirm: async () => {
          const res = await fetch(`/api/delete?path=${encodeURIComponent(itemPath)}`, {
            method: 'DELETE',
          });
          if (res.ok) {
            await loadFolder(currentPath);
          } else {
            toast({ body: `Error deleting: ${await res.text()}`, type: 'error' });
          }
        },
      });
    },
    [currentPath, loadFolder, toast]
  );

  const handleBatchDelete = useCallback(
    (paths: string[]) => {
      setConfirmDialog({
        title: `Delete ${paths.length} selected items?`,
        description: 'This action permanently deletes all selected items from disk.',
        actionLabel: 'Delete Selected',
        actionVariant: 'destructive',
        onConfirm: async () => {
          try {
            const res = await fetch('/api/batch/delete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ paths }),
            });
            if (res.ok) {
              await loadFolder(currentPath);
            } else {
              toast({ body: `Error deleting batch: ${await res.text()}`, type: 'error' });
            }
          } catch {
            toast({ body: 'Failed to delete selected items', type: 'error' });
          }
        },
      });
    },
    [currentPath, loadFolder, toast]
  );

  const handleBatchZipDownload = useCallback(
    async (paths: string[]) => {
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
        toast({
          body: `Download failed: ${e instanceof Error ? e.message : 'Unknown error'}`,
          type: 'error',
        });
      }
    },
    [toast]
  );

  const handleCompressToServer = useCallback(
    (paths: string[]) => {
      openPrompt(
        'Compress to Archive',
        'Enter archive name (e.g., backup.zip):',
        'archive.zip',
        async (name) => {
          if (!name) return;
          try {
            const res = await fetch('/api/archive/compress', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ paths, archive_name: name }),
            });
            if (res.ok) {
              loadFolder(currentPath);
              toast({ body: `Created archive ${name}` });
            } else {
              toast({ body: `Compression failed: ${await res.text()}`, type: 'error' });
            }
          } catch {
            toast({ body: 'Network error while compressing', type: 'error' });
          }
        }
      );
    },
    [currentPath, loadFolder, openPrompt, toast]
  );

  const handleExtractArchive = useCallback(
    (archivePath: string) => {
      const archiveName = archivePath.split('/').pop() || archivePath;
      setConfirmDialog({
        title: `Extract "${archiveName}"?`,
        description: 'Files will be extracted into the current directory.',
        actionLabel: 'Extract Here',
        actionVariant: 'primary',
        onConfirm: async () => {
          try {
            const res = await fetch('/api/archive/extract', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ path: archivePath }),
            });
            if (res.ok) {
              await loadFolder(currentPath);
              toast({ body: `Extracted ${archiveName}` });
            } else {
              toast({ body: `Extraction failed: ${await res.text()}`, type: 'error' });
            }
          } catch {
            toast({ body: 'Network error while extracting archive', type: 'error' });
          }
        },
      });
    },
    [currentPath, loadFolder, toast]
  );

  const handleBatchMove = useCallback(
    (paths: string[]) => {
      openPrompt(
        'Move Items',
        'Enter destination directory (e.g. documents/subfolder):',
        currentPath,
        async (dest) => {
          try {
            const res = await fetch('/api/batch/move', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ paths, destination: dest }),
            });
            if (res.ok) {
              loadFolder(currentPath);
            } else {
              toast({ body: `Move failed: ${await res.text()}`, type: 'error' });
            }
          } catch {
            toast({ body: 'Failed to move items', type: 'error' });
          }
        }
      );
    },
    [currentPath, loadFolder, openPrompt, toast]
  );

  const uploadFiles = useCallback(
    (fileList: FileList) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      files.forEach((file) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setUploadTasks((prev) => [
          ...prev,
          {
            id,
            filename: file.name,
            progress: 0,
            status: 'uploading',
            loadedBytes: 0,
            totalBytes: file.size,
          },
        ]);

        const xhr = new XMLHttpRequest();
        const url = `/api/file/upload?path=${encodeURIComponent(
          currentPath
        )}&filename=${encodeURIComponent(file.name)}`;

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setUploadTasks((prev) =>
              prev.map((t) =>
                t.id === id
                  ? { ...t, progress: pct, loadedBytes: e.loaded, totalBytes: e.total }
                  : t
              )
            );
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadTasks((prev) =>
              prev.map((t) =>
                t.id === id
                  ? {
                      ...t,
                      progress: 100,
                      status: 'done',
                      loadedBytes: t.totalBytes,
                    }
                  : t
              )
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
      <Center xstyle={styles.loadingScreen}>
        <HStack gap={2} align="center">
          <Spinner size="sm" />
          <Text type="supporting">Loading ArkFS...</Text>
        </HStack>
      </Center>
    );
  }

  if (!authConfig.authenticated) {
    return <LoginView config={authConfig} onSuccess={checkAuth} />;
  }

  const showLogout = authConfig.oidc_enabled || authConfig.password_enabled;

  return (
    <>
      <AppShell
        height="fill"
        variant="wash"
        mobileNav={{ hasToggle: true }}
        contentPadding={0}
        topNav={
          <Navbar
            fileInputRef={fileInputRef}
            onUploadFiles={uploadFiles}
            onOpenSearch={() => setCommandPaletteOpen(true)}
          />
        }
        sideNav={
          <AppSideNav
            currentPath={currentPath}
            rootFolders={rootFolders}
            onNavigate={navigateTo}
            onNewFile={handleNewFile}
            onNewFolder={handleNewFolder}
            onTriggerUpload={() => fileInputRef.current?.click()}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenShares={() => {
              setShareModalPath(null);
              setShareModalOpen(true);
            }}
            onLogout={handleLogout}
            showLogout={showLogout}
            username={authConfig.username}
            metrics={metrics}
          />
        }
      >
        <VStack gap={0} xstyle={styles.shellContent}>
          <Breadcrumbs
            path={currentPath}
            canGoBack={historyIndex > 0}
            canGoForward={historyIndex < history.length - 1}
            onGoBack={handleGoBack}
            onGoForward={handleGoForward}
            onGoUp={handleGoUp}
            onNavigate={navigateTo}
            onRefresh={() => loadFolder(currentPath)}
            loading={loading}
          />

          <FileTable
            currentPath={currentPath}
            items={items}
            layout={layout}
            onChangeLayout={handleLayoutChange}
            onNavigate={navigateTo}
            onOpenFile={handleOpenFile}
            onNewFile={handleNewFile}
            onNewFolder={handleNewFolder}
            onTriggerUpload={() => fileInputRef.current?.click()}
            onRefresh={() => loadFolder(currentPath)}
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
        </VStack>
      </AppShell>

      <UploadDropzone
        isDragging={isDragging}
        currentPath={currentPath}
        tasks={uploadTasks}
        onDismissTask={(id) =>
          setUploadTasks((prev) => prev.filter((t) => t.id !== id))
        }
      />

      {editingPath && (
        <Suspense fallback={null}>
          <FileEditorModal
            filePath={editingPath}
            currentThemeId={activeThemeId}
            onClose={() => setEditingPath(null)}
            onSaved={() => loadFolder(currentPath)}
          />
        </Suspense>
      )}

      {mediaViewingPath && (
        <MediaViewerModal
          currentPath={mediaViewingPath}
          folderItems={items}
          onClose={() => setMediaViewingPath(null)}
          onNavigateFile={setMediaViewingPath}
        />
      )}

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

      {shareModalOpen && (
        <ShareModal
          initialPath={shareModalPath}
          onClose={() => {
            setShareModalOpen(false);
            setShareModalPath(null);
          }}
        />
      )}

      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigate={navigateTo}
        onOpenFile={handleOpenFile}
        onNewFile={handleNewFile}
        onNewFolder={handleNewFolder}
        onTriggerUpload={() => fileInputRef.current?.click()}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenShares={() => {
          setShareModalPath(null);
          setShareModalOpen(true);
        }}
        onChangeLayout={handleLayoutChange}
        onChangeTheme={onChangeTheme}
        onLogout={handleLogout}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        isAdmin={authConfig.is_admin}
        currentLayout={layout}
        onChangeLayout={handleLayoutChange}
        activeThemeId={activeThemeId}
        onThemeChanged={onChangeTheme}
      />

      <Dialog
        isOpen={Boolean(prompt)}
        onOpenChange={(open) => {
          if (!open) setPrompt(null);
        }}
        width={440}
        purpose="form"
      >
        {prompt && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cb = prompt.onConfirm;
              const val = promptValue.trim();
              setPrompt(null);
              cb(val);
            }}
          >
            <Layout
              height="auto"
              header={
                <DialogHeader
                  title={prompt.title}
                  subtitle={prompt.description}
                  hasDivider
                  onOpenChange={(open) => {
                    if (!open) setPrompt(null);
                  }}
                />
              }
              content={
                <LayoutContent padding={5}>
                  <TextInput
                    label={prompt.title}
                    isLabelHidden
                    value={promptValue}
                    onChange={setPromptValue}
                    hasAutoFocus
                  />
                </LayoutContent>
              }
              footer={
                <LayoutFooter hasDivider>
                  <HStack justify="end" gap={2} width="100%">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      label="Cancel"
                      onClick={() => setPrompt(null)}
                    />
                    <Button type="submit" size="sm" variant="primary" label="Confirm" />
                  </HStack>
                </LayoutFooter>
              }
            />
          </form>
        )}
      </Dialog>

      <AlertDialog
        isOpen={Boolean(confirmDialog)}
        onOpenChange={(open) => {
          if (!open && !confirmLoading) setConfirmDialog(null);
        }}
        title={confirmDialog?.title || ''}
        description={confirmDialog?.description || ''}
        actionLabel={confirmDialog?.actionLabel || 'Confirm'}
        actionVariant={confirmDialog?.actionVariant || 'destructive'}
        isActionLoading={confirmLoading}
        onAction={async () => {
          if (!confirmDialog) return;
          setConfirmLoading(true);
          try {
            await confirmDialog.onConfirm();
          } finally {
            setConfirmLoading(false);
            setConfirmDialog(null);
          }
        }}
      />
    </>
  );
}

export function App() {
  const [activeThemeId, setActiveThemeId] = useState<string>(() => getActiveThemeId());

  const handleThemeChange = useCallback((themeId: string) => {
    applyTheme(themeId);
    setActiveThemeId(themeId);
  }, []);

  const activeThemeDef = useMemo(() => findTheme(activeThemeId), [activeThemeId]);
  const astryxTheme = useMemo(() => getAstryxTheme(activeThemeDef), [activeThemeDef]);

  return (
    <Theme theme={astryxTheme} mode={activeThemeDef.type}>
      <LayerProvider toast={{ position: 'bottomEnd', maxVisible: 4 }}>
        <ArkFSContent
          activeThemeId={activeThemeId}
          onChangeTheme={handleThemeChange}
        />
      </LayerProvider>
    </Theme>
  );
}

export default App;
