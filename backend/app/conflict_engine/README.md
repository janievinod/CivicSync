# Conflict detection

`POST /conflicts/detect` accepts a `work_orders` array using the shared work-order
shape. The rule engine compares work types, inclusive schedule dates, road-segment
IDs, and (when segment IDs are unavailable) street names. Its response includes
`conflicts` and a separate `needs_review` list for unknown work types.

Run the API from `backend` with `python -m uvicorn app.main:app --reload`.
