import type { WorkspaceData } from '@/types/workspace'

const today = new Date().toISOString().slice(0, 10)

export const INITIAL_WORKSPACE_DATA: WorkspaceData = {
  profile: {
    onboarded: false,
    name: '',
    isStudent: true,
    isYouTuber: true,
    hasWorkRoutine: true,
    studyField: '',
    channelNiche: '',
    workFocus: '',
    dailyGoal: '',
  },
  theme: 'dark',
  projects: [
    { id: 'proj-general', name: 'General', color: '#14B8A6' },
    { id: 'proj-deep', name: 'Deep Work', color: '#F59E0B' },
    { id: 'proj-personal', name: 'Personal', color: '#64748B' },
  ],
  tasks: [
    {
      id: 'task-1',
      title: 'Organize weekly priorities and deliverables',
      description: 'Review active projects and slot deep-work blocks into the daily planner.',
      status: 'in_progress',
      priority: 'high',
      projectId: 'proj-deep',
      dueDate: today,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-2',
      title: 'Add Gemini API key in Settings for AI tools',
      description: 'Paste your Google Gemini API key to enable YouTube & Student AI assistants.',
      status: 'backlog',
      priority: 'medium',
      projectId: 'proj-general',
      createdAt: new Date().toISOString(),
    },
  ],
  notes: [
    {
      id: 'note-welcome',
      title: 'Workbench Pro Guide',
      content: `# Welcome to Workbench Pro

Your unified command center for **Work**, **YouTube Creation**, and **College Studies**.

## Google Gemini AI Setup
1. Open **Settings** (gear icon in top bar).
2. Paste your **Google Gemini API key**.
3. Use AI directly inside **YouTube Studio** (hooks, scripts, chapters, Shorts) and **Student Hub** (handwritten note OCR, summaries, and flashcards).`,
      tags: ['guide', 'ai'],
      pinned: true,
      updatedAt: new Date().toISOString(),
    },
  ],
  plannerBlocks: [
    {
      id: 'blk-1',
      title: 'Morning Deep Work Block',
      date: today,
      startHour: 9,
      durationHours: 2,
      category: 'deep-work',
      completed: false,
    },
  ],
  focusSessions: [],
  launcherItems: [
    {
      id: 'lnch-ws',
      name: 'Workspace Folder (E:\\WS)',
      target: 'E:\\WS',
      kind: 'folder',
      group: 'Local Folders',
    },
    {
      id: 'lnch-gh',
      name: 'GitHub',
      target: 'https://github.com',
      kind: 'url',
      group: 'Web Tools',
    },
  ],
  clipboardHistory: [],
  snippets: [
    {
      id: 'snip-standup',
      title: 'Daily Standup Template',
      content: 'Yesterday:\n- \n\nToday:\n- \n\nBlockers:\n- None',
      category: 'Templates',
    },
  ],
  habits: [
    { id: 'hab-1', name: '90-min Deep Work', completedDates: [] },
    { id: 'hab-2', name: 'Revise Lecture Notes', completedDates: [] },
  ],
  youtubeVideos: [
    {
      id: 'yt-1',
      title: 'How I Built My All-in-One Productivity System',
      idea: 'Show how I manage college, coding projects, and YouTube in one local app.',
      stage: 'scripting',
      script:
        'Hook (0-15s): Most productivity apps force you to split your brain across 5 different tools...\n\nIntro:\n- Today I am breaking down the exact system I use every day.\n\nBeat 1: Capturing ideas fast\nBeat 2: Batching scripts and study blocks\n\nCTA: Subscribe for the full breakdown.',
      chapters: '00:00 Why 5 Apps Slow You Down\n00:45 The Daily Command Center\n02:30 Batching YouTube & College',
      description: 'My daily workflow for balancing college, coding, and YouTube.',
      tags: 'productivity, student workflow, youtube setup',
      checklist: ['hook', 'script'],
      publishDate: today,
      updatedAt: new Date().toISOString(),
    },
  ],
  studentCourses: [
    {
      id: 'crs-1',
      name: 'Data Structures & Algorithms',
      code: 'CS301',
      attended: 18,
      total: 22,
      targetPercent: 75,
    },
    {
      id: 'crs-2',
      name: 'Operating Systems',
      code: 'CS302',
      attended: 15,
      total: 20,
      targetPercent: 75,
    },
  ],
  studentAssignments: [
    {
      id: 'asg-1',
      title: 'Graphs & Shortest Path Lab',
      courseId: 'crs-1',
      kind: 'lab',
      dueDate: today,
      completed: false,
    },
  ],
  handwrittenNotes: [],
  savedSongs: [
    {
      id: 'song-naruto',
      title: 'Naruto — Sadness and Sorrow (Focus Mix)',
      query: 'Naruto Sadness and Sorrow',
      videoId: 'wEWF2xh5E8s',
    },
    {
      id: 'song-lofi',
      title: 'Lofi Hip Hop Radio - Beats to Relax/Study',
      query: 'lofi hip hop radio beats to relax study',
      videoId: 'jfKfPfyJRdk',
    },
  ],
  settings: {
    themeId: 'obsidian',
    customThemes: [],
    accentColor: '#14B8A6',
    density: 'comfortable',
    minimizeToTray: true,
    geminiApiKey: '',
    geminiModel: 'gemini-3.5-flash-lite',
  },
  scratchpad: 'Quick capture: paste your Gemini API key in Settings to unlock AI helpers.',
}
