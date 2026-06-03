// ── DOM refs ──────────────────────────────────────────────────────────────
const screens = {
  loading: document.getElementById('loading-screen'),
  setup:   document.getElementById('setup-screen'),
  main:    document.getElementById('main-screen'),
};

// Setup
const missingList    = document.getElementById('missing-list');
const installBtn     = document.getElementById('install-btn');
const installBtnLbl  = document.getElementById('install-btn-label');
const installSpinner = document.getElementById('install-spinner');
const installLog     = document.getElementById('install-log');
const noBrewNote     = document.getElementById('no-brew-note');

// Main
const urlInput      = document.getElementById('url-input');
const clearBtn      = document.getElementById('clear-btn');
const platformIcon  = document.getElementById('platform-icon');
const downloadBtn   = document.getElementById('download-btn');
const dlLabel       = document.getElementById('dl-label');
const dlSpinner     = document.getElementById('dl-spinner');
const dlIcon        = document.getElementById('dl-icon');
const toggleBtns    = document.querySelectorAll('.toggle-btn');
const progressWrap  = document.getElementById('progress-wrap');
const progressFill  = document.getElementById('progress-fill');
const progressText  = document.getElementById('progress-text');
const resultWrap    = document.getElementById('result-wrap');
const resultIcon    = document.getElementById('result-icon');
const resultMsg     = document.getElementById('result-msg');
const openFolderBtn = document.getElementById('open-folder-btn');
const outputDirLbl  = document.getElementById('output-dir-label');
const changeDirBtn  = document.getElementById('change-dir-btn');

// ── State ─────────────────────────────────────────────────────────────────
let selectedFmt    = 'mp4';
let outputDir      = '';
let homeDir        = '';
let isDownloading  = false;
let lastSuccessDir = '';

// ── Icons ─────────────────────────────────────────────────────────────────
const SVG_LINK = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
const SVG_YT   = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>`;
const SVG_TT   = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.67a8.27 8.27 0 0 0 4.84 1.55V6.77a4.85 4.85 0 0 1-1.07-.08z"/></svg>`;

// ── Helpers ───────────────────────────────────────────────────────────────
function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => {
    el.classList.toggle('hidden', k !== name);
  });
}

function detectPlatform(url) {
  if (/youtube\.com|youtu\.be/i.test(url)) return 'yt';
  if (/tiktok\.com/i.test(url))            return 'tt';
  return null;
}

function updateIcon(url) {
  const p = detectPlatform(url);
  if (p === 'yt') {
    platformIcon.innerHTML  = SVG_YT;
    platformIcon.className  = 'input-icon yt-mode';
  } else if (p === 'tt') {
    platformIcon.innerHTML  = SVG_TT;
    platformIcon.className  = 'input-icon tt-mode';
  } else {
    platformIcon.innerHTML  = SVG_LINK;
    platformIcon.className  = 'input-icon neutral';
  }
}

function friendlyPath(p) {
  return p.startsWith(homeDir) ? p.replace(homeDir, '~') : p;
}

function setDownloadEnabled() {
  downloadBtn.disabled = !urlInput.value.trim() || isDownloading;
}

function resetProgress() {
  progressWrap.classList.add('hidden');
  progressFill.style.width = '0%';
  progressText.textContent  = '';
}

function hideResult() {
  resultWrap.className = 'result-wrap hidden';
  openFolderBtn.classList.add('hidden');
}

function showResult(type, msg, dir) {
  resultWrap.className = `result-wrap ${type}`;
  resultIcon.textContent = type === 'success' ? '✓' : '✕';
  resultMsg.textContent  = msg;
  if (type === 'success' && dir) {
    lastSuccessDir = dir;
    openFolderBtn.classList.remove('hidden');
  }
}

// ── URL input ─────────────────────────────────────────────────────────────
updateIcon(''); // init neutral icon

urlInput.addEventListener('input', () => {
  const v = urlInput.value;
  clearBtn.classList.toggle('hidden', !v);
  updateIcon(v);
  setDownloadEnabled();
  hideResult();
  resetProgress();
});

