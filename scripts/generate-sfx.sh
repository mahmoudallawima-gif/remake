#!/usr/bin/env bash
# Synthesises the small, license-free sound-effect kit used by the remake
# compositions. Re-run any time: `bash scripts/generate-sfx.sh`.
set -euo pipefail
OUT="$(dirname "$0")/../public/sfx"
mkdir -p "$OUT"
FF="ffmpeg -hide_banner -loglevel error -y"

# Whoosh: band-passed pink noise with a swelling envelope.
$FF -f lavfi -i "anoisesrc=color=pink:duration=0.6:amplitude=0.9" \
  -af "bandpass=f=1200:width_type=h:w=1800,afade=t=in:st=0:d=0.28:curve=exp,afade=t=out:st=0.3:d=0.3:curve=exp,volume=1.6" \
  -ar 44100 -ac 2 "$OUT/whoosh.wav"

# Pop: short pitched blip with fast decay.
$FF -f lavfi -i "sine=frequency=880:duration=0.14" \
  -af "asetrate=44100*1.0,afade=t=out:st=0.02:d=0.12:curve=exp,volume=0.9" \
  -ar 44100 -ac 2 "$OUT/pop.wav"

# Ding: two harmonics with a bell-like tail.
$FF -f lavfi -i "sine=frequency=1318:duration=1.2" -f lavfi -i "sine=frequency=2636:duration=1.2" \
  -filter_complex "[0][1]amix=inputs=2:weights=1 0.35,afade=t=out:st=0.02:d=1.15:curve=exp,volume=1.2" \
  -ar 44100 -ac 2 "$OUT/ding.wav"

# Click: tiny transient.
$FF -f lavfi -i "anoisesrc=color=white:duration=0.04:amplitude=0.8" \
  -af "highpass=f=2000,afade=t=out:st=0:d=0.04" -ar 44100 -ac 2 "$OUT/click.wav"

# Rise: noise riser + upward sine sweep for the hook.
$FF -f lavfi -i "anoisesrc=color=pink:duration=1.4:amplitude=0.5" \
  -f lavfi -i "aevalsrc='0.25*sin(2*PI*(200*t+300*t*t))':d=1.4" \
  -filter_complex "[0]highpass=f=800[a];[a][1]amix=inputs=2,afade=t=in:st=0:d=1.2:curve=exp,afade=t=out:st=1.25:d=0.15,volume=1.4" \
  -ar 44100 -ac 2 "$OUT/rise.wav"

ls -la "$OUT"
