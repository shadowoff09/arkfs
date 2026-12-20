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
  read_only?: boolean;
  max_upload_mb?: number | null;
}

export interface UploadTask {
  id: string;
  filename: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
  loadedBytes?: number;
  totalBytes?: number;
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
  read_only: boolean;
  trash_retention_days: number | null;
  max_upload_mb: number | null;
  session_ttl_days: number;
}

export type SortColumn = 'name' | 'size' | 'modified';
export type SortDirection = 'asc' | 'desc';
export type DateFormatMode = 'relative' | 'absolute';

export interface UserPreferences {
  defaultSortBy: SortColumn;
  defaultSortDir: SortDirection;
  showHiddenFiles: boolean;
  dateFormat: DateFormatMode;
  confirmBeforeTrash: boolean;
  editorFontSize: number;
  editorTabSize: 2 | 4;
  editorWordWrap: boolean;
  editorMinimap: boolean;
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
  astryxThemeKey?: 'y2k';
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

export interface SearchResultItem {
  name: string;
  path: string;
  is_dir: boolean;
  size: number;
  match_line?: string;
}

export interface FileInfo {
  name: string;
  path: string;
  is_dir: boolean;
  size: number;
  mime: string;
  modified: number | null;
  created: number | null;
  sha256: string | null;
  md5: string | null;
  item_count?: number;
  dir_count?: number;
}

export interface TrashItem {
  id: string;
  name: string;
  original_path: string;
  is_dir: boolean;
  size: number;
  deleted_at: number;
}

export interface ClipboardState {
  mode: 'copy' | 'cut';
  paths: string[];
}

export interface SystemMetrics {
  total_space: number;
  available_space: number;
  used_space: number;
  used_percent: number;
}

export interface ShareLink {
  token: string;
  path: string;
  created_at: number;
  expires_at: number | null;
  password?: string | null;
  max_downloads?: number | null;
  download_count?: number;
}
