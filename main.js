const { app, BrowserWindow } = require('electron');
const path = require('path');
const { exec } = require('child_process');

let mainWindow;
let serverProcess;

function createWindow() {
  // Orqa fonda server.js ni srazu yoqadi
  serverProcess = exec('node server.js', (err) => {
    if (err) console.error(err);
  });

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  // Tayyor build qilingan index.html faylingizni ochadi
  mainWindow.loadFile(path.join(__dirname, 'dist/index.html')); 

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});
