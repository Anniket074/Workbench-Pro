import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Folder,
  Globe,
  Play,
  Plus,
  Terminal,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type {
  HabitItem,
  LauncherItem,
  PlannerBlock,
  WorkspaceNote,
  WorkspaceProject,
  WorkspaceSection,
  WorkspaceTask,
} from '@/types/workspace'

interface OverviewViewProps {
  readonly userName: string
  readonly tasks: WorkspaceTask[]
  readonly projects: WorkspaceProject[]
  readonly notes: WorkspaceNote[]
  readonly plannerBlocks: PlannerBlock[]
  readonly launcherItems: LauncherItem[]
  readonly habits: HabitItem[]
  readonly scratchpad: string
  readonly focusSecondsLeft: number
  readonly focusRunning: boolean
  readonly onToggleFocus: () => void
  readonly onToggleHabitToday: (id: string, dateStr: string) => void
  readonly onUpdateScratchpad: (value: string) => void
  readonly onToggleTaskDone: (task: WorkspaceTask) => void
  readonly onNavigate: (section: WorkspaceSection) => void
  readonly onOpenNewTask: () => void
  readonly onLaunchItem: (item: LauncherItem) => void
}

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function OverviewView({
  userName,
  tasks,
  projects,
  notes,
  plannerBlocks,
  launcherItems,
  habits,
  scratchpad,
  focusSecondsLeft,
  focusRunning,
  onToggleFocus,
  onToggleHabitToday,
  onUpdateScratchpad,
  onToggleTaskDone,
  onNavigate,
  onOpenNewTask,
  onLaunchItem,
}: OverviewViewProps) {
  const today = new Date().toISOString().slice(0, 10)
  const openTasks = tasks.filter((t) => t.status !== 'done')
  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress')
  const doneTasks = tasks.filter((t) => t.status === 'done')
  const todayBlocks = plannerBlocks
    .filter((b) => b.date === today)
    .sort((a, b) => a.startHour - b.startHour)

  const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]))

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date())

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-muted">
            {dateLabel}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {userName ? `Welcome back, ${userName}` : 'Workspace Overview'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onNavigate('notes')}>
            Open Notes ({notes.length})
          </Button>
          <Button size="sm" onClick={onOpenNewTask}>
            <Plus className="h-3.5 w-3.5" />
            New Task
          </Button>
        </div>
      </div>

      {/* Asymmetric 12-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 Columns: Active Work + Schedule */}
        <div className="space-y-6 lg:col-span-8">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-muted">Open Tasks</span>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
                {openTasks.length}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-muted">In Progress</span>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-accent">
                {inProgressTasks.length}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-muted">Completed</span>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
                {doneTasks.length}
              </div>
            </div>
          </div>

          {/* Active Tasks */}
          <section className="wb-scroll-card rounded-xl border border-border bg-surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Priority Queue</h2>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent cursor-pointer"
              >
                View board
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {openTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border py-8 text-center">
                <p className="text-sm text-muted">No open tasks right now.</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={onOpenNewTask}>
                  <Plus className="h-3.5 w-3.5" />
                  Add your first task
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {openTasks.slice(0, 6).map((task) => {
                  const proj = projectMap[task.projectId]
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleTaskDone(task)}
                          className="text-muted hover:text-accent cursor-pointer"
                          title="Mark complete"
                        >
                          {task.status === 'done' ? (
                            <CheckCircle2 className="h-4 w-4 text-accent" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <span className="truncate text-sm text-foreground">{task.title}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {proj && (
                          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-muted">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: proj.color }}
                            />
                            {proj.name}
                          </span>
                        )}
                        <Badge
                          variant={
                            task.priority === 'high'
                              ? 'danger'
                              : task.priority === 'medium'
                                ? 'warning'
                                : 'muted'
                          }
                        >
                          {task.priority}
                        </Badge>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Today's Time Blocks */}
          <section className="wb-scroll-card rounded-xl border border-border bg-surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Today&apos;s Schedule</h2>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent cursor-pointer"
              >
                Open planner
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {todayBlocks.length === 0 ? (
              <p className="text-xs text-muted">
                No time blocks scheduled for today. Open Planner to block your day.
              </p>
            ) : (
              <div className="space-y-2">
                {todayBlocks.map((block) => (
                  <div
                    key={block.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs tabular-nums text-muted">
                        {String(block.startHour).padStart(2, '0')}:00
                      </span>
                      <span
                        className={cn(
                          'text-sm',
                          block.completed
                            ? 'text-muted line-through'
                            : 'text-foreground',
                        )}
                      >
                        {block.title}
                      </span>
                    </div>
                    <Badge variant="muted" className="font-mono">
                      {block.durationHours}h
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 Columns: Focus Timer, Daily Habits, Scratchpad, Quick Launch */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-medium text-muted">
                <Clock className="h-3.5 w-3.5 text-accent" />
                Focus Timer
              </span>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs text-muted hover:text-foreground cursor-pointer"
              >
                Configure
              </button>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="font-mono text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                {formatTimer(focusSecondsLeft)}
              </span>
              <Button
                size="sm"
                variant={focusRunning ? 'secondary' : 'default'}
                onClick={onToggleFocus}
              >
                <Play className="h-3.5 w-3.5" />
                {focusRunning ? 'Pause' : 'Start'}
              </Button>
            </div>
          </section>

          {/* Daily Habits */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Daily Habits</h2>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs text-muted hover:text-accent cursor-pointer"
              >
                Manage
              </button>
            </div>
            {habits.length === 0 ? (
              <p className="text-xs text-muted">No habits configured yet.</p>
            ) : (
              <div className="space-y-2">
                {habits.map((h) => {
                  const doneToday = h.completedDates.includes(today)
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onToggleHabitToday(h.id, today)}
                      className="flex w-full items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2 text-left text-xs transition-colors hover:border-accent/40 cursor-pointer"
                    >
                      <span
                        className={cn(
                          'font-medium',
                          doneToday ? 'text-muted line-through' : 'text-foreground',
                        )}
                      >
                        {h.name}
                      </span>
                      <span
                        className={cn(
                          'flex h-4 w-4 items-center justify-center rounded border',
                          doneToday
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-border',
                        )}
                      >
                        {doneToday && <Check className="h-2.5 w-2.5" />}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Quick Scratchpad</h2>
              <span className="font-mono text-[10px] text-muted">Auto-saved</span>
            </div>
            <textarea
              value={scratchpad}
              onChange={(e) => onUpdateScratchpad(e.target.value)}
              rows={4}
              placeholder="Jot down quick thoughts, links, or reminders..."
              className="w-full resize-none rounded-lg border border-border bg-background/70 p-3 text-sm leading-relaxed text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/50"
            />
          </section>

          <section className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Quick Launch</h2>
              <button
                type="button"
                onClick={() => onNavigate('launcher')}
                className="text-xs text-muted hover:text-accent cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="space-y-1.5">
              {launcherItems.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onLaunchItem(item)}
                  className="flex w-full items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-accent/40 hover:bg-surface-elevated cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.kind === 'folder' ? (
                      <Folder className="h-3.5 w-3.5 shrink-0 text-accent" />
                    ) : item.kind === 'url' ? (
                      <Globe className="h-3.5 w-3.5 shrink-0 text-accent" />
                    ) : (
                      <Terminal className="h-3.5 w-3.5 shrink-0 text-accent" />
                    )}
                    <span className="truncate font-medium">{item.name}</span>
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-muted" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
