import { memo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  HStack,
  Breadcrumbs as AstryxBreadcrumbs,
  BreadcrumbItem,
  Text,
  IconButton,
  Divider,
} from '@astryxdesign/core';
import {
  borderVars,
  colorVars,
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
  onRefresh: () => void;
  loading: boolean;
}

const styles = stylex.create({
  container: {
    width: '100%',
    paddingInline: spacingVars['--spacing-3'],
    paddingBlock: spacingVars['--spacing-1-5'],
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
  divider: {
    height: spacingVars['--spacing-4'],
  },
  pathWrap: {
    flex: 1,
    minWidth: '10rem',
    overflow: 'hidden',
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
  onRefresh,
  loading,
}: BreadcrumbsProps) {
  const [copied, setCopied] = useState(false);
  const parts = path ? path.split('/').filter(Boolean) : [];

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
      <HStack gap={1} align="center" xstyle={styles.pathWrap}>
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

        <Divider orientation="vertical" xstyle={styles.divider} />

        <AstryxBreadcrumbs label="Current directory">
          <BreadcrumbItem
            onClick={() => onNavigate('')}
            isCurrent={parts.length === 0}
          >
            <HStack gap={1} align="center">
              <Home className={stylex.props(styles.iconSm).className} />
              <Text type="code">root</Text>
            </HStack>
          </BreadcrumbItem>

          {parts.map((segment, index) => {
            const targetPath = parts.slice(0, index + 1).join('/');
            const isLast = index === parts.length - 1;
            return (
              <BreadcrumbItem
                key={targetPath}
                onClick={() => onNavigate(targetPath)}
                isCurrent={isLast}
              >
                <Text type="code">{segment}</Text>
              </BreadcrumbItem>
            );
          })}
        </AstryxBreadcrumbs>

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
