import type { UserPreferences } from '../types';

const PREFS_KEY = 'arkfs_user_prefs';
const PREFS_EVENT = 'arkfs:prefs-changed';

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  defaultSortBy: 'name',
  defaultSortDir: 'asc',
  showHiddenFiles: true,
  dateFormat: 'relative',
  confirmBeforeTrash: true,
  editorFontSize: 13,
  editorTabSize: 2,
  editorWordWrap: true,
  editorMinimap: false,
  uiFont: 'montserrat',
  editorFont: 'jetbrains-mono',
  contrast: 100,
  glassOpacity: 85,
};

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_USER_PREFERENCES;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_USER_PREFERENCES,
      ...parsed,
    };
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: prefs }));
  } catch {
    // Ignore storage errors
  }
}

export function updateUserPreferences(partial: Partial<UserPreferences>): UserPreferences {
  const next = { ...loadUserPreferences(), ...partial };
  saveUserPreferences(next);
  return next;
}

export function applyVisualPreferences(prefs: Pick<UserPreferences, 'glassOpacity' | 'contrast'>): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const opacity = Math.min(100, Math.max(0, prefs.glassOpacity ?? 85));
  // Map slider 0..100 -> surface opacity 55%..100% so content remains legible even at 0
  const surfaceAlpha = Math.round(55 + (opacity / 100) * 45);
  const blurPx = opacity >= 100 ? 0 : Math.round(((100 - opacity) / 100) * 18 + 6);
  const backdropBlurPx = opacity >= 100 ? 0 : Math.round(((100 - opacity) / 100) * 6 + 2);
  root.style.setProperty('--arkfs-glass-opacity', `${surfaceAlpha}%`);
  root.style.setProperty('--arkfs-glass-blur', `${blurPx}px`);
  root.style.setProperty('--arkfs-backdrop-blur', `${backdropBlurPx}px`);
}

export function subscribeUserPreferences(cb: (prefs: UserPreferences) => void): () => void {
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<UserPreferences>).detail;
    cb(detail ?? loadUserPreferences());
  };
  window.addEventListener(PREFS_EVENT, handler);
  return () => window.removeEventListener(PREFS_EVENT, handler);
}
