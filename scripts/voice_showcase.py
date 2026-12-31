#!/usr/bin/env python3
"""
Voice Showcase Generator: Produces sample voice clips with visual cards for user selection.
"""

import os
import asyncio
import subprocess
import edge_tts

OUTPUT_VOICES_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "voices"))
SAMPLE_TEXT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. Esto es lo que realmente encontraron."
)

CANDIDATES = [
    {
        "id": "voz_1_jorge_mx",
        "voice": "es-MX-JorgeNeural",
        "name": "Jorge (México - Masculina)",
        "tone": "Autoritaria, profunda y moderna (Ideal para noticias tech y misterio)",
    },
    {
        "id": "voz_2_dalia_mx",
        "voice": "es-MX-DaliaNeural",
        "name": "Dalia (México - Femenina)",
        "tone": "Dinámica, clara y con alta retención de audiencia",
    },
    {
        "id": "voz_3_alvaro_es",
        "voice": "es-ES-AlvaroNeural",
        "name": "Álvaro (España - Masculina)",
        "tone": "Estilo documental europeo y narrador de investigación",
    },
    {
        "id": "voz_4_alonso_us",
        "voice": "es-US-AlonsoNeural",
        "name": "Alonso (Latino Neutro - Masculina)",
        "tone": "Locutor de radio/tráiler, ritmo ágil y persuasivo",
    },
]

async def generate_voice_sample(item):
    os.makedirs(OUTPUT_VOICES_DIR, exist_ok=True)
    audio_path = os.path.join(OUTPUT_VOICES_DIR, f"{item['id']}.mp3")
    video_path = os.path.join(OUTPUT_VOICES_DIR, f"{item['id']}.mp4")

    print(f"🎙️ Generating voice sample: {item['name']} ({item['voice']})...")
    comm = edge_tts.Communicate(SAMPLE_TEXT, item["voice"], rate="+4%")
    await comm.save(audio_path)

    print(f"🎞️ Rendering sample video preview: {video_path}...")
    title_text = f"OPCION: {item['name'].upper()}"
    desc_text = item['tone']

    # Generate quick 1080x1920 preview with audio
    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0d0e1f:s=1080x1920:r=30",
        "-i", audio_path,
        "-filter_complex",
        f"[0:v]drawtext=text='AUDICION DE VOCES':fontcolor=0x00ffff:fontsize=48:x=(w-text_w)/2:y=280:box=1:boxcolor=0x00000088:boxborderw=20,"
        f"drawtext=text='{title_text}':fontcolor=white:fontsize=52:x=(w-text_w)/2:y=400:box=1:boxcolor=0x222244aa:boxborderw=20,"
        f"drawtext=text='Voz: {item['voice']}':fontcolor=0xaaaaaa:fontsize=38:x=(w-text_w)/2:y=520[v]",
        "-map", "[v]", "-map", "1:a",
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest", video_path
    ]

    subprocess.run(ffmpeg_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"✅ Preview ready: {video_path}")

async def main():
    print("🎬 [Viral Video Engine] Generating voice showcase candidates...\n")
    for cand in CANDIDATES:
        await generate_voice_sample(cand)
    print(f"\n🎉 All voice samples generated in: {OUTPUT_VOICES_DIR}")

if __name__ == "__main__":
    asyncio.run(main())
