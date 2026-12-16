import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Card,
  VStack,
  HStack,
  Heading,
  Text,
  ProgressBar,
  IconButton,
  Center,
} from '@astryxdesign/core';
import { colorVars, radiusVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import { UploadCloud, CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { UploadTask } from '../types';

interface UploadDropzoneProps {
  isDragging: boolean;
  tasks: UploadTask[];
  onDismissTask: (id: string) => void;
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
    backdropFilter: 'blur(4px)',
  },
  uploadTray: {
    position: 'fixed',
    bottom: spacingVars['--spacing-5'],
    right: spacingVars['--spacing-5'],
    zIndex: 40,
    width: '100%',
    maxWidth: '24rem',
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
    width: 14,
    height: 14,
  },
  iconSuccess: {
    color: colorVars['--color-icon-success'],
  },
  iconError: {
    color: colorVars['--color-icon-error'],
  },
  iconAccent: {
    color: colorVars['--color-icon-accent'],
  },
});

export const UploadDropzone = memo(function UploadDropzone({
  isDragging,
  tasks,
  onDismissTask,
}: UploadDropzoneProps) {
  return (
    <>
      {isDragging && (
        <Center xstyle={styles.dropOverlay}>
          <VStack gap={2} align="center">
            <UploadCloud className={stylex.props(styles.iconLg).className} />
            <Heading level={2}>Drop files to upload</Heading>
            <Text type="supporting">Direct HTTP stream to disk</Text>
          </VStack>
        </Center>
      )}

      {tasks.length > 0 && (
        <VStack gap={2} xstyle={styles.uploadTray}>
          {tasks.map((task) => {
            const barVariant =
              task.status === 'error'
                ? 'error'
                : task.status === 'done'
                ? 'success'
                : 'accent';

            return (
              <Card key={task.id} padding={3} elevation="high">
                <VStack gap={2}>
                  <HStack justify="between" align="center" gap={2}>
                    <HStack gap={2} align="center">
                      {task.status === 'done' ? (
                        <CheckCircle2
                          className={stylex.props(styles.iconSm, styles.iconSuccess).className}
                        />
                      ) : task.status === 'error' ? (
                        <AlertCircle
                          className={stylex.props(styles.iconSm, styles.iconError).className}
                        />
                      ) : (
                        <UploadCloud
                          className={stylex.props(styles.iconSm, styles.iconAccent).className}
                        />
                      )}
                      <Text type="label" maxLines={1}>
                        {task.filename}
                      </Text>
                    </HStack>

                    <HStack gap={1.5} align="center">
                      <Text type="supporting" hasTabularNumbers>
                        {task.progress}%
                      </Text>
                      {task.status !== 'uploading' && (
                        <IconButton
                          variant="ghost"
                          size="sm"
                          label="Dismiss upload task"
                          icon={<X className={stylex.props(styles.iconXs).className} />}
                          onClick={() => onDismissTask(task.id)}
                        />
                      )}
                    </HStack>
                  </HStack>

                  <ProgressBar
                    label={`Uploading ${task.filename}`}
                    isLabelHidden
                    value={task.progress}
                    max={100}
                    variant={barVariant}
                  />

                  {task.error && (
                    <Text type="supporting" color="primary" maxLines={2}>
                      {task.error}
                    </Text>
                  )}
                </VStack>
              </Card>
            );
          })}
        </VStack>
      )}
    </>
  );
});
