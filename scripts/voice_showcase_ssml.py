#!/usr/bin/env python3
"""
Expressive Neural SSML Voice Showcase: Generates breathy, whispering, and affectionate feminine voices.
"""

import os
import asyncio
import subprocess
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "voices_expressive"))

CANDIDATES = [
    {
        "id": "1_dalia_whispering_susurro",
        "voice": "es-MX-DaliaNeural",
        "name": "Dalia (México) - Estilo Susurro Íntimo / ASMR",
        "style": "whispering",
        "desc": "Voz con aire y respiración, susurrada y cercana al oído",
    },
    {
        "id": "2_elvira_affectionate_afectuosa",
        "voice": "es-ES-ElviraNeural",
        "name": "Elvira (España) - Estilo Afectuoso y Cálido",
        "style": "affectionate",
        "desc": "Tono seductor, cálido y envolvente",
    },
    {
        "id": "3_paloma_gentle_suave",
        "voice": "es-US-PalomaNeural",
        "name": "Paloma (Latino) - Estilo Suave y Aterciopelado",
        "style": "gentle",
        "desc": "Elegante, relajada, tono de locutora de medianoche",
    },
    {
        "id": "4_dalia_calm_sensual",
        "voice": "es-MX-DaliaNeural",
        "name": "Dalia (México) - Estilo Calma y Confianza",
        "style": "calm",
        "desc": "Cadencia pausada, sensual y segura",
    },
]

async def generate_ssml_sample(item):
    audio_path = os.path.join(OUTPUT_DIR, f"{item['id']}.mp3")
    video_path = os.path.join(OUTPUT_DIR, f"{item['id']}.mp4")

    ssml = f"""<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xmlns:mstts='http://www.w3.org/2001/mstts' xml:lang='es-MX'>
<voice name='{item['voice']}'>
<mstts:expressive style='{item['style']}'>
¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic ha desatado el pánico en la comunidad de inteligencia artificial. Quédate conmigo, porque esto es lo que realmente encontraron.
</mstts:expressive>
</voice>
</speak>"""

    print(f"🎙️ Generating SSML sample: {item['name']}...")
    comm = edge_tts.Communicate(ssml, item["voice"])
    await comm.save(audio_path)

    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x15081b:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-shortest", video_path
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"✅ Preview ready: {video_path}")

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"🎬 Generating Expressive SSML Showcase in: {OUTPUT_DIR}\n")
    for cand in CANDIDATES:
        await generate_ssml_sample(cand)
    print(f"\n🎉 All expressive SSML samples ready in: {OUTPUT_DIR}")

if __name__ == "__main__":
    asyncio.run(main())
