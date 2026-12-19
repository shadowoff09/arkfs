import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  VStack,
  HStack,
  Center,
  Text,
  ProgressBar,
  Tooltip,
} from '@astryxdesign/core';
import {
  colorVars,
  spacingVars,
} from '@astryxdesign/core/theme/tokens.stylex';
import { HardDrive } from 'lucide-react';
import type { SystemMetrics } from '../types';
import { formatBytes } from '../utils/format';

interface StorageGaugeProps {
  metrics: SystemMetrics | null;
  isCompact?: boolean;
}

const styles = stylex.create({
  minimalWrap: {
    width: '100%',
    paddingBlock: spacingVars['--spacing-1'],
    paddingInline: spacingVars['--spacing-1'],
  },
  noWrap: {
    whiteSpace: 'nowrap',
  },
  iconSm: {
    width: 14,
    height: 14,
    flexShrink: 0,
  },
  compactRingWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    cursor: 'pointer',
  },
  ringSvg: {
    width: 32,
    height: 32,
    transform: 'rotate(-90deg)',
  },
  ringBg: {
    stroke: colorVars['--color-border'],
  },
  ringFillAccent: {
    stroke: colorVars['--color-accent'],
  },
  ringFillWarning: {
    stroke: colorVars['--color-warning'],
  },
  ringFillError: {
    stroke: colorVars['--color-error'],
  },
  ringCenterIcon: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    width: '100%',
  },
});

export const StorageGauge = memo(function StorageGauge({
  metrics,
  isCompact = false,
}: StorageGaugeProps) {
  if (!metrics || metrics.total_space === 0) {
    return null;
  }

  const pct = Math.min(100, Math.max(0, metrics.used_percent));
  const variant = pct > 90 ? 'error' : pct > 75 ? 'warning' : 'accent';
  const pctText = `${pct.toFixed(1)}%`;
  const tooltipText = `Host disk: ${formatBytes(metrics.used_space)} used of ${formatBytes(metrics.total_space)} (${pctText} · ${formatBytes(metrics.available_space)} free)`;

  if (isCompact) {
    // 32x32 SVG ring with r=12 (circumference = 2 * PI * 12 ≈ 75.398)
    const radius = 12;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (pct / 100) * circumference;
    const fillStyle =
      variant === 'error'
        ? styles.ringFillError
        : variant === 'warning'
        ? styles.ringFillWarning
        : styles.ringFillAccent;

    return (
      <Tooltip content={tooltipText} placement="end">
        <Center
          xstyle={styles.compactRingWrapper}
          role="img"
          aria-label={tooltipText}
        >
          <svg viewBox="0 0 32 32" {...stylex.props(styles.ringSvg)}>
            <circle
              cx="16"
              cy="16"
              r={radius}
              fill="none"
              strokeWidth="3"
              {...stylex.props(styles.ringBg)}
            />
            <circle
              cx="16"
              cy="16"
              r={radius}
              fill="none"
              strokeWidth="3"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              {...stylex.props(fillStyle)}
            />
          </svg>
          <Center xstyle={styles.ringCenterIcon}>
            <HardDrive className={stylex.props(styles.iconSm).className} />
          </Center>
        </Center>
      </Tooltip>
    );
  }

  return (
    <Tooltip content={tooltipText} placement="end">
      <VStack gap={1.5} xstyle={styles.minimalWrap}>
        <HStack justify="between" align="center" gap={2}>
          <HStack gap={1.5} align="center">
            <HardDrive className={stylex.props(styles.iconSm).className} />
            <Text type="supporting" xstyle={styles.noWrap}>
              Disk
            </Text>
          </HStack>
          <Text type="supporting" hasTabularNumbers xstyle={styles.noWrap}>
            {formatBytes(metrics.available_space)} free
          </Text>
        </HStack>

        <ProgressBar
          label="Host disk usage"
          isLabelHidden
          value={pct}
          max={100}
          variant={variant}
          xstyle={styles.bar}
        />
      </VStack>
    </Tooltip>
  );
});
