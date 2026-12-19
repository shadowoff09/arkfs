import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import {
  Folder,
  File,
  FileCode2,
  FileText,
  FileImage,
  FileArchive,
  FileVideo,
  FileAudio,
  FileSpreadsheet,
  FileKey,
  Database,
  Terminal,
  Cpu,
} from 'lucide-react';

interface FileIconProps {
  isDir: boolean;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const styles = stylex.create({
  sm: { width: 20, height: 20, flexShrink: 0 },
  md: { width: 32, height: 32, flexShrink: 0 },
  lg: { width: 48, height: 48, flexShrink: 0 },
  dir: { color: colorVars['--color-icon-yellow'] },
  shell: { color: colorVars['--color-icon-green'] },
  binary: { color: colorVars['--color-icon-secondary'] },
  code: { color: colorVars['--color-icon-blue'] },
  config: { color: colorVars['--color-icon-yellow'] },
  db: { color: colorVars['--color-icon-cyan'] },
  sheet: { color: colorVars['--color-icon-green'] },
  doc: { color: colorVars['--color-icon-primary'] },
  image: { color: colorVars['--color-icon-teal'] },
  audio: { color: colorVars['--color-icon-pink'] },
  video: { color: colorVars['--color-icon-purple'] },
  archive: { color: colorVars['--color-icon-orange'] },
  key: { color: colorVars['--color-icon-red'] },
  defaultFile: { color: colorVars['--color-icon-secondary'] },
});

export function getFileCategory(name: string, isDir: boolean): string {
  if (isDir) return 'Folder';
  const ext = name.toLowerCase().split('.').pop() || '';
  if (['rs', 'ts', 'tsx', 'js', 'jsx', 'py', 'go', 'c', 'cpp', 'java', 'html', 'css'].includes(ext)) return 'Code';
  if (['json', 'yaml', 'yml', 'toml', 'xml', 'env', 'ini', 'conf'].includes(ext)) return 'Config';
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico'].includes(ext)) return 'Image';
  if (['mp4', 'mkv', 'mov', 'webm'].includes(ext)) return 'Video';
  if (['zip', 'tar', 'gz', 'bz2', 'xz', '7z', 'rar', 'tgz'].includes(ext)) return 'Archive';
  if (['txt', 'md', 'pdf', 'doc', 'docx', 'log'].includes(ext)) return 'Document';
  return 'File';
}

export function getFileExtensionTag(name: string, isDir: boolean): string {
  if (isDir) return 'DIR';
  const parts = name.split('.');
  if (parts.length > 1) {
    const ext = parts.pop()!;
    return ext.toUpperCase().slice(0, 4);
  }
  return 'FILE';
}

export const FileIcon = memo(function FileIcon({ isDir, name, size = 'sm' }: FileIconProps) {
  const sizeClass = stylex.props(styles[size]).className;

  if (isDir) {
    return <Folder className={stylex.props(styles[size], styles.dir).className} />;
  }

  const lower = name.toLowerCase();
  const ext = lower.split('.').pop() || '';

  if (['sh', 'bash', 'zsh', 'fish', 'bat', 'cmd', 'ps1'].includes(ext)) {
    return <Terminal className={stylex.props(styles[size], styles.shell).className} />;
  }

  if (['exe', 'dll', 'so', 'bin', 'o', 'a', 'iso', 'wasm'].includes(ext)) {
    return <Cpu className={stylex.props(styles[size], styles.binary).className} />;
  }

  if (
    [
      'rs',
      'ts',
      'tsx',
      'js',
      'jsx',
      'py',
      'go',
      'c',
      'cpp',
      'h',
      'hpp',
      'java',
      'kt',
      'rb',
      'php',
      'html',
      'htm',
      'css',
      'scss',
      'vue',
      'svelte',
    ].includes(ext)
  ) {
    return <FileCode2 className={stylex.props(styles[size], styles.code).className} />;
  }

  if (['json', 'yaml', 'yml', 'toml', 'xml', 'env', 'ini', 'conf', 'config'].includes(ext)) {
    return <FileCode2 className={stylex.props(styles[size], styles.config).className} />;
  }

  if (['sql', 'db', 'sqlite', 'sqlite3', 'prisma'].includes(ext)) {
    return <Database className={stylex.props(styles[size], styles.db).className} />;
  }

  if (['csv', 'tsv', 'xls', 'xlsx', 'ods'].includes(ext)) {
    return <FileSpreadsheet className={stylex.props(styles[size], styles.sheet).className} />;
  }

  if (['txt', 'md', 'markdown', 'pdf', 'doc', 'docx', 'rtf', 'log'].includes(ext)) {
    return <FileText className={stylex.props(styles[size], styles.doc).className} />;
  }

  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp', 'avif'].includes(ext)) {
    return <FileImage className={stylex.props(styles[size], styles.image).className} />;
  }

  if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma'].includes(ext)) {
    return <FileAudio className={stylex.props(styles[size], styles.audio).className} />;
  }

  if (['mp4', 'mkv', 'mov', 'avi', 'webm', 'flv', 'wmv'].includes(ext)) {
    return <FileVideo className={stylex.props(styles[size], styles.video).className} />;
  }

  if (['zip', 'tar', 'gz', 'bz2', 'xz', '7z', 'rar', 'tgz'].includes(ext)) {
    return <FileArchive className={stylex.props(styles[size], styles.archive).className} />;
  }

  if (['pem', 'crt', 'key', 'pub', 'cer', 'pfx', 'p12', 'gpg'].includes(ext)) {
    return <FileKey className={stylex.props(styles[size], styles.key).className} />;
  }

  return <File className={`${sizeClass ?? ''} ${stylex.props(styles.defaultFile).className ?? ''}`} />;
});
