export interface FontOption {
  id: string;
  label: string;
  stack: string;
}

export const UI_FONT_OPTIONS: FontOption[] = [
  {
    id: 'montserrat',
    label: 'Montserrat (Default)',
    stack: '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: 'inter',
    label: 'Inter',
    stack: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    stack: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: 'system',
    label: 'System Sans',
    stack: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
];

export const EDITOR_FONT_OPTIONS: FontOption[] = [
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono (Default)',
    stack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  {
    id: 'fira-code',
    label: 'Fira Code',
    stack: '"Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  {
    id: 'source-code-pro',
    label: 'Source Code Pro',
    stack: '"Source Code Pro", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  {
    id: 'cascadia-code',
    label: 'Cascadia Code',
    stack: '"Cascadia Code", "Cascadia Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  {
    id: 'system-mono',
    label: 'System Monospace',
    stack: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
];

export function resolveUiFontStack(id?: string): string {
  return (UI_FONT_OPTIONS.find((f) => f.id === id) ?? UI_FONT_OPTIONS[0]).stack;
}

export function resolveEditorFontStack(id?: string): string {
  return (EDITOR_FONT_OPTIONS.find((f) => f.id === id) ?? EDITOR_FONT_OPTIONS[0]).stack;
}
