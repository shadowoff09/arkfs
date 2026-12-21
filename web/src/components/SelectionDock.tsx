import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  HStack,
  Button,
  IconButton,
  Badge,
  Divider,
} from '@astryxdesign/core';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import {
  borderVars,
  colorVars,
  radiusVars,
  shadowVars,
  spacingVars,
} from '@astryxdesign/core/theme/tokens.stylex';
import {
  Download,
  Archive,
  FolderInput,
  Trash2,
  X,
  Copy,
  Scissors,
} from 'lucide-react';

interface SelectionDockProps {
  selectedCount: number;
  onDownloadZip: () => void;
  onCompress: () => void;
  onCopy: () => void;
  onCut: () => void;
  onMove: () => void;
  onDelete: () => void;
  onClear: () => void;
}

const styles = stylex.create({
  dock: {
    position: 'fixed',
    bottom: spacingVars['--spacing-6'],
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 45,
    backgroundColor: colorVars['--color-background-surface'],
    borderWidth: borderVars['--border-width'],
    borderStyle: 'solid',
    borderColor: colorVars['--color-border-emphasized'],
    borderRadius: radiusVars['--radius-container'],
    boxShadow: shadowVars['--shadow-high'],
    paddingInline: spacingVars['--spacing-3'],
    paddingBlock: spacingVars['--spacing-1-5'],
    backdropFilter: 'blur(12px)',
    maxWidth: 'calc(100vw - 1.5rem)',
    width: 'max-content',
  },
  iconXs: {
    width: 14,
    height: 14,
  },
  divider: {
    height: spacingVars['--spacing-4'],
  },
});

export const SelectionDock = memo(function SelectionDock({
  selectedCount,
  onDownloadZip,
  onCompress,
  onCopy,
  onCut,
  onMove,
  onDelete,
  onClear,
}: SelectionDockProps) {
  const isCompactViewport = useMediaQuery('(max-width: 640px)');
  if (selectedCount === 0) return null;

  return (
    <HStack
      gap={2}
      align="center"
      wrap="wrap"
      justify="center"
      xstyle={styles.dock}
      data-arkfs-glass=""
      role="toolbar"
      aria-label="Selection actions"
    >
      <Badge
        label={`${selectedCount} selected`}
        variant="neutral"
      />

      {!isCompactViewport && <Divider orientation="vertical" xstyle={styles.divider} />}

      <Button
        size="sm"
        variant="secondary"
        label="Download Zip"
        icon={<Download className={stylex.props(styles.iconXs).className} />}
        onClick={onDownloadZip}
      />

      <Button
        size="sm"
        variant="secondary"
        label="Compress"
        tooltip="Compress items to zip on server"
        icon={<Archive className={stylex.props(styles.iconXs).className} />}
        onClick={onCompress}
      />

      <Button
        size="sm"
        variant="secondary"
        label="Copy"
        tooltip="Copy selected items (Ctrl+C)"
        icon={<Copy className={stylex.props(styles.iconXs).className} />}
        onClick={onCopy}
      />

      <Button
        size="sm"
        variant="secondary"
        label="Cut"
        tooltip="Cut selected items (Ctrl+X)"
        icon={<Scissors className={stylex.props(styles.iconXs).className} />}
        onClick={onCut}
      />

      <Button
        size="sm"
        variant="secondary"
        label="Move"
        tooltip="Move items to destination"
        icon={<FolderInput className={stylex.props(styles.iconXs).className} />}
        onClick={onMove}
      />

      <Button
        size="sm"
        variant="destructive"
        label="Delete"
        tooltip="Permanently delete selected items"
        icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
        onClick={onDelete}
      />

      {!isCompactViewport && <Divider orientation="vertical" xstyle={styles.divider} />}

      <IconButton
        size="sm"
        variant="ghost"
        label="Clear selection"
        tooltip="Clear selection (Esc)"
        icon={<X className={stylex.props(styles.iconXs).className} />}
        onClick={onClear}
      />
    </HStack>
  );
});
