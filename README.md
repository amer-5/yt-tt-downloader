# YT & TT Downloader

Desktop app for downloading YouTube and TikTok videos — MP3 or MP4, up to 4K quality.

## Requirements

Install dependencies via Homebrew:

```bash
brew install yt-dlp ffmpeg
```

## Run in development

```bash
npm install
npm start
```

## Build for Mac

```bash
npm run build
```

The `.dmg` installer will appear in the `dist/` folder.

## Features

- Auto-detects YouTube or TikTok URLs
- MP4 — best quality up to 4K (2160p)
- MP3 — best audio quality, converted via ffmpeg
- Choose output folder
- Clean progress indicator
