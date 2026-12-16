import { useCallback, useMemo, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  CommandPalette as AstryxCommandPalette,
  HStack,
  VStack,
  Text,
  Badge,
  type SearchableItem,
  type SearchSource,
} from '@astryxdesign/core';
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
} from 'lucide-react';
import type { ExplorerLayout, SearchResultItem } from '../types';
import { BUILTIN_THEMES } from '../utils/theme';
import { FileIcon } from './FileIcon';
import { formatBytes } from '../utils/format';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
  onOpenFile: (path: string) => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onTriggerUpload: () => void;
  onOpenSettings: () => void;
  onOpenShares: () => void;
  onChangeLayout: (layout: ExplorerLayout) => void;
  onChangeTheme: (themeId: string) => void;
  onLogout: () => void;
}

interface PaletteAuxData {
  group: string;
  kind: 'file' | 'action';
  fileItem?: SearchResultItem;
  icon?: React.ReactNode;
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
          group: 'Commands',
          kind: 'action',
          icon: <FilePlus className={iconCls} />,
          run: onNewFile,
        },
      },
      {
        id: 'action:new-folder',
        label: 'Create New Folder...',
        auxiliaryData: {
          group: 'Commands',
          kind: 'action',
          icon: <FolderPlus className={iconCls} />,
          run: onNewFolder,
        },
      },
      {
        id: 'action:upload',
        label: 'Upload Files...',
        auxiliaryData: {
          group: 'Commands',
          kind: 'action',
          icon: <Upload className={iconCls} />,
          run: onTriggerUpload,
        },
      },
      {
        id: 'action:shares',
        label: 'Public Share Links...',
        auxiliaryData: {
          group: 'Commands',
          kind: 'action',
          icon: <Share2 className={iconCls} />,
          run: onOpenShares,
        },
      },
      {
        id: 'action:settings',
        label: 'Settings & Administration...',
        auxiliaryData: {
          group: 'Commands',
          kind: 'action',
          icon: <Settings className={iconCls} />,
          run: onOpenSettings,
        },
      },
      {
        id: 'action:layout-table',
        label: 'Switch to Table View',
        auxiliaryData: {
          group: 'Layout',
          kind: 'action',
          icon: <LayoutList className={iconCls} />,
          run: () => onChangeLayout('table'),
        },
      },
      {
        id: 'action:layout-grid',
        label: 'Switch to Grid View',
        auxiliaryData: {
          group: 'Layout',
          kind: 'action',
          icon: <LayoutGrid className={iconCls} />,
          run: () => onChangeLayout('grid'),
        },
      },
      {
        id: 'action:layout-compact',
        label: 'Switch to Compact View',
        auxiliaryData: {
          group: 'Layout',
          kind: 'action',
          icon: <ListFilter className={iconCls} />,
          run: () => onChangeLayout('compact'),
        },
      },
      ...BUILTIN_THEMES.map((t) => ({
        id: `action:theme-${t.id}`,
        label: `Theme: ${t.name}`,
        auxiliaryData: {
          group: 'Themes',
          kind: 'action' as const,
          icon: <Palette className={iconCls} />,
          run: () => onChangeTheme(t.id),
        },
      })),
      {
        id: 'action:logout',
        label: 'Sign Out of ArkFS',
        auxiliaryData: {
          group: 'Commands',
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
          const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
            signal: controller.signal,
          });
          if (!res.ok) return matchingActions;
          const data: { results?: SearchResultItem[] } = await res.json();
          const fileItems: PaletteItem[] = (data.results || []).map((file) => {
            const paletteItem: PaletteItem = {
              id: `file:${file.path}`,
              label: file.name,
              auxiliaryData: {
                group: 'Matching Files & Folders',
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
      return (
        <HStack justify="between" align="center" gap={3} xstyle={styles.row}>
          <HStack gap={2} align="center">
            <FileIcon isDir={file.is_dir} name={file.name} size="sm" />
            <VStack gap={0}>
              <Text type="label" maxLines={1}>
                {file.name}
              </Text>
              <Text type="supporting" maxLines={1}>
                {file.path}
              </Text>
            </VStack>
          </HStack>
          <Badge
            label={file.is_dir ? 'DIR' : formatBytes(file.size, 0)}
            variant="neutral"
          />
        </HStack>
      );
    }

    return (
      <HStack justify="between" align="center" gap={3} xstyle={styles.row}>
        <HStack gap={2} align="center">
          {aux?.icon}
          <Text type="label">{item.label}</Text>
        </HStack>
        {aux?.group && <Text type="supporting">{aux.group}</Text>}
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
      label="Search files and commands"
      emptySearchText="No matching files or commands"
      emptyBootstrapText="Type a file name, path, or command..."
    />
  );
}
