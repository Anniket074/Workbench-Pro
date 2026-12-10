import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  ImagePlus,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { generateWithGemini } from '@/lib/gemini'
import { YOUTUBE_AI_SKILLS } from '@/lib/youtubeSkills'
import { cn } from '@/lib/utils'
import type { UserProfile, VideoStage, YouTubeVideo } from '@/types/workspace'

interface YouTubeViewProps {
  readonly userProfile: UserProfile
  readonly videos: YouTubeVideo[]
  readonly geminiApiKey: string
  readonly geminiModel: string
  readonly onAddVideo: (title: string, idea?: string) => YouTubeVideo
  readonly onUpdateVideo: (id: string, patch: Partial<YouTubeVideo>) => void
  readonly onDeleteVideo: (id: string) => void
  readonly onOpenSettings: () => void
}

const STAGES: Array<{ id: VideoStage; label: string }> = [
  { id: 'idea', label: 'Idea' },
  { id: 'scripting', label: 'Scripting' },
  { id: 'filming', label: 'Filming' },
  { id: 'editing', label: 'Editing' },
  { id: 'packaging', label: 'Packaging' },
  { id: 'published', label: 'Published' },
]

const CHECKLIST_ITEMS = [
  { id: 'hook', label: 'Hook (0-15s)' },
  { id: 'script', label: 'Script' },
  { id: 'filmed', label: 'Filmed' },
  { id: 'edited', label: 'Edited' },
  { id: 'thumb', label: 'Thumbnail' },
  { id: 'seo', label: 'Chapters & SEO' },
]

