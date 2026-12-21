import { defineTheme } from '@astryxdesign/core';
import { neutralTheme } from '@astryxdesign/theme-neutral';
import { y2kSlateTheme } from '../themes/y2kSlateTheme';
import { arkfsAstryxTheme } from '../themes/arkfsTheme';
import type {
  CustomThemeDefinition,
  ThemeFamily,
  ColorSchemeMode,
  VSCodeThemeData,
  VSCodeThemeRule,
} from '../types';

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

/**
 * ArkFS Theme Families Gallery
 */
export const THEME_FAMILIES: ThemeFamily[] = [
  {
    id: 'arkfs',
    name: 'ArkFS Signature',
    description: 'Clean monochrome canvas with high-contrast zinc accents',
    darkId: 'arkfs-dark',
    lightId: 'arkfs-light',
    accent: '#f5f5f5',
    darkBg: '#0a0a0a',
    lightBg: '#fcfcfc',
  },
  {
    id: 'berry',
    name: 'Berry',
    description: 'Vibrant magenta with warm plum undertones',
    darkId: 'berry-dark',
    lightId: 'berry-light',
    accent: '#e04090',
    darkBg: '#1b141d',
    lightBg: '#fbf4f8',
  },
  {
    id: 'forest',
    name: 'Forest',
    description: 'Earthy emerald green and deep sage',
    darkId: 'forest-dark',
    lightId: 'forest-light',
    accent: '#34d399',
    darkBg: '#0e1713',
    lightBg: '#f2f8f5',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Deep sea navy with luminous cyan accents',
    darkId: 'ocean-dark',
    lightId: 'ocean-light',
    accent: '#38bdf8',
    darkBg: '#0c161d',
    lightBg: '#f0f7fb',
  },
  {
    id: 'ember',
    name: 'Ember',
    description: 'Warm obsidian and bright flame orange',
    darkId: 'ember-dark',
    lightId: 'ember-light',
    accent: '#f97316',
    darkBg: '#1a1410',
    lightBg: '#fbf6f2',
  },
  {
    id: 'violet',
    name: 'Violet',
    description: 'Rich twilight indigo and electric lavender',
    darkId: 'violet-dark',
    lightId: 'violet-light',
    accent: '#a855f7',
    darkBg: '#15131f',
    lightBg: '#f6f5fb',
  },
];

