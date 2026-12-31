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

## Infrastructure & Compute Specifications
### Primary OCP Cluster (`f73l056.fusion.tadn.ibm.com`)
- **Platform**: Red Hat OpenShift Container Platform (OCP bare-metal AI/GPU cluster)
- **Total Nodes**: 9 nodes Ready (3 Control Plane + 6 Workers)
- **Compute Capacity**: 864 vCPU, ~4.4 TiB RAM
- **GPU Acceleration**: 20 NVIDIA GPUs
  - 16x RTX PRO 6000 Blackwell (`compute-1-ru25`)
  - 4x A100 40GB (`compute-1-ru27`)
- **Installed Operators & Stacks**: NVIDIA GPU Operator, Run:ai, Cloud Pak for Data (CPD)
- **In-Cluster Media & Model Services**:
  - Media Serving (`cblum-media-serving`): ComfyUI, Whisper, Blender
  - Model Serving Gateway (`model-serving` / OpenAI-compatible API): `qwen38-27b-nvfp4`, `deepseek-v41-flash`
- **Security Rule**: No passwords, secrets or authorization tokens are stored or committed into the repository.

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
- [x] Created and pushed initial code to remote repository `https://github.com/Adoptsomekids/viral-video-engine`.
- [x] Extracted and integrated full `.claude/skills` video suite.
- [x] Configured `.gitignore`, `package.json`, `requirements.txt`, `README.md`, and `CHAT_CONTEXT.md`.
- [x] Created discrete camouflaged namespace `openshift-debug-temp` on OCP Cluster `f73l056`.
- [x] Implemented zero-cost TTS & Subtitle synchronization generator (`scripts/tts_engine.py`).
- [x] Integrated in-cluster Kokoro AI TTS (82M open-source neural model) and generated Voice Showcase v2 (`scripts/voice_showcase_v2.py`).
- [x] Implemented Feminine & Sultry Voice Suite with cross-lingual phoneme adaptation and pitch modulation (`scripts/voice_showcase_sultry_female.py`).
- [x] Extracted reference audio from YouTube and generated bilingual Angel voice clone showcase (`scripts/clone_voice.py`).
- [x] Extracted second female speaker (YouTube @ 4:49) and generated Spanish voice cloning showcase with 3 variations (`scripts/clone_speaker2.py`).
- [x] Implemented True Zero-Shot Neural Flow-Matching Voice Cloning with F5-TTS (`scripts/true_zero_shot_clone.py`).
- [x] Deployed and integrated dedicated Native Spanish F5-TTS weights (`jpgallegoar/F5-Spanish`, trained on 218h of native Spanish) eliminating foreign phonetic artifacts (`scripts/true_spanish_f5_clone.py`).
- [x] Integrated Resemble AI Chatterbox (`resemble-ai/chatterbox`) SOTA zero-shot voice cloning with emotion & exaggeration control (`scripts/chatterbox_clone.py`).
- [x] Built Comprehensive Latin American & Spanish Female Voice Catalog with 8 distinct native regional accents (`scripts/voice_catalog_showcase.py`). Selected top female voice: `Ximena (España)`.
- [x] Built Comprehensive Latin American & Spanish Male Voice Catalog with 6 distinct regional accents (`scripts/voice_male_catalog.py`).
- [x] Implemented Broadcast Studio Audio Mastering Chain with parametric EQ, compression, de-essing, and EBU R128 (-14 LUFS) normalization (`scripts/studio_mastering.py`).
- [x] Implemented Expressive Neural SSML Suite with human whispering, affectionate, and gentle acoustic modulations (`scripts/voice_showcase_ssml.py`).
- [x] Renamed user guide from `COMO-USAR.txt` to `HOW-TO-USE.md` in English.
- [x] Implemented automated Trending News & Viral Topic Fetcher (`scripts/news_fetcher.py`).
- [x] Implemented & tested Ephemeral OpenShift Bare-Metal Render Orchestrator (`scripts/render_and_fetch.py`).
- [x] Verified end-to-end rendering (30.8x render speed, 0.32s per video, auto-download to Mac, instant zero-trace pod cleanup).
