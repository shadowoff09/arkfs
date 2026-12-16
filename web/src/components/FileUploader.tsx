import { UploadCloud, CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { UploadTask } from '../types';

interface FileUploaderProps {
  isDragging: boolean;
  tasks: UploadTask[];
  onDismissTask: (id: string) => void;
}

export function FileUploader({ isDragging, tasks, onDismissTask }: FileUploaderProps) {
  return (
    <>
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-theme-accent/20 backdrop-blur-sm flex flex-col items-center justify-center border-4 border-dashed border-theme-accent m-4 sm:m-6 rounded-2xl pointer-events-none">
          <UploadCloud className="w-16 h-16 text-theme-accent animate-bounce mb-3" />
          <p className="text-xl sm:text-2xl font-semibold text-white drop-shadow">Drop files to upload</p>
          <p className="text-xs sm:text-sm text-theme-text-muted mt-1 drop-shadow">
            Direct HTTP stream to disk
          </p>
        </div>
      )}

      {tasks.length > 0 && (
        <div className="fixed bottom-5 right-5 z-40 w-full max-w-sm space-y-2 px-4 sm:px-0">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-theme-surface border border-theme-border rounded-xl p-3.5 shadow-2xl backdrop-blur-sm"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  {task.status === 'done' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : task.status === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <UploadCloud className="w-4 h-4 text-theme-accent shrink-0 animate-pulse" />
                  )}
                  <span className="text-xs font-medium text-theme-text truncate">
                    {task.filename}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-theme-text-muted">{task.progress}%</span>
                  {task.status !== 'uploading' && (
                    <button
                      onClick={() => onDismissTask(task.id)}
                      className="text-theme-text-muted hover:text-theme-text transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="w-full bg-theme-muted rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-1.5 rounded-full transition-all duration-150 ${
                    task.status === 'error'
                      ? 'bg-rose-500'
                      : task.status === 'done'
                      ? 'bg-emerald-500'
                      : 'bg-theme-accent'
                  }`}
                  style={{ width: `${task.progress}%` }}
                />
              </div>

              {task.error && (
                <p className="text-[11px] text-rose-400 mt-1.5 truncate">{task.error}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
