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

export function subscribeUserPreferences(cb: (prefs: UserPreferences) => void): () => void {
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<UserPreferences>).detail;
    cb(detail ?? loadUserPreferences());
  };
  window.addEventListener(PREFS_EVENT, handler);
  return () => window.removeEventListener(PREFS_EVENT, handler);
}
