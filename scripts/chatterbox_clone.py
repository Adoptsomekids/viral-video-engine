#!/usr/bin/env python3
"""
Resemble AI Chatterbox Voice Cloning & Synthesis
Synthesizes speech using Resemble AI's production-grade zero-shot voice cloning.
"""

import os
import subprocess
import torch
import torchaudio as ta
from chatterbox.tts import ChatterboxTTS

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "chatterbox_speaker2"))
REF_AUDIO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "config", "voice_reference", "speaker2_15s.wav"))

GEN_TEXT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. "
    "Según los reportes, la inteligencia artificial analiza todo lo que haces en tu pantalla en segundo plano para entrenar sus nuevos modelos. "
    "¿Crees que es por seguridad, o estamos ante una nueva era de vigilancia masiva? Déjame tu opinión en los comentarios."
)

def render_preview_video(audio_path, video_path):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0a0c1a:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest", video_path
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    out_wav = os.path.join(OUTPUT_DIR, "chatterbox_speaker2.wav")
    out_mp4 = os.path.join(OUTPUT_DIR, "chatterbox_speaker2.mp4")

    device = "mps" if torch.backends.mps.is_available() else "cpu"
    print(f"🎙️ [Resemble AI Chatterbox] Loading model on {device}...")
    model = ChatterboxTTS.from_pretrained(device=device)

    print(f"📁 Reading audio reference prompt: {REF_AUDIO}...")
    print("🧠 Generating cloned speech with Chatterbox (exaggeration=0.45)...")
    wav = model.generate(
        text=GEN_TEXT,
        audio_prompt_path=REF_AUDIO,
        exaggeration=0.45,
        cfg_weight=0.5,
        temperature=0.75,
    )

    print(f"💾 Saving audio to {out_wav} (Sample rate: {model.sr})...")
    ta.save(out_wav, wav, model.sr)

    print(f"🎞️ Rendering preview video: {out_mp4}...")
    render_preview_video(out_wav, out_mp4)

    print(f"\n🎉 Resemble AI Chatterbox Cloned Video Ready: {out_mp4}")

if __name__ == "__main__":
    main()
