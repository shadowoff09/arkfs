import { useCallback, useMemo, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  CommandPalette as AstryxCommandPalette,
  HStack,
  VStack,
  Text,
  Badge,
  Kbd,
  type SearchableItem,
  type SearchSource,
} from '@astryxdesign/core';
import { spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import {
  FilePlus,
  FolderPlus,
  Upload,
  Settings,
  LayoutList,
  LayoutGrid,
  ListFilter,
  Palette,
  Share2,
  LogOut,
  HardDrive,
  Trash2,
  FolderUp,
} from 'lucide-react';
import type { ExplorerLayout, SearchResultItem } from '../types';
import { BUILTIN_THEMES } from '../utils/theme';
import { FileIcon, getFileExtensionTag } from './FileIcon';
import { formatBytes } from '../utils/format';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
  onOpenFile: (path: string) => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onTriggerUpload: () => void;
  onTriggerUploadFolder: () => void;
  onOpenTrash: () => void;
  onOpenSettings: () => void;
  onOpenShares: () => void;
  onChangeLayout: (layout: ExplorerLayout) => void;
  onChangeTheme: (themeId: string) => void;
  onLogout: () => void;
}

interface PaletteAuxData {
  group: string;
  kind: 'file' | 'action' | 'navigation';
  fileItem?: SearchResultItem;
  icon?: React.ReactNode;
  shortcut?: string;
  run?: () => void;
}

type PaletteItem = SearchableItem<PaletteAuxData>;

const styles = stylex.create({
  iconSm: {
    width: 16,
    height: 16,
    flexShrink: 0,
  },
  row: {
    width: '100%',
    paddingInline: spacingVars['--spacing-1'],
    paddingBlock: spacingVars['--spacing-0-5'],
  },
  fileIconWrap: {
    flexShrink: 0,
  },
  textWrap: {
    minWidth: 0,
    flex: 1,
  },
});

