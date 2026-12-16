import { useEffect, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Dialog,
  DialogHeader,
  Layout,
  LayoutHeader,
  LayoutContent,
  LayoutFooter,
  Card,
  VStack,
  HStack,
  Text,
  Button,
  Banner,
  Center,
  Spinner,
  MetadataList,
  MetadataListItem,
  NavIcon,
  CodeBlock,
} from '@astryxdesign/core';
import { FileText, Copy, Check, Hash, Download, Share2 } from 'lucide-react';
import type { FileInfo } from '../types';
import { formatBytes, formatDate } from '../utils/format';

interface FilePropertiesModalProps {
  path: string;
  onClose: () => void;
  onOpenShare: (path: string) => void;
}

const styles = stylex.create({
  iconSm: {
    width: 16,
    height: 16,
  },
  iconXs: {
    width: 14,
    height: 14,
  },
});

export function FilePropertiesModal({
  path,
  onClose,
  onOpenShare,
}: FilePropertiesModalProps) {
  const [info, setInfo] = useState<FileInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculatingHash, setCalculatingHash] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/info?path=${encodeURIComponent(path)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data: FileInfo) => {
        if (active) setInfo(data);
      })
      .catch(() => {
        if (active) setInfo(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path]);

  const handleComputeHashes = async () => {
    setCalculatingHash(true);
    try {
      const res = await fetch(`/api/info?path=${encodeURIComponent(path)}&hash=true`);
      if (res.ok) {
        const data: FileInfo = await res.json();
        setInfo(data);
      }
    } catch {
      // Ignore
    } finally {
      setCalculatingHash(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const filename = info?.name || path.split('/').pop() || path;

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width={540}
      maxHeight="85vh"
      padding={0}
      purpose="info"
    >
      <Layout height="auto">
        <LayoutHeader hasDivider>
          <DialogHeader
            title={
              <HStack gap={2} align="center">
                <NavIcon icon={<FileText className={stylex.props(styles.iconSm).className} />} />
                <Text type="large" maxLines={1}>
                  {filename}
                </Text>
              </HStack>
            }
            subtitle={path}
            onOpenChange={(open) => {
              if (!open) onClose();
            }}
          />
        </LayoutHeader>

        <LayoutContent padding={5}>
          {loading ? (
            <Center padding={8}>
              <HStack gap={2} align="center">
                <Spinner size="sm" />
                <Text type="supporting">Fetching properties...</Text>
              </HStack>
            </Center>
          ) : info ? (
            <VStack gap={4}>
              <Card padding={4}>
                <MetadataList columns={2}>
                  <MetadataListItem label="Size">
                    <Text type="code" hasTabularNumbers>
                      {formatBytes(info.size, 2)} ({info.size.toLocaleString()} bytes)
                    </Text>
                  </MetadataListItem>
                  <MetadataListItem label="Type">
                    <Text type="code">
                      {info.is_dir ? 'Directory' : info.mime}
                    </Text>
                  </MetadataListItem>
                  <MetadataListItem label="Modified">
                    <Text type="code" hasTabularNumbers>
                      {formatDate(info.modified, true)}
                    </Text>
                  </MetadataListItem>
                  {info.created && (
                    <MetadataListItem label="Created">
                      <Text type="code" hasTabularNumbers>
                        {formatDate(info.created, true)}
                      </Text>
                    </MetadataListItem>
                  )}
                </MetadataList>
              </Card>

              {!info.is_dir && (
                <Card padding={4}>
                  <VStack gap={3}>
                    <HStack justify="between" align="center" gap={2}>
                      <HStack gap={2} align="center">
                        <Hash className={stylex.props(styles.iconXs).className} />
                        <Text type="label">Cryptographic Hashes</Text>
                      </HStack>
                      {!info.sha256 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          label="Calculate Hashes"
                          isLoading={calculatingHash}
                          onClick={handleComputeHashes}
                        />
                      )}
                    </HStack>

                    {info.sha256 ? (
                      <VStack gap={3}>
                        <VStack gap={1}>
                          <HStack justify="between" align="center">
                            <Text type="supporting">SHA-256</Text>
                            <Button
                              size="sm"
                              variant="ghost"
                              label={copiedKey === 'sha256' ? 'Copied' : 'Copy'}
                              icon={
                                copiedKey === 'sha256' ? (
                                  <Check className={stylex.props(styles.iconXs).className} />
                                ) : (
                                  <Copy className={stylex.props(styles.iconXs).className} />
                                )
                              }
                              onClick={() => handleCopy(info.sha256!, 'sha256')}
                            />
                          </HStack>
                          <CodeBlock code={info.sha256} language="text" />
                        </VStack>

                        {info.md5 && (
                          <VStack gap={1}>
                            <HStack justify="between" align="center">
                              <Text type="supporting">MD5</Text>
                              <Button
                                size="sm"
                                variant="ghost"
                                label={copiedKey === 'md5' ? 'Copied' : 'Copy'}
                                icon={
                                  copiedKey === 'md5' ? (
                                    <Check className={stylex.props(styles.iconXs).className} />
                                  ) : (
                                    <Copy className={stylex.props(styles.iconXs).className} />
                                  )
                                }
                                onClick={() => handleCopy(info.md5!, 'md5')}
                              />
                            </HStack>
                            <CodeBlock code={info.md5} language="text" />
                          </VStack>
                        )}
                      </VStack>
                    ) : (
                      <Text type="supporting">
                        Hashes not calculated yet. Click Calculate Hashes to generate MD5 and SHA-256 sums.
                      </Text>
                    )}
                  </VStack>
                </Card>
              )}
            </VStack>
          ) : (
            <Banner status="error" title="Failed to load file properties." />
          )}
        </LayoutContent>

        {info && !info.is_dir && (
          <LayoutFooter hasDivider>
            <HStack justify="end" gap={2} width="100%">
              <Button
                size="sm"
                variant="secondary"
                label="Share Link"
                icon={<Share2 className={stylex.props(styles.iconXs).className} />}
                onClick={() => {
                  onClose();
                  onOpenShare(path);
                }}
              />
              <Button
                size="sm"
                variant="primary"
                label="Download File"
                href={`/api/download?path=${encodeURIComponent(path)}`}
                icon={<Download className={stylex.props(styles.iconXs).className} />}
              />
            </HStack>
          </LayoutFooter>
        )}
      </Layout>
    </Dialog>
  );
}
