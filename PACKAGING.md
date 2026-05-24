Packaging JARVIZ AI (Windows EXE)

This file explains how to build a distributable Windows EXE using the existing project (Vite + Electron + electron-builder).

Prerequisites
- Node.js 18+ installed
- Git
- Powershell (Windows) — these commands assume powershell.exe
- (Optional) Windows code-signing certificate for production builds

1) Install dev dependencies (once)

    npm install

2) Build the frontend (Vite)

    npm run build

3) Run the app locally in Electron (sanity check)

    npm run electron

4) Build the installer / exe

    npm run electron:build


Notes and gotchas
- Native modules (node-key-sender, screenshot-desktop, etc):
  If you use native modules that have compiled binaries, they may need to be rebuilt for Electron's Node version. Use:

    npx electron-rebuild

  If `electron-rebuild` is not installed, install with:

    npm install --save-dev electron-rebuild

- Secure API key storage (recommended for packaged EXE):
  Replace localStorage with an OS keychain backed solution. `keytar` is commonly used.

    npm install keytar

  Example pattern:
  - In the main process (`main.cjs`) expose an IPC handler that uses `keytar` to store/retrieve secrets.
  - In the renderer, call `window.electronAPI.getSecret()` / `setSecret()` via contextBridge (or use `ipcRenderer.invoke`).

  Note: if you enable `contextIsolation`, export a small API using `contextBridge.exposeInMainWorld`.

- Code signing (recommended):
  For Windows installers, use an Authenticode code-signing certificate. Configure `electron-builder` to sign the installer (see electron-builder docs).

- App icon: `main.cjs` already references `logo.png`. Confirm `logo.png` exists in repo root.

- Build output: `electron-builder` will create the installer under `dist` or `release` depending on configuration. See `package.json` -> `build` section.

Quick troubleshooting
- If the built app crashes on startup, run it from the command line to see stderr.
- If native modules fail, rebuild with `electron-rebuild` and ensure `node-gyp` toolchain present (Windows: install windows-build-tools).

If you want, I can:
- Add a small IPC + Keytar implementation (main.cjs + renderer helper) to replace localStorage for storing API keys in production.
- Add `electron-rebuild` to devDependencies and a packaging step that runs it.
- Update `package.json` scripts to include a `package` script that runs `vite build && electron-rebuild && electron-builder`.

Tell me which of the above you'd like me to implement next.