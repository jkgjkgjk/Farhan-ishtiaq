# AI-Assisted Video Editor - Production Blueprint

## 📋 Executive Summary

This is a **desktop application** built with Electron that automates video editing for script-based narration videos. It uses:
- **Gemini API** (free/flash tier) for AI planning
- **Local Whisper** for transcription
- **Storyblocks** (browser automation) + **Pexels** (API) for stock assets
- **Remotion** for video composition/rendering
- **FFmpeg** for audio/video processing

---

## 🏗️ Architecture Overview

### Folder Structure
```
desktop-video-editor/
├── apps/desktop/              # Electron main app
│   ├── src/
│   │   ├── main/             # Electron main process
│   │   ├── preload/          # Preload scripts
│   │   ├── renderer/         # React UI
│   │   └── shared/           # Shared utilities
├── packages/                  # Monorepo packages
│   ├── ai/                   # Gemini API wrapper
│   ├── project-core/         # Project management
│   ├── media-core/           # Audio analysis, Whisper
│   ├── scene-planner/        # Scene planning logic
│   ├── asset-service/        # Storyblocks/Pexels
│   ├── subtitle-engine/      # Subtitle generation
│   ├── sfx-engine/           # Sound effect placement
│   ├── remotion-composer/    # Remotion compositions
│   ├── render-engine/        # Render queue management
│   ├── schema/               # Zod schemas & types
│   └── utils/                # Shared utilities
├── remotion/                  # Remotion video compositions
│   └── src/
│       ├── compositions/     # Main compositions
│       ├── scenes/           # Scene components
│       ├── transitions/      # Transition effects
│       ├── graphics/         # Motion graphics
│       └── hooks/            # Remotion hooks
├── assets/                    # Static assets
│   ├── sfx/                  # Sound effects library
│   ├── fonts/                # Custom fonts
│   └── templates/            # Template files
├── projects/                  # User projects directory
├── cache/                     # Downloaded assets cache
└── docs/                      # Documentation
```

---

## 🔧 Tech Stack

| Component | Technology | Version |
|-----------|-----------|---------|
| Desktop Shell | Electron | ^28.0.0 |
| UI Framework | React + TypeScript | ^18.2.0 |
| UI Components | Shadcn/UI + Tailwind | Latest |
| Video Engine | Remotion | ^4.0.0 |
| Audio Processing | FFmpeg (fluent-ffmpeg) | ^2.1.2 |
| Transcription | Whisper (local) | Latest CLI |
| AI Planning | Gemini API | gemini-1.5-flash |
| Browser Automation | Playwright | ^1.40.0 |
| Stock APIs | Storyblocks (browser), Pexels (API) | - |
| State Management | Zustand | ^4.4.0 |
| Validation | Zod | ^3.22.4 |
| Package Manager | npm workspaces | - |

---

## 📊 Data Flow Diagram

```
USER INPUT
    │
    ├─→ Script Text ─────────────┐
    │                            ↓
    └─→ Audio File ──→ [Audio Analyzer] ──→ Whisper Transcription
                                              │
                                              ↓
                                    Word-level Timestamps
                                              │
                                              ↓
                                    [Gemini Service] ←─ API Key
                                              │
                                              ↓
                              ┌───────────────┴───────────────┐
                              ↓                               ↓
                    Scene Segmentation              Content Classification
                              │                               │
                              └───────────────┬───────────────┘
                                              ↓
                                    [Scene Planner]
                                              │
              ┌───────────────────────────────┼───────────────────────────────┐
              ↓                               ↓                               ↓
    Motion Graphics Plan            Asset Keywords                  SFX Plan
              │                               │                               │
              ↓                               ↓                               ↓
    [Remotion Composer]        [Asset Service] ──→ Storyblocks/Pexels        │
              │                               │                               │
              │                               ↓                               │
              │                         Download Assets                       │
              │                               │                               │
              └───────────────────────────────┼───────────────────────────────┘
                                              ↓
                                    [Render Engine]
                                              │
                                              ↓
                                    Final MP4 Output
```

---

## 🎯 Core Modules Implemented

### 1. Schema Package (`@video-editor/schema`)
**Location:** `packages/schema/src/index.ts`

Complete Zod schemas for:
- `Project` - Full project structure
- `Scene` - Individual scene with all metadata
- `TranscriptionSegment` - Audio transcription with timestamps
- `MotionPlan` - Animation styles and parameters
- `MotionGraphicsPlan` - Graphics overlay specifications
- `AssetSelection` - Stock asset metadata
- `TransitionPlan` - Entry/exit transitions
- `AudioPlan` - SFX cues and music bed
- `SubtitleMode` - Subtitle configuration

**Key Types:** All TypeScript types exported from Zod schemas

---

