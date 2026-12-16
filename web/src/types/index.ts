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
}

export interface UploadTask {
  id: string;
  filename: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}
