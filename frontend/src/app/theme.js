import { createTheme } from '@mui/material/styles'

// Same values as the CSS tokens in index.css; MUI needs real colors to derive hover/contrast shades.
const light = {
  bg: '#FAFAFB',
  surface: '#FFFFFF',
  line: '#EAECF0',
  fg: '#0F172A',
  muted: '#667085',
  accent: '#6366F1',
  accent2: '#8B5CF6',
}

const dark = {
  bg: '#0B0D12',
  surface: '#12151C',
  line: '#1F2430',
  fg: '#F1F5F9',
  muted: '#94A3B8',
  accent: '#818CF8',
  accent2: '#A78BFA',
}

function palette(c) {
  return {
    primary: { main: c.accent, contrastText: '#FFFFFF' },
    secondary: { main: c.accent2, contrastText: '#FFFFFF' },
    success: { main: '#12B76A' },
    warning: { main: '#F79009' },
    error: { main: '#F04438' },
    info: { main: '#0BA5EC' },
    background: { default: c.bg, paper: c.surface },
    text: { primary: c.fg, secondary: c.muted },
    divider: c.line,
  }
}

export const theme = createTheme({
  // MUI writes its colors as CSS variables and toggles them with the .dark / .light class on <html>
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: palette(light) },
    dark: { palette: palette(dark) },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
    fontSize: 14,
    h1: { fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.02em' },
    h2: { fontSize: '1.375rem', fontWeight: 700, letterSpacing: '-0.02em' },
    h3: { fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.02em' },
    h4: { fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontSize: '1.375rem', fontWeight: 700, letterSpacing: '-0.02em' },
    h6: { fontSize: '1.125rem', fontWeight: 600, letterSpacing: '-0.01em' },
    caption: { fontSize: '0.75rem' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 12,
          transition: 'transform 120ms ease, background-color 150ms ease, box-shadow 150ms ease',
          '&:active': { transform: 'scale(0.98)' },
        },
        containedPrimary: {
          backgroundImage: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          '&:hover': { backgroundImage: 'linear-gradient(135deg, var(--accent), var(--accent-2))', filter: 'brightness(1.08)' },
        },
        outlined: { borderColor: 'var(--line)' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: 'var(--line)' },
        rounded: { borderRadius: 20 },
        elevation1: { boxShadow: 'var(--shadow-soft)', border: '1px solid var(--line)' },
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: 20, boxShadow: 'var(--shadow-soft)' } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: 'var(--surface)',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--line)' },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 9999, fontWeight: 600 } },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 20, border: '1px solid var(--line)' },
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontSize: '1.125rem', fontWeight: 700, letterSpacing: '-0.01em', padding: '20px 24px 12px' } },
    },
    MuiDialogActions: {
      styleOverrides: { root: { padding: '12px 24px 20px', gap: 4 } },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          backdropFilter: 'blur(6px)',
          '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgb(15 23 42 / 0.4)' },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: 'var(--line)' },
        head: { color: 'var(--muted)', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: { borderRadius: 10, fontWeight: 600 },
      },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { borderRadius: 8 } },
    },
  },
})
