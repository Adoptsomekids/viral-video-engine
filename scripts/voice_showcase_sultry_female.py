#!/usr/bin/env python3
"""
Feminine & Sultry Voice Showcase: Generates warm, intimate, attractive, and ultra-natural female voices.
"""

import os
import json
import subprocess
import asyncio
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "voices_female"))
SAMPLE_TEXT = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. Quédate, porque esto es lo que realmente encontraron."
)

KOKORO_POD = "pod/kokoro-tts-7c99d64d8f-twmd5"
KOKORO_NS = "cblum-media-serving"

def generate_kokoro_voice(voice_id, out_name, speed=0.98):
    print(f"🎙️ [Kokoro AI] Generating seductive female voice: {voice_id}...")
    payload = json.dumps({
        "model": "kokoro",
        "input": SAMPLE_TEXT,
        "voice": voice_id,
        "speed": speed,
        "lang_code": "e"  # Spanish phonemizer with seductive voice embedding
    })

    curl_cmd = [
        "oc", "-n", KOKORO_NS, "exec", KOKORO_POD, "--",
        "curl", "-s", "-X", "POST", "http://localhost:8880/v1/audio/speech",
        "-H", "Content-Type: application/json",
        "-d", payload,
        "--output", f"/tmp/{out_name}.mp3"
    ]
    subprocess.run(curl_cmd, check=True, stdout=subprocess.DEVNULL)

    audio_path = os.path.join(OUTPUT_DIR, f"{out_name}.mp3")
    cp_cmd = ["oc", "-n", KOKORO_NS, "cp", f"{KOKORO_POD.replace('pod/', '')}:/tmp/{out_name}.mp3", audio_path]
    subprocess.run(cp_cmd, check=True)
    return audio_path

async def generate_edge_voice(voice_name, out_name, pitch="-4Hz", rate="-3%"):
    print(f"🎙️ [Edge Neural] Generating intimate female voice: {voice_name}...")
    audio_path = os.path.join(OUTPUT_DIR, f"{out_name}.mp3")
    comm = edge_tts.Communicate(SAMPLE_TEXT, voice_name, pitch=pitch, rate=rate)
    await comm.save(audio_path)
    return audio_path

def render_preview_video(audio_path, video_path):
    cmd = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-f", "lavfi", "-i", "color=c=0x140a18:s=1080x1920:r=30",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-shortest", video_path
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"🎬 Generating Female Sultry Voice Showcase in: {OUTPUT_DIR}\n")

    # 1. Kokoro AI - Bella (Sensual, warm, attractive acoustic profile)
    a1 = generate_kokoro_voice("af_bella", "1_bella_sensual")
    v1 = os.path.join(OUTPUT_DIR, "1_bella_sensual.mp4")
    render_preview_video(a1, v1)

    # 2. Kokoro AI - Sarah (Soft, intimate, velvety ASMR-style)
    a2 = generate_kokoro_voice("af_sarah", "2_sarah_intima")
    v2 = os.path.join(OUTPUT_DIR, "2_sarah_intima.mp4")
    render_preview_video(a2, v2)

    # 3. Kokoro AI - Nicole (Deep, alluring, confident tone)
    a3 = generate_kokoro_voice("af_nicole", "3_nicole_seductora")
    v3 = os.path.join(OUTPUT_DIR, "3_nicole_seductora.mp4")
    render_preview_video(a3, v3)

    # 4. Kokoro AI - Heart (Delicate, sweet, gentle breath)
    a4 = generate_kokoro_voice("af_heart", "4_heart_dulce")
    v4 = os.path.join(OUTPUT_DIR, "4_heart_dulce.mp4")
    render_preview_video(a4, v4)

    # 5. Edge Neural - Paloma (Velvety, late-night podcast host)
    a5 = await generate_edge_voice("es-US-PalomaNeural", "5_paloma_terciopelo")
    v5 = os.path.join(OUTPUT_DIR, "5_paloma_terciopelo.mp4")
    render_preview_video(a5, v5)

    # 6. Edge Neural - Salomé (Charming, sweet Colombian melody)
    a6 = await generate_edge_voice("es-CO-SalomeNeural", "6_salome_encanto", pitch="-2Hz", rate="-2%")
    v6 = os.path.join(OUTPUT_DIR, "6_salome_encanto.mp4")
    render_preview_video(a6, v6)

    print("\n🎉 All 6 sultry female voice samples ready!")

if __name__ == "__main__":
    asyncio.run(main())
