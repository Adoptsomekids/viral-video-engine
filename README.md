# Viral Video Engine 🎬🚀

An autonomous, **$0-cost** short-form video creation and rendering engine designed to produce highly engaging, viral vertical videos (TikTok, Instagram Reels, YouTube Shorts) using programmatic code animations, neural TTS, automated Whisper subtitles, and high-throughput CPU rendering at scale.

---

## 🌟 Key Highlights & Philosophy

1. **Zero Membership / Free Stack**:
   - **TTS**: Microsoft Edge Neural TTS (`edge-tts`) & Local CPU Voices ($0).
   - **Subtitles**: `faster-whisper` (CTranslate2 INT8 CPU transcription with word-level timestamps).
   - **Visuals & Animation**: Programmatic HTML5/SVG/CSS/Canvas animation, animated charts, pixel art, and paper-cut stop-motion aesthetics.
   - **Compositing**: High-performance multi-threaded `ffmpeg` + Headless Chrome / Node.js.
2. **Cluster & Cloud Native**:
   - Optimized for large-scale CPU compute (e.g., OpenShift clusters with 200+ vCPUs, 2 TiB RAM).
   - No GPU required for high-throughput daily production.
3. **Claude Code Video Skills Integration**:
   - `mini-historias`: Automated character & animated storytelling.
   - `editar-clips`: Smart trimming, dynamic karaoke captions, and audio overlays.
   - `video-con-ia`: AI generation prompt crafting and video assembly.
   - `kit-de-marca`: Centralized branding, color palettes, and typographic consistency.
   - `plan-de-contenido`: Editorial calendar and viral hook ideation.

---

## 📁 Project Structure

```
viral-video-engine/
├── .claude/
│   └── skills/                  # Core video skills (mini-historias, editar-clips, etc.)
├── config/                      # Brand kits, color palettes, voice presets, templates
├── scripts/                     # Render pipelines, news ingestors, compositor
├── ocp/                         # OpenShift / Kubernetes Containerfile & deployment manifests
├── .gitignore
├── package.json
├── requirements.txt
├── CHAT_CONTEXT.md              # Architectural memory, cluster specs, and roadmap
└── README.md
```

---

## 🚀 Quick Start

### 1. Requirements
- Node.js >= 22
- Python >= 3.10
- FFmpeg
- Google Chrome / Chromium

### 2. Setup
```bash
# Node setup
npm install

# Python virtual environment
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

---

## 📜 License
MIT License. Created by [Adoptsomekids](https://github.com/Adoptsomekids).
