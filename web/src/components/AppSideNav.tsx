import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  SideNav,
  SideNavItem,
  SideNavSection,
  SideNavCollapseButton,
  Button,
  HStack,
  VStack,
  Text,
  StatusDot,
  IconButton,
  Tooltip,
  ContextMenu,
} from '@astryxdesign/core';
import { useSideNavCollapse } from '@astryxdesign/core/SideNav';
import {
  spacingVars,
} from '@astryxdesign/core/theme/tokens.stylex';
import {
  HardDrive,
  Folder,
  FilePlus,
  FolderPlus,
  Upload,
  LogOut,
  FolderOpen,
  Copy,
  FolderUp,
} from 'lucide-react';
import { StorageGauge } from './StorageGauge';
import type { SystemMetrics } from '../types';

interface AppSideNavProps {
  currentPath: string;
  rootFolders: string[];
  onNavigate: (path: string) => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onTriggerUpload: () => void;
  onTriggerUploadFolder: () => void;
  onDropMove?: (paths: string[], dest: string) => void;
  onLogout: () => void;
  showLogout: boolean;
  username: string | null;
  metrics: SystemMetrics | null;
}

const styles = stylex.create({
  iconSm: {
    width: 16,
    height: 16,
  },
  topActions: {
    paddingInline: spacingVars['--spacing-3'],
    paddingBottom: spacingVars['--spacing-2'],
    width: '100%',
  },
  uploadBtnWrap: {
    flex: 1,
    minWidth: 0,
  },
  topActionsCollapsed: {
    paddingInline: spacingVars['--spacing-1'],
    paddingBottom: spacingVars['--spacing-2'],
    width: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerWrap: {
    paddingInline: spacingVars['--spacing-3'],
    paddingBlock: spacingVars['--spacing-2'],
    width: '100%',
  },
  footerWrapCollapsed: {
    paddingInline: spacingVars['--spacing-1'],
    paddingBlock: spacingVars['--spacing-2'],
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userRow: {
    paddingInline: spacingVars['--spacing-2'],
    paddingBlock: spacingVars['--spacing-1'],
    width: '100%',
  },
  userRowCollapsed: {
    paddingBlock: spacingVars['--spacing-1'],
    width: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

function SideNavTopAction({ onTriggerUpload }: { onTriggerUpload: () => void }) {
  const { isCollapsed } = useSideNavCollapse();

  if (isCollapsed) {
    return (
      <VStack gap={2} align="center" xstyle={styles.topActionsCollapsed}>
        <SideNavCollapseButton size="sm" />
        <IconButton
          size="sm"
          variant="primary"
          label="Upload files"
          tooltip="Upload files"
          icon={<Upload className={stylex.props(styles.iconSm).className} />}
          onClick={onTriggerUpload}
        />
      </VStack>
    );
  }

  return (
    <HStack gap={1.5} align="center" xstyle={styles.topActions}>
      <HStack xstyle={styles.uploadBtnWrap}>
        <Button
          size="sm"
          variant="primary"
          label="Upload"
          width="100%"
          icon={<Upload className={stylex.props(styles.iconSm).className} />}
          onClick={onTriggerUpload}
        />
      </HStack>
      <SideNavCollapseButton size="sm" />
    </HStack>
  );
}

function SideNavFooter({
  metrics,
  username,
  showLogout,
  onLogout,
}: {
  metrics: SystemMetrics | null;
  username: string | null;
  showLogout: boolean;
  onLogout: () => void;
}) {
  const { isCollapsed } = useSideNavCollapse();

  if (isCollapsed) {
    return (
      <VStack gap={2} align="center" xstyle={styles.footerWrapCollapsed}>
        <StorageGauge metrics={metrics} isCompact />
        {username && (
          <HStack justify="center" align="center" xstyle={styles.userRowCollapsed}>
            {showLogout ? (
              <IconButton
                size="sm"
                variant="ghost"
                label={`Sign Out (${username})`}
                tooltip={`Sign Out (${username})`}
                icon={<LogOut className={stylex.props(styles.iconSm).className} />}
                onClick={onLogout}
              />
            ) : (
              <Tooltip content={username === 'public' ? 'Public access (no login required)' : `Logged in as ${username}`}>
                <HStack align="center" justify="center">
                  <StatusDot
                    variant={username === 'public' ? 'neutral' : 'success'}
                    label={username === 'public' ? 'Public access' : `Logged in as ${username}`}
                  />
                </HStack>
              </Tooltip>
            )}
          </HStack>
        )}
      </VStack>
    );
  }

  return (
    <VStack gap={2} xstyle={styles.footerWrap}>
      <StorageGauge metrics={metrics} />
      {username && (
        <HStack justify="between" align="center" xstyle={styles.userRow}>
          <HStack gap={1.5} align="center">
            <StatusDot
              variant={username === 'public' ? 'neutral' : 'success'}
              label={username === 'public' ? 'Public access' : `Logged in as ${username}`}
            />
            {username === 'public' ? (
              <Text type="supporting">Public access</Text>
            ) : (
              <Text type="code">{username}</Text>
            )}
          </HStack>
          {showLogout && (
            <IconButton
              size="sm"
              variant="ghost"
              label="Sign Out"
              tooltip="Sign Out"
              icon={<LogOut className={stylex.props(styles.iconSm).className} />}
              onClick={onLogout}
            />
          )}
        </HStack>
      )}
    </VStack>
  );
}

export const AppSideNav = memo(function AppSideNav({
  currentPath,
  rootFolders,
  onNavigate,
  onNewFile,
  onNewFolder,
  onTriggerUpload,
  onTriggerUploadFolder,
  onDropMove,
  onLogout,
  showLogout,
  username,
  metrics,
}: AppSideNavProps) {
  const normPath = currentPath.trim().replace(/^\/+|\/+$/g, '');

  const handleFolderDrop = (e: React.DragEvent, dest: string) => {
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

  return (
    <SideNav
      collapsible={{ hasButton: false }}
      resizable={{
        defaultWidth: 260,
        minWidth: 200,
        maxWidth: 380,
        autoSaveId: 'arkfs_sidenav_width',
      }}
      topContent={<SideNavTopAction onTriggerUpload={onTriggerUpload} />}
      footer={
        <SideNavFooter
          metrics={metrics}
          username={username}
          showLogout={showLogout}
          onLogout={onLogout}
        />
      }
    >
      <SideNavSection title="Actions" isHeaderHidden>
        <SideNavItem
          label="New File..."
          icon={<FilePlus className={stylex.props(styles.iconSm).className} />}
          onClick={onNewFile}
        />
        <SideNavItem
          label="New Folder..."
          icon={<FolderPlus className={stylex.props(styles.iconSm).className} />}
          onClick={onNewFolder}
        />
        <SideNavItem
          label="Upload Folder..."
          icon={<FolderUp className={stylex.props(styles.iconSm).className} />}
          onClick={onTriggerUploadFolder}
        />
      </SideNavSection>

      <SideNavSection title="Folders">
        <ContextMenu
          size="sm"
          label="Actions for root directory"
          items={[
            {
              id: 'open',
              label: 'Open root',
              icon: FolderOpen,
              onClick: () => onNavigate(''),
            },
            {
              id: 'copy-path',
              label: 'Copy path',
              icon: Copy,
              onClick: () => navigator.clipboard.writeText('/'),
            },
          ]}
        >
          <VStack
            gap={0}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('application/x-arkfs-paths')) {
                e.preventDefault();
              }
            }}
            onDrop={(e) => handleFolderDrop(e, '')}
          >
            <SideNavItem
              label="All Files (/)"
              icon={<HardDrive className={stylex.props(styles.iconSm).className} />}
              isSelected={normPath === ''}
              onClick={() => onNavigate('')}
            />
          </VStack>
        </ContextMenu>
        {rootFolders.map((folder) => (
          <ContextMenu
            key={folder}
            size="sm"
            label={`Actions for ${folder}`}
            items={[
              {
                id: 'open',
                label: 'Open folder',
                icon: FolderOpen,
                onClick: () => onNavigate(folder),
              },
              {
                id: 'copy-path',
                label: 'Copy path',
                icon: Copy,
                onClick: () => navigator.clipboard.writeText(`/${folder}`),
              },
            ]}
          >
            <VStack
              gap={0}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes('application/x-arkfs-paths')) {
                  e.preventDefault();
                }
              }}
              onDrop={(e) => handleFolderDrop(e, folder)}
            >
              <SideNavItem
                label={folder}
                icon={<Folder className={stylex.props(styles.iconSm).className} />}
                isSelected={normPath === folder || normPath.startsWith(`${folder}/`)}
                onClick={() => onNavigate(folder)}
              />
            </VStack>
          </ContextMenu>
        ))}
      </SideNavSection>
    </SideNav>
  );
});
