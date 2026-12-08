"""Generate crisp, supersampled PNG icons, PWA assets, and Google Play / App Store graphics for Native Cadence."""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
STORE_DIR = ROOT / "store-assets"
PUBLIC_ICONS = ROOT / "frontend" / "public" / "icons"
PUBLIC_DIR = ROOT / "frontend" / "public"

STORE_DIR.mkdir(parents=True, exist_ok=True)
PUBLIC_ICONS.mkdir(parents=True, exist_ok=True)


def draw_master_icon(size: int = 1024) -> Image.Image:
    """Render an opaque 1024x1024 Native Cadence emblem using 2x supersampling."""
    scale = 2
    s = size * scale

    # Warm, refined coastal teal gradient background (#0F766E -> #134E4A)
    img = Image.new("RGBA", (s, s), (15, 118, 110, 255))
    bg_draw = ImageDraw.Draw(img)
    for y in range(s):
        t = y / max(1, s - 1)
        r_c = int(17 * (1 - t) + 19 * t)
        g_c = int(126 * (1 - t) + 78 * t)
        b_c = int(118 * (1 - t) + 74 * t)
        bg_draw.line([(0, y), (s, y)], fill=(r_c, g_c, b_c, 255))

    # Subtle top warm light wash for depth (realistic, non-neon)
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        [int(s * 0.08), -int(s * 0.12), int(s * 0.92), int(s * 0.65)],
        fill=(255, 255, 255, 24),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(radius=int(s * 0.08)))
    img = Image.alpha_composite(img, glow)

    mark = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    md = ImageDraw.Draw(mark)

    # Rounded editorial speech-bubble ring with lower-left pointer
    cx, cy = s // 2, int(s * 0.48)
    rx, ry = int(s * 0.34), int(s * 0.285)
    stroke_w = int(s * 0.056)

    # Inner subtle fill inside bubble
    md.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(255, 255, 255, 32), outline=(250, 248, 244, 255), width=stroke_w)

    # Smooth lower-left speech tail
    tail_pts = [
        (cx - int(rx * 0.66), cy + int(ry * 0.60)),
        (cx - int(rx * 0.88), cy + int(ry * 1.18)),
        (cx - int(rx * 0.26), cy + int(ry * 0.86)),
    ]
    md.polygon(tail_pts, fill=(250, 248, 244, 255))

    # Four rhythmic cadence bars (cream & warm amber gold)
    bar_x_offsets = [-0.135, -0.045, 0.045, 0.135]
    bar_heights = [0.13, 0.26, 0.19, 0.095]
    bar_colors = [
        (250, 248, 244, 255),
        (253, 230, 138, 255),
        (250, 248, 244, 255),
        (253, 230, 138, 255),
    ]
    bw = int(s * 0.046)
    for bx, bh, bcol in zip(bar_x_offsets, bar_heights, bar_colors):
        x = cx + int(s * bx) - bw // 2
        h = int(s * bh)
        y0 = cy - h // 2
        md.rounded_rectangle([x, y0, x + bw, y0 + h], radius=bw // 2, fill=bcol)

    img = Image.alpha_composite(img, mark)
    final_rgba = img.resize((size, size), Image.Resampling.LANCZOS)
    return final_rgba.convert("RGB")


def draw_feature_graphic() -> Image.Image:
    """Render Google Play 1024x500 feature graphic in warm editorial style."""
    w, h = 1024, 500
    img = Image.new("RGBA", (w, h), (247, 245, 240, 255))

    wash = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wash)
    wd.ellipse([-60, -80, 460, 440], fill=(15, 118, 110, 24))
    wd.ellipse([600, 120, 1120, 620], fill=(217, 119, 6, 22))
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

    td.text((366, 146), "Native Cadence", font=title_font, fill=(24, 24, 27, 255))
    td.text((370, 234), "Speak Naturally. Connect Worldwide.", font=sub_font, fill=(15, 118, 110, 255))

    pill_text = "60+ LANGUAGES  |  VOICE COACH  |  FLASHCARDS"
    tb = td.textbbox((0, 0), pill_text, font=badge_font)
    tw = tb[2] - tb[0]
    th = tb[3] - tb[1]
    px0, py0 = 370, 296
    px1, py1 = px0 + tw + 40, py0 + th + 22
    td.rounded_rectangle([px0, py0, px1, py1], radius=20, fill=(240, 253, 250, 255), outline=(153, 246, 228, 255), width=2)
    td.text((px0 + 20, py0 + 9), pill_text, font=badge_font, fill=(17, 94, 89, 255))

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

    splash = Image.new("RGB", (2732, 2732), (247, 245, 240))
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
                    canvas = Image.new("RGB", target_size, (247, 245, 240))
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
    print("Generated all Native Cadence brand, web & native store assets.")


if __name__ == "__main__":
    main()
