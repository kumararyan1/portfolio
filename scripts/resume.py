"""Update the downloadable PDF and its lightweight browser preview together."""
from pathlib import Path
import sys
import pypdfium2 as pdfium

root = Path(__file__).resolve().parents[1]
data = Path(sys.argv[1]).read_bytes()
pdf = pdfium.PdfDocument(data)
if len(pdf) != 1:
    raise ValueError("The portfolio preview expects a one-page PDF.")
pdf[0].render(scale=3).to_pil().save(root / "resume.webp", lossless=True)
(root / "resume.pdf").write_bytes(data)
