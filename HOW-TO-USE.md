# Business Video Skills Engine — User Guide

A suite of five autonomous video skills designed to produce short-form viral videos (Reels, TikTok, YouTube Shorts, and Stories).

---

## 📦 Included Skills

1. **`mini-historias`**: Invents and animates short stories with talking characters, dynamic music, and sound effects. Delivers a finished video.
2. **`editar-clips`**: Trims, sequences, and subtitles phone-recorded footage or photo montages paired with voiceovers.
3. **`video-con-ia`**: Crafts generative AI prompts (Luma, Runway, Kling, Pika), reviews outputs, and handles final video assembly.
4. **`kit-de-marca`**: Stores brand logos, color palettes, typography, and tone-of-voice rules for visual consistency across all videos.
5. **`plan-de-contenido`**: Editorial calendar, viral hook planning, and strategic publishing schedules.

---

## 🛠️ Requirements & Environment

- **Node.js** >= 22
- **Python** >= 3.10 with virtual environment
- **FFmpeg** & **Google Chrome / Chromium** (for headless Canvas/DOM animation rendering)
- **Zero-Cost Neural Audio**: Built-in Microsoft Edge Neural TTS & in-cluster Kokoro AI engine with zero subscription fees.

---

## 🚀 How to Run

1. Clone or open the repository.
2. Set up the Python virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
3. Run test video generation on cluster or local orchestrator:
   ```bash
   ./scripts/render_and_fetch.py --title "AI VIRAL NEWS" --text "Breaking news on artificial intelligence."
   ```
