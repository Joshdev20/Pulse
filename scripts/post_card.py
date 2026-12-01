"""Render a Pulse announcement card to a 1200x1500 PNG.

Every official post carries a picture, and hand-writing HTML for each one is how
the pictures drift apart. The card is described as JSON and rendered once by the
same template, so the next announcement looks like the last one.

    python scripts/post_card.py spec.json out.png [--fonts DIR]

The spec is a small subset of the card:

    {
      "eyebrow": "LIVE NOW",
      "headline": ["Videos post", "as {videos}", "again."],
      "lead": "A recording was being read as its soundtrack.",
      "cards": [
        {"title": "Clips arrive as clips", "note": "A video keeps its picture.", "icon": "video"},
        {"title": "The install card", "note": "Share then Add to Home Screen.", "icon": "phone"}
      ]
    }

`{...}` inside a headline marks the words set in the green pill. A card's `icon` is
one of `video`, `phone` or `fold`; cards without one alternate between the first two. Rendering uses
headless Chromium because that is the one layout engine present wherever these
posts are made; without it the script fails loudly rather than writing a blank
file. Inter is used when `--fonts` points at woff2 files, otherwise the local
sans-serif is used, which is legible but not the brand face.
"""

from __future__ import annotations

import html
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

WIDTH, HEIGHT = 1200, 1500

# The mark is the app's own: the same gradient and waveform as `PulseLogo`, so a
# card cannot advertise a logo the app does not use.
MARK = """<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none">
          <path d="M3.6 12h4.4l1.6-4.8 2.2 9.6 1.6-4.8h7" stroke="#10160a" stroke-width="2.8"
                stroke-linecap="round" stroke-linejoin="round"/></svg>"""

VIDEO_ICON = """<svg width="46" height="46" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="5" width="14" height="14" rx="3.4" stroke="#14703a" stroke-width="2"/>
            <path d="M16.6 11.2l4.2-2.6v6.8l-4.2-2.6z" fill="#14703a"/></svg>"""

PHONE_ICON = """<svg width="46" height="46" viewBox="0 0 24 24" fill="none">
            <rect x="6.5" y="2" width="11" height="20" rx="3.2" stroke="#14703a" stroke-width="2"/>
            <path d="M12 17.2v-5.6M9.6 13.4L12 11l2.4 2.4" stroke="#14703a" stroke-width="2"
                  stroke-linecap="round" stroke-linejoin="round"/></svg>"""

FOLD_ICON = """<svg width="46" height="46" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3.5" width="18" height="17" rx="3.4" stroke="#14703a" stroke-width="2"/>
            <path d="M7 8.2h10M7 11.7h10M7 15.2h5.5" stroke="#14703a" stroke-width="1.8"
                  stroke-linecap="round"/>
            <path d="M15.4 14.6l1.9 1.9 1.9-1.9" stroke="#14703a" stroke-width="1.8"
                  stroke-linecap="round" stroke-linejoin="round"/></svg>"""

# The icons a card can ask for. "video" is the default so a spec written before
# this list existed still draws something sensible.
ICONS = {"video": VIDEO_ICON, "phone": PHONE_ICON, "fold": FOLD_ICON}


def _fonts(font_dir: str | None) -> str:
    """`@font-face` rules for Inter when the caller supplies the woff2 files."""
    if not font_dir:
        return ""
    base = pathlib.Path(font_dir).resolve().as_uri()
    faces = "".join(
        f"@font-face {{ font-family: Inter; font-weight: {w};"
        f" src: url('{base}/inter-{w}.woff2') format('woff2'); }}\n"
        for w in (400, 500, 700, 800, 900)
        if (pathlib.Path(font_dir) / f"inter-{w}.woff2").exists()
    )
    return faces


def _headline(lines: list[str]) -> str:
    """Headline markup, setting `{pilled}` words in the green block."""
    out = []
    for line in lines:
        if "{" in line and "}" in line:
            before, rest = line.split("{", 1)
            pilled, after = rest.split("}", 1)
            out.append(
                f"{html.escape(before)}<span class=\"pill\">{html.escape(pilled)}</span>"
                f"{html.escape(after)}"
            )
        else:
            out.append(html.escape(line))
    # The first line breaks by itself; explicit <br> keeps the lines the caller
    # wrote rather than letting the width decide.
    return "<br>".join(out)


def _card(title: str, note: str, icon: str) -> str:
    return f"""<div class="card"><div class="icon">{icon}</div>
        <div><h2>{html.escape(title)}</h2><p>{html.escape(note)}</p></div></div>"""


def build(spec: dict, font_dir: str | None) -> str:
    cards = spec.get("cards") or []
    fallback = list(ICONS.values())
    cards_html = "".join(
        _card(c.get("title", ""), c.get("note", ""), ICONS.get(c.get("icon", ""), fallback[i % 2]))
        for i, c in enumerate(cards)
    )
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
{_fonts(font_dir)}
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: {WIDTH}px; height: {HEIGHT}px; }}
body {{ font-family: Inter, "DejaVu Sans", sans-serif; background: #f7fbf3; color: #0d2b17;
        position: relative; overflow: hidden; }}
