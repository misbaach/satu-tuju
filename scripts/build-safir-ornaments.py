"""Builds the SVG ornaments of the "Safir" theme as CSS data URIs (original artwork)."""
import math
from urllib.parse import quote


def uri(svg: str) -> str:
    compact = " ".join(svg.split())
    return 'url("data:image/svg+xml,' + quote(compact, safe="'=/:,.-() ") .replace(" ", "%20") + '")'


def f(n: float) -> str:
    return f"{n:.1f}".rstrip("0").rstrip(".")


# --- Embossed navy florals (peony, leaves, berry sprigs) ------------------------------
def peony(cx, cy, r, rot=0):
    parts = []
    for k in range(8):
        a = rot + k * 45
        parts.append(
            f"<ellipse cx='0' cy='{f(-r*0.52)}' rx='{f(r*0.4)}' ry='{f(r*0.52)}' "
            f"transform='translate({f(cx)} {f(cy)}) rotate({f(a)})'/>"
        )
    for k in range(6):
        a = rot + 30 + k * 60
        parts.append(
            f"<ellipse cx='0' cy='{f(-r*0.32)}' rx='{f(r*0.27)}' ry='{f(r*0.34)}' "
            f"transform='translate({f(cx)} {f(cy)}) rotate({f(a)})'/>"
        )
    parts.append(f"<circle cx='{f(cx)}' cy='{f(cy)}' r='{f(r*0.2)}'/>")
    for k in range(12):
        a = math.radians(k * 30)
        parts.append(
            f"<circle cx='{f(cx + math.cos(a)*r*0.3)}' cy='{f(cy + math.sin(a)*r*0.3)}' r='{f(r*0.045)}'/>"
        )
    return "".join(parts)


def leaf(x, y, length, angle):
    w = length * 0.22
    return (
        f"<g transform='translate({f(x)} {f(y)}) rotate({f(angle)})'>"
        f"<path d='M0 0C{f(length*0.3)} {f(-w)} {f(length*0.7)} {f(-w)} {f(length)} 0"
        f"C{f(length*0.7)} {f(w)} {f(length*0.3)} {f(w)} 0 0Z'/>"
        f"<path fill='none' d='M2 0H{f(length-3)}'/>"
        + "".join(
            f"<path fill='none' d='M{f(length*t)} 0L{f(length*t+8)} {f(s*w*0.7)}'/>"
            for t in (0.25, 0.45, 0.65)
            for s in (-1, 1)
        )
        + "</g>"
    )


def sprig(x, y, angle, n=6):
    out = [f"<g transform='translate({f(x)} {f(y)}) rotate({f(angle)})'>"]
    out.append("<path fill='none' d='M0 0C10 -14 26 -22 46 -26'/>")
    for k in range(n):
        t = k / (n - 1)
        bx = 46 * t + 4
        by = -26 * t * t - 6 * t
        out.append(f"<path fill='none' d='M{f(bx)} {f(by)}L{f(bx+3)} {f(by-9)}'/>")
        out.append(f"<circle cx='{f(bx+3)}' cy='{f(by-12)}' r='3.6'/>")
    out.append("</g>")
    return "".join(out)


def emboss(fill, light, shadow):
    shapes = (
        leaf(30, 30, 62, -60)
        + leaf(70, 20, 56, -20)
        + peony(58, 118, 46, 10)
        + sprig(100, 70, -40)
        + leaf(96, 196, 60, 35)
        + leaf(14, 230, 58, 150)
        + sprig(20, 300, -100)
        + leaf(90, 300, 52, -15)
        + peony(42, 400, 40, 25)
        + sprig(96, 452, 15)
        + leaf(80, 520, 58, 60)
        + leaf(12, 540, 54, -150)
        + peony(98, 606, 26, 0)
    )
    return f"""<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 640'>
<defs><g id='f'>{shapes}</g></defs>
<use href='#f' transform='translate(1.6 2)' fill='{shadow}' stroke='{shadow}' stroke-width='2.2'/>
<use href='#f' fill='{fill}' stroke='{light}' stroke-width='1.1'/>
</svg>"""


# --- Blue hydrangea with white roses (cover corners) ---------------------------------
BLUES = ["#9db8e6", "#7c9fdc", "#c3d4f1", "#5f86cf", "#e4ecf9", "#aec6ee", "#86a7e0"]


