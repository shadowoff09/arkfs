import { useEffect, useCallback, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Dialog,
  DialogHeader,
  Layout,
  LayoutHeader,
  LayoutContent,
  LayoutFooter,
  Lightbox,
  Card,
  Center,
  HStack,
  VStack,
  Text,
  Button,
  IconButton,
  NavIcon,
  type LightboxMedia,
} from '@astryxdesign/core';
import { Download, ChevronLeft, ChevronRight, Music, FileText } from 'lucide-react';
import type { FileItem } from '../types';

interface MediaViewerModalProps {
  currentPath: string;
  folderItems: FileItem[];
  onClose: () => void;
  onNavigateFile: (path: string) => void;
}

const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp', 'avif'];
const VIDEO_EXTS = ['mp4', 'webm', 'ogg', 'mov', 'mkv'];
const AUDIO_EXTS = ['mp3', 'wav', 'flac', 'aac', 'm4a'];

export function isMediaFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return (
    IMAGE_EXTS.includes(ext) ||
    VIDEO_EXTS.includes(ext) ||
    AUDIO_EXTS.includes(ext) ||
    ext === 'pdf'
  );
}

const styles = stylex.create({
  iconSm: {
    width: 16,
    height: 16,
  },
  iconLg: {
    width: 32,
    height: 32,
  },
  pdfFrame: {
    width: '100%',
    height: '75vh',
    borderWidth: 0,
  },
  audioPlayer: {
    width: '100%',
  },
});

export function MediaViewerModal({
  currentPath,
  folderItems,
  onClose,
  onNavigateFile,
}: MediaViewerModalProps) {
  const filename = currentPath.split('/').pop() || currentPath;
  const ext = filename.split('.').pop()?.toLowerCase() || '';

  const isImage = IMAGE_EXTS.includes(ext);
  const isVideo = VIDEO_EXTS.includes(ext);
  const isAudio = AUDIO_EXTS.includes(ext);
  const isPdf = ext === 'pdf';

  const parentDir = currentPath.includes('/')
    ? currentPath.substring(0, currentPath.lastIndexOf('/'))
    : '';

  const visualMedia = useMemo(() => {
    return folderItems
      .filter((item) => {
        if (item.is_dir) return false;
        const itemExt = item.name.split('.').pop()?.toLowerCase() || '';
        return IMAGE_EXTS.includes(itemExt) || VIDEO_EXTS.includes(itemExt);
      })
      .map((item) => {
        const path = parentDir ? `${parentDir}/${item.name}` : item.name;
        const itemExt = item.name.split('.').pop()?.toLowerCase() || '';
        const type: 'image' | 'video' = VIDEO_EXTS.includes(itemExt) ? 'video' : 'image';
        return {
          path,
          media: {
            src: `/api/stream?path=${encodeURIComponent(path)}`,
            alt: item.name,
            caption: item.name,
            type,
          } satisfies LightboxMedia,
        };
      });
  }, [folderItems, parentDir]);

  const mediaSiblings = useMemo(
    () =>
      folderItems
        .filter((item) => !item.is_dir && isMediaFile(item.name))
        .map((item) => (parentDir ? `${parentDir}/${item.name}` : item.name)),
    [folderItems, parentDir]
  );

  const currentIndex = mediaSiblings.indexOf(currentPath);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      onNavigateFile(mediaSiblings[currentIndex - 1]);
    }
  }, [currentIndex, mediaSiblings, onNavigateFile]);

  const handleNext = useCallback(() => {
    if (currentIndex < mediaSiblings.length - 1 && currentIndex !== -1) {
      onNavigateFile(mediaSiblings[currentIndex + 1]);
    }
  }, [currentIndex, mediaSiblings, onNavigateFile]);

  useEffect(() => {
    if (isImage || isVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isImage, isVideo, handlePrev, handleNext]);

  if (isImage || isVideo) {
    const lightboxIndex = Math.max(
      0,
      visualMedia.findIndex((m) => m.path === currentPath)
    );
    const mediaList =
      visualMedia.length > 0
        ? visualMedia.map((m) => m.media)
        : [
            {
              src: `/api/stream?path=${encodeURIComponent(currentPath)}`,
              alt: filename,
              caption: filename,
              type: (isVideo ? 'video' : 'image') as 'image' | 'video',
            },
          ];

    return (
      <Lightbox
        isOpen
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        media={mediaList}
        index={lightboxIndex}
        onIndexChange={(idx) => {
          const target = visualMedia[idx];
          if (target) onNavigateFile(target.path);
        }}
        hasZoom
        hasAutoPlay
      />
    );
  }

  const streamUrl = `/api/stream?path=${encodeURIComponent(currentPath)}`;
  const downloadUrl = `/api/download?path=${encodeURIComponent(currentPath)}`;

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width={isPdf ? 'min(92vw, 1100px)' : 480}
      maxHeight="92vh"
      padding={0}
      purpose="info"
    >
      <Layout height="auto">
        <LayoutHeader hasDivider>
          <DialogHeader
            title={
              <HStack gap={2} align="center">
                <NavIcon
                  icon={
                    isAudio ? (
                      <Music className={stylex.props(styles.iconSm).className} />
                    ) : (
                      <FileText className={stylex.props(styles.iconSm).className} />
                    )
                  }
                />
                <Text type="large" maxLines={1}>
                  {filename}
                </Text>
              </HStack>
            }
            subtitle={
              mediaSiblings.length > 1
                ? `${currentIndex + 1} of ${mediaSiblings.length}`
                : undefined
            }
            onOpenChange={(open) => {
              if (!open) onClose();
            }}
            endContent={
              <HStack gap={1} align="center">
                {mediaSiblings.length > 1 && (
                  <>
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label="Previous media"
                      tooltip="Previous"
                      isDisabled={currentIndex <= 0}
                      icon={<ChevronLeft className={stylex.props(styles.iconSm).className} />}
                      onClick={handlePrev}
                    />
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label="Next media"
                      tooltip="Next"
                      isDisabled={currentIndex === -1 || currentIndex >= mediaSiblings.length - 1}
                      icon={<ChevronRight className={stylex.props(styles.iconSm).className} />}
                      onClick={handleNext}
                    />
                  </>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  label="Download"
                  href={downloadUrl}
                  icon={<Download className={stylex.props(styles.iconSm).className} />}
                />
              </HStack>
            }
          />
        </LayoutHeader>

        <LayoutContent padding={isPdf ? 0 : 6}>
          {isAudio && (
            <Center>
              <Card width="100%" padding={5}>
                <VStack gap={4} align="center">
                  <NavIcon icon={<Music className={stylex.props(styles.iconLg).className} />} />
                  <Text type="label" maxLines={1}>
                    {filename}
                  </Text>
                  <audio controls autoPlay src={streamUrl} className={stylex.props(styles.audioPlayer).className}>
                    Your browser does not support the audio element.
                  </audio>
                </VStack>
              </Card>
            </Center>
          )}

          {isPdf && (
            <iframe
              src={`${streamUrl}#toolbar=1`}
              title={filename}
              className={stylex.props(styles.pdfFrame).className}
            />
          )}
        </LayoutContent>

        <LayoutFooter hasDivider>
          <HStack justify="between" align="center" width="100%">
            <Text type="supporting">Use Left/Right arrow keys to navigate media files</Text>
            <Text type="supporting">Esc to close</Text>
          </HStack>
        </LayoutFooter>
      </Layout>
    </Dialog>
  );
}
