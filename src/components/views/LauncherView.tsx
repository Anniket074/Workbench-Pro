import { useState } from 'react'
import {
  Code2,
  ExternalLink,
  File,
  Folder,
  FolderOpen,
  FolderSearch,
  Globe,
  Plus,
  Terminal,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { DirEntry, LauncherItem, LauncherKind } from '@/types/workspace'

interface LauncherViewProps {
  readonly items: LauncherItem[]
  readonly onAddItem: (item: Omit<LauncherItem, 'id'>) => void
  readonly onDeleteItem: (id: string) => void
  readonly onLaunchItem: (item: LauncherItem) => Promise<{ ok: boolean; error?: string }>
}

export function LauncherView({
  items,
  onAddItem,
  onDeleteItem,
  onLaunchItem,
}: LauncherViewProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [kind, setKind] = useState<LauncherKind>('folder')
  const [group, setGroup] = useState('Local Folders')
  const [statusError, setStatusError] = useState<string | null>(null)

  // Folder Inspector state
  const [inspectedPath, setInspectedPath] = useState<string | null>(null)
  const [inspectedEntries, setInspectedEntries] = useState<DirEntry[]>([])

  async function handleBrowseFolder() {
    const picked = await window.workbench?.dialog.pickFolder()
    if (picked) {
      setKind('folder')
      setTarget(picked)
      if (!name) setName(picked.split(/[/\\]/).filter(Boolean).pop() ?? 'Folder')
    }
  }

  async function handleBrowseFile() {
    const picked = await window.workbench?.dialog.pickFile()
    if (picked) {
      setKind(picked.toLowerCase().endsWith('.exe') ? 'app' : 'file')
      setTarget(picked)
      if (!name) setName(picked.split(/[/\\]/).filter(Boolean).pop() ?? 'App')
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !target.trim()) return
    onAddItem({
      name: name.trim(),
      target: target.trim(),
      kind,
      group: group.trim() || 'Shortcuts',
    })
    setName('')
    setTarget('')
    setDialogOpen(false)
  }

  async function handleLaunch(item: LauncherItem) {
    setStatusError(null)
    const res = await onLaunchItem(item)
    if (!res.ok && res.error) {
      setStatusError(res.error)
    }
  }

  async function handleInspectFolder(dirPath: string) {
    setStatusError(null)
    if (!window.workbench?.fs) {
      setStatusError('Folder Inspector requires the desktop Electron app.')
      return
    }
    const res = await window.workbench.fs.listDir(dirPath)
    if (res.ok) {
      setInspectedPath(dirPath)
      setInspectedEntries(res.items)
    } else {
      setStatusError(res.error ?? 'Could not read folder.')
    }
  }

  async function handleOpenInApp(
    dirPath: string,
    appKind: 'vscode' | 'terminal' | 'explorer',
  ) {
    setStatusError(null)
    if (!window.workbench?.shell) return
    const res = await window.workbench.shell.openInApp(dirPath, appKind)
    if (!res.ok && res.error) setStatusError(res.error)
  }

  const groups = Array.from(new Set(items.map((i) => i.group)))

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Quick Launcher &amp; Project Inspector
          </h1>
          <p className="text-xs text-muted">
            Pin PC folders, apps, files, and URLs — inspect contents or open in VS Code &amp; Terminal.
          </p>
        </div>

        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add Shortcut
        </Button>
      </div>

      {statusError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {statusError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-14 text-center">
          <p className="text-sm text-muted">No pinned shortcuts yet.</p>
          <Button size="sm" className="mt-3" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Pin your first folder or app
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((grp) => (
            <section key={grp} className="space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-wider text-muted">
                {grp}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items
                  .filter((i) => i.group === grp)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => handleLaunch(item)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent">
                            {item.kind === 'folder' ? (
                              <Folder className="h-4 w-4" />
                            ) : item.kind === 'url' ? (
                              <Globe className="h-4 w-4" />
                            ) : item.kind === 'app' ? (
                              <Terminal className="h-4 w-4" />
                            ) : (
                              <File className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-foreground">
                              {item.name}
                            </div>
                            <div className="truncate font-mono text-[11px] text-muted">
                              {item.target}
                            </div>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <Badge variant="muted">{item.kind}</Badge>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            className="rounded p-1 text-muted opacity-0 group-hover:opacity-100 hover:text-red-400 cursor-pointer transition-opacity"
                            title="Remove"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {item.kind === 'folder' && (
                        <div className="flex items-center gap-1.5 border-t border-border pt-2.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => handleInspectFolder(item.target)}
                          >
                            <FolderSearch className="h-3 w-3" />
                            Inspect
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => handleOpenInApp(item.target, 'vscode')}
                          >
                            <Code2 className="h-3 w-3" />
                            VS Code
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => handleOpenInApp(item.target, 'terminal')}
                          >
                            <Terminal className="h-3 w-3" />
                            Terminal
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Folder Inspector Panel */}
      {inspectedPath && (
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Folder Inspector</h2>
              <p className="font-mono text-[11px] text-muted">{inspectedPath}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenInApp(inspectedPath, 'explorer')}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Explorer
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setInspectedPath(null)}
              >
                Close
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {inspectedEntries.map((entry) => (
              <button
                key={entry.path}
                type="button"
                onClick={() =>
                  entry.isDir
                    ? handleInspectFolder(entry.path)
                    : window.workbench?.shell.openPath(entry.path)
                }
                className="flex items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2 text-left text-xs hover:border-accent/40 cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  {entry.isDir ? (
                    <Folder className="h-3.5 w-3.5 shrink-0 text-accent" />
                  ) : (
                    <File className="h-3.5 w-3.5 shrink-0 text-muted" />
                  )}
                  <span className="truncate text-foreground">{entry.name}</span>
                </span>
                {!entry.isDir && (
                  <span className="font-mono text-[10px] text-muted">
                    {Math.max(1, Math.round(entry.size / 1024))}KB
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Launcher Shortcut</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleBrowseFolder}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Pick Folder
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleBrowseFile}
              >
                <File className="h-3.5 w-3.5" />
                Pick App / File
              </Button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">Label</label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. VS Code, Projects Folder, Linear"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">Path or URL</label>
              <Input
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="e.g. E:\WS or https://github.com"
                className="font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Type</label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as LauncherKind)}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-foreground"
                >
                  <option value="folder">Folder</option>
                  <option value="app">Application</option>
                  <option value="file">File</option>
                  <option value="url">Web URL</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Group</label>
                <Input
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  placeholder="Local Folders"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Shortcut</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