export function CommandPalette({
  isOpen,
  onClose,
  onNavigate,
  onOpenFile,
  onNewFile,
  onNewFolder,
  onTriggerUpload,
  onTriggerUploadFolder,
  onOpenTrash,
  onOpenSettings,
  onOpenShares,
  onChangeLayout,
  onChangeTheme,
  onLogout,
}: CommandPaletteProps) {
  const abortRef = useRef<AbortController | null>(null);

  const actionItems = useMemo<PaletteItem[]>(() => {
    const iconCls = stylex.props(styles.iconSm).className;

    const actions: PaletteItem[] = [
      {
        id: 'action:new-file',
        label: 'Create New File...',
        auxiliaryData: {
          group: 'Create',
          kind: 'action',
          icon: <FilePlus className={iconCls} />,
          shortcut: 'N',
          run: onNewFile,
        },
      },
      {
        id: 'action:new-folder',
        label: 'Create New Folder...',
        auxiliaryData: {
          group: 'Create',
          kind: 'action',
          icon: <FolderPlus className={iconCls} />,
          shortcut: 'Shift+N',
          run: onNewFolder,
        },
      },
      {
        id: 'action:upload',
        label: 'Upload Files...',
        auxiliaryData: {
          group: 'Create',
          kind: 'action',
          icon: <Upload className={iconCls} />,
          shortcut: 'U',
          run: onTriggerUpload,
        },
      },
      {
        id: 'action:upload-folder',
        label: 'Upload Folder...',
        auxiliaryData: {
          group: 'Create',
          kind: 'action',
          icon: <FolderUp className={iconCls} />,
          run: onTriggerUploadFolder,
        },
      },
      {
        id: 'nav:root',
        label: 'Jump to Root Directory (/)',
        auxiliaryData: {
          group: 'Navigation',
          kind: 'navigation',
          icon: <HardDrive className={iconCls} />,
          run: () => onNavigate(''),
        },
      },
      {
        id: 'action:trash',
        label: 'Open Trash Bin',
        auxiliaryData: {
          group: 'Navigation',
          kind: 'action',
          icon: <Trash2 className={iconCls} />,
          run: onOpenTrash,
        },
      },
      {
        id: 'action:shares',
        label: 'Public Share Links & Tokens',
        auxiliaryData: {
          group: 'Admin',
          kind: 'action',
          icon: <Share2 className={iconCls} />,
          run: onOpenShares,
        },
      },
      {
        id: 'action:settings',
        label: 'Settings & Administration',
        auxiliaryData: {
          group: 'Admin',
          kind: 'action',
          icon: <Settings className={iconCls} />,
          shortcut: 'S',
          run: onOpenSettings,
        },
      },
      {
        id: 'action:layout-table',
        label: 'Switch View: Table',
        auxiliaryData: {
          group: 'Layout View',
          kind: 'action',
          icon: <LayoutList className={iconCls} />,
          run: () => onChangeLayout('table'),
        },
      },
      {
        id: 'action:layout-grid',
        label: 'Switch View: Grid',
        auxiliaryData: {
          group: 'Layout View',
          kind: 'action',
          icon: <LayoutGrid className={iconCls} />,
          run: () => onChangeLayout('grid'),
        },
      },
      {
        id: 'action:layout-compact',
        label: 'Switch View: Compact',
        auxiliaryData: {
          group: 'Layout View',
          kind: 'action',
          icon: <ListFilter className={iconCls} />,
          run: () => onChangeLayout('compact'),
        },
      },
      ...BUILTIN_THEMES.map((t) => ({
        id: `action:theme-${t.id}`,
        label: `Theme: ${t.name}`,
        auxiliaryData: {
          group: 'Theme Colors',
          kind: 'action' as const,
          icon: <Palette className={iconCls} />,
          run: () => onChangeTheme(t.id),
        },
      })),
      {
        id: 'action:logout',
        label: 'Sign Out of ArkFS Session',
        auxiliaryData: {
          group: 'Account',
          kind: 'action',
          icon: <LogOut className={iconCls} />,
          run: onLogout,
        },
      },
    ];

    return actions;
  }, [
    onNewFile,
    onNewFolder,
    onTriggerUpload,
    onTriggerUploadFolder,
    onOpenTrash,
    onNavigate,
    onOpenShares,
    onOpenSettings,
    onChangeLayout,
    onChangeTheme,
    onLogout,
  ]);

  const itemMapRef = useRef<Map<string, PaletteItem>>(new Map());

  const searchSource = useMemo<SearchSource<PaletteItem>>(() => {
    const map = new Map<string, PaletteItem>();
    for (const item of actionItems) {
      map.set(item.id, item);
    }
    itemMapRef.current = map;

    return {
      cancel() {
        abortRef.current?.abort();
        abortRef.current = null;
      },
      bootstrap() {
        return actionItems;
      },
      async search(query, context) {
        const trimmed = query.trim();
        const lower = trimmed.toLowerCase();
        const matchingActions = lower
          ? actionItems.filter(
              (a) =>
                a.label.toLowerCase().includes(lower) ||
                a.auxiliaryData?.group.toLowerCase().includes(lower)
            )
          : actionItems;

        if (!trimmed) {
          return matchingActions;
        }

        if (context) {
          context.update(matchingActions);
        }

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        try {
          const isExplicitContent = lower.startsWith('in:');
          const searchTerm = isExplicitContent ? trimmed.slice(3).trim() : trimmed;
          const searchContent = isExplicitContent || searchTerm.length >= 3;
          const res = await fetch(
            `/api/search?q=${encodeURIComponent(searchTerm)}&content=${searchContent ? 'true' : 'false'}`,
            {
              signal: controller.signal,
            }
          );
          if (!res.ok) return matchingActions;
          const data: { results?: SearchResultItem[] } = await res.json();
          const fileItems: PaletteItem[] = (data.results || []).map((file) => {
            const paletteItem: PaletteItem = {
              id: `file:${file.path}`,
              label: file.name,
              auxiliaryData: {
                group: 'Files & Directories',
                kind: 'file',
                fileItem: file,
              },
            };
            itemMapRef.current.set(paletteItem.id, paletteItem);
            return paletteItem;
          });

          return [...fileItems, ...matchingActions];
        } catch {
          return matchingActions;
        }
      },
    };
  }, [actionItems]);

  const handleSelect = useCallback(
    (id: string) => {
      const selected = itemMapRef.current.get(id);
      if (!selected) return;

      onClose();
      if (selected.auxiliaryData?.kind === 'file' && selected.auxiliaryData.fileItem) {
        const file = selected.auxiliaryData.fileItem;
        if (file.is_dir) {
          onNavigate(file.path);
        } else {
          onOpenFile(file.path);
        }
      } else {
        selected.auxiliaryData?.run?.();
      }
    },
    [onClose, onNavigate, onOpenFile]
  );

  const renderItem = useCallback((item: PaletteItem) => {
    const aux = item.auxiliaryData;
    if (aux?.kind === 'file' && aux.fileItem) {
      const file = aux.fileItem;
      const extTag = getFileExtensionTag(file.name, file.is_dir);

      return (
        <HStack justify="between" align="center" gap={3} xstyle={styles.row}>
          <HStack gap={2} align="center" xstyle={styles.textWrap}>
            <HStack align="center" justify="center" xstyle={styles.fileIconWrap}>
              <FileIcon isDir={file.is_dir} name={file.name} size="sm" />
            </HStack>
            <VStack gap={0} xstyle={styles.textWrap}>
              <Text type="label" maxLines={1}>
                {file.name}
              </Text>
              <Text type="supporting" maxLines={1}>
                {file.match_line ? `${file.path} · ${file.match_line}` : file.path}
              </Text>
            </VStack>
          </HStack>
          <HStack gap={1.5} align="center">
            <Badge label={extTag} variant="neutral" />
            <Text type="supporting" hasTabularNumbers>
              {file.is_dir ? 'Folder' : formatBytes(file.size, 0)}
            </Text>
          </HStack>
        </HStack>
      );
    }

    return (
      <HStack justify="between" align="center" gap={3} xstyle={styles.row}>
        <HStack gap={2} align="center">
          {aux?.icon}
          <Text type="label">{item.label}</Text>
        </HStack>
        <HStack gap={2} align="center">
          {aux?.shortcut && <Kbd keys={aux.shortcut} />}
          {aux?.group && <Badge label={aux.group} variant="neutral" />}
        </HStack>
      </HStack>
    );
  }, []);

  return (
    <AstryxCommandPalette
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      searchSource={searchSource}
      onValueChange={handleSelect}
      renderItem={renderItem}
      label="ArkFS Command Center"
      emptySearchText="No matching files or commands"
      emptyBootstrapText="Type a command, file name, or path..."
      width={640}
    />
  );
}
