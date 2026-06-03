const urlInput = document.getElementById('url-input');
const clearBtn = document.getElementById('clear-btn');
const platformIcon = document.getElementById('platform-icon');
const downloadBtn = document.getElementById('download-btn');
const btnLabel = document.getElementById('btn-label');
const fmtBtns = document.querySelectorAll('.fmt-btn');
const progressWrap = document.getElementById('progress-wrap');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const resultEl = document.getElementById('result');
const outputDirEl = document.getElementById('output-dir');
const changeDirBtn = document.getElementById('change-dir-btn');
const depsWarning = document.getElementById('deps-warning');
const depsMessage = document.getElementById('deps-message');
const depsLink = document.getElementById('deps-link');

let selectedFormat = 'mp4';
let outputDir = '';
let isDownloading = false;

// YT icon SVG
const iconYT = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>`;

// TT icon SVG (musical note as proxy)
const iconTT = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.67a8.27 8.27 0 0 0 4.84 1.55V6.77a4.85 4.85 0 0 1-1.07-.08z"/></svg>`;

const iconLink = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;

function detectPlatform(url) {
  if (/youtube\.com|youtu\.be/i.test(url)) return 'yt';
  if (/tiktok\.com/i.test(url)) return 'tt';
  return null;
}

function updatePlatformIcon(url) {
  const platform = detectPlatform(url);
  if (platform === 'yt') {
    platformIcon.innerHTML = iconYT;
    platformIcon.className = 'input-icon yt';
  } else if (platform === 'tt') {
    platformIcon.innerHTML = iconTT;
    platformIcon.className = 'input-icon tt';
  } else {
    platformIcon.innerHTML = iconLink;
    platformIcon.className = 'input-icon';
  }
}

function setDownloadEnabled() {
  const url = urlInput.value.trim();
  downloadBtn.disabled = !url || isDownloading;
}

urlInput.addEventListener('input', () => {
  const val = urlInput.value;
  clearBtn.classList.toggle('hidden', !val);
  updatePlatformIcon(val);
  setDownloadEnabled();
  hideResult();
});

clearBtn.addEventListener('click', () => {
  urlInput.value = '';
  clearBtn.classList.add('hidden');
  updatePlatformIcon('');
  setDownloadEnabled();
  hideResult();
  urlInput.focus();
});

fmtBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (isDownloading) return;
    fmtBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedFormat = btn.dataset.fmt;
  });
});

changeDirBtn.addEventListener('click', async () => {
  const dir = await window.api.selectOutputDir();
  if (dir) {
    outputDir = dir;
    outputDirEl.textContent = dir.replace(window._homeDir || '', '~');
  }
});

downloadBtn.addEventListener('click', startDownload);

urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !downloadBtn.disabled) startDownload();
});

function hideResult() {
  resultEl.className = 'result hidden';
  resultEl.innerHTML = '';
}

function showResult(type, message, dir) {
  resultEl.className = `result ${type}`;
  const icon = type === 'success' ? '✓' : '✕';
  resultEl.innerHTML = `<span>${icon} ${message}</span>`;
  if (type === 'success' && dir) {
    const openBtn = document.createElement('button');
    openBtn.className = 'result-open-btn';
    openBtn.textContent = 'Open folder';
    openBtn.addEventListener('click', () => window.api.openFolder(dir));
    resultEl.appendChild(openBtn);
  }
}

async function startDownload() {
  if (isDownloading) return;
  const url = urlInput.value.trim();
  if (!url) return;

  isDownloading = true;
  downloadBtn.disabled = true;
  downloadBtn.classList.add('loading');
  btnLabel.textContent = 'Downloading…';
  hideResult();

  progressWrap.classList.remove('hidden');
  progressBar.style.width = '0%';
  progressText.textContent = 'Starting…';

  window.api.removeProgressListener();
  window.api.onProgress((data) => {
    if (data.type === 'progress') {
      progressBar.style.width = `${Math.min(data.percent, 100)}%`;
      progressText.textContent = data.line.trim();
    } else if (data.type === 'info') {
      progressText.textContent = data.line.trim();
    }
  });

  const result = await window.api.download({
    url,
    format: selectedFormat,
    outputDir,
  });

  isDownloading = false;
  downloadBtn.classList.remove('loading');
  btnLabel.textContent = 'Download';
  setDownloadEnabled();

  progressBar.style.width = result.success ? '100%' : progressBar.style.width;

  if (result.success) {
    progressText.textContent = 'Done!';
    showResult('success', `Saved to ${result.dir.replace(window._homeDir || '', '~')}`, result.dir);
  } else {
    progressText.textContent = 'Failed.';
    showResult('error', result.error || 'Download failed.');
  }
}

// Init
(async () => {
  outputDir = await window.api.getDefaultDir();
  window._homeDir = outputDir.replace('/Downloads', '');
  outputDirEl.textContent = '~/Downloads';

  const { hasYtDlp, hasFfmpeg } = await window.api.checkDeps();

  if (!hasYtDlp || !hasFfmpeg) {
    const missing = [];
    if (!hasYtDlp) missing.push('yt-dlp');
    if (!hasFfmpeg) missing.push('ffmpeg');
    depsMessage.textContent = `Missing: ${missing.join(', ')}. Install via Homebrew:`;
    depsLink.href = '#';
    depsLink.textContent = `brew install ${missing.join(' ')}`;
    depsLink.addEventListener('click', (e) => {
      e.preventDefault();
      navigator.clipboard.writeText(`brew install ${missing.join(' ')}`);
      depsLink.textContent = 'Copied!';
      setTimeout(() => (depsLink.textContent = `brew install ${missing.join(' ')}`), 2000);
    });
    depsWarning.classList.remove('hidden');
  }
})();
