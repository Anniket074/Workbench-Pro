export interface UIThemePreset {
  id: string
  name: string
  isDark: boolean
  bg: string
  fg: string
  surface: string
  surfaceElevated: string
  muted: string
  border: string
  accent: string
  accentFg: string
}

export const BUILTIN_THEMES: UIThemePreset[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Studio',
    isDark: true,
    bg: '#0F1115',
    fg: '#F4F4F5',
    surface: '#161920',
    surfaceElevated: '#1E222B',
    muted: '#A1A1AA',
    border: 'rgba(255, 255, 255, 0.08)',
    accent: '#14B8A6',
    accentFg: '#091312',
  },
  {
    id: 'alabaster',
    name: 'Alabaster Light',
    isDark: false,
    bg: '#F8F9FA',
    fg: '#18181B',
    surface: '#FFFFFF',
    surfaceElevated: '#F1F5F9',
    muted: '#71717A',
    border: 'rgba(24, 24, 27, 0.09)',
    accent: '#0D9488',
    accentFg: '#FFFFFF',
  },
  {
    id: 'midnight',
    name: 'Midnight Navy',
    isDark: true,
    bg: '#0B101B',
    fg: '#E2E8F0',
    surface: '#111827',
    surfaceElevated: '#1E293B',
    muted: '#94A3B8',
    border: 'rgba(148, 163, 184, 0.14)',
    accent: '#38BDF8',
    accentFg: '#082F49',
  },
  {
    id: 'forest',
    name: 'Forest Desk',
    isDark: true,
    bg: '#0C1410',
    fg: '#ECFDF5',
    surface: '#132019',
    surfaceElevated: '#1B2E24',
    muted: '#86EFAC',
    border: 'rgba(134, 239, 172, 0.12)',
    accent: '#10B981',
    accentFg: '#022C22',
  },
  {
    id: 'espresso',
    name: 'Warm Espresso',
    isDark: true,
    bg: '#161210',
    fg: '#F5F0EB',
    surface: '#201A17',
    surfaceElevated: '#2B231F',
    muted: '#A89F96',
    border: 'rgba(245, 240, 235, 0.1)',
    accent: '#F59E0B',
    accentFg: '#1C1306',
  },
  {
    id: 'naruto-shinobi',
    name: 'Naruto Shinobi',
    isDark: true,
    bg: '#110E0B',
    fg: '#FFF7ED',
    surface: '#1B1511',
    surfaceElevated: '#271E18',
    muted: '#FDBA74',
    border: 'rgba(249, 115, 22, 0.22)',
    accent: '#F97316',
    accentFg: '#1A0B02',
  },
  {
    id: 'uchiha-itachi',
    name: 'Uchiha Itachi',
    isDark: true,
    bg: '#0A090C',
    fg: '#F4F1F6',
    surface: '#141117',
    surfaceElevated: '#1E1821',
    muted: '#C49AA6',
    border: 'rgba(220, 38, 38, 0.24)',
    accent: '#DC2626',
    accentFg: '#FFF5F5',
  },
  {
    id: 'kakashi-hatake',
    name: 'Kakashi Hatake',
    isDark: true,
    bg: '#0B1016',
    fg: '#F1F5F9',
    surface: '#121A24',
    surfaceElevated: '#1A2533',
    muted: '#94A3B8',
    border: 'rgba(56, 189, 248, 0.22)',
    accent: '#38BDF8',
    accentFg: '#06131F',
  },
]

export function applyThemeToDocument(theme: UIThemePreset, accentOverride?: string) {
  const root = document.documentElement
  root.dataset.theme = theme.id
  if (theme.isDark) {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  root.style.setProperty('--wb-bg', theme.bg)
  root.style.setProperty('--wb-fg', theme.fg)
  root.style.setProperty('--wb-surface', theme.surface)
  root.style.setProperty('--wb-surface-elevated', theme.surfaceElevated)
  root.style.setProperty('--wb-muted', theme.muted)
  root.style.setProperty('--wb-border', theme.border)
  root.style.setProperty('--wb-accent', accentOverride || theme.accent)
  root.style.setProperty('--wb-accent-fg', theme.accentFg)
}