def floret(x, y, s, color):
    d = s * 0.55
    petals = "".join(
        f"<circle cx='{f(x + dx*d)}' cy='{f(y + dy*d)}' r='{f(s*0.5)}' fill='{color}'/>"
        for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))
    )
    return petals + f"<circle cx='{f(x)}' cy='{f(y)}' r='{f(s*0.14)}' fill='#f4d97a'/>"


def hydrangea(cx, cy, radius, count, size):
    out = []
    golden = math.pi * (3 - math.sqrt(5))
    for k in range(count):
        rr = radius * math.sqrt((k + 0.5) / count)
        a = k * golden
        out.append(floret(cx + math.cos(a) * rr, cy + math.sin(a) * rr, size, BLUES[k % len(BLUES)]))
    return "".join(out)


def rose(x, y, r):
    arcs = "".join(
        f"<path fill='none' stroke='#e2d3bb' stroke-width='1.1' d='M{f(x - r*k)} {f(y)}"
        f"A{f(r*k)} {f(r*k)} 0 1 1 {f(x + r*k*0.6)} {f(y + r*k*0.75)}'/>"
        for k in (0.25, 0.5, 0.75)
    )
    return (
        f"<circle cx='{f(x)}' cy='{f(y)}' r='{f(r)}' fill='#fcf9f2' stroke='#e6dac6' stroke-width='1.2'/>"
        + arcs
    )


def small_flower(x, y, r, color, center="#f1cf6a"):
    petals = "".join(
        f"<ellipse cx='{f(x)}' cy='{f(y - r*0.6)}' rx='{f(r*0.42)}' ry='{f(r*0.62)}' fill='{color}' "
        f"transform='rotate({k*72} {f(x)} {f(y)})'/>"
        for k in range(5)
    )
    return petals + f"<circle cx='{f(x)}' cy='{f(y)}' r='{f(r*0.2)}' fill='{center}'/>"


def green_leaf(x, y, length, angle, color="#93b28d"):
    w = length * 0.24
    return (
        f"<g transform='translate({f(x)} {f(y)}) rotate({f(angle)})'>"
        f"<path fill='{color}' d='M0 0C{f(length*0.3)} {f(-w)} {f(length*0.7)} {f(-w)} {f(length)} 0"
        f"C{f(length*0.7)} {f(w)} {f(length*0.3)} {f(w)} 0 0Z'/>"
        f"<path fill='none' stroke='#6f9068' stroke-width='1' d='M3 0H{f(length-4)}'/></g>"
    )


def delphinium(x0, y0, x1, y1, n):
    out = [
        f"<path fill='none' stroke='#7f9c78' stroke-width='1.6' d='M{f(x0)} {f(y0)}Q{f((x0+x1)/2 + 18)} {f((y0+y1)/2)} {f(x1)} {f(y1)}'/>"
    ]
    for k in range(n):
        t = (k + 1) / (n + 1)
        x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2 + 18) + t * t * x1
        y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * ((y0 + y1) / 2) + t * t * y1
        r = 8.5 - 5 * t
        out.append(small_flower(x + (5 if k % 2 else -5), y, r, "#6f93d8" if k % 2 else "#a8c1ee", "#fdf3d0"))
    return "".join(out)


def hydrangea_corner():
    body = (
        green_leaf(150, 120, 62, 35)
        + green_leaf(28, 150, 56, 110)
        + green_leaf(190, 40, 58, -10)
        + green_leaf(120, 165, 50, 80)
        + delphinium(120, 150, 150, 292, 7)
        + delphinium(46, 150, 24, 262, 6)
        + delphinium(178, 70, 246, 128, 4)
        + hydrangea(92, 82, 58, 26, 15)
        + rose(42, 36, 22)
        + rose(150, 54, 18)
        + rose(28, 112, 16)
        + small_flower(112, 22, 11, "#ffffff")
        + small_flower(70, 140, 10, "#ffffff")
        + small_flower(178, 98, 9, "#ffffff")
    )
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 260 300'>{body}</svg>"


