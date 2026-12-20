import { useState, useEffect } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Dialog,
  DialogHeader,
  Layout,
  LayoutContent,
  Card,
  VStack,
  HStack,
  Grid,
  Heading,
  TextInput,
  Selector,
  Button,
  IconButton,
  Banner,
  Badge,
  List,
  Item,
  EmptyState,
  Center,
  Spinner,
  NavIcon,
} from '@astryxdesign/core';
import { Share2, Copy, Check, Lock, Trash2, ExternalLink, QrCode, Download } from 'lucide-react';
import QRCode from 'qrcode';
import type { ShareLink } from '../types';
import { formatDate } from '../utils/format';

interface ShareModalProps {
  initialPath?: string | null;
  onClose: () => void;
}

const EXPIRATION_OPTIONS = [
  { value: '1', label: '1 Hour' },
  { value: '24', label: '24 Hours (1 Day)' },
  { value: '168', label: '7 Days' },
  { value: '720', label: '30 Days' },
  { value: '0', label: 'Never Expire' },
];

const styles = stylex.create({
  iconSm: {
    width: 16,
    height: 16,
  },
  iconXs: {
    width: 14,
    height: 14,
  },
  listItem: {
    width: '100%',
  },
  qrImage: {
    width: 140,
    height: 140,
    borderRadius: 6,
  },
});

