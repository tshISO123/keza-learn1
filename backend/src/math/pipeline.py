#!/usr/bin/env python3
"""Quadratic analysis pipeline for KezaLearn.

Usage:  python3 pipeline.py <a> <b> <c>

Analyses y = ax^2 + bx + c and prints one JSON object to stdout:
  - discriminant, nature of the roots, exact-form roots (real or complex)
  - turning point (vertex), axis of symmetry, y-intercept, concavity
  - an SVG plot of the parabola with its key points marked

Standard library only, so it runs anywhere Python 3.9+ is installed.
Exit code 2 means invalid input (message on stderr).
"""
import cmath
import json
import math
import sys

MAX_ABS = 1e6  # keep coefficients in a range where the plot stays meaningful
SIZE = 400  # SVG viewport (px)
PAD = 30


def _num(x: float) -> float:
    """Round for display and turn -0.0 into 0.0."""
    r = round(x, 6)
    return 0.0 if r == 0 else r


def _fmt(x: float) -> str:
    r = _num(x)
    return str(int(r)) if float(r).is_integer() else f"{r:g}"


def parse_args(argv):
    if len(argv) != 3:
        raise ValueError("expected exactly three coefficients: a b c")
    try:
        a, b, c = (float(v) for v in argv)
    except ValueError:
        raise ValueError("coefficients must be numbers")
    for name, v in zip("abc", (a, b, c)):
        if not math.isfinite(v) or abs(v) > MAX_ABS:
            raise ValueError(f"{name} must be a finite number with |{name}| <= {MAX_ABS:g}")
    if a == 0:
        raise ValueError("a must not be 0 (that is a straight line, not a quadratic)")
    return a, b, c


def analyse(a: float, b: float, c: float) -> dict:
    disc = b * b - 4 * a * c
    vx = -b / (2 * a)
    vy = a * vx * vx + b * vx + c

    if disc > 0:
        nature = "two real roots"
        r1 = (-b - math.sqrt(disc)) / (2 * a)
        r2 = (-b + math.sqrt(disc)) / (2 * a)
        roots = sorted([_num(r1), _num(r2)])
        root_labels = [f"x = {_fmt(r)}" for r in roots]
    elif disc == 0:
        nature = "one repeated real root"
        roots = [_num(vx)]
        root_labels = [f"x = {_fmt(vx)}"]
    else:
        nature = "no real roots (two complex roots)"
        z1 = (-b - cmath.sqrt(disc)) / (2 * a)
        z2 = (-b + cmath.sqrt(disc)) / (2 * a)
        roots = []
        root_labels = [f"x = {_fmt(z.real)} {'+' if z.imag >= 0 else '-'} {_fmt(abs(z.imag))}i" for z in (z1, z2)]

    return {
        "equation": f"y = {_fmt(a)}x^2 + {_fmt(b)}x + {_fmt(c)}".replace("+ -", "- "),
        "coefficients": {"a": _num(a), "b": _num(b), "c": _num(c)},
        "discriminant": _num(disc),
        "nature": nature,
        "real_roots": roots,
        "roots": root_labels,
        "vertex": [_num(vx), _num(vy)],
        "axis_of_symmetry": f"x = {_fmt(vx)}",
        "y_intercept": _num(c),
        "opens": "up" if a > 0 else "down",
        "turning_point_type": "minimum" if a > 0 else "maximum",
    }


def render_svg(a: float, b: float, c: float, info: dict) -> str:
    vx, vy = info["vertex"]
    xs_of_interest = [vx, 0.0] + list(info["real_roots"])
    span = max(4.0, max(abs(x - vx) for x in xs_of_interest) * 1.4)
    x_min, x_max = vx - span, vx + span

    samples = [x_min + (x_max - x_min) * i / 200 for i in range(201)]
    ys = [a * x * x + b * x + c for x in samples]
    y_lo = min(min(ys), 0.0, vy)
    y_hi = max(max(ys), 0.0, vy)
    if y_hi - y_lo < 1e-9:
        y_hi = y_lo + 1
    margin = (y_hi - y_lo) * 0.08
    y_lo, y_hi = y_lo - margin, y_hi + margin

    def sx(x):
        return PAD + (x - x_min) / (x_max - x_min) * (SIZE - 2 * PAD)

    def sy(y):
        return SIZE - PAD - (y - y_lo) / (y_hi - y_lo) * (SIZE - 2 * PAD)

    path = " ".join(f"{'M' if i == 0 else 'L'} {sx(x):.2f} {sy(y):.2f}" for i, (x, y) in enumerate(zip(samples, ys)))
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" role="img" aria-label="Graph of {info["equation"]}">']
    if x_min <= 0 <= x_max:
        parts.append(f'<line x1="{sx(0):.2f}" y1="{PAD}" x2="{sx(0):.2f}" y2="{SIZE - PAD}" stroke="#94A3B8" stroke-width="1"/>')
    if y_lo <= 0 <= y_hi:
        parts.append(f'<line x1="{PAD}" y1="{sy(0):.2f}" x2="{SIZE - PAD}" y2="{sy(0):.2f}" stroke="#94A3B8" stroke-width="1"/>')
    parts.append(f'<path d="{path}" fill="none" stroke="#2E67F6" stroke-width="3"/>')

    def point(x, y, colour, label):
        parts.append(f'<circle cx="{sx(x):.2f}" cy="{sy(y):.2f}" r="5" fill="{colour}"/>')
        parts.append(f'<text x="{sx(x) + 8:.2f}" y="{sy(y) - 8:.2f}" font-size="12" fill="#1E293B">{label}</text>')

    point(vx, vy, "#10B981", f"TP ({_fmt(vx)}; {_fmt(vy)})")
    point(0, c, "#F59E0B", f"(0; {_fmt(c)})")
    for r in info["real_roots"]:
        point(r, 0, "#EF4444", f"({_fmt(r)}; 0)")
    parts.append("</svg>")
    return "".join(parts)


def main(argv) -> int:
    try:
        a, b, c = parse_args(argv)
    except ValueError as e:
        print(str(e), file=sys.stderr)
        return 2
    info = analyse(a, b, c)
    info["svg"] = render_svg(a, b, c, info)
    print(json.dumps(info))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
