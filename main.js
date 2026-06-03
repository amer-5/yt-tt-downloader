const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 680,
    height: 480,
    minWidth: 560,
    minHeight: 420,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0f0f0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Resolve yt-dlp binary (bundled or system)
function getYtDlpPath() {
  const candidates = [
    '/opt/homebrew/bin/yt-dlp',
    '/usr/local/bin/yt-dlp',
    '/usr/bin/yt-dlp',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return 'yt-dlp'; // fallback to PATH
}

function getFfmpegPath() {
  const candidates = [
    '/opt/homebrew/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
    '/usr/bin/ffmpeg',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return 'ffmpeg';
}

ipcMain.handle('select-output-dir', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    defaultPath: path.join(os.homedir(), 'Downloads'),
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('get-default-dir', () => {
  return path.join(os.homedir(), 'Downloads');
});

ipcMain.handle('download', async (event, { url, format, outputDir }) => {
  const ytDlp = getYtDlpPath();
  const ffmpeg = getFfmpegPath();
  const dir = outputDir || path.join(os.homedir(), 'Downloads');

  const sendProgress = (data) => {
    mainWindow.webContents.send('download-progress', data);
  };

  return new Promise((resolve) => {
    let args;

    if (format === 'mp3') {
      args = [
        url,
        '--ffmpeg-location', path.dirname(ffmpeg),
        '-x',
        '--audio-format', 'mp3',
        '--audio-quality', '0',
        '-o', path.join(dir, '%(title)s.%(ext)s'),
        '--no-playlist',
        '--newline',
      ];
    } else {
      // mp4: best video up to 4K + best audio, merged to mp4
      args = [
        url,
        '--ffmpeg-location', path.dirname(ffmpeg),
        '-f', 'bestvideo[height<=2160][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=2160]+bestaudio/best[height<=2160]/best',
        '--merge-output-format', 'mp4',
        '-o', path.join(dir, '%(title)s.%(ext)s'),
        '--no-playlist',
        '--newline',
      ];
    }

    const proc = spawn(ytDlp, args);
    let lastLine = '';

    proc.stdout.on('data', (data) => {
      const text = data.toString();
      const lines = text.split('\n').filter(Boolean);
      for (const line of lines) {
        lastLine = line;
        // Parse download percentage
        const match = line.match(/(\d+\.?\d*)%/);
        if (match) {
          sendProgress({ type: 'progress', percent: parseFloat(match[1]), line });
        } else {
          sendProgress({ type: 'info', line });
        }
      }
    });

    proc.stderr.on('data', (data) => {
      sendProgress({ type: 'error', line: data.toString() });
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve({ success: true, dir });
      } else {
        resolve({ success: false, error: lastLine || 'Download failed.' });
      }
    });

    proc.on('error', (err) => {
      resolve({ success: false, error: `Could not start yt-dlp: ${err.message}` });
    });
  });
});

ipcMain.on('open-folder', (event, dir) => {
  shell.openPath(dir);
});

ipcMain.handle('check-deps', async () => {
  const ytDlp = getYtDlpPath();
  const ffmpeg = getFfmpegPath();

  const check = (bin) =>
    new Promise((resolve) => {
      const proc = spawn(bin, ['--version']);
      proc.on('close', (code) => resolve(code === 0));
      proc.on('error', () => resolve(false));
    });

  const [hasYtDlp, hasFfmpeg] = await Promise.all([check(ytDlp), check(ffmpeg)]);
  return { hasYtDlp, hasFfmpeg };
});
