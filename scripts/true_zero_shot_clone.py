#!/usr/bin/env python3
"""
True Zero-Shot Voice Cloning using F5-TTS Flow Matching
Extracts exact timbre, accent, vocal fry, and resonance from speaker2_15s.wav.
"""

import os
import subprocess
import torch
import soundfile as sf
from f5_tts.api import F5TTS

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "true_clone_speaker2"))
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
    out_wav = os.path.join(OUTPUT_DIR, "speaker2_clonada_f5tts.wav")
    out_mp4 = os.path.join(OUTPUT_DIR, "speaker2_clonada_f5tts.mp4")

    print(f"🎙️ [F5-TTS Voice Cloning] Loading model on {'mps' if torch.backends.mps.is_available() else 'cpu'}...")
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    f5tts = F5TTS(device=device)

    print(f"📁 Reading reference audio: {REF_AUDIO}...")
    # Transcribe reference audio
    ref_text = f5tts.transcribe(REF_AUDIO)
    print(f"📝 Reference transcript: '{ref_text}'")

    print("🧠 Synthesizing target speech with exact acoustic cloning...")
    wav, sr, _ = f5tts.infer(
        ref_file=REF_AUDIO,
        ref_text=ref_text,
        gen_text=GEN_TEXT,
        file_wave=out_wav,
        speed=1.0,
    )

    print(f"🎞️ Rendering preview video: {out_mp4}...")
    render_preview_video(out_wav, out_mp4)

    print(f"\n🎉 True Zero-Shot Voice Clone ready: {out_mp4}")

if __name__ == "__main__":
    main()
