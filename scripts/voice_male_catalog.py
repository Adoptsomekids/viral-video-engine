#!/usr/bin/env python3
"""
Comprehensive Latin American & Spanish Male Voice Catalog
Generates 6 studio-mastered, crystal-clear male voice samples from different accents.
"""

import os
import asyncio
import subprocess
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "voices_male"))

SCRIPT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. "
    "Según los reportes, la inteligencia artificial analiza todo lo que haces en tu pantalla en segundo plano para entrenar sus nuevos modelos. "
    "¿Crees que es por seguridad, o estamos ante una nueva era de vigilancia masiva? Déjame tu opinión en los comentarios."
)

MALE_CATALOG = [
    {
        "id": "1_alvaro_espana",
        "voice": "es-ES-AlvaroNeural",
        "name": "1. Álvaro (España)",
        "tone": "Estilo documental de investigación y periodismo tecnológico",
        "pitch": "+0Hz",
        "rate": "+2%",
    },
    {
        "id": "2_jorge_mexico",
        "voice": "es-MX-JorgeNeural",
        "name": "2. Jorge (México Neutro)",
        "tone": "Autoritaria, profunda, moderna y con presencia de locutor",
        "pitch": "-2Hz",
        "rate": "+1%",
    },
    {
        "id": "3_gonzalo_colombia",
        "voice": "es-CO-GonzaloNeural",
        "name": "3. Gonzalo (Colombia)",
        "tone": "Cálida, pausada, estilo podcast y storytelling envolvente",
        "pitch": "-1Hz",
        "rate": "+0%",
    },
    {
        "id": "4_tomas_argentina",
        "voice": "es-AR-TomasNeural",
        "name": "4. Tomás (Argentina)",
        "tone": "Enérgica, expresiva, ritmo rápido de alta retención para Shorts",
        "pitch": "-1Hz",
        "rate": "+2%",
    },
    {
        "id": "5_alonso_latino_us",
        "voice": "es-US-AlonsoNeural",
        "name": "5. Alonso (Latino Neutro)",
        "tone": "Voz grave de tráiler / cine, aterciopelada y persuasiva",
        "pitch": "-3Hz",
        "rate": "-1%",
    },
    {
        "id": "6_lorenzo_chile",
        "voice": "es-CL-LorenzoNeural",
        "name": "6. Lorenzo (Chile)",
        "tone": "Juvenil, fresca, cadencia conversacional y cercana",
        "pitch": "-1Hz",
        "rate": "+1%",
    },
]

def render_preview_video(audio_path, video_path, title):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0c0e1a:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "256k",
        "-shortest", video_path
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

async def generate_catalog_item(item):
    audio_path = os.path.join(OUTPUT_DIR, f"{item['id']}.mp3")
    video_path = os.path.join(OUTPUT_DIR, f"{item['id']}.mp4")

    print(f"🎙️ Generating voice: {item['name']}...")
    comm = edge_tts.Communicate(SCRIPT, item["voice"], pitch=item["pitch"], rate=item["rate"])
    await comm.save(audio_path)

    print(f"🎞️ Rendering preview: {item['id']}.mp4...")
    render_preview_video(audio_path, video_path, item["name"])
    print(f"✅ Ready: {video_path}")

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"🎬 [Male Voice Catalog] Generating 6 male voice samples in: {OUTPUT_DIR}\n")
    for item in MALE_CATALOG:
        await generate_catalog_item(item)
    print(f"\n🎉 All 6 male catalog samples are ready in: {OUTPUT_DIR}")

if __name__ == "__main__":
    asyncio.run(main())