# --- Blue & gold accent flower ----------------------------------------------------------
def accent():
    petal = "M0 0C-22 -10 -27 -44 0 -54C27 -44 22 -10 0 0Z"

    def bloom(cx, cy, scale, rot):
        petals = "".join(
            f"<path d='{petal}' fill='url(#p)' stroke='#d8b45c' stroke-width='1' "
            f"transform='translate({f(cx)} {f(cy)}) rotate({f(rot + k*72)}) scale({scale})'/>"
            for k in range(5)
        )
        stamens = "".join(
            f"<path d='M{f(cx)} {f(cy)}L{f(cx + math.cos(math.radians(a))*15*scale)} {f(cy + math.sin(math.radians(a))*15*scale)}' "
            f"stroke='#c99a3c' stroke-width='1.2'/>"
            f"<circle cx='{f(cx + math.cos(math.radians(a))*15*scale)}' cy='{f(cy + math.sin(math.radians(a))*15*scale)}' r='{f(1.9*scale+0.4)}' fill='#e9c86d'/>"
            for a in range(0, 360, 30)
        )
        return petals + f"<circle cx='{f(cx)}' cy='{f(cy)}' r='{f(8*scale)}' fill='#e3bb5c'/>" + stamens

    def gold_leaf(x, y, length, angle):
        w = length * 0.26
        return (
            f"<g transform='translate({f(x)} {f(y)}) rotate({f(angle)})'>"
            f"<path fill='#3c68bd' fill-opacity='.9' stroke='#d6b25a' stroke-width='1' d='M0 0C{f(length*0.3)} {f(-w)} {f(length*0.7)} {f(-w)} {f(length)} 0"
            f"C{f(length*0.7)} {f(w)} {f(length*0.3)} {f(w)} 0 0Z'/>"
            f"<path fill='none' stroke='#e2c272' stroke-width='.9' d='M3 0H{f(length-4)}'/></g>"
        )

    return f"""<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 160'>
<defs><linearGradient id='p' x1='0' y1='-54' x2='0' y2='0' gradientUnits='userSpaceOnUse'>
<stop offset='0' stop-color='#cfe0fb'/><stop offset='.45' stop-color='#6f97e0'/><stop offset='1' stop-color='#1f4ea8'/></linearGradient></defs>
{gold_leaf(30, 118, 50, 200)}{gold_leaf(96, 40, 46, -40)}{gold_leaf(110, 132, 40, 20)}
{bloom(76, 82, 1, 8)}{bloom(126, 112, 0.55, 30)}
<ellipse cx='36' cy='52' rx='7' ry='12' fill='#4f7bcc' stroke='#d8b45c' transform='rotate(-35 36 52)'/>
<path d='M40 60Q52 70 60 74' fill='none' stroke='#c99a3c' stroke-width='1.2'/>
</svg>"""


# --- Envelope flap and textures ---------------------------------------------------------
FLAP = """<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 54' preserveAspectRatio='none'>
<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#21366a'/><stop offset='1' stop-color='#1b2d5b'/></linearGradient></defs>
<path d='M0 33L50 52.5L100 33V36L50 54L0 36Z' fill='#050b1d' fill-opacity='.28'/>
<path d='M0 0H100V31L50 50L0 31Z' fill='url(#g)'/>
<path d='M0 31L50 50L100 31' fill='none' stroke='#0a1430' stroke-opacity='.6' stroke-width='1.2' vector-effect='non-scaling-stroke'/>
<path d='M0 30.3L50 49.3L100 30.3' fill='none' stroke='#6f89c8' stroke-opacity='.35' stroke-width='1' vector-effect='non-scaling-stroke'/>
</svg>"""


def noise(r, g, b, alpha):
    return f"""<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'>
<filter id='n' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/>
<feColorMatrix values='0 0 0 0 {r} 0 0 0 0 {g} 0 0 0 0 {b} 0 0 0 {alpha} 0'/></filter>
<rect width='180' height='180' filter='url(#n)'/></svg>"""


VARS = {
    "--sf-emboss": uri(emboss("#1f3262", "#5671b5", "#0c162f")),
    "--sf-emboss-cream": uri(emboss("#ece1cf", "#fffaf0", "#cdbb9c")),
    "--sf-hydrangea": uri(hydrangea_corner()),
    "--sf-accent": uri(accent()),
    "--sf-flap": uri(FLAP),
    "--sf-noise-light": uri(noise(1, 1, 1, 0.08)),
    "--sf-noise-dark": uri(noise(0.35, 0.27, 0.16, 0.07)),
}

if __name__ == "__main__":
    import sys

    for name, value in VARS.items():
        sys.stdout.write(f"  {name}: {value};\n")
