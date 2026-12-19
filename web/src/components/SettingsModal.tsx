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
  Link,
  MetadataList,
  MetadataListItem,
  NavIcon,
  Theme,
  CodeBlock,
} from '@astryxdesign/core';
import { colorVars, radiusVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import {
  Sliders,
  Palette,
  Shield,
  Key,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  LayoutList,
  LayoutGrid,
  ListFilter,
  FileCode,
  RefreshCw,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import type { AdminSettings, CustomThemeDefinition, ExplorerLayout } from '../types';
import {
  getAllThemes,
  applyTheme,
  parseVSCodeThemeJson,
  saveCustomThemes,
  getCustomThemes,
  getAstryxTheme,
} from '../utils/theme';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  currentLayout: ExplorerLayout;
  onChangeLayout: (layout: ExplorerLayout) => void;
  activeThemeId: string;
  onThemeChanged: (themeId: string) => void;
}

type TabType = 'appearance' | 'oidc' | 'security' | 'about';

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
  const [activeTab, setActiveTab] = useState<TabType>('appearance');
  const [themes, setThemes] = useState<CustomThemeDefinition[]>([]);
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

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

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
                    label="Appearance & Theming"
                    panelId="settings-panel-appearance"
                    icon={<Palette className={stylex.props(styles.iconSm).className} />}
                  />
                  {isAdmin && (
                    <Tab
                      value="oidc"
                      label="SSO & OIDC Config"
                      panelId="settings-panel-oidc"
                      icon={<Shield className={stylex.props(styles.iconSm).className} />}
                    />
                  )}
                  {isAdmin && (
                    <Tab
                      value="security"
                      label="Admin Password"
                      panelId="settings-panel-security"
                      icon={<Key className={stylex.props(styles.iconSm).className} />}
                    />
                  )}
                  <Tab
                    value="about"
                    label="About ArkFS"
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
                <Heading level={4}>Active Theme</Heading>
                <Grid columns={{ minWidth: 200 }} gap={3}>
                  {themes.map((theme) => {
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

          {activeTab === 'oidc' && isAdmin && (
            <form onSubmit={handleSaveOidc} id="settings-panel-oidc">
              <VStack gap={4}>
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

                <TextInput
                  type="url"
                  label="Redirect Callback URL"
                  placeholder={`${window.location.origin}/api/auth/oidc/callback`}
                  value={redirectUrl}
                  onChange={setRedirectUrl}
                />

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
                <Banner
                  status="info"
                  title="Local Password Protection"
                  description="Update the administrator password or leave it empty to disable password requirements when OIDC is enabled or on private networks."
                />

                <TextInput
                  type="password"
                  label="New Admin Password"
                  placeholder="Enter new password (or blank to disable)"
                  value={newPassword}
                  onChange={setNewPassword}
                />

                <TextInput
                  type="password"
                  label="Confirm Password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                />

                {passwordError && <Banner status="error" title={passwordError} />}
                {passwordSuccess && <Banner status="success" title={passwordSuccess} />}

                <HStack justify="end">
                  <Button
                    type="submit"
                    variant="primary"
                    label="Save Password Changes"
                    isLoading={savingPassword}
                  />
                </HStack>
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
