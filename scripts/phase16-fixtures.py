"""Generate synthetic, offline fixtures with python-docx, python-pptx and reportlab."""
from pathlib import Path
import sys
from docx import Document
from pptx import Presentation
from pptx.util import Inches
from reportlab.pdfgen.canvas import Canvas

folder = Path(sys.argv[1])
folder.mkdir(exist_ok=True, parents=True)
doc = Document()
doc.add_heading("Le verbe au présent", level=1)
doc.add_paragraph("Nous chantons dans la cour.")
table = doc.add_table(rows=1, cols=2)
table.cell(0, 0).text = "Je"
table.cell(0, 1).text = "chante"
doc.save(folder / "francais.docx")
slides = Presentation()
for phrase in ["Données : 30 m et 3 s", "Inconnue : la vitesse", "Formule : v = d / t", "Résolution : 30 / 3 = 10 m/s"]:
    slide = slides.slides.add_slide(slides.slide_layouts[6])
    slide.shapes.add_textbox(Inches(1), Inches(1), Inches(7), Inches(2)).text = phrase
slides.save(folder / "physique.pptx")
pdf = Canvas(str(folder / "cours.pdf"))
for line in ["Observation du mouvement", "La vitesse est constante."]:
    pdf.drawString(70, 720, line)
    pdf.showPage()
pdf.rect(10, 10, 50, 50)
pdf.showPage()
pdf.save()
(folder / "erreur.docx").write_bytes(b"PK broken")
