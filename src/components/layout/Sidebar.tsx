import {
  CalendarClock,
  ClipboardList,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  Video,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { WorkspaceProject, WorkspaceSection } from '@/types/workspace'

interface SidebarProps {
  readonly activeSection: WorkspaceSection
  readonly collapsed: boolean
  readonly showYouTube: boolean
  readonly showStudent: boolean
  readonly isNarutoTheme?: boolean
  readonly isItachiTheme?: boolean
  readonly isKakashiTheme?: boolean
  readonly projects: WorkspaceProject[]
  readonly taskCountByProject: Record<string, number>
  readonly activeFocusRunning: boolean
  readonly onSelectSection: (section: WorkspaceSection) => void
  readonly onToggleCollapse: () => void
}

const NAV_ITEMS: Array<{
  id: WorkspaceSection
  label: string
  shortcut: string
  icon: typeof LayoutDashboard
}> = [
  { id: 'overview', label: 'Overview', shortcut: '1', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks & Board', shortcut: '2', icon: FolderKanban },
  { id: 'notes', label: 'Notes & Docs', shortcut: '3', icon: FileText },
  { id: 'planner', label: 'Planner & Focus', shortcut: '4', icon: CalendarClock },
  { id: 'youtube', label: 'YouTube Studio', shortcut: '5', icon: Video },
  { id: 'student', label: 'Student Hub', shortcut: '6', icon: GraduationCap },
  { id: 'mindmap', label: 'Graphs & Maps', shortcut: '7', icon: Network },
  { id: 'clipboard', label: 'Clipboard', shortcut: '8', icon: ClipboardList },
  { id: 'launcher', label: 'Quick Launcher', shortcut: '9', icon: Rocket },
]

export function Sidebar({
  activeSection,
  collapsed,
  showYouTube,
  showStudent,
  isNarutoTheme,
  isItachiTheme,
  isKakashiTheme,
  projects,
  taskCountByProject,
  activeFocusRunning,
  onSelectSection,
  onToggleCollapse,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        'hidden md:flex shrink-0 flex-col justify-between border-r border-border bg-surface transition-[width] duration-200 select-none',
        collapsed ? 'w-[60px]' : 'w-[228px]',
      )}
    >
      <div className="p-2.5 space-y-5">
        {/* Nav Header */}
        <div className="flex items-center justify-between px-1.5">
          {!collapsed && (
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Workspace
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-6 w-6 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground cursor-pointer ml-auto"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Primary Nav */}
        <nav className="space-y-1">
          {NAV_ITEMS.filter(
            (item) =>
              (item.id !== 'youtube' || showYouTube) &&
              (item.id !== 'student' || showStudent),
          ).map((item) => {
            const Icon = item.icon
            const active = activeSection === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-accent/12 text-accent'
                    : 'text-muted hover:bg-surface-elevated hover:text-foreground',
                )}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {active && isNarutoTheme ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ff6b00"
                      strokeWidth="2"
                      className="shrink-0"
                    >
                      <path
                        d="M21 3L14 15L9 10L21 3Z"
                        fill="rgba(255,107,0,0.25)"
                      />
                      <path d="M11.5 12.5L6 18" />
                      <circle cx="4.5" cy="19.5" r="2" />
                    </svg>
                  ) : active && isItachiTheme ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="1.8"
                      className="shrink-0"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <circle cx="12" cy="12" r="2.2" fill="#dc2626" />
                      <path d="M12 3c2 3 2 6 0 9M20 16.5c-3.5 0-6-1.5-8-4.5M4 16.5c1.5-3 4-4.5 8-4.5" />
                    </svg>
                  ) : active && isKakashiTheme ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2"
                      className="shrink-0"
                    >
                      <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="rgba(56,189,248,0.28)" />
                    </svg>
                  ) : (
                    <Icon className="h-4 w-4 shrink-0" />
                  )}
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && (
                  <span className="flex items-center gap-1.5">
                    {item.id === 'planner' && activeFocusRunning && (
                      <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                    )}
                    <kbd className="font-mono text-[10px] text-muted/60 group-hover:text-muted">
                      {item.shortcut}
                    </kbd>
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Projects List */}
        {!collapsed && (
          <div className="space-y-2 border-t border-border pt-4">
            <div className="px-2 font-mono text-[10px] uppercase tracking-wider text-muted">
              Projects
            </div>
            <div className="space-y-0.5">
              {projects.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onSelectSection('tasks')}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs text-muted hover:bg-surface-elevated hover:text-foreground cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: proj.color }}
                    />
                    <span className="truncate">{proj.name}</span>
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-muted/70">
                    {taskCountByProject[proj.id] ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Seal & Hint */}
      {!collapsed && (
        <div className="border-t border-border p-3 space-y-2.5">
          {isNarutoTheme && (
            <div className="flex justify-center py-1">
              <svg
                width="54"
                height="54"
                viewBox="0 0 100 100"
                fill="none"
                stroke="#f97316"
                strokeOpacity="0.65"
                strokeWidth="2"
              >
                <circle cx="50" cy="50" r="42" strokeDasharray="6 4" />
                <circle cx="50" cy="50" r="32" />
                <circle cx="50" cy="50" r="18" strokeDasharray="3 3" />
                <path d="M50 50 C50 45, 56 45, 56 50 C56 58, 44 58, 44 50 C44 40, 62 40, 62 50" strokeWidth="2.5" />
              </svg>
            </div>
          )}
          {isItachiTheme && (
            <div className="flex justify-center py-1">
              <svg
                width="52"
                height="52"
                viewBox="0 0 100 100"
                fill="none"
                stroke="#dc2626"
                strokeOpacity="0.75"
                strokeWidth="2.2"
              >
                <circle cx="50" cy="50" r="40" />
                <circle cx="50" cy="50" r="9" fill="#dc2626" fillOpacity="0.45" />
                <path d="M50 10 C62 28, 62 40, 50 50 M85 70 C65 70, 56 62, 50 50 M15 70 C24 52, 36 46, 50 50" />
              </svg>
            </div>
          )}
          {isKakashiTheme && (
            <div className="flex justify-center py-1">
              <svg
                width="52"
                height="52"
                viewBox="0 0 100 100"
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.75"
                strokeWidth="2.2"
              >
                <circle cx="50" cy="50" r="40" strokeDasharray="8 4" />
                <path d="M54 16L32 54h18l-4 30 22-38H50l4-30z" fill="rgba(56,189,248,0.18)" />
              </svg>
            </div>
          )}
          <div className="rounded-lg border border-border bg-background/60 px-2.5 py-2 text-[11px] text-muted">
            <kbd className="font-mono text-foreground">Ctrl+Shift+Space</kbd> global summon
          </div>
        </div>
      )}
    </aside>
  )
}
