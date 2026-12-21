import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { HStack, VStack, Text, IconButton } from '@astryxdesign/core';
import { colorVars, fontWeightVars } from '@astryxdesign/core/theme/tokens.stylex';
import { X } from 'lucide-react';

interface ModalHeaderProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  endContent?: ReactNode;
  onClose?: () => void;
  hasDivider?: boolean;
}

const styles = stylex.create({
  root: {
    paddingBlock: 12,
    paddingInline: 20,
    flexShrink: 0,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  titleGroup: {
    minWidth: 0,
    flex: 1,
  },
  iconSlot: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: colorVars['--color-icon-secondary'],
    flexShrink: 0,
  },
  titleText: {
    fontSize: 15,
    lineHeight: '20px',
    fontWeight: fontWeightVars['--font-weight-semibold'],
    color: colorVars['--color-text-primary'],
    letterSpacing: '-0.01em',
  },
  subtitleText: {
    fontSize: 12,
    lineHeight: '16px',
    fontWeight: fontWeightVars['--font-weight-normal'],
    color: colorVars['--color-text-secondary'],
  },
  actions: {
    flexShrink: 0,
  },
  closeIcon: {
    width: 15,
    height: 15,
  },
});

export function ModalHeader({
  title,
  subtitle,
  icon,
  endContent,
  onClose,
  hasDivider = true,
}: ModalHeaderProps) {
  return (
    <HStack
      justify="between"
      align="center"
      gap={3}
      width="100%"
      xstyle={[styles.root, hasDivider && styles.divider]}
    >
      <HStack gap={2} align="center" xstyle={styles.titleGroup}>
        {icon && <span className={stylex.props(styles.iconSlot).className}>{icon}</span>}
        <VStack gap={0} xstyle={styles.titleGroup}>
          <Text xstyle={styles.titleText} maxLines={1}>
            {title}
          </Text>
          {subtitle && (
            <Text xstyle={styles.subtitleText} maxLines={1}>
              {subtitle}
            </Text>
          )}
        </VStack>
      </HStack>

      <HStack gap={2} align="center" xstyle={styles.actions}>
        {endContent}
        {onClose && (
          <IconButton
            size="sm"
            variant="ghost"
            label="Close"
            icon={<X className={stylex.props(styles.closeIcon).className} />}
            onClick={onClose}
          />
        )}
      </HStack>
    </HStack>
  );
}
