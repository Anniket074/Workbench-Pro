import { useMemo, useState } from 'react'
import { ArrowLeft, Eye, Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { WorkspaceNote } from '@/types/workspace'

interface NotesViewProps {
  readonly notes: WorkspaceNote[]
  readonly selectedNoteId: string | null
  readonly onSelectNote: (id: string) => void
  readonly onAddNote: () => void
  readonly onUpdateNote: (id: string, patch: Partial<WorkspaceNote>) => void
  readonly onDeleteNote: (id: string) => void
}

function renderSimpleMarkdown(md: string) {
  const lines = md.split('\n')
  return lines.map((line, i) => {
    if (line.startsWith('### ')) {
      return (
        <h3 key={i} className="mt-4 mb-1.5 text-base font-semibold text-foreground">
          {line.slice(4)}
        </h3>
      )
    }
    if (line.startsWith('## ')) {
      return (
        <h2 key={i} className="mt-5 mb-2 text-lg font-semibold text-foreground">
          {line.slice(3)}
        </h2>
      )
    }
    if (line.startsWith('# ')) {
      return (
        <h1 key={i} className="mt-2 mb-3 text-2xl font-semibold tracking-tight text-foreground">
          {line.slice(2)}
        </h1>
      )
    }
    if (line.startsWith('- ')) {
      return (
        <li key={i} className="ml-5 list-disc text-sm leading-relaxed text-foreground/90">
          {line.slice(2)}
        </li>
      )
    }
    if (!line.trim()) {
      return <div key={i} className="h-3" />
    }
    return (
      <p key={i} className="text-sm leading-relaxed text-foreground/90">
        {line}
      </p>
    )
  })
}

export function NotesView({
  notes,
  selectedNoteId,
  onSelectNote,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}: NotesViewProps) {
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState(false)
  const [mobilePane, setMobilePane] = useState<'list' | 'editor'>('editor')

  const sortedNotes = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...notes]
      .filter((n) => {
        if (!q) return true
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      })
  }, [notes, query])

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) ?? sortedNotes[0] ?? null

  const wordCount = activeNote
    ? activeNote.content.trim().split(/\s+/).filter(Boolean).length
    : 0

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      {/* Left Note List (hidden on mobile when editing a note) */}
      <div
        className={cn(
          'w-full md:w-72 shrink-0 flex-col border-b md:border-b-0 md:border-r border-border bg-surface/50',
          mobilePane === 'list' ? 'flex flex-1 md:flex-initial' : 'hidden md:flex',
        )}
      >
        <div className="space-y-2.5 border-b border-border p-3.5">
          <div className="flex items-center justify-between">
            <h1 className="text-sm font-semibold text-foreground">Notes &amp; Docs</h1>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                onAddNote()
                setMobilePane('editor')
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </Button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes..."
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {sortedNotes.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted">No notes found.</p>
          ) : (
            sortedNotes.map((note) => {
              const selected = activeNote?.id === note.id
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => {
                    onSelectNote(note.id)
                    setMobilePane('editor')
                  }}
                  className={cn(
                    'flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer',
                    selected
                      ? 'bg-surface-elevated text-foreground'
                      : 'text-muted hover:bg-surface-elevated/60 hover:text-foreground',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {note.title || 'Untitled Note'}
                    </span>
                    {note.pinned && <Pin className="h-3 w-3 shrink-0 text-accent" />}
                  </div>
                  <span className="mt-1 line-clamp-1 text-xs text-muted">
                    {note.content.replace(/[#*`]/g, '').trim() || 'Empty note'}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Right Editor (full width on mobile when editing) */}
      <div
        className={cn(
          'min-w-0 flex-1 flex-col bg-background',
          mobilePane === 'editor' ? 'flex' : 'hidden md:flex',
        )}
      >
        {activeNote ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 sm:px-6 py-2.5">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="md:hidden px-2"
                  onClick={() => setMobilePane('list')}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Notes
                </Button>
                <div className="flex items-center gap-2 font-mono text-[11px] text-muted tabular-nums">
                  <span>{wordCount}w</span>
                  <span className="hidden sm:inline">&middot;</span>
                  <span className="hidden sm:inline">
                    Updated{' '}
                    {new Intl.DateTimeFormat('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    }).format(new Date(activeNote.updatedAt))}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant={activeNote.pinned ? 'secondary' : 'ghost'}
                  onClick={() =>
                    onUpdateNote(activeNote.id, { pinned: !activeNote.pinned })
                  }
                  title="Pin note"
                >
                  <Pin className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {activeNote.pinned ? 'Pinned' : 'Pin'}
                  </span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPreview((p) => !p)}
                >
                  {preview ? (
                    <>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onDeleteNote(activeNote.id)}
                  className="hover:text-red-400"
                  title="Delete note"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex flex-1 flex-col overflow-y-auto px-4 sm:px-8 py-4 sm:py-6">
              <div className="mx-auto flex w-full max-w-[68ch] flex-1 flex-col space-y-3">
                <input
                  value={activeNote.title}
                  onChange={(e) =>
                    onUpdateNote(activeNote.id, { title: e.target.value })
                  }
                  placeholder="Note title..."
                  className="w-full bg-transparent text-xl sm:text-2xl font-semibold tracking-tight text-foreground placeholder:text-muted/50 focus:outline-none"
                />

                {preview ? (
                  <div className="pt-2">{renderSimpleMarkdown(activeNote.content)}</div>
                ) : (
                  <textarea
                    value={activeNote.content}
                    onChange={(e) =>
                      onUpdateNote(activeNote.id, { content: e.target.value })
                    }
                    placeholder="Start writing in Markdown..."
                    className="min-h-[320px] flex-1 w-full resize-none bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted/50 focus:outline-none"
                  />
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <p className="text-sm text-muted">Select a note or create a new one.</p>
            <Button
              size="sm"
              className="mt-3"
              onClick={() => {
                onAddNote()
                setMobilePane('editor')
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Create Note
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
