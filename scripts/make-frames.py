from __future__ import annotations

import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Iterable

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from imageio_ffmpeg import get_ffmpeg_exe
from rembg import new_session, remove


ROOT = Path(__file__).resolve().parents[1]
CLIPS = {
    "hero": "Hero.mp4",
    "turn": "Turn.mp4",
    "open": "Open.mp4",
    "ingredients": "Ingerdients.mp4",
}
COUNTS = {"desktop": 48, "mobile": 32}
WIDTHS = {"desktop": 900, "mobile": 480}
BACKGROUNDS = ((74, 92, 74), (247, 243, 236))


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Extract stable transparent WebP sequences from the Jasmedic source clips."
    )
    parser.add_argument(
        "--source-dir",
        type=Path,
        default=ROOT / "media-src",
        help="Directory containing the four source MP4 files.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=ROOT / "public" / "frames-next",
        help="Output directory. Defaults to a staging directory so existing frames stay intact.",
    )
    parser.add_argument(
        "--preview",
        action="store_true",
        help="Create a three-frame-per-clip contact sheet on sage and cream backgrounds.",
    )
    parser.add_argument(
        "--preview-image",
        type=Path,
        default=Path(tempfile.gettempdir()) / "jasmedic-frame-preview.png",
        help="Contact-sheet path used with --preview.",
    )
    return parser.parse_args()


def video_duration(ffmpeg: str, source: Path) -> float:
    result = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(source)],
        check=False,
        capture_output=True,
        text=True,
    )
    match = re.search(r"Duration: (\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)", result.stderr)
    if not match:
        raise RuntimeError(f"Could not read video duration: {source}")
    hours, minutes, seconds = match.groups()
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def extract_frames(
    ffmpeg: str,
    source: Path,
    output_dir: Path,
    count: int,
    width: int,
    duration: float,
) -> list[Image.Image]:
    output_dir.mkdir(parents=True, exist_ok=True)
    sample_rate = count / duration
    pattern = output_dir / "source_%04d.png"
    subprocess.run(
        [
            ffmpeg,
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(source),
            "-vf",
            f"fps={sample_rate:.8f},scale={width}:-2:flags=lanczos",
            "-frames:v",
            str(count),
            str(pattern),
        ],
        check=True,
        capture_output=True,
    )
    paths = sorted(output_dir.glob("source_*.png"))
    if len(paths) != count:
        raise RuntimeError(
            f"{source.name}: expected {count} sampled frames, found {len(paths)}."
        )
    return [Image.open(path).convert("RGB") for path in paths]


