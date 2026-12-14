"""Generate synthetic, offline fixtures with python-docx, python-pptx and reportlab."""
from pathlib import Path
import sys
from docx import Document
from pptx import Presentation
from pptx.util import Inches
from reportlab.pdfgen.canvas import Canvas

folder = Path(sys.argv[1])
folder.mkdir(exist_ok=True, parents=True)
from PIL import Image, ImageDraw, ImageFont
from docx.oxml import parse_xml
from docx.shared import Inches as WordInches

scan = Image.new("RGB", (1300, 220), "white")
try:
    font = ImageFont.truetype("DejaVuSans.ttf", 64)
except OSError:
    font = ImageFont.truetype("arial.ttf", 64)
ImageDraw.Draw(scan).text((40, 50), "La vitesse est constante.", fill="black", font=font)
scan.save(folder / "lecture.png")
doc = Document()
doc.add_heading("Le verbe au présent", level=1)
doc.add_paragraph("Nous chantons dans la cour.")
table = doc.add_table(rows=1, cols=2)
table.cell(0, 0).text = "Je"
table.cell(0, 1).text = "chante"
doc.add_picture(str(folder / "lecture.png"), width=WordInches(5))
doc.add_paragraph()._p.append(parse_xml(
    '<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">'
    '<m:r><m:t>v = </m:t></m:r><m:f><m:num><m:r><m:t>30</m:t></m:r></m:num>'
    '<m:den><m:r><m:t>3</m:t></m:r></m:den></m:f></m:oMath>'
))
extra = doc.add_table(rows=2,cols=2)
extra.cell(0,0).text = "Sujet"
extra.cell(0,1).text = "Verbe"
extra.cell(1,0).text = "Nous"
extra.cell(1,1).text = "chantons"
doc.add_paragraph()._p.append(parse_xml(
    '<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">'
    '<m:m>' + ''.join('<m:mr>' + ''.join(
        f'<m:e><m:r><m:t>{cell}</m:t></m:r></m:e>' for cell in row
    ) + '</m:mr>' for row in [(1, 2), (3, 4)]) + '</m:m></m:oMath>'
))
doc.save(folder / "francais.docx")
slides = Presentation()
for phrase in ["Données : 30 m et 3 s", "Inconnue : la vitesse", "Formule : v = d / t", "Résolution : 30 / 3 = 10 m/s"]:
    slide = slides.slides.add_slide(slides.slide_layouts[6])
    slide.shapes.add_textbox(Inches(1), Inches(1), Inches(7), Inches(2)).text = phrase
slide = slides.slides.add_slide(slides.slide_layouts[6])
slide.shapes.add_picture(str(folder / "lecture.png"), Inches(1), Inches(1), width=Inches(7))
slides.save(folder / "physique.pptx")
pdf = Canvas(str(folder / "cours.pdf"))
for line in ["Observation du mouvement", "La vitesse est constante."]:
    pdf.drawString(70, 720, line)
    pdf.showPage()
pdf.drawImage(str(folder / "lecture.png"), 30, 560, width=520, height=88)
pdf.showPage()
from PIL import ImageFilter
faint = Image.new("L", (1300, 220), 225)
ImageDraw.Draw(faint).text((40, 50), "Distance = 30 m", fill=185, font=font)
faint.filter(ImageFilter.GaussianBlur(1.6)).save(folder / "scan-faible.jpg",quality=64)
pdf.drawImage(str(folder / "scan-faible.jpg"), 30, 560, width=520, height=88)
pdf.showPage()
pdf.save()
(folder / "erreur.docx").write_bytes(b"PK broken")
