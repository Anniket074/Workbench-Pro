import { useState } from 'react'
import {
  BookOpen,
  Camera,
  Check,
  FileText,
  GraduationCap,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { generateWithGemini } from '@/lib/gemini'
import { cn } from '@/lib/utils'
import type {
  FlashcardItem,
  HandwrittenNote,
  StudentAssignment,
  StudentCourse,
  UserProfile,
} from '@/types/workspace'

interface StudentViewProps {
  readonly userProfile: UserProfile
  readonly courses: StudentCourse[]
  readonly assignments: StudentAssignment[]
  readonly handwrittenNotes: HandwrittenNote[]
  readonly geminiApiKey: string
  readonly geminiModel: string
  readonly onAddCourse: (name: string, code: string, targetPercent?: number) => void
  readonly onMarkAttendance: (id: string, attended: boolean) => void
  readonly onDeleteCourse: (id: string) => void
  readonly onAddAssignment: (input: Omit<StudentAssignment, 'id' | 'completed'>) => void
  readonly onToggleAssignment: (id: string) => void
  readonly onDeleteAssignment: (id: string) => void
  readonly onAddHandwrittenNote: (
    input: Omit<HandwrittenNote, 'id' | 'createdAt'>,
  ) => HandwrittenNote
  readonly onUpdateHandwrittenNote: (id: string, patch: Partial<HandwrittenNote>) => void
  readonly onDeleteHandwrittenNote: (id: string) => void
  readonly onSaveToNotes: (title: string, content: string) => void
  readonly onOpenSettings: () => void
}

function calcAttendanceAdvice(attended: number, total: number, target: number) {
  if (total === 0) return 'No classes logged yet'
  const pct = (attended / total) * 100
  const t = target / 100
  if (pct >= target) {
    const canMiss = Math.floor(attended / t - total)
    return canMiss > 0 ? `Safe to miss ${canMiss}` : 'On the boundary'
  }
  const mustAttend = Math.ceil((t * total - attended) / (1 - t))
  return `Attend next ${Math.max(1, mustAttend)} to hit ${target}%`
}

export function StudentView({
  userProfile,
  courses,
  assignments,
  handwrittenNotes,
  geminiApiKey,
  geminiModel,
  onAddCourse,
  onMarkAttendance,
  onDeleteCourse,
  onAddAssignment,
  onToggleAssignment,
  onDeleteAssignment,
  onAddHandwrittenNote,
  onUpdateHandwrittenNote,
  onDeleteHandwrittenNote,
  onSaveToNotes,
  onOpenSettings,
}: StudentViewProps) {
  const [tab, setTab] = useState<'handwritten' | 'tutor' | 'courses' | 'assignments'>('handwritten')

  // AI Tutor Chat state
  const [tutorCourseId, setTutorCourseId] = useState(courses[0]?.id ?? '')
  const [tutorInput, setTutorInput] = useState('')
  const [tutorMessages, setTutorMessages] = useState<
    Array<{ role: 'user' | 'ai'; text: string }>
  >([])
  const [tutorLoading, setTutorLoading] = useState(false)
  const [tutorError, setTutorError] = useState<string | null>(null)

  // Course form
  const [courseName, setCourseName] = useState('')
  const [courseCode, setCourseCode] = useState('')

  // Assignment form
  const [asgTitle, setAsgTitle] = useState('')
  const [asgCourseId, setAsgCourseId] = useState(courses[0]?.id ?? '')
  const [asgKind, setAsgKind] = useState<StudentAssignment['kind']>('assignment')
  const [asgDue, setAsgDue] = useState(new Date().toISOString().slice(0, 10))

  // Handwritten Notes + AI state
  const [selectedHwId, setSelectedHwId] = useState<string>(handwrittenNotes[0]?.id ?? '')
  const [hwTitle, setHwTitle] = useState('')
  const [hwCourseId, setHwCourseId] = useState(courses[0]?.id ?? '')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [askQuestion, setAskQuestion] = useState('')
  const [askAnswer, setAskAnswer] = useState('')
  const [flippedIdx, setFlippedIdx] = useState<number | null>(null)

  const activeHw =
    handwrittenNotes.find((h) => h.id === selectedHwId) ?? handwrittenNotes[0] ?? null
  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]))

  function handleUploadHandwritten(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const created = onAddHandwrittenNote({
          title: hwTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
          courseId: hwCourseId || courses[0]?.id || '',
          imageDataUrl: reader.result,
          transcript: '',
          summary: '',
          flashcards: [],
        })
        setSelectedHwId(created.id)
        setHwTitle('')
        setAskAnswer('')
      }
    }
    reader.readAsDataURL(file)
  }

  async function handleTranscribeNote() {
    if (!activeHw) return
    setAiLoading(true)
    setAiError(null)
    try {
      const text = await generateWithGemini({
        apiKey: geminiApiKey,
        model: geminiModel,
        imageDataUrl: activeHw.imageDataUrl,
        systemInstruction: `You are helping ${userProfile.name || 'the student'} (${userProfile.studyField || 'college student'}). Always address them warmly by name (${userProfile.name || 'friend'}).`,
        prompt:
          'Transcribe all handwritten notes in this image accurately into clean, structured Markdown with headings, bullet points, and clear formulas/definitions.',
      })
      onUpdateHandwrittenNote(activeHw.id, { transcript: text })
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err))
    } finally {
      setAiLoading(false)
    }
  }

  async function handleSummarizeAndFlashcards() {
    if (!activeHw) return
    setAiLoading(true)
    setAiError(null)
    try {
      const raw = await generateWithGemini({
        apiKey: geminiApiKey,
        model: geminiModel,
        imageDataUrl: activeHw.imageDataUrl,
        prompt: `Analyze this handwritten note image${
          activeHw.transcript ? ` and transcript:\n${activeHw.transcript}` : ''
        }.\n\nReturn a JSON object with this exact shape (no markdown fences):\n{"summary":"concise 4-bullet study summary","flashcards":[{"q":"question 1","a":"answer 1"}]} with 5 high-yield flashcards.`,
      })
      const cleaned = raw.replace(/```json|```/g, '').trim()
      const parsed = JSON.parse(cleaned) as {
        summary?: string
        flashcards?: FlashcardItem[]
      }
      onUpdateHandwrittenNote(activeHw.id, {
        summary: parsed.summary ?? raw,
        flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
      })
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err))
    } finally {
      setAiLoading(false)
    }
  }

  async function handleAskAboutNote(e: React.FormEvent) {
    e.preventDefault()
    if (!activeHw || !askQuestion.trim()) return
    setAiLoading(true)
    setAiError(null)
    try {
      const ans = await generateWithGemini({
        apiKey: geminiApiKey,
        model: geminiModel,
        imageDataUrl: activeHw.imageDataUrl,
        systemInstruction: `You are a patient college tutor helping ${userProfile.name || 'the student'}. Always address them by their name (${userProfile.name || 'Student'}) and explain concepts clearly with simple examples.`,
        prompt: `Note Title: ${activeHw.title}\nTranscript: ${activeHw.transcript}\n\nStudent Question: ${askQuestion}`,
      })
      setAskAnswer(ans)
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err))
    } finally {
      setAiLoading(false)
    }
  }

  async function handleSendTutor(customPrompt?: string) {
    const text = (customPrompt ?? tutorInput).trim()
    if (!text) return
    setTutorInput('')
    setTutorError(null)
    const nextHistory = [...tutorMessages, { role: 'user' as const, text }]
    setTutorMessages(nextHistory)
    setTutorLoading(true)
    try {
      const course = courseMap[tutorCourseId]
      const recentContext = nextHistory
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
        .join('\n\n')
      const reply = await generateWithGemini({
        apiKey: geminiApiKey,
        model: geminiModel,
        systemInstruction: `You are ${userProfile.name ? `${userProfile.name}'s` : 'a'} personal college AI Tutor${
          course ? ` for ${course.code} (${course.name})` : ''
        }. Always address ${userProfile.name || 'the student'} by their name (${userProfile.name || 'Student'}), break down concepts step-by-step, use concrete examples, and quiz them when helpful.`,
        prompt: recentContext,
      })
      setTutorMessages([...nextHistory, { role: 'ai', text: reply }])
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : String(err))
    } finally {
      setTutorLoading(false)
    }
  }

  function handleAddCourseSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!courseName.trim()) return
    onAddCourse(courseName, courseCode || 'SUB', 75)
    setCourseName('')
    setCourseCode('')
  }

  function handleAddAssignmentSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!asgTitle.trim()) return
    onAddAssignment({
      title: asgTitle.trim(),
      courseId: asgCourseId || courses[0]?.id || '',
      kind: asgKind,
      dueDate: asgDue,
    })
    setAsgTitle('')
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground">
            <GraduationCap className="h-5 w-5 text-accent" />
            Student Hub &amp; Handwritten Note AI
          </h1>
          <p className="text-xs text-muted">
            Upload handwritten notes for Gemini Vision OCR &amp; flashcards, track 75% attendance, and manage exams.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'handwritten', label: 'Handwritten Notes + AI' },
              { id: 'tutor', label: 'AI Tutor' },
              { id: 'courses', label: 'Courses & Attendance' },
              { id: 'assignments', label: 'Assignments & Exams' },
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

      {/* Handwritten Notes + Gemini Vision Tab */}
      {tab === 'handwritten' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Upload + List */}
          <div className="space-y-4 lg:col-span-4">
            <div className="wb-scroll-card space-y-3 rounded-xl border border-border bg-surface p-4">
              <h2 className="text-sm font-semibold text-foreground">
                Upload Handwritten Note
              </h2>
              <Input
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                placeholder="Lecture title (e.g. Dijkstra's Algorithm)"
                className="text-xs"
              />
              <select
                value={hwCourseId}
                onChange={(e) => setHwCourseId(e.target.value)}
                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} &mdash; {c.name}
                  </option>
                ))}
              </select>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-accent/50 bg-accent/10 py-3 text-xs font-medium text-accent hover:bg-accent/15">
                <Camera className="h-4 w-4" />
                <span>Snap Photo or Upload Image</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleUploadHandwritten}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-1.5 rounded-xl border border-border bg-surface p-3">
              <div className="px-1 font-mono text-[10px] uppercase text-muted">
                Uploaded Notes ({handwrittenNotes.length})
              </div>
              {handwrittenNotes.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted">
                  Upload a photo of your notebook page above.
                </p>
              ) : (
                handwrittenNotes.map((hw) => (
                  <div
                    key={hw.id}
                    className={cn(
                      'flex items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors',
                      activeHw?.id === hw.id
                        ? 'bg-surface-elevated text-foreground'
                        : 'text-muted hover:bg-surface-elevated/60',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedHwId(hw.id)
                        setFlippedIdx(null)
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="truncate font-medium text-foreground">
                        {hw.title}
                      </div>
                      <div className="font-mono text-[10px] text-muted">
                        {courseMap[hw.courseId]?.code ?? 'General'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHandwrittenNote(hw.id)}
                      className="text-muted hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Active Handwritten Note Inspector + Gemini AI */}
          <div className="space-y-4 lg:col-span-8">
            {!activeHw ? (
              <div className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted">
                Upload a handwritten note image to transcribe, summarize, and generate flashcards with Gemini AI.
              </div>
            ) : (
              <>
                {!geminiApiKey.trim() && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <span>Paste your Google Gemini API key in Settings to digitize handwritten notes.</span>
                    <Button size="sm" variant="secondary" onClick={onOpenSettings}>
                      Open Settings
                    </Button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Image Preview */}
                  <div className="rounded-xl border border-border bg-surface p-3">
                    <img
                      src={activeHw.imageDataUrl}
                      alt={activeHw.title}
                      className="max-h-72 w-full rounded-lg object-contain bg-background"
                    />
                  </div>

                  {/* AI Actions */}
                  <div className="flex flex-col justify-between space-y-3 rounded-xl border border-border bg-surface p-4">
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {activeHw.title}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={aiLoading}
                          onClick={handleTranscribeNote}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {aiLoading ? 'Processing...' : 'Digitize to Markdown'}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={aiLoading}
                          onClick={handleSummarizeAndFlashcards}
                        >
                          <BookOpen className="h-3.5 w-3.5 text-accent" />
                          Summary + Flashcards
                        </Button>
                        {activeHw.transcript && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              onSaveToNotes(activeHw.title, activeHw.transcript)
                            }
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Save to Notes
                          </Button>
                        )}
                      </div>
                    </div>

                    <form onSubmit={handleAskAboutNote} className="flex gap-2 pt-2">
                      <Input
                        value={askQuestion}
                        onChange={(e) => setAskQuestion(e.target.value)}
                        placeholder="Ask AI tutor about this note..."
                        className="h-8 text-xs"
                      />
                      <Button type="submit" size="sm" disabled={aiLoading}>
                        Ask
                      </Button>
                    </form>
                  </div>
                </div>

                {aiError && (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    {aiError}
                  </p>
                )}

                {askAnswer && (
                  <div className="rounded-xl border border-accent/30 bg-surface p-4">
                    <div className="mb-1.5 font-mono text-[10px] uppercase text-accent">
                      AI Tutor Answer
                    </div>
                    <pre className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
                      {askAnswer}
                    </pre>
                  </div>
                )}

                {activeHw.transcript && (
                  <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
                    <div className="font-mono text-[10px] uppercase text-muted">
                      Digitized Markdown Transcript
                    </div>
                    <textarea
                      rows={7}
                      value={activeHw.transcript}
                      onChange={(e) =>
                        onUpdateHandwrittenNote(activeHw.id, {
                          transcript: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-border bg-background/60 p-3 text-xs leading-relaxed text-foreground focus:outline-none"
                    />
                  </div>
                )}

                {activeHw.summary && (
                  <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
                    <div className="font-mono text-[10px] uppercase text-muted">
                      Study Summary
                    </div>
                    <pre className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
                      {activeHw.summary}
                    </pre>
                  </div>
                )}

                {activeHw.flashcards.length > 0 && (
                  <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
                    <div className="font-mono text-[10px] uppercase text-muted">
                      Active Recall Flashcards (Tap to flip)
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {activeHw.flashcards.map((fc, idx) => {
                        const flipped = flippedIdx === idx
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setFlippedIdx(flipped ? null : idx)}
                            className="rounded-lg border border-border bg-background/60 p-3.5 text-left transition-colors hover:border-accent/40 cursor-pointer"
                          >
                            <div className="font-mono text-[10px] uppercase text-accent">
                              {flipped ? 'Answer' : `Card ${idx + 1} — Question`}
                            </div>
                            <div className="mt-1 text-xs font-medium text-foreground">
                              {flipped ? fc.a : fc.q}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* AI Tutor Chat Tab */}
      {tab === 'tutor' && (
        <div className="mx-auto max-w-4xl space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
          {!geminiApiKey.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <span>Paste your Google Gemini API key in Settings to chat with your AI Tutor.</span>
              <Button size="sm" variant="secondary" onClick={onOpenSettings}>
                Open Settings
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted">Subject Context:</span>
              <select
                value={tutorCourseId}
                onChange={(e) => setTutorCourseId(e.target.value)}
                className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground"
              >
                <option value="">General Study</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} &mdash; {c.name}
                  </option>
                ))}
              </select>
            </div>
            {tutorMessages.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setTutorMessages([])}
              >
                Clear Chat
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              'Explain this topic like I am a beginner with a real-world analogy.',
              'Give me 3 exam-style practice MCQs with answers hidden at the bottom.',
              'Create a concise 1-page exam revision cheat sheet.',
              'Break down the hardest concept in this course step-by-step.',
            ].map((preset, idx) => (
              <button
                key={idx}
                type="button"
                disabled={tutorLoading}
                onClick={() => handleSendTutor(preset)}
                className="rounded-md border border-border bg-background/60 px-2.5 py-1 text-[11px] text-muted hover:border-accent/40 hover:text-foreground cursor-pointer"
              >
                {preset.slice(0, 38)}...
              </button>
            ))}
          </div>

          <div className="h-80 space-y-3 overflow-y-auto rounded-xl border border-border bg-background/60 p-3.5">
            {tutorMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-muted">
                <Sparkles className="mb-2 h-5 w-5 text-accent" />
                <p>Ask your AI Tutor anything &mdash; concepts, derivations, code, or exam prep.</p>
              </div>
            ) : (
              tutorMessages.map((m, idx) => (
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
                    {m.role === 'user' ? 'You' : 'AI Tutor'}
                  </div>
                  <pre className="whitespace-pre-wrap font-sans">{m.text}</pre>
                </div>
              ))
            )}
          </div>

          {tutorError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
              {tutorError}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSendTutor()
            }}
            className="flex gap-2"
          >
            <Input
              value={tutorInput}
              onChange={(e) => setTutorInput(e.target.value)}
              placeholder="Ask a question or paste a problem..."
              className="text-xs"
            />
            <Button type="submit" size="sm" disabled={tutorLoading}>
              {tutorLoading ? 'Thinking...' : 'Send'}
            </Button>
          </form>
        </div>
      )}

      {/* Courses & 75% Attendance Tab */}
      {tab === 'courses' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddCourseSubmit}
            className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-4"
          >
            <Input
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder="Code (e.g. CS301)"
              className="w-32 font-mono text-xs"
            />
            <Input
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="Course name..."
              className="min-w-[200px] flex-1 text-xs"
            />
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add Course
            </Button>
          </form>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const pct =
                c.total === 0 ? 100 : Math.round((c.attended / c.total) * 100)
              const below = c.total > 0 && pct < c.targetPercent
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-border bg-surface p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="muted" className="font-mono">
                        {c.code}
                      </Badge>
                      <h3 className="mt-1.5 text-sm font-semibold text-foreground">
                        {c.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCourse(c.id)}
                      className="text-muted hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span
                      className={cn(
                        'font-mono text-2xl font-semibold tabular-nums',
                        below ? 'text-amber-400' : 'text-accent',
                      )}
                    >
                      {pct}%
                    </span>
                    <span className="font-mono text-xs text-muted tabular-nums">
                      {c.attended}/{c.total} classes
                    </span>
                  </div>

                  <p className="text-[11px] text-muted">
                    {calcAttendanceAdvice(c.attended, c.total, c.targetPercent)}
                  </p>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => onMarkAttendance(c.id, true)}
                    >
                      + Attended
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => onMarkAttendance(c.id, false)}
                    >
                      + Missed
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Assignments & Exams Tab */}
      {tab === 'assignments' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddAssignmentSubmit}
            className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-4"
          >
            <Input
              value={asgTitle}
              onChange={(e) => setAsgTitle(e.target.value)}
              placeholder="Assignment, lab, or exam title..."
              className="min-w-[200px] flex-1 text-xs"
            />
            <select
              value={asgCourseId}
              onChange={(e) => setAsgCourseId(e.target.value)}
              className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
            <select
              value={asgKind}
              onChange={(e) =>
                setAsgKind(e.target.value as StudentAssignment['kind'])
              }
              className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground"
            >
              <option value="assignment">Assignment</option>
              <option value="lab">Lab</option>
              <option value="exam">Exam</option>
            </select>
            <Input
              type="date"
              value={asgDue}
              onChange={(e) => setAsgDue(e.target.value)}
              className="w-36 font-mono text-xs"
            />
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </form>

          <div className="space-y-2">
            {assignments.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleAssignment(a.id)}
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded border cursor-pointer',
                      a.completed
                        ? 'border-accent bg-accent text-accent-foreground'
                        : 'border-border',
                    )}
                  >
                    {a.completed && <Check className="h-3 w-3" />}
                  </button>
                  <div className="min-w-0">
                    <div
                      className={cn(
                        'truncate text-sm font-medium',
                        a.completed ? 'text-muted line-through' : 'text-foreground',
                      )}
                    >
                      {a.title}
                    </div>
                    <div className="font-mono text-[11px] text-muted">
                      {courseMap[a.courseId]?.code ?? 'General'} &middot; Due {a.dueDate}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={a.kind === 'exam' ? 'danger' : 'muted'}>
                    {a.kind}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => onDeleteAssignment(a.id)}
                    className="text-muted hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