def edge_color(frame: Image.Image) -> np.ndarray:
    pixels = np.asarray(frame)
    edge = max(4, min(pixels.shape[0], pixels.shape[1]) // 24)
    corners = np.concatenate(
        (
            pixels[:edge, :edge].reshape(-1, 3),
            pixels[:edge, -edge:].reshape(-1, 3),
            pixels[-edge:, :edge].reshape(-1, 3),
            pixels[-edge:, -edge:].reshape(-1, 3),
        ),
        axis=0,
    )
    return np.median(corners, axis=0)


def make_alpha(frame: Image.Image, background: np.ndarray, session: object) -> Image.Image:
    rgb = np.asarray(frame, dtype=np.float32)
    rembg_mask = remove(frame, session=session, only_mask=True)
    model_alpha = np.asarray(rembg_mask.convert("L"), dtype=np.float32) / 255.0

    color_distance = np.sqrt(np.mean(np.square(rgb - background), axis=2))
    amount = np.clip((color_distance - 12.0) / (48.0 - 12.0), 0.0, 1.0)
    color_alpha = amount * amount * (3.0 - 2.0 * amount)
    alpha = np.maximum(model_alpha, color_alpha)

    softened = Image.fromarray(np.uint8(np.clip(alpha * 255.0, 0, 255)))
    softened = softened.filter(ImageFilter.GaussianBlur(radius=0.55))
    alpha = np.asarray(softened, dtype=np.float32) / 255.0

    safe_alpha = np.maximum(alpha[:, :, None], 0.08)
    foreground = (rgb - background[None, None, :] * (1.0 - alpha[:, :, None])) / safe_alpha
    foreground = np.clip(foreground, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack((foreground, np.uint8(alpha * 255.0))), "RGBA")


def transparent_frames(
    frames: list[Image.Image], session: object
) -> list[Image.Image]:
    backgrounds = np.stack([edge_color(frame) for frame in frames])
    stable_background = np.median(backgrounds, axis=0)
    return [make_alpha(frame, stable_background, session) for frame in frames]


def render_preview(
    clips: dict[str, list[Image.Image]], destination: Path
) -> None:
    tile_width, tile_height = 320, 220
    sheet = Image.new("RGB", (tile_width * 6, tile_height * len(clips)), (247, 243, 236))
    draw = ImageDraw.Draw(sheet)

    for row, (clip, frames) in enumerate(clips.items()):
        sample_indices = np.linspace(0, len(frames) - 1, 3, dtype=int)
        for column, index in enumerate(sample_indices):
            image = frames[index]
            image.thumbnail((tile_width - 12, tile_height - 34), Image.Resampling.LANCZOS)
            for background_index, background in enumerate(BACKGROUNDS):
                x = (column * 2 + background_index) * tile_width
                y = row * tile_height
                tile = Image.new("RGBA", (tile_width, tile_height), (*background, 255))
                centered = Image.new("RGBA", (tile_width, tile_height), (0, 0, 0, 0))
                centered.alpha_composite(
                    image,
                    ((tile_width - image.width) // 2, 26 + (tile_height - 34 - image.height) // 2),
                )
                tile.alpha_composite(centered)
                sheet.paste(tile.convert("RGB"), (x, y))
                label = f"{clip} frame {index + 1:02d} / {'sage' if background_index == 0 else 'cream'}"
                draw.text((x + 8, y + 7), label, fill=(30, 30, 30))

    destination.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(destination)


def mobile_indices(count: int) -> list[int]:
    return np.linspace(0, count - 1, COUNTS["mobile"], dtype=int).tolist()


def write_sequence(
    frames: list[Image.Image],
    output_dir: Path,
    clip: str,
    variant: str,
    indices: Iterable[int],
) -> None:
    target_dir = output_dir / clip / variant
    target_dir.mkdir(parents=True, exist_ok=True)
    width = WIDTHS[variant]
    for frame_number, source_index in enumerate(indices, start=1):
        image = frames[source_index]
        if image.width > width:
            height = round(image.height * width / image.width)
            image = image.resize((width, height), Image.Resampling.LANCZOS)
        image.save(
            target_dir / f"frame_{frame_number:04d}.webp",
            "WEBP",
            quality=72 if variant == "desktop" else 68,
            method=6,
        )


def report_sizes(output_dir: Path) -> None:
    for variant, limit_megabytes in (("desktop", 10), ("mobile", 5)):
        files = list(output_dir.glob(f"*/{variant}/*.webp"))
        total_bytes = sum(path.stat().st_size for path in files)
        total_megabytes = total_bytes / (1024 * 1024)
        print(f"{variant}: {len(files)} WebP frames, {total_megabytes:.2f} MB")
        if total_bytes >= limit_megabytes * 1024 * 1024:
            raise RuntimeError(
                f"{variant} frame budget exceeded: {total_megabytes:.2f} MB "
                f"(limit: under {limit_megabytes} MB)."
            )


def main() -> None:
    args = parse_args()
    ffmpeg = get_ffmpeg_exe()
    session = new_session("u2net")
    output_frames: dict[str, list[Image.Image]] = {}

    with tempfile.TemporaryDirectory(prefix="jasmedic-frames-") as temporary:
        temporary_dir = Path(temporary)
        durations: dict[str, float] = {}
        for clip, filename in CLIPS.items():
            source = args.source_dir / filename
            if not source.is_file():
                raise FileNotFoundError(f"Required source clip not found: {source}")
            count = 3 if args.preview else COUNTS["desktop"]
            duration = video_duration(ffmpeg, source)
            durations[clip] = duration
            frames = extract_frames(
                ffmpeg,
                source,
                temporary_dir / clip,
                count,
                WIDTHS["desktop"],
                duration,
            )
            output_frames[clip] = transparent_frames(frames, session)
            print(f"Processed {clip}: {len(output_frames[clip])} masked frames")

    if args.preview:
        render_preview(output_frames, args.preview_image)
        print(f"Preview saved to {args.preview_image}")
        return

    args.output_dir.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, dict[str, dict[str, int]]] = {}
    desktop_indices = list(range(COUNTS["desktop"]))
    mobile_frame_indices = mobile_indices(COUNTS["desktop"])
    for clip, frames in output_frames.items():
        write_sequence(frames, args.output_dir, clip, "desktop", desktop_indices)
        write_sequence(frames, args.output_dir, clip, "mobile", mobile_frame_indices)
        manifest[clip] = {
            "desktop": {
                "count": COUNTS["desktop"],
                "fps": round(COUNTS["desktop"] / durations[clip], 3),
            },
            "mobile": {
                "count": COUNTS["mobile"],
                "fps": round(COUNTS["mobile"] / durations[clip], 3),
            },
        }

    (args.output_dir / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    report_sizes(args.output_dir)
    print(f"Frame sequences and manifest saved to {args.output_dir}")


if __name__ == "__main__":
    main()
