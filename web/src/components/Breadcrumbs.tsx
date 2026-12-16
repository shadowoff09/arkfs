import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Card,
  HStack,
  Breadcrumbs as AstryxBreadcrumbs,
  BreadcrumbItem,
  Text,
  ProgressBar,
  IconButton,
  Tooltip,
} from '@astryxdesign/core';
import { spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import { Home, RefreshCw, HardDrive } from 'lucide-react';
import type { SystemMetrics } from '../types';
import { formatGigabytes } from '../utils/format';

interface BreadcrumbsProps {
  path: string;
  itemCount: number;
  onNavigate: (path: string) => void;
  onRefresh: () => void;
  loading: boolean;
  metrics?: SystemMetrics | null;
}

const styles = stylex.create({
  iconSm: {
    width: 14,
    height: 14,
  },
  progressWrap: {
    width: spacingVars['--spacing-12'],
  },
});

export const Breadcrumbs = memo(function Breadcrumbs({
  path,
  itemCount,
  onNavigate,
  onRefresh,
  loading,
  metrics,
}: BreadcrumbsProps) {
  const parts = path ? path.split('/').filter(Boolean) : [];

  const progressVariant =
    metrics && metrics.used_percent > 90
      ? 'error'
      : metrics && metrics.used_percent > 75
      ? 'warning'
      : 'accent';

  return (
    <Card padding={3}>
      <HStack justify="between" align="center" gap={3} wrap="wrap">
        <AstryxBreadcrumbs label="Current directory">
          <BreadcrumbItem
            onClick={() => onNavigate('')}
            isCurrent={parts.length === 0}
          >
            <HStack gap={1} align="center">
              <Home className={stylex.props(styles.iconSm).className} />
              <Text type="label">root</Text>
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
                {segment}
              </BreadcrumbItem>
            );
          })}
        </AstryxBreadcrumbs>

        <HStack gap={4} align="center">
          {metrics && metrics.total_space > 0 && (
            <Tooltip
              content={`Storage: ${formatGigabytes(metrics.used_space)} used of ${formatGigabytes(metrics.total_space)} (${metrics.used_percent}%)`}
            >
              <HStack gap={2} align="center">
                <HardDrive className={stylex.props(styles.iconSm).className} />
                <Text type="supporting" hasTabularNumbers>
                  {formatGigabytes(metrics.used_space)} / {formatGigabytes(metrics.total_space)}
                </Text>
                <ProgressBar
                  label="Storage usage"
                  isLabelHidden
                  value={Math.min(100, metrics.used_percent)}
                  max={100}
                  variant={progressVariant}
                  xstyle={styles.progressWrap}
                />
              </HStack>
            </Tooltip>
          )}

          <HStack gap={2} align="center">
            <Text type="supporting" hasTabularNumbers>
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </Text>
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
        </HStack>
      </HStack>
    </Card>
  );
});
