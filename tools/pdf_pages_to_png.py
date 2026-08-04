from pathlib import Path

import pypdfium2 as pdfium


pdf_path = Path("docs/screenshots/roomie-full.pdf")
out_dir = Path("docs/screenshots")

pdf = pdfium.PdfDocument(str(pdf_path))
for index in range(min(len(pdf), 8)):
    page = pdf[index]
    bitmap = page.render(scale=1.6)
    image = bitmap.to_pil()
    image.save(out_dir / f"page-{index + 1:02d}.png")
