import { useEffect, useState } from 'react';
import {
  X,
  FileText,
  Copy,
  Check,
  Loader2,
  Calendar,
  HardDrive,
  Hash,
  Download,
  Share2,
} from 'lucide-react';
import type { FileInfo } from '../types';

interface FilePropertiesModalProps {
  path: string;
  onClose: () => void;
  onOpenShare: (path: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatDate(timestamp: number | null): string {
  if (!timestamp) return '-';
  const d = new Date(timestamp * 1000);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`;
}

export function FilePropertiesModal({ path, onClose, onOpenShare }: FilePropertiesModalProps) {
  const [info, setInfo] = useState<FileInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculatingHash, setCalculatingHash] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/info?path=${encodeURIComponent(path)}`)
      .then((res) => res.json())
      .then((data: FileInfo) => {
        if (active) setInfo(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path]);

  const handleComputeHashes = async () => {
    setCalculatingHash(true);
    try {
      const res = await fetch(`/api/info?path=${encodeURIComponent(path)}&hash=true`);
      if (res.ok) {
        const data: FileInfo = await res.json();
        setInfo(data);
      }
    } catch {
      // Ignore
    } finally {
      setCalculatingHash(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-theme-surface border border-theme-border rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-theme-border flex items-center justify-between bg-theme-surface">
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div className="p-2 bg-theme-accent/15 text-theme-accent rounded-lg border border-theme-accent/30 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-theme-text truncate">
                {info?.name || path.split('/').pop()}
              </h3>
              <p className="text-xs text-theme-text-muted truncate">{path}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto max-h-[70vh]">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-theme-text-muted gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-theme-accent" />
              <span>Fetching properties...</span>
            </div>
          ) : info ? (
            <>
              {/* Size & Type Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-theme-app border border-theme-border rounded-xl">
                  <div className="flex items-center gap-1.5 text-theme-text-muted mb-1">
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Size</span>
                  </div>
                  <div className="font-semibold text-theme-text font-mono">
                    {formatBytes(info.size)}
                  </div>
                  <div className="text-[10px] text-theme-text-muted font-mono mt-0.5">
                    {info.size.toLocaleString()} bytes
                  </div>
                </div>

                <div className="p-3 bg-theme-app border border-theme-border rounded-xl">
                  <div className="flex items-center gap-1.5 text-theme-text-muted mb-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>MIME Type</span>
                  </div>
                  <div className="font-semibold text-theme-text font-mono truncate" title={info.mime}>
                    {info.mime}
                  </div>
                  <div className="text-[10px] text-theme-text-muted uppercase mt-0.5">
                    {info.is_dir ? 'Directory' : 'Regular File'}
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div className="p-3 bg-theme-app border border-theme-border rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-theme-text-muted">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Modified:</span>
                  </div>
                  <span className="font-mono text-theme-text">{formatDate(info.modified)}</span>
                </div>
                {info.created && (
                  <div className="flex items-center justify-between border-t border-theme-border/50 pt-2">
                    <div className="flex items-center gap-1.5 text-theme-text-muted">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Created:</span>
                    </div>
                    <span className="font-mono text-theme-text">{formatDate(info.created)}</span>
                  </div>
                )}
              </div>

              {/* Checksum / Hashes */}
              {!info.is_dir && (
                <div className="p-3 bg-theme-app border border-theme-border rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-medium text-theme-text">
                      <Hash className="w-3.5 h-3.5 text-theme-accent" />
                      <span>Cryptographic Hashes</span>
                    </div>
                    {!info.sha256 && (
                      <button
                        onClick={handleComputeHashes}
                        disabled={calculatingHash}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-theme-muted hover:bg-theme-muted/80 text-theme-text border border-theme-border transition"
                      >
                        {calculatingHash && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>Calculate Hashes</span>
                      </button>
                    )}
                  </div>

                  {info.sha256 ? (
                    <div className="space-y-2 pt-1 font-mono text-[11px]">
                      <div>
                        <div className="flex items-center justify-between text-theme-text-muted mb-0.5">
                          <span>SHA-256</span>
                          <button
                            onClick={() => handleCopy(info.sha256!, 'sha256')}
                            className="text-theme-accent hover:underline inline-flex items-center gap-1"
                          >
                            {copiedKey === 'sha256' ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedKey === 'sha256' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div className="p-2 bg-theme-surface rounded border border-theme-border break-all text-theme-text">
                          {info.sha256}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-theme-text-muted mb-0.5">
                          <span>MD5</span>
                          <button
                            onClick={() => handleCopy(info.md5!, 'md5')}
                            className="text-theme-accent hover:underline inline-flex items-center gap-1"
                          >
                            {copiedKey === 'md5' ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedKey === 'md5' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div className="p-2 bg-theme-surface rounded border border-theme-border break-all text-theme-text">
                          {info.md5}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-theme-text-muted">
                      Hashes not calculated yet. Click calculate to generate MD5 and SHA-256 verification sums.
                    </p>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                {!info.is_dir && (
                  <>
                    <button
                      onClick={() => {
                        onClose();
                        onOpenShare(path);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-theme-muted hover:bg-theme-muted/80 text-theme-text border border-theme-border transition"
                    >
                      <Share2 className="w-3.5 h-3.5 text-theme-accent" />
                      <span>Share Link</span>
                    </button>

                    <a
                      href={`/api/download?path=${encodeURIComponent(path)}`}
                      download={info.name}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download File</span>
                    </a>
                  </>
                )}
              </div>
            </>
          ) : (
            <p className="text-center text-rose-400 py-6">Failed to load file properties.</p>
          )}
        </div>
      </div>
    </div>
  );
}
