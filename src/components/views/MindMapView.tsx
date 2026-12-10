import { useMemo, useState } from 'react'
import { BarChart3, Network } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { WorkspaceData, WorkspaceSection } from '@/types/workspace'

interface MindMapViewProps {
  readonly data: WorkspaceData
  readonly onNavigate: (section: WorkspaceSection) => void
}

interface RadialBranch {
  id: string
  label: string
  color: string
  target: WorkspaceSection
  children: Array<{ id: string; label: string; sub?: string }>
}

function RadialMindMapSvg({
  centerLabel,
  branches,
  onSelectSection,
}: {
  centerLabel: string
  branches: RadialBranch[]
  onSelectSection: (section: WorkspaceSection) => void
}) {
  const cx = 480
  const cy = 320
  const branchRadius = 155
  const leafRadius = 275

  return (
    <div className="w-full overflow-hidden rounded-xl border border-border bg-background/70 p-2">
      <svg
        viewBox="0 0 960 640"
        preserveAspectRatio="xMidYMid meet"
        className="mx-auto h-auto max-h-[460px] w-full select-none"
      >
        {/* Edges from Center -> Branches -> Leaves */}
        {branches.map((branch, bIdx) => {
          const angle =
            (bIdx / Math.max(1, branches.length)) * Math.PI * 2 - Math.PI / 2
          const bx = cx + Math.cos(angle) * branchRadius
          const by = cy + Math.sin(angle) * branchRadius
          const leaves = branch.children.slice(0, 6)
          const spread = 0.65

          return (
            <g key={branch.id}>
              <path
                d={`M ${cx} ${cy} Q ${(cx + bx) / 2} ${cy} ${bx} ${by}`}
                fill="none"
                stroke={branch.color}
                strokeOpacity={0.45}
                strokeWidth={2}
              />

              {leaves.map((leaf, lIdx) => {
                const offset =
                  leaves.length === 1
                    ? 0
                    : ((lIdx / (leaves.length - 1)) - 0.5) * spread
                const lAngle = angle + offset
                const lx = cx + Math.cos(lAngle) * leafRadius
                const ly = cy + Math.sin(lAngle) * leafRadius
                return (
                  <g
                    key={leaf.id}
                    onClick={() => onSelectSection(branch.target)}
                    className="cursor-pointer"
                  >
                    <line
                      x1={bx}
                      y1={by}
                      x2={lx}
                      y2={ly}
                      stroke={branch.color}
                      strokeOpacity={0.28}
                      strokeWidth={1.25}
                    />
                    <rect
                      x={lx - 66}
                      y={ly - 14}
                      width={132}
                      height={28}
                      rx={8}
                      fill="var(--wb-surface)"
                      stroke={branch.color}
                      strokeOpacity={0.45}
                      strokeWidth={1}
                    />
                    <text
                      x={lx}
                      y={ly + 4}
                      textAnchor="middle"
                      fill="var(--wb-fg)"
                      fontSize={10.5}
                      fontFamily="Geist Sans, sans-serif"
                    >
                      {leaf.label.length > 18
                        ? `${leaf.label.slice(0, 17)}…`
                        : leaf.label}
                    </text>
                  </g>
                )
              })}

              {/* Branch Node */}
              <g
                onClick={() => onSelectSection(branch.target)}
                className="cursor-pointer"
              >
                <rect
                  x={bx - 64}
                  y={by - 18}
                  width={128}
                  height={36}
                  rx={10}
                  fill="var(--wb-surface-elevated)"
                  stroke={branch.color}
                  strokeWidth={1.5}
                />
                <text
                  x={bx}
                  y={by + 4}
                  textAnchor="middle"
                  fill="var(--wb-fg)"
                  fontSize={11.5}
                  fontWeight={600}
                >
                  {branch.label} ({branch.children.length})
                </text>
              </g>
            </g>
          )
        })}

        {/* Center Root Node */}
        <g>
          <circle
            cx={cx}
            cy={cy}
            r={48}
            fill="var(--wb-accent)"
            fillOpacity={0.16}
            stroke="var(--wb-accent)"
            strokeWidth={2}
          />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill="var(--wb-fg)"
            fontSize={13}
            fontWeight={700}
          >
            {centerLabel}
          </text>
        </g>
      </svg>
    </div>
  )
}

