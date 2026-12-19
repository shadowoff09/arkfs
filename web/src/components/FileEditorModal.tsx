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
  LayoutContent,
  LayoutFooter,
  HStack,
  VStack,
  Text,
  Badge,
  Kbd,
  Button,
  IconButton,
  Banner,
  Center,
  Spinner,
  NavIcon,
  Divider,
} from '@astryxdesign/core';
import { colorVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import { Save, FileCode2, Check, Copy, WrapText, Map } from 'lucide-react';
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
    height: '68vh',
    backgroundColor: colorVars['--color-background-body'],
  },
  iconSm: {
    width: 16,
    height: 16,
  },
  iconXs: {
    width: 14,
    height: 14,
  },
  divider: {
    height: spacingVars['--spacing-3'],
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
  const [savedContent, setSavedContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);
  const [showMinimap, setShowMinimap] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });
  const [lineCount, setLineCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const contentRef = useRef('');

  const isDirty = !loading && content !== savedContent;
  const activeTheme = findTheme(currentThemeId || getActiveThemeId());
  const filename = filePath.split('/').pop() || filePath;
  const language = getMonacoLanguage(filename);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setConfirmDiscard(false);

    fetch(`/api/content?path=${encodeURIComponent(filePath)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
        return res.text();
      })
      .then((text) => {
        if (active) {
          setContent(text);
          setSavedContent(text);
          contentRef.current = text;
          setLineCount(text.split('\n').length);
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

  const handleRequestClose = useCallback(() => {
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

  const handleCopyAll = () => {
    navigator.clipboard.writeText(contentRef.current).then(() => {
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 1500);
    });
  };

  const handleSave = useCallback(async () => {
    if (loading || saving) return;
    setSaving(true);
    setError(null);

    try {
      const nextValue = contentRef.current;
      const res = await fetch(`/api/content?path=${encodeURIComponent(filePath)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: nextValue,
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      setSavedContent(nextValue);
      setConfirmDiscard(false);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1500);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save file');
    } finally {
      setSaving(false);
    }
  }, [filePath, loading, saving, onSaved]);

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

    const pos = editor.getPosition();
    if (pos) {
      setCursorPos({ line: pos.lineNumber, column: pos.column });
    }
    const model = editor.getModel();
    if (model) {
      setLineCount(model.getLineCount());
    }

    editor.onDidChangeCursorPosition((e) => {
      setCursorPos({ line: e.position.lineNumber, column: e.position.column });
    });

    editor.onDidChangeModelContent(() => {
      const m = editor.getModel();
      if (m) setLineCount(m.getLineCount());
    });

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
        if (!open) handleRequestClose();
      }}
      width="min(92vw, 1152px)"
      maxHeight="92vh"
      purpose="form"
    >
      <Layout
        header={
          <DialogHeader
            startContent={
              <NavIcon icon={<FileCode2 className={stylex.props(styles.iconSm).className} />} />
            }
            title={filename}
            subtitle={filePath}
            hasDivider
            onOpenChange={(open) => {
              if (!open) handleRequestClose();
            }}
            endContent={
              <HStack gap={2} align="center">
                {isDirty && <Badge label="Unsaved" variant="warning" />}
                <Badge label={language.toUpperCase()} variant="neutral" />
                <IconButton
                  size="sm"
                  variant="ghost"
                  label="Copy file contents"
                  tooltip={copiedFlag ? 'Copied!' : 'Copy contents'}
                  isDisabled={loading}
                  icon={
                    copiedFlag ? (
                      <Check className={stylex.props(styles.iconXs).className} />
                    ) : (
                      <Copy className={stylex.props(styles.iconXs).className} />
                    )
                  }
                  onClick={handleCopyAll}
                />
                <Kbd keys="mod+s" />
                <Button
                  size="sm"
                  variant={savedFlag ? 'secondary' : 'primary'}
                  label={savedFlag ? 'Saved' : 'Save'}
                  isLoading={saving}
                  isDisabled={loading || (!isDirty && !savedFlag)}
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
        }
        content={
          <LayoutContent padding={0} isScrollable={false}>
            <VStack gap={0}>
              {error && <Banner status="error" title={error} container="section" />}
              {confirmDiscard && (
                <Banner
                  status="warning"
                  title="You have unsaved changes"
                  description="Discard your edits and close the editor, or keep editing."
                  container="section"
                  endContent={
                    <HStack gap={2} align="center">
                      <Button
                        size="sm"
                        variant="ghost"
                        label="Keep editing"
                        onClick={() => setConfirmDiscard(false)}
                      />
                      <Button
                        size="sm"
                        variant="destructive"
                        label="Discard & close"
                        onClick={onClose}
                      />
                    </HStack>
                  }
                />
              )}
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
                      padding: { top: 12, bottom: 12 },
                      minimap: { enabled: showMinimap },
                      scrollBeyondLastLine: false,
                      wordWrap: wordWrap ? 'on' : 'off',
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
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack justify="between" align="center" width="100%" gap={3}>
              <HStack gap={2} align="center">
                <Text type="supporting" hasTabularNumbers>
                  Ln {cursorPos.line}, Col {cursorPos.column}
                </Text>
                <Divider orientation="vertical" xstyle={styles.divider} />
                <Text type="supporting" hasTabularNumbers>
                  {lineCount} {lineCount === 1 ? 'line' : 'lines'}
                </Text>
                <Divider orientation="vertical" xstyle={styles.divider} />
                <Text type="supporting">2 spaces</Text>
              </HStack>

              <HStack gap={1.5} align="center">
                <Button
                  size="sm"
                  variant={wordWrap ? 'secondary' : 'ghost'}
                  label="Wrap"
                  icon={<WrapText className={stylex.props(styles.iconXs).className} />}
                  onClick={() => setWordWrap((prev) => !prev)}
                />
                <Button
                  size="sm"
                  variant={showMinimap ? 'secondary' : 'ghost'}
                  label="Minimap"
                  icon={<Map className={stylex.props(styles.iconXs).className} />}
                  onClick={() => setShowMinimap((prev) => !prev)}
                />
              </HStack>
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