export function ShareModal({ initialPath, onClose }: ShareModalProps) {
  const [shares, setShares] = useState<ShareLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const [path, setPath] = useState(initialPath || '');
  const [expiresInHours, setExpiresInHours] = useState<string>('24');
  const [password, setPassword] = useState('');
  const [maxDownloads, setMaxDownloads] = useState('');
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchShares = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/shares');
      if (res.ok) {
        const data: ShareLink[] = await res.json();
        setShares(data);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShares();
  }, []);

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!path.trim()) return;
    setCreating(true);
    setError(null);

    const hours = Number(expiresInHours);
    const parsedMax = maxDownloads.trim() ? Number(maxDownloads.trim()) : undefined;
    try {
      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: path.trim(),
          expires_in_hours: hours === 0 ? undefined : hours,
          password: password.trim() || undefined,
          max_downloads:
            parsedMax && Number.isFinite(parsedMax) && parsedMax > 0
              ? Math.floor(parsedMax)
              : undefined,
        }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      await fetchShares();
      setPassword('');
      setMaxDownloads('');
      if (!initialPath) setPath('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create share link');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteShare = async (token: string) => {
    try {
      await fetch(`/api/shares/${token}`, { method: 'DELETE' });
      setShares((prev) => prev.filter((s) => s.token !== token));
    } catch {
      // Ignore
    }
  };

  const handleCopy = (token: string) => {
    const url = `${window.location.origin}/s/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleToggleQr = async (token: string) => {
    if (qrToken === token) {
      setQrToken(null);
      setQrDataUrl(null);
      return;
    }
    try {
      const url = `${window.location.origin}/s/${token}`;
      const dataUrl = await QRCode.toDataURL(url, { width: 220, margin: 1 });
      setQrToken(token);
      setQrDataUrl(dataUrl);
    } catch {
      // Ignore QR error
    }
  };

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width={600}
      maxHeight="85vh"
      purpose="info"
    >
      <Layout
        header={
          <DialogHeader
            startContent={
              <NavIcon icon={<Share2 className={stylex.props(styles.iconSm).className} />} />
            }
            title="Public Share Links"
            subtitle="Create temporary direct download links for external users"
            hasDivider
            onOpenChange={(open) => {
              if (!open) onClose();
            }}
          />
        }
        content={
          <LayoutContent padding={5}>
          <VStack gap={5}>
            <Card padding={4}>
              <form onSubmit={handleCreateShare}>
                <VStack gap={3}>
                  <Heading level={4}>Create Share Link</Heading>

                  <TextInput
                    label="Target File Path"
                    placeholder="folder/document.pdf"
                    value={path}
                    onChange={setPath}
                    isRequired
                  />

                  <Grid columns={3} gap={3}>
                    <Selector
                      label="Expiration"
                      options={EXPIRATION_OPTIONS}
                      value={expiresInHours}
                      onChange={setExpiresInHours}
                    />

                    <TextInput
                      type="password"
                      label="Password (Optional)"
                      placeholder="Public if empty"
                      value={password}
                      onChange={setPassword}
                      startIcon={<Lock className={stylex.props(styles.iconXs).className} />}
                    />

                    <TextInput
                      type="text"
                      label="Max Downloads"
                      placeholder="Unlimited"
                      value={maxDownloads}
                      onChange={setMaxDownloads}
                      startIcon={<Download className={stylex.props(styles.iconXs).className} />}
                    />
                  </Grid>

                  {error && <Banner status="error" title={error} />}

                  <HStack justify="end">
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      label="Generate Share Link"
                      isLoading={creating}
                      isDisabled={!path.trim()}
                    />
                  </HStack>
                </VStack>
              </form>
            </Card>

            <VStack gap={2}>
              <HStack gap={2} align="center">
                <Heading level={4}>Active Share Links</Heading>
                <Badge label={String(shares.length)} variant="neutral" />
              </HStack>

              {loading ? (
                <Center padding={6}>
                  <Spinner size="sm" />
                </Center>
              ) : shares.length === 0 ? (
                <EmptyState
                  icon={<Share2 className={stylex.props(styles.iconSm).className} />}
                  title="No active share links"
                  description="Generate a link above to share a file."
                />
              ) : (
                <List density="compact" hasDividers listStyle="none">
                  {shares.map((share) => {
                    const shareUrl = `${window.location.origin}/s/${share.token}`;
                    const expLabel = share.expires_at
                      ? `Expires ${formatDate(share.expires_at)}`
                      : 'Never expires';
                    const dlCount = share.download_count ?? 0;
                    const dlLabel = share.max_downloads
                      ? `${dlCount}/${share.max_downloads} downloads`
                      : `${dlCount} downloads`;

                    return (
                      <VStack key={share.token} gap={2}>
                        <Item
                          xstyle={styles.listItem}
                          label={share.path}
                          description={`/s/${share.token} · ${expLabel} · ${dlLabel}`}
                          endContent={
                            <HStack gap={1} align="center">
                              {share.password && <Badge label="Protected" variant="warning" />}
                              <IconButton
                                size="sm"
                                variant={qrToken === share.token ? 'secondary' : 'ghost'}
                                label={`QR code for ${share.path}`}
                                tooltip="Show QR Code"
                                icon={<QrCode className={stylex.props(styles.iconXs).className} />}
                                onClick={() => handleToggleQr(share.token)}
                              />
                              <Button
                                size="sm"
                                variant="secondary"
                                label={copiedToken === share.token ? 'Copied' : 'Copy'}
                                icon={
                                  copiedToken === share.token ? (
                                    <Check className={stylex.props(styles.iconXs).className} />
                                  ) : (
                                    <Copy className={stylex.props(styles.iconXs).className} />
                                  )
                                }
                                onClick={() => handleCopy(share.token)}
                              />
                              <IconButton
                                size="sm"
                                variant="ghost"
                                label={`Open share ${share.path}`}
                                tooltip="Open Link"
                                href={shareUrl}
                                icon={<ExternalLink className={stylex.props(styles.iconXs).className} />}
                              />
                              <IconButton
                                size="sm"
                                variant="ghost"
                                label={`Revoke share ${share.path}`}
                                tooltip="Revoke Share"
                                icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
                                onClick={() => handleDeleteShare(share.token)}
                              />
                            </HStack>
                          }
                        />
                        {qrToken === share.token && qrDataUrl && (
                          <Center padding={3}>
                            <VStack gap={1} align="center">
                              <img
                                src={qrDataUrl}
                                alt={`QR code for ${share.path}`}
                                className={stylex.props(styles.qrImage).className}
                              />
                            </VStack>
                          </Center>
                        )}
                      </VStack>
                    );
                  })}
                </List>
              )}
            </VStack>
          </VStack>
          </LayoutContent>
        }
      />
    </Dialog>
  );
}
