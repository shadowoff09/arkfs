import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Divider,
  SegmentedControl,
  SegmentedControlItem,
  Table,
  Markdown,
} from '@astryxdesign/core';
import { colorVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import { Save, FileCode2, Check, Copy, WrapText, Map, Eye, Code2, Table as TableIcon } from 'lucide-react';
import { findTheme, getActiveThemeId } from '../utils/theme';
import { resolveEditorFontStack } from '../utils/fonts';
import { ModalHeader } from './ModalHeader';
import { loadUserPreferences, subscribeUserPreferences } from '../utils/preferences';
import type { UserPreferences } from '../types';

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
    overflow: 'hidden',
  },
  previewScroll: {
    height: '100%',
    overflowY: 'auto',
    padding: spacingVars['--spacing-6'],
  },
  tableScroll: {
    height: '100%',
    overflow: 'auto',
    padding: spacingVars['--spacing-4'],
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

function parseDelimitedText(raw: string, delimiter: string): { headers: string[]; rows: string[][] } {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inQuotes) {
      if (ch === '"' && raw[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && raw[i + 1] === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (rows.length === 0) return { headers: [], rows: [] };
  const headers = rows[0].map((h, i) => h.trim() || `Column ${i + 1}`);
  return { headers, rows: rows.slice(1) };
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
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(() => loadUserPreferences());
  const [wordWrap, setWordWrap] = useState(() => loadUserPreferences().editorWordWrap);
  const [showMinimap, setShowMinimap] = useState(() => loadUserPreferences().editorMinimap);

  useEffect(() => {
    return subscribeUserPreferences((next) => {
      setUserPrefs(next);
      setWordWrap(next.editorWordWrap);
      setShowMinimap(next.editorMinimap);
    });
  }, []);
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });
  const [lineCount, setLineCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const contentRef = useRef('');
  const monacoRef = useRef<typeof monaco | null>(null);

  const isDirty = !loading && content !== savedContent;
  const activeTheme = findTheme(currentThemeId || getActiveThemeId());
  const monacoThemeName = activeTheme.monacoTheme ? 'arkfs-active-theme' : (activeTheme.type === 'dark' ? 'vs-dark' : 'vs');

  const applyMonacoTheme = useCallback((monacoInstance: typeof monaco) => {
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
  }, [activeTheme]);

  useEffect(() => {
    if (monacoRef.current) {
      applyMonacoTheme(monacoRef.current);
    }
  }, [applyMonacoTheme]);
  const filename = filePath.split('/').pop() || filePath;
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const isMarkdown = ext === 'md' || ext === 'markdown' || ext === 'mdx';
  const isCsv = ext === 'csv' || ext === 'tsv';
  const supportsPreview = isMarkdown || isCsv;
  const [viewMode, setViewMode] = useState<'code' | 'preview'>(() =>
    isMarkdown || isCsv ? 'preview' : 'code'
  );
  const language = getMonacoLanguage(filename);

  const csvData = useMemo(() => {
    if (!isCsv) return null;
    const { headers, rows } = parseDelimitedText(content, ext === 'tsv' ? '\t' : ',');
    const columns = headers.map((h, i) => ({
      key: `col_${i}`,
      header: h,
    }));
    const data = rows.slice(0, 500).map((row, idx) => {
      const obj: Record<string, unknown> = { id: `row_${idx}` };
      headers.forEach((_, i) => {
        obj[`col_${i}`] = row[i] ?? '';
      });
      return obj;
    });
    return { columns, data, totalRows: rows.length };
  }, [content, ext, isCsv]);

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
    monacoRef.current = monacoInstance;
    applyMonacoTheme(monacoInstance);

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
      aria-label={filename}
      onOpenChange={(open) => {
        if (!open) handleRequestClose();
      }}
      width="min(92vw, 1152px)"
      maxHeight="92vh"
      purpose="form"
    >
      <Layout
        header={
          <ModalHeader
            icon={<FileCode2 className={stylex.props(styles.iconSm).className} />}
            title={filename}
            subtitle={filePath}
            onClose={handleRequestClose}
            endContent={
              <HStack gap={2} align="center">
                {supportsPreview && (
                  <SegmentedControl
                    label="Editor view mode"
                    value={viewMode}
                    onChange={(v) => setViewMode(v as 'code' | 'preview')}
                    size="sm"
                  >
                    <SegmentedControlItem
                      value="preview"
                      label={isCsv ? 'Table' : 'Preview'}
                      icon={
                        isCsv ? (
                          <TableIcon className={stylex.props(styles.iconXs).className} />
                        ) : (
                          <Eye className={stylex.props(styles.iconXs).className} />
                        )
                      }
                    />
                    <SegmentedControlItem
                      value="code"
                      label="Code"
                      icon={<Code2 className={stylex.props(styles.iconXs).className} />}
                    />
                  </SegmentedControl>
                )}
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
                ) : viewMode === 'preview' && isMarkdown ? (
                  <VStack xstyle={styles.previewScroll}>
                    <Markdown>{content || '*Empty file*'}</Markdown>
                  </VStack>
                ) : viewMode === 'preview' && isCsv && csvData ? (
                  <VStack gap={2} xstyle={styles.tableScroll}>
                    {csvData.totalRows > 500 && (
                      <Banner
                        status="info"
                        title={`Showing first 500 of ${csvData.totalRows} rows`}
                        container="section"
                      />
                    )}
                    <Table
                      columns={csvData.columns}
                      data={csvData.data}
                      density="compact"
                      dividers="rows"
                      aria-label={`${filename} preview`}
                    />
                  </VStack>
                ) : (
                  <Editor
                    height="100%"
                    language={language}
                    value={content}
                    theme={monacoThemeName}
                    beforeMount={(monacoInstance) => {
                      monacoRef.current = monacoInstance;
                      applyMonacoTheme(monacoInstance);
                    }}
                    onMount={handleEditorMount}
                    onChange={(val) => {
                      const next = val ?? '';
                      setContent(next);
                      contentRef.current = next;
                    }}
                    options={{
                      fontFamily: resolveEditorFontStack(userPrefs.editorFont),
                      fontSize: userPrefs.editorFontSize,
                      lineHeight: Math.round(userPrefs.editorFontSize * 1.54),
                      padding: { top: 12, bottom: 12 },
                      minimap: { enabled: showMinimap },
                      scrollBeyondLastLine: false,
                      wordWrap: wordWrap ? 'on' : 'off',
                      automaticLayout: true,
                      tabSize: userPrefs.editorTabSize,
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
