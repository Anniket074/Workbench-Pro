import { useEffect, useMemo, useState } from 'react'
import {
  CalendarClock,
  ClipboardList,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Network,
  Rocket,
  Video,
} from 'lucide-react'
import { Titlebar } from '@/components/layout/Titlebar'
import { Sidebar } from '@/components/layout/Sidebar'
import { CommandPalette } from '@/components/CommandPalette'
import { SettingsDialog } from '@/components/SettingsDialog'
import { OnboardingView } from '@/components/OnboardingView'
import { OverviewView } from '@/components/views/OverviewView'
import { TasksView } from '@/components/views/TasksView'
import { NotesView } from '@/components/views/NotesView'
import { PlannerView } from '@/components/views/PlannerView'
import { YouTubeView } from '@/components/views/YouTubeView'
import { StudentView } from '@/components/views/StudentView'
import { MindMapView } from '@/components/views/MindMapView'
import { ClipboardView } from '@/components/views/ClipboardView'
import { LauncherView } from '@/components/views/LauncherView'
import { useWorkspace } from '@/hooks/useWorkspace'
import { ambientAudio, type AmbientSoundKind } from '@/lib/ambientAudio'
import type { WorkspaceSection, WorkspaceTask } from '@/types/workspace'

const FOCUS_DURATIONS = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
}

