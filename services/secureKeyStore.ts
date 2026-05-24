// Renderer-side wrapper for secure secrets via IPC
// Use runtime require to avoid bundler (Vite) resolving 'electron' at build time.
const SERVICE = 'jarviz.ai';

function getIpc(): any | null {
  try {
    // window.process?.type is available in Electron renderer
    if (typeof window !== 'undefined' && (window as any).process && (window as any).process.type) {
      // use the Electron-provided require if available
      const electron = (window as any).require ? (window as any).require('electron') : require('electron');
      return electron.ipcRenderer;
    }
  } catch (e) {
    // not running inside Electron or require unavailable
  }
  return null;
}

export async function getSecret(account: string) {
  const ipc = getIpc();
  if (!ipc) return null;
  try {
    const v = await ipc.invoke('secrets.get', { service: SERVICE, account });
    return v;
  } catch (e) {
    console.error('getSecret error', e);
    return null;
  }
}

export async function setSecret(account: string, value: string) {
  const ipc = getIpc();
  if (!ipc) return false;
  try {
    const ok = await ipc.invoke('secrets.set', { service: SERVICE, account, password: value });
    return ok;
  } catch (e) {
    console.error('setSecret error', e);
    return false;
  }
}

export async function executeControl(token: string, cmd: string, payload?: any) {
  const ipc = getIpc();
  if (!ipc) return { ok: false, error: 'not-electron' };
  try {
    const res = await ipc.invoke('control.execute', { token, cmd, payload });
    return res;
  } catch (e) {
    console.error('executeControl error', e);
    const msg = (e && typeof e === 'object' && 'message' in e) ? (e as any).message : String(e);
    return { ok: false, error: msg };
  }
}
