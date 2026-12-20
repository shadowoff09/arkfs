import { useState, useEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Dialog,
  DialogHeader,
  Layout,
  LayoutHeader,
  LayoutContent,
  TabList,
  Tab,
  Card,
  SelectableCard,
  SegmentedControl,
  SegmentedControlItem,
  Switch,
  Grid,
  HStack,
  VStack,
  Text,
  Heading,
  Button,
  IconButton,
  TextInput,
  InputGroup,
  TextArea,
  Banner,
  Badge,
  StatusDot,
  Divider,
  List,
  ListItem,
  Kbd,
  Link,
  MetadataList,
  MetadataListItem,
  NavIcon,
  Theme,
  CodeBlock,
  useToast,
} from '@astryxdesign/core';
import { colorVars, radiusVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import {
  Sliders,
  Palette,
  Shield,
  Key,
  Keyboard,
  Upload,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  LayoutList,
  LayoutGrid,
  ListFilter,
  FileCode,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Globe,
  SlidersHorizontal,
  LogOut,
} from 'lucide-react';
import type {
  AdminSettings,
  CustomThemeDefinition,
  DateFormatMode,
  ExplorerLayout,
  SortColumn,
  SortDirection,
  UserPreferences,
} from '../types';
import {
  getAllThemes,
  applyTheme,
  parseVSCodeThemeJson,
  saveCustomThemes,
  getCustomThemes,
  getAstryxTheme,
} from '../utils/theme';
import {
  DEFAULT_USER_PREFERENCES,
  loadUserPreferences,
  saveUserPreferences,
  updateUserPreferences,
} from '../utils/preferences';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  currentLayout: ExplorerLayout;
  onChangeLayout: (layout: ExplorerLayout) => void;
  activeThemeId: string;
  onThemeChanged: (themeId: string) => void;
}

type TabType = 'appearance' | 'preferences' | 'shortcuts' | 'oidc' | 'security' | 'about';
type ThemeFilter = 'all' | 'dark' | 'light';

