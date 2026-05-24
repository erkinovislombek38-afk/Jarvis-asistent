const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

let mainWindow;
let serverProcess;

function startBackendServer() {
  const serverPath = path.join(__dirname, 'server.js');
  serverProcess = exec(`node "${serverPath}"`, { cwd: __dirname }, (err) => {
    if (err) console.error('Backend server oʻchdi:', err);
  });

  serverProcess.stderr.on('data', (data) => {
    console.error(`[SERVER XATOLIGI]: ${data}`);
  });

  serverProcess.stdout.on('data', (data) => {
    console.log(`[SERVER]: ${data}`);
  });
}

function createWindow() {
  startBackendServer();

  const winOpts = {
    width: 1280,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  };

  const iconPath = path.join(__dirname, 'logo.png');
  if (fs.existsSync(iconPath)) {
    winOpts.icon = iconPath;
  }

  mainWindow = new BrowserWindow(winOpts);
  mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12' && input.type === 'keyDown') {
      mainWindow.webContents.toggleDevTools();
    }
  });

  mainWindow.setMenu(null);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});
