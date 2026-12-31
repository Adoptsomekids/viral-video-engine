#!/usr/bin/env python3
"""
Native Spanish F5-TTS Voice Cloning
Uses the dedicated Spanish model (jpgallegoar/F5-Spanish) trained on 218h of native Latin American and European Spanish.
"""

import os
import subprocess
import torch
from huggingface_hub import hf_hub_download
from f5_tts.api import F5TTS

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "spanish_f5_speaker2"))
REF_AUDIO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "config", "voice_reference", "speaker2_15s.wav"))

GEN_TEXT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. "
    "Según los reportes, el sistema analiza todo lo que haces en tu pantalla en segundo plano para entrenar sus nuevos modelos. "
    "¿Crees que es por seguridad, o estamos ante una nueva era de vigilancia masiva? Déjame tu opinión en los comentarios."
)

def render_preview_video(audio_path, video_path):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0c0c1e:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest", video_path
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    out_wav = os.path.join(OUTPUT_DIR, "speaker2_espanol_puro.wav")
    out_mp4 = os.path.join(OUTPUT_DIR, "speaker2_espanol_puro.mp4")

    print("📥 Loading dedicated Spanish F5-TTS model (jpgallegoar/F5-Spanish)...")
    ckpt_path = hf_hub_download(repo_id="jpgallegoar/F5-Spanish", filename="model_1200000.safetensors")

    device = "mps" if torch.backends.mps.is_available() else "cpu"
    print(f"🎙️ Initializing F5-TTS on {device} with native Spanish weights...")
    f5tts = F5TTS(ckpt_file=ckpt_path, device=device)

    print(f"📁 Reading reference audio: {REF_AUDIO}...")
    ref_text = "Es que no soy buena en esto. Cuando me acuesto con alguien, siempre termino riendo o llorando, así que perdóname. Sería bueno tener un preámbulo."

    print("🧠 Synthesizing native Spanish speech with exact vocal clone...")
    wav, sr, _ = f5tts.infer(
        ref_file=REF_AUDIO,
        ref_text=ref_text,
        gen_text=GEN_TEXT,
        file_wave=out_wav,
        speed=1.0,
    )

    print(f"🎞️ Rendering preview video: {out_mp4}...")
    render_preview_video(out_wav, out_mp4)

    print(f"\n🎉 Native Spanish Cloned Video Ready: {out_mp4}")

if __name__ == "__main__":
    main()
