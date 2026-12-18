"""Builds the bulk question upload templates in public/templates/.

Run from the repo root after changing topics or columns:  python3 scripts/make-question-template.py
Needs openpyxl (pip install openpyxl). Topic names must match TOPICS in src/lib/constants.ts.
"""
import csv
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).resolve().parent.parent / "public" / "templates"
COLUMNS = ["Question", "Option A", "Option B", "Option C", "Option D", "Correct answer", "Explanation", "Topic", "Exams"]
TOPICS = ["Airway & breathing", "Cardiac & resuscitation", "Trauma", "Medical emergencies", "Obstetrics & paediatrics", "Operations & ethics"]
EXAM_CHOICES = ["ALL", "DOH", "DCAS", "MOH", "DOH, DCAS", "DOH, MOH", "DCAS, MOH"]
EXAMPLES = [
    ["EXAMPLE: What is the correct compression depth for adult CPR?", "At least 2 cm", "At least 5 cm but no more than 6 cm",
     "At least 8 cm", "About one quarter of chest depth", "B",
     "Adult compressions should be at least 5 cm (2 inches) deep but not more than 6 cm, allowing full recoil.",
     "Cardiac & resuscitation", "ALL"],
    ["EXAMPLE: A patient with suspected spinal injury is unresponsive. How do you open the airway?", "Head-tilt, chin-lift",
     "Jaw-thrust without head extension", "Turn the head to one side", "Hyperextend the neck slightly", "B",
     "The jaw-thrust moves the jaw forward without moving the neck, protecting a possible spinal injury.",
     "Airway & breathing", "DOH, DCAS"],
]
WIDTHS = [60, 28, 28, 28, 28, 16, 60, 26, 16]
ROWS = 501  # header + 500 questions

OUT.mkdir(parents=True, exist_ok=True)

wb = Workbook()
ws = wb.active
ws.title = "Questions"
ws.append(COLUMNS)
for row in EXAMPLES:
    ws.append(row)
head = PatternFill("solid", fgColor="0B3D91")
for i, w in enumerate(WIDTHS, start=1):
    c = ws.cell(row=1, column=i)
    c.font = Font(bold=True, color="FFFFFF")
    c.fill = head
    ws.column_dimensions[c.column_letter].width = w
for r in ws.iter_rows(min_row=2, max_row=3):
    for c in r:
        c.font = Font(italic=True, color="666666")
        c.alignment = Alignment(wrap_text=True, vertical="top")
ws.freeze_panes = "A2"

# Lists for the drop-downs live on a hidden sheet so the formulas stay short.
lists = wb.create_sheet("Lists")
for i, v in enumerate(["A", "B", "C", "D"], start=1):
    lists.cell(row=i, column=1, value=v)
for i, v in enumerate(TOPICS, start=1):
    lists.cell(row=i, column=2, value=v)
for i, v in enumerate(EXAM_CHOICES, start=1):
    lists.cell(row=i, column=3, value=v)
lists.sheet_state = "hidden"

answer = DataValidation(type="list", formula1="=Lists!$A$1:$A$4", allow_blank=True, showErrorMessage=True,
                        errorTitle="Correct answer", error="Pick A, B, C or D.")
topic = DataValidation(type="list", formula1=f"=Lists!$B$1:$B${len(TOPICS)}", allow_blank=True, showErrorMessage=True,
                       errorTitle="Topic", error="Pick a topic from the list.")
# Exams: suggestions only, so other spellings like "DOH, DCAS, MOH" can still be typed.
exams = DataValidation(type="list", formula1=f"=Lists!$C$1:$C${len(EXAM_CHOICES)}", allow_blank=True, showErrorMessage=False)
for dv, col in ((answer, "F"), (topic, "H"), (exams, "I")):
    ws.add_data_validation(dv)
    dv.add(f"{col}2:{col}{ROWS}")

info = wb.create_sheet("Instructions")
info.column_dimensions["A"].width = 110
lines = [
    ("How to fill in this template", True),
    ("", False),
    ("1. Put one question per row on the Questions sheet. Keep the header row as it is.", False),
    ("2. Delete the two example rows (they start with EXAMPLE:). They are refused if uploaded.", False),
    ("3. Question: 10 to 1,000 characters.", False),
    ("4. Option A to D: fill in all four, up to 300 characters each, no two the same.", False),
    ("5. Correct answer: A, B, C or D.", False),
    ("6. Explanation: why the answer is right, 10 to 2,000 characters. Students see it after answering.", False),
    ("7. Topic: one of " + "; ".join(TOPICS) + ".", False),
    ("8. Exams: DOH, DCAS, MOH, several separated by commas (for example DOH, MOH), or ALL.", False),
    ("   Topic and Exams may be left empty if you choose defaults on the upload page.", False),
    ("9. At most 500 questions per file. Save as .xlsx (or CSV) and upload it at Instructor > Bulk upload.", False),
    ("", False),
    ("Every row is checked before anything is saved. Rows with problems are shown in red with the reason.", False),
    ("Questions already in the question bank, or repeated in the file, are skipped.", False),
]
for text, bold in lines:
    info.append([text])
    if bold:
        info.cell(row=info.max_row, column=1).font = Font(bold=True, size=14)

wb.save(OUT / "emt-questions-template.xlsx")

with open(OUT / "emt-questions-template.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f)
    w.writerow(COLUMNS)
    w.writerows(EXAMPLES)
print("Wrote", OUT)
