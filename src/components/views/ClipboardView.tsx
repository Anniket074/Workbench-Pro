import { useMemo, useState } from 'react'
import { Check, ClipboardCopy, Pin, Plus, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { ClipboardEntry, SnippetItem } from '@/types/workspace'

interface ClipboardViewProps {
  readonly history: ClipboardEntry[]
  readonly snippets: SnippetItem[]
  readonly onCopyText: (text: string) => Promise<void>
  readonly onTogglePin: (id: string) => void
  readonly onDeleteEntry: (id: string) => void
  readonly onClearUnpinned: () => void
  readonly onAddSnippet: (title: string, content: string, category: string) => void
  readonly onDeleteSnippet: (id: string) => void
}

export function ClipboardView({
  history,
  snippets,
  onCopyText,
  onTogglePin,
  onDeleteEntry,
  onClearUnpinned,
  onAddSnippet,
  onDeleteSnippet,
}: ClipboardViewProps) {
  const [query, setQuery] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [snipTitle, setSnipTitle] = useState('')
  const [snipCategory, setSnipCategory] = useState('Templates')
  const [snipContent, setSnipContent] = useState('')

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? history.filter((h) => h.text.toLowerCase().includes(q))
      : history
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned))
  }, [history, query])

  const filteredSnippets = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return snippets
    return snippets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q),
    )
  }, [snippets, query])

  async function handleCopy(id: string, text: string) {
    await onCopyText(text)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1400)
  }

  function handleCreateSnippet(e: React.FormEvent) {
    e.preventDefault()
    if (!snipTitle.trim() || !snipContent.trim()) return
    onAddSnippet(snipTitle, snipContent, snipCategory)
    setSnipTitle('')
    setSnipContent('')
    setDialogOpen(false)
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Clipboard &amp; Snippets
          </h1>
          <p className="text-xs text-muted">
            Automatic local clipboard history and reusable text templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clipboard or snippets..."
              className="h-8 pl-8 text-xs"
            />
          </div>
          <Button variant="outline" size="sm" onClick={onClearUnpinned}>
            Clear Unpinned
          </Button>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New Snippet
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Clipboard History */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Recent Clipboard History
            </h2>
            <span className="font-mono text-xs text-muted tabular-nums">
              {filteredHistory.length} items
            </span>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-12 text-center text-xs text-muted">
              Copy text anywhere on your PC while Workbench is running to capture it here.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 transition-colors hover:border-accent/40"
                >
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.text)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                    title="Click to copy"
                  >
                    <pre className="line-clamp-3 whitespace-pre-wrap break-words font-mono text-xs text-foreground">
                      {item.text}
                    </pre>
                    <span className="mt-1.5 block font-mono text-[10px] text-muted">
                      {new Intl.DateTimeFormat('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      }).format(new Date(item.copiedAt))}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleCopy(item.id, item.text)}
                      title="Copy"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-accent" />
                      ) : (
                        <ClipboardCopy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onTogglePin(item.id)}
                      title={item.pinned ? 'Unpin' : 'Pin'}
                      className={item.pinned ? 'text-accent' : undefined}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDeleteEntry(item.id)}
                      className="opacity-0 group-hover:opacity-100 hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Snippets */}
        <section className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Saved Snippets</h2>
            <span className="font-mono text-xs text-muted tabular-nums">
              {filteredSnippets.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {filteredSnippets.map((snip) => (
              <div
                key={snip.id}
                className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="truncate text-sm font-medium text-foreground">
                      {snip.title}
                    </span>
                    <Badge variant="muted">{snip.category}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleCopy(snip.id, snip.content)}
                    >
                      {copiedId === snip.id ? (
                        <>
                          <Check className="h-3 w-3 text-accent" />
                          Copied
                        </>
                      ) : (
                        <>
                          <ClipboardCopy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDeleteSnippet(snip.id)}
                      className="opacity-0 group-hover:opacity-100 hover:text-red-400"
                      title="Delete snippet"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <pre className="mt-2.5 line-clamp-4 whitespace-pre-wrap rounded-lg border border-border bg-background/60 p-2.5 font-mono text-xs text-muted">
                  {snip.content}
                </pre>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Reusable Snippet</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateSnippet} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Title</label>
                <Input
                  autoFocus
                  required
                  value={snipTitle}
                  onChange={(e) => setSnipTitle(e.target.value)}
                  placeholder="e.g. Bug Report Template"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Category</label>
                <Input
                  value={snipCategory}
                  onChange={(e) => setSnipCategory(e.target.value)}
                  placeholder="Templates"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">Content</label>
              <textarea
                required
                rows={5}
                value={snipContent}
                onChange={(e) => setSnipContent(e.target.value)}
                placeholder="Paste your template, prompt, or command..."
                className="w-full rounded-lg border border-border bg-surface p-3 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Snippet</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
