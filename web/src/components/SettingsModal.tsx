import { useState, useEffect, useRef } from 'react';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import * as stylex from '@stylexjs/stylex';
import {
  Dialog,
  Layout,
  LayoutPanel,
  LayoutContent,
  Card,
  SelectableCard,
  SegmentedControl,
  SegmentedControlItem,
  Selector,
  Switch,
  Slider,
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
  NavIcon,
  CodeBlock,
  SideNavItem,
  SideNavSection,
  useToast,
} from '@astryxdesign/core';
import { ModalHeader } from './ModalHeader';
import { UI_FONT_OPTIONS, EDITOR_FONT_OPTIONS } from '../utils/fonts';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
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
  Monitor,
  Sun,
  Moon,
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
  THEME_FAMILIES,
  getAllThemes,
  applyTheme,
  parseVSCodeThemeJson,
  saveCustomThemes,
  getCustomThemes,
  getColorScheme,
  setColorScheme,
  type ColorSchemeMode,
} from '../utils/theme';
import {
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

const styles = stylex.create({
  dialog: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: colorVars['--color-border-emphasized'],
  },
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
  sidebar: {
    width: 240,
    borderInlineEndWidth: 1,
    borderInlineEndStyle: 'solid',
    borderInlineEndColor: colorVars['--color-border'],
    backgroundColor: 'transparent',
  },
  mobileTabs: {
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
    backgroundColor: 'transparent',
    overflowX: 'auto',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  mobileTabsInner: {
    width: 'max-content',
    minWidth: '100%',
  },
  previewDiscOuter: {
    width: 28,
    height: 28,
    borderRadius: radiusVars['--radius-full'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  previewDiscInner: {
    width: 12,
    height: 12,
    borderRadius: radiusVars['--radius-full'],
  },
  paletteInfo: {
    flex: 1,
    minWidth: 0,
  },
  previewMiniApp: {
    width: '100%',
    height: 48,
    borderRadius: radiusVars['--radius-element'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    overflow: 'hidden',
    position: 'relative',
    display: 'flex',
    flexDirection: 'row',
  },
  miniSidebar: {
    width: 28,
    height: '100%',
    borderInlineEndWidth: '1px',
    borderInlineEndStyle: 'solid',
    borderInlineEndColor: colorVars['--color-border'],
    backgroundColor: colorVars['--color-background-surface'],
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
    padding: 3,
  },
  miniContent: {
    flex: 1,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
    padding: 3,
  },
  miniLine: {
    height: 3,
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-border-emphasized'],
  },
  colorSchemeIcon: {
    width: 18,
    height: 18,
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

const CURRENT_VERSION = 'v0.4.0';
const GITHUB_REPO_URL = 'https://github.com/shadowoff09/arkfs';
const GITHUB_RELEASES_API = 'https://api.github.com/repos/shadowoff09/arkfs/releases/latest';

function parseSemver(v: string): number[] {
  return v
    .replace(/^v/, '')
    .split('.')
    .map((p) => {
      const n = parseInt(p, 10);
      return Number.isNaN(n) ? 0 : n;
    });
}

function isNewerVersion(latest: string, current: string): boolean {
  const l = parseSemver(latest);
  const c = parseSemver(current);
  for (let i = 0; i < Math.max(l.length, c.length); i++) {
    const lv = l[i] ?? 0;
    const cv = c[i] ?? 0;
    if (lv > cv) return true;
    if (lv < cv) return false;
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
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [activeTab, setActiveTab] = useState<TabType>('appearance');
  const [themes, setThemes] = useState<CustomThemeDefinition[]>([]);
  const [colorScheme, setLocalColorScheme] = useState<ColorSchemeMode>(() => getColorScheme());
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
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const [readOnly, setReadOnly] = useState(false);
  const [trashRetentionDays, setTrashRetentionDays] = useState('');
  const [maxUploadMb, setMaxUploadMb] = useState('');
  const [sessionTtlDays, setSessionTtlDays] = useState('7');
  const [savingPolicies, setSavingPolicies] = useState(false);
  const [revokingSessions, setRevokingSessions] = useState(false);

  const [prefs, setPrefs] = useState<UserPreferences>(() => loadUserPreferences());
  const configImportRef = useRef<HTMLInputElement>(null);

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

  const handleColorSchemeChange = (mode: ColorSchemeMode) => {
    setColorScheme(mode);
    setLocalColorScheme(mode);
    const current = themes.find((t) => t.id === activeThemeId);
    if (!current) return;
    const currentFamily = current.family;

    const targetType =
      mode === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : mode;

    if (current.type !== targetType) {
      const matchInFamily = themes.find(
        (t) => t.family === currentFamily && t.type === targetType
      );
      if (matchInFamily) {
        applyTheme(matchInFamily.id);
        onThemeChanged(matchInFamily.id);
      } else {
        const fallbackMatch = themes.find((t) => t.type === targetType);
        if (fallbackMatch) {
          applyTheme(fallbackMatch.id);
          onThemeChanged(fallbackMatch.id);
        }
      }
    }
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
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeleteCustomTheme = (themeId: string) => {
    const existing = getCustomThemes().filter((t) => t.id !== themeId);
    saveCustomThemes(existing);
    setThemes(getAllThemes());
    if (activeThemeId === themeId) {
      handleSelectTheme('arkfs-dark');
    }
  };

  const handleCopyRedirectUrl = () => {
    navigator.clipboard.writeText(redirectUrl);
    setCopiedRedirect(true);
    setTimeout(() => setCopiedRedirect(false), 2000);
  };

  const handleSaveOidc = async (e: React.FormEvent) => {
    e.preventDefault();
    setOidcError(null);
    setOidcSuccess(null);
    setSavingOidc(true);
    try {
      const res = await fetch('/api/admin/oidc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issuer_url: issuerUrl.trim(),
          client_id: clientId.trim(),
          client_secret: clientSecret ? clientSecret : null,
          redirect_url: redirectUrl.trim(),
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to update OIDC configuration');
      }
      setOidcSuccess('OIDC configuration saved and provider discovery verified.');
      setClientSecret('');
      loadAdminSettings();
    } catch (err) {
      setOidcError(err instanceof Error ? err.message : 'Failed to save OIDC configuration');
    } finally {
      setSavingOidc(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          new_password: newPassword,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to update password');
      }
      setPasswordSuccess('Password successfully updated.');
      setNewPassword('');
      setConfirmPassword('');
      loadAdminSettings();
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to save password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveInstanceDefaults = async () => {
    setSavingDefaults(true);
    try {
      const res = await fetch('/api/admin/instance-defaults', {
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
      toast({
        body: `Applied "${activeThemeId}" theme and "${currentLayout}" layout as server defaults.`,
      });
      loadAdminSettings();
    } catch (err) {
      toast({
        body: err instanceof Error ? err.message : 'Failed to save server defaults',
        type: 'error',
      });
    } finally {
      setSavingDefaults(false);
    }
  };

  const handleSavePolicies = async () => {
    setSavingPolicies(true);
    try {
      const parsedRetention = trashRetentionDays.trim() ? parseInt(trashRetentionDays, 10) : null;
      const parsedMaxUpload = maxUploadMb.trim() ? parseInt(maxUploadMb, 10) : null;
      const parsedSessionTtl = parseInt(sessionTtlDays, 10) || 7;

      const res = await fetch('/api/admin/instance-policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          read_only: readOnly,
          trash_retention_days: parsedRetention,
          max_upload_mb: parsedMaxUpload,
          session_ttl_days: parsedSessionTtl,
        }),
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      toast({
        body: 'Storage and security policies have been updated.',
      });
      loadAdminSettings();
    } catch (err) {
      toast({
        body: err instanceof Error ? err.message : 'Failed to update instance policies',
        type: 'error',
      });
    } finally {
      setSavingPolicies(false);
    }
  };

  const handleRevokeSessions = async () => {
    if (!confirm('This will invalidate all existing session cookies across all devices. Proceed?')) {
      return;
    }
    setRevokingSessions(true);
    try {
      const res = await fetch('/api/admin/revoke-sessions', { method: 'POST' });
      if (!res.ok) throw new Error(await res.text());
      toast({
        body: 'All active sessions have been invalidated.',
      });
    } catch (err) {
      toast({
        body: err instanceof Error ? err.message : 'Failed to revoke sessions',
        type: 'error',
      });
    } finally {
      setRevokingSessions(false);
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
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        if (parsed.preferences) {
          saveUserPreferences(parsed.preferences);
          setPrefs(loadUserPreferences());
        }
        if (Array.isArray(parsed.customThemes)) {
          saveCustomThemes(parsed.customThemes);
          setThemes(getAllThemes());
        }
        if (
          parsed.layout === 'table' ||
          parsed.layout === 'grid' ||
          parsed.layout === 'compact'
        ) {
          onChangeLayout(parsed.layout);
        }
        if (typeof parsed.activeThemeId === 'string') {
          handleSelectTheme(parsed.activeThemeId);
        }
        toast({
          body: 'Your ArkFS configuration has been imported.',
        });
      } catch {
        toast({
          body: 'Invalid configuration file format.',
          type: 'error',
        });
      }
    };
    reader.readAsText(file);
    if (configImportRef.current) {
      configImportRef.current.value = '';
    }
  };

  const isBuiltinDefault =
    adminSettings?.default_theme === activeThemeId &&
    adminSettings?.default_layout === currentLayout;

  return (
    <Dialog
      isOpen={isOpen}
      aria-label="Settings & Preferences"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      width="min(96vw, 1160px)"
      maxHeight="88vh"
      purpose="info"
      xstyle={styles.dialog}
    >
      <Layout
        header={
          <VStack gap={0}>
            <ModalHeader
              icon={<Sliders className={stylex.props(styles.iconSm).className} />}
              title="Settings & Preferences"
              subtitle="Configure appearance, file explorer, security, and system policies"
              onClose={onClose}
            />
            {isMobile && (
              <VStack xstyle={styles.mobileTabs}>
                <HStack gap={1} padding={2} xstyle={styles.mobileTabsInner}>
                  <Button
                    size="sm"
                    variant={activeTab === 'appearance' ? 'primary' : 'ghost'}
                    label="Appearance"
                    onClick={() => setActiveTab('appearance')}
                  />
                  <Button
                    size="sm"
                    variant={activeTab === 'preferences' ? 'primary' : 'ghost'}
                    label="Preferences"
                    onClick={() => setActiveTab('preferences')}
                  />
                  <Button
                    size="sm"
                    variant={activeTab === 'shortcuts' ? 'primary' : 'ghost'}
                    label="Shortcuts"
                    onClick={() => setActiveTab('shortcuts')}
                  />
                  {isAdmin && (
                    <>
                      <Button
                        size="sm"
                        variant={activeTab === 'oidc' ? 'primary' : 'ghost'}
                        label="SSO & OIDC"
                        onClick={() => setActiveTab('oidc')}
                      />
                      <Button
                        size="sm"
                        variant={activeTab === 'security' ? 'primary' : 'ghost'}
                        label="Security"
                        onClick={() => setActiveTab('security')}
                      />
                    </>
                  )}
                  <Button
                    size="sm"
                    variant={activeTab === 'about' ? 'primary' : 'ghost'}
                    label="About"
                    onClick={() => setActiveTab('about')}
                  />
                </HStack>
              </VStack>
            )}
          </VStack>
        }
        start={
          !isMobile ? (
            <LayoutPanel
              xstyle={styles.sidebar}
              padding={2}
              isScrollable
            >
              <VStack gap={4}>
                <SideNavSection title="APPEARANCE">
                  <SideNavItem
                    label="Appearance"
                    icon={<Palette className={stylex.props(styles.iconSm).className} />}
                    isSelected={activeTab === 'appearance'}
                    onClick={() => setActiveTab('appearance')}
                  />
                </SideNavSection>

                <SideNavSection title="USER SETTINGS">
                  <SideNavItem
                    label="Preferences"
                    icon={<SlidersHorizontal className={stylex.props(styles.iconSm).className} />}
                    isSelected={activeTab === 'preferences'}
                    onClick={() => setActiveTab('preferences')}
                  />
                  <SideNavItem
                    label="Shortcuts"
                    icon={<Keyboard className={stylex.props(styles.iconSm).className} />}
                    isSelected={activeTab === 'shortcuts'}
                    onClick={() => setActiveTab('shortcuts')}
                  />
                </SideNavSection>

                {isAdmin && (
                  <SideNavSection title="ADMINISTRATION">
                    <SideNavItem
                      label="SSO & OIDC"
                      icon={<Shield className={stylex.props(styles.iconSm).className} />}
                      isSelected={activeTab === 'oidc'}
                      onClick={() => setActiveTab('oidc')}
                    />
                    <SideNavItem
                      label="Security"
                      icon={<Key className={stylex.props(styles.iconSm).className} />}
                      isSelected={activeTab === 'security'}
                      onClick={() => setActiveTab('security')}
                    />
                  </SideNavSection>
                )}

                <SideNavSection title="SYSTEM">
                  <SideNavItem
                    label="About & System"
                    icon={<FileCode className={stylex.props(styles.iconSm).className} />}
                    isSelected={activeTab === 'about'}
                    onClick={() => setActiveTab('about')}
                  />
                </SideNavSection>
              </VStack>
            </LayoutPanel>
          ) : undefined
        }
        content={
          <LayoutContent padding={6}>
            {activeTab === 'appearance' && (
              <VStack gap={6} id="settings-panel-appearance">
                <VStack gap={1}>
                  <Heading level={3}>Appearance</Heading>
                  <Text type="supporting">
                    Customize your color palette, color scheme mode, and layout styling.
                  </Text>
                </VStack>

                {/* Color Scheme */}
                <VStack gap={3}>
                  <Heading level={4}>Color Scheme</Heading>
                  <Grid columns={{ minWidth: 200 }} gap={3}>
                    <SelectableCard
                      label="System"
                      isSelected={colorScheme === 'system'}
                      onChange={() => handleColorSchemeChange('system')}
                      padding={3}
                    >
                      <VStack gap={3}>
                        <Card
                          xstyle={styles.previewMiniApp}
                          padding={0}
                          aria-label="System split preview"
                          style={{
                            background:
                              'linear-gradient(90deg, #fcfcfc 0%, #fcfcfc 50%, #0a0a0a 50%, #0a0a0a 100%)',
                          }}
                        >
                          <HStack justify="between" align="center" width="100%" height="100%" padding={2}>
                            <HStack gap={1} align="center">
                              <Sun className={stylex.props(styles.iconXs).className} style={{ color: '#18181b' }} />
                            </HStack>
                            <HStack gap={1} align="center">
                              <Moon className={stylex.props(styles.iconXs).className} style={{ color: '#f5f5f5' }} />
                            </HStack>
                          </HStack>
                        </Card>
                        <HStack gap={2} align="center">
                          <NavIcon icon={<Monitor className={stylex.props(styles.colorSchemeIcon).className} />} />
                          <VStack gap={0}>
                            <Text type="label">System</Text>
                            <Text type="supporting" size="sm">Auto-switch with OS</Text>
                          </VStack>
                        </HStack>
                      </VStack>
                    </SelectableCard>

                    <SelectableCard
                      label="Light"
                      isSelected={colorScheme === 'light'}
                      onChange={() => handleColorSchemeChange('light')}
                      padding={3}
                    >
                      <VStack gap={3}>
                        <Card
                          xstyle={styles.previewMiniApp}
                          padding={0}
                          aria-label="Light preview"
                          style={{ backgroundColor: '#fcfcfc' }}
                        >
                          <Card xstyle={styles.miniSidebar} style={{ backgroundColor: '#ffffff', borderColor: '#e4e4e7' }} padding={0}>
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#18181b', width: '70%' }} padding={0} />
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#e4e4e7', width: '85%' }} padding={0} />
                          </Card>
                          <Card xstyle={styles.miniContent} style={{ backgroundColor: '#fcfcfc' }} padding={0}>
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#18181b', width: '40%' }} padding={0} />
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#e4e4e7', width: '90%' }} padding={0} />
                          </Card>
                        </Card>
                        <HStack gap={2} align="center">
                          <NavIcon icon={<Sun className={stylex.props(styles.colorSchemeIcon).className} />} />
                          <VStack gap={0}>
                            <Text type="label">Light</Text>
                            <Text type="supporting" size="sm">Zinc neutral light</Text>
                          </VStack>
                        </HStack>
                      </VStack>
                    </SelectableCard>

                    <SelectableCard
                      label="Dark"
                      isSelected={colorScheme === 'dark'}
                      onChange={() => handleColorSchemeChange('dark')}
                      padding={3}
                    >
                      <VStack gap={3}>
                        <Card
                          xstyle={styles.previewMiniApp}
                          padding={0}
                          aria-label="Dark preview"
                          style={{ backgroundColor: '#0a0a0a' }}
                        >
                          <Card xstyle={styles.miniSidebar} style={{ backgroundColor: '#000000', borderColor: '#1f1f1f' }} padding={0}>
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#f5f5f5', width: '70%' }} padding={0} />
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#2a2a2a', width: '85%' }} padding={0} />
                          </Card>
                          <Card xstyle={styles.miniContent} style={{ backgroundColor: '#0a0a0a' }} padding={0}>
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#f5f5f5', width: '40%' }} padding={0} />
                            <Card xstyle={styles.miniLine} style={{ backgroundColor: '#2a2a2a', width: '90%' }} padding={0} />
                          </Card>
                        </Card>
                        <HStack gap={2} align="center">
                          <NavIcon icon={<Moon className={stylex.props(styles.colorSchemeIcon).className} />} />
                          <VStack gap={0}>
                            <Text type="label">Dark</Text>
                            <Text type="supporting" size="sm">Quiet studio canvas</Text>
                          </VStack>
                        </HStack>
                      </VStack>
                    </SelectableCard>
                  </Grid>
                </VStack>

                {/* Theme Families Gallery */}
                <VStack gap={3}>
                  <VStack gap={0.5}>
                    <Heading level={4}>Theme Palettes</Heading>
                    <Text type="supporting">Select an accent & style palette</Text>
                  </VStack>
                  <Grid columns={{ minWidth: 260 }} gap={3}>
                    {THEME_FAMILIES.map((fam) => {
                      const isSysDark =
                        typeof window !== 'undefined'
                          ? window.matchMedia('(prefers-color-scheme: dark)').matches
                          : true;
                      const targetId =
                        colorScheme === 'light'
                          ? fam.lightId
                          : colorScheme === 'dark'
                          ? fam.darkId
                          : isSysDark
                          ? fam.darkId
                          : fam.lightId;

                      const isSelected = activeThemeId === fam.darkId || activeThemeId === fam.lightId;

                      return (
                        <SelectableCard
                          key={fam.id}
                          label={fam.name}
                          isSelected={isSelected}
                          onChange={() => handleSelectTheme(targetId)}
                          padding={3}
                        >
                          <VStack gap={2}>
                            <HStack justify="between" align="center" gap={2}>
                              <HStack gap={2} align="center" xstyle={styles.paletteInfo}>
                                <Card
                                  xstyle={styles.previewDiscOuter}
                                  style={{
                                    backgroundColor: fam.darkBg,
                                    borderColor: isSelected ? fam.accent : undefined,
                                  }}
                                  padding={0}
                                  aria-label="Theme preview disc"
                                >
                                  <Card
                                    xstyle={styles.previewDiscInner}
                                    style={{ backgroundColor: fam.accent }}
                                    padding={0}
                                    aria-label="Theme preview accent"
                                  >
                                    {null}
                                  </Card>
                                </Card>
                                <VStack gap={0} xstyle={styles.paletteInfo}>
                                  <Text type="label" maxLines={1}>
                                    {fam.name}
                                  </Text>
                                  <Text type="supporting" maxLines={1} size="sm">
                                    {fam.description}
                                  </Text>
                                </VStack>
                              </HStack>
                              {fam.id === 'arkfs' && (
                                <Badge label="Default" variant="neutral" />
                              )}
                            </HStack>
                          </VStack>
                        </SelectableCard>
                      );
                    })}
                  </Grid>
                </VStack>

                {/* Typography */}
                <VStack gap={3}>
                  <Heading level={4}>Typography</Heading>
                  <Card padding={4}>
                    <VStack gap={4}>
                      <HStack justify="between" align="center" gap={4}>
                        <VStack gap={0.5}>
                          <Text type="label">UI Font</Text>
                          <Text type="supporting">Font family used across menus, tables, and labels</Text>
                        </VStack>
                        <Selector
                          label="UI Font"
                          isLabelHidden
                          width="220px"
                          options={UI_FONT_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
                          value={prefs.uiFont ?? 'montserrat'}
                          onChange={(val) => handlePrefChange('uiFont', val)}
                        />
                      </HStack>

                      <Divider />

                      <HStack justify="between" align="center" gap={4}>
                        <VStack gap={0.5}>
                          <Text type="label">Code Editor Font</Text>
                          <Text type="supporting">Monospace font used in the file editor and code blocks</Text>
                        </VStack>
                        <Selector
                          label="Code Editor Font"
                          isLabelHidden
                          width="220px"
                          options={EDITOR_FONT_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
                          value={prefs.editorFont ?? 'jetbrains-mono'}
                          onChange={(val) => handlePrefChange('editorFont', val)}
                        />
                      </HStack>
                    </VStack>
                  </Card>
                </VStack>

                {/* Interface Preferences */}
                <VStack gap={3}>
                  <Heading level={4}>Interface Customization</Heading>
                  <Card padding={4}>
                    <VStack gap={4}>
                      <HStack justify="between" align="center" gap={4}>
                        <VStack gap={0.5}>
                          <Text type="label">Contrast</Text>
                          <Text type="supporting">Adjust interface border & element contrast</Text>
                        </VStack>
                        <Slider
                          label="Contrast"
                          isLabelHidden
                          min={50}
                          max={150}
                          step={5}
                          value={prefs.contrast ?? 100}
                          onChange={(val: number | [number, number]) => {
                            const num = typeof val === 'number' ? val : val[0];
                            handlePrefChange('contrast', num);
                          }}
                          width="180px"
                        />
                      </HStack>

                      <Divider />

                      <HStack justify="between" align="center" gap={4}>
                        <VStack gap={0.5}>
                          <Text type="label">Glass Opacity</Text>
                          <Text type="supporting">Background blur & translucency for modals and panels</Text>
                        </VStack>
                        <Slider
                          label="Glass Opacity"
                          isLabelHidden
                          min={0}
                          max={100}
                          step={5}
                          value={prefs.glassOpacity ?? 85}
                          onChange={(val: number | [number, number]) => {
                            const num = typeof val === 'number' ? val : val[0];
                            handlePrefChange('glassOpacity', num);
                          }}
                          width="180px"
                        />
                      </HStack>
                    </VStack>
                  </Card>
                </VStack>

                {/* Explorer Layout */}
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

                {/* Server default preferences (Admin) */}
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

                {/* VSCode JSON Theme Import */}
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

                    {/* Custom Themes List */}
                    {themes.filter((t) => t.id.startsWith('vscode-')).length > 0 && (
                      <VStack gap={2}>
                        <Text type="supporting">Imported Custom Themes</Text>
                        <Grid columns={{ minWidth: 200 }} gap={3}>
                          {themes
                            .filter((t) => t.id.startsWith('vscode-'))
                            .map((customTheme) => {
                              const isSelected = activeThemeId === customTheme.id;
                              return (
                                <SelectableCard
                                  key={customTheme.id}
                                  label={customTheme.name}
                                  isSelected={isSelected}
                                  onChange={() => handleSelectTheme(customTheme.id)}
                                  padding={3}
                                >
                                  <HStack justify="between" align="center" gap={2}>
                                    <Text type="label" maxLines={1}>
                                      {customTheme.name}
                                    </Text>
                                    <IconButton
                                      size="sm"
                                      variant="ghost"
                                      label={`Delete ${customTheme.name}`}
                                      tooltip="Delete imported theme"
                                      icon={<Trash2 className={stylex.props(styles.iconXs).className} />}
                                      onClick={() => handleDeleteCustomTheme(customTheme.id)}
                                    />
                                  </HStack>
                                </SelectableCard>
                              );
                            })}
                        </Grid>
                      </VStack>
                    )}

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
                          placeholder={`{\n  "name": "My Custom Theme",\n  "type": "dark",\n  "colors": {\n    "editor.background": "#1e1e1e",\n    "editor.foreground": "#d4d4d4"\n  }\n}`}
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
                <VStack gap={1}>
                  <Heading level={3}>Preferences</Heading>
                  <Text type="supporting">
                    Adjust explorer sorting defaults, code editor behavior, and backups.
                  </Text>
                </VStack>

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
                          Back up your layout, theme, custom themes, and editor settings.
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
                  <Heading level={3}>Keyboard Shortcuts</Heading>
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
                <VStack gap={5}>
                  <VStack gap={1}>
                    <Heading level={3}>SSO &amp; OpenID Connect</Heading>
                    <Text type="supporting">
                      Configure corporate single sign-on with your identity provider.
                    </Text>
                  </VStack>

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
                <VStack gap={5}>
                  <VStack gap={1}>
                    <Heading level={3}>Security &amp; Access Controls</Heading>
                    <Text type="supporting">
                      Manage administrator passwords, storage quotas, and active user sessions.
                    </Text>
                  </VStack>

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
                  <Heading level={3}>About ArkFS</Heading>
                  <Text type="supporting">
                    Check the running version, system dependencies, and update online.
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
              </VStack>
            )}
          </LayoutContent>
        }
      />
    </Dialog>
  );
}