export function MindMapView({ data, onNavigate }: MindMapViewProps) {
  const [tab, setTab] = useState<'graphs' | 'all-map' | 'task-map'>('graphs')

  const taskStats = useMemo(() => {
    const total = data.tasks.length
    const backlog = data.tasks.filter((t) => t.status === 'backlog').length
    const inProgress = data.tasks.filter((t) => t.status === 'in_progress').length
    const review = data.tasks.filter((t) => t.status === 'review').length
    const done = data.tasks.filter((t) => t.status === 'done').length
    const high = data.tasks.filter((t) => t.priority === 'high').length
    const medium = data.tasks.filter((t) => t.priority === 'medium').length
    const low = data.tasks.filter((t) => t.priority === 'low').length
    return { total, backlog, inProgress, review, done, high, medium, low }
  }, [data.tasks])

  const allWorkBranches: RadialBranch[] = useMemo(
    () => [
      {
        id: 'b-tasks',
        label: 'Tasks',
        color: '#14B8A6',
        target: 'tasks',
        children: data.tasks.map((t) => ({ id: t.id, label: t.title })),
      },
      {
        id: 'b-yt',
        label: 'YouTube',
        color: '#F59E0B',
        target: 'youtube',
        children: data.youtubeVideos.map((v) => ({ id: v.id, label: v.title })),
      },
      {
        id: 'b-student',
        label: 'Student',
        color: '#3B82F6',
        target: 'student',
        children: [
          ...data.studentCourses.map((c) => ({ id: c.id, label: `${c.code} ${c.name}` })),
          ...data.studentAssignments.map((a) => ({ id: a.id, label: a.title })),
        ],
      },
      {
        id: 'b-notes',
        label: 'Notes',
        color: '#10B981',
        target: 'notes',
        children: data.notes.map((n) => ({ id: n.id, label: n.title })),
      },
    ],
    [data],
  )

  const taskProjectBranches: RadialBranch[] = useMemo(
    () =>
      data.projects.map((proj) => ({
        id: proj.id,
        label: proj.name,
        color: proj.color,
        target: 'tasks',
        children: data.tasks
          .filter((t) => t.projectId === proj.id)
          .map((t) => ({ id: t.id, label: t.title })),
      })),
    [data.projects, data.tasks],
  )

  const totalFocusMins = data.focusSessions.reduce((s, f) => s + f.minutes, 0)

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground">
            <Network className="h-5 w-5 text-accent" />
            Graphs &amp; Mind Maps
          </h1>
          <p className="text-xs text-muted">
            Visual task analytics, all-work mind map, and project-to-task dependency map.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'graphs', label: 'Task & Work Graphs' },
              { id: 'all-map', label: 'Mind Map: All Work' },
              { id: 'task-map', label: 'Mind Map: Tasks' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                tab === t.id
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : 'border-border bg-surface text-muted hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Graphs Tab */}
      {tab === 'graphs' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Task Status Distribution */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BarChart3 className="h-4 w-4 text-accent" />
                Task Status Breakdown
              </h2>
              <span className="font-mono text-xs text-muted">
                {taskStats.total} total
              </span>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Backlog', count: taskStats.backlog, color: '#64748B' },
                { label: 'In Progress', count: taskStats.inProgress, color: '#14B8A6' },
                { label: 'Review', count: taskStats.review, color: '#F59E0B' },
                { label: 'Done', count: taskStats.done, color: '#10B981' },
              ].map((row) => {
                const pct =
                  taskStats.total === 0
                    ? 0
                    : Math.round((row.count / taskStats.total) * 100)
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-foreground">{row.label}</span>
                      <span className="font-mono text-muted tabular-nums">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-background">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Priority & Project Load */}
          <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              Workload by Project
            </h2>
            <div className="space-y-3">
              {data.projects.map((p) => {
                const count = data.tasks.filter((t) => t.projectId === p.id).length
                const pct =
                  taskStats.total === 0
                    ? 0
                    : Math.round((count / taskStats.total) * 100)
                return (
                  <div key={p.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-foreground">{p.name}</span>
                      <span className="font-mono text-muted tabular-nums">
                        {count} tasks ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-background">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: p.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Cross-Workspace Pulse */}
          <section className="rounded-xl border border-border bg-surface p-5 lg:col-span-2">
            <h2 className="mb-4 text-sm font-semibold text-foreground">
              Workspace Snapshot
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-border bg-background/60 p-3.5">
                <div className="text-xs text-muted">High Priority Tasks</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {taskStats.high}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-3.5">
                <div className="text-xs text-muted">YouTube Ideas</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-accent tabular-nums">
                  {data.youtubeVideos.length}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-3.5">
                <div className="text-xs text-muted">Courses Tracked</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {data.studentCourses.length}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-3.5">
                <div className="text-xs text-muted">Focus Logged</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {totalFocusMins}m
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Mind Map: All Work */}
      {tab === 'all-map' && (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Tap any branch or node to jump directly to that workspace module.
          </p>
          <RadialMindMapSvg
            centerLabel="Workbench Pro"
            branches={allWorkBranches}
            onSelectSection={onNavigate}
          />
        </div>
      )}

      {/* Mind Map: Tasks & Projects */}
      {tab === 'task-map' && (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Every project and its tasks mapped radially. Tap any node to open the Tasks board.
          </p>
          <RadialMindMapSvg
            centerLabel="All Tasks"
            branches={taskProjectBranches}
            onSelectSection={onNavigate}
          />
        </div>
      )}
    </div>
  )
}
