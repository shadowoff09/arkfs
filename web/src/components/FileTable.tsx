import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Layout,
  LayoutHeader,
  LayoutContent,
  HStack,
  VStack,
  Grid,
  Text,
  TextInput,
  Button,
  IconButton,
  Badge,
  SegmentedControl,
  SegmentedControlItem,
  Table,
  useTableSelectionState,
  useTableSelection,
  useTableSortableState,
  useTableSortable,
  proportional,
  pixel,
  ClickableCard,
  CheckboxInput,
  List,
  Item,
  EmptyState,
  Divider,
  Tooltip,
  MoreMenu,
  ContextMenu,
  type ContextMenuOption,
  type DropdownMenuOption,
  type TableColumn,
} from '@astryxdesign/core';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import {
  borderVars,
  colorVars,
  radiusVars,
  spacingVars,
} from '@astryxdesign/core/theme/tokens.stylex';
import {
  Download,
  Pencil,
  Trash2,
  FolderOpen,
  LayoutList,
  LayoutGrid,
  ListFilter,
  FileArchive,
  Info,
  Share2,
  Search,
  CheckSquare,
  Square,
  Folder,
  FileText,
  FilePlus,
  FolderPlus,
  Upload,
  RefreshCw,
  Copy,
  Scissors,
  ClipboardPaste,
  CopyPlus,
  FolderUp,
} from 'lucide-react';
import type { ClipboardState, ExplorerLayout, FileItem } from '../types';
import { FileIcon, getFileCategory, getFileExtensionTag } from './FileIcon';
import { formatBytes, formatDate, formatRelativeTime, isArchiveFile } from '../utils/format';
import { loadUserPreferences, subscribeUserPreferences } from '../utils/preferences';
import type { UserPreferences } from '../types';
import { SelectionDock } from './SelectionDock';

interface FileTableProps {
  currentPath: string;
  items: FileItem[];
  layout: ExplorerLayout;
  onChangeLayout: (layout: ExplorerLayout) => void;
  onNavigate: (path: string) => void;
  onOpenFile: (path: string) => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onTriggerUpload: () => void;
  onTriggerUploadFolder: () => void;
  onRefresh: () => void;
  onRename: (itemPath: string, currentName: string) => void;
  onDuplicate: (itemPath: string) => void;
  onCopyItems: (paths: string[]) => void;
  onCutItems: (paths: string[]) => void;
  onPaste: () => void;
  onDropMove: (paths: string[], dest: string) => void;
  clipboard: ClipboardState | null;
  onDelete: (itemPath: string, name: string) => void;
  onOpenProperties: (path: string) => void;
  onOpenShare: (path: string) => void;
  onBatchDelete: (paths: string[]) => void;
  onBatchZipDownload: (paths: string[]) => void;
  onBatchMove: (paths: string[]) => void;
  onCompressToServer: (paths: string[]) => void;
  onExtractArchive: (path: string) => void;
}

interface FileRow extends Record<string, unknown> {
  id: string;
  itemPath: string;
  name: string;
  is_dir: boolean;
  size: number;
  modified: number | null;
  isArchive: boolean;
  category: string;
  extensionTag: string;
}

