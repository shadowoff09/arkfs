import { useCallback, useEffect, useRef, useState } from 'react';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import jsonWorker from 'monaco-editor/language/json/json.worker.js?worker';
import cssWorker from 'monaco-editor/language/css/css.worker.js?worker';
import htmlWorker from 'monaco-editor/language/html/html.worker.js?worker';
import tsWorker from 'monaco-editor/language/typescript/ts.worker.js?worker';
import { X, Save, FileCode2, Check, Loader2 } from 'lucide-react';
import { findTheme, getActiveThemeId } from '../utils/theme';

// Configure local Monaco workers for offline / single-binary embedding
self.MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'json') return new jsonWorker();
    if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker();
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker();
    if (label === 'typescript' || label === 'javascript') return new tsWorker();
    return new editorWorker();
  },
};

loader.config({ monaco });

interface FileEditorProps {
  filePath: string;
  onClose: () => void;
  onSaved: () => void;
  currentThemeId?: string;
}

function getMonacoLanguage(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower === 'dockerfile' || lower.startsWith('dockerfile.')) return 'dockerfile';

  const ext = lower.split('.').pop() || '';
  const map: Record<string, string> = {
    rs: 'rust',
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    json: 'json',
    jsonc: 'json',
    yml: 'yaml',
    yaml: 'yaml',
    html: 'html',
    htm: 'html',
    css: 'css',
    scss: 'scss',
    less: 'less',
    md: 'markdown',
    markdown: 'markdown',
    py: 'python',
    go: 'go',
    sh: 'shell',
    bash: 'shell',
    zsh: 'shell',
    sql: 'sql',
    xml: 'xml',
    svg: 'xml',
    c: 'c',
    h: 'c',
    cpp: 'cpp',
    hpp: 'cpp',
    java: 'java',
    php: 'php',
    rb: 'ruby',
    toml: 'ini',
    ini: 'ini',
    conf: 'ini',
    env: 'ini',
  };

  return map[ext] || 'plaintext';
}

export function FileEditor({ filePath, onClose, onSaved, currentThemeId }: FileEditorProps) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const contentRef = useRef('');

  const activeTheme = findTheme(currentThemeId || getActiveThemeId());
  const filename = filePath.split('/').pop() || filePath;
  const language = getMonacoLanguage(filename);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/content?path=${encodeURIComponent(filePath)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
        return res.text();
      })
      .then((text) => {
        if (active) {
          setContent(text);
          contentRef.current = text;
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load file');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filePath]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/content?path=${encodeURIComponent(filePath)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: contentRef.current,
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1500);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save file');
    } finally {
      setSaving(false);
    }
  }, [filePath, onSaved]);

  const handleEditorMount: OnMount = (editor, monacoInstance) => {
    if (activeTheme.monacoTheme) {
      try {
        monacoInstance.editor.defineTheme('arkfs-active-theme', {
          base: activeTheme.monacoTheme.base,
          inherit: activeTheme.monacoTheme.inherit,
          rules: activeTheme.monacoTheme.rules as monaco.editor.ITokenThemeRule[],
          colors: activeTheme.monacoTheme.colors,
        });
        monacoInstance.editor.setTheme('arkfs-active-theme');
      } catch {
        monacoInstance.editor.setTheme(activeTheme.type === 'dark' ? 'vs-dark' : 'vs');
      }
    } else {
      monacoInstance.editor.setTheme(activeTheme.type === 'dark' ? 'vs-dark' : 'vs');
    }

    editor.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyS, () => {
      handleSave();
    });
    editor.focus();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-theme-surface border border-theme-border rounded-2xl w-full max-w-6xl h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-theme-border flex items-center justify-between bg-theme-surface">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-1.5 bg-theme-accent/15 text-theme-accent rounded-lg border border-theme-accent/30">
              <FileCode2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-theme-text truncate">{filename}</h3>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-theme-muted text-theme-text-muted font-mono uppercase">
                  {language}
                </span>
              </div>
              <p className="text-xs text-theme-text-muted font-mono truncate">{filePath}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-theme-text-muted hidden sm:inline mr-2">
              <kbd className="px-1.5 py-0.5 bg-theme-muted border border-theme-border rounded text-theme-text font-mono text-[11px]">
                Ctrl+S
              </kbd>{' '}
              to save
            </span>

            <button
              onClick={handleSave}
              disabled={loading || saving}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                savedFlag
                  ? 'bg-emerald-600 text-white'
                  : 'bg-theme-accent hover:opacity-90 text-white disabled:opacity-50'
              }`}
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedFlag ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{savedFlag ? 'Saved' : 'Save'}</span>
            </button>

            <button
              onClick={onClose}
              title="Close Editor"
              className="p-1.5 rounded-lg text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="px-4 py-2 bg-rose-500/10 border-b border-rose-500/20 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div className="flex-1 bg-theme-app overflow-hidden relative">
          {loading ? (
            <div className="flex-1 h-full flex items-center justify-center text-theme-text-muted text-sm gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-theme-accent" />
              <span>Loading file...</span>
            </div>
          ) : (
            <Editor
              height="100%"
              language={language}
              value={content}
              theme={activeTheme.type === 'dark' ? 'vs-dark' : 'vs'}
              onMount={handleEditorMount}
              onChange={(val) => {
                const next = val ?? '';
                setContent(next);
                contentRef.current = next;
              }}
              options={{
                fontFamily: "'JetBrains Mono', Consolas, monospace",
                fontSize: 13,
                lineHeight: 20,
                minimap: { enabled: true },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
                tabSize: 2,
                cursorBlinking: 'smooth',
                smoothScrolling: true,
                renderLineHighlight: 'all',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
