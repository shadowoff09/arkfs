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
        <div className="fixed inset-0 z-50 bg-blue-950/70 backdrop-blur-sm flex flex-col items-center justify-center border-4 border-dashed border-blue-400 m-4 sm:m-6 rounded-2xl pointer-events-none">
          <UploadCloud className="w-16 h-16 text-blue-300 animate-bounce mb-3" />
          <p className="text-xl sm:text-2xl font-semibold text-white">Drop files to upload</p>
          <p className="text-xs sm:text-sm text-blue-200 mt-1">
            Direct HTTP stream to disk
          </p>
        </div>
      )}

      {tasks.length > 0 && (
        <div className="fixed bottom-5 right-5 z-40 w-full max-w-sm space-y-2 px-4 sm:px-0">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  {task.status === 'done' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : task.status === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <UploadCloud className="w-4 h-4 text-blue-400 shrink-0 animate-pulse" />
                  )}
                  <span className="text-xs font-medium text-zinc-200 truncate">
                    {task.filename}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-zinc-400">{task.progress}%</span>
                  {task.status !== 'uploading' && (
                    <button
                      onClick={() => onDismissTask(task.id)}
                      className="text-zinc-500 hover:text-zinc-200 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-1.5 rounded-full transition-all duration-150 ${
                    task.status === 'error'
                      ? 'bg-rose-500'
                      : task.status === 'done'
                      ? 'bg-emerald-500'
                      : 'bg-blue-500'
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