const styles = stylex.create({
  root: {
    width: '100%',
    flex: 1,
    minHeight: 0,
    backgroundColor: colorVars['--color-background-surface'],
    overflow: 'hidden',
  },
  innerLayout: {
    marginInlineStart: 0,
    marginInlineEnd: 0,
    marginBlockStart: 0,
    marginBlockEnd: 0,
    width: '100%',
    height: '100%',
    flex: 1,
    minHeight: 0,
  },
  toolbar: {
    paddingInline: spacingVars['--spacing-3'],
    paddingBlock: spacingVars['--spacing-2'],
    backgroundColor: colorVars['--color-background-muted'],
    borderBottomWidth: borderVars['--border-width'],
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  iconSm: {
    width: 15,
    height: 15,
  },
  iconXs: {
    width: 13,
    height: 13,
  },
  searchWrap: {
    flex: 1,
    minWidth: '12rem',
    maxWidth: '24rem',
  },
  divider: {
    height: spacingVars['--spacing-4'],
  },
  kindBadge: {
    height: spacingVars['--spacing-4'],
    paddingInline: spacingVars['--spacing-1-5'],
    paddingBlock: 0,
    fontSize: '0.6875rem',
    lineHeight: '1',
  },
  compactItem: {
    width: '100%',
  },
  gridCard: {
    width: '100%',
    height: '100%',
    borderWidth: borderVars['--border-width'],
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    borderRadius: radiusVars['--radius-element'],
    transitionProperty: 'border-color, background-color',
    transitionDuration: '150ms',
  },
  gridCardSelected: {
    borderColor: colorVars['--color-accent'],
    backgroundColor: colorVars['--color-accent-muted'],
  },
  sectionHeader: {
    paddingInline: spacingVars['--spacing-2'],
    paddingBlock: spacingVars['--spacing-1'],
  },
  cardName: {
    width: '100%',
    textAlign: 'center',
    wordBreak: 'break-word',
  },
  cardHeaderRow: {
    width: '100%',
  },
  contextTriggerFull: {
    width: '100%',
    minHeight: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  contextTriggerRow: {
    width: '100%',
  },
});

const RowActions = memo(function RowActions({
  row,
  onExtractArchive,
  onOpenShare,
  onOpenProperties,
  onRename,
  onDelete,
}: {
  row: FileRow;
  onExtractArchive: (path: string) => void;
  onOpenShare: (path: string) => void;
  onOpenProperties: (path: string) => void;
  onRename: (path: string, name: string) => void;
  onDelete: (path: string, name: string) => void;
}) {
  return (
    <HStack gap={0.5} align="center" justify="end">
      {row.isArchive && (
        <IconButton
          size="sm"
          variant="ghost"
          label={`Extract ${row.name}`}
          tooltip="Extract Archive Here"
          icon={<FileArchive className={stylex.props(styles.iconXs).className} />}
          onClick={() => onExtractArchive(row.itemPath)}
        />
      )}

      {!row.is_dir && (
        <>
          <IconButton
            size="sm"
            variant="ghost"
            label={`Share ${row.name}`}
            tooltip="Share Link"
            icon={<Share2 className={stylex.props(styles.iconXs).className} />}
            onClick={() => onOpenShare(row.itemPath)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            label={`Download ${row.name}`}
            tooltip="Download"
            href={`/api/download?path=${encodeURIComponent(row.itemPath)}`}
            icon={<Download className={stylex.props(styles.iconXs).className} />}
          />
        </>
      )}

      <IconButton
        size="sm"
        variant="ghost"
        label={`Properties for ${row.name}`}
        tooltip="Properties & Hashes"
        icon={<Info className={stylex.props(styles.iconXs).className} />}
        onClick={() => onOpenProperties(row.itemPath)}
      />
      <IconButton
        size="sm"
        variant="ghost"
        label={`Rename ${row.name}`}
        tooltip="Rename / Move"
        icon={<Pencil className={stylex.props(styles.iconXs).className} />}
        onClick={() => onRename(row.itemPath, row.name)}
      />
      <IconButton
        size="sm"
        variant="ghost"
        label={`Delete ${row.name}`}
        tooltip="Delete"
        icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
        onClick={() => onDelete(row.itemPath, row.name)}
      />
    </HStack>
  );
});

function buildItemContextMenu(
  row: FileRow,
  {
    onOpen,
    onExtractArchive,
    onOpenShare,
    onOpenProperties,
    onRename,
    onDuplicate,
    onCopyItem,
    onCutItem,
    onDelete,
  }: {
    onOpen: (row: FileRow) => void;
    onExtractArchive: (path: string) => void;
    onOpenShare: (path: string) => void;
    onOpenProperties: (path: string) => void;
    onRename: (path: string, name: string) => void;
    onDuplicate: (path: string) => void;
    onCopyItem: (path: string) => void;
    onCutItem: (path: string) => void;
    onDelete: (path: string, name: string) => void;
  }
): ContextMenuOption[] {
  const items: ContextMenuOption[] = [
    {
      id: 'open',
      label: row.is_dir ? 'Open folder' : 'Open file',
      icon: row.is_dir ? FolderOpen : FileText,
      onClick: () => onOpen(row),
    },
  ];
  if (row.isArchive) {
    items.push({
      id: 'extract',
      label: 'Extract here',
      icon: FileArchive,
      onClick: () => onExtractArchive(row.itemPath),
    });
  }
  if (!row.is_dir) {
    items.push(
      {
        id: 'share',
        label: 'Share link',
        icon: Share2,
        onClick: () => onOpenShare(row.itemPath),
      },
      {
        id: 'download',
        label: 'Download',
        icon: Download,
        href: `/api/download?path=${encodeURIComponent(row.itemPath)}`,
      }
    );
  }
  items.push(
    { type: 'divider' },
    {
      id: 'copy-item',
      label: 'Copy',
      icon: Copy,
      onClick: () => onCopyItem(row.itemPath),
    },
    {
      id: 'cut-item',
      label: 'Cut',
      icon: Scissors,
      onClick: () => onCutItem(row.itemPath),
    },
    {
      id: 'duplicate',
      label: 'Duplicate',
      icon: CopyPlus,
      onClick: () => onDuplicate(row.itemPath),
    },
    {
      id: 'copy-path',
      label: 'Copy path',
      icon: Copy,
      onClick: () => navigator.clipboard.writeText(`/${row.itemPath}`),
    },
    { type: 'divider' },
    {
      id: 'properties',
      label: 'Properties',
      icon: Info,
      onClick: () => onOpenProperties(row.itemPath),
    },
    {
      id: 'rename',
      label: 'Rename / Move',
      icon: Pencil,
      onClick: () => onRename(row.itemPath, row.name),
    },
    { type: 'divider' },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      variant: 'destructive',
      onClick: () => onDelete(row.itemPath, row.name),
    }
  );
  return items;
}

const GridFileCard = memo(function GridFileCard({
  row,
  isSelected,
  onToggleSelect,
  onOpen,
  onExtractArchive,
  onOpenShare,
  onOpenProperties,
  onRename,
  onDuplicate,
  onCopyItem,
  onCutItem,
  onDropMove,
  selectedPaths,
  onDelete,
}: {
  row: FileRow;
  isSelected: boolean;
  onToggleSelect: (path: string, checked: boolean) => void;
  onOpen: (row: FileRow) => void;
  onExtractArchive: (path: string) => void;
  onOpenShare: (path: string) => void;
  onOpenProperties: (path: string) => void;
  onRename: (path: string, name: string) => void;
  onDuplicate: (path: string) => void;
  onCopyItem: (path: string) => void;
  onCutItem: (path: string) => void;
  onDropMove: (paths: string[], dest: string) => void;
  selectedPaths: string[];
  onDelete: (path: string, name: string) => void;
}) {
  const menuItems = useMemo<DropdownMenuOption[]>(() => {
    const items: DropdownMenuOption[] = [];
    if (row.isArchive) {
      items.push({
        label: 'Extract here',
        icon: FileArchive,
        onClick: () => onExtractArchive(row.itemPath),
      });
    }
    if (!row.is_dir) {
      items.push(
        {
          label: 'Share link',
          icon: Share2,
          onClick: () => onOpenShare(row.itemPath),
        },
        {
          label: 'Download',
          icon: Download,
          href: `/api/download?path=${encodeURIComponent(row.itemPath)}`,
        }
      );
    }
    items.push(
      {
        label: 'Properties',
        icon: Info,
        onClick: () => onOpenProperties(row.itemPath),
      },
      {
        label: 'Rename / Move',
        icon: Pencil,
        onClick: () => onRename(row.itemPath, row.name),
      },
      { type: 'divider' },
      {
        label: 'Delete',
        icon: Trash2,
        onClick: () => onDelete(row.itemPath, row.name),
      }
    );
    return items;
  }, [
    row.isArchive,
    row.is_dir,
    row.itemPath,
    row.name,
    onExtractArchive,
    onOpenShare,
    onOpenProperties,
    onRename,
    onDelete,
  ]);

  const contextMenuItems = useMemo<ContextMenuOption[]>(
    () =>
      buildItemContextMenu(row, {
        onOpen,
        onExtractArchive,
        onOpenShare,
        onOpenProperties,
        onRename,
        onDuplicate,
        onCopyItem,
        onCutItem,
        onDelete,
      }),
    [row, onOpen, onExtractArchive, onOpenShare, onOpenProperties, onRename, onDuplicate, onCopyItem, onCutItem, onDelete]
  );

  return (
    <VStack
      gap={0}
      draggable
      onDragStart={(e: React.DragEvent) => {
        const payload = isSelected && selectedPaths.length > 0 ? selectedPaths : [row.itemPath];
        e.dataTransfer.setData('application/x-arkfs-paths', JSON.stringify(payload));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragOver={(e: React.DragEvent) => {
        if (row.is_dir && e.dataTransfer.types.includes('application/x-arkfs-paths')) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onDrop={(e: React.DragEvent) => {
        if (!row.is_dir) return;
        const raw = e.dataTransfer.getData('application/x-arkfs-paths');
        if (!raw) return;
        e.preventDefault();
        e.stopPropagation();
        try {
          const paths: string[] = JSON.parse(raw);
          if (Array.isArray(paths) && paths.length > 0 && !paths.includes(row.itemPath)) {
            onDropMove(paths, row.itemPath);
          }
        } catch {
          // Ignore
        }
      }}
      onContextMenu={(e: React.MouseEvent) => {
        e.stopPropagation();
      }}
    >
      <ContextMenu
        items={contextMenuItems}
        size="sm"
        label={`Actions for ${row.name}`}
      >
      <ClickableCard
        padding={3}
        variant="default"
        onClick={() => onOpen(row)}
        label={`Open ${row.name}`}
        xstyle={[styles.gridCard, isSelected && styles.gridCardSelected]}
      >
        <VStack gap={2} align="center">
          <HStack
            justify="between"
            align="center"
            xstyle={styles.cardHeaderRow}
          >
            <CheckboxInput
              label={`Select ${row.name}`}
              isLabelHidden
              size="sm"
              value={isSelected}
              onChange={(checked) => onToggleSelect(row.itemPath, checked)}
            />
            <MoreMenu
              size="sm"
              variant="ghost"
              alignment="end"
              label={`Actions for ${row.name}`}
              items={menuItems}
            />
          </HStack>

          <FileIcon isDir={row.is_dir} name={row.name} size="md" />

          <VStack gap={0.5} align="center" xstyle={styles.cardName}>
            <Tooltip content={row.name}>
              <Text type="label" maxLines={1} justify="center">
                {row.name}
              </Text>
            </Tooltip>

            <HStack gap={1.5} align="center" justify="center">
              <Badge
                label={row.extensionTag}
                variant="neutral"
                xstyle={styles.kindBadge}
              />
              <Text type="supporting" hasTabularNumbers>
                {row.is_dir
                  ? formatRelativeTime(row.modified)
                  : `${formatBytes(row.size)} · ${formatRelativeTime(row.modified)}`}
              </Text>
            </HStack>
          </VStack>
        </VStack>
      </ClickableCard>
    </ContextMenu>
    </VStack>
  );
});

export const FileTable = memo(function FileTable({
  currentPath,
  items,
  layout,
  onChangeLayout,
  onNavigate,
  onOpenFile,
  onNewFile,
  onNewFolder,
  onTriggerUpload,
  onTriggerUploadFolder,
  onRefresh,
  onRename,
  onDuplicate,
  onCopyItems,
  onCutItems,
  onPaste,
  onDropMove,
  clipboard,
  onDelete,
  onOpenProperties,
  onOpenShare,
  onBatchDelete,
  onBatchZipDownload,
  onBatchMove,
  onCompressToServer,
  onExtractArchive,
}: FileTableProps) {
  const [filterInput, setFilterInput] = useState('');
  const [debouncedFilter, setDebouncedFilter] = useState('');
  const deferredFilter = useDeferredValue(debouncedFilter);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const isCompactViewport = useMediaQuery('(max-width: 640px)');
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(() => loadUserPreferences());

  useEffect(() => {
    return subscribeUserPreferences(setUserPrefs);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilter(filterInput.trim().toLowerCase());
    }, 150);
    return () => clearTimeout(timer);
  }, [filterInput]);

  const rows = useMemo<FileRow[]>(() => {
    const visibleItems = userPrefs.showHiddenFiles
      ? items
      : items.filter((item) => !item.name.startsWith('.'));
    const filtered = deferredFilter
      ? visibleItems.filter((item) => item.name.toLowerCase().includes(deferredFilter))
      : visibleItems;

    const dirMultiplier = userPrefs.defaultSortDir === 'desc' ? -1 : 1;
    const sorted = [...filtered].sort((a, b) => {
      if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
      if (userPrefs.defaultSortBy === 'size') {
        return (a.size - b.size) * dirMultiplier;
      }
      if (userPrefs.defaultSortBy === 'modified') {
        return ((a.modified ?? 0) - (b.modified ?? 0)) * dirMultiplier;
      }
      return a.name.localeCompare(b.name) * dirMultiplier;
    });

    return sorted.map((item) => {
      const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;
      const category = getFileCategory(item.name, item.is_dir);
      const extensionTag = getFileExtensionTag(item.name, item.is_dir);

      return {
        id: itemPath,
        itemPath,
        name: item.name,
        is_dir: item.is_dir,
        size: item.size,
        modified: item.modified,
        isArchive: !item.is_dir && isArchiveFile(item.name),
        category,
        extensionTag,
      };
    });
  }, [items, deferredFilter, currentPath, userPrefs.showHiddenFiles, userPrefs.defaultSortBy, userPrefs.defaultSortDir]);

  const comparators = useMemo(
    () => ({
      name: (a: FileRow, b: FileRow) => {
        if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
        return a.name.localeCompare(b.name);
      },
      category: (a: FileRow, b: FileRow) => {
        if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
        return a.category.localeCompare(b.category);
      },
      size: (a: FileRow, b: FileRow) => a.size - b.size,
      modified: (a: FileRow, b: FileRow) => (a.modified ?? 0) - (b.modified ?? 0),
    }),
    []
  );

  const { sortedData, sortConfig } = useTableSortableState<
    FileRow,
    'name' | 'category' | 'size' | 'modified'
  >({
    data: rows,
    comparators,
  });

  const sortPlugin = useTableSortable<FileRow, 'name' | 'category' | 'size' | 'modified'>(
    sortConfig
  );

  const { selectionConfig, selectionState } = useTableSelectionState<FileRow>({
    data: sortedData,
    idKey: 'itemPath',
    selectedKeys,
    setSelectedKeys,
  });

  const selectionPlugin = useTableSelection<FileRow>({
    ...selectionConfig,
    getRowLabel: (row) => row.name,
  });

  useEffect(() => {
    setSelectedKeys(new Set());
  }, [currentPath]);

  const selectedArray = useMemo(
    () => Array.from(selectionState.selectedKeys),
    [selectionState.selectedKeys]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'F2' && selectedArray.length === 1) {
        e.preventDefault();
        const targetPath = selectedArray[0];
        const row = sortedData.find((r) => r.itemPath === targetPath);
        if (row) onRename(row.itemPath, row.name);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedArray.length > 0) {
        e.preventDefault();
        onCopyItems(selectedArray);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x' && selectedArray.length > 0) {
        e.preventDefault();
        onCutItems(selectedArray);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboard && clipboard.paths.length > 0) {
        e.preventDefault();
        onPaste();
      } else if (e.key === 'Escape' && selectedArray.length > 0) {
        setSelectedKeys(new Set());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedArray, sortedData, clipboard, onRename, onCopyItems, onCutItems, onPaste]);

  const handleOpenRow = (row: FileRow) => {
    if (row.is_dir) {
      selectionState.clearSelection();
      onNavigate(row.itemPath);
    } else {
      onOpenFile(row.itemPath);
    }
  };

  const handleToggleSelect = (itemPath: string, nextChecked: boolean) => {
    const row = sortedData.find((r) => r.itemPath === itemPath);
    if (row) {
      selectionConfig.onSelectItem({ item: row, isSelected: nextChecked });
    }
  };

  const handleSelectAll = () => {
    if (selectedKeys.size === sortedData.length) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(sortedData.map((r) => r.itemPath)));
    }
  };

  const { folderRows, fileRows } = useMemo(() => {
    const folders: FileRow[] = [];
    const files: FileRow[] = [];
    sortedData.forEach((row) => {
      if (row.is_dir) folders.push(row);
      else files.push(row);
    });
    return { folderRows: folders, fileRows: files };
  }, [sortedData]);

  const folderContextMenuItems = useMemo<ContextMenuOption[]>(() => {
    const base: ContextMenuOption[] = [
      {
        id: 'new-file',
        label: 'New File...',
        icon: FilePlus,
        onClick: onNewFile,
      },
      {
        id: 'new-folder',
        label: 'New Folder...',
        icon: FolderPlus,
        onClick: onNewFolder,
      },
      {
        id: 'upload',
        label: 'Upload Files...',
        icon: Upload,
        onClick: onTriggerUpload,
      },
      {
        id: 'upload-folder',
        label: 'Upload Folder...',
        icon: FolderUp,
        onClick: onTriggerUploadFolder,
      },
    ];
    if (clipboard && clipboard.paths.length > 0) {
      base.push(
        { type: 'divider' },
        {
          id: 'paste',
          label: `Paste ${clipboard.paths.length} ${clipboard.paths.length === 1 ? 'item' : 'items'} (${clipboard.mode === 'cut' ? 'Move' : 'Copy'})`,
          icon: ClipboardPaste,
          onClick: onPaste,
        }
      );
    }
    base.push(
      { type: 'divider' },
      {
        id: 'copy-folder-path',
        label: 'Copy Folder Path',
        icon: Copy,
        onClick: () => navigator.clipboard.writeText(currentPath ? `/${currentPath}` : '/'),
      },
      {
        id: 'refresh',
        label: 'Refresh',
        icon: RefreshCw,
        onClick: onRefresh,
      }
    );
    return base;
  }, [currentPath, clipboard, onNewFile, onNewFolder, onTriggerUpload, onTriggerUploadFolder, onPaste, onRefresh]);

  const columns = useMemo<TableColumn<FileRow>[]>(
    () => [
      {
        key: 'name',
        header: 'Name',
        width: proportional(4, { minWidth: 140 }),
        sortable: true,
        renderCell: (row) => (
          <HStack
            gap={0}
            align="center"
            xstyle={styles.contextTriggerRow}
            draggable
            onDragStart={(e: React.DragEvent) => {
              const payload =
                selectedKeys.has(row.itemPath) && selectedArray.length > 0
                  ? selectedArray
                  : [row.itemPath];
              e.dataTransfer.setData('application/x-arkfs-paths', JSON.stringify(payload));
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e: React.DragEvent) => {
              if (row.is_dir && e.dataTransfer.types.includes('application/x-arkfs-paths')) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            onDrop={(e: React.DragEvent) => {
              if (!row.is_dir) return;
              const raw = e.dataTransfer.getData('application/x-arkfs-paths');
              if (!raw) return;
              e.preventDefault();
              e.stopPropagation();
              try {
                const paths: string[] = JSON.parse(raw);
                if (Array.isArray(paths) && paths.length > 0 && !paths.includes(row.itemPath)) {
                  onDropMove(paths, row.itemPath);
                }
              } catch {
                // Ignore
              }
            }}
            onContextMenu={(e: React.MouseEvent) => {
              e.stopPropagation();
            }}
          >
            <ContextMenu
              items={buildItemContextMenu(row, {
                onOpen: handleOpenRow,
                onExtractArchive,
                onOpenShare,
                onOpenProperties,
                onRename,
                onDuplicate,
                onCopyItem: (p) => onCopyItems([p]),
                onCutItem: (p) => onCutItems([p]),
                onDelete,
              })}
              size="sm"
              label={`Actions for ${row.name}`}
              triggerXstyle={styles.contextTriggerRow}
            >
              <HStack gap={2} align="center">
                <FileIcon isDir={row.is_dir} name={row.name} size="sm" />
                <Button
                  variant="ghost"
                  size="sm"
                  label={row.name}
                  onClick={() => handleOpenRow(row)}
                />
                {row.isArchive && <Badge label="Archive" variant="warning" />}
              </HStack>
            </ContextMenu>
          </HStack>
        ),
      },
      {
        key: 'category',
        header: 'Kind',
        width: pixel(105),
        sortable: true,
        renderCell: (row) => (
          <Badge label={row.category} variant="neutral" xstyle={styles.kindBadge} />
        ),
      },
      {
        key: 'size',
        header: 'Size',
        width: pixel(80),
        align: 'end',
        sortable: true,
        renderCell: (row) => (
          <Text type="supporting" hasTabularNumbers>
            {row.is_dir ? '-' : formatBytes(row.size)}
          </Text>
        ),
      },
      {
        key: 'modified',
        header: 'Modified',
        width: pixel(105),
        align: 'end',
        sortable: true,
        renderCell: (row) => (
          <Tooltip content={formatDate(row.modified, true)}>
            <Text type="supporting" hasTabularNumbers>
              {userPrefs.dateFormat === 'absolute'
                ? formatDate(row.modified, false)
                : formatRelativeTime(row.modified)}
            </Text>
          </Tooltip>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        width: pixel(168),
        align: 'end',
        resizable: false,
        renderCell: (row) => (
          <RowActions
            row={row}
            onExtractArchive={onExtractArchive}
            onOpenShare={onOpenShare}
            onOpenProperties={onOpenProperties}
            onRename={onRename}
            onDelete={onDelete}
          />
        ),
      },
    ],
    [onOpenFile, onExtractArchive, onOpenShare, onOpenProperties, onRename, onDuplicate, onCopyItems, onCutItems, onDropMove, selectedKeys, selectedArray, onDelete]
  );

  return (
    <VStack gap={0} xstyle={styles.root} data-arkfs-explorer="">
      <Layout
        height="fill"
        padding={0}
        xstyle={styles.innerLayout}
        header={
          <LayoutHeader hasDivider={false} padding={0}>
            <HStack
              justify="between"
              align="center"
              gap={3}
              wrap="wrap"
              xstyle={styles.toolbar}
            >
              <HStack gap={2} align="center" xstyle={styles.searchWrap}>
                <TextInput
                  label="Filter current folder"
                  isLabelHidden
                  size="sm"
                  width="100%"
                  value={filterInput}
                  onChange={setFilterInput}
                  placeholder="Filter files & folders..."
                  hasClear
                  startIcon={<Search className={stylex.props(styles.iconXs).className} />}
                />
              </HStack>

              <HStack gap={2} align="center">
                {(layout !== 'table' || isCompactViewport) && (
                  <>
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={
                        selectedKeys.size === sortedData.length
                          ? 'Deselect all'
                          : 'Select all'
                      }
                      tooltip={
                        selectedKeys.size === sortedData.length
                          ? 'Deselect all'
                          : 'Select all'
                      }
                      icon={
                        selectedKeys.size === sortedData.length && sortedData.length > 0 ? (
                          <CheckSquare className={stylex.props(styles.iconXs).className} />
                        ) : (
                          <Square className={stylex.props(styles.iconXs).className} />
                        )
                      }
                      onClick={handleSelectAll}
                      isDisabled={sortedData.length === 0}
                    />

                    <Divider orientation="vertical" xstyle={styles.divider} />
                  </>
                )}

                <Text type="supporting" hasTabularNumbers>
                  {sortedData.length} {sortedData.length === 1 ? 'item' : 'items'}
                </Text>

                <Divider orientation="vertical" xstyle={styles.divider} />

                <SegmentedControl
                  label="Explorer layout"
                  size="sm"
                  value={layout}
                  onChange={(val) => onChangeLayout(val as ExplorerLayout)}
                >
                  <SegmentedControlItem
                    value="table"
                    label="Table"
                    icon={<LayoutList className={stylex.props(styles.iconXs).className} />}
                  />
                  <SegmentedControlItem
                    value="grid"
                    label="Grid"
                    icon={<LayoutGrid className={stylex.props(styles.iconXs).className} />}
                  />
                  <SegmentedControlItem
                    value="compact"
                    label="Compact"
                    icon={<ListFilter className={stylex.props(styles.iconXs).className} />}
                  />
                </SegmentedControl>
              </HStack>
            </HStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent padding={layout === 'table' ? 0 : 3} isScrollable>
            <ContextMenu
              items={folderContextMenuItems}
              size="sm"
              label="Folder actions"
              triggerXstyle={styles.contextTriggerFull}
            >
              {sortedData.length === 0 ? (
                <EmptyState
                  icon={<FolderOpen className={stylex.props(styles.iconSm).className} />}
                  title={deferredFilter ? 'No matching items found' : 'Folder is empty'}
                  description={
                    deferredFilter
                      ? 'Try adjusting your search filter above.'
                      : 'Drag and drop files here, upload, or create a new item.'
                  }
                  actions={
                    deferredFilter ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        label="Clear Filter"
                        onClick={() => setFilterInput('')}
                      />
                    ) : (
                      <HStack gap={2} align="center">
                        <Button
                          size="sm"
                          variant="primary"
                          label="Upload"
                          icon={<Upload className={stylex.props(styles.iconXs).className} />}
                          onClick={onTriggerUpload}
                        />
                        <Button
                          size="sm"
                          variant="secondary"
                          label="New File"
                          icon={<FilePlus className={stylex.props(styles.iconXs).className} />}
                          onClick={onNewFile}
                        />
                        <Button
                          size="sm"
                          variant="secondary"
                          label="New Folder"
                          icon={<FolderPlus className={stylex.props(styles.iconXs).className} />}
                          onClick={onNewFolder}
                        />
                      </HStack>
                    )
                  }
                />
              ) : layout === 'table' && !isCompactViewport ? (
              <Table
                data={sortedData}
                columns={columns}
                idKey="itemPath"
                density="compact"
                dividers="rows"
                hasHover
                textOverflow="truncate"
                plugins={{
                  selection: selectionPlugin,
                  sort: sortPlugin,
                }}
              />
            ) : layout === 'grid' ? (
              <VStack gap={4}>
                {folderRows.length > 0 && (
                  <VStack gap={2}>
                    <HStack gap={1.5} align="center" xstyle={styles.sectionHeader}>
                      <Folder className={stylex.props(styles.iconSm).className} />
                      <Text type="label">Folders</Text>
                      <Badge label={`${folderRows.length}`} variant="neutral" />
                    </HStack>
                    <Grid columns={{ minWidth: 170 }} gap={3}>
                      {folderRows.map((row) => (
                        <GridFileCard
                          key={row.itemPath}
                          row={row}
                          isSelected={selectedKeys.has(row.itemPath)}
                          onToggleSelect={handleToggleSelect}
                          onOpen={handleOpenRow}
                          onExtractArchive={onExtractArchive}
                          onOpenShare={onOpenShare}
                          onOpenProperties={onOpenProperties}
                          onRename={onRename}
                          onDuplicate={onDuplicate}
                          onCopyItem={(p) => onCopyItems([p])}
                          onCutItem={(p) => onCutItems([p])}
                          onDropMove={onDropMove}
                          selectedPaths={selectedArray}
                          onDelete={onDelete}
                        />
                      ))}
                    </Grid>
                  </VStack>
                )}

                {fileRows.length > 0 && (
                  <VStack gap={2}>
                    <HStack gap={1.5} align="center" xstyle={styles.sectionHeader}>
                      <FileText className={stylex.props(styles.iconSm).className} />
                      <Text type="label">Files</Text>
                      <Badge label={`${fileRows.length}`} variant="neutral" />
                    </HStack>
                    <Grid columns={{ minWidth: 170 }} gap={3}>
                      {fileRows.map((row) => (
                        <GridFileCard
                          key={row.itemPath}
                          row={row}
                          isSelected={selectedKeys.has(row.itemPath)}
                          onToggleSelect={handleToggleSelect}
                          onOpen={handleOpenRow}
                          onExtractArchive={onExtractArchive}
                          onOpenShare={onOpenShare}
                          onOpenProperties={onOpenProperties}
                          onRename={onRename}
                          onDuplicate={onDuplicate}
                          onCopyItem={(p) => onCopyItems([p])}
                          onCutItem={(p) => onCutItems([p])}
                          onDropMove={onDropMove}
                          selectedPaths={selectedArray}
                          onDelete={onDelete}
                        />
                      ))}
                    </Grid>
                  </VStack>
                )}
              </VStack>
            ) : (
              <List density="compact" hasDividers listStyle="none">
                {sortedData.map((row) => (
                  <VStack
                    key={row.itemPath}
                    gap={0}
                    xstyle={styles.contextTriggerRow}
                    onContextMenu={(e: React.MouseEvent) => {
                      e.stopPropagation();
                    }}
                  >
                    <ContextMenu
                      items={buildItemContextMenu(row, {
                        onOpen: handleOpenRow,
                        onExtractArchive,
                        onOpenShare,
                        onOpenProperties,
                        onRename,
                        onDuplicate,
                        onCopyItem: (p) => onCopyItems([p]),
                        onCutItem: (p) => onCutItems([p]),
                        onDelete,
                      })}
                      size="sm"
                      label={`Actions for ${row.name}`}
                      triggerXstyle={styles.contextTriggerRow}
                    >
                      <Item
                        xstyle={styles.compactItem}
                        startContent={
                          <HStack gap={2} align="center">
                            <CheckboxInput
                              label={`Select ${row.name}`}
                              isLabelHidden
                              size="sm"
                              value={selectedKeys.has(row.itemPath)}
                              onChange={(checked) => handleToggleSelect(row.itemPath, checked)}
                            />
                            <FileIcon isDir={row.is_dir} name={row.name} size="sm" />
                          </HStack>
                        }
                        label={row.name}
                        description={
                          row.is_dir
                            ? `Directory · ${
                                userPrefs.dateFormat === 'absolute'
                                  ? formatDate(row.modified, false)
                                  : formatRelativeTime(row.modified)
                              }`
                            : `${row.category} · ${formatBytes(row.size)} · ${
                                userPrefs.dateFormat === 'absolute'
                                  ? formatDate(row.modified, false)
                                  : formatRelativeTime(row.modified)
                              }`
                        }
                        onClick={() => handleOpenRow(row)}
                        endContent={
                          <RowActions
                            row={row}
                            onExtractArchive={onExtractArchive}
                            onOpenShare={onOpenShare}
                            onOpenProperties={onOpenProperties}
                            onRename={onRename}
                            onDelete={onDelete}
                          />
                        }
                      />
                    </ContextMenu>
                  </VStack>
                ))}
              </List>
            )}
            </ContextMenu>
          </LayoutContent>
        }
      />

      <SelectionDock
        selectedCount={selectedArray.length}
        onDownloadZip={() => onBatchZipDownload(selectedArray)}
        onCompress={() => onCompressToServer(selectedArray)}
        onCopy={() => onCopyItems(selectedArray)}
        onCut={() => onCutItems(selectedArray)}
        onMove={() => onBatchMove(selectedArray)}
        onDelete={() => onBatchDelete(selectedArray)}
        onClear={() => setSelectedKeys(new Set())}
      />
    </VStack>
  );
});
