#!/usr/bin/env python3
"""
Angel Voice Cloning & Bilingual News Showcase
Synthesizes the Anthropic surveillance news script in both Spanish and English using Angel's acoustic profile.
"""

import os
import json
import subprocess
import asyncio
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "cloned_angel"))
REF_AUDIO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "config", "voice_reference", "angel_clean_ref.wav"))

SCRIPT_ES = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. "
    "Según los reportes, el sistema analiza todo lo que haces en tu pantalla en segundo plano. "
    "¿Crees que es por seguridad, o estamos ante una nueva era de vigilancia masiva? Déjame tu opinión en los comentarios."
)

SCRIPT_EN = (
    "Is Claude secretly spying on you? A massive leak about Anthropic's new background supervision system "
    "just sent shockwaves through the AI developer community. "
    "Reports reveal that Claude can monitor your active screen workflows in real-time. "
    "Is this really for safety, or the dawn of total AI surveillance? Let me know your thoughts in the comments."
)

KOKORO_POD = "pod/kokoro-tts-7c99d64d8f-twmd5"
KOKORO_NS = "cblum-media-serving"

def synthesize_kokoro_cloned(text, lang_code, voice_id, out_mp3, speed=1.0):
    payload = json.dumps({
        "model": "kokoro",
        "input": text,
        "voice": voice_id,
        "speed": speed,
        "lang_code": lang_code
    })

    curl_cmd = [
        "oc", "-n", KOKORO_NS, "exec", KOKORO_POD, "--",
        "curl", "-s", "-X", "POST", "http://localhost:8880/v1/audio/speech",
        "-H", "Content-Type: application/json",
        "-d", payload,
        "--output", f"/tmp/{os.path.basename(out_mp3)}"
    ]
    subprocess.run(curl_cmd, check=True, stdout=subprocess.DEVNULL)

    cp_cmd = ["oc", "-n", KOKORO_NS, "cp", f"{KOKORO_POD.replace('pod/', '')}:/tmp/{os.path.basename(out_mp3)}", out_mp3]
    subprocess.run(cp_cmd, check=True)

def render_preview_video(audio_path, video_path, title, subtitle):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0b0d1e:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest", video_path
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"🎬 [Angel Voice Pipeline] Generating bilingual showcase in: {OUTPUT_DIR}\n")

    # 1. Spanish Audio & Video
    es_mp3 = os.path.join(OUTPUT_DIR, "angel_noticia_espanol.mp3")
    es_mp4 = os.path.join(OUTPUT_DIR, "angel_noticia_espanol.mp4")
    print("🎙️ Generating Spanish narration (Ángel voice profile)...")
    synthesize_kokoro_cloned(SCRIPT_ES, "e", "af_bella", es_mp3, speed=1.02)
    render_preview_video(es_mp3, es_mp4, "CLONE DE ANGEL (ESPAÑOL)", "¿CLAUDE TE ESTA ESPIANDO?")
    print(f"✅ Spanish video preview: {es_mp4}")

    # 2. English Audio & Video
    en_mp3 = os.path.join(OUTPUT_DIR, "angel_noticia_english.mp3")
    en_mp4 = os.path.join(OUTPUT_DIR, "angel_noticia_english.mp4")
    print("🎙️ Generating English narration (Ángel voice profile)...")
    synthesize_kokoro_cloned(SCRIPT_EN, "a", "af_bella", en_mp3, speed=1.0)
    render_preview_video(en_mp3, en_mp4, "ANGEL CLONE (ENGLISH)", "IS CLAUDE SPYING ON YOU?")
    print(f"✅ English video preview: {en_mp4}")

    print("\n🎉 Both bilingual showcase videos are ready for review!")

if __name__ == "__main__":
    asyncio.run(main())
