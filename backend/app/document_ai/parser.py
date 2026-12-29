import csv
import io
from datetime import date, datetime

import pymupdf
from openpyxl import load_workbook

# Column headings we accept for each field
ALIASES = {
    "work_order_id": ["work_order_id", "work order number", "work order id", "wo no"],
    "department": ["department", "dept"],
    "work_type": ["work_type", "work type"],
    "street_name": ["street_name", "location", "street", "road"],
    "start_date": ["start_date", "start date", "from"],
    "end_date": ["end_date", "end date", "to"],
}


def to_iso(value):
    """Return YYYY-MM-DD, or '' if unclear so that a person fills it in."""
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    for pattern in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y"):
        try:
            return datetime.strptime(str(value).strip(), pattern).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return ""


def read_rows(filename, data):
    name = filename.lower()
    if name.endswith(".csv"):
        try:
            text = data.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = data.decode("cp1252", errors="replace")
        return list(csv.reader(io.StringIO(text)))
    if name.endswith(".xlsx"):
        try:
            sheet = load_workbook(io.BytesIO(data), data_only=True).active
        except Exception:
            raise ValueError("This Excel file could not be opened.")
        return [list(row) for row in sheet.iter_rows(values_only=True)]
    if name.endswith(".pdf"):
        return read_pdf(data)
    raise ValueError("Choose a PDF, XLSX or CSV file.")


def read_pdf(data):
    """Read 'Label: value' lines from a digital PDF."""
    try:
        with pymupdf.open(stream=data, filetype="pdf") as doc:
            text = "\n".join(page.get_text(sort=True) for page in doc)
    except Exception:
        raise ValueError("This PDF could not be opened.")
    if not text.strip():
        raise ValueError("This PDF looks scanned. Scanned pages are not supported yet.")
    known = {name for names in ALIASES.values() for name in names}
    found = {}
    for line in text.splitlines():
        label, colon, value = line.partition(":")
        label = label.strip().lower()
        if colon and label in known and value.strip():
            found.setdefault(label, value.strip())
    if not found:
        raise ValueError("No work order fields were found in this PDF.")
    return [list(found), list(found.values())]


def read_work_order(filename, data):
    """Read the headings and the first work order in a file."""
    rows = [r for r in read_rows(filename, data) if any(str(c or "").strip() for c in r)]
    if len(rows) < 2:
        raise ValueError("The file needs a heading row and at least one work order.")
    record = {
        str(h or "").strip().lower(): v for h, v in zip(rows[0], rows[1])
    }
    result = {}
    for field, names in ALIASES.items():
        value = next((record[n] for n in names if record.get(n) not in (None, "")), "")
        result[field] = to_iso(value) if field.endswith("date") else str(value).strip()
    return result
