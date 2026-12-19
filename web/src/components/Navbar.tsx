import { memo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  TopNav,
  TopNavHeading,
  Button,
  IconButton,
  HStack,
  Kbd,
} from '@astryxdesign/core';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import {
  Folder,
  Search,
} from 'lucide-react';

interface NavbarProps {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onUploadFiles: (files: FileList) => void;
  onOpenSearch: () => void;
}

const styles = stylex.create({
  hiddenInput: {
    display: 'none',
  },
  iconSm: {
    width: 15,
    height: 15,
  },
  logoIcon: {
    color: colorVars['--color-accent'],
  },
});

export const Navbar = memo(function Navbar({
  fileInputRef,
  onUploadFiles,
  onOpenSearch,
}: NavbarProps) {
  const isCompactViewport = useMediaQuery('(max-width: 640px)');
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
          logo={
            <Folder
              className={`${stylex.props(styles.iconSm).className ?? ''} ${
                stylex.props(styles.logoIcon).className ?? ''
              }`}
            />
          }
          heading="ArkFS"
        />
      }
      endContent={
        <HStack gap={1.5} align="center">
          {isCompactViewport ? (
            <IconButton
              variant="ghost"
              size="sm"
              label="Search"
              tooltip="Search"
              icon={<Search className={stylex.props(styles.iconSm).className} />}
              onClick={onOpenSearch}
            />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              label="Search"
              icon={<Search className={stylex.props(styles.iconSm).className} />}
              endContent={<Kbd keys="mod+k" />}
              onClick={onOpenSearch}
            />
          )}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className={stylex.props(styles.hiddenInput).className}
            onChange={handleFileChange}
          />
        </HStack>
      }
    />
  );
});
