"""Generate crisp, supersampled PNG icons, PWA assets, and Google Play / App Store graphics for Glottrix."""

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


def draw_master_icon(size: int = 1024) -> Image.Image:
    """Render an opaque 1024x1024 Glottrix emblem using 2x supersampling."""
    scale = 2
    s = size * scale
    img = Image.new("RGBA", (s, s), (5, 7, 15, 255))

    # Subtle atmospheric radial glow
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = s // 2, s // 2
    for r, col in [
        (int(s * 0.46), (0, 102, 255, 55)),
        (int(s * 0.36), (0, 240, 255, 55)),
        (int(s * 0.25), (157, 78, 221, 50)),
    ]:
        gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(radius=int(s * 0.08)))
    img = Image.alpha_composite(img, glow)

    ring_layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring_layer)

    outer_r = int(s * 0.30)
    stroke_w = int(s * 0.068)

    # Lower-left speech tail behind/seamlessly joining the outer stroke
    tail_angle = math.radians(135)
    t_inner = outer_r * 0.94
    t_a0 = math.radians(122)
    t_a1 = math.radians(150)
    tail_pts = [
        (cx + t_inner * math.cos(t_a0), cy + t_inner * math.sin(t_a0)),
        (cx + outer_r * 1.28 * math.cos(tail_angle), cy + outer_r * 1.28 * math.sin(tail_angle)),
        (cx + t_inner * math.cos(t_a1), cy + t_inner * math.sin(t_a1)),
    ]
    rd.polygon(tail_pts, fill=(14, 174, 255, 255))

    steps = 220
    start_deg = 32
    end_deg = 328
    for i in range(steps):
        t = i / (steps - 1)
        a0 = math.radians(start_deg + t * (end_deg - start_deg))
        a1 = math.radians(start_deg + min(1.0, (i + 1.4) / (steps - 1)) * (end_deg - start_deg))
        if t < 0.5:
            u = t * 2
            r_c = int(0 * (1 - u) + 27 * u)
            g_c = int(240 * (1 - u) + 116 * u)
            b_c = int(255 * (1 - u) + 255 * u)
        else:
            u = (t - 0.5) * 2
            r_c = int(27 * (1 - u) + 177 * u)
            g_c = int(116 * (1 - u) + 78 * u)
            b_c = int(255 * (1 - u) + 255 * u)

        x0 = cx + outer_r * math.cos(a0)
        y0 = cy + outer_r * math.sin(a0)
        x1 = cx + outer_r * math.cos(a1)
        y1 = cy + outer_r * math.sin(a1)
        rd.line([(x0, y0), (x1, y1)], fill=(r_c, g_c, b_c, 255), width=stroke_w)
        if i == 0 or i == steps - 1:
            cap_r = stroke_w // 2
            rd.ellipse([x0 - cap_r, y0 - cap_r, x0 + cap_r, y0 + cap_r], fill=(r_c, g_c, b_c, 255))

    # G horizontal crossbar cleanly positioned on the right without colliding with pulse bars
    bar_y = cy + int(s * 0.01)
    bar_x0 = cx + int(s * 0.055)
    bar_x1 = cx + outer_r + int(s * 0.005)
    rd.rounded_rectangle(
        [bar_x0, bar_y - stroke_w // 2, bar_x1, bar_y + stroke_w // 2],
        radius=stroke_w // 2,
        fill=(0, 240, 255, 255),
    )

    # Inner acoustic pulse bars cleanly centered to the left of crossbar
    pulse_x_positions = [-0.14, -0.075, -0.01]
    pulse_heights = [0.095, 0.175, 0.115]
    pulse_colors = [(0, 240, 255, 245), (0, 255, 170, 245), (168, 85, 247, 245)]
    pw = int(s * 0.036)
    for px, ph, pcol in zip(pulse_x_positions, pulse_heights, pulse_colors):
        x = cx + int(s * px) - pw // 2
        h = int(s * ph)
        y0 = cy - h // 2
        rd.rounded_rectangle([x, y0, x + pw, y0 + h], radius=pw // 2, fill=pcol)

    bloom = ring_layer.filter(ImageFilter.GaussianBlur(radius=int(s * 0.028)))
    img = Image.alpha_composite(img, bloom)
    img = Image.alpha_composite(img, ring_layer)

    final_rgba = img.resize((size, size), Image.Resampling.LANCZOS)
    return final_rgba.convert("RGB")


def draw_feature_graphic() -> Image.Image:
    """Render Google Play 1024x500 feature graphic."""
    w, h = 1024, 500
    img = Image.new("RGBA", (w, h), (5, 7, 15, 255))
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([40, 20, 480, 460], fill=(0, 240, 255, 45))
    gd.ellipse([540, -60, 1080, 480], fill=(157, 78, 221, 50))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=60))
    img = Image.alpha_composite(img, glow)

    grid = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    grid_d = ImageDraw.Draw(grid)
    for x in range(0, w, 48):
        grid_d.line([(x, 0), (x, h)], fill=(0, 240, 255, 14), width=1)
    for y in range(0, h, 48):
        grid_d.line([(0, y), (w, y)], fill=(0, 240, 255, 14), width=1)
    img = Image.alpha_composite(img, grid)

    icon = draw_master_icon(260).convert("RGBA")
    mask = Image.new("L", (260, 260), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, 260, 260], radius=58, fill=255)
    img.paste(icon, (88, 120), mask)

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    td = ImageDraw.Draw(overlay)
    try:
        title_font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 84)
        sub_font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 32)
        badge_font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 20)
    except Exception:
        title_font = ImageFont.load_default()
        sub_font = ImageFont.load_default()
        badge_font = ImageFont.load_default()

    td.text((396, 138), "GLOTTRIX", font=title_font, fill=(240, 249, 255, 255))
    td.text((398, 238), "Speak Fluently. Think Globally.", font=sub_font, fill=(0, 240, 255, 255))

    pill_text = "60+ LANGUAGES  |  AI VOICE  |  FLASHCARDS"
    tb = td.textbbox((0, 0), pill_text, font=badge_font)
    tw = tb[2] - tb[0]
    th = tb[3] - tb[1]
    px0, py0 = 398, 305
    px1, py1 = px0 + tw + 44, py0 + th + 24
    td.rounded_rectangle([px0, py0, px1, py1], radius=22, fill=(0, 240, 255, 36), outline=(0, 240, 255, 175), width=2)
    td.text((px0 + 22, py0 + 10), pill_text, font=badge_font, fill=(224, 247, 255, 255))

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

    splash = Image.new("RGB", (2732, 2732), (5, 7, 15))
    emblem = master.resize((640, 640), Image.Resampling.LANCZOS)
    splash.paste(emblem, ((2732 - 640) // 2, (2732 - 640) // 2))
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
                    # Center emblem on dark obsidian canvas of matching aspect ratio
                    canvas = Image.new("RGB", target_size, (5, 7, 15))
                    side = max(48, int(min(target_size) * 0.36))
                    em = master.resize((side, side), Image.Resampling.LANCZOS)
                    canvas.paste(em, ((target_size[0] - side) // 2, (target_size[1] - side) // 2))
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
    print("Generated all Glottrix brand, web & native store assets.")


if __name__ == "__main__":
    main()
