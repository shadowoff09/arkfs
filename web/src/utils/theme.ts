import { defineTheme } from '@astryxdesign/core';
import { neutralTheme } from '@astryxdesign/theme-neutral';
import { y2kSlateTheme } from '../themes/y2kSlateTheme';
import type { CustomThemeDefinition, VSCodeThemeData, VSCodeThemeRule } from '../types';

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '').slice(0, 6);
  if (clean.length !== 6) return 0;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(clean.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = hexLuminance(hexA);
  const l2 = hexLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function bestOnColor(bgHex: string): string {
  return contrastRatio('#ffffff', bgHex) >= contrastRatio('#09090b', bgHex)
    ? '#ffffff'
    : '#09090b';
}

export const BUILTIN_THEMES: CustomThemeDefinition[] = [
  {
    id: 'dark',
    name: 'Zinc Dark (Default)',
    type: 'dark',
    appColors: {
      bgApp: '#09090b',
      bgSurface: '#141417',
      bgMuted: '#202024',
      borderColor: '#27272a',
      textMain: '#f4f4f5',
      textMuted: '#a1a1aa',
      accent: '#3b82f6',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#09090b',
        'editor.foreground': '#f4f4f5',
        'editor.lineHighlightBackground': '#18181b',
        'editorLineNumber.foreground': '#52525b',
      },
    },
  },
  {
    id: 'github-dark',
    name: 'GitHub Dark',
    type: 'dark',
    appColors: {
      bgApp: '#0d1117',
      bgSurface: '#161b22',
      bgMuted: '#21262d',
      borderColor: '#30363d',
      textMain: '#c9d1d9',
      textMuted: '#8b949e',
      accent: '#58a6ff',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#c9d1d9',
        'editor.lineHighlightBackground': '#161b22',
        'editorLineNumber.foreground': '#484f58',
      },
    },
  },
  {
    id: 'dracula',
    name: 'Dracula',
    type: 'dark',
    appColors: {
      bgApp: '#282a36',
      bgSurface: '#343746',
      bgMuted: '#44475a',
      borderColor: '#4d5166',
      textMain: '#f8f8f2',
      textMuted: '#9aa4d6',
      accent: '#bd93f9',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#282a36',
        'editor.foreground': '#f8f8f2',
        'editor.lineHighlightBackground': '#343746',
        'editorLineNumber.foreground': '#6272a4',
      },
    },
  },
  {
    id: 'nord',
    name: 'Nord',
    type: 'dark',
    appColors: {
      bgApp: '#242933',
      bgSurface: '#2e3440',
      bgMuted: '#3b4252',
      borderColor: '#434c5e',
      textMain: '#eceff4',
      textMuted: '#d8dee9',
      accent: '#88c0d0',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#242933',
        'editor.foreground': '#eceff4',
        'editor.lineHighlightBackground': '#2e3440',
        'editorLineNumber.foreground': '#4c566a',
      },
    },
  },
  {
    id: 'one-dark',
    name: 'One Dark Pro',
    type: 'dark',
    appColors: {
      bgApp: '#1e2127',
      bgSurface: '#282c34',
      bgMuted: '#353b45',
      borderColor: '#3e4451',
      textMain: '#abb2bf',
      textMuted: '#9ca3b2',
      accent: '#61afef',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1e2127',
        'editor.foreground': '#abb2bf',
        'editor.lineHighlightBackground': '#282c34',
        'editorLineNumber.foreground': '#4b5263',
      },
    },
  },
  {
    id: 'light',
    name: 'Clean Light',
    type: 'light',
    appColors: {
      bgApp: '#f8fafc',
      bgSurface: '#ffffff',
      bgMuted: '#f1f5f9',
      borderColor: '#e2e8f0',
      textMain: '#0f172a',
      textMuted: '#64748b',
      accent: '#2563eb',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#0f172a',
        'editor.lineHighlightBackground': '#f8fafc',
        'editorLineNumber.foreground': '#94a3b8',
      },
    },
  },
  {
    id: 'y2k-dark',
    name: 'Y2K Slate Dark',
    type: 'dark',
    astryxThemeKey: 'y2k',
    appColors: {
      bgApp: '#0b0f17',
      bgSurface: '#111827',
      bgMuted: '#1e293b',
      borderColor: '#334155',
      textMain: '#f1f5f9',
      textMuted: '#94a3b8',
      accent: '#2563eb',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0b0f17',
        'editor.foreground': '#f1f5f9',
        'editor.lineHighlightBackground': '#111827',
        'editorLineNumber.foreground': '#475569',
      },
    },
  },
  {
    id: 'y2k-light',
    name: 'Y2K Slate Light',
    type: 'light',
    astryxThemeKey: 'y2k',
    appColors: {
      bgApp: '#e2e8f0',
      bgSurface: '#f8fafc',
      bgMuted: '#dfe6ef',
      borderColor: '#cbd5e1',
      textMain: '#0f172a',
      textMuted: '#475569',
      accent: '#1d4ed8',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#f8fafc',
        'editor.foreground': '#0f172a',
        'editor.lineHighlightBackground': '#e2e8f0',
        'editorLineNumber.foreground': '#64748b',
      },
    },
  },
];

const CUSTOM_THEMES_KEY = 'arkfs_custom_themes';
const ACTIVE_THEME_KEY = 'arkfs_active_theme';

const astryxThemeCache = new Map<string, ReturnType<typeof defineTheme>>();

