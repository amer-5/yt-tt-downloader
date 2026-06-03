const { detectPlatform, buildArgs, parsePercent, friendlyPath } = require('../lib/utils');

// ── detectPlatform ────────────────────────────────────────────────────────
describe('detectPlatform', () => {
  test('detects standard YouTube URL', () => {
    expect(detectPlatform('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('yt');
  });

  test('detects youtu.be short URL', () => {
    expect(detectPlatform('https://youtu.be/dQw4w9WgXcQ')).toBe('yt');
  });

  test('detects YouTube Shorts URL', () => {
    expect(detectPlatform('https://www.youtube.com/shorts/abc123')).toBe('yt');
  });

  test('detects TikTok URL', () => {
    expect(detectPlatform('https://www.tiktok.com/@user/video/1234567890')).toBe('tt');
  });

  test('detects TikTok mobile share URL', () => {
    expect(detectPlatform('https://vm.tiktok.com/ZMFakeUrl/')).toBe('tt');
  });

  test('returns null for unrecognised URL', () => {
    expect(detectPlatform('https://vimeo.com/123456')).toBeNull();
  });

  test('returns null for empty string', () => {
    expect(detectPlatform('')).toBeNull();
  });

  test('returns null for non-string input', () => {
    expect(detectPlatform(null)).toBeNull();
    expect(detectPlatform(undefined)).toBeNull();
    expect(detectPlatform(42)).toBeNull();
  });
});

// ── buildArgs ─────────────────────────────────────────────────────────────
describe('buildArgs', () => {
  const base = {
    url: 'https://youtu.be/test',
    outputDir: '/tmp/downloads',
    ffmpegDir: '/usr/local/bin',
  };

  test('MP4 args include correct format selector', () => {
    const args = buildArgs({ ...base, format: 'mp4' });
    const fIdx = args.indexOf('-f');
    expect(fIdx).toBeGreaterThan(-1);
    expect(args[fIdx + 1]).toMatch(/bestvideo\[height<=2160\]/);
  });

  test('MP4 args include merge-output-format mp4', () => {
    const args = buildArgs({ ...base, format: 'mp4' });
    expect(args).toContain('--merge-output-format');
    expect(args[args.indexOf('--merge-output-format') + 1]).toBe('mp4');
  });

  test('MP3 args include extraction flags', () => {
    const args = buildArgs({ ...base, format: 'mp3' });
    expect(args).toContain('-x');
    expect(args).toContain('--audio-format');
    expect(args[args.indexOf('--audio-format') + 1]).toBe('mp3');
    expect(args).toContain('--audio-quality');
    expect(args[args.indexOf('--audio-quality') + 1]).toBe('0');
  });

  test('MP3 args do NOT include --merge-output-format', () => {
    const args = buildArgs({ ...base, format: 'mp3' });
    expect(args).not.toContain('--merge-output-format');
  });

  test('both formats include --no-playlist', () => {
    expect(buildArgs({ ...base, format: 'mp4' })).toContain('--no-playlist');
    expect(buildArgs({ ...base, format: 'mp3' })).toContain('--no-playlist');
  });

  test('output template contains the outputDir', () => {
    const args = buildArgs({ ...base, format: 'mp4' });
    const oIdx = args.indexOf('-o');
    expect(oIdx).toBeGreaterThan(-1);
    expect(args[oIdx + 1]).toContain('/tmp/downloads');
  });

  test('ffmpegDir is passed via --ffmpeg-location', () => {
    const args = buildArgs({ ...base, format: 'mp4' });
    const idx  = args.indexOf('--ffmpeg-location');
    expect(idx).toBeGreaterThan(-1);
    expect(args[idx + 1]).toBe('/usr/local/bin');
  });
});

// ── parsePercent ──────────────────────────────────────────────────────────
describe('parsePercent', () => {
  test('parses integer percentage', () => {
    expect(parsePercent('[download]  42% of 50.00MiB')).toBe(42);
  });

  test('parses decimal percentage', () => {
    expect(parsePercent('[download]  99.9% of 50.00MiB')).toBe(99.9);
  });

  test('returns null for lines without percentage', () => {
    expect(parsePercent('[download] Destination: video.mp4')).toBeNull();
  });

  test('returns null for empty string', () => {
    expect(parsePercent('')).toBeNull();
  });

  test('handles 100%', () => {
    expect(parsePercent('[download] 100% of 50.00MiB')).toBe(100);
  });
});

// ── friendlyPath ──────────────────────────────────────────────────────────
describe('friendlyPath', () => {
  test('replaces home dir prefix with ~', () => {
    expect(friendlyPath('/Users/alice/Downloads/video.mp4', '/Users/alice')).toBe('~/Downloads/video.mp4');
  });

  test('leaves unrelated paths unchanged', () => {
    expect(friendlyPath('/tmp/video.mp4', '/Users/alice')).toBe('/tmp/video.mp4');
  });

  test('returns path unchanged when home is empty', () => {
    expect(friendlyPath('/Users/alice/Downloads', '')).toBe('/Users/alice/Downloads');
  });
});
