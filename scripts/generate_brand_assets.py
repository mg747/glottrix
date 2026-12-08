"""Generate crisp, supersampled PNG icons, PWA assets, and Google Play / App Store graphics for Native Cadence."""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
STORE_DIR = ROOT / "store-assets"
PUBLIC_ICONS = ROOT / "frontend" / "public" / "icons"
PUBLIC_DIR = ROOT / "frontend" / "public"

STORE_DIR.mkdir(parents=True, exist_ok=True)
PUBLIC_ICONS.mkdir(parents=True, exist_ok=True)


def _draw_thick_polyline(
    draw: ImageDraw.ImageDraw,
    pts: list[tuple[float, float]],
    width: int,
    fill: tuple[int, int, int, int],
) -> None:
    """Draw a smooth anti-stepped thick curve with circular caps & joins."""
    if len(pts) < 2:
        return
    r = width / 2.0
    for i in range(len(pts) - 1):
        draw.line([pts[i], pts[i + 1]], fill=fill, width=width)
    for px, py in pts:
        draw.ellipse([px - r, py - r, px + r, py + r], fill=fill)


def _sample_cubic(
    p0: tuple[float, float],
    p1: tuple[float, float],
    p2: tuple[float, float],
    p3: tuple[float, float],
    steps: int = 80,
) -> list[tuple[float, float]]:
    out = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = (mt**3) * p0[0] + 3 * (mt**2) * t * p1[0] + 3 * mt * (t**2) * p2[0] + (t**3) * p3[0]
        y = (mt**3) * p0[1] + 3 * (mt**2) * t * p1[1] + 3 * mt * (t**2) * p2[1] + (t**3) * p3[1]
        out.append((x, y))
    return out


