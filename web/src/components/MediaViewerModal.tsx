import { useEffect, useState, useCallback } from 'react';
import {
  X,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  FileText,
} from 'lucide-react';
import type { FileItem } from '../types';

interface MediaViewerModalProps {
  currentPath: string;
  folderItems: FileItem[];
  onClose: () => void;
  onNavigateFile: (path: string) => void;
}

export function isMediaFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return (
    [
      'png',
      'jpg',
      'jpeg',
      'gif',
      'svg',
      'webp',
      'ico',
      'bmp',
      'avif',
      'mp4',
      'webm',
      'ogg',
      'mov',
      'mkv',
      'mp3',
      'wav',
      'flac',
      'aac',
      'm4a',
      'pdf',
    ].includes(ext)
  );
}

export function MediaViewerModal({
  currentPath,
  folderItems,
  onClose,
  onNavigateFile,
}: MediaViewerModalProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const filename = currentPath.split('/').pop() || currentPath;
  const ext = filename.split('.').pop()?.toLowerCase() || '';

  const isImage = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp', 'avif'].includes(ext);
  const isVideo = ['mp4', 'webm', 'ogg', 'mov', 'mkv'].includes(ext);
  const isAudio = ['mp3', 'wav', 'flac', 'aac', 'm4a'].includes(ext);
  const isPdf = ext === 'pdf';

  // Find image siblings for left/right slideshow navigation
  const parentDir = currentPath.includes('/')
    ? currentPath.substring(0, currentPath.lastIndexOf('/'))
    : '';

  const mediaSiblings = folderItems
    .filter((item) => !item.is_dir && isMediaFile(item.name))
    .map((item) => (parentDir ? `${parentDir}/${item.name}` : item.name));

  const currentIndex = mediaSiblings.indexOf(currentPath);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setZoom(1);
      setRotation(0);
      onNavigateFile(mediaSiblings[currentIndex - 1]);
    }
  }, [currentIndex, mediaSiblings, onNavigateFile]);

  const handleNext = useCallback(() => {
    if (currentIndex < mediaSiblings.length - 1 && currentIndex !== -1) {
      setZoom(1);
      setRotation(0);
      onNavigateFile(mediaSiblings[currentIndex + 1]);
    }
  }, [currentIndex, mediaSiblings, onNavigateFile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, handlePrev, handleNext]);

  const streamUrl = `/api/stream?path=${encodeURIComponent(currentPath)}`;
  const downloadUrl = `/api/download?path=${encodeURIComponent(currentPath)}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between select-none">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-black/60 border-b border-white/10 z-10">
        <div className="flex items-center gap-3 min-w-0 pr-4">
          <span className="text-sm font-medium text-white truncate">{filename}</span>
          {mediaSiblings.length > 1 && (
            <span className="text-xs text-zinc-400 font-mono hidden sm:inline">
              ({currentIndex + 1} / {mediaSiblings.length})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isImage && (
            <>
              <button
                onClick={() => setZoom((z) => Math.max(0.2, z - 0.25))}
                title="Zoom Out"
                className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setRotation(0);
                }}
                title="Reset View"
                className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
                title="Zoom In"
                className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setRotation((r) => (r + 90) % 360)}
                title="Rotate Clockwise"
                className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition mr-2"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </>
          )}

          <a
            href={downloadUrl}
            download={filename}
            title="Download Original"
            className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition mr-1"
          >
            <Download className="w-4 h-4" />
          </a>

          <button
            onClick={onClose}
            title="Close (Esc)"
            className="p-1.5 rounded-lg text-zinc-300 hover:text-rose-400 hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative flex-1 flex items-center justify-center p-4 overflow-hidden">
        {/* Previous navigation arrow */}
        {currentIndex > 0 && (
          <button
            onClick={handlePrev}
            title="Previous"
            className="absolute left-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white border border-white/10 transition shadow-lg"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* Next navigation arrow */}
        {currentIndex < mediaSiblings.length - 1 && currentIndex !== -1 && (
          <button
            onClick={handleNext}
            title="Next"
            className="absolute right-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white border border-white/10 transition shadow-lg"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {isImage && (
          <div className="w-full h-full flex items-center justify-center overflow-auto">
            <img
              src={streamUrl}
              alt={filename}
              className="max-h-[85vh] max-w-[90vw] object-contain transition-transform duration-150 drop-shadow-2xl"
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
              }}
            />
          </div>
        )}

        {isVideo && (
          <div className="max-w-5xl w-full max-h-[85vh] flex items-center justify-center">
            <video
              controls
              autoPlay
              src={streamUrl}
              className="max-h-[85vh] w-full rounded-xl shadow-2xl border border-white/10 bg-black"
            >
              Your browser does not support the video tag.
            </video>
          </div>
        )}

        {isAudio && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center">
            <div className="w-16 h-16 rounded-full bg-theme-accent/20 text-theme-accent flex items-center justify-center mx-auto mb-4 border border-theme-accent/30 animate-pulse">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-4 truncate">{filename}</h3>
            <audio controls autoPlay src={streamUrl} className="w-full">
              Your browser does not support the audio element.
            </audio>
          </div>
        )}

        {isPdf && (
          <div className="w-full max-w-6xl h-[85vh] bg-zinc-900 rounded-xl overflow-hidden shadow-2xl border border-white/10">
            <iframe
              src={`${streamUrl}#toolbar=1`}
              title={filename}
              className="w-full h-full border-0"
            />
          </div>
        )}
      </div>

      {/* Footer bar with keyboard shortcuts reminder */}
      <div className="px-4 py-2 bg-black/60 border-t border-white/10 text-[11px] text-zinc-400 flex items-center justify-between">
        <span>Use Left/Right arrow keys to navigate media files</span>
        <span>Esc to close</span>
      </div>
    </div>
  );
}
