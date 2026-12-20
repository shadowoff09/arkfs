import { memo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  HStack,
  Breadcrumbs as AstryxBreadcrumbs,
  BreadcrumbItem,
  IconButton,
} from '@astryxdesign/core';
import {
  borderVars,
  colorVars,
  radiusVars,
  spacingVars,
} from '@astryxdesign/core/theme/tokens.stylex';
import {
  Home,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  Copy,
  Check,
} from 'lucide-react';

interface BreadcrumbsProps {
  path: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onGoUp: () => void;
  onNavigate: (path: string) => void;
  onDropMove?: (paths: string[], dest: string) => void;
  onRefresh: () => void;
  loading: boolean;
}

const styles = stylex.create({
  container: {
    width: '100%',
    paddingInline: spacingVars['--spacing-3'],
    paddingBlock: spacingVars['--spacing-2'],
    backgroundColor: colorVars['--color-background-surface'],
    borderBottomWidth: borderVars['--border-width'],
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  iconSm: {
    width: 14,
    height: 14,
  },
  iconXs: {
    width: 12,
    height: 12,
  },
  separatorIcon: {
    width: 13,
    height: 13,
    opacity: 0.45,
  },
  addressBar: {
    flex: 1,
    minWidth: '10rem',
    overflow: 'hidden',
    backgroundColor: colorVars['--color-background-body'],
    borderWidth: borderVars['--border-width'],
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    borderRadius: radiusVars['--radius-element'],
    paddingInlineStart: spacingVars['--spacing-2'],
    paddingInlineEnd: spacingVars['--spacing-1'],
    paddingBlock: spacingVars['--spacing-0-5'],
  },
  trailScroll: {
    flex: 1,
    minWidth: 0,
    overflowX: 'auto',
  },
});

export const Breadcrumbs = memo(function Breadcrumbs({
  path,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onGoUp,
  onNavigate,
  onDropMove,
  onRefresh,
  loading,
}: BreadcrumbsProps) {
  const [copied, setCopied] = useState(false);
  const parts = path ? path.split('/').filter(Boolean) : [];

  const handleBreadcrumbDrop = (e: React.DragEvent, dest: string) => {
    const raw = e.dataTransfer.getData('application/x-arkfs-paths');
    if (!raw || !onDropMove) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      const paths: string[] = JSON.parse(raw);
      if (Array.isArray(paths) && paths.length > 0) {
        onDropMove(paths, dest);
      }
    } catch {
      // Ignore
    }
  };

  const handleCopyPath = () => {
    const full = `/${path}`;
    navigator.clipboard.writeText(full).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <HStack
      justify="between"
      align="center"
      gap={2}
      xstyle={styles.container}
    >
      <HStack gap={0.5} align="center">
        <IconButton
          size="sm"
          variant="ghost"
          label="Back"
          tooltip="Back (Alt+Left)"
          isDisabled={!canGoBack}
          icon={<ChevronLeft className={stylex.props(styles.iconSm).className} />}
          onClick={onGoBack}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label="Forward"
          tooltip="Forward (Alt+Right)"
          isDisabled={!canGoForward}
          icon={<ChevronRight className={stylex.props(styles.iconSm).className} />}
          onClick={onGoForward}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label="Up"
          tooltip="Up to parent directory"
          isDisabled={parts.length === 0}
          icon={<ArrowUp className={stylex.props(styles.iconSm).className} />}
          onClick={onGoUp}
        />
      </HStack>

      <HStack justify="between" align="center" gap={2} xstyle={styles.addressBar}>
        <HStack align="center" xstyle={styles.trailScroll}>
          <AstryxBreadcrumbs
            label="Current directory"
            separator={<ChevronRight className={stylex.props(styles.separatorIcon).className} />}
          >
            <BreadcrumbItem
              onClick={() => onNavigate('')}
              isCurrent={parts.length === 0}
              startIcon={<Home className={stylex.props(styles.iconSm).className} />}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes('application/x-arkfs-paths')) {
                  e.preventDefault();
                }
              }}
              onDrop={(e) => handleBreadcrumbDrop(e, '')}
            >
              All Files
            </BreadcrumbItem>

            {parts.map((segment, index) => {
              const targetPath = parts.slice(0, index + 1).join('/');
              const isLast = index === parts.length - 1;
              return (
                <BreadcrumbItem
                  key={targetPath}
                  onClick={() => onNavigate(targetPath)}
                  isCurrent={isLast}
                  onDragOver={(e) => {
                    if (e.dataTransfer.types.includes('application/x-arkfs-paths')) {
                      e.preventDefault();
                    }
                  }}
                  onDrop={(e) => handleBreadcrumbDrop(e, targetPath)}
                >
                  {segment}
                </BreadcrumbItem>
              );
            })}
          </AstryxBreadcrumbs>
        </HStack>

        <IconButton
          size="sm"
          variant="ghost"
          label="Copy full path"
          tooltip={copied ? 'Copied to clipboard!' : 'Copy path'}
          icon={
            copied ? (
              <Check className={stylex.props(styles.iconXs).className} />
            ) : (
              <Copy className={stylex.props(styles.iconXs).className} />
            )
          }
          onClick={handleCopyPath}
        />
      </HStack>

      <IconButton
        variant="ghost"
        size="sm"
        label="Refresh folder"
        tooltip="Refresh"
        isLoading={loading}
        icon={<RefreshCw className={stylex.props(styles.iconSm).className} />}
        onClick={onRefresh}
      />
    </HStack>
  );
});