export function YouTubeView({
  userProfile,
  videos,
  geminiApiKey,
  geminiModel,
  onAddVideo,
  onUpdateVideo,
  onDeleteVideo,
  onOpenSettings,
}: YouTubeViewProps) {
  const [selectedId, setSelectedId] = useState<string>(videos[0]?.id ?? '')
  const [newTitle, setNewTitle] = useState('')
  const [tab, setTab] = useState<'packaging' | 'script' | 'seo' | 'ai' | 'manager'>('packaging')
  const [selectedSkillId, setSelectedSkillId] = useState<string>(YOUTUBE_AI_SKILLS[0].id)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiOutput, setAiOutput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  // YouTube Manager Chat state
  const [mgrInput, setMgrInput] = useState('')
  const [mgrMessages, setMgrMessages] = useState<
    Array<{ role: 'user' | 'ai'; text: string }>
  >([])
  const [mgrLoading, setMgrLoading] = useState(false)
  const [mgrError, setMgrError] = useState<string | null>(null)

  const [prompterOpen, setPrompterOpen] = useState(false)
  const [prompterScrolling, setPrompterScrolling] = useState(false)
  const [prompterSpeed, setPrompterSpeed] = useState(2)
  const prompterRef = useRef<HTMLDivElement | null>(null)

  const activeVideo = videos.find((v) => v.id === selectedId) ?? videos[0] ?? null
  const activeSkill =
    YOUTUBE_AI_SKILLS.find((s) => s.id === selectedSkillId) ?? YOUTUBE_AI_SKILLS[0]

  useEffect(() => {
    if (!prompterOpen || !prompterScrolling) return
    const timer = window.setInterval(() => {
      if (prompterRef.current) {
        prompterRef.current.scrollTop += prompterSpeed
      }
    }, 40)
    return () => window.clearInterval(timer)
  }, [prompterOpen, prompterScrolling, prompterSpeed])

  const wordCount = activeVideo
    ? activeVideo.script.trim().split(/\s+/).filter(Boolean).length
    : 0
  const estMinutes = Math.max(1, Math.round(wordCount / 140))

  const chapterValidation = useMemo(() => {
    if (!activeVideo) return { ok: false, reason: 'No video selected' }
    const lines = activeVideo.chapters
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    const startsZero = lines[0]?.startsWith('00:00') || lines[0]?.startsWith('0:00')
    if (!startsZero) return { ok: false, reason: 'First chapter must start at 00:00' }
    if (lines.length < 3) return { ok: false, reason: 'Add at least 3 chapters' }
    return { ok: true, reason: `${lines.length} valid chapters` }
  }, [activeVideo])

  function handleCreateVideo(e: React.FormEvent) {
    e.preventDefault()
    if (!newTitle.trim()) return
    const created = onAddVideo(newTitle)
    setSelectedId(created.id)
    setNewTitle('')
  }

  function handleThumbnailUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !activeVideo) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateVideo(activeVideo.id, { thumbnailDataUrl: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  function toggleChecklistItem(itemId: string) {
    if (!activeVideo) return
    const current = activeVideo.checklist ?? []
    const next = current.includes(itemId)
      ? current.filter((x) => x !== itemId)
      : [...current, itemId]
    onUpdateVideo(activeVideo.id, { checklist: next })
  }

  async function handleSendManager(customPrompt?: string) {
    const text = (customPrompt ?? mgrInput).trim()
    if (!text) return
    setMgrInput('')
    setMgrError(null)
    const nextHistory = [...mgrMessages, { role: 'user' as const, text }]
    setMgrMessages(nextHistory)
    setMgrLoading(true)
    try {
      const pipelineSummary = videos
        .map(
          (v, idx) =>
            `${idx + 1}. "${v.title}" [Stage: ${v.stage}, Progress: ${(v.checklist ?? []).length}/${CHECKLIST_ITEMS.length}] — Idea: ${v.idea || 'none'}`,
        )
        .join('\n')

      const skillsSummary = YOUTUBE_AI_SKILLS.map(
        (s) => `- ${s.name} (${s.id}): ${s.tagline}`,
      ).join('\n')

      const convo = nextHistory
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Creator' : 'YouTube Manager'}: ${m.text}`)
        .join('\n\n')

      const reply = await generateWithGemini({
        apiKey: geminiApiKey,
        model: geminiModel,
        systemInstruction: `You are ${userProfile.name ? `${userProfile.name}'s` : 'the creator\'s'} dedicated YouTube Channel Manager${
          userProfile.channelNiche ? ` (Channel Niche: ${userProfile.channelNiche})` : ''
        } equipped with all 11 YouTube growth skills:\n${skillsSummary}\n\nAlways address ${userProfile.name || 'the creator'} by their name (${userProfile.name || 'Creator'}). You can see their entire video pipeline:\n${pipelineSummary}\n\nHelp them organize their ideas, decide what to film next, improve packaging/retention/SEO, and grow the channel consistently.`,
        prompt: convo,
      })
      setMgrMessages([...nextHistory, { role: 'ai', text: reply }])
    } catch (err) {
      setMgrError(err instanceof Error ? err.message : String(err))
    } finally {
      setMgrLoading(false)
    }
  }

  async function runSkill(customExtra?: string) {
    if (!activeVideo) return
    setAiLoading(true)
    setAiError(null)
    try {
      const extra = (customExtra ?? aiPrompt).trim()
      const result = await generateWithGemini({
        apiKey: geminiApiKey,
        model: geminiModel,
        systemInstruction: `${activeSkill.systemPrompt}\n\nYou are assisting ${userProfile.name || 'the creator'}${
          userProfile.channelNiche ? ` (Niche: ${userProfile.channelNiche})` : ''
        }. Always address them by their name (${userProfile.name || 'Creator'}).`,
        prompt: `Video Title: ${activeVideo.title}\nVideo Idea: ${activeVideo.idea}\nTags: ${activeVideo.tags}\nCurrent Script:\n${activeVideo.script.slice(0, 3500)}\n\nAdditional Context / Request:\n${extra || 'Run this skill on the current video project.'}`,
      })
      setAiOutput(result)
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err))
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      {/* Left Video List */}
      <div className="flex w-full md:w-72 shrink-0 flex-col border-b md:border-b-0 md:border-r border-border bg-surface/50">
        <div className="space-y-2.5 border-b border-border p-3.5">
          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Video className="h-4 w-4 text-accent" />
              YouTube Studio
            </h1>
            <Badge variant="muted" className="font-mono">
              {videos.length}
            </Badge>
          </div>
          <form onSubmit={handleCreateVideo} className="flex gap-1.5">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New video idea..."
              className="h-8 text-xs"
            />
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>

        <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto p-2">
          {videos.map((v) => {
            const active = activeVideo?.id === v.id
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedId(v.id)}
                className={cn(
                  'flex min-w-[180px] md:min-w-0 md:w-full flex-col items-start rounded-lg px-3 py-2 text-left transition-colors cursor-pointer',
                  active
                    ? 'bg-surface-elevated text-foreground'
                    : 'text-muted hover:bg-surface-elevated/60 hover:text-foreground',
                )}
              >
                <span className="line-clamp-1 text-xs font-medium text-foreground">
                  {v.title}
                </span>
                <span className="mt-1 font-mono text-[10px] uppercase text-accent">
                  {v.stage}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Right Studio */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
        {!activeVideo ? (
          <div className="m-auto text-center text-sm text-muted">
            Create a video project to start scripting and packaging.
          </div>
        ) : (
          <div className="mx-auto w-full max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0 flex-1 space-y-1">
                <input
                  value={activeVideo.title}
                  onChange={(e) =>
                    onUpdateVideo(activeVideo.id, { title: e.target.value })
                  }
                  className="w-full bg-transparent text-lg sm:text-xl font-semibold tracking-tight text-foreground focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={activeVideo.stage}
                    onChange={(e) =>
                      onUpdateVideo(activeVideo.id, {
                        stage: e.target.value as VideoStage,
                      })
                    }
                    className="h-7 rounded-md border border-border bg-surface px-2 font-mono text-[11px] uppercase text-foreground"
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <span
                    className={cn(
                      'font-mono text-[11px]',
                      activeVideo.title.length > 60 ? 'text-amber-400' : 'text-muted',
                    )}
                  >
                    Title: {activeVideo.title.length}/60 chars
                  </span>
                </div>
              </div>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDeleteVideo(activeVideo.id)}
                className="hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Idea Progress Bar & Milestone Checklist */}
            <div className="wb-scroll-card rounded-xl border border-border bg-surface p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Idea Progress</span>
                <span className="font-mono text-accent tabular-nums">
                  {Math.round(
                    (((activeVideo.checklist?.length ?? 0) +
                      STAGES.findIndex((s) => s.id === activeVideo.stage) +
                      1) /
                      (CHECKLIST_ITEMS.length + STAGES.length)) *
                      100,
                  )}
                  %
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {STAGES.map((s, idx) => {
                  const currentIdx = STAGES.findIndex((st) => st.id === activeVideo.stage)
                  const reached = idx <= currentIdx
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onUpdateVideo(activeVideo.id, { stage: s.id })}
                      className={cn(
                        'rounded py-1 text-center font-mono text-[10px] transition-colors cursor-pointer',
                        reached
                          ? 'bg-accent text-accent-foreground font-semibold'
                          : 'bg-background/70 text-muted hover:text-foreground',
                      )}
                    >
                      {s.label}
                    </button>
                  )
                })}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {CHECKLIST_ITEMS.map((item) => {
                  const checked = (activeVideo.checklist ?? []).includes(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-[11px] transition-colors cursor-pointer',
                        checked
                          ? 'border-accent/40 bg-accent/15 text-accent'
                          : 'border-border text-muted hover:text-foreground',
                      )}
                    >
                      {checked ? '✓ ' : ''}
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'packaging', label: 'Packaging & Thumbnail' },
                  { id: 'script', label: 'Script & Teleprompter' },
                  { id: 'seo', label: 'Chapters & SEO' },
                  { id: 'ai', label: 'AI Studio (11 Skills)' },
                  { id: 'manager', label: 'YouTube Manager' },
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

            {/* Packaging Tab */}
            {tab === 'packaging' && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">
                      Core Video Idea / Angle
                    </label>
                    <textarea
                      rows={3}
                      value={activeVideo.idea}
                      onChange={(e) =>
                        onUpdateVideo(activeVideo.id, { idea: e.target.value })
                      }
                      placeholder="What is the viewer payoff?"
                      className="w-full rounded-lg border border-border bg-background/60 p-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">
                      Target Publish Date
                    </label>
                    <Input
                      type="date"
                      value={activeVideo.publishDate ?? ''}
                      onChange={(e) =>
                        onUpdateVideo(activeVideo.id, { publishDate: e.target.value })
                      }
                      className="font-mono text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted">
                      Upload Thumbnail Preview
                    </label>
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background/50 py-3 text-xs text-muted hover:border-accent/40 hover:text-foreground">
                      <ImagePlus className="h-4 w-4 text-accent" />
                      <span>Choose thumbnail image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleThumbnailUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    YouTube Feed Preview
                  </span>
                  <div className="overflow-hidden rounded-xl border border-border bg-background">
                    <div className="aspect-video w-full bg-surface-elevated flex items-center justify-center">
                      {activeVideo.thumbnailDataUrl ? (
                        <img
                          src={activeVideo.thumbnailDataUrl}
                          alt="Thumbnail preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-muted">
                          16:9 Thumbnail Preview
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="line-clamp-2 text-sm font-semibold text-foreground">
                        {activeVideo.title}
                      </div>
                      <div className="font-mono text-[11px] text-muted">
                        Mobile cutoff (45ch): {activeVideo.title.slice(0, 45)}
                        {activeVideo.title.length > 45 ? '...' : ''}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Script & Teleprompter Tab */}
            {tab === 'script' && (
              <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {wordCount} words &middot; ~{estMinutes} min spoken
                  </span>
                  <Button
                    size="sm"
                    onClick={() => {
                      setPrompterOpen(true)
                      setPrompterScrolling(false)
                    }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Teleprompter Mode
                  </Button>
                </div>
                <textarea
                  rows={14}
                  value={activeVideo.script}
                  onChange={(e) =>
                    onUpdateVideo(activeVideo.id, { script: e.target.value })
                  }
                  placeholder="Write your Hook (0-15s), Intro, Retention Beats, and CTA..."
                  className="w-full rounded-lg border border-border bg-background/60 p-3 text-sm leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              </div>
            )}

            {/* Chapters & SEO Tab */}
            {tab === 'seo' && (
              <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-muted">
                      Chapters (00:00 format)
                    </label>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 font-mono text-[11px]',
                        chapterValidation.ok ? 'text-accent' : 'text-amber-400',
                      )}
                    >
                      {chapterValidation.ok && <CheckCircle2 className="h-3 w-3" />}
                      {chapterValidation.reason}
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    value={activeVideo.chapters}
                    onChange={(e) =>
                      onUpdateVideo(activeVideo.id, { chapters: e.target.value })
                    }
                    className="w-full rounded-lg border border-border bg-background/60 p-2.5 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">Description</label>
                  <textarea
                    rows={4}
                    value={activeVideo.description}
                    onChange={(e) =>
                      onUpdateVideo(activeVideo.id, { description: e.target.value })
                    }
                    className="w-full rounded-lg border border-border bg-background/60 p-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">
                    Tags (comma separated)
                  </label>
                  <Input
                    value={activeVideo.tags}
                    onChange={(e) =>
                      onUpdateVideo(activeVideo.id, { tags: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            )}

            {/* 11 YouTube AI Skills Tab */}
            {tab === 'ai' && (
              <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
                {!geminiApiKey.trim() && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <span>Paste your Google Gemini API key in Settings to run all 11 skills.</span>
                    <Button size="sm" variant="secondary" onClick={onOpenSettings}>
                      Open Settings
                    </Button>
                  </div>
                )}

                {/* 11 Skills Grid */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {YOUTUBE_AI_SKILLS.map((skill) => {
                    const selected = skill.id === selectedSkillId
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => setSelectedSkillId(skill.id)}
                        className={cn(
                          'rounded-lg border p-2.5 text-left transition-colors cursor-pointer',
                          selected
                            ? 'border-accent/50 bg-accent/12'
                            : 'border-border bg-background/50 hover:border-accent/30',
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-foreground">
                            {skill.name}
                          </span>
                          <Sparkles
                            className={cn(
                              'h-3 w-3',
                              selected ? 'text-accent' : 'text-muted',
                            )}
                          />
                        </div>
                        <p className="mt-1 line-clamp-2 text-[10px] text-muted">
                          {skill.tagline}
                        </p>
                      </button>
                    )
                  })}
                </div>

                {/* Selected Skill Runner */}
                <div className="space-y-2.5 rounded-lg border border-border bg-background/50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Active Skill: {activeSkill.name}
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      {activeSkill.id}
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={activeSkill.inputHint}
                    className="w-full rounded-lg border border-border bg-surface p-2 text-xs text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/50"
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      disabled={aiLoading}
                      onClick={() => runSkill()}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {aiLoading ? 'Generating...' : `Run ${activeSkill.name}`}
                    </Button>
                  </div>
                </div>

                {aiError && (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    {aiError}
                  </p>
                )}

                {aiOutput && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-muted">
                        Gemini Output ({activeSkill.name})
                      </span>
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            onUpdateVideo(activeVideo.id, {
                              script: activeVideo.script
                                ? `${activeVideo.script}\n\n${aiOutput}`
                                : aiOutput,
                            })
                          }
                        >
                          Append to Script
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            onUpdateVideo(activeVideo.id, { chapters: aiOutput })
                          }
                        >
                          Use as Chapters
                        </Button>
                      </div>
                    </div>
                    <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-background/70 p-3 text-xs leading-relaxed text-foreground">
                      {aiOutput}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {/* YouTube Manager Conversational Tab */}
            {tab === 'manager' && (
              <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
                {!geminiApiKey.trim() && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <span>Paste your Google Gemini API key in Settings to talk with your YouTube Manager.</span>
                    <Button size="sm" variant="secondary" onClick={onOpenSettings}>
                      Open Settings
                    </Button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      AI YouTube Channel Manager
                    </h2>
                    <p className="text-[11px] text-muted">
                      Knows all 11 YouTube skills &amp; all {videos.length} ideas in your pipeline.
                    </p>
                  </div>
                  {mgrMessages.length > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setMgrMessages([])}
                    >
                      Clear Chat
                    </Button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Review all my video ideas and rank which one I should film first for maximum growth.',
                    'Organize my current pipeline into a realistic 2-week upload schedule.',
                    'Audit my active video title, idea, and hook — what is weak and how do I fix it?',
                    'Give me 3 viral outlier video concepts that fit my current channel pipeline.',
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={mgrLoading}
                      onClick={() => handleSendManager(preset)}
                      className="rounded-md border border-border bg-background/60 px-2.5 py-1 text-[11px] text-muted hover:border-accent/40 hover:text-foreground cursor-pointer"
                    >
                      {preset.slice(0, 42)}...
                    </button>
                  ))}
                </div>

                <div className="h-72 space-y-3 overflow-y-auto rounded-xl border border-border bg-background/60 p-3.5">
                  {mgrMessages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-xs text-muted">
                      <Sparkles className="mb-2 h-5 w-5 text-accent" />
                      <p>Chat with your YouTube Manager to organize ideas, plan uploads, and grow your channel.</p>
                    </div>
                  ) : (
                    mgrMessages.map((m, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          'rounded-lg p-3 text-xs leading-relaxed',
                          m.role === 'user'
                            ? 'ml-8 bg-accent/15 text-foreground'
                            : 'mr-4 border border-border bg-surface text-foreground',
                        )}
                      >
                        <div className="mb-1 font-mono text-[10px] uppercase text-muted">
                          {m.role === 'user' ? 'You' : 'YouTube Manager'}
                        </div>
                        <pre className="whitespace-pre-wrap font-sans">{m.text}</pre>
                      </div>
                    ))
                  )}
                </div>

                {mgrError && (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                    {mgrError}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleSendManager()
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={mgrInput}
                    onChange={(e) => setMgrInput(e.target.value)}
                    placeholder="Ask your YouTube Manager about growth, ideas, or strategy..."
                    className="text-xs"
                  />
                  <Button type="submit" size="sm" disabled={mgrLoading}>
                    {mgrLoading ? 'Thinking...' : 'Send'}
                  </Button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Teleprompter Modal */}
      <Dialog open={prompterOpen} onOpenChange={setPrompterOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Teleprompter &mdash; {activeVideo?.title}</DialogTitle>
          </DialogHeader>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Button size="sm" onClick={() => setPrompterScrolling((s) => !s)}>
              {prompterScrolling ? 'Pause Scroll' : 'Start Auto-Scroll'}
            </Button>
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>Speed</span>
              <input
                type="range"
                min={1}
                max={6}
                value={prompterSpeed}
                onChange={(e) => setPrompterSpeed(Number(e.target.value))}
                className="accent-teal-500"
              />
            </div>
          </div>
          <div
            ref={prompterRef}
            className="h-80 overflow-y-auto rounded-xl border border-border bg-[#0A0C0F] p-6 text-xl sm:text-2xl leading-relaxed text-foreground whitespace-pre-wrap"
          >
            {activeVideo?.script || 'No script written yet.'}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
