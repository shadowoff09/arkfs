import { defineTheme } from '@astryxdesign/core';
import { themes as astryxThemes } from '../astryx-themes';

const SLATE_SURFACE_TEXT = {
  '--color-text-primary': 'light-dark(#0f172a, #f1f5f9)',
  '--color-text-secondary': 'light-dark(#475569, #94a3b8)',
  '--color-text-accent': 'light-dark(#1e40af, #60a5fa)',
};

const SLATE_SECONDARY_BUTTON = {
  backgroundColor: 'var(--color-background-muted)',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'var(--color-border-emphasized)',
  color: 'var(--color-text-primary)',
  ':hover': {
    backgroundColor: 'var(--color-background-blue)',
    borderColor: 'var(--color-border-blue)',
    color: 'var(--color-text-blue)',
  },
} as const;

const SLATE_SECONDARY_SELECTOR = {
  ':not(.astryx-input-group *)': {
    backgroundColor: SLATE_SECONDARY_BUTTON.backgroundColor,
    borderWidth: SLATE_SECONDARY_BUTTON.borderWidth,
    borderStyle: SLATE_SECONDARY_BUTTON.borderStyle,
    borderColor: SLATE_SECONDARY_BUTTON.borderColor,
    color: SLATE_SECONDARY_BUTTON.color,
  },
  ':hover:not([data-disabled], [data-readonly], .astryx-input-group *)':
    SLATE_SECONDARY_BUTTON[':hover'],
} as const;

const SLATE_SECONDARY_COMPLEX_SELECTOR = {
  backgroundColor: SLATE_SECONDARY_BUTTON.backgroundColor,
  borderWidth: SLATE_SECONDARY_BUTTON.borderWidth,
  borderStyle: SLATE_SECONDARY_BUTTON.borderStyle,
  borderColor: SLATE_SECONDARY_BUTTON.borderColor,
  color: SLATE_SECONDARY_BUTTON.color,
  ':hover:not(:has(> :is(:disabled, [aria-disabled="true"])))':
    SLATE_SECONDARY_BUTTON[':hover'],
} as const;

