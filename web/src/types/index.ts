export interface FileItem {
  name: string;
  is_dir: boolean;
  size: number;
  modified: number | null;
}

export interface DirectoryListing {
  path: string;
  items: FileItem[];
}

export interface AuthConfig {
  oidc_enabled: boolean;
  password_enabled: boolean;
  authenticated: boolean;
  username: string | null;
  is_admin: boolean;
  default_theme?: string;
  default_layout?: string;
}

export interface UploadTask {
  id: string;
  filename: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

export type ExplorerLayout = 'table' | 'grid' | 'compact';

export interface AdminSettings {
  oidc_issuer_url: string | null;
  oidc_client_id: string | null;
  oidc_redirect_url: string | null;
  oidc_configured: boolean;
  password_configured: boolean;
  default_theme: string;
  default_layout: string;
}

export interface VSCodeThemeRule {
  token?: string;
  foreground?: string;
  background?: string;
  fontStyle?: string;
}

export interface VSCodeThemeData {
  name: string;
  type: 'dark' | 'light';
  colors?: Record<string, string>;
  tokenColors?: Array<{
    name?: string;
    scope?: string | string[];
    settings: {
      foreground?: string;
      background?: string;
      fontStyle?: string;
    };
  }>;
}

export interface CustomThemeDefinition {
  id: string;
  name: string;
  type: 'dark' | 'light';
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
    base: 'vs' | 'vs-dark' | 'hc-black';
    inherit: boolean;
    rules: VSCodeThemeRule[];
    colors: Record<string, string>;
  };
}
