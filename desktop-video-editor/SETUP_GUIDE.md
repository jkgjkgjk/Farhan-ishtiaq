# AI Video Editor - Complete Setup Guide

## Prerequisites

### Required Software
1. **Node.js** (v18+) - https://nodejs.org/
2. **FFmpeg** - https://ffmpeg.org/download.html (add to PATH)
3. **Whisper.cpp** - https://github.com/ggerganov/whisper.cpp/releases
4. **Git** (optional) - https://git-scm.com/

## Installation Steps

### Step 1: Copy to Windows PC
Copy the entire `desktop-video-editor` folder to your Windows machine.

### Step 2: Install Dependencies
```bash
cd desktop-video-editor
npm install
npx playwright install chromium
```

### Step 3: Create .env File
```env
QWEN_API_KEY=sk-7340a8c34e4d4184ad673b2062f7fdc4
```

### Step 4: Setup Whisper.cpp
1. Download from GitHub releases
2. Extract to C:\whisper.cpp
3. Add to PATH
4. Download model: `ggml-small.bin`

### Step 5: Run Application
```bash
npm run dev
```

## Usage Workflow
1. Create Project → Import Script → Import Audio
2. Generate Scene Plan (AI analyzes content)
3. Review/Edit Scenes
4. Download Assets (Storyblocks auto-search)
5. Export Video (Remotion renders)

## Troubleshooting
- **Whisper fails**: Check PATH and model file
- **Storyblocks login fails**: Clear Windows Credential Manager
- **Render fails**: Verify FFmpeg installation
- **Slow downloads**: Normal for first run, check internet

## Your Credentials
- Storyblocks Email: loyalluxury24@gmail.com
- Password: (entered securely in app, stored in Windows Credential Manager)

**Full documentation in README.md**