export const BUILTIN_THEMES: CustomThemeDefinition[] = [
  // ARKFS SIGNATURE (Default)
  {
    id: 'arkfs-dark',
    name: 'ArkFS Signature',
    type: 'dark',
    family: 'arkfs',
    astryxThemeKey: 'arkfs',
    appColors: {
      bgApp: '#0a0a0a',
      bgSurface: '#121212',
      bgMuted: '#1a1a1a',
      borderColor: '#1f1f1f',
      textMain: '#f5f5f5',
      textMuted: '#8e8e8e',
      accent: '#f5f5f5',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0a0a0a',
        'editor.foreground': '#f5f5f5',
        'editor.lineHighlightBackground': '#141414',
        'editorLineNumber.foreground': '#525252',
        'editor.selectionBackground': '#262626',
      },
    },
  },
  {
    id: 'arkfs-light',
    name: 'ArkFS Signature Light',
    type: 'light',
    family: 'arkfs',
    astryxThemeKey: 'arkfs',
    appColors: {
      bgApp: '#fcfcfc',
      bgSurface: '#ffffff',
      bgMuted: '#f4f4f5',
      borderColor: '#e4e4e7',
      textMain: '#18181b',
      textMuted: '#71717a',
      accent: '#18181b',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#18181b',
        'editor.lineHighlightBackground': '#f4f4f5',
        'editorLineNumber.foreground': '#a1a1aa',
        'editor.selectionBackground': '#e4e4e7',
      },
    },
  },

  // BERRY (Vibrant Magenta)
  {
    id: 'berry-dark',
    name: 'Berry Dark',
    type: 'dark',
    family: 'berry',
    appColors: {
      bgApp: '#1b141d',
      bgSurface: '#231b26',
      bgMuted: '#302434',
      borderColor: '#3e2e43',
      textMain: '#fbeffb',
      textMuted: '#c5a3c9',
      accent: '#e04090',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1b141d',
        'editor.foreground': '#fbeffb',
        'editor.lineHighlightBackground': '#231b26',
        'editorLineNumber.foreground': '#7a5a80',
      },
    },
  },
  {
    id: 'berry-light',
    name: 'Berry Light',
    type: 'light',
    family: 'berry',
    appColors: {
      bgApp: '#fbf4f8',
      bgSurface: '#ffffff',
      bgMuted: '#f5e3ef',
      borderColor: '#eed1e6',
      textMain: '#471a39',
      textMuted: '#96487e',
      accent: '#d9267d',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#471a39',
        'editor.lineHighlightBackground': '#fbf4f8',
        'editorLineNumber.foreground': '#ba7ea8',
      },
    },
  },

  // FOREST (Emerald / Sage)
  {
    id: 'forest-dark',
    name: 'Forest Dark',
    type: 'dark',
    family: 'forest',
    appColors: {
      bgApp: '#0e1713',
      bgSurface: '#14211c',
      bgMuted: '#1d2e27',
      borderColor: '#2b4238',
      textMain: '#effcf5',
      textMuted: '#8eb8a3',
      accent: '#34d399',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0e1713',
        'editor.foreground': '#effcf5',
        'editor.lineHighlightBackground': '#14211c',
        'editorLineNumber.foreground': '#436956',
      },
    },
  },
  {
    id: 'forest-light',
    name: 'Forest Light',
    type: 'light',
    family: 'forest',
    appColors: {
      bgApp: '#f2f8f5',
      bgSurface: '#ffffff',
      bgMuted: '#e3efe8',
      borderColor: '#cce2d6',
      textMain: '#133827',
      textMuted: '#4a755f',
      accent: '#059669',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#133827',
        'editor.lineHighlightBackground': '#f2f8f5',
        'editorLineNumber.foreground': '#82a893',
      },
    },
  },

  // OCEAN (Cyan / Deep Sea)
  {
    id: 'ocean-dark',
    name: 'Ocean Dark',
    type: 'dark',
    family: 'ocean',
    appColors: {
      bgApp: '#0c161d',
      bgSurface: '#12202b',
      bgMuted: '#1a2c3a',
      borderColor: '#263e52',
      textMain: '#eef8fc',
      textMuted: '#8bb3cc',
      accent: '#38bdf8',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0c161d',
        'editor.foreground': '#eef8fc',
        'editor.lineHighlightBackground': '#12202b',
        'editorLineNumber.foreground': '#3e627d',
      },
    },
  },
  {
    id: 'ocean-light',
    name: 'Ocean Light',
    type: 'light',
    family: 'ocean',
    appColors: {
      bgApp: '#f0f7fb',
      bgSurface: '#ffffff',
      bgMuted: '#e1eef6',
      borderColor: '#cbe0ed',
      textMain: '#0f3147',
      textMuted: '#476e8a',
      accent: '#0284c7',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#0f3147',
        'editor.lineHighlightBackground': '#f0f7fb',
        'editorLineNumber.foreground': '#84a5be',
      },
    },
  },

  // EMBER (Warm Amber / Orange)
  {
    id: 'ember-dark',
    name: 'Ember Dark',
    type: 'dark',
    family: 'ember',
    appColors: {
      bgApp: '#1a1410',
      bgSurface: '#241b16',
      bgMuted: '#32261e',
      borderColor: '#46352a',
      textMain: '#fdf5ef',
      textMuted: '#c5a38d',
      accent: '#f97316',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1a1410',
        'editor.foreground': '#fdf5ef',
        'editor.lineHighlightBackground': '#241b16',
        'editorLineNumber.foreground': '#6e513f',
      },
    },
  },
  {
    id: 'ember-light',
    name: 'Ember Light',
    type: 'light',
    family: 'ember',
    appColors: {
      bgApp: '#fbf6f2',
      bgSurface: '#ffffff',
      bgMuted: '#f5ebe1',
      borderColor: '#ebdbcc',
      textMain: '#3d2514',
      textMuted: '#875d3f',
      accent: '#ea580c',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#3d2514',
        'editor.lineHighlightBackground': '#fbf6f2',
        'editorLineNumber.foreground': '#b59279',
      },
    },
  },

  // VIOLET (Lavender / Purple)
  {
    id: 'violet-dark',
    name: 'Violet Dark',
    type: 'dark',
    family: 'violet',
    appColors: {
      bgApp: '#15131f',
      bgSurface: '#1e1a2c',
      bgMuted: '#2a243d',
      borderColor: '#3d3457',
      textMain: '#f6f4fd',
      textMuted: '#aba0cc',
      accent: '#a855f7',
    },
    monacoTheme: {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#15131f',
        'editor.foreground': '#f6f4fd',
        'editor.lineHighlightBackground': '#1e1a2c',
        'editorLineNumber.foreground': '#605187',
      },
    },
  },
  {
    id: 'violet-light',
    name: 'Violet Light',
    type: 'light',
    family: 'violet',
    appColors: {
      bgApp: '#f6f5fb',
      bgSurface: '#ffffff',
      bgMuted: '#edeaf6',
      borderColor: '#ddd7ee',
      textMain: '#2a1e47',
      textMuted: '#665391',
      accent: '#9333ea',
    },
    monacoTheme: {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#2a1e47',
        'editor.lineHighlightBackground': '#f6f5fb',
        'editorLineNumber.foreground': '#9f90c4',
      },
    },
  },

  // Classic Presets
  {
    id: 'dark',
    name: 'Zinc Dark',
    type: 'dark',
    family: 'classic',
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
    family: 'classic',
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
    family: 'classic',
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
    family: 'classic',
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
    family: 'classic',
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
    family: 'classic',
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
    family: 'classic',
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
    family: 'classic',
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

export type { ColorSchemeMode } from '../types';
const CUSTOM_THEMES_KEY = 'arkfs_custom_themes';
const ACTIVE_THEME_KEY = 'arkfs_active_theme';
const COLOR_SCHEME_KEY = 'arkfs_color_scheme';

const astryxThemeCache = new Map<string, ReturnType<typeof defineTheme>>();

export function getAstryxTheme(
  definition: CustomThemeDefinition,
  uiFontStack?: string,
  editorFontStack?: string,
) {
  const bodyFont =
    uiFontStack ||
    '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
  const codeFont =
    editorFontStack ||
    '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const cacheKey = `${definition.id}:${definition.type}:${definition.appColors.accent}:${definition.appColors.bgApp}:${bodyFont}:${codeFont}`;
  const cached = astryxThemeCache.get(cacheKey);
  if (cached) return cached;

  if (definition.astryxThemeKey === 'arkfs' || definition.id.startsWith('arkfs-')) {
    const built = defineTheme({
      name: `arkfs-signature-${definition.id}`,
      extends: arkfsAstryxTheme,
      tokens: {
        '--font-family-body': bodyFont,
        '--font-family-heading': bodyFont,
        '--font-family-code': codeFont,
      },
    });
    astryxThemeCache.set(cacheKey, built);
    return built;
  }
  if (definition.astryxThemeKey === 'y2k') {
    const built = defineTheme({
      name: `arkfs-y2k-${definition.id}`,
      extends: y2kSlateTheme,
      tokens: {
        '--color-border-control': definition.type === 'dark' ? '#ffffff1e' : '#00000024',
        '--font-family-body': bodyFont,
        '--font-family-heading': bodyFont,
        '--font-family-code': codeFont,
        '--font-weight-normal': '400',
        '--font-weight-medium': '500',
        '--font-weight-semibold': '600',
        '--font-weight-bold': '600',
      },
    });
    astryxThemeCache.set(cacheKey, built);
    return built;
  }

  const onAccent = bestOnColor(definition.appColors.accent);
  const built = defineTheme({
    name: `arkfs-${definition.id}`,
    extends: neutralTheme,
    tokens: {
      '--color-accent': definition.appColors.accent,
      '--color-accent-muted': definition.type === 'dark' ? '#ffffff18' : '#00000012',
      '--color-on-accent': onAccent,
      '--color-text-accent': definition.appColors.accent,
      '--color-icon-accent': definition.appColors.accent,
      '--color-neutral': definition.type === 'dark' ? '#ffffff1a' : '#00000014',
      '--color-background-body': definition.appColors.bgApp,
      '--color-background-surface': definition.appColors.bgSurface,
      '--color-background-card': definition.appColors.bgSurface,
      '--color-background-popover': definition.appColors.bgSurface,
      '--color-background-muted': definition.appColors.bgMuted,
      '--color-background-inverted': definition.type === 'dark' ? '#f4f4f5' : '#18181b',
      '--color-border': definition.appColors.borderColor,
      '--color-border-emphasized': definition.appColors.borderColor,
      '--color-border-control': definition.type === 'dark' ? '#ffffff1e' : '#00000024',
      '--color-text-primary': definition.appColors.textMain,
      '--color-text-secondary': definition.appColors.textMuted,
      '--color-icon-primary': definition.appColors.textMain,
      '--color-icon-secondary': definition.appColors.textMuted,
      '--font-family-body': bodyFont,
      '--font-family-heading': bodyFont,
      '--font-family-code': codeFont,
      '--font-weight-normal': '400',
      '--font-weight-medium': '500',
      '--font-weight-semibold': '600',
      '--font-weight-bold': '600',
      '--shadow-high':
        definition.type === 'dark'
          ? '0 4px 12px rgba(0, 0, 0, 0.45), 0 16px 32px rgba(0, 0, 0, 0.65)'
          : '0 4px 6px rgba(0, 0, 0, 0.08), 0 12px 24px rgba(0, 0, 0, 0.12)',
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
  // Legacy alias mapping: map any old keys to arkfs-dark/light
  let resolvedId = themeId;
  if (resolvedId === 'dark') {
    resolvedId = 'arkfs-dark';
  } else if (resolvedId === 'light') {
    resolvedId = 'arkfs-light';
  } else if (resolvedId.startsWith('grove-')) {
    resolvedId = resolvedId.endsWith('light') ? 'forest-light' : 'forest-dark';
  } else if (resolvedId.startsWith('iris-')) {
    resolvedId = resolvedId.endsWith('light') ? 'violet-light' : 'violet-dark';
  }

  const all = getAllThemes();
  return all.find((t) => t.id === resolvedId) || BUILTIN_THEMES[0];
}

export function getColorScheme(): ColorSchemeMode {
  try {
    const saved = localStorage.getItem(COLOR_SCHEME_KEY);
    if (saved === 'system' || saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'system';
}

export function setColorScheme(mode: ColorSchemeMode): void {
  try {
    localStorage.setItem(COLOR_SCHEME_KEY, mode);
  } catch {
    // Ignore
  }
}

export function getActiveThemeId(fallback?: string): string {
  try {
    const saved = localStorage.getItem(ACTIVE_THEME_KEY);
    if (saved) {
      if (saved === 'dark') {
        return 'arkfs-dark';
      }
      if (saved === 'light') {
        return 'arkfs-light';
      }
      return saved;
    }
  } catch {
    // Ignore
  }
  return fallback || 'arkfs-dark';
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

  const name = parsed.name || 'Imported Theme';
  const id = `vscode-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const isLight =
    parsed.type === 'light' ||
    Boolean(parsed.name && parsed.name.toLowerCase().includes('light'));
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
    colors['badge.background'] ||
    (type === 'dark' ? '#333333' : '#e4e4e4');
  const borderColor =
    colors['editorGroup.border'] ||
    colors['sideBar.border'] ||
    colors['panel.border'] ||
    (type === 'dark' ? '#3c3c3c' : '#e0e0e0');
  const textMain =
    colors['editor.foreground'] ||
    colors['foreground'] ||
    (type === 'dark' ? '#cccccc' : '#333333');
  const textMuted =
    colors['descriptionForeground'] ||
    colors['editorLineNumber.foreground'] ||
    (type === 'dark' ? '#888888' : '#717171');
  const accent =
    colors['activityBarBadge.background'] ||
    colors['button.background'] ||
    colors['focusBorder'] ||
    (type === 'dark' ? '#f5f5f5' : '#18181b');

  const monacoRules: VSCodeThemeRule[] = [];
  if (Array.isArray(parsed.tokenColors)) {
    for (const entry of parsed.tokenColors) {
      if (entry.scope && entry.settings) {
        const scopes = Array.isArray(entry.scope) ? entry.scope : [entry.scope];
        for (const scope of scopes) {
          monacoRules.push({
            token: scope,
            foreground: entry.settings.foreground,
            background: entry.settings.background,
            fontStyle: entry.settings.fontStyle,
          });
        }
      }
    }
  }

  return {
    id,
    name,
    type,
    family: 'custom',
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
      rules: monacoRules,
      colors: {
        'editor.background': bgEditor,
        'editor.foreground': textMain,
        'editor.lineHighlightBackground': bgSurface,
        'editorLineNumber.foreground': textMuted,
        ...colors,
      },
    },
  };
}
