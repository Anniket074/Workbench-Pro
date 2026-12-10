import { useState } from 'react'
import {
  Check,
  Download,
  FileDown,
  KeyRound,
  Palette,
  Plus,
  Power,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { generateWithGemini, listGeminiModels } from '@/lib/gemini'
import { BUILTIN_THEMES, type UIThemePreset } from '@/lib/themes'
import { cn } from '@/lib/utils'
import type { UserProfile, WorkspaceData, WorkspaceSettings } from '@/types/workspace'

interface SettingsDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly data: WorkspaceData
  readonly onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void
  readonly onUpdateProfile: (patch: Partial<UserProfile>) => void
  readonly onSelectTheme: (themeId: string) => void
  readonly onAddCustomTheme: (theme: UIThemePreset) => void
  readonly onDeleteCustomTheme: (id: string) => void
  readonly onImportWorkspace: (data: WorkspaceData) => void
}

const ACCENT_PRESETS = [
  { name: 'Studio Teal', value: '#14B8A6' },
  { name: 'Warm Amber', value: '#D97706' },
  { name: 'Cobalt', value: '#3B82F6' },
  { name: 'Sage', value: '#10B981' },
  { name: 'Rose Slate', value: '#E11D48' },
]

const DEFAULT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.5-pro',
]

