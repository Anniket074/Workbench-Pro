import { useState } from 'react'
import {
  Check,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { AmbientSoundKind } from '@/lib/ambientAudio'
import type {
  FocusSessionRecord,
  HabitItem,
  PlannerBlock,
  SavedSong,
  WorkspaceTask,
} from '@/types/workspace'

interface PlannerViewProps {
  readonly blocks: PlannerBlock[]
  readonly focusSessions: FocusSessionRecord[]
  readonly habits: HabitItem[]
  readonly tasks: WorkspaceTask[]
  readonly savedSongs: SavedSong[]
  readonly focusSecondsLeft: number
  readonly focusMode: 'focus' | 'short' | 'long'
  readonly focusRunning: boolean
  readonly focusLabel: string
  readonly ambientKind: AmbientSoundKind
  readonly ambientVolume: number
  readonly isNarutoTheme?: boolean
  readonly isItachiTheme?: boolean
  readonly isKakashiTheme?: boolean
  readonly onChangeAmbientKind: (kind: AmbientSoundKind) => void
  readonly onChangeAmbientVolume: (vol: number) => void
  readonly onChangeFocusLabel: (label: string) => void
  readonly onSelectFocusMode: (mode: 'focus' | 'short' | 'long') => void
  readonly onToggleFocus: () => void
  readonly onResetFocus: () => void
  readonly onAddBlock: (block: Omit<PlannerBlock, 'id' | 'completed'>) => void
  readonly onToggleBlock: (id: string) => void
  readonly onDeleteBlock: (id: string) => void
  readonly onAddHabit: (name: string) => void
  readonly onToggleHabit: (id: string, dateStr: string) => void
  readonly onDeleteHabit: (id: string) => void
  readonly onAddSavedSong: (title: string, query: string, videoId?: string) => void
  readonly onDeleteSavedSong: (id: string) => void
}

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function getLast7Days() {
  const days: string[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

function extractYouTubeId(input: string): string | null {
  const m = input.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  )
  return m ? m[1] : null
}

export function PlannerView({
  blocks,
  focusSessions,
  habits,
  tasks,
  savedSongs,
  focusSecondsLeft,
  focusMode,
  focusRunning,
  focusLabel,
  ambientKind,
  ambientVolume,
  isNarutoTheme,
  isItachiTheme,
  isKakashiTheme,
  onChangeAmbientKind,
  onChangeAmbientVolume,
  onChangeFocusLabel,
  onSelectFocusMode,
  onToggleFocus,
  onResetFocus,
  onAddBlock,
  onToggleBlock,
  onDeleteBlock,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
  onAddSavedSong,
  onDeleteSavedSong,
}: PlannerViewProps) {
  const today = new Date().toISOString().slice(0, 10)
  const [selectedDate, setSelectedDate] = useState(today)
  const [blockTitle, setBlockTitle] = useState('')
  const [startHour, setStartHour] = useState(9)
  const [durationHours, setDurationHours] = useState(1)
  const [category, setCategory] = useState<PlannerBlock['category']>('deep-work')
  const [newHabitName, setNewHabitName] = useState('')

  // YouTube Music & Song Search state
  const [songQuery, setSongQuery] = useState('')
  const [searchingSong, setSearchingSong] = useState(false)
  const [songError, setSongError] = useState<string | null>(null)
  const [searchResults, setSearchResults] = useState<
    Array<{ videoId: string; title: string; uploader?: string }>
  >([])
  const [activeTrack, setActiveTrack] = useState<{
    title: string
    query: string
    videoId?: string
    audioUrl?: string
    embedUrl: string
  } | null>(null)

  const last7Days = getLast7Days()
  const dayBlocks = blocks
    .filter((b) => b.date === selectedDate)
    .sort((a, b) => a.startHour - b.startHour)

  const totalFocusMinutes = focusSessions.reduce((sum, s) => sum + s.minutes, 0)
  const completedTasksCount = tasks.filter((t) => t.status === 'done').length
  const completedBlocksCount = blocks.filter((b) => b.completed).length

  function handleAddBlock(e: React.FormEvent) {
    e.preventDefault()
    if (!blockTitle.trim()) return
    onAddBlock({
      title: blockTitle.trim(),
      date: selectedDate,
      startHour,
      durationHours,
      category,
    })
    setBlockTitle('')
  }

  function handleAddHabit(e: React.FormEvent) {
    e.preventDefault()
    if (!newHabitName.trim()) return
    onAddHabit(newHabitName)
    setNewHabitName('')
  }

  async function playVideoId(videoId: string, title: string, query: string) {
    onChangeAmbientKind('none')
    setSongError(null)
    let audioUrl: string | undefined

    const pipedHosts = [
      'https://pipedapi.kavin.rocks',
      'https://pipedapi.adminforge.de',
      'https://api.piped.private.coffee',
    ]
    for (const host of pipedHosts) {
      try {
        const res = await fetch(`${host}/streams/${videoId}`)
        if (res.ok) {
          const json = await res.json()
          const audio = (json?.audioStreams ?? [])
            .filter((s: { url?: string; mimeType?: string }) => s.url)
            .sort((a: { bitrate?: number }, b: { bitrate?: number }) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0]
          if (audio?.url) {
            audioUrl = audio.url
            break
          }
        }
      } catch {
        // Try next Piped host
      }
    }

    setActiveTrack({
      title,
      query,
      videoId,
      audioUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`,
    })
  }

  async function playSongFromQuery(queryOrUrl: string, knownTitle?: string, knownId?: string) {
    const q = queryOrUrl.trim()
    if (!q) return
    onChangeAmbientKind('none')
    setSongError(null)

    const directId = knownId || extractYouTubeId(q)
    if (directId) {
      await playVideoId(directId, knownTitle || q, q)
      return
    }

    setSearchingSong(true)
    setSearchResults([])

    const pipedHosts = [
      'https://pipedapi.kavin.rocks',
      'https://pipedapi.adminforge.de',
      'https://api.piped.private.coffee',
    ]

    try {
      let found: Array<{ videoId: string; title: string; uploader?: string }> = []
      for (const host of pipedHosts) {
        try {
          const res = await fetch(
            `${host}/search?q=${encodeURIComponent(q)}&filter=videos`,
          )
          if (res.ok) {
            const json = await res.json()
            found = (json?.items ?? [])
              .map((item: { url?: string; title?: string; uploaderName?: string }) => {
                const m = typeof item.url === 'string' ? item.url.match(/v=([A-Za-z0-9_-]{11})/) : null
                return m?.[1]
                  ? {
                      videoId: m[1],
                      title: item.title || q,
                      uploader: item.uploaderName,
                    }
                  : null
              })
              .filter(Boolean)
              .slice(0, 5)
            if (found.length > 0) break
          }
        } catch {
          // Try next host
        }
      }

      if (found.length > 0) {
        setSearchResults(found)
        await playVideoId(found[0].videoId, found[0].title, q)
      } else {
        setSongError('No stream found. Try pasting a YouTube link directly, or open YouTube search.')
      }
    } finally {
      setSearchingSong(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Planner, Focus &amp; Habits
          </h1>
          <p className="text-xs text-muted">
            Time-block your day, play offline ambient soundscapes, and track daily habits.
          </p>
        </div>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="h-8 rounded-lg border border-border bg-surface px-2.5 font-mono text-xs text-foreground"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Focus Timer + Ambient Soundscapes + Weekly Summary */}
        <div className="space-y-4 lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'focus', label: 'Focus 25m' },
                  { id: 'short', label: 'Break 5m' },
                  { id: 'long', label: 'Long 15m' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectFocusMode(m.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                    focusMode === m.id
                      ? 'bg-accent/15 text-accent'
                      : 'text-muted hover:bg-surface-elevated hover:text-foreground',
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="my-6 text-center">
              {isNarutoTheme ? (
                <div className="rasengan-ring">
                  <span className="relative z-10 font-mono text-4xl font-semibold tabular-nums tracking-tight text-foreground">
                    {formatTimer(focusSecondsLeft)}
                  </span>
                </div>
              ) : isItachiTheme ? (
                <div className="sharingan-ring">
                  <span className="relative z-10 font-mono text-4xl font-semibold tabular-nums tracking-tight text-foreground">
                    {formatTimer(focusSecondsLeft)}
                  </span>
                </div>
              ) : isKakashiTheme ? (
                <div className="chidori-ring">
                  <span className="relative z-10 font-mono text-4xl font-semibold tabular-nums tracking-tight text-foreground">
                    {formatTimer(focusSecondsLeft)}
                  </span>
                </div>
              ) : (
                <div className="font-mono text-6xl font-semibold tabular-nums tracking-tight text-foreground">
                  {formatTimer(focusSecondsLeft)}
                </div>
              )}
              <Input
                value={focusLabel}
                onChange={(e) => onChangeFocusLabel(e.target.value)}
                placeholder="What are you focusing on?"
                className="mx-auto mt-4 max-w-xs text-center text-xs"
              />
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <Button onClick={onToggleFocus} className="w-32">
                {focusRunning ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Start
                  </>
                )}
              </Button>
              <Button variant="outline" size="icon" onClick={onResetFocus} title="Reset">
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>

            {/* Offline Ambient Soundscape */}
            <div className="mt-6 space-y-2.5 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Volume2 className="h-3.5 w-3.5 text-accent" />
                  Ambient Soundscape
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={ambientVolume}
                  onChange={(e) => onChangeAmbientVolume(Number(e.target.value))}
                  className="w-24 accent-teal-500 cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'Off' },
                    { id: 'brown', label: 'Brown' },
                    { id: 'rain', label: 'Rain' },
                    { id: 'hum', label: 'Deep Hum' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (s.id !== 'none') setActiveTrack(null)
                      onChangeAmbientKind(s.id)
                    }}
                    className={cn(
                      'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                      ambientKind === s.id
                        ? 'border-accent/40 bg-accent/15 text-accent'
                        : 'border-border text-muted hover:text-foreground',
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* YouTube Songs & Music Player */}
              <div className="mt-4 space-y-2.5 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <Music className="h-3.5 w-3.5 text-accent" />
                    Songs &amp; Music (YouTube)
                  </span>
                  {activeTrack && (
                    <button
                      type="button"
                      onClick={() => setActiveTrack(null)}
                      className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:underline cursor-pointer"
                    >
                      <Square className="h-2.5 w-2.5" />
                      Stop
                    </button>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    playSongFromQuery(songQuery)
                  }}
                  className="flex gap-1.5"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted" />
                    <Input
                      value={songQuery}
                      onChange={(e) => setSongQuery(e.target.value)}
                      placeholder="Type song name or paste YT link..."
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={searchingSong}>
                    {searchingSong ? '...' : 'Play'}
                  </Button>
                </form>

                {songError && (
                  <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                    {songError}
                  </p>
                )}

                {searchResults.length > 1 && (
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] uppercase text-muted">
                      Search Results
                    </div>
                    {searchResults.map((res) => (
                      <button
                        key={res.videoId}
                        type="button"
                        onClick={() => playVideoId(res.videoId, res.title, songQuery)}
                        className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-background/50 px-2.5 py-1.5 text-left text-[11px] hover:border-accent/40 cursor-pointer"
                      >
                        <span className="truncate font-medium text-foreground">
                          {res.title}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted">
                          {res.uploader}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {activeTrack && (
                  <div className="space-y-2 rounded-lg border border-accent/30 bg-background/70 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-foreground">
                        {activeTrack.title}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[10px]"
                        onClick={() =>
                          onAddSavedSong(
                            activeTrack.title,
                            activeTrack.query,
                            activeTrack.videoId,
                          )
                        }
                      >
                        + Save
                      </Button>
                    </div>
                    {activeTrack.audioUrl ? (
                      <audio
                        key={activeTrack.audioUrl}
                        src={activeTrack.audioUrl}
                        controls
                        autoPlay
                        loop
                        className="h-9 w-full"
                      />
                    ) : (
                      <iframe
                        key={activeTrack.embedUrl}
                        title={activeTrack.title}
                        src={activeTrack.embedUrl}
                        allow="autoplay; encrypted-media"
                        allowFullScreen
                        className="h-36 w-full rounded-md border border-border"
                      />
                    )}
                  </div>
                )}

                {savedSongs.length > 0 && (
                  <div className="space-y-1">
                    {savedSongs.map((song) => (
                      <div
                        key={song.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/50 px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            playSongFromQuery(song.query, song.title, song.videoId)
                          }
                          className="flex min-w-0 flex-1 items-center gap-2 text-left text-foreground hover:text-accent cursor-pointer"
                        >
                          <Play className="h-3 w-3 shrink-0 text-accent" />
                          <span className="truncate">{song.title}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedSong(song.id)}
                          className="text-muted hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Real Weekly Review Summary */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Activity Summary
            </h2>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg border border-border bg-background/60 p-3">
                <div className="font-mono text-lg font-semibold tabular-nums text-foreground">
                  {totalFocusMinutes}m
                </div>
                <div className="text-[11px] text-muted">Focus Logged</div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-3">
                <div className="font-mono text-lg font-semibold tabular-nums text-foreground">
                  {completedTasksCount}
                </div>
                <div className="text-[11px] text-muted">Tasks Done</div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-3">
                <div className="font-mono text-lg font-semibold tabular-nums text-foreground">
                  {completedBlocksCount}
                </div>
                <div className="text-[11px] text-muted">Blocks Done</div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Daily Schedule + Habits Tracker */}
        <div className="space-y-6 lg:col-span-7">
          <form
            onSubmit={handleAddBlock}
            className="wb-scroll-card flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-4"
          >
            <Input
              value={blockTitle}
              onChange={(e) => setBlockTitle(e.target.value)}
              placeholder="Schedule a time block..."
              className="min-w-[180px] flex-1"
            />
            <select
              value={startHour}
              onChange={(e) => setStartHour(Number(e.target.value))}
              className="h-9 rounded-lg border border-border bg-background px-2.5 font-mono text-xs text-foreground"
            >
              {Array.from({ length: 15 }, (_, idx) => idx + 7).map((hr) => (
                <option key={hr} value={hr}>
                  {String(hr).padStart(2, '0')}:00
                </option>
              ))}
            </select>
            <select
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="h-9 rounded-lg border border-border bg-background px-2.5 font-mono text-xs text-foreground"
            >
              <option value={1}>1h</option>
              <option value={2}>2h</option>
              <option value={3}>3h</option>
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PlannerBlock['category'])}
              className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground"
            >
              <option value="deep-work">Deep Work</option>
              <option value="meeting">Meeting</option>
              <option value="admin">Admin</option>
              <option value="break">Break</option>
            </select>
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </form>

          <section className="wb-scroll-card rounded-xl border border-border bg-surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Schedule for {selectedDate}
              </h2>
              <span className="font-mono text-xs text-muted">
                {dayBlocks.length} blocks
              </span>
            </div>

            {dayBlocks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted">
                No blocks scheduled for this date.
              </div>
            ) : (
              <div className="space-y-2">
                {dayBlocks.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleBlock(b.id)}
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer',
                          b.completed
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-border hover:border-accent',
                        )}
                      >
                        {b.completed && <Check className="h-3 w-3" />}
                      </button>
                      <span className="font-mono text-xs tabular-nums text-muted">
                        {String(b.startHour).padStart(2, '0')}:00 &ndash;{' '}
                        {String(b.startHour + b.durationHours).padStart(2, '0')}:00
                      </span>
                      <span
                        className={cn(
                          'truncate text-sm font-medium',
                          b.completed ? 'text-muted line-through' : 'text-foreground',
                        )}
                      >
                        {b.title}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={b.category === 'deep-work' ? 'accent' : 'muted'}>
                        {b.category}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => onDeleteBlock(b.id)}
                        className="text-muted hover:text-red-400 cursor-pointer"
                        title="Remove block"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 7-Day Habit Tracker */}
          <section className="wb-scroll-card rounded-xl border border-border bg-surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground">
                7-Day Habit Tracker
              </h2>
              <form onSubmit={handleAddHabit} className="flex items-center gap-2">
                <Input
                  value={newHabitName}
                  onChange={(e) => setNewHabitName(e.target.value)}
                  placeholder="New habit..."
                  className="h-8 w-44 text-xs"
                />
                <Button type="submit" size="sm" variant="secondary">
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </form>
            </div>

            {habits.length === 0 ? (
              <p className="text-xs text-muted">Add a daily habit above to track streaks.</p>
            ) : (
              <div className="space-y-2.5">
                {habits.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 px-3.5 py-2.5"
                  >
                    <span className="truncate text-sm font-medium text-foreground">
                      {h.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {last7Days.map((day) => {
                          const done = h.completedDates.includes(day)
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => onToggleHabit(h.id, day)}
                              title={day}
                              className={cn(
                                'flex h-6 w-6 items-center justify-center rounded border text-[10px] font-mono transition-colors cursor-pointer',
                                done
                                  ? 'border-accent bg-accent text-accent-foreground'
                                  : 'border-border text-muted hover:border-accent/50',
                              )}
                            >
                              {day.slice(8)}
                            </button>
                          )
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(h.id)}
                        className="ml-1 text-muted hover:text-red-400 cursor-pointer"
                        title="Delete habit"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
