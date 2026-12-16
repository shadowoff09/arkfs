import { useCallback, useEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import jsonWorker from 'monaco-editor/language/json/json.worker.js?worker';
import cssWorker from 'monaco-editor/language/css/css.worker.js?worker';
import htmlWorker from 'monaco-editor/language/html/html.worker.js?worker';
import tsWorker from 'monaco-editor/language/typescript/ts.worker.js?worker';
import {
  Dialog,
  DialogHeader,
  Layout,
  LayoutHeader,
  LayoutContent,
  HStack,
  VStack,
  Text,
  Badge,
  Kbd,
  Button,
  Banner,
  Center,
  Spinner,
  NavIcon,
} from '@astryxdesign/core';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import { Save, FileCode2, Check } from 'lucide-react';
import { findTheme, getActiveThemeId } from '../utils/theme';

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

interface FileEditorModalProps {
  filePath: string;
  onClose: () => void;
  onSaved: () => void;
  currentThemeId?: string;
}

const styles = stylex.create({
  editorContainer: {
    height: '72vh',
    backgroundColor: colorVars['--color-background-body'],
  },
  iconSm: {
    width: 16,
    height: 16,
  },
});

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

export function FileEditorModal({
  filePath,
  onClose,
  onSaved,
  currentThemeId,
}: FileEditorModalProps) {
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
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width="min(92vw, 1152px)"
      maxHeight="92vh"
      padding={0}
      purpose="form"
    >
      <Layout height="auto">
        <LayoutHeader hasDivider>
          <DialogHeader
            title={
              <HStack gap={2} align="center">
                <NavIcon icon={<FileCode2 className={stylex.props(styles.iconSm).className} />} />
                <Text type="large">{filename}</Text>
                <Badge label={language.toUpperCase()} />
              </HStack>
            }
            subtitle={filePath}
            onOpenChange={(open) => {
              if (!open) onClose();
            }}
            endContent={
              <HStack gap={2} align="center">
                <Kbd keys="mod+s" />
                <Button
                  size="sm"
                  variant={savedFlag ? 'secondary' : 'primary'}
                  label={savedFlag ? 'Saved' : 'Save'}
                  isLoading={saving}
                  isDisabled={loading}
                  icon={
                    savedFlag ? (
                      <Check className={stylex.props(styles.iconSm).className} />
                    ) : (
                      <Save className={stylex.props(styles.iconSm).className} />
                    )
                  }
                  onClick={handleSave}
                />
              </HStack>
            }
          />
        </LayoutHeader>

        <LayoutContent padding={0} isScrollable={false}>
          <VStack gap={0}>
            {error && <Banner status="error" title={error} container="section" />}
            <VStack xstyle={styles.editorContainer}>
              {loading ? (
                <Center height="100%">
                  <HStack gap={2} align="center">
                    <Spinner size="sm" />
                    <Text type="supporting">Loading file...</Text>
                  </HStack>
                </Center>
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
            </VStack>
          </VStack>
        </LayoutContent>
      </Layout>
    </Dialog>
  );
}
