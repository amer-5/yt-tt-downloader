const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const { buildArgs } = require('./lib/utils');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 720,
    height: 520,
    minWidth: 600,
    minHeight: 460,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0a0a0f',
    vibrancy: 'under-window',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

// ── Dependency resolution ──────────────────────────────────────────────────

const BREW = '/opt/homebrew/bin/brew';

function getBinPath(name) {
  const candidates = [
    `/opt/homebrew/bin/${name}`,
    `/usr/local/bin/${name}`,
    `/usr/bin/${name}`,
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  try {
    const result = execSync(`which ${name} 2>/dev/null`, { encoding: 'utf8' }).trim();
    if (result) return result;
  } catch (_) {}
  return name;
}

function isInstalled(name) {
  try {
    execSync(`${getBinPath(name)} --version 2>/dev/null`, { encoding: 'utf8' });
    return true;
  } catch (_) {
    return false;
  }
}

ipcMain.handle('check-deps', async () => {
  return {
    hasYtDlp: isInstalled('yt-dlp'),
    hasFfmpeg: isInstalled('ffmpeg'),
    hasBrew: fs.existsSync(BREW),
  };
});

ipcMain.handle('install-deps', async (event, { packages }) => {
  const send = (data) => mainWindow.webContents.send('install-progress', data);

  if (!fs.existsSync(BREW)) {
    return { success: false, error: 'Homebrew not found. Install from https://brew.sh then restart.' };
  }

  return new Promise((resolve) => {
    send({ type: 'start', message: `Installing ${packages.join(', ')} via Homebrew…` });

    const proc = spawn(BREW, ['install', ...packages], {
      env: { ...process.env, PATH: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' },
    });

    proc.stdout.on('data', (d) => {
      const lines = d.toString().split('\n').filter(Boolean);
      for (const line of lines) send({ type: 'log', message: line });
    });

    proc.stderr.on('data', (d) => {
      const lines = d.toString().split('\n').filter(Boolean);
      for (const line of lines) send({ type: 'log', message: line });
    });

    proc.on('close', (code) => {
      if (code === 0) {
        send({ type: 'done', message: 'Installation complete!' });
        resolve({ success: true });
      } else {
        resolve({ success: false, error: `brew exited with code ${code}` });
      }
    });

    proc.on('error', (err) => resolve({ success: false, error: err.message }));
  });
});

// ── Download ───────────────────────────────────────────────────────────────

ipcMain.handle('download', async (event, { url, format, outputDir }) => {
  const ytDlp = getBinPath('yt-dlp');
  const ffmpeg = getBinPath('ffmpeg');
  const dir = outputDir || path.join(os.homedir(), 'Downloads');

  const send = (data) => mainWindow.webContents.send('download-progress', data);

  return new Promise((resolve) => {
    const args = buildArgs({ url, format, outputDir: dir, ffmpegDir: path.dirname(ffmpeg) });

    const proc = spawn(ytDlp, args, {
      env: { ...process.env, PATH: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' },
    });

    let lastLine = '';

    proc.stdout.on('data', (d) => {
      const lines = d.toString().split('\n').filter(Boolean);
      for (const line of lines) {
        lastLine = line;
        const match = line.match(/(\d+\.?\d*)%/);
        if (match) {
          send({ type: 'progress', percent: parseFloat(match[1]), line });
        } else {
          send({ type: 'info', line });
        }
      }
    });

    proc.stderr.on('data', (d) => send({ type: 'error', line: d.toString() }));

    proc.on('close', (code) => {
      if (code === 0) resolve({ success: true, dir });
      else resolve({ success: false, error: lastLine || 'Download failed.' });
    });

    proc.on('error', (err) => resolve({ success: false, error: `Could not start yt-dlp: ${err.message}` }));
  });
});

// ── Misc ───────────────────────────────────────────────────────────────────

ipcMain.handle('select-output-dir', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    defaultPath: path.join(os.homedir(), 'Downloads'),
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('get-default-dir', () => path.join(os.homedir(), 'Downloads'));
ipcMain.handle('get-home-dir', () => os.homedir());
ipcMain.on('open-folder', (_, dir) => shell.openPath(dir));
