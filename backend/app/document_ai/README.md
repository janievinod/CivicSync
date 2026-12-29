# Document Intelligence (Module 2, Prithvika)

Reads one work order from a CSV, XLSX or digital PDF file, for a person to check.

## Run (from `backend`)
    .\.venv\Scripts\python -m pip install -r requirements.txt
    .\.venv\Scripts\python -m uvicorn app.main:app --reload
    .\.venv\Scripts\python -m unittest discover tests

Page: run `npm run dev` in `frontend` and open `/uploads.html`.

## API
`POST /work-orders/upload` (form field `file`) returns `work_order_id`, `department`,
`work_type`, `street_name`, `start_date`, `end_date` (YYYY-MM-DD). Unfound or unclear
values are empty strings. Unreadable files return 400 with a `detail` message.

## Limits
- Only the first work order in a file is read.
- PDFs need `Label: value` lines.

## Still to do
Saving records, OCR for scans, confidence scores, stronger validation.
