import { Command } from 'cmdk'
import {
  CalendarClock,
  ClipboardList,
  FileText,
  Folder,
  FolderKanban,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Network,
  Plus,
  Rocket,
  Search,
  Settings,
  Terminal,
  Video,
} from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import type {
  LauncherItem,
  WorkspaceNote,
  WorkspaceSection,
  WorkspaceTask,
} from '@/types/workspace'

interface CommandPaletteProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly tasks: WorkspaceTask[]
  readonly notes: WorkspaceNote[]
  readonly launcherItems: LauncherItem[]
  readonly onNavigate: (section: WorkspaceSection) => void
  readonly onSelectNote: (noteId: string) => void
  readonly onCreateTaskQuick: () => void
  readonly onCreateNoteQuick: () => void
  readonly onLaunchItem: (item: LauncherItem) => void
  readonly onToggleTheme: () => void
  readonly onOpenSettings: () => void
}

export function CommandPalette({
  open,
  onOpenChange,
  tasks,
  notes,
  launcherItems,
  onNavigate,
  onSelectNote,
  onCreateTaskQuick,
  onCreateNoteQuick,
  onLaunchItem,
  onToggleTheme,
  onOpenSettings,
}: CommandPaletteProps) {
  function runAndClose(fn: () => void) {
    fn()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="max-w-xl overflow-hidden p-0">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <Command className="flex flex-col bg-surface text-foreground">
          <div className="flex items-center border-b border-border px-3.5">
            <Search className="mr-2.5 h-4 w-4 shrink-0 text-muted" />
            <Command.Input
              autoFocus
              placeholder="Type a command, note, task, or app..."
              className="h-11 w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
            />
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-xs text-muted">
              No matching commands or items found.
            </Command.Empty>

            <Command.Group
              heading="Quick Actions"
              className="px-1.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted"
            >
              <Command.Item
                onSelect={() => runAndClose(onCreateTaskQuick)}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <Plus className="h-4 w-4 text-accent" />
                <span>New Task</span>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(onCreateNoteQuick)}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <FileText className="h-4 w-4 text-accent" />
                <span>New Note</span>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(onToggleTheme)}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <Moon className="h-4 w-4 text-muted" />
                <span>Toggle Light / Dark Theme</span>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(onOpenSettings)}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <Settings className="h-4 w-4 text-muted" />
                <span>Open Settings &amp; Backups</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Navigation"
              className="mt-1 px-1.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted"
            >
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('overview'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="h-4 w-4 text-muted" />
                  Overview
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+1</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('tasks'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanban className="h-4 w-4 text-muted" />
                  Tasks &amp; Board
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+2</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('notes'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-muted" />
                  Notes &amp; Docs
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+3</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('planner'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <CalendarClock className="h-4 w-4 text-muted" />
                  Planner, Focus &amp; Habits
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+4</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('youtube'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <Video className="h-4 w-4 text-muted" />
                  YouTube Studio
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+5</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('student'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <GraduationCap className="h-4 w-4 text-muted" />
                  Student Hub
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+6</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('mindmap'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <Network className="h-4 w-4 text-muted" />
                  Graphs &amp; Mind Maps
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+7</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('clipboard'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardList className="h-4 w-4 text-muted" />
                  Clipboard &amp; Snippets
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+8</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => runAndClose(() => onNavigate('launcher'))}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
              >
                <span className="flex items-center gap-2.5">
                  <Rocket className="h-4 w-4 text-muted" />
                  Quick Launcher
                </span>
                <kbd className="font-mono text-[10px] text-muted">Ctrl+9</kbd>
              </Command.Item>
            </Command.Group>

            {launcherItems.length > 0 && (
              <Command.Group
                heading="Launch on PC"
                className="mt-1 px-1.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted"
              >
                {launcherItems.map((item) => (
                  <Command.Item
                    key={item.id}
                    onSelect={() => runAndClose(() => onLaunchItem(item))}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.kind === 'folder' ? (
                        <Folder className="h-4 w-4 text-accent" />
                      ) : item.kind === 'url' ? (
                        <Globe className="h-4 w-4 text-accent" />
                      ) : (
                        <Terminal className="h-4 w-4 text-accent" />
                      )}
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-muted">{item.kind}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {notes.length > 0 && (
              <Command.Group
                heading="Notes"
                className="mt-1 px-1.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted"
              >
                {notes.map((note) => (
                  <Command.Item
                    key={note.id}
                    onSelect={() =>
                      runAndClose(() => {
                        onSelectNote(note.id)
                        onNavigate('notes')
                      })
                    }
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
                  >
                    <FileText className="h-4 w-4 text-muted" />
                    <span className="truncate">{note.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {tasks.length > 0 && (
              <Command.Group
                heading="Tasks"
                className="mt-1 px-1.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted"
              >
                {tasks.slice(0, 8).map((task) => (
                  <Command.Item
                    key={task.id}
                    onSelect={() => runAndClose(() => onNavigate('tasks'))}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground aria-selected:bg-surface-elevated"
                  >
                    <span className="truncate">{task.title}</span>
                    <span className="font-mono text-[10px] text-muted">
                      {task.status.replace('_', ' ')}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
