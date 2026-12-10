import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type {
  TaskPriority,
  TaskStatus,
  WorkspaceProject,
  WorkspaceTask,
} from '@/types/workspace'

interface TasksViewProps {
  readonly tasks: WorkspaceTask[]
  readonly projects: WorkspaceProject[]
  readonly onAddTask: (input: {
    title: string
    description?: string
    priority?: TaskPriority
    status?: TaskStatus
    projectId?: string
  }) => void
  readonly onUpdateTask: (id: string, patch: Partial<WorkspaceTask>) => void
  readonly onDeleteTask: (id: string) => void
}

const COLUMNS: Array<{ id: TaskStatus; label: string }> = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
]

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  backlog: 'in_progress',
  in_progress: 'review',
  review: 'done',
  done: 'backlog',
}

export function TasksView({
  tasks,
  projects,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
}: TasksViewProps) {
  const [query, setQuery] = useState('')
  const [projectFilter, setProjectFilter] = useState<string>('all')
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  // New Task Form
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [status, setStatus] = useState<TaskStatus>('backlog')
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? 'proj-general')

  const projectMap = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, p])),
    [projects],
  )

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tasks.filter((t) => {
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      )
    })
  }, [tasks, projectFilter, query])

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    onAddTask({ title, description, priority, status, projectId })
    setTitle('')
    setDescription('')
    setPriority('medium')
    setStatus('backlog')
    setDialogOpen(false)
  }

  return (
    <div className="flex h-full flex-col p-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Tasks &amp; Board
          </h1>
          <p className="text-xs text-muted">
            Drag cards across columns or filter by project.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tasks..."
              className="pl-8 h-8 text-xs"
            />
          </div>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New Task
          </Button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.id)
          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedId) {
                  onUpdateTask(draggedId, { status: col.id })
                  setDraggedId(null)
                }
              }}
              className="wb-scroll-card flex min-h-[260px] flex-col rounded-xl border border-border bg-surface/60 p-3"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-foreground">{col.label}</span>
                <span className="rounded-md bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-muted">
                  {colTasks.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                {colTasks.map((task) => {
                  const proj = projectMap[task.projectId]
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={() => setDraggedId(task.id)}
                      onDragEnd={() => setDraggedId(null)}
                      className={cn(
                        'group rounded-lg border border-border bg-surface p-3 transition-colors hover:border-accent/40 cursor-grab active:cursor-grabbing',
                        draggedId === task.id && 'opacity-50',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-medium leading-snug text-foreground">
                          {task.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="opacity-0 group-hover:opacity-100 text-muted hover:text-red-400 cursor-pointer transition-opacity"
                          title="Delete task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {task.description && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-muted">
                          {task.description}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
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
                          {proj && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: proj.color }}
                              />
                              {proj.name}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTask(task.id, { status: NEXT_STATUS[task.status] })
                          }
                          title="Advance status"
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-muted hover:bg-surface-elevated hover:text-accent cursor-pointer"
                        >
                          Move
                          <ArrowRight className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Create Task Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Task</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">Title</label>
              <Input
                autoFocus
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to get done?"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Optional context or checklist..."
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/50"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-foreground"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-foreground"
                >
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Project</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-foreground"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Task</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
