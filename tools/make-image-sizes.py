#!/usr/bin/env python3
"""Make the smaller copies of photos that the pages' srcset attributes name.

A srcset lets each device download the size it shows: a phone no longer gets
the 1600px photo a big screen needs. Every smaller copy lives in
assets/img/sizes/ and is named after its original plus its width:

    assets/img/sizes/comm-group-800.jpg   from   assets/img/comm-group.jpg

The pages are the only list. This reads every srcset in them and makes any
copy that is missing, so to give a photo smaller copies, add a srcset (and a
sizes) to its <img> and run this. --force remakes them all; --check makes
nothing and exits 1 if any copy is missing.

JPEGs go through ffmpeg exactly as CLAUDE.md says for photos (-map_metadata -1
-q:v 5), which drops EXIF but keeps the colour profile: several photos are
Adobe RGB and would wash out without it. WebP copies are made with cwebp from
the WebP original, which is already sRGB.

    python3 tools/make-image-sizes.py
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ["index.html", "timeline/index.html", "workshops/index.html", "fractional-coo/index.html"]
COPY = re.compile(r"(?:^|/)(assets/img/sizes/(?P<stem>[\w.-]+)-(?P<w>\d+)\.(?P<ext>jpg|webp))$")


def wanted():
    out = {}
    for page in PAGES:
        html = (ROOT / page).read_text()
        for srcset in re.findall(r'srcset="([^"]*)"', html):
            for cand in srcset.split(","):
                url = cand.strip().split()[0]
                m = COPY.search(url)
                if m:
                    out[m.group(1)] = (f"assets/img/{m['stem']}.{m['ext']}", int(m["w"]))
    return out


def make(copy, original, width):
    src, dst = ROOT / original, ROOT / copy
    if not src.exists():
        sys.exit(f"{copy}: its original {original} is missing")
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.suffix == ".webp":
        cmd = ["cwebp", "-quiet", "-q", "80", "-m", "6", "-resize", str(width), "0", str(src), "-o", str(dst)]
    else:
        cmd = ["ffmpeg", "-loglevel", "error", "-y", "-i", str(src),
               "-vf", f"scale={width}:-2:flags=lanczos", "-map_metadata", "-1", "-q:v", "5", str(dst)]
    subprocess.run(cmd, check=True)


def main():
    check, force = "--check" in sys.argv, "--force" in sys.argv
    todo = wanted()
    missing = [c for c in todo if force or not (ROOT / c).exists()]
    if check:
        if missing:
            sys.exit("missing (run tools/make-image-sizes.py): " + ", ".join(missing))
        print(f"all {len(todo)} smaller copies present")
        return
    for tool in ("ffmpeg", "cwebp"):
        if missing and not shutil.which(tool):
            sys.exit(f"{tool} is needed")
    for c in missing:
        make(c, *todo[c])
    print(f"made {len(missing)} of {len(todo)} smaller copies")


if __name__ == "__main__":
    main()