export function getAstryxTheme(definition: CustomThemeDefinition) {
  if (definition.astryxThemeKey === 'y2k') {
    return y2kSlateTheme;
  }

  const cacheKey = `${definition.id}:${definition.type}:${definition.appColors.accent}:${definition.appColors.bgApp}`;
  const cached = astryxThemeCache.get(cacheKey);
  if (cached) return cached;

  const onAccent = bestOnColor(definition.appColors.accent);
  const built = defineTheme({
    name: `arkfs-${definition.id}`,
    extends: neutralTheme,
    tokens: {
      '--color-accent': definition.appColors.accent,
      '--color-on-accent': onAccent,
      '--color-text-accent': definition.appColors.accent,
      '--color-icon-accent': definition.appColors.accent,
      '--color-background-body': definition.appColors.bgApp,
      '--color-background-surface': definition.appColors.bgSurface,
      '--color-background-card': definition.appColors.bgSurface,
      '--color-background-popover': definition.appColors.bgSurface,
      '--color-background-muted': definition.appColors.bgMuted,
      '--color-border': definition.appColors.borderColor,
      '--color-border-emphasized': definition.appColors.borderColor,
      '--color-text-primary': definition.appColors.textMain,
      '--color-text-secondary': definition.appColors.textMuted,
      '--color-icon-primary': definition.appColors.textMain,
      '--color-icon-secondary': definition.appColors.textMuted,
    },
  });

  astryxThemeCache.set(cacheKey, built);
  return built;
}

export function getCustomThemes(): CustomThemeDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore error
  }
  return [];
}

export function saveCustomThemes(themes: CustomThemeDefinition[]): void {
  try {
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(themes));
  } catch {
    // Ignore error
  }
}

export function getAllThemes(): CustomThemeDefinition[] {
  return [...BUILTIN_THEMES, ...getCustomThemes()];
}

export function findTheme(themeId: string): CustomThemeDefinition {
  const all = getAllThemes();
  return all.find((t) => t.id === themeId) || BUILTIN_THEMES[0];
}

export function getActiveThemeId(fallback?: string): string {
  try {
    const saved = localStorage.getItem(ACTIVE_THEME_KEY);
    if (saved) return saved;
  } catch {
    // Ignore
  }
  return fallback || 'dark';
}

export function applyTheme(themeId: string): CustomThemeDefinition {
  const theme = findTheme(themeId);
  try {
    localStorage.setItem(ACTIVE_THEME_KEY, theme.id);
  } catch {
    // Ignore
  }
  return theme;
}

export function parseVSCodeThemeJson(jsonString: string): CustomThemeDefinition {
  const parsed = JSON.parse(jsonString) as VSCodeThemeData;

  const name = parsed.name || 'Imported VSCode Theme';
  const id = `vscode-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const isLight =
    parsed.type === 'light' ||
    (parsed.name && parsed.name.toLowerCase().includes('light'));
  const type: 'dark' | 'light' = isLight ? 'light' : 'dark';

  const colors = parsed.colors || {};

  const bgEditor =
    colors['editor.background'] ||
    colors['terminal.background'] ||
    (type === 'dark' ? '#1e1e1e' : '#ffffff');
  const bgSurface =
    colors['sideBar.background'] ||
    colors['activityBar.background'] ||
    colors['panel.background'] ||
    (type === 'dark' ? '#252526' : '#f3f3f3');
  const bgMuted =
    colors['editorWidget.background'] ||
    colors['list.hoverBackground'] ||
    (type === 'dark' ? '#2a2d2e' : '#e8e8e8');
  const borderColor =
    colors['sideBar.border'] ||
    colors['panel.border'] ||
    colors['editorGroup.border'] ||
    colors['focusBorder'] ||
    (type === 'dark' ? '#333333' : '#d4d4d4');
  const textMain =
    colors['foreground'] ||
    colors['editor.foreground'] ||
    (type === 'dark' ? '#d4d4d4' : '#333333');
  const textMuted =
    colors['descriptionForeground'] ||
    colors['sideBarTitle.foreground'] ||
    (type === 'dark' ? '#858585' : '#717171');
  const accent =
    colors['activityBarBadge.background'] ||
    colors['button.background'] ||
    colors['focusBorder'] ||
    colors['badge.background'] ||
    '#3b82f6';

  const rules: VSCodeThemeRule[] = [];
  if (Array.isArray(parsed.tokenColors)) {
    for (const tc of parsed.tokenColors) {
      if (!tc.settings) continue;
      const scopes = Array.isArray(tc.scope)
        ? tc.scope
        : typeof tc.scope === 'string'
        ? tc.scope.split(',').map((s) => s.trim())
        : [''];

      for (const scope of scopes) {
        if (!scope) continue;
        rules.push({
          token: scope,
          foreground: tc.settings.foreground?.replace(/^#/, ''),
          background: tc.settings.background?.replace(/^#/, ''),
          fontStyle: tc.settings.fontStyle,
        });
      }
    }
  }

  const monacoColors: Record<string, string> = {};
  for (const [k, v] of Object.entries(colors)) {
    if (typeof v === 'string') {
      monacoColors[k] = v;
    }
  }

  return {
    id,
    name,
    type,
    appColors: {
      bgApp: bgEditor,
      bgSurface,
      bgMuted,
      borderColor,
      textMain,
      textMuted,
      accent,
    },
    monacoTheme: {
      base: type === 'dark' ? 'vs-dark' : 'vs',
      inherit: true,
      rules,
      colors: monacoColors,
    },
  };
}