clearBtn.addEventListener('click', () => {
  urlInput.value = '';
  clearBtn.classList.add('hidden');
  updateIcon('');
  setDownloadEnabled();
  hideResult();
  resetProgress();
  urlInput.focus();
});

urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !downloadBtn.disabled) startDownload();
});

// ── Format toggle ─────────────────────────────────────────────────────────
toggleBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (isDownloading) return;
    toggleBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedFmt = btn.dataset.fmt;
  });
});

// ── Output dir ────────────────────────────────────────────────────────────
changeDirBtn.addEventListener('click', async () => {
  const dir = await window.api.selectOutputDir();
  if (dir) {
    outputDir = dir;
    outputDirLbl.textContent = friendlyPath(dir);
  }
});

openFolderBtn.addEventListener('click', () => {
  if (lastSuccessDir) window.api.openFolder(lastSuccessDir);
});

// ── Download ──────────────────────────────────────────────────────────────
downloadBtn.addEventListener('click', startDownload);

async function startDownload() {
  if (isDownloading) return;
  const url = urlInput.value.trim();
  if (!url) return;

  isDownloading = true;
  downloadBtn.disabled = true;
  dlLabel.textContent  = 'Downloading…';
  dlIcon.style.display = 'none';
  dlSpinner.classList.remove('hidden');
  hideResult();

  progressWrap.classList.remove('hidden');
  progressFill.style.width = '0%';
  progressText.textContent  = 'Initialising…';

  window.api.removeAllListeners('download-progress');
  window.api.onProgress((data) => {
    if (data.type === 'progress') {
      progressFill.style.width = `${Math.min(data.percent, 100)}%`;
      progressText.textContent  = data.line.trim();
    } else if (data.type === 'info') {
      progressText.textContent  = data.line.trim();
    }
  });

  const result = await window.api.download({ url, format: selectedFmt, outputDir });

  isDownloading        = false;
  dlLabel.textContent  = 'Download';
  dlIcon.style.display = '';
  dlSpinner.classList.add('hidden');
  setDownloadEnabled();

  if (result.success) {
    progressFill.style.width = '100%';
    progressText.textContent  = 'Done!';
    showResult('success', `Saved to ${friendlyPath(result.dir)}`, result.dir);
  } else {
    progressText.textContent = 'Failed.';
    showResult('error', result.error || 'Download failed.');
  }
}

// ── Setup / dependency check ───────────────────────────────────────────────
installBtn.addEventListener('click', runInstall);

async function runInstall() {
  installBtn.disabled      = true;
  installBtnLbl.textContent = 'Installing…';
  installSpinner.classList.remove('hidden');
  installLog.classList.remove('hidden');
  installLog.textContent = '';

  window.api.removeAllListeners('install-progress');
  window.api.onInstallProgress((data) => {
    installLog.textContent += data.message + '\n';
    installLog.scrollTop = installLog.scrollHeight;
  });

  const packages = missingList.dataset.packages.split(',');
  const result   = await window.api.installDeps({ packages });

  installSpinner.classList.add('hidden');

  if (result.success) {
    installBtnLbl.textContent = '✓ Installed!';
    setTimeout(() => showScreen('main'), 800);
  } else {
    installBtnLbl.textContent = 'Retry';
    installBtn.disabled       = false;
    installLog.textContent   += `\nError: ${result.error}`;
  }
}

// ── Init ──────────────────────────────────────────────────────────────────
(async () => {
  showScreen('loading');

  [outputDir, homeDir] = await Promise.all([
    window.api.getDefaultDir(),
    window.api.getHomeDir(),
  ]);
  outputDirLbl.textContent = friendlyPath(outputDir);

  const { hasYtDlp, hasFfmpeg, hasBrew } = await window.api.checkDeps();

  if (!hasYtDlp || !hasFfmpeg) {
    const missing = [];
    if (!hasYtDlp)  missing.push('yt-dlp');
    if (!hasFfmpeg) missing.push('ffmpeg');

    missingList.textContent     = missing.join(' & ');
    missingList.dataset.packages = missing.join(',');

    if (!hasBrew) {
      noBrewNote.classList.remove('hidden');
      installBtn.disabled = true;
    }

    showScreen('setup');
  } else {
    showScreen('main');
  }
})();
