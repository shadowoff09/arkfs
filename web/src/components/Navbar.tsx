import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  TopNav,
  TopNavHeading,
  NavIcon,
  Button,
  IconButton,
  HStack,
  Kbd,
  StatusDot,
  Text,
  Divider,
} from '@astryxdesign/core';
import { spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import {
  Folder,
  FilePlus,
  FolderPlus,
  Upload,
  LogOut,
  Settings,
  Search,
  Share2,
} from 'lucide-react';

interface NavbarProps {
  username: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onNewFile: () => void;
  onNewFolder: () => void;
  onUploadFiles: (files: FileList) => void;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
  onOpenShares: () => void;
  onLogout: () => void;
  showLogout: boolean;
}

const styles = stylex.create({
  hiddenInput: {
    display: 'none',
  },
  iconSm: {
    width: 16,
    height: 16,
  },
  divider: {
    height: spacingVars['--spacing-4'],
  },
});

export const Navbar = memo(function Navbar({
  username,
  fileInputRef,
  onNewFile,
  onNewFolder,
  onUploadFiles,
  onOpenSettings,
  onOpenSearch,
  onOpenShares,
  onLogout,
  showLogout,
}: NavbarProps) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <TopNav
      heading={
        <TopNavHeading
          logo={<NavIcon icon={<Folder className={stylex.props(styles.iconSm).className} />} />}
          heading="ArkFS"
          subheading={__APP_VERSION__}
        />
      }
      startContent={
        <Button
          variant="secondary"
          size="sm"
          label="Search files..."
          icon={<Search className={stylex.props(styles.iconSm).className} />}
          endContent={<Kbd keys="mod+k" />}
          onClick={onOpenSearch}
        />
      }
      endContent={
        <HStack gap={2} align="center">
          <Button
            variant="secondary"
            size="sm"
            label="New File"
            icon={<FilePlus className={stylex.props(styles.iconSm).className} />}
            onClick={onNewFile}
          />
          <Button
            variant="secondary"
            size="sm"
            label="New Folder"
            icon={<FolderPlus className={stylex.props(styles.iconSm).className} />}
            onClick={onNewFolder}
          />
          <Button
            variant="primary"
            size="sm"
            label="Upload"
            icon={<Upload className={stylex.props(styles.iconSm).className} />}
            onClick={() => fileInputRef.current?.click()}
          />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className={stylex.props(styles.hiddenInput).className}
            onChange={handleFileChange}
          />

          <Divider orientation="vertical" xstyle={styles.divider} />

          <IconButton
            variant="ghost"
            size="sm"
            label="Public Share Links"
            tooltip="Public Share Links"
            icon={<Share2 className={stylex.props(styles.iconSm).className} />}
            onClick={onOpenShares}
          />
          <IconButton
            variant="ghost"
            size="sm"
            label="Settings & Admin"
            tooltip="Settings & Admin"
            icon={<Settings className={stylex.props(styles.iconSm).className} />}
            onClick={onOpenSettings}
          />

          {username && username !== 'public' && (
            <HStack gap={1.5} align="center">
              <StatusDot variant="success" label={`Signed in as ${username}`} />
              <Text type="code" color="secondary">
                {username}
              </Text>
            </HStack>
          )}

          {showLogout && (
            <IconButton
              variant="ghost"
              size="sm"
              label="Sign Out"
              tooltip="Sign Out"
              icon={<LogOut className={stylex.props(styles.iconSm).className} />}
              onClick={onLogout}
            />
          )}
        </HStack>
      }
    />
  );
});
