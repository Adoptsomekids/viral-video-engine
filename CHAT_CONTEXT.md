# Project Context & Session History: Viral Video Engine

## Goal & Overview
- **Project Name**: `viral-video-engine`
- **Owner / Author**: `Adoptsomekids` (Personal GitHub account)
- **Local Path**: `/Users/emilio-ibm/Documents/MOD/BOB/Adopt/viral-video-engine/`
- **Remote Repository**: `https://github.com/Adoptsomekids/viral-video-engine.git`
- **Default Branch**: `main`
- **Personal Git Identity**:
  - `user.name`: `Adoptsomekids`
  - `user.email`: `emiliogiacomog@gmail.com`

## Infrastructure & Compute Specifications (Cluster Bravo)
- **Platform**: Red Hat OpenShift Container Platform (OCP)
- **Total Nodes**: 8 nodes (All Ready)
- **Total vCPU**: 248 vCPU (244 vCPU assignable to pods)
- **Total Memory**: ~2 TiB RAM (2,067 GiB assignable)
- **Node Breakdown**:
  - **Control Plane** (3 nodes: `r1-ru28r-c-v`, `r1-ru29l-c-v`, `r1-ru29r-c-v`): 16 vCPU & 62 GiB each (schedulable as workers).
  - **Workers** (5 nodes: `r1-ru10-w-v`, `r1-ru12-w-v`, `r1-ru14-w-v`, `r1-ru16-w-v`, `r1-ru18-w-v`): 40 vCPU & 378 GiB each.
  - **Storage**: OpenShift Data Foundation (ODF).
  - **GPUs**: None (100% CPU-optimized rendering and AI inference architecture).

## Capacity & Throughput Feasibility
- **Single Video Render Time (30-60s 1080x1920)**: ~15 to 45 seconds on 8-16 vCPUs.
- **Parallel Workers**: 15–20 concurrent pod replicas across 200+ worker vCPUs.
- **Daily Theoretical Throughput**: 1,000 to 3,000+ vertical short videos/day.
- **Recommended Production Batch**: 20 to 100 high-polish videos/day across 5–10 automated niche channels.

## Zero-Cost Stack Architecture
1. **Scripting & Viral Hooks**:
   - Automated RSS/News scraper (Tech, AI, Breaking News, Reddit, Google Trends).
   - Claude-style storytelling, satirical mockumentaries, and animated infographics.
2. **Audio & Voice Synthesis**:
   - `edge-tts`: Free Microsoft Edge neural voices with zero API cost.
   - Word-level timestamps for precise animated transitions.
3. **Subtitles & Word Timing**:
   - `faster-whisper` (CTranslate2 INT8 CPU): Instant transcription and karaoke-style subtitle positioning.
4. **Animation & Visual Compositing**:
   - Node.js + Headless Chrome / Canvas + SVG/CSS animations (Pixel art, Paper-cut, Data charts, Mini-stories).
   - FFmpeg multi-threaded video encoding (libx264, 1080x1920, 30/60 fps).

## Integrated Video Skills (`.claude/skills/`)
1. `mini-historias`: Character-driven animated stories, expressions, scenes, music, and sound effects.
2. `editar-clips`: Trimming, captions, audio-syncing, and photo montages.
3. `video-con-ia`: AI video prompting (Luma, Runway, Kling, Pika) and assembly.
4. `kit-de-marca`: Color palettes, typography, logos, and brand voice rules.
5. `plan-de-contenido`: Editorial calendar, series planning, and viral hook generation.

## Reference Repositories
- `harry0703/MoneyPrinterTurbo`: Automated short video generator pipeline.
- `higgsfield-ai/skills`: AI video generation skills and prompt systems.

## Current Status & Next Steps
- [x] Initialized project repository with `Adoptsomekids` identity.
- [x] Extracted and integrated full `.claude/skills` video suite.
- [x] Configured `.gitignore`, `package.json`, `requirements.txt`, `README.md`, and `CHAT_CONTEXT.md`.
- [ ] Implement automated News & Trend Ingestion pipeline (`scripts/news_fetcher.py`).
- [ ] Implement Edge-TTS & Subtitle sync generator (`scripts/tts_engine.py`).
- [ ] Build Headless Canvas/Puppeteer frame renderer & FFmpeg compositing pipeline.
- [ ] Create Containerfile and Kubernetes/OpenShift job template for Cluster Bravo deployment.
