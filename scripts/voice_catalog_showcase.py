#!/usr/bin/env python3
"""
Comprehensive Latin American & Spanish Female Voice Catalog
Generates 8 studio-mastered, crystal-clear female voice samples from different accents.
"""

import os
import asyncio
import subprocess
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "voices_catalog"))

SCRIPT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. "
    "Según los reportes, la inteligencia artificial analiza todo lo que haces en tu pantalla en segundo plano para entrenar sus nuevos modelos. "
    "¿Crees que es por seguridad, o estamos ante una nueva era de vigilancia masiva? Déjame tu opinión en los comentarios."
)

CATALOG = [
    {
        "id": "1_salome_colombia",
        "voice": "es-CO-SalomeNeural",
        "name": "1. Salomé (Colombia)",
        "tone": "Dulce, melódica, cálida y súper natural",
        "pitch": "-2Hz",
        "rate": "+0%",
    },
    {
        "id": "2_dalia_mexico",
        "voice": "es-MX-DaliaNeural",
        "name": "2. Dalia (México Neutro)",
        "tone": "Dinámica, ágil, moderna y con alta retención",
        "pitch": "-1Hz",
        "rate": "+2%",
    },
    {
        "id": "3_paloma_latino_us",
        "voice": "es-US-PalomaNeural",
        "name": "3. Paloma (Latino Neutro)",
        "tone": "Aterciopelada, íntima, estilo podcast nocturno",
        "pitch": "-3Hz",
        "rate": "-2%",
    },
    {
        "id": "4_camila_peru",
        "voice": "es-PE-CamilaNeural",
        "name": "4. Camila (Perú / Neutro Andino)",
        "tone": "Pausada, dicción perfecta, muy clara y limpia",
        "pitch": "+0Hz",
        "rate": "+0%",
    },
    {
        "id": "5_catalina_chile",
        "voice": "es-CL-CatalinaNeural",
        "name": "5. Catalina (Chile)",
        "tone": "Juvenil, fresca, cadencia conversacional",
        "pitch": "-1Hz",
        "rate": "+1%",
    },
    {
        "id": "6_elena_argentina",
        "voice": "es-AR-ElenaNeural",
        "name": "6. Elena (Argentina)",
        "tone": "Expresiva, apasionada, ritmo envolvente para Reels",
        "pitch": "-1Hz",
        "rate": "+2%",
    },
    {
        "id": "7_maria_costarica",
        "voice": "es-CR-MariaNeural",
        "name": "7. María (Costa Rica)",
        "tone": "Amable, suave, cercana y confiable",
        "pitch": "+0Hz",
        "rate": "+0%",
    },
    {
        "id": "8_ximena_espana",
        "voice": "es-ES-XimenaNeural",
        "name": "8. Ximena (España)",
        "tone": "Periodística, rápida, estilo documental moderno",
        "pitch": "+0Hz",
        "rate": "+3%",
    },
]

def render_preview_video(audio_path, video_path, title):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0a0c1a:s=1080x1920:r=30",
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
    print(f"🎬 [Voice Catalog] Generating 8 Latin American & Spanish female voice samples in: {OUTPUT_DIR}\n")
    for item in CATALOG:
        await generate_catalog_item(item)
    print(f"\n🎉 All 8 catalog samples are ready in: {OUTPUT_DIR}")

if __name__ == "__main__":
    asyncio.run(main())
