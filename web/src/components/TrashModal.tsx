import { useEffect, useState, useCallback } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Dialog,
  DialogHeader,
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
  HStack,
  Text,
  Button,
  IconButton,
  Badge,
  List,
  Item,
  EmptyState,
  Center,
  Spinner,
  NavIcon,
  Banner,
} from '@astryxdesign/core';
import { Trash2, RotateCcw, Folder, FileText } from 'lucide-react';
import type { TrashItem } from '../types';
import { formatBytes, formatDate } from '../utils/format';

interface TrashModalProps {
  onClose: () => void;
  onRestored: () => void;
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
  listItem: {
    width: '100%',
  },
});

export function TrashModal({ onClose, onRestored }: TrashModalProps) {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emptying, setEmptying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTrash = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/trash');
      if (!res.ok) throw new Error(await res.text());
      const data: TrashItem[] = await res.json();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load trash');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrash();
  }, [fetchTrash]);

  const handleRestore = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch('/api/trash/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id] }),
      });
      if (!res.ok) throw new Error(await res.text());
      setItems((prev) => prev.filter((item) => item.id !== id));
      onRestored();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore item');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteForever = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch('/api/trash/empty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id] }),
      });
      if (!res.ok) throw new Error(await res.text());
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete item');
    } finally {
      setBusyId(null);
    }
  };

  const handleEmptyTrash = async () => {
    setEmptying(true);
    setError(null);
    try {
      const res = await fetch('/api/trash/empty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(await res.text());
      setItems([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to empty trash');
    } finally {
      setEmptying(false);
    }
  };

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width={620}
      maxHeight="85vh"
      purpose="info"
    >
      <Layout
        header={
          <DialogHeader
            startContent={
              <NavIcon icon={<Trash2 className={stylex.props(styles.iconSm).className} />} />
            }
            title="Trash Bin"
            subtitle="Restore deleted files or permanently remove them"
            hasDivider
            onOpenChange={(open) => {
              if (!open) onClose();
            }}
            endContent={
              items.length > 0 ? (
                <Badge label={`${items.length} items`} variant="neutral" />
              ) : undefined
            }
          />
        }
        content={
          <LayoutContent padding={5}>
            <VStack gap={3}>
              {error && <Banner status="error" title={error} />}
              {loading ? (
                <Center padding={8}>
                  <HStack gap={2} align="center">
                    <Spinner size="sm" />
                    <Text type="supporting">Loading trash...</Text>
                  </HStack>
                </Center>
              ) : items.length === 0 ? (
                <EmptyState
                  icon={<Trash2 className={stylex.props(styles.iconSm).className} />}
                  title="Trash is empty"
                  description="Deleted files and folders will appear here so you can restore them."
                />
              ) : (
                <List density="compact" hasDividers listStyle="none">
                  {items.map((item) => (
                    <Item
                      key={item.id}
                      xstyle={styles.listItem}
                      startContent={
                        item.is_dir ? (
                          <Folder className={stylex.props(styles.iconSm).className} />
                        ) : (
                          <FileText className={stylex.props(styles.iconSm).className} />
                        )
                      }
                      label={item.name}
                      description={`/${item.original_path} · ${formatBytes(item.size)} · Deleted ${formatDate(item.deleted_at)}`}
                      endContent={
                        <HStack gap={1} align="center">
                          <Button
                            size="sm"
                            variant="secondary"
                            label="Restore"
                            isLoading={busyId === item.id}
                            icon={<RotateCcw className={stylex.props(styles.iconXs).className} />}
                            onClick={() => handleRestore(item.id)}
                          />
                          <IconButton
                            size="sm"
                            variant="ghost"
                            label={`Delete ${item.name} forever`}
                            tooltip="Delete Permanently"
                            isDisabled={busyId === item.id}
                            icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
                            onClick={() => handleDeleteForever(item.id)}
                          />
                        </HStack>
                      }
                    />
                  ))}
                </List>
              )}
            </VStack>
          </LayoutContent>
        }
        footer={
          items.length > 0 ? (
            <LayoutFooter hasDivider>
              <HStack justify="end" gap={2} width="100%">
                <Button
                  size="sm"
                  variant="destructive"
                  label="Empty Trash"
                  isLoading={emptying}
                  icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
                  onClick={handleEmptyTrash}
                />
              </HStack>
            </LayoutFooter>
          ) : undefined
        }
      />
    </Dialog>
  );
}
