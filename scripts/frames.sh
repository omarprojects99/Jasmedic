#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "FFmpeg is required. Install it and make sure ffmpeg is on PATH." >&2
  exit 1
fi

sources=(
  "hero|Hero.mp4"
  "turn|Turn.mp4"
  "open|Open.mp4"
  "ingredients|Ingerdients.mp4"
)

find "$project_root/public/frames/open" -maxdepth 1 -type f -name 'frame_*.webp' -delete

for source_entry in "${sources[@]}"; do
  IFS='|' read -r clip source_name <<< "$source_entry"
  input="$project_root/media-src/$source_name"
  if [[ ! -f "$input" ]]; then
    echo "Source video not found: $input" >&2
    exit 1
  fi

  for variant in desktop mobile; do
    if [[ "$variant" == "desktop" ]]; then
      fps=12
      width=960
    else
      fps=8
      width=480
    fi

    output_dir="$project_root/public/frames/$clip/$variant"
    mkdir -p "$output_dir"
    find "$output_dir" -maxdepth 1 -type f -name 'frame_*.webp' -delete
    ffmpeg -hide_banner -loglevel error -y -i "$input" \
      -vf "fps=$fps,scale=w='min($width,iw)':h=-2,colorkey=0xFFFFFF:0.17:0.08,format=yuva420p" \
      -an -c:v libwebp -quality 75 -compression_level 6 \
      "$output_dir/frame_%04d.webp"
  done
done

manifest="$project_root/public/frames/manifest.json"
printf '{' > "$manifest"
first_clip=true
for source_entry in "${sources[@]}"; do
  IFS='|' read -r clip _ <<< "$source_entry"
  desktop_count="$(find "$project_root/public/frames/$clip/desktop" -type f -name 'frame_*.webp' | wc -l | tr -d ' ')"
  mobile_count="$(find "$project_root/public/frames/$clip/mobile" -type f -name 'frame_*.webp' | wc -l | tr -d ' ')"
  if [[ "$first_clip" != true ]]; then
    printf ',' >> "$manifest"
  fi
  printf '"%s":{"desktop":{"count":%s,"fps":12},"mobile":{"count":%s,"fps":8}}' \
    "$clip" "$desktop_count" "$mobile_count" >> "$manifest"
  first_clip=false
done
printf '}\n' >> "$manifest"
