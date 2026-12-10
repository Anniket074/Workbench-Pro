import type { UIThemePreset } from '@/lib/themes'

export type WorkspaceSection =
  | 'overview'
  | 'tasks'
  | 'notes'
  | 'planner'
  | 'youtube'
  | 'student'
  | 'mindmap'
  | 'clipboard'
  | 'launcher'

export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface WorkspaceProject {
  id: string
  name: string
  color: string
}

export interface WorkspaceTask {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  projectId: string
  dueDate?: string
  createdAt: string
}

export interface WorkspaceNote {
  id: string
  title: string
  content: string
  tags: string[]
  pinned: boolean
  updatedAt: string
}

export interface PlannerBlock {
  id: string
  title: string
  date: string // YYYY-MM-DD
  startHour: number // 6..22
  durationHours: number
  category: 'deep-work' | 'meeting' | 'admin' | 'break'
  completed: boolean
}

export interface FocusSessionRecord {
  id: string
  label: string
  minutes: number
  completedAt: string
}

export type LauncherKind = 'folder' | 'app' | 'file' | 'url'

export interface LauncherItem {
  id: string
  name: string
  target: string
  kind: LauncherKind
  group: string
}

export interface ClipboardEntry {
  id: string
  text: string
  copiedAt: string
  pinned: boolean
}

export interface SnippetItem {
  id: string
  title: string
  content: string
  category: string
}

export interface HabitItem {
  id: string
  name: string
  completedDates: string[] // YYYY-MM-DD
}

export type VideoStage =
  | 'idea'
  | 'scripting'
  | 'filming'
  | 'editing'
  | 'packaging'
  | 'published'

export interface YouTubeVideo {
  id: string
  title: string
  idea: string
  stage: VideoStage
  script: string
  chapters: string
  description: string
  tags: string
  checklist?: string[]
  thumbnailDataUrl?: string
  publishDate?: string
  updatedAt: string
}

export interface StudentCourse {
  id: string
  name: string
  code: string
  attended: number
  total: number
  targetPercent: number
}

export interface StudentAssignment {
  id: string
  title: string
  courseId: string
  kind: 'assignment' | 'exam' | 'lab'
  dueDate: string
  completed: boolean
}

export interface FlashcardItem {
  q: string
  a: string
}

export interface HandwrittenNote {
  id: string
  title: string
  courseId: string
  imageDataUrl: string
  transcript: string
  summary: string
  flashcards: FlashcardItem[]
  createdAt: string
}

export interface UserProfile {
  onboarded: boolean
  name: string
  isStudent: boolean
  isYouTuber: boolean
  hasWorkRoutine: boolean
  studyField: string
  channelNiche: string
  workFocus: string
  dailyGoal: string
}

export interface WorkspaceSettings {
  themeId: string
  customThemes: UIThemePreset[]
  accentColor: string
  density: 'comfortable' | 'compact'
  minimizeToTray: boolean
  geminiApiKey: string
  geminiModel: string
}

export interface DirEntry {
  name: string
  path: string
  isDir: boolean
  size: number
  modifiedAt: string
}

export interface SavedSong {
  id: string
  title: string
  query: string
  videoId?: string
}

export interface WorkspaceData {
  profile: UserProfile
  theme: 'dark' | 'light'
  projects: WorkspaceProject[]
  tasks: WorkspaceTask[]
  notes: WorkspaceNote[]
  plannerBlocks: PlannerBlock[]
  focusSessions: FocusSessionRecord[]
  launcherItems: LauncherItem[]
  clipboardHistory: ClipboardEntry[]
  snippets: SnippetItem[]
  habits: HabitItem[]
  youtubeVideos: YouTubeVideo[]
  studentCourses: StudentCourse[]
  studentAssignments: StudentAssignment[]
  handwrittenNotes: HandwrittenNote[]
  savedSongs: SavedSong[]
  settings: WorkspaceSettings
  scratchpad: string
}

declare global {
  interface Window {
    workbench?: {
      window: {
        minimize: () => Promise<void>
        maximize: () => Promise<boolean>
        close: () => Promise<void>
        quit: () => Promise<void>
        setMinimizeToTray: (enabled: boolean) => Promise<boolean>
        isMaximized: () => Promise<boolean>
        onMaximizedChange: (cb: (maximized: boolean) => void) => () => void
        onQuickCapture: (cb: () => void) => () => void
      }
      workspace: {
        load: () => Promise<WorkspaceData | null>
        save: (data: WorkspaceData) => Promise<{ ok: boolean; error?: string }>
      }
      shell: {
        openPath: (targetPath: string) => Promise<{ ok: boolean; error?: string }>
        openExternal: (url: string) => Promise<{ ok: boolean }>
        openInApp: (
          targetPath: string,
          appKind: 'vscode' | 'terminal' | 'explorer',
        ) => Promise<{ ok: boolean; error?: string }>
      }
      fs: {
        listDir: (
          dirPath: string,
        ) => Promise<{ ok: boolean; items: DirEntry[]; error?: string }>
      }
      dialog: {
        pickFile: () => Promise<string | null>
        pickFolder: () => Promise<string | null>
      }
      clipboard: {
        write: (text: string) => Promise<{ ok: boolean }>
        onChanged: (cb: (text: string) => void) => () => void
      }
      notify: {
        show: (title: string, body: string) => Promise<{ ok: boolean }>
      }
      backup: {
        exportJson: (jsonString: string) => Promise<{ ok: boolean; path?: string }>
        importJson: () => Promise<{ ok: boolean; data: WorkspaceData | null }>
        exportMarkdown: (
          notes: Array<{ title: string; content: string }>,
        ) => Promise<{ ok: boolean; count: number; path?: string }>
      }
      app: {
        getInfo: () => Promise<{ platform: string; dataPath: string; version: string }>
      }
    }
  }
}
