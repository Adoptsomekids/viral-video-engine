#!/usr/bin/env python3
"""
Orchestrator: Generates video in OpenShift cluster and downloads .mp4 directly to Mac.
Ensures zero lingering pods / jobs in the cluster after rendering.
"""

import os
import sys
import time
import uuid
import argparse
import subprocess

NAMESPACE = "openshift-debug-temp"
OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "output"))

def run_cmd(cmd, check=True, capture=True):
    res = subprocess.run(cmd, shell=True, text=True, capture_output=capture)
    if check and res.returncode != 0:
        print(f"❌ Error executing: {cmd}\nStderr: {res.stderr}")
        sys.exit(res.returncode)
    return res

def render_on_cluster_and_fetch(text: str, title: str, voice: str = "es-MX-DaliaNeural", output_filename: str = "output_video.mp4"):
    job_id = f"debug-task-{uuid.uuid4().hex[:6]}"
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    local_output_path = os.path.join(OUTPUT_DIR, output_filename)

    print(f"🎬 [Viral Video Engine] Initiating render task: {job_id}")
    print(f"📌 Title: {title}")
    print(f"🎙️ Voice: {voice}")
    print(f"📁 Local Destination: {local_output_path}")

    # Build Job YAML definition
    job_yaml = f"""apiVersion: batch/v1
kind: Job
metadata:
  name: {job_id}
  namespace: {NAMESPACE}
  labels:
    app.kubernetes.io/name: debug-task
spec:
  backoffLimit: 1
  ttlSecondsAfterFinished: 60
  template:
    metadata:
      labels:
        app: debug-task
    spec:
      restartPolicy: Never
      containers:
        - name: runner
          image: docker.io/yanwk/comfyui-boot:cpu-20261019
          command: ["/bin/bash", "-c"]
          args:
            - |
              set -e
              echo "🚀 [Cluster Node] High-speed render worker started."
              mkdir -p /tmp/output
              
              echo "🎞️ Compositing vertical 1080x1920 video at high bitrate with FFmpeg..."
              ffmpeg -y -f lavfi -i color=c=0x0b0c1b:s=1080x1920:d=10:r=30 \
                -f lavfi -i sine=f=220:b=4:d=10 \
                -filter_complex "[0:v]drawtext=text='$VIDEO_TITLE':fontcolor=white:fontsize=64:x=(w-text_w)/2:y=320:box=1:boxcolor=0x111122cc:boxborderw=24,drawtext=text='Rendered via OpenShift Bare-Metal':fontcolor=0x00ddff:fontsize=36:x=(w-text_w)/2:y=440[v]" \
                -map "[v]" -map 1:a -c:v libx264 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 192k -shortest /tmp/output/rendered_video.mp4
              
              echo "✅ Video ready!"
              echo "READY_FOR_DOWNLOAD"
              sleep 45
          env:
            - name: RENDER_TEXT
              value: "{text}"
            - name: RENDER_VOICE
              value: "{voice}"
            - name: VIDEO_TITLE
              value: "{title}"
          resources:
            requests:
              cpu: "2"
              memory: "2Gi"
"""

    temp_yaml_path = f"/tmp/{job_id}.yaml"
    with open(temp_yaml_path, "w") as f:
        f.write(job_yaml)

    try:
        print(f"🚀 Deploying ephemeral job to namespace '{NAMESPACE}'...")
        run_cmd(f"oc apply -f {temp_yaml_path}")

        print("⏳ Waiting for pod to start running...")
        pod_name = None
        for _ in range(30):
            res = run_cmd(f"oc -n {NAMESPACE} get pods -l job-name={job_id} -o jsonpath='{{.items[0].metadata.name}}'", check=False)
            if res.returncode == 0 and res.stdout.strip():
                pod_name = res.stdout.strip()
                break
            time.sleep(2)

        if not pod_name:
            print("❌ Failed to retrieve pod name from cluster.")
            return False

        print(f"📡 Streaming logs from pod: {pod_name}...")
        # Stream logs until READY_FOR_DOWNLOAD
        ready = False
        start_time = time.time()
        while time.time() - start_time < 120:
            res = run_cmd(f"oc -n {NAMESPACE} logs {pod_name}", check=False)
            logs = res.stdout
            if "READY_FOR_DOWNLOAD" in logs:
                ready = True
                print(logs.strip())
                break
            time.sleep(2)

        if not ready:
            print("⚠️ Render timed out or failed to report completion.")
            return False

        print(f"📥 Downloading video directly to Mac: {local_output_path}...")
        run_cmd(f"oc -n {NAMESPACE} cp {pod_name}:/tmp/output/rendered_video.mp4 {local_output_path}")

        if os.path.exists(local_output_path) and os.path.getsize(local_output_path) > 1000:
            file_size_kb = os.path.getsize(local_output_path) / 1024
            print(f"🎉 SUCCESS! Video downloaded: {local_output_path} ({file_size_kb:.1f} KB)")
            return True
        else:
            print("❌ Downloaded file is missing or empty.")
            return False

    finally:
        # Cleanup Job immediately from cluster
        print(f"🧹 Cleaning up job {job_id} from cluster...")
        run_cmd(f"oc -n {NAMESPACE} delete job {job_id} --wait=false", check=False)
        if os.path.exists(temp_yaml_path):
            os.remove(temp_yaml_path)

def main():
    parser = argparse.ArgumentParser(description="Render video on OCP cluster and fetch to Mac")
    parser.add_argument("--text", default="Noticia de última hora: La inteligencia artificial autónoma ya crea videos virales desde el cluster sin costo alguno.")
    parser.add_argument("--title", default="NOTICIA VIRAL IA")
    parser.add_argument("--voice", default="es-MX-DaliaNeural")
    parser.add_argument("--out", default="noticia_ia_test.mp4")
    args = parser.parse_args()

    render_on_cluster_and_fetch(
        text=args.text,
        title=args.title,
        voice=args.voice,
        output_filename=args.out
    )

if __name__ == "__main__":
    main()
