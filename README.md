# Workbench Pro

![Workbench Pro overview dashboard](screenshots/02_overview.png)

A desktop workspace that keeps tasks, plans, notes and study material in one window, built with Electron, React and TypeScript.

More screens are in [`screenshots/`](screenshots/).

## Modules

- Overview: daily summary across the workspace
- Tasks: priorities and status
- Planner: time blocks
- Notes: quick notes
- Mind map: visual planning
- Student: courses and assignments
- Clipboard: saved snippets
- Launcher: shortcuts to tools and folders
- YouTube: saved videos

## Features

- Debounced auto-save to a JSON store through IPC, so nothing is lost on close
- JSON backup export and import
- Command palette (`Ctrl+K`)
- Multiple themes and ambient audio
- Optional AI assistance using your own Google Gemini API key (model list is read from your key)

## Architecture

```
electron/main.ts       window controls, workspace load/save, fs, dialogs, clipboard, notifications, backup
electron/preload.ts    typed bridge exposed as window.workbench
src/hooks/useWorkspace.ts  workspace state, debounced persistence, theme application
src/lib/gemini.ts      Gemini request layer and model discovery
src/components/views/  one component per module
```

Security model: `contextIsolation: true`, `nodeIntegration: false`. The renderer never touches Node directly; every privileged action is an explicit IPC handler.

## Run

```bash
npm install
npm run dev
```

Package a Windows installer:

```bash
npm run package:win
```

## Stack

Electron 36, React 19, TypeScript, Vite, Tailwind CSS 4, Radix UI, cmdk, esbuild, electron-builder.

## Notes

No API keys are stored in this repository. The Gemini key is entered by the user in Settings and saved to the local workspace file.
