#!/usr/bin/env bash
set -euo pipefail
cd test-results
font=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
: > frames.txt
for caption in step*.txt; do
  name=${caption%.txt}
  ffmpeg -loglevel error -y -i "$name.png" -vf "pad=1360:1100:0:0:color=0x201c41,drawtext=fontfile=$font:textfile=$caption:fontcolor=white:fontsize=25:x=(w-text_w)/2:y=1036" -frames:v 1 "$name-guide.png"
  echo "file '$name-guide.png'" >> frames.txt
  echo "duration 3.8" >> frames.txt
done
echo "file '$name-guide.png'" >> frames.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i frames.txt -vf fps=10 -pix_fmt yuv420p -c:v libx264 -preset fast -crf 21 -movflags +faststart -an walkthrough.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 walkthrough.mp4
