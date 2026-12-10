import { useCallback, useEffect, useRef, useState } from 'react'
import { INITIAL_WORKSPACE_DATA } from '@/data/initialData'
import { applyThemeToDocument, BUILTIN_THEMES, type UIThemePreset } from '@/lib/themes'
import type {
  ClipboardEntry,
  FocusSessionRecord,
  HabitItem,
  HandwrittenNote,
  LauncherItem,
  PlannerBlock,
  SavedSong,
  SnippetItem,
  StudentAssignment,
  StudentCourse,
  TaskPriority,
  TaskStatus,
  UserProfile,
  WorkspaceData,
  WorkspaceNote,
  WorkspaceProject,
  WorkspaceSettings,
  WorkspaceTask,
  YouTubeVideo,
} from '@/types/workspace'

const LOCAL_STORAGE_KEY = 'workbench_pro_workspace_v1'

function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function normalizeModel(model?: string) {
  if (!model || model.startsWith('gemini-2.')) {
    return 'gemini-3.5-flash-lite'
  }
  return model
}

export function useWorkspace() {
  const [data, setData] = useState<WorkspaceData>(INITIAL_WORKSPACE_DATA)
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const saveTimer = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        if (window.workbench?.workspace) {
          const remote = await window.workbench.workspace.load()
          if (active && remote) {
            setData({
              ...INITIAL_WORKSPACE_DATA,
              ...remote,
              settings: {
                ...INITIAL_WORKSPACE_DATA.settings,
                ...remote.settings,
                geminiModel: normalizeModel(remote.settings?.geminiModel),
              },
            })
          }
        } else {
          const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
          if (active && raw) {
            const parsed = JSON.parse(raw)
            setData({
              ...INITIAL_WORKSPACE_DATA,
              ...parsed,
              settings: {
                ...INITIAL_WORKSPACE_DATA.settings,
                ...parsed.settings,
                geminiModel: normalizeModel(parsed.settings?.geminiModel),
              },
            })
          }
        }
      } catch {
        // Keep initial data on parse failure
      } finally {
        if (active) setLoaded(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  // Subscribe to Electron clipboard watcher
  useEffect(() => {
    if (!window.workbench?.clipboard) return
    return window.workbench.clipboard.onChanged((text) => {
      setData((prev) => {
        const existing = prev.clipboardHistory.find((c) => c.text === text)
        const filtered = prev.clipboardHistory.filter((c) => c.text !== text)
        const nextEntry: ClipboardEntry = {
          id: existing?.id ?? createId('clip'),
          text,
          copiedAt: new Date().toISOString(),
          pinned: existing?.pinned ?? false,
        }
        const pinnedItems = filtered.filter((c) => c.pinned)
        const unpinnedItems = filtered.filter((c) => !c.pinned).slice(0, 39)
        return {
          ...prev,
          clipboardHistory: [nextEntry, ...pinnedItems, ...unpinnedItems],
        }
      })
    })
  }, [])

  // Sync theme, custom theme colors, and density CSS variables
  useEffect(() => {
    const allThemes = [...BUILTIN_THEMES, ...(data.settings.customThemes ?? [])]
    const activeTheme =
      allThemes.find((t) => t.id === data.settings.themeId) ??
      (data.theme === 'light' ? BUILTIN_THEMES[1] : BUILTIN_THEMES[0])
    applyThemeToDocument(activeTheme, data.settings.accentColor)
    document.documentElement.dataset.density = data.settings.density
  }, [data.theme, data.settings])

  // Debounced auto-save
  useEffect(() => {
    if (!loaded) return
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    setSaving(true)
    saveTimer.current = window.setTimeout(async () => {
      try {
        if (window.workbench?.workspace) {
          await window.workbench.workspace.save(data)
        } else {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data))
        }
      } finally {
        setSaving(false)
      }
    }, 300)
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
    }
  }, [data, loaded])

  const toggleTheme = useCallback(() => {
    setData((prev) => {
      const nextDark = prev.theme !== 'dark'
      const nextThemeId = nextDark ? 'obsidian' : 'alabaster'
      const preset = BUILTIN_THEMES.find((t) => t.id === nextThemeId)!
      return {
        ...prev,
        theme: nextDark ? 'dark' : 'light',
        settings: {
          ...prev.settings,
          themeId: nextThemeId,
          accentColor: preset.accent,
        },
      }
    })
  }, [])

  const selectTheme = useCallback((themeId: string) => {
    setData((prev) => {
      const all = [...BUILTIN_THEMES, ...(prev.settings.customThemes ?? [])]
      const found = all.find((t) => t.id === themeId)
      if (!found) return prev
      return {
        ...prev,
        theme: found.isDark ? 'dark' : 'light',
        settings: {
          ...prev.settings,
          themeId: found.id,
          accentColor: found.accent,
        },
      }
    })
  }, [])

  const addCustomTheme = useCallback((theme: UIThemePreset) => {
    setData((prev) => ({
      ...prev,
      theme: theme.isDark ? 'dark' : 'light',
      settings: {
        ...prev.settings,
        customThemes: [...(prev.settings.customThemes ?? []), theme],
        themeId: theme.id,
        accentColor: theme.accent,
      },
    }))
  }, [])

  const deleteCustomTheme = useCallback((id: string) => {
    setData((prev) => {
      const remaining = (prev.settings.customThemes ?? []).filter((t) => t.id !== id)
      const resetToDefault = prev.settings.themeId === id
      return {
        ...prev,
        settings: {
          ...prev.settings,
          customThemes: remaining,
          themeId: resetToDefault ? 'obsidian' : prev.settings.themeId,
          accentColor: resetToDefault ? '#14B8A6' : prev.settings.accentColor,
        },
      }
    })
  }, [])

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setData((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }))
  }, [])

  const completeOnboarding = useCallback(
    (input: {
      profile: Omit<UserProfile, 'onboarded'>
      geminiApiKey: string
      themeId: string
    }) => {
      setData((prev) => {
        const allThemes = [...BUILTIN_THEMES, ...(prev.settings.customThemes ?? [])]
        const chosenTheme =
          allThemes.find((t) => t.id === input.themeId) ?? BUILTIN_THEMES[0]

        const nextProjects: WorkspaceProject[] = [
          { id: 'proj-general', name: 'Routine & General', color: chosenTheme.accent },
        ]
        const nextTasks: WorkspaceTask[] = []
        const nextCourses: StudentCourse[] = [...prev.studentCourses]
        const nextVideos: YouTubeVideo[] = [...prev.youtubeVideos]

        if (input.profile.hasWorkRoutine && input.profile.workFocus.trim()) {
          const workProjId = createId('proj')
          nextProjects.push({
            id: workProjId,
            name: input.profile.workFocus.trim().slice(0, 28),
            color: '#F59E0B',
          })
          nextTasks.push({
            id: createId('task'),
            title: `Plan primary milestones for ${input.profile.workFocus.trim()}`,
            description: 'Organized automatically from your local setup.',
            status: 'in_progress',
            priority: 'high',
            projectId: workProjId,
            createdAt: new Date().toISOString(),
          })
        }

        if (input.profile.isStudent && input.profile.studyField.trim()) {
          const subjects = input.profile.studyField
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
          if (subjects.length > 0) {
            nextCourses.splice(
              0,
              nextCourses.length,
              ...subjects.map((sub, i) => ({
                id: createId('crs'),
                name: sub,
                code: `SUB${i + 1}`,
                attended: 0,
                total: 0,
                targetPercent: 75,
              })),
            )
            nextTasks.push({
              id: createId('task'),
              title: `Upload or review notes for ${subjects[0]}`,
              description: 'Use Student Hub to digitize handwritten notes.',
              status: 'backlog',
              priority: 'medium',
              projectId: 'proj-general',
              createdAt: new Date().toISOString(),
            })
          }
        }

        if (input.profile.isYouTuber && input.profile.channelNiche.trim()) {
          nextVideos.unshift({
            id: createId('yt'),
            title: `First ${input.profile.channelNiche.trim()} Video Idea`,
            idea: `Created for ${input.profile.name}'s ${input.profile.channelNiche.trim()} channel.`,
            stage: 'idea',
            script: '',
            chapters: '00:00 Intro\n',
            description: '',
            tags: input.profile.channelNiche.trim(),
            checklist: [],
            updatedAt: new Date().toISOString(),
          })
        }

        if (input.profile.dailyGoal.trim()) {
          nextTasks.unshift({
            id: createId('task'),
            title: input.profile.dailyGoal.trim(),
            description: 'Your primary daily routine goal.',
            status: 'in_progress',
            priority: 'high',
            projectId: 'proj-general',
            createdAt: new Date().toISOString(),
          })
        }

        return {
          ...prev,
          profile: { ...input.profile, onboarded: true },
          theme: chosenTheme.isDark ? 'dark' : 'light',
          projects: nextProjects,
          tasks: nextTasks.length > 0 ? nextTasks : prev.tasks,
          studentCourses: nextCourses,
          youtubeVideos: nextVideos,
          settings: {
            ...prev.settings,
            themeId: chosenTheme.id,
            accentColor: chosenTheme.accent,
            geminiApiKey: input.geminiApiKey.trim() || prev.settings.geminiApiKey,
          },
        }
      })
    },
    [],
  )

  const updateSettings = useCallback((patch: Partial<WorkspaceSettings>) => {
    if (typeof patch.minimizeToTray === 'boolean') {
      window.workbench?.window.setMinimizeToTray(patch.minimizeToTray)
    }
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }))
  }, [])

  const replaceWorkspaceData = useCallback((next: WorkspaceData) => {
    setData({
      ...INITIAL_WORKSPACE_DATA,
      ...next,
      settings: { ...INITIAL_WORKSPACE_DATA.settings, ...next.settings },
    })
  }, [])

  const updateScratchpad = useCallback((scratchpad: string) => {
    setData((prev) => ({ ...prev, scratchpad }))
  }, [])

  // Tasks
  const addTask = useCallback(
    (input: {
      title: string
      description?: string
      priority?: TaskPriority
      status?: TaskStatus
      projectId?: string
      dueDate?: string
    }) => {
      const task: WorkspaceTask = {
        id: createId('task'),
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        priority: input.priority ?? 'medium',
        status: input.status ?? 'backlog',
        projectId: input.projectId ?? 'proj-general',
        dueDate: input.dueDate,
        createdAt: new Date().toISOString(),
      }
      setData((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }))
      return task
    },
    [],
  )

  const updateTask = useCallback((id: string, patch: Partial<WorkspaceTask>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }))
  }, [])

  const deleteTask = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }))
  }, [])

  // Projects
  const addProject = useCallback((name: string, color: string) => {
    const project: WorkspaceProject = {
      id: createId('proj'),
      name: name.trim(),
      color,
    }
    setData((prev) => ({ ...prev, projects: [...prev.projects, project] }))
    return project
  }, [])

  // Notes
  const addNote = useCallback((title = 'Untitled Note', content = '') => {
    const note: WorkspaceNote = {
      id: createId('note'),
      title,
      content,
      tags: [],
      pinned: false,
      updatedAt: new Date().toISOString(),
    }
    setData((prev) => ({ ...prev, notes: [note, ...prev.notes] }))
    return note
  }, [])

  const updateNote = useCallback((id: string, patch: Partial<WorkspaceNote>) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n,
      ),
    }))
  }, [])

  const deleteNote = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }))
  }, [])

  // Planner Blocks
  const addPlannerBlock = useCallback(
    (block: Omit<PlannerBlock, 'id' | 'completed'>) => {
      const next: PlannerBlock = {
        ...block,
        id: createId('blk'),
        completed: false,
      }
      setData((prev) => ({ ...prev, plannerBlocks: [...prev.plannerBlocks, next] }))
      return next
    },
    [],
  )

  const togglePlannerBlock = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      plannerBlocks: prev.plannerBlocks.map((b) =>
        b.id === id ? { ...b, completed: !b.completed } : b,
      ),
    }))
  }, [])

  const deletePlannerBlock = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      plannerBlocks: prev.plannerBlocks.filter((b) => b.id !== id),
    }))
  }, [])

  // Focus Sessions
  const recordFocusSession = useCallback((label: string, minutes: number) => {
    const record: FocusSessionRecord = {
      id: createId('focus'),
      label,
      minutes,
      completedAt: new Date().toISOString(),
    }
    setData((prev) => ({
      ...prev,
      focusSessions: [record, ...prev.focusSessions],
    }))
  }, [])

  // Habits
  const addHabit = useCallback((name: string) => {
    const habit: HabitItem = {
      id: createId('hab'),
      name: name.trim(),
      completedDates: [],
    }
    setData((prev) => ({ ...prev, habits: [...prev.habits, habit] }))
  }, [])

  const toggleHabitToday = useCallback((id: string, dateStr: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h
        const has = h.completedDates.includes(dateStr)
        return {
          ...h,
          completedDates: has
            ? h.completedDates.filter((d) => d !== dateStr)
            : [...h.completedDates, dateStr],
        }
      }),
    }))
  }, [])

  const deleteHabit = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }))
  }, [])

  // YouTube Studio
  const addYouTubeVideo = useCallback((title: string, idea = '') => {
    const video: YouTubeVideo = {
      id: createId('yt'),
      title: title.trim() || 'Untitled Video',
      idea: idea.trim(),
      stage: 'idea',
      script: '',
      chapters: '00:00 Intro\n',
      description: '',
      tags: '',
      updatedAt: new Date().toISOString(),
    }
    setData((prev) => ({ ...prev, youtubeVideos: [video, ...prev.youtubeVideos] }))
    return video
  }, [])

  const updateYouTubeVideo = useCallback(
    (id: string, patch: Partial<YouTubeVideo>) => {
      setData((prev) => ({
        ...prev,
        youtubeVideos: prev.youtubeVideos.map((v) =>
          v.id === id ? { ...v, ...patch, updatedAt: new Date().toISOString() } : v,
        ),
      }))
    },
    [],
  )

  const deleteYouTubeVideo = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      youtubeVideos: prev.youtubeVideos.filter((v) => v.id !== id),
    }))
  }, [])

  // Student Hub
  const addStudentCourse = useCallback(
    (name: string, code: string, targetPercent = 75) => {
      const course: StudentCourse = {
        id: createId('crs'),
        name: name.trim(),
        code: code.trim().toUpperCase(),
        attended: 0,
        total: 0,
        targetPercent,
      }
      setData((prev) => ({
        ...prev,
        studentCourses: [...prev.studentCourses, course],
      }))
      return course
    },
    [],
  )

  const markCourseAttendance = useCallback((id: string, attended: boolean) => {
    setData((prev) => ({
      ...prev,
      studentCourses: prev.studentCourses.map((c) =>
        c.id === id
          ? {
              ...c,
              attended: c.attended + (attended ? 1 : 0),
              total: c.total + 1,
            }
          : c,
      ),
    }))
  }, [])

  const deleteStudentCourse = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      studentCourses: prev.studentCourses.filter((c) => c.id !== id),
    }))
  }, [])

  const addStudentAssignment = useCallback(
    (input: Omit<StudentAssignment, 'id' | 'completed'>) => {
      const next: StudentAssignment = {
        ...input,
        id: createId('asg'),
        completed: false,
      }
      setData((prev) => ({
        ...prev,
        studentAssignments: [next, ...prev.studentAssignments],
      }))
    },
    [],
  )

  const toggleStudentAssignment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      studentAssignments: prev.studentAssignments.map((a) =>
        a.id === id ? { ...a, completed: !a.completed } : a,
      ),
    }))
  }, [])

  const deleteStudentAssignment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      studentAssignments: prev.studentAssignments.filter((a) => a.id !== id),
    }))
  }, [])

  const addHandwrittenNote = useCallback(
    (input: Omit<HandwrittenNote, 'id' | 'createdAt'>) => {
      const next: HandwrittenNote = {
        ...input,
        id: createId('hw'),
        createdAt: new Date().toISOString(),
      }
      setData((prev) => ({
        ...prev,
        handwrittenNotes: [next, ...prev.handwrittenNotes],
      }))
      return next
    },
    [],
  )

  const updateHandwrittenNote = useCallback(
    (id: string, patch: Partial<HandwrittenNote>) => {
      setData((prev) => ({
        ...prev,
        handwrittenNotes: prev.handwrittenNotes.map((h) =>
          h.id === id ? { ...h, ...patch } : h,
        ),
      }))
    },
    [],
  )

  const deleteHandwrittenNote = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      handwrittenNotes: prev.handwrittenNotes.filter((h) => h.id !== id),
    }))
  }, [])

  // Clipboard & Snippets
  const copyText = useCallback(async (text: string) => {
    if (window.workbench?.clipboard) {
      await window.workbench.clipboard.write(text)
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
    }
  }, [])

  const toggleClipboardPin = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      clipboardHistory: prev.clipboardHistory.map((c) =>
        c.id === id ? { ...c, pinned: !c.pinned } : c,
      ),
    }))
  }, [])

  const deleteClipboardEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      clipboardHistory: prev.clipboardHistory.filter((c) => c.id !== id),
    }))
  }, [])

  const clearUnpinnedClipboard = useCallback(() => {
    setData((prev) => ({
      ...prev,
      clipboardHistory: prev.clipboardHistory.filter((c) => c.pinned),
    }))
  }, [])

  const addSnippet = useCallback((title: string, content: string, category: string) => {
    const next: SnippetItem = {
      id: createId('snip'),
      title: title.trim(),
      content,
      category: category.trim() || 'General',
    }
    setData((prev) => ({ ...prev, snippets: [next, ...prev.snippets] }))
  }, [])

  const deleteSnippet = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      snippets: prev.snippets.filter((s) => s.id !== id),
    }))
  }, [])

  // Saved Focus Songs
  const addSavedSong = useCallback(
    (title: string, query: string, videoId?: string) => {
      const next: SavedSong = {
        id: createId('song'),
        title: title.trim(),
        query: query.trim(),
        videoId,
      }
      setData((prev) => ({
        ...prev,
        savedSongs: [next, ...(prev.savedSongs ?? [])],
      }))
    },
    [],
  )

  const deleteSavedSong = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      savedSongs: (prev.savedSongs ?? []).filter((s) => s.id !== id),
    }))
  }, [])

  // Launcher
  const addLauncherItem = useCallback((item: Omit<LauncherItem, 'id'>) => {
    const next: LauncherItem = { ...item, id: createId('lnch') }
    setData((prev) => ({ ...prev, launcherItems: [...prev.launcherItems, next] }))
    return next
  }, [])

  const deleteLauncherItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      launcherItems: prev.launcherItems.filter((item) => item.id !== id),
    }))
  }, [])

  const launchTarget = useCallback(async (item: LauncherItem) => {
    if (item.kind === 'url') {
      if (window.workbench?.shell) {
        await window.workbench.shell.openExternal(item.target)
      } else {
        window.open(item.target, '_blank', 'noopener,noreferrer')
      }
      return { ok: true }
    }
    if (window.workbench?.shell) {
      return window.workbench.shell.openPath(item.target)
    }
    return { ok: false, error: 'Local file launching requires the desktop Electron app.' }
  }, [])

  return {
    data,
    loaded,
    saving,
    toggleTheme,
    selectTheme,
    addCustomTheme,
    deleteCustomTheme,
    updateProfile,
    completeOnboarding,
    updateSettings,
    replaceWorkspaceData,
    updateScratchpad,
    addTask,
    updateTask,
    deleteTask,
    addProject,
    addNote,
    updateNote,
    deleteNote,
    addPlannerBlock,
    togglePlannerBlock,
    deletePlannerBlock,
    recordFocusSession,
    addHabit,
    toggleHabitToday,
    deleteHabit,
    addYouTubeVideo,
    updateYouTubeVideo,
    deleteYouTubeVideo,
    addStudentCourse,
    markCourseAttendance,
    deleteStudentCourse,
    addStudentAssignment,
    toggleStudentAssignment,
    deleteStudentAssignment,
    addHandwrittenNote,
    updateHandwrittenNote,
    deleteHandwrittenNote,
    copyText,
    toggleClipboardPin,
    deleteClipboardEntry,
    clearUnpinnedClipboard,
    addSnippet,
    deleteSnippet,
    addSavedSong,
    deleteSavedSong,
    addLauncherItem,
    deleteLauncherItem,
    launchTarget,
  }
}
