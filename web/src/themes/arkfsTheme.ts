import { defineTheme } from '@astryxdesign/core';
import { neutralTheme } from '@astryxdesign/theme-neutral';

export const arkfsAstryxTheme = defineTheme({
  name: 'arkfs-signature',
  extends: neutralTheme,
  tokens: {
    '--color-background-body': ['#fcfcfc', '#0a0a0a'],
    '--color-background-surface': ['#ffffff', '#121212'],
    '--color-background-card': ['#ffffff', '#121212'],
    '--color-background-popover': ['#ffffff', '#161616'],
    '--color-background-muted': ['#f4f4f5', '#1a1a1a'],
    '--color-background-inverted': ['#18181b', '#f4f4f5'],

    '--color-border': ['#e4e4e7', '#222225'],
    '--color-border-emphasized': ['#d4d4d8', '#2f2f34'],
    '--color-border-control': ['#d4d4d8', '#2c2c30'],

    '--color-accent': ['#18181b', '#f5f5f5'],
    '--color-accent-muted': ['#e4e4e7', '#262629'],
    '--color-on-accent': ['#ffffff', '#0a0a0a'],
    '--color-text-accent': ['#18181b', '#f5f5f5'],
    '--color-icon-accent': ['#18181b', '#f5f5f5'],
    '--color-neutral': ['#e4e4e7', '#262626'],

    '--color-info': ['#52525b', '#a1a1aa'],
    '--color-info-muted': ['#f4f4f5', '#18181b'],
    '--color-on-info': ['#ffffff', '#0a0a0a'],
    '--color-on-info-muted': ['#27272a', '#d4d4d8'],
    '--color-text-info': ['#27272a', '#d4d4d8'],
    '--color-icon-info': ['#52525b', '#a1a1aa'],
    '--color-border-info': ['#d4d4d8', '#27272a'],
    '--color-border-blue': ['#d4d4d8', '#27272a'],
    '--color-background-blue': ['#f4f4f5', '#18181b'],
    '--color-text-blue': ['#27272a', '#d4d4d8'],
    '--color-icon-blue': ['#52525b', '#a1a1aa'],

    '--color-text-primary': ['#18181b', '#f5f5f5'],
    '--color-text-secondary': ['#71717a', '#8e8e8e'],
    '--color-icon-primary': ['#18181b', '#f5f5f5'],
    '--color-icon-secondary': ['#71717a', '#8e8e8e'],

    '--radius-inner': '6px',
    '--radius-element': '8px',
    '--radius-container': '12px',

    '--font-family-body':
      '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    '--font-family-heading':
      '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    '--font-family-code':
      '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    '--font-weight-normal': '400',
    '--font-weight-medium': '500',
    '--font-weight-semibold': '600',
    '--font-weight-bold': '600',
    '--shadow-high': [
      '0 4px 6px rgba(0, 0, 0, 0.08), 0 12px 24px rgba(0, 0, 0, 0.12)',
      '0 4px 12px rgba(0, 0, 0, 0.45), 0 16px 32px rgba(0, 0, 0, 0.65)',
    ],
  },
});