### 2. AI Package (`@video-editor/ai`)
**Location:** `packages/ai/src/gemini-service.ts`

**GeminiService Class:**
```typescript
// Initialize
const gemini = new GeminiService({ apiKey: 'YOUR_KEY' });

// Scene segmentation
const scenes = await gemini.segmentScenes(script, transcriptionSegments);

// Image keyword generation
const keywords = await gemini.generateImageKeywords(scene);

// Motion graphics planning
const motionPlan = await gemini.planMotionGraphics(scene);

// SFX planning
const sfxPlan = await gemini.planSFX(scene);

// Content classification
const classification = await gemini.classifyContentType(text);
```

**Features:**
- Uses `gemini-1.5-flash` for cost efficiency
- JSON-only responses with fallback parsing
- Heuristic fallback when AI fails
- Structured prompts for each task

---

### 3. Media Core Package (`@video-editor/media-core`)
**Location:** `packages/media-core/src/audio-analyzer.ts`

**AudioAnalyzer Class:**
- `getAudioInfo()` - FFprobe metadata extraction
- `extractWaveform()` - Generate waveform visualization
- `normalizeAudio()` - Loudness normalization
- `convertToWAV()` - Convert for Whisper processing
- `extractSegment()` - Cut audio segments

**LocalWhisperTranscriber Class:**
- `transcribe()` - Run local Whisper CLI
- `convertToSchema()` - Convert to our format

**Utility Functions:**
- `calculateRelevanceScore()` - Asset-to-text matching
- `extractEntities()` - Keyword extraction

---

### 4. Asset Service Package (`@video-editor/asset-service`)
**Location:** `packages/asset-service/src/storyblocks-service.ts`

**StoryblocksService Class:**
- `login()` - Browser automation with CAPTCHA handling
- `search()` - Keyword-based search with filters
- `download()` - 1080p video download
- `close()` - Cleanup browser session

**PexelsService Class:**
- `search()` - API-based video search
- `download()` - Direct download

**AssetService Class (Unified Interface):**
- `findAndDownloadAsset()` - Smart search with fallback
- Automatic relevance scoring
- Primary/fallback source handling

---

### 5. Scene Planner Package (`@video-editor/scene-planner`)
**Location:** `packages/scene-planner/src/scene-planner.ts`

**ScenePlanner Class:**
```typescript
const planner = new ScenePlanner(geminiService, {
  targetMinDuration: 3,
  targetMaxDuration: 5,
  targetAverageDuration: 4,
  editingStyle: 'documentary'
});

const scenes = await planner.createScenePlan(
  script,
  transcriptionSegments,
  (progress) => console.log(progress)
);
```

**Features:**
- Multi-step AI orchestration
- Progress callbacks
- Error recovery with fallback scenes
- Single scene regeneration
- Type mapping and validation

---

## 📝 JSON Schemas

### Complete Scene Schema
```json
{
  "sceneId": "scene_001",
  "temporal": {
    "startTime": 0.0,
    "endTime": 4.2,
    "duration": 4.2,
    "wordCount": 12
  },
  "transcription": {
    "id": "seg_001",
    "startTime": 0.0,
    "endTime": 4.2,
    "duration": 4.2,
    "text": "In 2024, renewable energy grew by 230 percent",
    "words": [
      {"text": "In", "start": 0.0, "end": 0.15},
      {"text": "2024", "start": 0.15, "end": 0.45}
    ],
    "contentType": "statistical",
    "emotionalTone": "informative",
    "emphasisWords": ["2024", "230 percent"],
    "visualRequirement": "data_visualization",
    "urgency": "high"
  },
  "brainDecision": {
    "visualType": "motion_graphics",
    "reasoning": "Statistical content requires dynamic visualization",
    "confidence": 0.94
  },
  "assetSelection": {
    "source": "storyblocks",
    "searchKeywords": [
      "renewable energy solar panels",
      "wind turbines aerial",
      "green energy infrastructure"
    ],
    "selectedAsset": {
      "type": "video",
      "source": "storyblocks",
      "id": "sb_vid_8472",
      "url": "https://storyblocks.com/video/8472",
      "localPath": "./cache/scene_001.mp4",
      "duration": 12.5,
      "resolution": "1920x1080",
      "fps": 30,
      "validationScore": 87.3
    },
    "fallbackAssets": []
  },
  "motion": {
    "style": "ken_burns_zoom_in",
    "intensity": 0.35,
    "backgroundTreatment": "grid_pattern"
  },
  "motionGraphics": {
    "enabled": true,
    "graphicType": "percentage_counter",
    "reason": "Contains percentage statistic",
    "onScreenElements": [
      {
        "type": "percentage_counter",
        "content": "230%",
        "position": "center",
        "timing": 0.5,
        "duration": 2.5
      }
    ],
    "textLayers": ["230% Growth", "2 Years"],
    "iconKeywords": ["arrow up", "chart", "business"],
    "animationStyle": "clean_modern",
    "priority": "high"
  },
  "transitionPlan": {
    "entry": {"type": "fade_in", "duration": 0.5},
    "exit": {"type": "whip_pan_right", "duration": 0.4}
  },
  "audioPlan": {
    "sfx": [
      {"type": "digital_pop", "timing": 0.5, "volume": 0.25}
    ],
    "musicBed": {"action": "continue", "ducking": 0.6}
  },
  "subtitles": {
    "enabled": true,
    "highlightKeywords": ["230 percent", "two years"]
  },
  "status": "generated"
}
```

