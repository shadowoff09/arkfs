export interface CustomThemeDefinition {
  id: string;
  name: string;
  type: 'dark' | 'light';
  family?: string;
  astryxThemeKey?: string;
  appColors: {
    bgApp: string;
    bgSurface: string;
    bgMuted: string;
    borderColor: string;
    textMain: string;
    textMuted: string;
    accent: string;
  };
  monacoTheme?: {
    base: 'vs' | 'vs-dark';
    inherit: boolean;
    rules: VSCodeThemeRule[];
    colors: Record<string, string>;
  };
}

export interface ThemeFamily {
  id: string;
  name: string;
  description: string;
  darkId: string;
  lightId: string;
  accent: string;
  darkBg: string;
  lightBg: string;
}

export interface VSCodeThemeRule {
  token?: string;
  foreground?: string;
  background?: string;
  fontStyle?: string;
}

export interface VSCodeThemeData {
  name?: string;
  type?: 'dark' | 'light';
  colors?: Record<string, string>;
  tokenColors?: Array<{
    name?: string;
    scope?: string | string[];
    settings?: {
      foreground?: string;
      background?: string;
      fontStyle?: string;
    };
  }>;
}

export type ColorSchemeMode = 'system' | 'light' | 'dark';
