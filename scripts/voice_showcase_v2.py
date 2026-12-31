#!/usr/bin/env python3
"""
Advanced Voice Showcase v2: Generates ultra-natural voice samples using in-cluster Kokoro AI & High-Fidelity Edge Voices.
"""

import os
import json
import urllib.request
import subprocess
import asyncio
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "voices_v2"))
SAMPLE_TEXT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. Esto es lo que realmente encontraron."
)

KOKORO_POD = "pod/kokoro-tts-7c99d64d8f-twmd5"
KOKORO_NS = "cblum-media-serving"

def generate_kokoro_audio(voice_name, output_path, speed=1.05):
    print(f"🎙️ [Kokoro AI] Generating voice: {voice_name}...")
    # Generate via in-cluster Kokoro TTS pod
    payload = json.dumps({
        "model": "kokoro",
        "input": SAMPLE_TEXT,
        "voice": voice_name,
        "speed": speed,
        "lang_code": "e"  # Spanish
    })

    curl_cmd = [
        "oc", "-n", KOKORO_NS, "exec", KOKORO_POD, "--",
        "curl", "-s", "-X", "POST", "http://localhost:8880/v1/audio/speech",
        "-H", "Content-Type: application/json",
        "-d", payload,
        "--output", f"/tmp/{voice_name}.mp3"
    ]
    subprocess.run(curl_cmd, check=True, stdout=subprocess.DEVNULL)

    # Copy out to Mac
    cp_cmd = ["oc", "-n", KOKORO_NS, "cp", f"{KOKORO_POD.replace('pod/', '')}:/tmp/{voice_name}.mp3", output_path]
    subprocess.run(cp_cmd, check=True)
    print(f"✅ Kokoro audio saved: {output_path}")

async def generate_edge_audio(voice_name, output_path, rate="+3%"):
    print(f"🎙️ [Edge Neural] Generating voice: {voice_name}...")
    comm = edge_tts.Communicate(SAMPLE_TEXT, voice_name, rate=rate)
    await comm.save(output_path)
    print(f"✅ Edge audio saved: {output_path}")

def render_preview_video(audio_path, video_path):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x0a0c1a:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-shortest", video_path
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"🎬 Generating Voice Showcase v2 in: {OUTPUT_DIR}\n")

    # 1. Kokoro AI - Alex (Spanish Male)
    p1 = os.path.join(OUTPUT_DIR, "1_kokoro_alex_es.mp3")
    v1 = os.path.join(OUTPUT_DIR, "1_kokoro_alex_es.mp4")
    generate_kokoro_audio("em_alex", p1)
    render_preview_video(p1, v1)

    # 2. Kokoro AI - Dora (Spanish Female)
    p2 = os.path.join(OUTPUT_DIR, "2_kokoro_dora_es.mp3")
    v2 = os.path.join(OUTPUT_DIR, "2_kokoro_dora_es.mp4")
    generate_kokoro_audio("ef_dora", p2)
    render_preview_video(p2, v2)

    # 3. Kokoro AI - Santa / Warm Storyteller (Spanish Male)
    p3 = os.path.join(OUTPUT_DIR, "3_kokoro_santa_es.mp3")
    v3 = os.path.join(OUTPUT_DIR, "3_kokoro_santa_es.mp4")
    generate_kokoro_audio("em_santa", p3)
    render_preview_video(p3, v3)

    # 4. Edge Neural - Gonzalo (Colombia / Storyteller)
    p4 = os.path.join(OUTPUT_DIR, "4_edge_gonzalo_co.mp3")
    v4 = os.path.join(OUTPUT_DIR, "4_edge_gonzalo_co.mp4")
    await generate_edge_audio("es-CO-GonzaloNeural", p4)
    render_preview_video(p4, v4)

    # 5. Edge Neural - Tomás (Argentina / High-Energy Reels)
    p5 = os.path.join(OUTPUT_DIR, "5_edge_tomas_ar.mp3")
    v5 = os.path.join(OUTPUT_DIR, "5_edge_tomas_ar.mp4")
    await generate_edge_audio("es-AR-TomasNeural", p5)
    render_preview_video(p5, v5)

    print("\n🎉 All 5 new high-naturality voice samples ready!")

if __name__ == "__main__":
    asyncio.run(main())
