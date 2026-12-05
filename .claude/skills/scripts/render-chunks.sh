#!/usr/bin/env bash
# Resumable chunked render: video in N-frame muted chunks (skipped when already done), audio rendered once,
# then concat (-c:v copy) + mux. Safe to kill and re-run: it picks up at the first missing chunk.
# Usage: scripts/render-chunks.sh <outdir> <CompId> [CompId ...]     (run from .claude/skills)
set -u
OUT="$1"; shift
CHUNK="${CHUNK:-300}"
mkdir -p "$OUT"
for COMP in "$@"; do
  FINAL="$OUT/$COMP.mp4"
  [ -s "$FINAL" ] && { echo "[$(date +%T)] $COMP done already"; continue; }
  N=$(npx remotion compositions src/index.ts 2>/dev/null | awk -v c="$COMP" '$1==c{print $4}')
  [ -z "$N" ] && { echo "unknown comp $COMP"; continue; }
  D="$OUT/.chunks/$COMP"; mkdir -p "$D"
  echo "[$(date +%T)] $COMP: $N frames"
  : > "$D/list.txt"
  for ((s=0; s<N; s+=CHUNK)); do
    e=$((s+CHUNK-1)); ((e>=N)) && e=$((N-1))
    f="$D/$(printf %06d $s).mp4"
    echo "file '$(realpath "$f" 2>/dev/null || echo "$PWD/$f")'" >> "$D/list.txt"
    [ -s "$f" ] && continue
    for try in 1 2 3; do
      npx remotion render src/index.ts "$COMP" "$f.tmp.mp4" --frames=$s-$e --codec=h264 --crf=18 --muted \
        --timeout=180000 --log=error >> "$D/log.txt" 2>&1 && mv "$f.tmp.mp4" "$f" && break
      echo "[$(date +%T)] $COMP $s-$e failed (try $try)"; rm -f "$f.tmp.mp4"
    done
    echo "[$(date +%T)] $COMP $s-$e / $N"
  done
  [ -s "$D/audio.wav" ] || npx remotion render src/index.ts "$COMP" "$D/audio.wav" --codec=wav --log=error >> "$D/log.txt" 2>&1
  ffmpeg -loglevel error -y -f concat -safe 0 -i "$D/list.txt" -i "$D/audio.wav" -map 0:v -map 1:a \
    -c:v copy -af "alimiter=limit=0.7:level=false" -c:a aac -b:a 192k -shortest -movflags +faststart "$FINAL.tmp.mp4" && mv "$FINAL.tmp.mp4" "$FINAL"
  echo "[$(date +%T)] $COMP -> $FINAL"
done
echo "[$(date +%T)] ALL DONE"