export const y2kSlateTheme = defineTheme({
  name: 'arkfs-y2k-slate',
  extends: astryxThemes.y2k,
  tokens: {
    // Core slate & cobalt-blue Y2K palette
    '--color-accent': ['#1d4ed8', '#2563eb'],
    '--color-accent-muted': ['#1d4ed81a', '#3b82f629'],
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-neutral': ['#0f172a14', '#f1f5f91a'],

    '--color-background-body': ['#e2e8f0', '#0b0f17'],
    '--color-background-surface': ['#f8fafc', '#111827'],
    '--color-background-card': ['#ffffff', '#161f30'],
    '--color-background-popover': ['#ffffff', '#1a2436'],
    '--color-background-muted': ['#dfe6ef', '#1e293b'],
    '--color-background-inverted': ['#0f172a', '#f1f5f9'],

    '--color-overlay': ['#0f172a66', '#030712b3'],
    '--color-overlay-hover': ['#0f172a0d', '#f1f5f90d'],
    '--color-overlay-pressed': ['#0f172a1a', '#f1f5f91a'],

    // Text
    '--color-text-primary': ['#0f172a', '#f1f5f9'],
    '--color-text-secondary': ['#475569', '#94a3b8'],
    '--color-text-disabled': ['#64748b', '#64748b'],
    '--color-text-accent': ['#1e40af', '#60a5fa'],
    '--color-on-dark': '#ffffff',
    '--color-on-light': '#0f172a',

    // Icons
    '--color-icon-accent': ['#1d4ed8', '#60a5fa'],
    '--color-icon-primary': ['#0f172a', '#f1f5f9'],
    '--color-icon-secondary': ['#475569', '#94a3b8'],
    '--color-icon-disabled': ['#64748b', '#64748b'],

    // Borders
    '--color-border': ['#cbd5e1', '#334155'],
    '--color-border-emphasized': ['#64748b', '#475569'],
    '--color-border-control': ['#64748b', '#64748b'],

    // Status & sentiment (all >= 4.8:1 contrast)
    '--color-info': ['#1d4ed8', '#2563eb'],
    '--color-info-muted': 'var(--color-background-blue)',
    '--color-on-info': ['#ffffff', '#ffffff'],
    '--color-text-info': ['#1e3a8a', '#93c5fd'],

    '--color-success': ['#15803d', '#166534'],
    '--color-success-muted': 'var(--color-background-green)',
    '--color-on-success': ['#ffffff', '#ffffff'],
    '--color-text-success': ['#14532d', '#86efac'],

    '--color-warning': ['#ca8a04', '#eab308'],
    '--color-warning-muted': 'var(--color-background-yellow)',
    '--color-on-warning': ['#0f172a', '#0f172a'],
    '--color-text-warning': ['#78350f', '#fde68a'],

    '--color-error': ['#b91c1c', '#dc2626'],
    '--color-error-muted': 'var(--color-background-red)',
    '--color-on-error': ['#ffffff', '#ffffff'],
    '--color-text-error': ['#7f1d1d', '#fca5a5'],

    // Categorical tokens (muted, cool, high-contrast)
    '--color-background-gray': ['#e2e8f0', '#1e293b'],
    '--color-border-gray': ['#94a3b8', '#475569'],
    '--color-icon-gray': ['#334155', '#cbd5e1'],
    '--color-text-gray': ['#1e293b', '#cbd5e1'],

    '--color-background-blue': ['#dbeafe', '#172554'],
    '--color-border-blue': ['#93c5fd', '#2563eb'],
    '--color-icon-blue': ['#1d4ed8', '#93c5fd'],
    '--color-text-blue': ['#1e3a8a', '#93c5fd'],

    '--color-background-cyan': ['#cffafe', '#0e2a38'],
    '--color-border-cyan': ['#67e8f9', '#0891b2'],
    '--color-icon-cyan': ['#0e7490', '#67e8f9'],
    '--color-text-cyan': ['#164e63', '#a5f3fc'],

    '--color-background-teal': ['#ccfbf1', '#0d2b2b'],
    '--color-border-teal': ['#5eead4', '#0d9488'],
    '--color-icon-teal': ['#0f766e', '#5eead4'],
    '--color-text-teal': ['#134e4a', '#99f6e4'],

    '--color-background-green': ['#dcfce7', '#0f2922'],
    '--color-border-green': ['#86efac', '#15803d'],
    '--color-icon-green': ['#15803d', '#86efac'],
    '--color-text-green': ['#14532d', '#86efac'],

    '--color-background-yellow': ['#fef3c7', '#2e2008'],
    '--color-border-yellow': ['#fcd34d', '#b45309'],
    '--color-icon-yellow': ['#a16207', '#fde68a'],
    '--color-text-yellow': ['#78350f', '#fde68a'],

    '--color-background-orange': ['#ffedd5', '#2f1a0a'],
    '--color-border-orange': ['#fdba74', '#c2410c'],
    '--color-icon-orange': ['#c2410c', '#fdba74'],
    '--color-text-orange': ['#7c2d12', '#fed7aa'],

    '--color-background-red': ['#fee2e2', '#351218'],
    '--color-border-red': ['#fca5a5', '#b91c1c'],
    '--color-icon-red': ['#b91c1c', '#fca5a5'],
    '--color-text-red': ['#7f1d1d', '#fca5a5'],

    '--color-background-purple': ['#e0e7ff', '#1e1b4b'],
    '--color-border-purple': ['#a5b4fc', '#4338ca'],
    '--color-icon-purple': ['#4338ca', '#a5b4fc'],
    '--color-text-purple': ['#312e81', '#c7d2fe'],

    '--color-background-pink': ['#fce7f3', '#361327'],
    '--color-border-pink': ['#f9a8d4', '#be185d'],
    '--color-icon-pink': ['#be185d', '#f9a8d4'],
    '--color-text-pink': ['#831843', '#fbcfe8'],

    // Effects
    '--color-skeleton': ['#cbd5e1', '#334155'],
    '--color-track': ['#cbd5e1', '#334155'],
    '--color-shadow': ['rgba(15, 23, 42, 0.08)', 'rgba(2, 6, 23, 0.45)'],
    '--color-tint-hover': ['#1d4ed8', '#60a5fa'],
  },

  components: {
    button: {
      'variant:primary': {
        backgroundColor: 'var(--color-accent)',
        color: 'var(--color-on-accent)',
        borderColor: 'var(--color-border-blue)',
      },
      'variant:secondary': SLATE_SECONDARY_BUTTON,
    },
    badge: {
      base: {
        fontSize: '0.6875rem',
        lineHeight: '1.2',
        paddingBlock: '2px',
        paddingInline: '6px',
        borderWidth: '1px',
      },
    },
    selector: {
      'variant:secondary': SLATE_SECONDARY_SELECTOR,
    },
    'multi-selector': {
      'variant:secondary': SLATE_SECONDARY_SELECTOR,
    },
    'complex-selector': {
      'variant:secondary': SLATE_SECONDARY_COMPLEX_SELECTOR,
    },
    item: {
      selected: {
        '--color-text-secondary': 'var(--color-text-secondary)',
      },
    },
    'tree-list-item': {
      selected: {
        '--color-text-secondary': 'var(--color-text-secondary)',
      },
    },
    card: {
      'variant:default': SLATE_SURFACE_TEXT,
      'variant:muted': SLATE_SURFACE_TEXT,
      'variant:blue': SLATE_SURFACE_TEXT,
      'variant:gray': SLATE_SURFACE_TEXT,
      'variant:green': SLATE_SURFACE_TEXT,
      'variant:yellow': SLATE_SURFACE_TEXT,
      'variant:red': SLATE_SURFACE_TEXT,
    },
  },
});
