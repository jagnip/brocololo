"""Helpers for hand-writing ingredient icons in the original Illustrator style.

The originals have no outer outline. Their dark #4a2d2d lines are tapered,
filled "brush strokes" rather than uniform strokes. `taper` reproduces that.

Usage (from a build script outside the repo):
    import sys; sys.path.insert(0, "<repo>/docs/ingredient-icons/tools")
    from icon_lib import taper, write_icon
    palette = {"none": "none", "dk": "#4a2d2d", "white": "#fff", "body": "#e01f4c"}
    parts = [
        ("rect", "none", None),                     # required empty 100x100 box
        ("path", "body", "M30,20C...Z"),            # flat fill, slightly irregular
        ("path", "dk", taper((30, 80), (70, 80), 1.2, c=(50, 84))),  # partial contour
        ("path", "white", taper((36, 30), (38, 50), 0.9)),           # highlight
    ]
    write_icon("/tmp/icons-staging/<batch>/<name>.svg", palette, parts)
"""

import math


def _f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def taper(a, b, w, c=None):
    """Lens-shaped brush stroke from a to b with max half-width w.

    c is an optional quadratic control point to curve the stroke.
    """
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    length = math.hypot(dx, dy) or 1
    nx, ny = -dy / length, dx / length
    cx, cy = c if c else ((ax + bx) / 2, (ay + by) / 2)
    return (
        f"M{_f(ax)},{_f(ay)}Q{_f(cx + nx * 2 * w)},{_f(cy + ny * 2 * w)} {_f(bx)},{_f(by)}"
        f"Q{_f(cx - nx * 2 * w)},{_f(cy - ny * 2 * w)} {_f(ax)},{_f(ay)}Z"
    )


def dot(cx, cy, r):
    """Circle path (texture dots, pores, seeds)."""
    return (
        f"M{_f(cx - r)},{_f(cy)}a{_f(r)},{_f(r)} 0 1,0 {_f(2 * r)},0"
        f"a{_f(r)},{_f(r)} 0 1,0 {_f(-2 * r)},0Z"
    )


def write_icon(path, palette, parts):
    """Write an SVG with the originals' structure: Capa 2, .cls-N classes, flat paths.

    palette: ordered dict of key -> colour; becomes .cls-1, .cls-2, ...
    parts: list of (kind, palette_key, data) where kind is "rect" or "path".
    Consecutive paths of the same colour are merged to keep files small.
    """
    idx = {k: i + 1 for i, k in enumerate(palette)}
    css = "\n".join(
        f"      .cls-{i + 1} {{\n        fill: {c};\n      }}\n"
        for i, c in enumerate(palette.values())
    )
    lines, last_key, buf = [], None, []

    def flush():
        if buf:
            lines.append(f'    <path class="cls-{idx[last_key]}" d="{"".join(buf)}"/>')
            buf.clear()

    for kind, key, data in parts:
        if kind == "rect":
            flush()
            last_key = None
            lines.append(f'    <rect class="cls-{idx[key]}" width="100" height="100"/>')
        elif kind == "path":
            if key != last_key:
                flush()
                last_key = key
            buf.append(data)
        else:
            raise ValueError(f"unknown part kind: {kind}")
    flush()

    svg = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<svg id="Capa_2" data-name="Capa 2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n'
        f"  <defs>\n    <style>\n{css}    </style>\n  </defs>\n"
        '  <g id="Capa_1-2" data-name="Capa 1">\n'
        + "\n".join(lines)
        + "\n  </g>\n</svg>\n"
    )
    with open(path, "w") as fh:
        fh.write(svg)
