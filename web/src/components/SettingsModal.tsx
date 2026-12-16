import { useState, useEffect, useRef } from 'react';
import {
  X,
  Sliders,
  Palette,
  Shield,
  Key,
  Upload,
  Check,
  AlertCircle,
  Loader2,
  Trash2,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutList,
  LayoutGrid,
  ListFilter,
  FileCode,
} from 'lucide-react';
import type { AdminSettings, CustomThemeDefinition, ExplorerLayout } from '../types';
import {
  getAllThemes,
  applyTheme,
  parseVSCodeThemeJson,
  saveCustomThemes,
  getCustomThemes,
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
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Admin settings states
  const [adminSettings, setAdminSettings] = useState<AdminSettings | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [savingOidc, setSavingOidc] = useState(false);
  const [oidcError, setOidcError] = useState<string | null>(null);
  const [oidcSuccess, setOidcSuccess] = useState<string | null>(null);

  // OIDC form
  const [issuerUrl, setIssuerUrl] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [redirectUrl, setRedirectUrl] = useState('');
  const [showSecret, setShowSecret] = useState(false);

  // Password form
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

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
          data.oidc_redirect_url ||
            `${window.location.origin}/api/auth/oidc/callback`
        );
      }
    } catch {
      // Ignore network errors
    } finally {
      setLoadingAdmin(false);
    }
  };

  if (!isOpen) return null;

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
        body: JSON.stringify({
          new_password: newPassword,
        }),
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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-theme-surface border border-theme-border rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-theme-border flex items-center justify-between bg-theme-surface">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-theme-accent/15 text-theme-accent rounded-lg border border-theme-accent/30">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-theme-text">Settings & Administration</h2>
              <p className="text-xs text-theme-text-muted">
                Configure layout, visual themes, and security settings
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-theme-text-muted hover:text-theme-text hover:bg-theme-muted transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="flex border-b border-theme-border bg-theme-surface/50 px-5 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('appearance')}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-medium border-b-2 transition whitespace-nowrap ${
              activeTab === 'appearance'
                ? 'border-theme-accent text-theme-accent'
                : 'border-transparent text-theme-text-muted hover:text-theme-text'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Appearance & Theming</span>
          </button>

          {isAdmin && (
            <>
              <button
                onClick={() => setActiveTab('oidc')}
                className={`flex items-center gap-2 py-3 px-3 text-xs font-medium border-b-2 transition whitespace-nowrap ${
                  activeTab === 'oidc'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-text-muted hover:text-theme-text'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>SSO & OIDC Config</span>
              </button>

              <button
                onClick={() => setActiveTab('security')}
                className={`flex items-center gap-2 py-3 px-3 text-xs font-medium border-b-2 transition whitespace-nowrap ${
                  activeTab === 'security'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-text-muted hover:text-theme-text'
                }`}
              >
                <Key className="w-4 h-4" />
                <span>Admin Password</span>
              </button>
            </>
          )}

          <button
            onClick={() => setActiveTab('about')}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-medium border-b-2 transition whitespace-nowrap ${
              activeTab === 'about'
                ? 'border-theme-accent text-theme-accent'
                : 'border-transparent text-theme-text-muted hover:text-theme-text'
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span>About ArkFS</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* TAB 1: APPEARANCE */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Explorer Layout Picker */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-theme-text-muted block mb-3">
                  Default File Explorer Layout
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    onClick={() => onChangeLayout('table')}
                    className={`cursor-pointer p-4 rounded-xl border transition flex items-center gap-3 ${
                      currentLayout === 'table'
                        ? 'border-theme-accent bg-theme-accent/10 ring-1 ring-theme-accent'
                        : 'border-theme-border bg-theme-surface hover:bg-theme-muted/40'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-theme-muted text-theme-accent">
                      <LayoutList className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-theme-text">Table List</div>
                      <div className="text-xs text-theme-text-muted">Columns with details</div>
                    </div>
                  </div>

                  <div
                    onClick={() => onChangeLayout('grid')}
                    className={`cursor-pointer p-4 rounded-xl border transition flex items-center gap-3 ${
                      currentLayout === 'grid'
                        ? 'border-theme-accent bg-theme-accent/10 ring-1 ring-theme-accent'
                        : 'border-theme-border bg-theme-surface hover:bg-theme-muted/40'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-theme-muted text-theme-accent">
                      <LayoutGrid className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-theme-text">Grid Cards</div>
                      <div className="text-xs text-theme-text-muted">Visual icon tiles</div>
                    </div>
                  </div>

                  <div
                    onClick={() => onChangeLayout('compact')}
                    className={`cursor-pointer p-4 rounded-xl border transition flex items-center gap-3 ${
                      currentLayout === 'compact'
                        ? 'border-theme-accent bg-theme-accent/10 ring-1 ring-theme-accent'
                        : 'border-theme-border bg-theme-surface hover:bg-theme-muted/40'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-theme-muted text-theme-accent">
                      <ListFilter className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-theme-text">Compact List</div>
                      <div className="text-xs text-theme-text-muted">High-density items</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Theme Selector */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-theme-text-muted block mb-3">
                  Active Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {themes.map((theme) => {
                    const isSelected = activeThemeId === theme.id;
                    const isCustom = theme.id.startsWith('vscode-');

                    return (
                      <div
                        key={theme.id}
                        onClick={() => handleSelectTheme(theme.id)}
                        className={`group relative p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-theme-accent bg-theme-accent/10 ring-1 ring-theme-accent'
                            : 'border-theme-border bg-theme-surface hover:bg-theme-muted/40'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-theme-text truncate pr-2">
                            {theme.name}
                          </span>
                          {isSelected && <Check className="w-4 h-4 text-theme-accent shrink-0" />}
                        </div>

                        {/* Color swatches */}
                        <div className="flex items-center gap-1.5 py-1">
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shadow-sm"
                            style={{ backgroundColor: theme.appColors.bgApp }}
                            title="Background"
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shadow-sm"
                            style={{ backgroundColor: theme.appColors.bgSurface }}
                            title="Surface"
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shadow-sm"
                            style={{ backgroundColor: theme.appColors.accent }}
                            title="Accent"
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shadow-sm"
                            style={{ backgroundColor: theme.appColors.textMain }}
                            title="Text"
                          />
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-theme-border/40 text-[10px] text-theme-text-muted uppercase">
                          <span>{theme.type}</span>
                          {isCustom && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteCustomTheme(theme.id);
                              }}
                              title="Delete imported theme"
                              className="text-theme-text-muted hover:text-rose-400 p-0.5 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* VSCode Theme Importer */}
              <div className="border border-theme-border rounded-xl p-4 bg-theme-surface/50">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-theme-accent" />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-theme-text">
                      Import VSCode JSON Theme
                    </h4>
                  </div>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-theme-muted hover:bg-theme-muted/80 text-theme-text border border-theme-border transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload JSON File</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>

                <p className="text-xs text-theme-text-muted mb-3">
                  Paste any VSCode color theme JSON file below to instantly generate matching ArkFS
                  UI colors and Monaco editor syntax tokens.
                </p>

                <textarea
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                  placeholder={`{\n  "name": "My VSCode Theme",\n  "type": "dark",\n  "colors": {\n    "editor.background": "#1e1e1e",\n    "editor.foreground": "#d4d4d4"\n  }\n}`}
                  rows={4}
                  className="w-full bg-theme-app border border-theme-border rounded-lg p-2.5 text-xs font-mono text-theme-text focus:outline-none focus:ring-1 focus:ring-theme-accent"
                />

                {importError && (
                  <div className="mt-2 text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{importError}</span>
                  </div>
                )}

                {importSuccess && (
                  <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>{importSuccess}</span>
                  </div>
                )}

                <div className="mt-3 flex justify-end">
                  <button
                    disabled={!importJson.trim()}
                    onClick={() => handleImportJson(importJson)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition disabled:opacity-50"
                  >
                    Parse & Apply Theme
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OIDC & SSO */}
          {activeTab === 'oidc' && isAdmin && (
            <form onSubmit={handleSaveOidc} className="space-y-5">
              <div className="p-3.5 bg-theme-accent/10 border border-theme-accent/20 rounded-xl text-xs text-theme-text">
                <span className="font-semibold text-theme-accent">Single Sign-On (OIDC):</span>{' '}
                Configure OpenID Connect credentials for Okta, Keycloak, Authentik, Google, or
                Azure AD. Discovery is performed automatically against the Issuer URL.
              </div>

              <div>
                <label className="text-xs font-medium text-theme-text block mb-1.5">
                  OIDC Issuer URL <span className="text-rose-400">*</span>
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://auth.example.com/realms/master"
                  value={issuerUrl}
                  onChange={(e) => setIssuerUrl(e.target.value)}
                  className="w-full bg-theme-app border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text font-mono focus:outline-none focus:ring-1 focus:ring-theme-accent"
                />
                <span className="text-[11px] text-theme-text-muted mt-1 block">
                  Must serve <code>/.well-known/openid-configuration</code>
                </span>
              </div>

              <div>
                <label className="text-xs font-medium text-theme-text block mb-1.5">
                  Client ID <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="arkfs-client"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full bg-theme-app border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text font-mono focus:outline-none focus:ring-1 focus:ring-theme-accent"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-theme-text block mb-1.5">
                  Client Secret
                </label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    placeholder={
                      adminSettings?.oidc_configured
                        ? '•••••••••••••••• (Leave blank to keep existing)'
                        : 'Enter OIDC client secret'
                    }
                    value={clientSecret}
                    onChange={(e) => setClientSecret(e.target.value)}
                    className="w-full bg-theme-app border border-theme-border rounded-lg pl-3 pr-9 py-2 text-xs text-theme-text font-mono focus:outline-none focus:ring-1 focus:ring-theme-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2.5 top-2.5 text-theme-text-muted hover:text-theme-text"
                  >
                    {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-theme-text block mb-1.5">
                  Redirect Callback URL
                </label>
                <input
                  type="url"
                  placeholder={`${window.location.origin}/api/auth/oidc/callback`}
                  value={redirectUrl}
                  onChange={(e) => setRedirectUrl(e.target.value)}
                  className="w-full bg-theme-app border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text font-mono focus:outline-none focus:ring-1 focus:ring-theme-accent"
                />
              </div>

              {oidcError && (
                <div className="text-xs text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{oidcError}</span>
                </div>
              )}

              {oidcSuccess && (
                <div className="text-xs text-emerald-400 flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{oidcSuccess}</span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingOidc || loadingAdmin}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition disabled:opacity-50"
                >
                  {savingOidc && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save & Test OIDC Discovery</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: ADMIN PASSWORD */}
          {activeTab === 'security' && isAdmin && (
            <form onSubmit={handleSavePassword} className="space-y-5">
              <div className="p-3.5 bg-theme-surface border border-theme-border rounded-xl text-xs text-theme-text">
                <span className="font-semibold">Local Password Protection:</span> You can update the
                administrator password or leave it empty to disable password requirements when OIDC
                is enabled or when running on private networks.
              </div>

              <div>
                <label className="text-xs font-medium text-theme-text block mb-1.5">
                  New Admin Password
                </label>
                <input
                  type="password"
                  placeholder="Enter new password (or blank to disable)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-theme-app border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text font-mono focus:outline-none focus:ring-1 focus:ring-theme-accent"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-theme-text block mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-theme-app border border-theme-border rounded-lg px-3 py-2 text-xs text-theme-text font-mono focus:outline-none focus:ring-1 focus:ring-theme-accent"
                />
              </div>

              {passwordError && (
                <div className="text-xs text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div className="text-xs text-emerald-400 flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition disabled:opacity-50"
                >
                  {savingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Password Changes</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: ABOUT */}
          {activeTab === 'about' && (
            <div className="space-y-4 text-xs text-theme-text">
              <div className="border border-theme-border rounded-xl p-4 bg-theme-surface">
                <h3 className="font-semibold text-sm mb-1 text-theme-text">ArkFS</h3>
                <p className="text-theme-text-muted mb-3">
                  Lightweight, single-binary personal file browser and editor with zero external
                  runtime dependencies.
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-theme-text-muted">Version: </span>
                    <span className="font-mono text-theme-text">v0.3.0</span>
                  </div>
                  <div>
                    <span className="text-theme-text-muted">Backend: </span>
                    <span className="font-mono text-theme-text">Rust (Axum + Tokio)</span>
                  </div>
                  <div>
                    <span className="text-theme-text-muted">Frontend: </span>
                    <span className="font-mono text-theme-text">React 18 + Vite + Monaco</span>
                  </div>
                  <div>
                    <span className="text-theme-text-muted">License: </span>
                    <span className="font-mono text-theme-text">MIT</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <a
                  href="https://github.com/shadowoff09/arkfs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-theme-border bg-theme-surface hover:bg-theme-muted text-theme-text transition"
                >
                  <span>GitHub Repository</span>
                  <ExternalLink className="w-3.5 h-3.5 text-theme-text-muted" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
