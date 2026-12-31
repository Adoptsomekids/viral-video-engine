#!/usr/bin/env python3
"""
Zero-Cost Neural Text-to-Speech & Subtitle Generator
Uses Microsoft Edge Neural Voices to generate high-fidelity speech and subtitle files.
"""

import asyncio
import os
import sys
import argparse
import edge_tts

# Default recommended voices
VOICES = {
    "es-mx-female": "es-MX-DaliaNeural",
    "es-mx-male": "es-MX-JorgeNeural",
    "es-es-male": "es-ES-AlvaroNeural",
    "es-es-female": "es-ES-ElviraNeural",
    "en-us-female": "en-US-AvaNeural",
    "en-us-male": "en-US-AndrewNeural",
    "en-us-news": "en-US-ChristopherNeural",
}

async def generate_audio_and_subtitles(
    text: str,
    output_audio_path: str,
    output_vtt_path: str = None,
    voice_key: str = "es-mx-male",
    rate: str = "+0%",
    pitch: str = "+0Hz",
):
    voice = VOICES.get(voice_key.lower(), voice_key)
    print(f"🎙️ Generating TTS with voice: {voice}")

    communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)

    submaker = edge_tts.SubMaker()
    with open(output_audio_path, "wb") as file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                submaker.feed(chunk)

    if output_vtt_path:
        with open(output_vtt_path, "w", encoding="utf-8") as f:
            f.write(submaker.get_srt())
        print(f"📝 Subtitles saved to: {output_vtt_path}")

    print(f"✅ Audio generated successfully: {output_audio_path}")
    return output_audio_path, output_vtt_path

def main():
    parser = argparse.ArgumentParser(description="Zero-cost Neural TTS & Subtitle Generator")
    parser.add_argument("--text", required=True, help="Text to convert to speech")
    parser.add_argument("--out", default="output/speech.mp3", help="Output audio file path")
    parser.add_argument("--subs", default="output/speech.vtt", help="Output subtitle file path")
    parser.add_argument("--voice", default="es-mx-male", help="Voice preset or Edge TTS voice name")
    parser.add_argument("--rate", default="+0%", help="Speed adjustment, e.g. +10%%, -5%%")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    asyncio.run(
        generate_audio_and_subtitles(
            text=args.text,
            output_audio_path=args.out,
            output_vtt_path=args.subs,
            voice_key=args.voice,
            rate=args.rate,
        )
    )

if __name__ == "__main__":
    main()
