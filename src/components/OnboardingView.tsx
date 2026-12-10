import { useState } from 'react'
import { Briefcase, Check, GraduationCap, KeyRound, Sparkles, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BUILTIN_THEMES } from '@/lib/themes'
import { cn } from '@/lib/utils'
import type { UserProfile } from '@/types/workspace'

interface OnboardingViewProps {
  readonly currentThemeId: string
  readonly onPreviewTheme: (themeId: string) => void
  readonly onComplete: (input: {
    profile: Omit<UserProfile, 'onboarded'>
    geminiApiKey: string
    themeId: string
  }) => void
}

export function OnboardingView({
  currentThemeId,
  onPreviewTheme,
  onComplete,
}: OnboardingViewProps) {
  const [name, setName] = useState('')
  const [isStudent, setIsStudent] = useState(true)
  const [isYouTuber, setIsYouTuber] = useState(true)
  const [hasWorkRoutine, setHasWorkRoutine] = useState(true)
  const [studyField, setStudyField] = useState('')
  const [channelNiche, setChannelNiche] = useState('')
  const [workFocus, setWorkFocus] = useState('')
  const [dailyGoal, setDailyGoal] = useState('')
  const [geminiApiKey, setGeminiApiKey] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    onComplete({
      profile: {
        name: name.trim(),
        isStudent,
        isYouTuber,
        hasWorkRoutine,
        studyField: studyField.trim(),
        channelNiche: channelNiche.trim(),
        workFocus: workFocus.trim(),
        dailyGoal: dailyGoal.trim(),
      },
      geminiApiKey,
      themeId: currentThemeId,
    })
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center overflow-y-auto bg-background p-4 sm:p-8">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl space-y-6 rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-2xl"
      >
        {/* Header */}
        <div className="space-y-1.5 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 border border-accent/30">
              <span className="h-2.5 w-2.5 rounded-xs bg-accent" />
            </div>
            <span className="font-mono text-xs uppercase tracking-wider text-accent">
              Local Setup &mdash; Stored 100% On Device
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Welcome to Workbench Pro
          </h1>
          <p className="text-xs text-muted">
            Tell us a little about yourself so your workspace, tasks, and AI assistants adapt to you and address you by name.
          </p>
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            Your Name *
          </label>
          <Input
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Anniket"
            className="text-sm"
          />
        </div>

        {/* Roles */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground">
            What do you use Workbench Pro for?
          </label>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {[
              {
                key: 'student',
                label: 'College Student',
                desc: 'Courses, attendance, handwritten notes AI & tutor',
                icon: GraduationCap,
                active: isStudent,
                toggle: () => setIsStudent((v) => !v),
              },
              {
                key: 'yt',
                label: 'YouTuber',
                desc: 'Ideas, 11 AI skills, thumbnails & manager',
                icon: Video,
                active: isYouTuber,
                toggle: () => setIsYouTuber((v) => !v),
              },
              {
                key: 'work',
                label: 'Work & Routine',
                desc: 'Tasks, boards, notes, planner & launcher',
                icon: Briefcase,
                active: hasWorkRoutine,
                toggle: () => setHasWorkRoutine((v) => !v),
              },
            ].map((role) => {
              const Icon = role.icon
              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={role.toggle}
                  className={cn(
                    'flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors cursor-pointer',
                    role.active
                      ? 'border-accent/60 bg-accent/12'
                      : 'border-border bg-background/50 hover:border-accent/30',
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon
                      className={cn(
                        'h-4 w-4',
                        role.active ? 'text-accent' : 'text-muted',
                      )}
                    />
                    {role.active && <Check className="h-3.5 w-3.5 text-accent" />}
                  </div>
                  <div className="mt-2 text-xs font-semibold text-foreground">
                    {role.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted">{role.desc}</div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Dynamic Details */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {isStudent && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">
                Main Subjects / Courses (comma separated)
              </label>
              <Input
                value={studyField}
                onChange={(e) => setStudyField(e.target.value)}
                placeholder="e.g. DSA, Operating Systems, Math"
                className="text-xs"
              />
            </div>
          )}

          {isYouTuber && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">
                YouTube Channel Niche
              </label>
              <Input
                value={channelNiche}
                onChange={(e) => setChannelNiche(e.target.value)}
                placeholder="e.g. Tech, Psychology, Coding"
                className="text-xs"
              />
            </div>
          )}

          {hasWorkRoutine && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted">
                Primary Work / Project Focus
              </label>
              <Input
                value={workFocus}
                onChange={(e) => setWorkFocus(e.target.value)}
                placeholder="e.g. App Development, Freelancing"
                className="text-xs"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              Top Daily Routine Goal (optional)
            </label>
            <Input
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              placeholder="e.g. 2h Deep Work + 1 Lecture Review"
              className="text-xs"
            />
          </div>
        </div>

        {/* Theme Picker */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground">
            Choose Your UI Theme
          </label>
          <div className="flex flex-wrap gap-2">
            {BUILTIN_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onPreviewTheme(t.id)}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer',
                  currentThemeId === t.id
                    ? 'border-accent bg-accent/15 text-foreground font-medium'
                    : 'border-border bg-background/60 text-muted hover:text-foreground',
                )}
              >
                <span
                  className="h-3 w-3 rounded-full border border-white/20"
                  style={{ backgroundColor: t.accent }}
                />
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Gemini Key */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <KeyRound className="h-3.5 w-3.5 text-accent" />
            Google Gemini API Key (optional &mdash; can add anytime in Settings)
          </label>
          <Input
            type="password"
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
            placeholder="Paste AIza... key"
            className="font-mono text-xs"
          />
        </div>

        <div className="flex items-center justify-end pt-2">
          <Button type="submit" size="lg" className="w-full sm:w-auto">
            <Sparkles className="h-4 w-4" />
            Organize &amp; Open Workspace
          </Button>
        </div>
      </form>
    </div>
  )
}
