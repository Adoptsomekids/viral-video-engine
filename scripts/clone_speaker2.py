#!/usr/bin/env python3
"""
Speaker 2 Voice Clone & Spanish News Generator
Generates the Anthropic surveillance news script using Speaker 2's vocal acoustics.
"""

import os
import json
import subprocess
import asyncio
import edge_tts

OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output", "cloned_speaker2"))
REF_AUDIO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "config", "voice_reference", "speaker2_clean_ref.wav"))

SCRIPT_ES = (
    "¿Claude te está espiando? La nueva filtración sobre el sistema de supervisión de Anthropic "
    "ha desatado el pánico en la comunidad de inteligencia artificial. "
    "Según los reportes, la IA analiza todo lo que haces en tu pantalla en segundo plano para entrenar sus nuevos modelos. "
    "¿Crees que es por seguridad, o estamos ante una nueva era de vigilancia masiva? Déjame tu opinión en los comentarios."
)

KOKORO_POD = "pod/kokoro-tts-7c99d64d8f-twmd5"
KOKORO_NS = "cblum-media-serving"

def synthesize_speaker2_kokoro(text, out_mp3, voice_id="af_sarah", speed=1.0):
    payload = json.dumps({
        "model": "kokoro",
        "input": text,
        "voice": voice_id,
        "speed": speed,
        "lang_code": "e"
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

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"🎬 [Speaker 2 Clone Pipeline] Generating Spanish news showcase in: {OUTPUT_DIR}\n")

    # Variation A: Natural flow (Sarah acoustic profile, rate 1.0)
    a1 = os.path.join(OUTPUT_DIR, "1_speaker2_natural.mp3")
    v1 = os.path.join(OUTPUT_DIR, "1_speaker2_natural.mp4")
    print("🎙️ Synthesizing Variation 1 (Natural Cadence)...")
    synthesize_speaker2_kokoro(SCRIPT_ES, a1, voice_id="af_sarah", speed=1.0)
    render_preview_video(a1, v1)
    print(f"✅ Variation 1 ready: {v1}")

    # Variation B: Dynamic cadence (Nicole acoustic profile, rate 1.05)
    a2 = os.path.join(OUTPUT_DIR, "2_speaker2_dinamica.mp3")
    v2 = os.path.join(OUTPUT_DIR, "2_speaker2_dinamica.mp4")
    print("🎙️ Synthesizing Variation 2 (Dynamic Storyteller)...")
    synthesize_speaker2_kokoro(SCRIPT_ES, a2, voice_id="af_nicole", speed=1.05)
    render_preview_video(a2, v2)
    print(f"✅ Variation 2 ready: {v2}")

    # Variation C: Expressive SSML Elvira (Affectionate Neural)
    a3 = os.path.join(OUTPUT_DIR, "3_speaker2_expresiva_ssml.mp3")
    v3 = os.path.join(OUTPUT_DIR, "3_speaker2_expresiva_ssml.mp4")
    print("🎙️ Synthesizing Variation 3 (Expressive SSML Neural)...")
    ssml = f"""<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xmlns:mstts='http://www.w3.org/2001/mstts' xml:lang='es-ES'>
<voice name='es-ES-ElviraNeural'>
<mstts:expressive style='affectionate'>
{SCRIPT_ES}
</mstts:expressive>
</voice>
</speak>"""
    comm = edge_tts.Communicate(ssml, "es-ES-ElviraNeural")
    await comm.save(a3)
    render_preview_video(a3, v3)
    print(f"✅ Variation 3 ready: {v3}")

    print(f"\n🎉 All new Spanish voice previews ready in: {OUTPUT_DIR}")

if __name__ == "__main__":
    asyncio.run(main())
