# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["faster-whisper==1.2.1"]
# ///
"""Pasa a texto un WAV y anota cuando empieza y cuanto dura cada palabra. Lo llama palabras.mjs."""
import argparse
import json
import sys

a = argparse.ArgumentParser()
a.add_argument("--wav", required=True)
a.add_argument("--salida", required=True)
a.add_argument("--modelos", required=True)
a.add_argument("--modelo", default="small")
a.add_argument("--nombres", default="", help="palabras propias del negocio, para que las escriba bien")
a.add_argument("--hilos", type=int, default=4)
a.add_argument("--bajar", action="store_true", help="permite bajar el modelo si falta")
a = a.parse_args()

try:
    from faster_whisper import WhisperModel
except ImportError:
    print("FALTA_PROGRAMA", file=sys.stderr)
    sys.exit(4)
try:
    modelo = WhisperModel(a.modelo, device="cpu", compute_type="int8", cpu_threads=a.hilos, download_root=a.modelos, local_files_only=not a.bajar)
except Exception as e:
    print(f"FALTA_MODELO {type(e).__name__}: {e}", file=sys.stderr)
    sys.exit(3)

# el texto de arranque le muestra como queremos que escriba: con muletillas, voseo y los nombres propios del negocio
arranque = "Eh... hola, este... mirá, vení, probalo." + (f" {a.nombres}." if a.nombres else "")
tramos, info = modelo.transcribe(a.wav, language="es", beam_size=5, word_timestamps=True, vad_filter=True, vad_parameters={"min_silence_duration_ms": 400}, condition_on_previous_text=False, initial_prompt=arranque)
palabras = []
for s in tramos:  # recien aca trabaja: es un generador
    for p in s.words or []:
        texto = p.word.strip()
        if texto:
            palabras.append({"t": round(float(p.start), 3), "d": round(max(0.04, float(p.end - p.start)), 3), "texto": texto, "seguro": round(float(p.probability), 2)})
    print(f"AVANCE {s.end:.1f} {info.duration:.1f}", flush=True)
with open(a.salida, "w", encoding="utf-8") as f:
    json.dump(palabras, f, ensure_ascii=False)