### Project Schema
```json
{
  "projectId": "proj_20240115_001",
  "name": "My Documentary",
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T10:30:00Z",
  "script": "Full script text here...",
  "audioPath": "/path/to/audio.wav",
  "settings": {
    "outputFormat": "16:9",
    "editingStyle": "documentary",
    "targetSceneDuration": {
      "min": 3,
      "max": 5,
      "average": 4
    },
    "assetPreferences": {
      "primarySource": "storyblocks",
      "fallbackSource": "pexels",
      "minValidationScore": 75,
      "preferFootageOverImages": true
    },
    "animationStyle": {
      "defaultIntensity": 0.5,
      "allowUserOverride": true,
      "presetMode": "professional"
    },
    "qualityControl": {
      "autoRejectBelowScore": 60,
      "requireManualReview": false,
      "enablePostRenderValidation": true
    }
  },
  "scenes": [...],
  "geminiApiKey": "encrypted_or_env_var",
  "storyblocksCredentials": {
    "email": "user@example.com",
    "passwordEncrypted": "aes256_encrypted_string"
  },
  "status": "processing",
  "renderOutputPath": null
}
```

---

## 🚀 Implementation Plan

### Phase 1: Core Foundation (Week 1-2)
**Status:** ✅ **COMPLETE**

- [x] Monorepo setup with workspaces
- [x] Schema definitions (Zod)
- [x] Gemini service implementation
- [x] Audio analyzer with FFmpeg
- [x] Local Whisper integration
- [x] Scene planner orchestration
- [x] Asset service (Storyblocks + Pexels)

**Next Steps Required:**
1. Install dependencies
2. Test each package independently
3. Set up TypeScript configuration

### Phase 2: Desktop Shell (Week 2-3)
**Your Action Needed:** Confirm UI preferences

- [ ] Electron main process setup
- [ ] React + TypeScript renderer
- [ ] IPC communication layer
- [ ] Project file management
- [ ] Settings storage

**UI Framework Decision Required:**
- Option A: Shadcn/UI + Tailwind (recommended)
- Option B: Material UI
- Option C: Ant Design

### Phase 3: Remotion Integration (Week 3-4)
- [ ] Remotion composition setup
- [ ] Scene components
- [ ] Transition effects
- [ ] Motion graphics templates
- [ ] Subtitle rendering

