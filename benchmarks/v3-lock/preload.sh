#!/usr/bin/env bash
# Run from repository root with RF_LUNAR_PACK, playwright-core and an audio sink.
# Arguments are the previous Full HTML and a new scratch directory.
set -eu
base=$(realpath "${1:?supply Full HTML from d58c983}")
scratch=${2:?supply new result directory}
mkdir "$scratch"
python3 - "$base" "$scratch" <<'PY'
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_text()
a="audio.preload = 'auto'; audio.volume = state.settings.volume; audio.src = AUDIO_DEMO; audio.id = 'global-audio'; audio.style.display = 'none'; audio.crossOrigin='anonymous'; document.body.append(audio);"
assert s.count(a)==1
for lab,sub in [('order',a.replace(" audio.crossOrigin='anonymous';","").replace("audio.src =","audio.crossOrigin='anonymous'; audio.src =")),('defer',a.replace("'auto'","'none'"))]:
 q=Path(sys.argv[2])/lab/p.name
 q.parent.mkdir(exist_ok=True)
 q.write_text(s.replace(a,sub))
 assert q.stat().st_size==p.stat().st_size
PY
for turn in 1 2 3; do
  case $turn in
    1) list='base order defer' ;;
    2) list='order defer base' ;;
    3) list='defer base order' ;;
  esac
  for variant in $list; do
    root="$scratch/$variant"
    if [ "$variant" = base ]; then root=$(dirname "$base"); fi
    trial="trial-$turn-$variant"
    begin=$(date +%s)
    code=0
    RF_LUNAR_ARTIFACTS="$root" RF_LUNAR_QA="$scratch/$trial" \
      node scripts/browser-lunar-forge.cjs webkit Full > "$scratch/$trial.log" 2>&1 || code=$?
    echo "$trial $code $(($(date +%s)-begin))" | tee -a "$scratch/trials.txt"
  done
done