def draw_master_icon(size: int = 1024) -> Image.Image:
    """Render an opaque 1024x1024 unique 'Cadence Ribbon & Dual Arcs' emblem at 3x supersampling."""
    scale = 3
    s = size * scale

    # Refined obsidian-teal studio backdrop (#0B131C -> #102D33)
    img = Image.new("RGBA", (s, s), (11, 19, 28, 255))
    bg_draw = ImageDraw.Draw(img)
    for y in range(s):
        t = y / max(1, s - 1)
        r_c = int(15 * (1 - t) + 11 * t)
        g_c = int(42 * (1 - t) + 21 * t)
        b_c = int(47 * (1 - t) + 32 * t)
        bg_draw.line([(0, y), (s, y)], fill=(r_c, g_c, b_c, 255))

    # Subtle ambient lighting behind the cadence ribbon
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([int(s * 0.12), int(s * 0.08), int(s * 0.88), int(s * 0.84)], fill=(20, 184, 166, 36))
    gd.ellipse([int(s * 0.25), int(s * 0.22), int(s * 0.75), int(s * 0.72)], fill=(245, 158, 11, 20))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=int(s * 0.09)))
    img = Image.alpha_composite(img, glow)

    mark = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    md = ImageDraw.Draw(mark)
    # Match SVG viewBox 0..100 coordinates cleanly inside icon padding (12% margin)
    pad = s * 0.10
    span = s * 0.80
    sw = int(span * 0.064)

    def _pt(x: float, y: float) -> tuple[float, float]:
        return (pad + span * (x / 100.0), pad + span * (y / 100.0))

    # Left speaker arc (warm ivory)
    left_arc = _sample_cubic(_pt(21, 29), _pt(11.5, 41), _pt(11.5, 59), _pt(21, 71), steps=240)
    _draw_thick_polyline(md, left_arc, sw, (248, 250, 252, 255))

    # Right responsive arc (coastal teal mint)
    right_arc = _sample_cubic(_pt(79, 29), _pt(88.5, 41), _pt(88.5, 59), _pt(79, 71), steps=240)
    _draw_thick_polyline(md, right_arc, sw, (45, 212, 191, 255))

    # Central rising cadence ribbon painted via continuous diagonal gradient + solid anti-stepped mask
    ribbon_left = _sample_cubic(_pt(31, 62), _pt(36, 39), _pt(44, 39), _pt(50, 50), steps=200)
    ribbon_right = _sample_cubic(_pt(50, 50), _pt(56, 61), _pt(64, 61), _pt(69, 38), steps=200)
    ribbon = ribbon_left + ribbon_right[1:]

    ribbon_mask = Image.new("L", (s, s), 0)
    rm_draw = ImageDraw.Draw(ribbon_mask)
    _draw_thick_polyline(rm_draw, ribbon, sw, 255)

    # Smooth diagonal gradient from (0%, 100%) to (100%, 0%): #F59E0B -> #FDE68A -> #2DD4BF
    grad_small = Image.new("RGBA", (256, 256), (0, 0, 0, 255))
    gpix = grad_small.load()
    for gy in range(256):
        for gx in range(256):
            t = max(0.0, min(1.0, (gx + (255 - gy)) / 510.0))
            if t < 0.55:
                u = t / 0.55
                col = (
                    int(245 * (1 - u) + 253 * u),
                    int(158 * (1 - u) + 230 * u),
                    int(11 * (1 - u) + 138 * u),
                    255,
                )
            else:
                u = (t - 0.55) / 0.45
                col = (
                    int(253 * (1 - u) + 45 * u),
                    int(230 * (1 - u) + 212 * u),
                    int(138 * (1 - u) + 191 * u),
                    255,
                )
            gpix[gx, gy] = col
    grad_full = grad_small.resize((s, s), Image.Resampling.BILINEAR)
    grad_full.putalpha(ribbon_mask)
    mark = Image.alpha_composite(mark, grad_full)
    md = ImageDraw.Draw(mark)

    # Zenith intonation dot above crest
    dot_r = int(span * 0.042)
    dcx, dcy = _pt(50, 21)
    md.ellipse([dcx - dot_r, dcy - dot_r, dcx + dot_r, dcy + dot_r], fill=(253, 230, 138, 255))

    # Soft realistic shadow glow under mark
    soft_bloom = mark.filter(ImageFilter.GaussianBlur(radius=int(s * 0.015)))
    img = Image.alpha_composite(img, soft_bloom)
    img = Image.alpha_composite(img, mark)

    final_rgba = img.resize((size, size), Image.Resampling.LANCZOS)
    return final_rgba.convert("RGB")


def draw_feature_graphic() -> Image.Image:
    """Render Google Play 1024x500 feature graphic in dark obsidian-teal theme."""
    w, h = 1024, 500
    img = Image.new("RGBA", (w, h), (11, 15, 22, 255))

    wash = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wash)
    wd.ellipse([-60, -80, 480, 460], fill=(20, 184, 166, 36))
    wd.ellipse([600, 120, 1120, 620], fill=(245, 158, 11, 26))
    wash = wash.filter(ImageFilter.GaussianBlur(radius=70))
    img = Image.alpha_composite(img, wash)

    icon = draw_master_icon(240).convert("RGBA")
    mask = Image.new("L", (240, 240), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, 240, 240], radius=54, fill=255)
    img.paste(icon, (82, 130), mask)

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    td = ImageDraw.Draw(overlay)
    try:
        title_font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 72)
        sub_font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 30)
        badge_font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 19)
    except Exception:
        title_font = ImageFont.load_default()
        sub_font = ImageFont.load_default()
        badge_font = ImageFont.load_default()

    td.text((366, 146), "Native Cadence", font=title_font, fill=(244, 244, 245, 255))
    td.text((370, 234), "Speak Naturally. Connect Worldwide.", font=sub_font, fill=(45, 212, 191, 255))

    pill_text = "60+ LANGUAGES  |  VOICE COACH  |  FLASHCARDS"
    tb = td.textbbox((0, 0), pill_text, font=badge_font)
    tw = tb[2] - tb[0]
    th = tb[3] - tb[1]
    px0, py0 = 370, 296
    px1, py1 = px0 + tw + 40, py0 + th + 22
    td.rounded_rectangle([px0, py0, px1, py1], radius=20, fill=(20, 184, 166, 36), outline=(45, 212, 191, 165), width=2)
    td.text((px0 + 20, py0 + 9), pill_text, font=badge_font, fill=(204, 251, 241, 255))

    img = Image.alpha_composite(img, overlay)
    return img.convert("RGB")


