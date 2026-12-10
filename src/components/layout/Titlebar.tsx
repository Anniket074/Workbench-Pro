import { useEffect, useState } from 'react'
import {
  Check,
  Command,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface TitlebarProps {
  readonly theme: 'dark' | 'light'
  readonly isNarutoTheme?: boolean
  readonly isItachiTheme?: boolean
  readonly isKakashiTheme?: boolean
  readonly saving: boolean
  readonly onToggleTheme: () => void
  readonly onOpenCommandPalette: () => void
  readonly onOpenSettings: () => void
}

export function Titlebar({
  theme,
  isNarutoTheme,
  isItachiTheme,
  isKakashiTheme,
  saving,
  onToggleTheme,
  onOpenCommandPalette,
  onOpenSettings,
}: TitlebarProps) {
  const [isMaximized, setIsMaximized] = useState(false)
  const isElectron = Boolean(window.workbench?.window)

  useEffect(() => {
    if (!window.workbench?.window) return
    window.workbench.window.isMaximized().then(setIsMaximized)
    return window.workbench.window.onMaximizedChange(setIsMaximized)
  }, [])

  return (
    <header className="drag-region flex h-11 shrink-0 items-center justify-between border-b border-border bg-surface/90 px-3 backdrop-blur-sm select-none">
      {/* Left: Brand */}
      <div className="no-drag flex items-center gap-2.5 pl-1">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/15 border border-accent/30">
          <span className="h-2.5 w-2.5 rounded-xs bg-accent" />
        </div>
        <span className="text-sm font-semibold tracking-tight text-foreground">
          Workbench
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted">
          {saving ? (
            'Saving...'
          ) : (
            <>
              <Check className="h-2.5 w-2.5 text-accent" />
              Local
            </>
          )}
        </span>
      </div>

      {/* Center: Global Command Trigger */}
      <button
        type="button"
        onClick={onOpenCommandPalette}
        className={cn(
          'no-drag flex h-7 w-40 sm:w-72 md:w-96 items-center justify-between rounded-lg px-2.5 text-xs transition-colors cursor-pointer',
          isNarutoTheme
            ? 'naruto-headband font-medium'
            : isItachiTheme
              ? 'itachi-headband font-medium'
              : isKakashiTheme
                ? 'kakashi-headband font-medium'
                : 'border border-border bg-background/80 text-muted hover:border-accent/40 hover:text-foreground',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Search...</span>
        </span>
        {(isNarutoTheme || isItachiTheme || isKakashiTheme) && (
          <svg
            width="16"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke={isItachiTheme ? '#dc2626' : isKakashiTheme ? '#38bdf8' : 'currentColor'}
            strokeWidth="1.8"
            className="hidden sm:block shrink-0 opacity-90"
          >
            {isKakashiTheme ? (
              <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="rgba(56,189,248,0.22)" />
            ) : (
              <>
                <path d="M12 12c0-1.5 1.5-2 2.5-1 1.5 1.5 0 4-2.5 4-3 0-5-2.5-5-5.5S9.5 4 13 4c4 0 7 3 7 7 0 4.5-3.5 8-8 8-4.5 0-8-3-8-7.5" />
                {isItachiTheme && <path d="M3 12h18" stroke="#dc2626" strokeWidth="2.2" />}
              </>
            )}
          </svg>
        )}
        <kbd
          className={cn(
            'hidden sm:inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[10px]',
            isNarutoTheme || isItachiTheme || isKakashiTheme
              ? 'border-black/30 bg-black/25 text-white'
              : 'border-border bg-surface text-muted',
          )}
        >
          <Command className="h-2.5 w-2.5" />K
        </kbd>
      </button>

      {/* Right: Settings, Theme + Window Controls */}
      <div className="no-drag flex items-center gap-1">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings & Backups"
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-elevated hover:text-foreground cursor-pointer"
        >
          <Settings className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-elevated hover:text-foreground cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </button>

        {isElectron && (
          <div className="ml-1 flex items-center border-l border-border pl-1">
            <button
              type="button"
              onClick={() => window.workbench?.window.minimize()}
              className="flex h-7 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground cursor-pointer"
              aria-label="Minimize"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => window.workbench?.window.maximize()}
              className="flex h-7 w-8 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground cursor-pointer"
              aria-label="Maximize"
            >
              {isMaximized ? (
                <Minimize2 className="h-3 w-3" />
              ) : (
                <Maximize2 className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => window.workbench?.window.close()}
              className={cn(
                'flex h-7 w-8 items-center justify-center rounded-md text-muted hover:bg-red-500/20 hover:text-red-400 cursor-pointer',
              )}
              aria-label="Close"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
