import { memo, useMemo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  VStack,
  HStack,
  Heading,
  Text,
  ProgressBar,
  IconButton,
  Center,
  Badge,
  Card,
} from '@astryxdesign/core';
import {
  borderVars,
  colorVars,
  radiusVars,
  shadowVars,
  spacingVars,
} from '@astryxdesign/core/theme/tokens.stylex';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { UploadTask } from '../types';
import { formatBytes } from '../utils/format';
import { getFileExtensionTag } from './FileIcon';

interface UploadDropzoneProps {
  isDragging: boolean;
  currentPath: string;
  tasks: UploadTask[];
  onDismissTask: (id: string) => void;
  onClearCompleted?: () => void;
}

const styles = stylex.create({
  dropOverlay: {
    position: 'fixed',
    inset: spacingVars['--spacing-4'],
    zIndex: 50,
    backgroundColor: colorVars['--color-accent-muted'],
    borderWidth: '2px',
    borderStyle: 'dashed',
    borderColor: colorVars['--color-accent'],
    borderRadius: radiusVars['--radius-container'],
    pointerEvents: 'none',
    backdropFilter: 'blur(6px)',
  },
  uploadWidget: {
    position: 'fixed',
    bottom: spacingVars['--spacing-5'],
    right: spacingVars['--spacing-5'],
    zIndex: 40,
    width: '100%',
    maxWidth: '24rem',
    backgroundColor: colorVars['--color-background-surface'],
    borderWidth: borderVars['--border-width'],
    borderStyle: 'solid',
    borderColor: colorVars['--color-border-emphasized'],
    borderRadius: radiusVars['--radius-container'],
    boxShadow: shadowVars['--shadow-high'],
    overflow: 'hidden',
  },
  widgetHeader: {
    padding: spacingVars['--spacing-3'],
    backgroundColor: colorVars['--color-background-muted'],
    borderBottomWidth: borderVars['--border-width'],
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  taskList: {
    padding: spacingVars['--spacing-2'],
    maxHeight: '16rem',
    overflowY: 'auto',
  },
  taskRow: {
    padding: spacingVars['--spacing-2'],
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-surface'],
    borderWidth: borderVars['--border-width'],
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
  },
  taskFilenameWrap: {
    minWidth: 0,
    flex: 1,
  },
  iconLg: {
    width: 48,
    height: 48,
    color: colorVars['--color-icon-accent'],
  },
  iconSm: {
    width: 16,
    height: 16,
    flexShrink: 0,
  },
  iconXs: {
    width: 13,
    height: 13,
    flexShrink: 0,
  },
  iconSuccess: {
    color: colorVars['--color-icon-success'],
  },
  iconError: {
    color: colorVars['--color-icon-error'],
  },
  textError: {
    color: colorVars['--color-text-error'],
  },
  iconAccent: {
    color: colorVars['--color-icon-accent'],
  },
  barFull: {
    width: '100%',
  },
});

export const UploadDropzone = memo(function UploadDropzone({
  isDragging,
  currentPath,
  tasks,
  onDismissTask,
  onClearCompleted,
}: UploadDropzoneProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const stats = useMemo(() => {
    if (tasks.length === 0) {
      return { totalLoaded: 0, totalSize: 0, overallPct: 0, activeCount: 0, errorCount: 0 };
    }
    let totalLoaded = 0;
    let totalSize = 0;
    let activeCount = 0;
    let errorCount = 0;

    tasks.forEach((t) => {
      if (t.status === 'uploading') activeCount++;
      if (t.status === 'error') errorCount++;
      totalLoaded += t.loadedBytes ?? (t.progress * 1000);
      totalSize += t.totalBytes ?? 100000;
    });

    const overallPct =
      totalSize > 0
        ? Math.round((totalLoaded / totalSize) * 100)
        : Math.round(tasks.reduce((acc, t) => acc + t.progress, 0) / tasks.length);

    return { totalLoaded, totalSize, overallPct: Math.min(100, Math.max(0, overallPct)), activeCount, errorCount };
  }, [tasks]);

  return (
    <>
      {isDragging && (
        <Center xstyle={styles.dropOverlay}>
          <Card padding={6} elevation="high">
            <VStack gap={2} align="center">
              <UploadCloud className={stylex.props(styles.iconLg).className} />
              <Heading level={2}>Drop files to upload</Heading>
              <Text type="supporting">
                Streaming directly to {currentPath ? `/${currentPath}` : 'root'}
              </Text>
            </VStack>
          </Card>
        </Center>
      )}

      {tasks.length > 0 && (
        <VStack gap={0} xstyle={styles.uploadWidget}>
          <VStack gap={2} xstyle={styles.widgetHeader}>
            <HStack justify="between" align="center">
              <HStack gap={1.5} align="center">
                <Text type="label" hasTabularNumbers>
                  {stats.activeCount > 0
                    ? `${stats.overallPct}% complete`
                    : stats.errorCount > 0
                    ? 'Uploads completed with errors'
                    : 'All uploads completed'}
                </Text>
                {stats.errorCount > 0 && (
                  <Badge label={`${stats.errorCount} failed`} variant="error" />
                )}
              </HStack>

              <HStack gap={0.5} align="center">
                <IconButton
                  size="sm"
                  variant="ghost"
                  label={isExpanded ? 'Collapse' : 'Expand'}
                  icon={
                    isExpanded ? (
                      <ChevronDown className={stylex.props(styles.iconSm).className} />
                    ) : (
                      <ChevronUp className={stylex.props(styles.iconSm).className} />
                    )
                  }
                  onClick={() => setIsExpanded((prev) => !prev)}
                />
                <IconButton
                  size="sm"
                  variant="ghost"
                  label="Close"
                  icon={<X className={stylex.props(styles.iconSm).className} />}
                  onClick={() => {
                    if (onClearCompleted) onClearCompleted();
                    tasks.forEach((t) => onDismissTask(t.id));
                  }}
                />
              </HStack>
            </HStack>

            <Text type="supporting" maxLines={1}>
              Uploading {tasks.length} {tasks.length === 1 ? 'item' : 'items'} to{' '}
              {currentPath ? `/${currentPath}` : 'root'}
            </Text>

            <ProgressBar
              label="Upload Progress"
              isLabelHidden
              value={stats.overallPct}
              max={100}
              variant={stats.errorCount > 0 ? 'warning' : 'accent'}
              xstyle={styles.barFull}
            />

            <HStack justify="between" align="center">
              <Text type="supporting" hasTabularNumbers>
                {stats.activeCount} remaining
              </Text>
              {stats.totalSize > 0 && (
                <Text type="supporting" hasTabularNumbers>
                  {formatBytes(stats.totalLoaded)} / {formatBytes(stats.totalSize)}
                </Text>
              )}
            </HStack>
          </VStack>

          {isExpanded && (
            <VStack gap={1.5} xstyle={styles.taskList}>
              {tasks.map((task) => {
                const extTag = getFileExtensionTag(task.filename, false);
                const barVariant =
                  task.status === 'error'
                    ? 'error'
                    : task.status === 'done'
                    ? 'success'
                    : 'accent';

                return (
                  <VStack key={task.id} gap={1.5} xstyle={styles.taskRow}>
                    <HStack justify="between" align="center" gap={2}>
                      <HStack gap={1.5} align="center" xstyle={styles.taskFilenameWrap}>
                        <Badge label={extTag} variant="neutral" />
                        <Text type="label" maxLines={1}>
                          {task.filename}
                        </Text>
                      </HStack>

                      <HStack gap={1} align="center">
                        <Text type="supporting" hasTabularNumbers>
                          {task.progress}%
                        </Text>
                        {task.status === 'done' ? (
                          <CheckCircle2
                            className={stylex.props(styles.iconXs, styles.iconSuccess).className}
                          />
                        ) : task.status === 'error' ? (
                          <AlertCircle
                            className={stylex.props(styles.iconXs, styles.iconError).className}
                          />
                        ) : (
                          <IconButton
                            size="sm"
                            variant="ghost"
                            label="Dismiss"
                            icon={<X className={stylex.props(styles.iconXs).className} />}
                            onClick={() => onDismissTask(task.id)}
                          />
                        )}
                      </HStack>
                    </HStack>

                    <ProgressBar
                      label={`Upload progress for ${task.filename}`}
                      isLabelHidden
                      value={task.progress}
                      max={100}
                      variant={barVariant}
                      xstyle={styles.barFull}
                    />

                    {task.totalBytes && task.totalBytes > 0 && (
                      <HStack justify="end" align="center">
                        <Text type="supporting" hasTabularNumbers>
                          {formatBytes(task.loadedBytes || 0)} / {formatBytes(task.totalBytes)}
                        </Text>
                      </HStack>
                    )}

                    {task.error && (
                      <Text type="supporting" xstyle={styles.textError}>
                        {task.error}
                      </Text>
                    )}
                  </VStack>
                );
              })}
            </VStack>
          )}
        </VStack>
      )}
    </>
  );
});