export function App() {
  const {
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
  } = useWorkspace()

  const [section, setSection] = useState<WorkspaceSection>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)

  const [focusMode, setFocusMode] = useState<'focus' | 'short' | 'long'>('focus')
  const [focusSecondsLeft, setFocusSecondsLeft] = useState(FOCUS_DURATIONS.focus)
  const [focusRunning, setFocusRunning] = useState(false)
  const [focusLabel, setFocusLabel] = useState('Deep Work Sprint')
  const [ambientKind, setAmbientKind] = useState<AmbientSoundKind>('none')
  const [ambientVolume, setAmbientVolume] = useState(0.3)

  useEffect(() => {
    if (!focusRunning) return
    const timer = window.setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false)
          if (focusMode === 'focus') {
            recordFocusSession(focusLabel || 'Focus Sprint', 25)
            window.workbench?.notify.show(
              'Focus Sprint Complete',
              `Finished "${focusLabel || 'Focus Sprint'}" (25m). Time for a break.`,
            )
          } else {
            window.workbench?.notify.show(
              'Break Complete',
              'Ready to start your next Focus Sprint.',
            )
          }
          return FOCUS_DURATIONS[focusMode]
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [focusRunning, focusMode, focusLabel, recordFocusSession])

  useEffect(() => {
    if (!window.workbench?.window?.onQuickCapture) return
    return window.workbench.window.onQuickCapture(() => {
      setCommandOpen(true)
    })
  }, [])

  useEffect(() => {
    return () => ambientAudio.stop()
  }, [])

  function handleChangeAmbientKind(kind: AmbientSoundKind) {
    setAmbientKind(kind)
    ambientAudio.start(kind, ambientVolume)
  }

  function handleChangeAmbientVolume(vol: number) {
    setAmbientVolume(vol)
    ambientAudio.setVolume(vol)
  }

  function handleSelectFocusMode(mode: 'focus' | 'short' | 'long') {
    setFocusRunning(false)
    setFocusMode(mode)
    setFocusSecondsLeft(FOCUS_DURATIONS[mode])
  }

  function handleResetFocus() {
    setFocusRunning(false)
    setFocusSecondsLeft(FOCUS_DURATIONS[focusMode])
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((o) => !o)
        return
      }
      if (e.ctrlKey || e.metaKey) {
        const map: Record<string, WorkspaceSection> = {
          '1': 'overview',
          '2': 'tasks',
          '3': 'notes',
          '4': 'planner',
          '5': 'youtube',
          '6': 'student',
          '7': 'mindmap',
          '8': 'clipboard',
          '9': 'launcher',
        }
        if (map[e.key]) {
          e.preventDefault()
          setSection(map[e.key])
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const taskCountByProject = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const t of data.tasks) {
      if (t.status !== 'done') {
        counts[t.projectId] = (counts[t.projectId] ?? 0) + 1
      }
    }
    return counts
  }, [data.tasks])

  function handleToggleTaskDone(task: WorkspaceTask) {
    updateTask(task.id, {
      status: task.status === 'done' ? 'in_progress' : 'done',
    })
  }

  function handleCreateNoteQuick() {
    const created = addNote('Untitled Note', '')
    setSelectedNoteId(created.id)
    setSection('notes')
  }

  function handleSaveHandwrittenToNotes(title: string, content: string) {
    const created = addNote(title, content)
    setSelectedNoteId(created.id)
    setSection('notes')
  }

  if (loaded && !data.profile.onboarded) {
    return (
      <OnboardingView
        currentThemeId={data.settings.themeId}
        onPreviewTheme={selectTheme}
        onComplete={completeOnboarding}
      />
    )
  }

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-background text-foreground"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {data.settings.themeId === 'naruto-shinobi' && (
        <svg
          className="pointer-events-none fixed bottom-14 right-4 md:bottom-4 md:right-6 z-0 h-52 w-52 opacity-[0.07]"
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M100 100 C100 92, 108 92, 108 100 C108 112, 90 112, 90 100 C90 82, 118 82, 118 100 C118 124, 80 124, 80 100 C80 70, 130 70, 130 100 C130 136, 68 136, 68 100 C68 58, 142 58, 142 100 C142 148, 56 148, 56 100 C56 46, 154 46, 154 100 C154 162, 42 162, 42 100"
            stroke="#ff6b00"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      )}
      {data.settings.themeId === 'uchiha-itachi' && (
        <svg
          className="pointer-events-none fixed bottom-14 right-4 md:bottom-4 md:right-6 z-0 h-52 w-52 opacity-[0.08]"
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="100" cy="100" r="78" stroke="#dc2626" strokeWidth="5" />
          <circle cx="100" cy="100" r="18" fill="#dc2626" />
          <path
            d="M100 22 C126 56, 126 80, 100 100 M168 139 C130 139, 112 124, 100 100 M32 139 C52 104, 74 92, 100 100"
            stroke="#dc2626"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      )}
      {data.settings.themeId === 'kakashi-hatake' && (
        <svg
          className="pointer-events-none fixed bottom-14 right-4 md:bottom-4 md:right-6 z-0 h-52 w-52 opacity-[0.07]"
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="100" cy="100" r="78" stroke="#38bdf8" strokeWidth="4" strokeDasharray="14 8" />
          <path
            d="M112 30L64 108h36l-8 62 48-78h-36l8-62z"
            stroke="#38bdf8"
            strokeWidth="6"
            strokeLinejoin="round"
            fill="rgba(56,189,248,0.16)"
          />
        </svg>
      )}
      <Titlebar
        theme={data.theme}
        isNarutoTheme={data.settings.themeId === 'naruto-shinobi'}
        isItachiTheme={data.settings.themeId === 'uchiha-itachi'}
        isKakashiTheme={data.settings.themeId === 'kakashi-hatake'}
        saving={saving}
        onToggleTheme={toggleTheme}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        <Sidebar
          activeSection={section}
          collapsed={sidebarCollapsed}
          showYouTube={data.profile.isYouTuber}
          showStudent={data.profile.isStudent}
          isNarutoTheme={data.settings.themeId === 'naruto-shinobi'}
          isItachiTheme={data.settings.themeId === 'uchiha-itachi'}
          isKakashiTheme={data.settings.themeId === 'kakashi-hatake'}
          projects={data.projects}
          taskCountByProject={taskCountByProject}
          activeFocusRunning={focusRunning}
          onSelectSection={setSection}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />

        <main className="min-w-0 flex-1 overflow-y-auto">
          {section === 'overview' && (
            <OverviewView
              userName={data.profile.name}
              tasks={data.tasks}
              projects={data.projects}
              notes={data.notes}
              plannerBlocks={data.plannerBlocks}
              launcherItems={data.launcherItems}
              habits={data.habits}
              scratchpad={data.scratchpad}
              focusSecondsLeft={focusSecondsLeft}
              focusRunning={focusRunning}
              onToggleFocus={() => setFocusRunning((r) => !r)}
              onToggleHabitToday={toggleHabitToday}
              onUpdateScratchpad={updateScratchpad}
              onToggleTaskDone={handleToggleTaskDone}
              onNavigate={setSection}
              onOpenNewTask={() => setSection('tasks')}
              onLaunchItem={launchTarget}
            />
          )}

          {section === 'tasks' && (
            <TasksView
              tasks={data.tasks}
              projects={data.projects}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onDeleteTask={deleteTask}
            />
          )}

          {section === 'notes' && (
            <NotesView
              notes={data.notes}
              selectedNoteId={selectedNoteId}
              onSelectNote={setSelectedNoteId}
              onAddNote={handleCreateNoteQuick}
              onUpdateNote={updateNote}
              onDeleteNote={deleteNote}
            />
          )}

          {section === 'planner' && (
            <PlannerView
              blocks={data.plannerBlocks}
              focusSessions={data.focusSessions}
              habits={data.habits}
              tasks={data.tasks}
              savedSongs={data.savedSongs ?? []}
              focusSecondsLeft={focusSecondsLeft}
              focusMode={focusMode}
              focusRunning={focusRunning}
              focusLabel={focusLabel}
              ambientKind={ambientKind}
              ambientVolume={ambientVolume}
              isNarutoTheme={data.settings.themeId === 'naruto-shinobi'}
              isItachiTheme={data.settings.themeId === 'uchiha-itachi'}
              isKakashiTheme={data.settings.themeId === 'kakashi-hatake'}
              onChangeAmbientKind={handleChangeAmbientKind}
              onChangeAmbientVolume={handleChangeAmbientVolume}
              onChangeFocusLabel={setFocusLabel}
              onSelectFocusMode={handleSelectFocusMode}
              onToggleFocus={() => setFocusRunning((r) => !r)}
              onResetFocus={handleResetFocus}
              onAddBlock={addPlannerBlock}
              onToggleBlock={togglePlannerBlock}
              onDeleteBlock={deletePlannerBlock}
              onAddHabit={addHabit}
              onToggleHabit={toggleHabitToday}
              onDeleteHabit={deleteHabit}
              onAddSavedSong={addSavedSong}
              onDeleteSavedSong={deleteSavedSong}
            />
          )}

          {section === 'youtube' && (
            <YouTubeView
              userProfile={data.profile}
              videos={data.youtubeVideos}
              geminiApiKey={data.settings.geminiApiKey}
              geminiModel={data.settings.geminiModel}
              onAddVideo={addYouTubeVideo}
              onUpdateVideo={updateYouTubeVideo}
              onDeleteVideo={deleteYouTubeVideo}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {section === 'student' && (
            <StudentView
              userProfile={data.profile}
              courses={data.studentCourses}
              assignments={data.studentAssignments}
              handwrittenNotes={data.handwrittenNotes}
              geminiApiKey={data.settings.geminiApiKey}
              geminiModel={data.settings.geminiModel}
              onAddCourse={addStudentCourse}
              onMarkAttendance={markCourseAttendance}
              onDeleteCourse={deleteStudentCourse}
              onAddAssignment={addStudentAssignment}
              onToggleAssignment={toggleStudentAssignment}
              onDeleteAssignment={deleteStudentAssignment}
              onAddHandwrittenNote={addHandwrittenNote}
              onUpdateHandwrittenNote={updateHandwrittenNote}
              onDeleteHandwrittenNote={deleteHandwrittenNote}
              onSaveToNotes={handleSaveHandwrittenToNotes}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {section === 'mindmap' && (
            <MindMapView data={data} onNavigate={setSection} />
          )}

          {section === 'clipboard' && (
            <ClipboardView
              history={data.clipboardHistory}
              snippets={data.snippets}
              onCopyText={copyText}
              onTogglePin={toggleClipboardPin}
              onDeleteEntry={deleteClipboardEntry}
              onClearUnpinned={clearUnpinnedClipboard}
              onAddSnippet={addSnippet}
              onDeleteSnippet={deleteSnippet}
            />
          )}

          {section === 'launcher' && (
            <LauncherView
              items={data.launcherItems}
              onAddItem={addLauncherItem}
              onDeleteItem={deleteLauncherItem}
              onLaunchItem={launchTarget}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Android) */}
      <nav className="flex md:hidden shrink-0 items-center justify-around overflow-x-auto border-t border-border bg-surface px-1 py-1.5">
        {(
          [
            { id: 'overview', label: 'Home', icon: LayoutDashboard },
            { id: 'tasks', label: 'Tasks', icon: FolderKanban },
            { id: 'notes', label: 'Notes', icon: FileText },
            { id: 'planner', label: 'Plan', icon: CalendarClock },
            { id: 'youtube', label: 'YT', icon: Video },
            { id: 'student', label: 'Study', icon: GraduationCap },
            { id: 'mindmap', label: 'Maps', icon: Network },
            { id: 'clipboard', label: 'Clip', icon: ClipboardList },
            { id: 'launcher', label: 'Links', icon: Rocket },
          ] as const
        )
          .filter(
            (item) =>
              (item.id !== 'youtube' || data.profile.isYouTuber) &&
              (item.id !== 'student' || data.profile.isStudent),
          )
          .map((item) => {
          const Icon = item.icon
          const active = section === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex shrink-0 flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium ${
                active ? 'text-accent' : 'text-muted'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        tasks={data.tasks}
        notes={data.notes}
        launcherItems={data.launcherItems}
        onNavigate={setSection}
        onSelectNote={setSelectedNoteId}
        onCreateTaskQuick={() => setSection('tasks')}
        onCreateNoteQuick={handleCreateNoteQuick}
        onLaunchItem={launchTarget}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        data={data}
        onUpdateSettings={updateSettings}
        onUpdateProfile={updateProfile}
        onSelectTheme={selectTheme}
        onAddCustomTheme={addCustomTheme}
        onDeleteCustomTheme={deleteCustomTheme}
        onImportWorkspace={replaceWorkspaceData}
      />
    </div>
  )
}
export default App