export function SettingsDialog({
  open,
  onOpenChange,
  data,
  onUpdateSettings,
  onUpdateProfile,
  onSelectTheme,
  onAddCustomTheme,
  onDeleteCustomTheme,
  onImportWorkspace,
}: SettingsDialogProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [testingKey, setTestingKey] = useState(false)
  const [loadingModels, setLoadingModels] = useState(false)
  const [availableModels, setAvailableModels] = useState<string[]>(DEFAULT_MODELS)

  // Custom theme builder state
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customIsDark, setCustomIsDark] = useState(true)
  const [customBg, setCustomBg] = useState('#111318')
  const [customSurface, setCustomSurface] = useState('#191D24')
  const [customFg, setCustomFg] = useState('#F4F4F5')
  const [customAccent, setCustomAccent] = useState('#14B8A6')

  async function handleRefreshModels() {
    setLoadingModels(true)
    setStatusMessage(null)
    try {
      const fetched = await listGeminiModels(data.settings.geminiApiKey)
      if (fetched.length > 0) {
        setAvailableModels(fetched)
        if (!fetched.includes(data.settings.geminiModel)) {
          onUpdateSettings({ geminiModel: fetched[0] })
        }
        setStatusMessage(`Loaded ${fetched.length} models from your Gemini API key.`)
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : String(err))
    } finally {
      setLoadingModels(false)
    }
  }

  async function handleTestGemini() {
    setTestingKey(true)
    setStatusMessage(null)
    try {
      const reply = await generateWithGemini({
        apiKey: data.settings.geminiApiKey,
        model: data.settings.geminiModel,
        prompt: 'Reply with exactly: Gemini connected.',
      })
      setStatusMessage(`AI Ready (${data.settings.geminiModel}): ${reply}`)
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : String(err))
    } finally {
      setTestingKey(false)
    }
  }

  function handleSaveCustomTheme(e: React.FormEvent) {
    e.preventDefault()
    if (!customName.trim()) return
    const preset: UIThemePreset = {
      id: `custom-${Date.now().toString(36)}`,
      name: customName.trim(),
      isDark: customIsDark,
      bg: customBg,
      fg: customFg,
      surface: customSurface,
      surfaceElevated: customSurface,
      muted: customIsDark ? '#A1A1AA' : '#71717A',
      border: customIsDark ? 'rgba(255,255,255,0.1)' : 'rgba(24,24,27,0.1)',
      accent: customAccent,
      accentFg: customIsDark ? '#091312' : '#FFFFFF',
    }
    onAddCustomTheme(preset)
    setCustomName('')
    setShowCustomForm(false)
    setStatusMessage(`Applied custom theme "${preset.name}".`)
  }

  async function handleExportJson() {
    if (window.workbench?.backup) {
      const res = await window.workbench.backup.exportJson(JSON.stringify(data, null, 2))
      if (res.ok) setStatusMessage(`Exported backup to ${res.path}`)
    } else {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `workbench-pro-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setStatusMessage('Downloaded JSON backup.')
    }
  }

  async function handleImportJson() {
    if (!window.workbench?.backup) return
    const res = await window.workbench.backup.importJson()
    if (res.ok && res.data) {
      onImportWorkspace(res.data)
      setStatusMessage('Workspace backup restored successfully.')
    }
  }

  async function handleExportMarkdown() {
    if (!window.workbench?.backup) return
    const res = await window.workbench.backup.exportMarkdown(
      data.notes.map((n) => ({ title: n.title, content: n.content })),
    )
    if (res.ok) {
      setStatusMessage(`Exported ${res.count} notes as .md files to ${res.path}`)
    }
  }

  const modelOptions = availableModels.includes(data.settings.geminiModel)
    ? availableModels
    : [data.settings.geminiModel, ...availableModels]

  const allThemes = [...BUILTIN_THEMES, ...(data.settings.customThemes ?? [])]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Profile, Themes, Gemini AI &amp; Backups</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Local Profile */}
          <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <User className="h-3.5 w-3.5 text-accent" />
              Local Profile
            </span>
            <Input
              value={data.profile.name}
              onChange={(e) => onUpdateProfile({ name: e.target.value })}
              placeholder="Your Name"
              className="text-xs"
            />
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-foreground">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.profile.isStudent}
                  onChange={(e) => onUpdateProfile({ isStudent: e.target.checked })}
                  className="accent-teal-500"
                />
                Student Hub
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.profile.isYouTuber}
                  onChange={(e) => onUpdateProfile({ isYouTuber: e.target.checked })}
                  className="accent-teal-500"
                />
                YouTube Studio
              </label>
            </div>
          </div>

          {/* Google Gemini API Key */}
          <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                Google Gemini AI Key
              </span>
              {data.settings.geminiApiKey.trim() && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-accent">
                  <Check className="h-3 w-3" />
                  Saved locally
                </span>
              )}
            </div>

            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
              <Input
                type="password"
                value={data.settings.geminiApiKey}
                onChange={(e) => onUpdateSettings({ geminiApiKey: e.target.value })}
                placeholder="Paste AIza... Google Gemini API key"
                className="pl-8 font-mono text-xs"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={data.settings.geminiModel}
                onChange={(e) => onUpdateSettings({ geminiModel: e.target.value })}
                className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 text-xs text-foreground"
              >
                {modelOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <Button
                size="icon"
                variant="outline"
                onClick={handleRefreshModels}
                disabled={loadingModels || !data.settings.geminiApiKey.trim()}
                title="Load available models from your API key"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', loadingModels && 'animate-spin')} />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleTestGemini}
                disabled={testingKey || !data.settings.geminiApiKey.trim()}
              >
                {testingKey ? 'Testing...' : 'Test Key'}
              </Button>
            </div>
          </div>

          {/* UI Themes + Custom Theme Builder */}
          <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Palette className="h-3.5 w-3.5 text-accent" />
                UI Themes
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowCustomForm((v) => !v)}
              >
                <Plus className="h-3.5 w-3.5" />
                Custom Theme
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {allThemes.map((t) => {
                const isCustom = t.id.startsWith('custom-')
                const active = data.settings.themeId === t.id
                return (
                  <div key={t.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectTheme(t.id)}
                      className={cn(
                        'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs cursor-pointer',
                        active
                          ? 'border-accent bg-accent/15 text-foreground font-medium'
                          : 'border-border bg-surface text-muted hover:text-foreground',
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/20"
                        style={{ backgroundColor: t.accent }}
                      />
                      {t.name}
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomTheme(t.id)}
                        className="text-muted hover:text-red-400 cursor-pointer"
                        title="Delete custom theme"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            {showCustomForm && (
              <form
                onSubmit={handleSaveCustomTheme}
                className="mt-2 space-y-2.5 border-t border-border pt-3"
              >
                <div className="flex gap-2">
                  <Input
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Custom theme name..."
                    className="h-8 flex-1 text-xs"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customIsDark}
                      onChange={(e) => setCustomIsDark(e.target.checked)}
                      className="accent-teal-500"
                    />
                    Dark
                  </label>
                </div>
                <div className="grid grid-cols-4 gap-2 text-[11px] text-muted">
                  <label className="flex flex-col gap-1">
                    Background
                    <input
                      type="color"
                      value={customBg}
                      onChange={(e) => setCustomBg(e.target.value)}
                      className="h-7 w-full cursor-pointer rounded border border-border bg-transparent"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    Surface
                    <input
                      type="color"
                      value={customSurface}
                      onChange={(e) => setCustomSurface(e.target.value)}
                      className="h-7 w-full cursor-pointer rounded border border-border bg-transparent"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    Text
                    <input
                      type="color"
                      value={customFg}
                      onChange={(e) => setCustomFg(e.target.value)}
                      className="h-7 w-full cursor-pointer rounded border border-border bg-transparent"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    Accent
                    <input
                      type="color"
                      value={customAccent}
                      onChange={(e) => setCustomAccent(e.target.value)}
                      className="h-7 w-full cursor-pointer rounded border border-border bg-transparent"
                    />
                  </label>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm">
                    Save &amp; Apply Theme
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Accent Override */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted">Quick Accent Color</label>
            <div className="flex items-center gap-2.5">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  title={preset.name}
                  onClick={() => onUpdateSettings({ accentColor: preset.value })}
                  className={cn(
                    'h-7 w-7 rounded-full border-2 transition-transform cursor-pointer',
                    data.settings.accentColor === preset.value
                      ? 'scale-110 border-foreground'
                      : 'border-transparent opacity-80 hover:opacity-100',
                  )}
                  style={{ backgroundColor: preset.value }}
                />
              ))}
            </div>
          </div>

          {/* Density */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-foreground">Interface Density</div>
              <div className="text-xs text-muted">Adjust spacing across cards and lists</div>
            </div>
            <div className="flex rounded-lg border border-border p-0.5">
              {(['comfortable', 'compact'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onUpdateSettings({ density: d })}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs capitalize cursor-pointer',
                    data.settings.density === d
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted hover:text-foreground',
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Minimize to Tray */}
          {window.workbench?.window && (
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Keep Running in System Tray
                </div>
                <div className="text-xs text-muted">
                  Close button hides to tray; summon with Ctrl+Shift+Space
                </div>
              </div>
              <input
                type="checkbox"
                checked={data.settings.minimizeToTray}
                onChange={(e) => onUpdateSettings({ minimizeToTray: e.target.checked })}
                className="h-4 w-4 accent-teal-500 cursor-pointer"
              />
            </div>
          )}

          {/* Backups */}
          <div className="space-y-2 border-t border-border pt-4">
            <label className="text-xs font-medium text-muted">
              Data Backup &amp; Export
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={handleExportJson}>
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </Button>
              {window.workbench?.backup && (
                <>
                  <Button variant="outline" size="sm" onClick={handleImportJson}>
                    <Upload className="h-3.5 w-3.5" />
                    Import JSON
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="col-span-2"
                    onClick={handleExportMarkdown}
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Export All Notes as Markdown (.md)
                  </Button>
                </>
              )}
            </div>
          </div>

          {statusMessage && (
            <p className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 font-mono text-[11px] text-foreground break-words">
              {statusMessage}
            </p>
          )}

          {window.workbench?.window && (
            <div className="flex justify-end border-t border-border pt-3">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => window.workbench?.window.quit()}
              >
                <Power className="h-3.5 w-3.5" />
                Quit Workbench Completely
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
