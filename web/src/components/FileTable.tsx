import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Card,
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
  TableSelectionToolbar,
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
  type TableColumn,
} from '@astryxdesign/core';
import {
  ArrowLeft,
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
  Archive,
  Search,
  FolderInput,
} from 'lucide-react';
import type { ExplorerLayout, FileItem } from '../types';
import { FileIcon } from './FileIcon';
import { formatBytes, formatDate, isArchiveFile } from '../utils/format';

interface FileTableProps {
  currentPath: string;
  items: FileItem[];
  layout: ExplorerLayout;
  onChangeLayout: (layout: ExplorerLayout) => void;
  onNavigate: (path: string) => void;
  onOpenFile: (path: string) => void;
  onRename: (itemPath: string, currentName: string) => void;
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
}

const styles = stylex.create({
  iconSm: {
    width: 15,
    height: 15,
  },
  iconXs: {
    width: 14,
    height: 14,
  },
  searchWrap: {
    flex: 1,
    minWidth: '12rem',
    maxWidth: '22rem',
  },
  divider: {
    height: '1rem',
  },
  compactItem: {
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

const GridFileCard = memo(function GridFileCard({
  row,
  isSelected,
  onToggleSelect,
  onOpen,
  onExtractArchive,
  onOpenShare,
  onOpenProperties,
  onRename,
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
  onDelete: (path: string, name: string) => void;
}) {
  return (
    <ClickableCard
      padding={3}
      variant={isSelected ? 'blue' : 'default'}
      onClick={() => onOpen(row)}
      label={`Open ${row.name}`}
    >
      <VStack gap={2} align="center">
        <HStack width="100%" justify="between" align="center">
          <CheckboxInput
            label={`Select ${row.name}`}
            isLabelHidden
            value={isSelected}
            onChange={(checked) => onToggleSelect(row.itemPath, checked)}
          />
          <RowActions
            row={row}
            onExtractArchive={onExtractArchive}
            onOpenShare={onOpenShare}
            onOpenProperties={onOpenProperties}
            onRename={onRename}
            onDelete={onDelete}
          />
        </HStack>

        <FileIcon isDir={row.is_dir} name={row.name} size="md" />

        <Text type="label" maxLines={1} justify="center">
          {row.name}
        </Text>
        <Text type="supporting" hasTabularNumbers>
          {row.is_dir ? 'Directory' : formatBytes(row.size)}
        </Text>
      </VStack>
    </ClickableCard>
  );
});

export const FileTable = memo(function FileTable({
  currentPath,
  items,
  layout,
  onChangeLayout,
  onNavigate,
  onOpenFile,
  onRename,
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

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilter(filterInput.trim().toLowerCase());
    }, 150);
    return () => clearTimeout(timer);
  }, [filterInput]);

  const rows = useMemo<FileRow[]>(() => {
    const filtered = deferredFilter
      ? items.filter((item) => item.name.toLowerCase().includes(deferredFilter))
      : items;

    const sorted = [...filtered].sort((a, b) => {
      if (a.is_dir === b.is_dir) return a.name.localeCompare(b.name);
      return a.is_dir ? -1 : 1;
    });

    return sorted.map((item) => {
      const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;
      return {
        id: itemPath,
        itemPath,
        name: item.name,
        is_dir: item.is_dir,
        size: item.size,
        modified: item.modified,
        isArchive: !item.is_dir && isArchiveFile(item.name),
      };
    });
  }, [items, deferredFilter, currentPath]);

  const comparators = useMemo(
    () => ({
      name: (a: FileRow, b: FileRow) => {
        if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
        return a.name.localeCompare(b.name);
      },
      size: (a: FileRow, b: FileRow) => a.size - b.size,
      modified: (a: FileRow, b: FileRow) => (a.modified ?? 0) - (b.modified ?? 0),
    }),
    []
  );

  const { sortedData, sortConfig } = useTableSortableState<FileRow, 'name' | 'size' | 'modified'>({
    data: rows,
    comparators,
  });

  const sortPlugin = useTableSortable<FileRow, 'name' | 'size' | 'modified'>(sortConfig);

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

  const parentPath = currentPath.includes('/')
    ? currentPath.substring(0, currentPath.lastIndexOf('/'))
    : '';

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

  const columns = useMemo<TableColumn<FileRow>[]>(
    () => [
      {
        key: 'name',
        header: 'Name',
        width: proportional(3, { minWidth: 200 }),
        sortable: true,
        renderCell: (row) => (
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
        ),
      },
      {
        key: 'size',
        header: 'Size',
        width: pixel(110),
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
        width: pixel(170),
        align: 'end',
        sortable: true,
        renderCell: (row) => (
          <Text type="supporting" hasTabularNumbers>
            {formatDate(row.modified)}
          </Text>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        width: pixel(210),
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
    [currentPath, onNavigate, onOpenFile, onExtractArchive, onOpenShare, onOpenProperties, onRename, onDelete]
  );

  return (
    <Card padding={0}>
      <Layout height="auto">
        <LayoutHeader hasDivider padding={3}>
          <VStack gap={3}>
            <HStack justify="between" align="center" gap={3} wrap="wrap">
              <HStack gap={2} align="center" xstyle={styles.searchWrap}>
                {currentPath && (
                  <Button
                    size="sm"
                    variant="secondary"
                    label="Up"
                    icon={<ArrowLeft className={stylex.props(styles.iconSm).className} />}
                    onClick={() => onNavigate(parentPath)}
                  />
                )}
                <TextInput
                  label="Filter current folder"
                  isLabelHidden
                  size="sm"
                  width="100%"
                  value={filterInput}
                  onChange={setFilterInput}
                  placeholder="Filter current folder..."
                  hasClear
                  startIcon={<Search className={stylex.props(styles.iconXs).className} />}
                />
              </HStack>

              <HStack gap={2} align="center">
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

            {selectionState.hasSelection && (
              <TableSelectionToolbar
                selection={selectionState}
                size="sm"
                startContent={
                  <HStack gap={1.5} align="center">
                    <Button
                      size="sm"
                      variant="secondary"
                      label="Download Zip"
                      icon={<Download className={stylex.props(styles.iconXs).className} />}
                      onClick={() => onBatchZipDownload(selectedArray)}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      label="Compress Here"
                      icon={<Archive className={stylex.props(styles.iconXs).className} />}
                      onClick={() => onCompressToServer(selectedArray)}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      label="Move To..."
                      icon={<FolderInput className={stylex.props(styles.iconXs).className} />}
                      onClick={() => onBatchMove(selectedArray)}
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      label="Delete"
                      icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
                      onClick={() => onBatchDelete(selectedArray)}
                    />
                  </HStack>
                }
              />
            )}
          </VStack>
        </LayoutHeader>

        <LayoutContent padding={layout === 'table' ? 0 : 4} isScrollable={false}>
          {sortedData.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className={stylex.props(styles.iconSm).className} />}
              title={deferredFilter ? 'No matching items found' : 'Folder is empty'}
              description={
                deferredFilter
                  ? 'Try adjusting your search filter above.'
                  : 'Drag and drop files here or create a new file.'
              }
            />
          ) : layout === 'table' ? (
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
            <Grid columns={{ minWidth: 180 }} gap={3}>
              {sortedData.map((row) => (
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
                  onDelete={onDelete}
                />
              ))}
            </Grid>
          ) : (
            <List density="compact" hasDividers listStyle="none">
              {sortedData.map((row) => (
                <Item
                  key={row.itemPath}
                  xstyle={styles.compactItem}
                  startContent={
                    <HStack gap={2} align="center">
                      <CheckboxInput
                        label={`Select ${row.name}`}
                        isLabelHidden
                        value={selectedKeys.has(row.itemPath)}
                        onChange={(checked) => handleToggleSelect(row.itemPath, checked)}
                      />
                      <FileIcon isDir={row.is_dir} name={row.name} size="sm" />
                    </HStack>
                  }
                  label={row.name}
                  description={row.is_dir ? 'Directory' : formatBytes(row.size)}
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
              ))}
            </List>
          )}
        </LayoutContent>
      </Layout>
    </Card>
  );
});