.bloom {{ position: absolute; border-radius: 50%; filter: blur(90px); opacity: .55; }}
.bloom.a {{ width: 760px; height: 760px; right: -260px; top: -300px;
            background: radial-gradient(circle at 30% 30%, #b8f24a, #8ce08f 55%, #60a5fa 100%); }}
.bloom.b {{ width: 520px; height: 520px; left: -220px; bottom: 160px; background: #cdf3a2; opacity: .5; }}
.page {{ position: relative; padding: 72px 76px 0; height: {HEIGHT}px; display: flex; flex-direction: column; }}
header {{ display: flex; align-items: center; gap: 22px; }}
.mark {{ width: 92px; height: 92px; border-radius: 26px; flex: none; display: grid; place-items: center;
         background: linear-gradient(160deg, #b8f24a 0%, #8ce08f 55%, #60a5fa 100%); }}
.wordmark {{ font-size: 66px; font-weight: 800; letter-spacing: -2.5px; line-height: 1; }}
.tagline {{ font-size: 22px; color: #4a6b55; margin-top: 8px; font-weight: 500; }}
.kicker {{ margin-left: auto; font-size: 21px; font-weight: 700; letter-spacing: 6px; color: #1b4a2c; }}
.eyebrow {{ margin-top: 74px; display: inline-flex; align-items: center; gap: 12px; padding: 12px 26px;
            border: 2px solid #1f7a3e; border-radius: 999px; font-size: 22px; font-weight: 800;
            letter-spacing: 3.4px; color: #16562c; width: max-content; }}
.dot {{ width: 12px; height: 12px; border-radius: 50%; background: #22c55e; }}
h1 {{ margin-top: 30px; font-size: 118px; font-weight: 900; line-height: .96; letter-spacing: -5px; }}
h1 .pill {{ display: inline-block; background: linear-gradient(120deg, #14703a, #22a34b);
            color: #fff; padding: 2px 24px 12px; border-radius: 26px; }}
.lead {{ margin-top: 34px; font-size: 33px; line-height: 1.35; color: #3b5a45; max-width: 900px; font-weight: 500; }}
.cards {{ margin-top: 52px; display: grid; gap: 26px; }}
.card {{ display: flex; gap: 26px; align-items: center; background: #fff; border: 1px solid #dbeed0;
         border-radius: 30px; padding: 30px 34px; box-shadow: 0 18px 40px -30px rgba(16, 66, 35, .55); }}
.icon {{ width: 84px; height: 84px; border-radius: 24px; flex: none; display: grid; place-items: center;
         background: #eafbe0; }}
.card h2 {{ font-size: 34px; font-weight: 800; letter-spacing: -1px; }}
.card p {{ font-size: 25px; color: #4a6b55; margin-top: 7px; line-height: 1.3; font-weight: 500; }}
footer {{ margin-top: auto; margin-bottom: 64px; background: #0e2a1a; border-radius: 30px; padding: 30px 36px;
          display: flex; align-items: center; gap: 22px; color: #fff; }}
footer .mark {{ width: 74px; height: 74px; border-radius: 21px; }}
footer .name {{ font-size: 30px; font-weight: 800; letter-spacing: -.5px; }}
footer .note {{ font-size: 23px; color: #b9d6c2; margin-top: 4px; font-weight: 500; }}
footer .cta {{ margin-left: auto; font-size: 22px; font-weight: 700; color: #0e2a1a; background: #b8f24a;
               padding: 16px 26px; border-radius: 999px; }}
</style></head><body>
<div class="bloom a"></div><div class="bloom b"></div>
<div class="page">
  <header>
    <div class="mark">{MARK.format(size=60)}</div>
    <div><div class="wordmark">Pulse</div><div class="tagline">Short updates. Real conversations.</div></div>
    <div class="kicker">CONNECT &bull; SHARE &bull; GROW</div>
  </header>
  <div class="eyebrow"><span class="dot"></span>{html.escape(spec.get("eyebrow", "LIVE NOW"))}</div>
  <h1>{_headline(spec.get("headline") or [])}</h1>
  <p class="lead">{html.escape(spec.get("lead", ""))}</p>
  <div class="cards">{cards_html}</div>
  <footer>
    <div class="mark">{MARK.format(size=48)}</div>
    <div><div class="name">Pulse</div><div class="note">A community for everyone.</div></div>
    <div class="cta">Follow for more updates &nearr;</div>
  </footer>
</div></body></html>"""


def main(argv: list[str]) -> int:
    if len(argv) < 3:
        print(__doc__)
        return 2
    spec_path, out_path = argv[1], argv[2]
    font_dir = None
    if "--fonts" in argv:
        font_dir = argv[argv.index("--fonts") + 1]

    chrome = shutil.which("chromium") or shutil.which("chromium-browser") or shutil.which("google-chrome")
    if not chrome:
        print("No Chromium found; install it or render the card elsewhere.", file=sys.stderr)
        return 1

    spec = json.loads(pathlib.Path(spec_path).read_text())
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as handle:
        handle.write(build(spec, font_dir))
        page = handle.name

    result = subprocess.run(
        [chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
         "--force-device-scale-factor=1", f"--window-size={WIDTH},{HEIGHT}",
         f"--screenshot={out_path}", f"file://{page}"],
        capture_output=True,
        text=True,
    )
    pathlib.Path(page).unlink(missing_ok=True)
    if result.returncode != 0 or not pathlib.Path(out_path).exists():
        print(result.stderr[-2000:], file=sys.stderr)
        return 1
    print(f"Wrote {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