def main() -> None:
    master = draw_master_icon(1024)
    master.save(STORE_DIR / "icon-1024.png", format="PNG")
    master.resize((512, 512), Image.Resampling.LANCZOS).save(STORE_DIR / "play-icon-512.png", format="PNG")
    master.resize((512, 512), Image.Resampling.LANCZOS).save(PUBLIC_ICONS / "icon-512.png", format="PNG")
    master.resize((192, 192), Image.Resampling.LANCZOS).save(PUBLIC_ICONS / "icon-192.png", format="PNG")
    master.resize((180, 180), Image.Resampling.LANCZOS).save(PUBLIC_ICONS / "apple-touch-icon.png", format="PNG")
    master.resize((64, 64), Image.Resampling.LANCZOS).save(PUBLIC_DIR / "favicon.png", format="PNG")

    splash = Image.new("RGB", (2732, 2732), (11, 15, 22))
    emblem = master.resize((560, 560), Image.Resampling.LANCZOS)
    mask = Image.new("L", (560, 560), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, 560, 560], radius=124, fill=255)
    splash.paste(emblem, ((2732 - 560) // 2, (2732 - 560) // 2), mask)
    splash.save(STORE_DIR / "splash-2732.png", format="PNG")

    # Populate Capacitor iOS AppIcon & Splash assets
    ios_assets = ROOT / "frontend" / "ios" / "App" / "App" / "Assets.xcassets"
    if ios_assets.exists():
        appicon_path = ios_assets / "AppIcon.appiconset" / "AppIcon-512@2x.png"
        if appicon_path.parent.exists():
            master.save(appicon_path, format="PNG")
        splash_dir = ios_assets / "Splash.imageset"
        if splash_dir.exists():
            for fname in ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]:
                splash.save(splash_dir / fname, format="PNG")

    # Populate Capacitor Android mipmaps & splashes matching exact template sizes
    android_res = ROOT / "frontend" / "android" / "app" / "src" / "main" / "res"
    if android_res.exists():
        for png_path in android_res.rglob("*.png"):
            try:
                with Image.open(png_path) as orig:
                    target_size = orig.size
                if "splash" in png_path.name:
                    canvas = Image.new("RGB", target_size, (11, 15, 22))
                    side = max(48, int(min(target_size) * 0.32))
                    em = master.resize((side, side), Image.Resampling.LANCZOS)
                    m_em = Image.new("L", (side, side), 0)
                    ImageDraw.Draw(m_em).rounded_rectangle([0, 0, side, side], radius=max(8, side // 5), fill=255)
                    canvas.paste(em, ((target_size[0] - side) // 2, (target_size[1] - side) // 2), m_em)
                    canvas.save(png_path, format="PNG")
                elif "ic_launcher" in png_path.name:
                    if "round" in png_path.name:
                        base_rgba = master.resize(target_size, Image.Resampling.LANCZOS).convert("RGBA")
                        mask = Image.new("L", target_size, 0)
                        ImageDraw.Draw(mask).ellipse([0, 0, target_size[0], target_size[1]], fill=255)
                        out = Image.new("RGBA", target_size, (0, 0, 0, 0))
                        out.paste(base_rgba, (0, 0), mask)
                        out.save(png_path, format="PNG")
                    else:
                        master.resize(target_size, Image.Resampling.LANCZOS).save(png_path, format="PNG")
            except Exception:
                pass

    feature = draw_feature_graphic()
    feature.save(STORE_DIR / "feature-graphic-1024x500.png", format="PNG")
    print("Generated unique Native Cadence brand, web & native store assets.")


if __name__ == "__main__":
    main()
