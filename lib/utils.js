/**
 * Detect which platform a URL belongs to.
 * @param {string} url
 * @returns {'yt' | 'tt' | null}
 */
function detectPlatform(url) {
  if (!url || typeof url !== 'string') return null;
  if (/youtube\.com|youtu\.be/i.test(url)) return 'yt';
  if (/tiktok\.com/i.test(url))            return 'tt';
  return null;
}

/**
 * Build yt-dlp argument list for a given download request.
 * @param {{ url: string, format: 'mp3'|'mp4', outputDir: string, ffmpegDir: string }} opts
 * @returns {string[]}
 */
function buildArgs({ url, format, outputDir, ffmpegDir }) {
  const outTemplate = `${outputDir}/%(title)s.%(ext)s`;
  const base = [url, '--ffmpeg-location', ffmpegDir, '-o', outTemplate, '--no-playlist', '--newline'];

  if (format === 'mp3') {
    return [...base, '-x', '--audio-format', 'mp3', '--audio-quality', '0'];
  }

  return [
    ...base,
    '-f',
    'bestvideo[height<=2160][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=2160]+bestaudio/best[height<=2160]/best',
    '--merge-output-format', 'mp4',
  ];
}

/**
 * Parse a percentage value from a yt-dlp progress line.
 * Returns null if the line does not contain a percentage.
 * @param {string} line
 * @returns {number|null}
 */
function parsePercent(line) {
  const m = line.match(/(\d+\.?\d*)%/);
  return m ? parseFloat(m[1]) : null;
}

/**
 * Return a human-friendly path by replacing the home directory prefix with ~.
 * @param {string} p
 * @param {string} home
 * @returns {string}
 */
function friendlyPath(p, home) {
  if (home && p.startsWith(home)) return p.replace(home, '~');
  return p;
}

module.exports = { detectPlatform, buildArgs, parsePercent, friendlyPath };
