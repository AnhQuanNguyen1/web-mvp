from pathlib import Path

from PIL import Image, ImageDraw


source = Path("docs/screenshots")
files = sorted(p for p in source.glob("*.png") if p.name != "contact-sheet.png")
thumbs = []

for path in files:
    image = Image.open(path).convert("RGB")
    image.thumbnail((360, 250))
    canvas = Image.new("RGB", (360, 285), "white")
    canvas.paste(image, (0, 0))
    ImageDraw.Draw(canvas).text((8, 260), path.name, fill=(0, 0, 0))
    thumbs.append(canvas)

rows = (len(thumbs) + 1) // 2
out = Image.new("RGB", (720, max(1, rows) * 285), "white")
for index, thumb in enumerate(thumbs):
    out.paste(thumb, ((index % 2) * 360, (index // 2) * 285))

out.save(source / "contact-sheet.png")