const styles = stylex.create({
  hiddenInput: {
    display: 'none',
  },
  iconSm: {
    width: 16,
    height: 16,
  },
  iconXs: {
    width: 14,
    height: 14,
  },
  swatchBg: {
    width: spacingVars['--spacing-4'],
    height: spacingVars['--spacing-4'],
    borderRadius: radiusVars['--radius-full'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    backgroundColor: colorVars['--color-background-body'],
  },
  swatchSurface: {
    width: spacingVars['--spacing-4'],
    height: spacingVars['--spacing-4'],
    borderRadius: radiusVars['--radius-full'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    backgroundColor: colorVars['--color-background-surface'],
  },
  swatchAccent: {
    width: spacingVars['--spacing-4'],
    height: spacingVars['--spacing-4'],
    borderRadius: radiusVars['--radius-full'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    backgroundColor: colorVars['--color-accent'],
  },
  swatchText: {
    width: spacingVars['--spacing-4'],
    height: spacingVars['--spacing-4'],
    borderRadius: radiusVars['--radius-full'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    backgroundColor: colorVars['--color-text-primary'],
  },
});

const LAYOUT_OPTIONS: Array<{
  value: ExplorerLayout;
  label: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'table',
    label: 'Table List',
    description: 'Columns with details',
    icon: <LayoutList className={stylex.props(styles.iconSm).className} />,
  },
  {
    value: 'grid',
    label: 'Grid Cards',
    description: 'Visual icon tiles',
    icon: <LayoutGrid className={stylex.props(styles.iconSm).className} />,
  },
  {
    value: 'compact',
    label: 'Compact List',
    description: 'High-density items',
    icon: <ListFilter className={stylex.props(styles.iconSm).className} />,
  },
];

const CURRENT_VERSION = __APP_VERSION__;
const GITHUB_REPO_URL = 'https://github.com/shadowoff09/arkfs';
const GITHUB_RELEASES_API = 'https://api.github.com/repos/shadowoff09/arkfs/releases/latest';

function parseSemver(v: string): number[] {
  const cleaned = v.replace(/^v/i, '').trim();
  const parts = cleaned.split(/[-+.]/).map((p) => parseInt(p, 10));
  return parts.filter((n) => !isNaN(n));
}

function isNewerVersion(latest: string, current: string): boolean {
  const l = parseSemver(latest);
  const c = parseSemver(current);
  const maxLen = Math.max(l.length, c.length);
  for (let i = 0; i < maxLen; i++) {
    const lNum = l[i] ?? 0;
    const cNum = c[i] ?? 0;
    if (lNum > cNum) return true;
    if (lNum < cNum) return false;
  }
  return false;
}

export function SettingsModal({
  isOpen,
  onClose,
  isAdmin,
  currentLayout,
  onChangeLayout,
  activeThemeId,
  onThemeChanged,
}: SettingsModalProps) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabType>('appearance');
  const [themes, setThemes] = useState<CustomThemeDefinition[]>([]);
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [savingDefaults, setSavingDefaults] = useState(false);
  const [importExpanded, setImportExpanded] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [adminSettings, setAdminSettings] = useState<AdminSettings | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [savingOidc, setSavingOidc] = useState(false);
  const [oidcError, setOidcError] = useState<string | null>(null);
  const [oidcSuccess, setOidcSuccess] = useState<string | null>(null);

  const [issuerUrl, setIssuerUrl] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [redirectUrl, setRedirectUrl] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [prefs, setPrefs] = useState<UserPreferences>(() => loadUserPreferences());
  const configImportRef = useRef<HTMLInputElement>(null);

  const [readOnly, setReadOnly] = useState(false);
  const [trashRetentionDays, setTrashRetentionDays] = useState('');
  const [maxUploadMb, setMaxUploadMb] = useState('');
  const [sessionTtlDays, setSessionTtlDays] = useState('7');
  const [savingPolicies, setSavingPolicies] = useState(false);
  const [revokingSessions, setRevokingSessions] = useState(false);

  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [releaseDate, setReleaseDate] = useState<string | null>(null);
  const [releaseUrl, setReleaseUrl] = useState<string>(GITHUB_REPO_URL);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<{
    type: 'available' | 'latest' | 'error';
    message: string;
  } | null>(null);
  const hasAutoCheckedUpdate = useRef(false);

  const checkForUpdates = async () => {
    setCheckingUpdate(true);
    try {
      const res = await fetch(GITHUB_RELEASES_API);
      if (res.status === 404) {
        setLatestVersion(CURRENT_VERSION);
        setReleaseDate(new Date().toLocaleString());
        setReleaseUrl(GITHUB_REPO_URL);
        setUpdateStatus({
          type: 'latest',
          message: 'ArkFS is up to date',
        });
      } else if (!res.ok) {
        throw new Error(`GitHub check failed (${res.status})`);
      } else {
        const data = await res.json();
        const tag = (data.tag_name || '').trim();
        const latest = tag || CURRENT_VERSION;
        setLatestVersion(latest);
        if (data.published_at) {
          setReleaseDate(new Date(data.published_at).toLocaleString());
        } else {
          setReleaseDate(new Date().toLocaleString());
        }
        if (data.html_url) {
          setReleaseUrl(data.html_url);
        }
        if (isNewerVersion(latest, CURRENT_VERSION)) {
          setUpdateStatus({
            type: 'available',
            message: `${latest} is available`,
          });
        } else {
          setUpdateStatus({
            type: 'latest',
            message: 'ArkFS is up to date',
          });
        }
      }
    } catch {
      setUpdateStatus({
        type: 'error',
        message: 'Could not connect to GitHub to check for updates',
      });
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'about' && !hasAutoCheckedUpdate.current) {
      hasAutoCheckedUpdate.current = true;
      checkForUpdates();
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (isOpen) {
      setThemes(getAllThemes());
      setPrefs(loadUserPreferences());
      if (isAdmin) {
        loadAdminSettings();
      }
    }
  }, [isOpen, isAdmin]);

  const loadAdminSettings = async () => {
    setLoadingAdmin(true);
    try {
      const res = await fetch('/api/admin/settings');
      if (res.ok) {
        const data: AdminSettings = await res.json();
        setAdminSettings(data);
        setIssuerUrl(data.oidc_issuer_url || '');
        setClientId(data.oidc_client_id || '');
        setRedirectUrl(
          data.oidc_redirect_url || `${window.location.origin}/api/auth/oidc/callback`
        );
        setReadOnly(Boolean(data.read_only));
        setTrashRetentionDays(data.trash_retention_days ? String(data.trash_retention_days) : '');
        setMaxUploadMb(data.max_upload_mb ? String(data.max_upload_mb) : '');
        setSessionTtlDays(String(data.session_ttl_days || 7));
      }
    } catch {
      // Ignore network errors
    } finally {
      setLoadingAdmin(false);
    }
  };

  const handleSelectTheme = (themeId: string) => {
    applyTheme(themeId);
    onThemeChanged(themeId);
  };

  const handleImportJson = (text: string) => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const customTheme = parseVSCodeThemeJson(text);
      const existing = getCustomThemes();
      const updated = [...existing, customTheme];
      saveCustomThemes(updated);
      setThemes(getAllThemes());
      applyTheme(customTheme.id);
      onThemeChanged(customTheme.id);
      setImportSuccess(`Imported theme "${customTheme.name}" successfully!`);
      setImportJson('');
    } catch (e) {
      setImportError(
        `Failed to parse VSCode theme JSON: ${
          e instanceof Error ? e.message : 'Invalid JSON format'
        }`
      );
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        handleImportJson(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDeleteCustomTheme = (themeId: string) => {
    const existing = getCustomThemes().filter((t) => t.id !== themeId);
    saveCustomThemes(existing);
    setThemes(getAllThemes());
    if (activeThemeId === themeId) {
      handleSelectTheme('dark');
    }
  };

  const handleSaveOidc = async (e: React.FormEvent) => {
    e.preventDefault();
    setOidcError(null);
    setOidcSuccess(null);

    if (!issuerUrl.trim() || !clientId.trim()) {
      setOidcError('Issuer URL and Client ID are required.');
      return;
    }

    setSavingOidc(true);
    try {
      const res = await fetch('/api/admin/oidc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issuer_url: issuerUrl.trim(),
          client_id: clientId.trim(),
          client_secret: clientSecret.trim() || undefined,
          redirect_url: redirectUrl.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || 'Failed to configure OIDC');
      }

      setOidcSuccess('OIDC SSO configured and verified successfully!');
      loadAdminSettings();
    } catch (err) {
      setOidcError(err instanceof Error ? err.message : 'OIDC setup failed');
    } finally {
      setSavingOidc(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_password: newPassword }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      setPasswordSuccess(
        newPassword ? 'Admin password updated successfully!' : 'Password authentication disabled.'
      );
      setNewPassword('');
      setConfirmPassword('');
      loadAdminSettings();
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveInstanceDefaults = async () => {
    setSavingDefaults(true);
    try {
      const res = await fetch('/api/admin/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          default_theme: activeThemeId,
          default_layout: currentLayout,
        }),
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      await loadAdminSettings();
      toast({
        body: 'Server default theme and layout saved for new sessions.',
      });
    } catch (err) {
      toast({
        body: `Failed to save defaults: ${err instanceof Error ? err.message : 'Request failed'}`,
        type: 'error',
      });
    } finally {
      setSavingDefaults(false);
    }
  };

  const handleCopyRedirectUrl = async () => {
    const val = redirectUrl.trim() || `${window.location.origin}/api/auth/oidc/callback`;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedRedirect(true);
      setTimeout(() => setCopiedRedirect(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handlePrefChange = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    const next = updateUserPreferences({ [key]: value });
    setPrefs(next);
  };

  const handleExportConfig = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      activeThemeId,
      layout: currentLayout,
      preferences: prefs,
      customThemes: getCustomThemes(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arkfs-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ body: 'Configuration exported.' });
  };

  const handleImportConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse((ev.target?.result as string) || '{}');
        if (Array.isArray(parsed.customThemes)) {
          saveCustomThemes(parsed.customThemes);
          setThemes(getAllThemes());
        }
        if (parsed.preferences && typeof parsed.preferences === 'object') {
          const merged = { ...DEFAULT_USER_PREFERENCES, ...parsed.preferences };
          saveUserPreferences(merged);
          setPrefs(merged);
        }
        if (typeof parsed.layout === 'string') {
          onChangeLayout(parsed.layout as ExplorerLayout);
        }
        if (typeof parsed.activeThemeId === 'string') {
          handleSelectTheme(parsed.activeThemeId);
        }
        toast({ body: 'Configuration restored from backup.' });
      } catch (err) {
        toast({
          body: `Invalid config file: ${err instanceof Error ? err.message : 'Parse error'}`,
          type: 'error',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSavePolicies = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPolicies(true);
    try {
      const parsedTrash = trashRetentionDays.trim()
        ? Math.max(1, parseInt(trashRetentionDays.trim(), 10))
        : null;
      const parsedUpload = maxUploadMb.trim()
        ? Math.max(1, parseInt(maxUploadMb.trim(), 10))
        : null;
      const parsedTtl = Math.min(365, Math.max(1, parseInt(sessionTtlDays.trim() || '7', 10)));

      const res = await fetch('/api/admin/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          read_only: readOnly,
          trash_retention_days: Number.isNaN(parsedTrash) ? null : parsedTrash,
          max_upload_mb: Number.isNaN(parsedUpload) ? null : parsedUpload,
          session_ttl_days: Number.isNaN(parsedTtl) ? 7 : parsedTtl,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      await loadAdminSettings();
      toast({ body: 'Server policies saved. Reloading active config...' });
    } catch (err) {
      toast({
        body: `Failed to save policies: ${err instanceof Error ? err.message : 'Error'}`,
        type: 'error',
      });
    } finally {
      setSavingPolicies(false);
    }
  };

  const handleRevokeSessions = async () => {
    setRevokingSessions(true);
    try {
      const res = await fetch('/api/admin/sessions/revoke', { method: 'POST' });
      if (!res.ok) throw new Error(await res.text());
      toast({ body: 'All other active sessions have been signed out.' });
    } catch (err) {
      toast({
        body: `Failed to revoke sessions: ${err instanceof Error ? err.message : 'Error'}`,
        type: 'error',
      });
    } finally {
      setRevokingSessions(false);
    }
  };

  const filteredThemes = themes.filter((t) =>
    themeFilter === 'all' ? true : t.type === themeFilter
  );

  const isBuiltinDefault =
    adminSettings?.default_theme === activeThemeId &&
    adminSettings?.default_layout === currentLayout;

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width="min(92vw, 880px)"
      maxHeight="90vh"
      purpose="info"
    >
      <Layout
        header={
          <DialogHeader
            startContent={
              <NavIcon icon={<Sliders className={stylex.props(styles.iconSm).className} />} />
            }
            title="Settings & Administration"
            subtitle="Configure layout, visual themes, and security settings"
            hasDivider
            onOpenChange={(open) => {
              if (!open) onClose();
            }}
          />
        }
        content={
          <Layout
            header={
              <LayoutHeader paddingBlockEnd={0} hasDivider>
                <TabList
                  value={activeTab}
                  onChange={(val) => setActiveTab(val as TabType)}
                  role="tablist"
                  edge="bleed"
                >
                  <Tab
                    value="appearance"
                    label="Appearance"
                    panelId="settings-panel-appearance"
                    icon={<Palette className={stylex.props(styles.iconSm).className} />}
                  />
                  <Tab
                    value="preferences"
                    label="Preferences"
                    panelId="settings-panel-preferences"
                    icon={<SlidersHorizontal className={stylex.props(styles.iconSm).className} />}
                  />
                  <Tab
                    value="shortcuts"
                    label="Shortcuts"
                    panelId="settings-panel-shortcuts"
                    icon={<Keyboard className={stylex.props(styles.iconSm).className} />}
                  />
                  {isAdmin && (
                    <Tab
                      value="oidc"
                      label="SSO & OIDC"
                      panelId="settings-panel-oidc"
                      icon={<Shield className={stylex.props(styles.iconSm).className} />}
                    />
                  )}
                  {isAdmin && (
                    <Tab
                      value="security"
                      label="Security"
                      panelId="settings-panel-security"
                      icon={<Key className={stylex.props(styles.iconSm).className} />}
                    />
                  )}
                  <Tab
                    value="about"
                    label="About"
                    panelId="settings-panel-about"
                    icon={<FileCode className={stylex.props(styles.iconSm).className} />}
                  />
                </TabList>
              </LayoutHeader>
            }
            content={<LayoutContent padding={6}>
          {activeTab === 'appearance' && (
            <VStack gap={6} id="settings-panel-appearance">
              <VStack gap={3}>
                <Heading level={4}>Default File Explorer Layout</Heading>
                <Grid columns={{ minWidth: 180 }} gap={3}>
                  {LAYOUT_OPTIONS.map((opt) => (
                    <SelectableCard
                      key={opt.value}
                      label={opt.label}
                      isSelected={currentLayout === opt.value}
                      onChange={() => onChangeLayout(opt.value)}
                      padding={4}
                    >
                      <HStack gap={3} align="center">
                        <NavIcon icon={opt.icon} />
                        <VStack gap={0.5}>
                          <Text type="label">{opt.label}</Text>
                          <Text type="supporting">{opt.description}</Text>
                        </VStack>
                      </HStack>
                    </SelectableCard>
                  ))}
                </Grid>
              </VStack>

              <VStack gap={3}>
                <HStack justify="between" align="center" gap={3} wrap="wrap">
                  <Heading level={4}>Active Theme</Heading>
                  <SegmentedControl
                    size="sm"
                    label="Filter themes by mode"
                    value={themeFilter}
                    onChange={(val) => setThemeFilter(val as ThemeFilter)}
                  >
                    <SegmentedControlItem value="all" label={`All (${themes.length})`} />
                    <SegmentedControlItem
                      value="dark"
                      label={`Dark (${themes.filter((t) => t.type === 'dark').length})`}
                    />
                    <SegmentedControlItem
                      value="light"
                      label={`Light (${themes.filter((t) => t.type === 'light').length})`}
                    />
                  </SegmentedControl>
                </HStack>
                <Grid columns={{ minWidth: 200 }} gap={3}>
                  {filteredThemes.map((theme) => {
                    const isSelected = activeThemeId === theme.id;
                    const isCustom = theme.id.startsWith('vscode-');

                    return (
                      <SelectableCard
                        key={theme.id}
                        label={theme.name}
                        isSelected={isSelected}
                        onChange={() => handleSelectTheme(theme.id)}
                        padding={3}
                      >
                        <VStack gap={2}>
                          <HStack justify="between" align="center" gap={2}>
                            <Text type="label" maxLines={1}>
                              {theme.name}
                            </Text>
                            <Badge label={theme.type.toUpperCase()} variant="neutral" />
                          </HStack>

                          <HStack justify="between" align="center">
                            <Theme theme={getAstryxTheme(theme)} mode={theme.type}>
                              <HStack gap={1.5} align="center">
                                <Card
                                  xstyle={styles.swatchBg}
                                  padding={0}
                                  aria-label="Background color"
                                >
                                  {null}
                                </Card>
                                <Card
                                  xstyle={styles.swatchSurface}
                                  padding={0}
                                  aria-label="Surface color"
                                >
                                  {null}
                                </Card>
                                <Card
                                  xstyle={styles.swatchAccent}
                                  padding={0}
                                  aria-label="Accent color"
                                >
                                  {null}
                                </Card>
                                <Card
                                  xstyle={styles.swatchText}
                                  padding={0}
                                  aria-label="Text color"
                                >
                                  {null}
                                </Card>
                              </HStack>
                            </Theme>

                            {isCustom && (
                              <IconButton
                                size="sm"
                                variant="ghost"
                                label={`Delete ${theme.name}`}
                                tooltip="Delete imported theme"
                                icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
                                onClick={() => handleDeleteCustomTheme(theme.id)}
                              />
                            )}
                          </HStack>
                        </VStack>
                      </SelectableCard>
                    );
                  })}
                </Grid>
              </VStack>

              {isAdmin && (
                <Card padding={4}>
                  <HStack justify="between" align="center" gap={3} wrap="wrap">
                    <HStack gap={3} align="center">
                      <NavIcon icon={<Globe className={stylex.props(styles.iconSm).className} />} />
                      <VStack gap={0.5}>
                        <Text type="label">Server Default Preferences</Text>
                        <Text type="supporting">
                          Apply the current theme ({activeThemeId}) and layout ({currentLayout}) as the default for new sessions.
                        </Text>
                      </VStack>
                    </HStack>
                    <Button
                      size="sm"
                      variant="secondary"
                      label={isBuiltinDefault ? 'Saved as Default' : 'Set as Server Default'}
                      isDisabled={isBuiltinDefault}
                      isLoading={savingDefaults}
                      onClick={handleSaveInstanceDefaults}
                    />
                  </HStack>
                </Card>
              )}

              <Card padding={4}>
                <VStack gap={3}>
                  <HStack justify="between" align="center" gap={2}>
                    <Button
                      size="sm"
                      variant="ghost"
                      label="Import VSCode JSON Theme"
                      icon={
                        importExpanded ? (
                          <ChevronDown className={stylex.props(styles.iconXs).className} />
                        ) : (
                          <ChevronRight className={stylex.props(styles.iconXs).className} />
                        )
                      }
                      onClick={() => setImportExpanded((prev) => !prev)}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      label="Upload JSON File"
                      icon={<Upload className={stylex.props(styles.iconXs).className} />}
                      onClick={() => fileInputRef.current?.click()}
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json"
                      className={stylex.props(styles.hiddenInput).className}
                      onChange={handleFileUpload}
                    />
                  </HStack>

                  {importError && <Banner status="error" title={importError} />}
                  {importSuccess && <Banner status="success" title={importSuccess} />}

                  {importExpanded && (
                    <VStack gap={3}>
                      <Text type="supporting">
                        Paste any VSCode color theme JSON below to generate matching ArkFS UI
                        colors and Monaco editor syntax tokens.
                      </Text>

                      <TextArea
                        label="VSCode Theme JSON"
                        isLabelHidden
                        value={importJson}
                        onChange={setImportJson}
                        rows={4}
                        placeholder={`{\n  "name": "My VSCode Theme",\n  "type": "dark",\n  "colors": {\n    "editor.background": "#1e1e1e",\n    "editor.foreground": "#d4d4d4"\n  }\n}`}
                      />

                      <HStack justify="end">
                        <Button
                          size="sm"
                          variant="primary"
                          label="Parse & Apply Theme"
                          isDisabled={!importJson.trim()}
                          onClick={() => handleImportJson(importJson)}
                        />
                      </HStack>
                    </VStack>
                  )}
                </VStack>
              </Card>
            </VStack>
          )}

          {activeTab === 'preferences' && (
            <VStack gap={6} id="settings-panel-preferences">
              <VStack gap={3}>
                <Heading level={4}>File Explorer</Heading>
                <Card padding={4}>
                  <VStack gap={4}>
                    <HStack justify="between" align="center" gap={3} wrap="wrap">
                      <VStack gap={0.5}>
                        <Text type="label">Default Sort Column</Text>
                        <Text type="supporting">
                          Initial sort order when opening a folder
                        </Text>
                      </VStack>
                      <HStack gap={2} align="center">
                        <SegmentedControl
                          size="sm"
                          label="Default sort column"
                          value={prefs.defaultSortBy}
                          onChange={(val) => handlePrefChange('defaultSortBy', val as SortColumn)}
                        >
                          <SegmentedControlItem value="name" label="Name" />
                          <SegmentedControlItem value="size" label="Size" />
                          <SegmentedControlItem value="modified" label="Modified" />
                        </SegmentedControl>
                        <SegmentedControl
                          size="sm"
                          label="Default sort direction"
                          value={prefs.defaultSortDir}
                          onChange={(val) => handlePrefChange('defaultSortDir', val as SortDirection)}
                        >
                          <SegmentedControlItem value="asc" label="Asc" />
                          <SegmentedControlItem value="desc" label="Desc" />
                        </SegmentedControl>
                      </HStack>
                    </HStack>

                    <Divider />

                    <HStack justify="between" align="center" gap={3} wrap="wrap">
                      <VStack gap={0.5}>
                        <Text type="label">Date Display Format</Text>
                        <Text type="supporting">
                          Show relative time (&ldquo;2h ago&rdquo;) or full timestamps
                        </Text>
                      </VStack>
                      <SegmentedControl
                        size="sm"
                        label="Date format"
                        value={prefs.dateFormat}
                        onChange={(val) => handlePrefChange('dateFormat', val as DateFormatMode)}
                      >
                        <SegmentedControlItem value="relative" label="Relative" />
                        <SegmentedControlItem value="absolute" label="Absolute" />
                      </SegmentedControl>
                    </HStack>

                    <Divider />

                    <Switch
                      label="Show hidden dotfiles"
                      description="Display files and folders starting with a dot (e.g. .env, .gitignore)"
                      labelPosition="start"
                      labelSpacing="spread"
                      width="100%"
                      value={prefs.showHiddenFiles}
                      onChange={(checked) => handlePrefChange('showHiddenFiles', checked)}
                    />

                    <Divider />

                    <Switch
                      label="Confirm before moving items to Trash"
                      description="Prompt for confirmation before soft-deleting files or folders"
                      labelPosition="start"
                      labelSpacing="spread"
                      width="100%"
                      value={prefs.confirmBeforeTrash}
                      onChange={(checked) => handlePrefChange('confirmBeforeTrash', checked)}
                    />
                  </VStack>
                </Card>
              </VStack>

              <VStack gap={3}>
                <Heading level={4}>Code Editor</Heading>
                <Card padding={4}>
                  <VStack gap={4}>
                    <HStack justify="between" align="center" gap={3} wrap="wrap">
                      <VStack gap={0.5}>
                        <Text type="label">Editor Font Size</Text>
                        <Text type="supporting">Font size in pixels for Monaco editor</Text>
                      </VStack>
                      <SegmentedControl
                        size="sm"
                        label="Editor font size"
                        value={String(prefs.editorFontSize)}
                        onChange={(val) => handlePrefChange('editorFontSize', Number(val))}
                      >
                        <SegmentedControlItem value="12" label="12px" />
                        <SegmentedControlItem value="13" label="13px" />
                        <SegmentedControlItem value="14" label="14px" />
                        <SegmentedControlItem value="16" label="16px" />
                      </SegmentedControl>
                    </HStack>

                    <Divider />

                    <HStack justify="between" align="center" gap={3} wrap="wrap">
                      <VStack gap={0.5}>
                        <Text type="label">Tab Size</Text>
                        <Text type="supporting">Spaces inserted per indentation level</Text>
                      </VStack>
                      <SegmentedControl
                        size="sm"
                        label="Editor tab size"
                        value={String(prefs.editorTabSize)}
                        onChange={(val) => handlePrefChange('editorTabSize', Number(val) as 2 | 4)}
                      >
                        <SegmentedControlItem value="2" label="2 spaces" />
                        <SegmentedControlItem value="4" label="4 spaces" />
                      </SegmentedControl>
                    </HStack>

                    <Divider />

                    <Switch
                      label="Word Wrap"
                      description="Wrap long lines to fit the editor viewport"
                      labelPosition="start"
                      labelSpacing="spread"
                      width="100%"
                      value={prefs.editorWordWrap}
                      onChange={(checked) => handlePrefChange('editorWordWrap', checked)}
                    />

                    <Divider />

                    <Switch
                      label="Show Minimap"
                      description="Display a code overview minimap on the right side of the editor"
                      labelPosition="start"
                      labelSpacing="spread"
                      width="100%"
                      value={prefs.editorMinimap}
                      onChange={(checked) => handlePrefChange('editorMinimap', checked)}
                    />
                  </VStack>
                </Card>
              </VStack>

              <VStack gap={3}>
                <Heading level={4}>Backup &amp; Restore</Heading>
                <Card padding={4}>
                  <HStack justify="between" align="center" gap={3} wrap="wrap">
                    <VStack gap={0.5}>
                      <Text type="label">Export or Import Preferences</Text>
                      <Text type="supporting">
                        Back up your layout, theme, custom VSCode themes, and editor settings.
                      </Text>
                    </VStack>
                    <HStack gap={2} align="center">
                      <Button
                        size="sm"
                        variant="secondary"
                        label="Export JSON"
                        icon={<Download className={stylex.props(styles.iconXs).className} />}
                        onClick={handleExportConfig}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        label="Import JSON"
                        icon={<Upload className={stylex.props(styles.iconXs).className} />}
                        onClick={() => configImportRef.current?.click()}
                      />
                      <input
                        ref={configImportRef}
                        type="file"
                        accept=".json"
                        className={stylex.props(styles.hiddenInput).className}
                        onChange={handleImportConfig}
                      />
                    </HStack>
                  </HStack>
                </Card>
              </VStack>
            </VStack>
          )}

          {activeTab === 'shortcuts' && (
            <VStack gap={5} id="settings-panel-shortcuts">
              <VStack gap={1}>
                <Heading level={4}>Keyboard Shortcuts</Heading>
                <Text type="supporting">
                  Navigate, organize, and edit files quickly using your keyboard.
                </Text>
              </VStack>

              <VStack gap={2}>
                <Text type="label" color="secondary">
                  Search &amp; Navigation
                </Text>
                <Card padding={0}>
                  <List aria-label="Search and navigation shortcuts">
                    <ListItem
                      label="Open Command Palette & Search"
                      description="Find files by name or search file contents"
                      endContent={<Kbd keys="mod+k" />}
                    />
                    <Divider />
                    <ListItem
                      label="Clear Selection"
                      description="Deselect all selected files and folders"
                      endContent={<Kbd keys="Escape" />}
                    />
                  </List>
                </Card>
              </VStack>

              <VStack gap={2}>
                <Text type="label" color="secondary">
                  File Operations
                </Text>
                <Card padding={0}>
                  <List aria-label="File operation shortcuts">
                    <ListItem
                      label="Rename Selected Item"
                      description="Works when a single file or folder is selected"
                      endContent={<Kbd keys="F2" />}
                    />
                    <Divider />
                    <ListItem
                      label="Copy Selected Items"
                      endContent={<Kbd keys="mod+c" />}
                    />
                    <Divider />
                    <ListItem
                      label="Cut Selected Items"
                      endContent={<Kbd keys="mod+x" />}
                    />
                    <Divider />
                    <ListItem
                      label="Paste into Current Folder"
                      endContent={<Kbd keys="mod+v" />}
                    />
                  </List>
                </Card>
              </VStack>

              <VStack gap={2}>
                <Text type="label" color="secondary">
                  Editor &amp; Media Viewer
                </Text>
                <Card padding={0}>
                  <List aria-label="Editor and media viewer shortcuts">
                    <ListItem
                      label="Save File in Editor"
                      endContent={<Kbd keys="mod+s" />}
                    />
                    <Divider />
                    <ListItem
                      label="Previous / Next Media"
                      description="Step through images, audio, and video in the viewer"
                      endContent={
                        <HStack gap={1.5} align="center">
                          <Kbd keys="ArrowLeft" />
                          <Kbd keys="ArrowRight" />
                        </HStack>
                      }
                    />
                  </List>
                </Card>
              </VStack>
            </VStack>
          )}

          {activeTab === 'oidc' && isAdmin && (
            <form onSubmit={handleSaveOidc} id="settings-panel-oidc">
              <VStack gap={4}>
                <HStack justify="between" align="center" gap={2}>
                  <HStack gap={2} align="center">
                    <StatusDot
                      variant={adminSettings?.oidc_configured ? 'success' : 'neutral'}
                      label={adminSettings?.oidc_configured ? 'OIDC configured' : 'OIDC not configured'}
                    />
                    <Text type="label">
                      {adminSettings?.oidc_configured
                        ? 'OIDC SSO is active'
                        : 'OIDC SSO is not configured'}
                    </Text>
                  </HStack>
                </HStack>

                <Banner
                  status="info"
                  title="Single Sign-On (OIDC)"
                  description="Configure OpenID Connect credentials for Okta, Keycloak, Authentik, Google, or Azure AD. Discovery is performed automatically against the Issuer URL."
                />

                <TextInput
                  type="url"
                  label="OIDC Issuer URL"
                  description="Must serve /.well-known/openid-configuration"
                  placeholder="https://auth.example.com/realms/master"
                  value={issuerUrl}
                  onChange={setIssuerUrl}
                  isRequired
                />

                <TextInput
                  type="text"
                  label="Client ID"
                  placeholder="arkfs-client"
                  value={clientId}
                  onChange={setClientId}
                  isRequired
                />

                <InputGroup label="Client Secret">
                  <TextInput
                    type={showSecret ? 'text' : 'password'}
                    label="Client Secret"
                    isLabelHidden
                    placeholder={
                      adminSettings?.oidc_configured
                        ? 'Leave blank to keep existing secret'
                        : 'Enter OIDC client secret'
                    }
                    value={clientSecret}
                    onChange={setClientSecret}
                  />
                  <IconButton
                    size="sm"
                    variant="secondary"
                    label={showSecret ? 'Hide secret' : 'Show secret'}
                    icon={
                      showSecret ? (
                        <EyeOff className={stylex.props(styles.iconXs).className} />
                      ) : (
                        <Eye className={stylex.props(styles.iconXs).className} />
                      )
                    }
                    onClick={() => setShowSecret((prev) => !prev)}
                  />
                </InputGroup>

                <InputGroup label="Redirect Callback URL">
                  <TextInput
                    type="url"
                    label="Redirect Callback URL"
                    isLabelHidden
                    placeholder={`${window.location.origin}/api/auth/oidc/callback`}
                    value={redirectUrl}
                    onChange={setRedirectUrl}
                  />
                  <IconButton
                    size="sm"
                    variant="secondary"
                    label="Copy redirect URL"
                    tooltip={copiedRedirect ? 'Copied!' : 'Copy callback URL'}
                    icon={
                      copiedRedirect ? (
                        <Check className={stylex.props(styles.iconXs).className} />
                      ) : (
                        <Copy className={stylex.props(styles.iconXs).className} />
                      )
                    }
                    onClick={handleCopyRedirectUrl}
                  />
                </InputGroup>

                {oidcError && <Banner status="error" title={oidcError} />}
                {oidcSuccess && <Banner status="success" title={oidcSuccess} />}

                <HStack justify="end">
                  <Button
                    type="submit"
                    variant="primary"
                    label="Save & Test OIDC Discovery"
                    isLoading={savingOidc || loadingAdmin}
                  />
                </HStack>
              </VStack>
            </form>
          )}

          {activeTab === 'security' && isAdmin && (
            <form onSubmit={handleSavePassword} id="settings-panel-security">
              <VStack gap={4}>
                <HStack justify="between" align="center" gap={2}>
                  <HStack gap={2} align="center">
                    <StatusDot
                      variant={adminSettings?.password_configured ? 'success' : 'warning'}
                      label={
                        adminSettings?.password_configured
                          ? 'Password protection enabled'
                          : 'Password protection disabled'
                      }
                    />
                    <Text type="label">
                      {adminSettings?.password_configured
                        ? 'Local password protection is enabled'
                        : 'Local password protection is disabled'}
                    </Text>
                  </HStack>
                </HStack>

                <Banner
                  status="info"
                  title="Local Password Protection"
                  description="Set or rotate the administrator password. Leave empty or click Disable Password Auth when relying solely on OIDC or private network access."
                />

                <InputGroup label="New Admin Password">
                  <TextInput
                    type={showNewPassword ? 'text' : 'password'}
                    label="New Admin Password"
                    isLabelHidden
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={setNewPassword}
                  />
                  <IconButton
                    size="sm"
                    variant="secondary"
                    label={showNewPassword ? 'Hide password' : 'Show password'}
                    icon={
                      showNewPassword ? (
                        <EyeOff className={stylex.props(styles.iconXs).className} />
                      ) : (
                        <Eye className={stylex.props(styles.iconXs).className} />
                      )
                    }
                    onClick={() => setShowNewPassword((prev) => !prev)}
                  />
                </InputGroup>

                <InputGroup label="Confirm Password">
                  <TextInput
                    type={showConfirmPassword ? 'text' : 'password'}
                    label="Confirm Password"
                    isLabelHidden
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                  />
                  <IconButton
                    size="sm"
                    variant="secondary"
                    label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    icon={
                      showConfirmPassword ? (
                        <EyeOff className={stylex.props(styles.iconXs).className} />
                      ) : (
                        <Eye className={stylex.props(styles.iconXs).className} />
                      )
                    }
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                  />
                </InputGroup>

                {passwordError && <Banner status="error" title={passwordError} />}
                {passwordSuccess && <Banner status="success" title={passwordSuccess} />}

                <HStack justify="between" align="center" gap={2} wrap="wrap">
                  {adminSettings?.password_configured ? (
                    <Button
                      type="button"
                      variant="secondary"
                      label="Disable Password Auth"
                      isLoading={savingPassword}
                      onClick={async () => {
                        setPasswordError(null);
                        setPasswordSuccess(null);
                        setSavingPassword(true);
                        try {
                          const res = await fetch('/api/admin/password', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ new_password: '' }),
                          });
                          if (!res.ok) throw new Error(await res.text());
                          setNewPassword('');
                          setConfirmPassword('');
                          setPasswordSuccess('Password authentication disabled.');
                          loadAdminSettings();
                        } catch (err) {
                          setPasswordError(
                            err instanceof Error ? err.message : 'Failed to disable password'
                          );
                        } finally {
                          setSavingPassword(false);
                        }
                      }}
                    />
                  ) : (
                    <Text type="supporting">Set a password above to enable local login.</Text>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    label="Save Password Changes"
                    isDisabled={!newPassword.trim()}
                    isLoading={savingPassword}
                  />
                </HStack>

                <Divider />

                <VStack gap={4}>
                  <VStack gap={1}>
                    <Heading level={4}>Admin Storage &amp; System Policies</Heading>
                    <Text type="supporting">
                      Control instance write locks, retention automation, and upload boundaries.
                    </Text>
                  </VStack>

                  <Card padding={4}>
                    <VStack gap={4}>
                      <Switch
                        label="Read-only mode"
                        description="Reject write and delete mutations across explorer, uploads, and APIs"
                        labelPosition="start"
                        labelSpacing="spread"
                        width="100%"
                        value={readOnly}
                        onChange={setReadOnly}
                      />

                      <Divider />

                      <HStack justify="between" align="center" gap={3} wrap="wrap">
                        <VStack gap={0.5}>
                          <Text type="label">Trash Auto-Purge (Days)</Text>
                          <Text type="supporting">
                            Automatically purge deleted items older than N days (leave blank to keep indefinitely)
                          </Text>
                        </VStack>
                        <TextInput
                          type="text"
                          label="Trash auto-purge days"
                          isLabelHidden
                          placeholder="e.g. 30"
                          value={trashRetentionDays}
                          onChange={setTrashRetentionDays}
                        />
                      </HStack>

                      <Divider />

                      <HStack justify="between" align="center" gap={3} wrap="wrap">
                        <VStack gap={0.5}>
                          <Text type="label">Max Upload File Size (MB)</Text>
                          <Text type="supporting">
                            Reject uploads exceeding this threshold (leave blank for unlimited)
                          </Text>
                        </VStack>
                        <TextInput
                          type="text"
                          label="Max upload file size in MB"
                          isLabelHidden
                          placeholder="e.g. 500"
                          value={maxUploadMb}
                          onChange={setMaxUploadMb}
                        />
                      </HStack>

                      <Divider />

                      <HStack justify="between" align="center" gap={3} wrap="wrap">
                        <VStack gap={0.5}>
                          <Text type="label">Session Duration (Days)</Text>
                          <Text type="supporting">
                            Session cookie lifetime before requiring re-authentication
                          </Text>
                        </VStack>
                        <TextInput
                          type="text"
                          label="Session TTL days"
                          isLabelHidden
                          placeholder="7"
                          value={sessionTtlDays}
                          onChange={setSessionTtlDays}
                        />
                      </HStack>

                      <HStack justify="end" align="center" gap={2}>
                        <Button
                          type="button"
                          variant="secondary"
                          label="Save Server Policies"
                          isLoading={savingPolicies}
                          onClick={handleSavePolicies}
                        />
                      </HStack>
                    </VStack>
                  </Card>

                  <Card padding={4}>
                    <HStack justify="between" align="center" gap={3} wrap="wrap">
                      <VStack gap={0.5}>
                        <Text type="label">Revoke Other Active Sessions</Text>
                        <Text type="supporting">
                          Invalidate all existing session cookies across other browsers and devices immediately.
                        </Text>
                      </VStack>
                      <Button
                        type="button"
                        variant="destructive"
                        label="Sign Out All Other Sessions"
                        icon={<LogOut className={stylex.props(styles.iconXs).className} />}
                        isLoading={revokingSessions}
                        onClick={handleRevokeSessions}
                      />
                    </HStack>
                  </Card>
                </VStack>
              </VStack>
            </form>
          )}

          {activeTab === 'about' && (
            <VStack gap={5} id="settings-panel-about">
              <VStack gap={1}>
                <Heading level={3}>Version & updates</Heading>
                <Text type="supporting">
                  Check the running version and update online from GitHub releases
                </Text>
              </VStack>

              <Card padding={5}>
                <VStack gap={4}>
                  <Grid columns={{ minWidth: 200 }} gap={4}>
                    <VStack gap={1}>
                      <Text type="supporting">Current version</Text>
                      <Text size="2xl" weight="bold">
                        {CURRENT_VERSION}
                      </Text>
                    </VStack>

                    <VStack gap={1}>
                      <Text type="supporting">Latest version</Text>
                      <Text size="2xl" weight="bold">
                        {latestVersion || '—'}
                      </Text>
                      {releaseDate && <Text type="supporting">{releaseDate}</Text>}
                    </VStack>
                  </Grid>

                  {checkingUpdate ? (
                    <Text type="supporting">Checking for updates...</Text>
                  ) : updateStatus ? (
                    <Text
                      color={updateStatus.type === 'available' ? 'accent' : 'secondary'}
                      weight={updateStatus.type === 'available' ? 'medium' : 'normal'}
                    >
                      {updateStatus.message}
                    </Text>
                  ) : null}

                  <HStack gap={3} align="center">
                    <Button
                      label="Check for updates"
                      variant="secondary"
                      icon={<RefreshCw className={stylex.props(styles.iconSm).className} />}
                      isLoading={checkingUpdate}
                      onClick={checkForUpdates}
                    />
                    <Link
                      href={releaseUrl}
                      target="_blank"
                      rel="noreferrer"
                      isExternalLink
                    >
                      View on GitHub
                    </Link>
                  </HStack>

                  <VStack gap={2}>
                    <Text type="supporting">
                      Container deployments update with the image. Run this in the directory with docker-compose.yml:
                    </Text>
                    <CodeBlock
                      code="docker compose pull && docker compose up -d"
                      language="bash"
                      hasLanguageLabel={false}
                      width="100%"
                    />
                  </VStack>
                </VStack>
              </Card>

              <Card padding={4}>
                <VStack gap={3}>
                  <Heading level={4}>About ArkFS</Heading>
                  <Text type="supporting">
                    Lightweight, single-binary personal file browser and editor with zero external
                    runtime dependencies.
                  </Text>
                  <MetadataList columns={3}>
                    <MetadataListItem label="Backend">
                      <Text type="code">Rust (Axum + Tokio)</Text>
                    </MetadataListItem>
                    <MetadataListItem label="Frontend">
                      <Text type="code">React 19 + Astryx + Monaco</Text>
                    </MetadataListItem>
                    <MetadataListItem label="License">
                      <Text type="code">MIT</Text>
                    </MetadataListItem>
                  </MetadataList>
                </VStack>
              </Card>
            </VStack>
          )}
        </LayoutContent>
          }
        />
        }
      />
    </Dialog>
  );
}
