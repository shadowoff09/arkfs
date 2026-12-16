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
  className?: string;
}

export function FileIcon({ isDir, name, size = 'sm', className = '' }: FileIconProps) {
  const sizeClasses = {
    sm: 'w-5 h-5 shrink-0',
    md: 'w-8 h-8 shrink-0',
    lg: 'w-12 h-12 shrink-0',
  }[size];

  if (isDir) {
    return <Folder className={`${sizeClasses} text-amber-400 fill-amber-400/20 ${className}`} />;
  }

  const lower = name.toLowerCase();
  const ext = lower.split('.').pop() || '';

  // Shell & terminal
  if (['sh', 'bash', 'zsh', 'fish', 'bat', 'cmd', 'ps1'].includes(ext)) {
    return <Terminal className={`${sizeClasses} text-emerald-400 ${className}`} />;
  }

  // System / Binary
  if (['exe', 'dll', 'so', 'bin', 'o', 'a', 'iso', 'wasm'].includes(ext)) {
    return <Cpu className={`${sizeClasses} text-zinc-400 ${className}`} />;
  }

  // Code formats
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
    return <FileCode2 className={`${sizeClasses} text-blue-400 ${className}`} />;
  }

  // Data & Configurations
  if (['json', 'yaml', 'yml', 'toml', 'xml', 'env', 'ini', 'conf', 'config'].includes(ext)) {
    return <FileCode2 className={`${sizeClasses} text-yellow-400 ${className}`} />;
  }

  // Database formats
  if (['sql', 'db', 'sqlite', 'sqlite3', 'prisma'].includes(ext)) {
    return <Database className={`${sizeClasses} text-cyan-400 ${className}`} />;
  }

  // Spreadsheets
  if (['csv', 'tsv', 'xls', 'xlsx', 'ods'].includes(ext)) {
    return <FileSpreadsheet className={`${sizeClasses} text-emerald-400 ${className}`} />;
  }

  // Text & Documents
  if (['txt', 'md', 'markdown', 'pdf', 'doc', 'docx', 'rtf', 'log'].includes(ext)) {
    return <FileText className={`${sizeClasses} text-zinc-300 ${className}`} />;
  }

  // Images
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp', 'avif'].includes(ext)) {
    return <FileImage className={`${sizeClasses} text-teal-400 ${className}`} />;
  }

  // Audio
  if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma'].includes(ext)) {
    return <FileAudio className={`${sizeClasses} text-pink-400 ${className}`} />;
  }

  // Video
  if (['mp4', 'mkv', 'mov', 'avi', 'webm', 'flv', 'wmv'].includes(ext)) {
    return <FileVideo className={`${sizeClasses} text-purple-400 ${className}`} />;
  }

  // Archives
  if (['zip', 'tar', 'gz', 'bz2', 'xz', '7z', 'rar', 'tgz'].includes(ext)) {
    return <FileArchive className={`${sizeClasses} text-amber-500 ${className}`} />;
  }

  // Keys & Certificates
  if (['pem', 'crt', 'key', 'pub', 'cer', 'pfx', 'p12', 'gpg'].includes(ext)) {
    return <FileKey className={`${sizeClasses} text-rose-400 ${className}`} />;
  }

  return <File className={`${sizeClasses} text-zinc-400 ${className}`} />;
}