### Phase 4: Asset Download Pipeline (Week 4-5)
**Your Credentials Needed:**
- Storyblocks login (you confirmed you have subscription)
- Pexels API key (free at https://pexels.com/api)
- Gemini API key (free tier available)

- [ ] Browser automation testing
- [ ] CAPTCHA handling workflow
- [ ] Parallel download optimization
- [ ] Cache management
- [ ] Quality validation

### Phase 5: Render Engine (Week 5-6)
- [ ] Render queue system
- [ ] Progress tracking
- [ ] Error recovery
- [ ] Output encoding (H.264/H.265)
- [ ] Metadata embedding

### Phase 6: UI/UX (Week 6-8)
- [ ] Project creation wizard
- [ ] Timeline editor
- [ ] Scene list view
- [ ] Manual override controls
- [ ] Preview player
- [ ] Export settings

---

## ⚠️ Where I Need Your Input

### Immediate Decisions:

1. **UI Framework**: Confirm Shadcn/UI + Tailwind? (Yes/No/Alternative)

2. **Project Location**: Where should user projects be stored?
   - Default: `~/Documents/VideoEditorProjects/`
   - Custom path?

3. **Cache Location**: Where to store downloaded assets?
   - Default: `~/Library/Caches/VideoEditor/` (Mac) / `%APPDATA%/VideoEditor/cache/` (Windows)

4. **Whisper Setup**: 
   - Do you have Whisper installed locally?
   - If not, I'll provide installation script

### Credentials Required (for Phase 4):

5. **Storyblocks Login**: 
   - Email: ?
   - Password: (will be encrypted, never stored in plain text)

6. **Pexels API Key**: 
   - Get free key at: https://www.pexels.com/api/
   - Key: ?

7. **Gemini API Key**:
   - Get free key at: https://makersuite.google.com/app/apikey
   - Key: ?

### Development Preferences:

8. **Testing Strategy**:
   - Unit tests: Jest?
   - E2E tests: Playwright Test?

9. **Code Style**:
   - ESLint config: Airbnb / Standard / Custom?
   - Prettier: Yes/No?

10. **Version Control**:
    - Git branch strategy: Git Flow / Trunk-based?

---

## 🔐 Security Implementation

### Credential Storage
```typescript
// Uses OS keychain (not plain text)
import keytar from 'keytar';

await keytar.setPassword('VideoEditor', 'storyblocks_email', email);
await keytar.setPassword('VideoEditor', 'storyblocks_password', encryptedPassword);
```

### Encryption
- AES-256-GCM for sensitive data
- Keys stored in OS keychain
- Never commit credentials to git

### API Key Management
```typescript
// Recommended: Environment variables
GEMINI_API_KEY=your_key_here
PEXELS_API_KEY=your_key_here

// Or: Secure prompt on first run
const apiKey = await promptForApiKey('gemini');
```

---

## 🧪 Testing Strategy

### Unit Tests
```bash
npm test --workspace=@video-editor/schema
npm test --workspace=@video-editor/ai
```

### Integration Tests
- Mock Gemini API responses
- Mock Storyblocks browser session
- Test with sample audio files

### E2E Tests
- Full workflow: Import → Process → Render
- UI interaction testing
- Performance benchmarks

---

## 📈 Performance Optimizations

### Parallel Processing
```typescript
// Download up to 5 assets simultaneously
const semaphore = new Semaphore(5);
await Promise.all(scenes.map(scene => 
  semaphore.acquire().then(() => downloadAsset(scene))
));
```

### Caching
- Search results: 24 hours
- Downloaded assets: Per-project
- AI responses: Hash-based cache

### Memory Management
- Stream downloads (no full file in RAM)
- Frame-by-frame rendering
- Garbage collection after each scene

---

## 🐛 Error Handling Strategy

### AI Failures
- Fallback to heuristic classification
- Retry with simpler prompts
- Log errors for debugging

### Asset Download Failures
- Try next best match
- Fallback to alternative provider
- Flag for manual review

### Render Failures
- Checkpoint saving
- Resume from last successful scene
- Detailed error logs

---

## 📦 Installation Steps

### Prerequisites
```bash
# Node.js 18+
node --version

# FFmpeg
ffmpeg -version

# Whisper (optional for local transcription)
pip install openai-whisper
# OR
brew install whisper  # macOS
```

### Initial Setup
```bash
cd desktop-video-editor

# Install all dependencies
npm install

# Install Playwright browsers
npx playwright install chromium

# Verify setup
npm run typecheck
```

### First Run
```bash
# Start development
npm run dev

# Or build production
npm run build
```

---

## 🎬 Next Actions

### For You (User):

1. **Reply with decisions** from the "Where I Need Your Input" section above
2. **Provide credentials** (securely) for Phase 4
3. **Confirm UI framework** preference
4. **Install prerequisites** if not already installed

### For Me (AI):

Once you provide the above information, I will:

1. Generate remaining packages:
   - `project-core`
   - `subtitle-engine`
   - `sfx-engine`
   - `remotion-composer`
   - `render-engine`

2. Create Electron app shell:
   - Main process
   - Preload scripts
   - React UI components

3. Build Remotion compositions:
   - Scene templates
   - Transitions
   - Motion graphics

4. Write integration tests

5. Create setup scripts and documentation

---

## 📞 Communication Protocol

**When providing credentials:**
- DO NOT paste plain text passwords in chat
- Use environment variables or secure prompt
- I will provide encryption code before you enter anything

**For questions:**
- Ask about any unclear implementation details
- Request code examples for specific modules
- Report issues during setup/testing

**Progress updates:**
- I'll provide status after each phase
- You can request priority changes
- Flexible to adjust based on your feedback

---

## 🎯 Success Criteria

### MVP (Phase 1-4)
- [ ] Import script + audio
- [ ] Auto-transcribe with Whisper
- [ ] Generate scene plan with AI
- [ ] Download assets from Storyblocks
- [ ] Render basic video with transitions
- [ ] Export MP4

### Phase 2 (Post-MVP)
- [ ] Manual timeline editing
- [ ] Asset replacement
- [ ] Motion graphics templates
- [ ] Subtitle customization
- [ ] SFX library integration

### Production Ready
- [ ] Polish UI/UX
- [ ] Performance optimization
- [ ] Error handling
- [ ] Documentation
- [ ] Installer packaging

---

**Ready to proceed? Please provide your decisions from the "Where I Need Your Input" section!**
