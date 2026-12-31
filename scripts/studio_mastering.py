#!/usr/bin/env python3
"""
Studio Audio Mastering Pipeline for Viral Short-Form Videos
Applies broadcast-grade compression, warm parametric EQ, de-essing, and volume leveling.
"""

import os
import asyncio
import subprocess
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "studio_mastered"))

SCRIPT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. "
    "Según los reportes, la IA analiza todo lo que haces en tu pantalla en segundo plano para entrenar sus nuevos modelos. "
    "¿Crees que es por seguridad, o estamos ante una nueva era de vigilancia masiva? Déjame tu opinión en los comentarios."
)

CANDIDATES = [
    {
        "id": "1_paloma_studio_intimate",
        "voice": "es-US-PalomaNeural",
        "name": "Paloma (Estudio Íntimo / Podcast)",
        "pitch": "-3Hz",
        "rate": "-2%",
    },
    {
        "id": "2_salome_studio_warm",
        "voice": "es-CO-SalomeNeural",
        "name": "Salomé (Cálida y Agradable)",
        "pitch": "-2Hz",
        "rate": "+0%",
    },
    {
        "id": "3_elvira_studio_seductive",
        "voice": "es-ES-ElviraNeural",
        "name": "Elvira (Elegante y Seductora)",
        "pitch": "-2Hz",
        "rate": "-1%",
    },
    {
        "id": "4_dalia_studio_clean",
        "voice": "es-MX-DaliaNeural",
        "name": "Dalia (Limpia y Dinámica)",
        "pitch": "-1Hz",
        "rate": "+2%",
    },
]

def apply_broadcast_mastering(raw_audio_path, mastered_audio_path):
    """
    Applies professional studio chain:
    1. High-pass filter at 80Hz (removes low-end rumble)
    2. Warm EQ boost at 200Hz (+2.5dB)
    3. De-essing / softening cut at 5.5kHz (-2dB)
    4. Studio Compression (2:1 ratio, fast attack, transparent release)
    5. Loudness normalization to -14 LUFS (EBU R128 standard for Reels/TikTok)
    """
    filter_chain = (
        "highpass=f=80,"
        "equalizer=f=220:t=q:w=1.2:g=2.5,"
        "equalizer=f=5500:t=q:w=1.5:g=-2.0,"
        "compand=attacks=0.02:decays=0.15:points=-80/-80|-24/-16|-12/-8|0/-3:gain=1.5,"
        "loudnorm=I=-14:LRA=7:TP=-1.5"
    )

    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-i", raw_audio_path,
        "-af", filter_chain,
        "-c:a", "libmp3lame", "-b:a", "320k",
        mastered_audio_path
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def render_preview_video(audio_path, video_path, title):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0a0c18:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "256k",
        "-shortest", video_path
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

async def generate_mastered_sample(item):
    raw_mp3 = os.path.join(OUTPUT_DIR, f"{item['id']}_raw.mp3")
    mastered_mp3 = os.path.join(OUTPUT_DIR, f"{item['id']}.mp3")
    mastered_mp4 = os.path.join(OUTPUT_DIR, f"{item['id']}.mp4")

    print(f"🎙️ Generating TTS for: {item['name']}...")
    comm = edge_tts.Communicate(SCRIPT, item["voice"], pitch=item["pitch"], rate=item["rate"])
    await comm.save(raw_mp3)

    print(f"🎚️ Applying Studio Broadcast Mastering Chain (EQ, Compand, LUFS -14)...")
    apply_broadcast_mastering(raw_mp3, mastered_mp3)

    print(f"🎞️ Rendering preview video: {mastered_mp4}...")
    render_preview_video(mastered_mp3, mastered_mp4, item["name"])

    if os.path.exists(raw_mp3):
        os.remove(raw_mp3)
    print(f"✅ Mastered sample ready: {mastered_mp4}")

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"🎬 [Studio Audio Mastering] Generating broadcast-quality voices in: {OUTPUT_DIR}\n")
    for cand in CANDIDATES:
        await generate_mastered_sample(cand)
    print(f"\n🎉 All studio-mastered samples ready in: {OUTPUT_DIR}")

if __name__ == "__main__":
    asyncio.run(main())
